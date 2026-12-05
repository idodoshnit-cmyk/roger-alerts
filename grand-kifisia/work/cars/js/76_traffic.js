'use strict';
/* Grand Kifisia — traffic AI on the real road graph (team:cars).  v2 for the owner's complaint "the cars block the road" (MASTER_CHECKLIST E2):
   - lanes: right-hand traffic, one-way streets, a lane PROFILE per road that keeps clear of the parked cars (no clipping), smooth at polyline bends;
   - speed: IDM car-following on look-ahead samples taken along the car's own future path (lane → junction curve → next road), curve speed limits;
   - junctions: smooth cubic Bézier paths and a reservation box: a car only enters when its path is free of conflicting cars and the exit has room,
     so nobody gridlocks or stops inside a junction; traffic lights (SIGNALS / signalState), stop signs (MAP.props.stop), fairness for long waits;
   - obstacles: goes round double-parked, abandoned or crashed cars, the player's stopped car and people in the road (oncoming traffic yields),
     backs off when the player's car reverses into it, gives way to people crossing; a car still stuck after 5 s despawns as soon as it is out of view;
   - spawning only out of view, ≥ 55 m from the player, never in a junction or on the road ahead of the player's car; despawning only out of view;
   - the city bus on Kifisias Avenue pulls in at the real bus stops (MAP.props.bus); double-parked cars with hazards; density by time of day.
   API: placeTraffic(c,cx,cz,r0,r1,hidden), updateTraffic(dt,px,pz,t), initTraffic(), trafficLost(c), trfStats(), TRF (state + tuning in TRF.cfg).
   CARS fields used here: ri,dir,s (road, travel direction ±1, arc length), lo/loT (lateral offset from the lane, + = right), path (junction curve),
   next (planned junction), commit (junction key reserved), why (what the car is waiting for), stuck (s), ov (overtake), busStop, dbl, moved. */
const TRF={nodeXZ:new Map(),pool:[],bus:null,spawnT:0,frust:new THREE.Frustum(),pm:new THREE.Matrix4(),sph:new THREE.Sphere(),stopNodes:null,sigNodes:null,deg:null,init:false,dbl:[],jx:new Map(),
  recT:0,cap:0,
  cfg:{s0:2.0,sStat:3.6,T:1.1,a:2.2,b:3.2,minD:60,latA:2.6,stuckT:5,maxLook:44,hideNear:25},
  st:{spawn:0,hide:0,hideStuck:0,hideVis:0,ov:0,ovAbort:0,back:0,commit:0,recycled:0,uturn:0,deadHide:0,playerRelease:0,playerHide:0,bumped:0,wrongWay:0,abandoned:0,exoHome:0},
  SX:new Float32Array(64),SZ:new Float32Array(64),SD:new Float32Array(64),SN:0};
const carOK=(r,end)=>{if(!(r.ty<=3||r.ty===5&&r.w>=5))return false;if(end===undefined||!r.ow)return true;return r.ow===1?end===0:end===1};
function laneOff(r){return r.ow?Math.min(1.2,r.w*0.12):Math.max(1.45,Math.min(2.2,r.w/4))}
function roadCruise(r){return[14,13,11.5,9.5,7,6.5][Math.min(5,r.ty)]||9}
const LEGIT={red:1,stop:1,yield:1,box:1,queue:1,ped:1,bus:1,gate:1,bump:1};
/* is a world point visible (inside the frustum and nearer than the fog)? cars never pop in or out in view */
function trfVisible(x,z,r){const d=Math.hypot(x-camera.position.x,z-camera.position.z);const fog=typeof Q!=='undefined'&&Q?Q.dist*0.92:220;if(d>fog)return false;if(d<(r||4)+2)return true;
  TRF.sph.center.set(x,terr(x,z)+1,z);TRF.sph.radius=r||4;return TRF.frust.intersectsSphere(TRF.sph)}
/* point on road r at arc length s, offset `off` to the right (road frame); the normal is blended across polyline vertices so lanes never kink */
const _trp={x:0,z:0,dx:0,dz:1};
function trfRP(r,s,off,o){o=o||_trp;const c=r.cum,ps=r.ps;s=s<0?0:s>r.L?r.L:s;let i=r._ti||1;if(i>=c.length||c[i-1]>s)i=1;while(i<c.length-1&&c[i]<s)i++;r._ti=i;
  const seg=(c[i]-c[i-1])||1e-6,t=(s-c[i-1])/seg,a=ps[i-1],b=ps[i];const dx=(b[0]-a[0])/seg,dz=(b[1]-a[1])/seg;let nx=-dz,nz=dx;const d0=s-c[i-1],d1=c[i]-s;
  if(d0<2.5&&i>1){const p=ps[i-2],L=(c[i-1]-c[i-2])||1e-6,w=0.5*(1-d0/2.5);nx+=(-(a[1]-p[1])/L-nx)*w;nz+=((a[0]-p[0])/L-nz)*w}
  else if(d1<2.5&&i<ps.length-1){const q=ps[i+1],L=(c[i+1]-c[i])||1e-6,w=0.5*(1-d1/2.5);nx+=(-(q[1]-b[1])/L-nx)*w;nz+=((q[0]-b[0])/L-nz)*w}
  const nl=Math.hypot(nx,nz)||1;o.x=a[0]+(b[0]-a[0])*t+nx/nl*off;o.z=a[1]+(b[1]-a[1])*t+nz/nl*off;o.dx=dx;o.dz=dz;return o}
/* project a point onto road r: {s, lat (road frame, + right)} */
const _tpj={s:0,lat:0,d:0};
function trfProj(r,x,z,o){o=o||_tpj;const ps=r.ps,c=r.cum;let bd=1e18;for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-9;const u=clamp(((x-a[0])*dx+(z-a[1])*dz)/L2,0,1);
    const qx=a[0]+dx*u,qz=a[1]+dz*u,d=(x-qx)*(x-qx)+(z-qz)*(z-qz);if(d<bd){bd=d;const L=Math.sqrt(L2);o.s=c[i-1]+u*L;o.lat=((x-qx)*(-dz)+(z-qz)*dx)/L}}o.d=Math.sqrt(bd);return o}
/* T2: (road, direction) pairs that lead only into dead ends (no legal onward road at the far end, transitively) */
function trfDead(){if(TRF.dead)return TRF.dead;const D=new Set();const key=(ri,dir)=>ri*2+(dir>0?1:0);let ch=true,it=0;
  while(ch&&it++<60){ch=false;for(let ri=0;ri<ROADS.length;ri++){const r=ROADS[ri];if(!carOK(r))continue;for(const dir of[1,-1]){if(r.ow&&(r.ow===1)!==(dir>0))continue;const k=key(ri,dir);if(D.has(k))continue;
      const far=dir>0?r.k1:r.k0;const l=(ROADNODES.get(far)||[]).filter(e=>e.ri!==ri&&carOK(ROADS[e.ri],e.end)&&ROADS[e.ri].L>4);
      if(!l.some(e=>!D.has(key(e.ri,e.end===0?1:-1)))){D.add(k);ch=true}}}}
  TRF.dead=D;TRF.deadN=D.size;return D}
function trfIsDead(ri,dir){return trfDead().has(ri*2+(dir>0?1:0))}
function trfNodes(){if(TRF.stopNodes)return;TRF.stopNodes=new Set();TRF.sigNodes=new Map();TRF.deg=new Map();const st=(MAP.props&&MAP.props.stop)||[];
  ROADNODES.forEach((list,key)=>{const n=list.filter(e=>carOK(ROADS[e.ri])).length;TRF.deg.set(key,n);if(n<3)return;const [x,z]=key.split(',').map(v=>+v/10);
    let sig=null;for(const g of SIGNALS){if(Math.hypot(g.x-x,g.z-z)<22){sig=g;break}}if(sig)TRF.sigNodes.set(key,sig);
    else for(const s of st){if(Math.hypot(s[0]/10-x,s[1]/10-z)<14){TRF.stopNodes.add(key);break}}})}
/* ---- lane profile: per road, every 3 m, the free carriageway between the kerbs and the parked cars (road frame), and the lane centre for each direction */
function trfProfile(){const G=new Map(),cell=24;const key=(i,j)=>i*100003+j;
  for(const c of CARS){if(c.mode!=='parked'||c.dbl||c.hidden)continue;const k=key(Math.floor(c.x/cell),Math.floor(c.z/cell));let a=G.get(k);if(!a)G.set(k,a=[]);a.push(c)}
  for(const r of ROADS){if(!carOK(r))continue;const n=Math.max(2,Math.ceil(r.L/3)+1);const fL=new Float32Array(n).fill(-r.w/2),fR=new Float32Array(n).fill(r.w/2);
    let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(const p of r.ps){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}
    for(let i=Math.floor((x0-6)/cell);i<=Math.floor((x1+6)/cell);i++)for(let j=Math.floor((z0-6)/cell);j<=Math.floor((z1+6)/cell);j++){const a=G.get(key(i,j));if(!a)continue;
      for(const c of a){const S=CARTYPES[c.type];const q=trfProj(r,c.x,c.z);if(q.d>r.w/2+0.6||q.s<-1||q.s>r.L+1)continue;const ang=Math.abs(Math.sin(c.yaw-Math.atan2(trfRP(r,q.s,0).dx,_trp.dz)));
        const hw=S.W/2*(1-ang)+S.L/2*ang,hl=S.L/2*(1-ang)+S.W/2*ang;const i0=Math.max(0,Math.floor((q.s-hl-1.2)/3)),i1=Math.min(n-1,Math.ceil((q.s+hl+1.2)/3));
        for(let k=i0;k<=i1;k++){if(q.lat>0)fR[k]=Math.min(fR[k],q.lat-hw-0.3);else fL[k]=Math.max(fL[k],q.lat+hw+0.3)}}}
    const A=new Float32Array(n),B=new Float32Array(n),def=laneOff(r);
    for(let k=0;k<n;k++){const lo=fL[k],hi=fR[k],room=hi-lo;
      if(r.ow){const mid=(lo+hi)/2,bias=room>5.6?room/4:clamp((room-2.4)/2,0,0.5);A[k]=mid+bias;B[k]=mid-bias}
      else{const hiA=hi,loA=Math.max(lo,-0.3);A[k]=hiA-loA>=2.1?clamp(def,loA+1.0,hiA-1.05):(loA+hiA)/2;const loB=lo,hiB=Math.min(hi,0.3);B[k]=hiB-loB>=2.1?clamp(-def,loB+1.05,hiB-1.0):(loB+hiB)/2}}
    /* hard bounds (a car body must stay clear of the parked cars), made 0.55-per-sample Lipschitz so the smoothed lane is clamped without being bent back into a parked car */
    const U=new Float32Array(n),D=new Float32Array(n);for(let k=0;k<n;k++){U[k]=fR[k]-1.05;D[k]=fL[k]+1.05}
    for(let k=1;k<n;k++){U[k]=Math.min(U[k],U[k-1]+0.55);D[k]=Math.max(D[k],D[k-1]-0.55)}for(let k=n-2;k>=0;k--){U[k]=Math.min(U[k],U[k+1]+0.55);D[k]=Math.max(D[k],D[k+1]-0.55)}
    for(const P of[A,B]){for(let k=1;k<n;k++)P[k]=clamp(P[k],P[k-1]-0.55,P[k-1]+0.55);for(let k=n-2;k>=0;k--)P[k]=clamp(P[k],P[k+1]-0.55,P[k+1]+0.55);
      for(let k=0;k<n;k++)P[k]=U[k]>=D[k]?clamp(P[k],D[k],U[k]):(U[k]+D[k])/2}
    r.lpA=A;r.lpB=B;r.fL=fL;r.fR=fR}}
function laneAt(r,dir,s){const a=dir>0?r.lpA:r.lpB;if(!a)return laneOff(r)*dir;const f=clamp(s,0,r.L)/3;const i=Math.min(a.length-2,Math.floor(f));const t=clamp(f-i,0,1);return a[i]+(a[i+1]-a[i])*t}
function freeAt(r,s){if(!r.fL)return[-r.w/2,r.w/2];const i=clamp(Math.round(s/3),0,r.fL.length-1);return[r.fL[i],r.fR[i]]}
/* lane point at arc length s with lateral offset lo (travel frame, + = right of travel) */
function trfLane(ri,dir,s,lo,o){const r=ROADS[ri];return trfRP(r,s,laneAt(r,dir,s)+(lo||0)*dir,o)}
function trfHeadAt(ri,dir,atEnd){const r=ROADS[ri],ps=r.ps,n=ps.length;let a,b;if(dir>0){if(atEnd){a=ps[n-2];b=ps[n-1]}else{a=ps[0];b=ps[1]}}else{if(atEnd){a=ps[1];b=ps[0]}else{a=ps[n-1];b=ps[n-2]}}const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return[dx/l,dz/l]}
function trfRemain(c){const r=ROADS[c.ri];return c.dir>0?r.L-c.s:c.s}
function trfD0(r){return Math.min(6.5,r.L*0.35)}
/* ---- routing: at the end of the road choose the next one (prefer straight on and bigger roads, avoid dead ends) */
function trfChooseNext(c){const r=ROADS[c.ri];const key=c.dir>0?r.k1:r.k0;let l=(ROADNODES.get(key)||[]).filter(e=>e.ri!==c.ri&&carOK(ROADS[e.ri],e.end)&&ROADS[e.ri].L>4);
  if(c.route){const same=l.filter(e=>ROADS[e.ri].name===c.route);if(same.length)l=same}
  if(!l.length)return null;const h0=trfHeadAt(c.ri,c.dir,true);let best=null,bw=-1;
  const live=l.filter(e=>!trfIsDead(e.ri,e.end===0?1:-1));if(live.length)l=live;/* T2: never into a dead end when there is a way on */
  for(const e of l){const r2=ROADS[e.ri],d2=e.end===0?1:-1;const h1=trfHeadAt(e.ri,d2,false);const turn=wrapA(Math.atan2(h1[0],h1[1])-Math.atan2(h0[0],h0[1]));if(Math.abs(turn)>2.5)continue;
    const far=d2>0?r2.k1:r2.k0;const cont=(ROADNODES.get(far)||[]).some(f=>f.ri!==e.ri&&carOK(ROADS[f.ri],f.end));
    let jam=0;for(const o of TRF.pool)if(!o.hidden&&o!==c&&o.ri===e.ri&&Math.abs(o.vf||0)<1)jam++;/* congestion: spread the flow over the other exits */
    const w=(1.25-Math.abs(turn)/2.5)*(r2.ty<=2?1.4:1)*(cont?1:0.08)*(0.35+Math.random())/(1+jam*(r2.L<24?3:1));if(w>bw){bw=w;best={ri:e.ri,dir:d2,turn,key,deg:TRF.deg.get(key)||2}}}
  return best}
/* junction curve: cubic Bézier from (ax,az) heading ha to the next lane at d1, heading hb; 12 points with cumulative length */
function trfCurve(ax,az,ha,nri,ndir,out){const r2=ROADS[nri],d1=trfD0(r2);const sB=ndir>0?d1:r2.L-d1;const B=trfLane(nri,ndir,sB,0,{x:0,z:0});const hb=trfHeadAt(nri,ndir,false);
  const D=Math.hypot(B.x-ax,B.z-az),k=D*0.4;const p1x=ax+ha[0]*k,p1z=az+ha[1]*k,p2x=B.x-hb[0]*k,p2z=B.z-hb[1]*k;const pts=out||[];pts.length=0;let len=0,px=ax,pz=az;
  for(let i=0;i<=12;i++){const t=i/12,u=1-t;const x=u*u*u*ax+3*u*u*t*p1x+3*u*t*t*p2x+t*t*t*B.x,z=u*u*u*az+3*u*u*t*p1z+3*u*t*t*p2z+t*t*t*B.z;if(i)len+=Math.hypot(x-px,z-pz);pts.push([x,z,len]);px=x;pz=z}
  const turn=wrapA(Math.atan2(hb[0],hb[1])-Math.atan2(ha[0],ha[1]));return{pts,len,sB,turn,u:0,vC:clamp(Math.sqrt(TRF.cfg.latA*len/Math.max(0.15,Math.abs(turn))),3.2,16)}}
function trfPathPos(p,u,o){const pts=p.pts;let i=1;while(i<pts.length-1&&pts[i][2]<u)i++;const a=pts[i-1],b=pts[i];const t=clamp((u-a[2])/((b[2]-a[2])||1),0,1);o.x=lerp(a[0],b[0],t);o.z=lerp(a[1],b[1],t);return o}
/* plan the junction ahead: next road + the curve from where the lane ends */
function trfPlan(c){const n=trfChooseNext(c);c.next=n;if(!n)return;const r=ROADS[c.ri],d0=trfD0(r);const sA=c.dir>0?r.L-d0:d0;const A=trfLane(c.ri,c.dir,sA,0,{x:0,z:0});
  const ha=trfHeadAt(c.ri,c.dir,true);n.cv=trfCurve(A.x,A.z,ha,n.ri,n.dir);n.d0=d0}
/* do two junction paths (from their current progress) come close? */
function trfConflict(pa,ua,pb,ub){const A=pa.pts,B=pb.pts;for(let i=0;i<A.length;i++){if(A[i][2]<ua-1)continue;for(let j=0;j<B.length;j++){if(B[j][2]<ub-1)continue;const dx=A[i][0]-B[j][0],dz=A[i][1]-B[j][1];if(dx*dx+dz*dz<6.5)return true}}return false}
function jxList(key){let l=TRF.jx.get(key);if(!l)TRF.jx.set(key,l=[]);return l}
function jxRelease(c){if(!c.commit)return;const l=TRF.jx.get(c.commit);if(l){const i=l.indexOf(c);if(i>=0)l.splice(i,1)}c.commit=null}
/* may car c enter the junction now? returns '' or the reason it must wait */
function trfGate(c,S,t,gapExit){const n=c.next,key=n.key;const r=ROADS[c.ri];
  let sig=TRF.sigNodes&&TRF.sigNodes.get(key);
  /* a short link between two signalled junctions is inside one junction complex: a car on it does not stop for the second light (no spill-back deadlock) */
  if(sig&&r.L<22&&TRF.sigNodes.has(c.dir>0?r.k0:r.k1))sig=null;
  if(sig){const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);const s=signalState(sig,Math.abs(Math.cos(Math.atan2(fz,fx)-sig.ang))>0.7?0:1,t);if(s==='r')return'red';if(s==='a'&&c.vf<6)return'red'}
  if(c.release>0)return gapExit<S.L*0.5+1?'box':'';/* T4: released for the player (red lights still apply) */
  else if(TRF.stopNodes&&TRF.stopNodes.has(key)&&c.stopDone!==key)return'stop';
  /* the player's car in the junction box, or driving into it: wait (never drive into the side of the player) */
  {const P=player.car;if(P&&!P.hidden){let nk=TRF.nodeXZ.get(key);if(!nk){const a=key.split(',');nk=[+a[0]/10,+a[1]/10];TRF.nodeXZ.set(key,nk)}
    const dx=nk[0]-P.x,dz=nk[1]-P.z,d=Math.hypot(dx,dz);const pv=P.vf||0;const toward=(Math.sin(P.yaw)*dx+Math.cos(P.yaw)*dz)*Math.sign(pv||1)>0;
    if((d<7.5&&Math.abs(pv)>0.3)||(d<16&&Math.abs(pv)>1&&toward))return'yield'}}
  const l=jxList(key);for(const o of l){if(o===c||o.hidden)continue;if(o.from===c.ri*2+(c.dir>0?1:0))continue;/* followers from the same lane: car-following handles them */
    const op=o.path||(o.next&&o.next.cv);if(!op)continue;if(trfConflict(n.cv,0,op,o.path?o.path.u:0)){if(o.blk===c&&Math.abs(o.vf||0)<0.5)c.backReq=1;/* it waits for me, I wait for it: I back off */return'yield'}}
  /* fairness: a car that has waited long at this junction for a conflicting path goes first. A car waiting on a short link inside a junction
     complex (it skips the second light) gets that priority after 0.5 s, so the link empties and the first junction never fills up behind it. */
  const pc=trfPri(c);for(const o of TRF.pool){if(o===c||o.hidden||!o.next||o.next.key!==key||o.commit||o.why!=='yield')continue;/* only cars held by a conflict (not by a red light or a full exit) */const po=trfPri(o);if(!(po>2.5)||po<=pc)continue;if(o.ri===c.ri&&o.dir===c.dir)continue;if(trfConflict(n.cv,0,o.next.cv,0))return'yield'}
  /* do not block the box: the exit must have room for the whole car */
  if(gapExit<n.cv.len+S.L*0.5+2.2)return'box';
  return''}
function trfPri(o){const r=ROADS[o.ri];return(o.gw||0)+(r&&r.L<24&&(TRF.deg.get(o.dir>0?r.k0:r.k1)||0)>=3&&(o.gw||0)>0?2:0)}
function trfCommit(c){const l=jxList(c.next.key);if(l.indexOf(c)<0)l.push(c);c.commit=c.next.key;c.from=c.ri*2+(c.dir>0?1:0);c.gw=0;TRF.st.commit++}
/* ---- spawning / despawning */
function trfHide(c,why){jxRelease(c);c.hidden=true;c.x=0;c.z=-9999;c.path=null;c.next=null;c.ov=null;c.lo=c.loT=0;c.stuck=0;c.vf=0;TRF.st.hide++;if(why==='stuck')TRF.st.hideStuck++;
  if(trfVisible(c.x,c.z,5))TRF.st.hideVis++;syncCar(c)}
function placeTraffic(c,cx,cz,r0,r1,hidden){r0=Math.max(r0||0,TRF.cfg.minD);if(!TRF.lpDone&&ROADS.length&&TRF.init){}const l=nearRoads(cx,cz,r0-40,r1,r=>carOK(r)&&r.L>24);if(!l.length)return false;
  const P=player.car||player,pv=player.car?Math.abs(player.car.vf||0):0,pfx=Math.sin(P.yaw||0),pfz=Math.cos(P.yaw||0);
  for(let tries=0;tries<14;tries++){const ri=l[Math.floor(Math.random()*l.length)],r=ROADS[ri];let dir=r.ow===1?1:r.ow===-1?-1:(Math.random()<0.5?1:-1);if(trfIsDead(ri,dir)){if(r.ow||trfIsDead(ri,-dir))continue;dir=-dir}const s=10+Math.random()*(r.L-20);
    const q=trfLane(ri,dir,s,0,{x:0,z:0});const dP=Math.hypot(q.x-P.x,q.z-P.z);if(dP<r0||dP>r1)continue;if(Math.hypot(q.x-camera.position.x,q.z-camera.position.z)<r0)continue;
    if(!hidden&&trfVisible(q.x,q.z,6))continue;
    if(pv>2){const dx=q.x-P.x,dz=q.z-P.z,al=dx*pfx+dz*pfz,lat=Math.abs(-dx*pfz+dz*pfx);if(al>0&&al<170&&lat<14)continue}/* never on the road ahead of the player's car */
    let ok=true;for(const o of CARS){if(o===c||o.hidden)continue;if(o.mode==='parked'&&!o.dbl&&!o.moved)continue;if(Math.abs(o.x-q.x)<15&&Math.abs(o.z-q.z)<15){ok=false;break}}if(!ok)continue;
    jxRelease(c);c.ri=ri;c.dir=dir;c.s=s;c.path=null;c.next=null;c.ov=null;c.lo=c.loT=0;c.x=q.x;c.z=q.z;c.yaw=Math.atan2(q.dx*dir,q.dz*dir);c.hidden=false;c.wait=0;c.stuck=0;c.gw=0;c.occ=1;
    c.stopDone=null;c.ind=0;c.brk=false;c.cruise=roadCruise(r)*(0.86+Math.random()*0.22);c.vf=c.cruise*0.75;c.why='';c.hp=100;c.dmgF=c.dmgR=0;c.busStop=null;c.bumpT=0;c.deadT=0;c.wrongT=0;c.stopT=0;c.uturn=0;syncCar(c);TRF.st.spawn++;return true}
  if(!hidden&&c.ri===undefined){c.hidden=true;c.x=0;c.z=-9999}return false}
function initTraffic(){if(TRF.init)return;TRF.init=true;trfNodes();
  const mix=['hatch','mini','scooterD','hatch','sedan','suv','taxi','scooter','hatch','mini','sedan','taxi','suv','exec','moto','suvL','van','hatch','taxi','scooterD','mini','sedan','suv','hatch','taxi','scooter','hatch','exec','mini','sedan','van','suv','hatch','taxi','mini','hatch','sedan','suvL','taxi','hatch','mini'];
  for(const c of CARS)if(c.mode==='traffic'&&TRF.pool.indexOf(c)<0){c.occ=1;TRF.pool.push(c)}
  const n=(typeof Q!=='undefined'&&Q?(Q.sh===0?18:Q.pr>1.2?34:26):26)-TRF.pool.length;for(let i=0;i<n;i++){const c=addCar(mix[i%mix.length],0,-9999,0,null,'traffic');if(!c)continue;c.hidden=true;c.occ=1;TRF.pool.push(c)}
  const bus=addCar('bus',0,-9999,0,null,'bus');if(bus){bus.route='Λεωφόρος Κηφισίας';bus.hidden=true;bus.occ=1;TRF.bus=bus;TRF.pool.push(bus)}
  TRF.cap=TRF.pool.length;
  /* one or two double-parked cars with hazards on the shopping streets — only where the street is wide enough to drive round them */
  let k=0;for(const c of CARS){if(k>=2)break;if(c.mode!=='parked'||c.type==='taxi'||c.rank)continue;const S=CARTYPES[c.type];if(S.cls!=='car')continue;const near=['mythos','starbucks','paul'].some(n=>MAP.key[n]&&Math.hypot(MAP.key[n][0]-c.x,MAP.key[n][1]-c.z)<70);if(!near||hf(c.id*3+5)>0.3)continue;
    const l=nearRoads(c.x,c.z,0,40,r=>carOK(r)&&r.w>=5.8);let best=null;for(const ri of l){const q=trfProj(ROADS[ri],c.x,c.z,{s:0,lat:0,d:0});if(q.d<ROADS[ri].w/2+0.5&&(!best||q.d<best.q.d))best={ri,q}}if(!best)continue;
    const r=ROADS[best.ri];if(best.q.s<14||best.q.s>r.L-14)continue;const sg=Math.sign(best.q.lat)||1;const tgt=sg*(Math.abs(best.q.lat)-2.0);const p=trfRP(r,best.q.s,tgt,{x:0,z:0});
    c.x=p.x;c.z=p.z;c.ind=3;c.occ=1;c.dbl=true;syncCar(c);TRF.dbl.push(c);k++}
  trfProfile()}
function trafficLost(c){const i=TRF.pool.indexOf(c);if(i>=0)TRF.pool.splice(i,1);jxRelease(c);c.path=null;c.next=null;c.ov=null;if(c===TRF.bus)TRF.bus=null;c.freeT=0;
  const types=['hatch','mini','sedan','suv','taxi'];const n=addCar(types[Math.floor(Math.random()*types.length)],0,-9999,0,null,'traffic');if(n){n.hidden=true;n.occ=1;TRF.pool.push(n)}}
function trfDensity(){const h=typeof tod!=='undefined'?tod:13;if(h<5)return 0.3;if(h<7)return 0.5;if(h<10)return 1;if(h<16)return 0.85;if(h<21)return 1;if(h<23)return 0.6;return 0.4}
function updateTraffic(dt,px,pz,t){if(!ROADS.length)return;if(!TRF.init)initTraffic();if(dt<=0)return;
  camera.updateMatrixWorld();TRF.pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);TRF.frust.setFromProjectionMatrix(TRF.pm);
  const fogD=typeof Q!=='undefined'&&Q?Q.dist:240;const want=Math.round(TRF.pool.length*trfDensity());let active=0;for(const c of TRF.pool)if(!c.hidden&&c.mode==='traffic')active++;
  TRF.spawnT-=dt;if(TRF.spawnT<=0){TRF.spawnT=0.25;for(const c of TRF.pool){if(!c.hidden)continue;if(c===TRF.bus){if(placeBus(c,px,pz))break;continue}if(active>=want)break;if(placeTraffic(c,px,pz,TRF.cfg.minD,Math.min(250,fogD*1.05))){active++;break}}}
  /* crashed cars whose driver stayed in: once nobody sees them they rejoin the traffic pool (fresh) */
  TRF.recT-=dt;if(TRF.recT<=0){TRF.recT=2;
    /* T9: cars the player left: recycled when > 150 m away and out of view; exotics go home after 60 s when > 200 m away and out of view */
    for(const c of CARS){if(c.mode!=='free'||c.occ||c===player.car||c.hidden)continue;c.abandonT=(c.abandonT||0)+2;const d=Math.hypot(c.x-px,c.z-pz);if(trfVisible(c.x,c.z,5))continue;
      if(c.exotic&&c.home){if(d>200&&c.abandonT>=60&&Math.hypot(c.home[0]-px,c.home[1]-pz)>60&&!trfVisible(c.home[0],c.home[1],5)){c.x=c.home[0];c.z=c.home[1];c.yaw=c.home[2];c.mode='parked';c.vf=0;c.hp=100;c.dmgF=c.dmgR=0;c.lv=null;c.fixY=false;syncCar(c);TRF.st.exoHome++}}
      else if(d>150){c.hidden=true;c.x=0;c.z=-9999;syncCar(c);TRF.st.abandoned++}}
    for(const c of CARS){if(c.mode!=='free'||!c.occ||c===player.car||c.hidden||c.dbl)continue;c.freeT=(c.freeT||0)+2;if(c.freeT<10||Math.hypot(c.x-px,c.z-pz)<80||trfVisible(c.x,c.z,5))continue;
      c.mode='traffic';c.occ=1;c.hp=100;c.dmgF=c.dmgR=0;c.ind=0;trfHide(c,'recycle');TRF.st.recycled++;if(TRF.pool.length<TRF.cap+4&&TRF.pool.indexOf(c)<0)TRF.pool.push(c)}}
  for(const c of TRF.pool){if(c.hidden||(c.mode!=='traffic'&&c.mode!=='bus'))continue;const d=Math.hypot(c.x-px,c.z-pz);
    if((d>fogD+35||(d>95&&(active>want+1||d>210)))&&!trfVisible(c.x,c.z,5)){trfHide(c,'far');active--;continue}
    /* T4: the player is held by this car (guard binds on it, drive requested) */
    if(typeof DRV!=='undefined'&&DRV.guardHoldCar===c){if(DRV.guardHoldT>=3&&c.why!=='red'&&!(c.release>0)){c.release=3;if(c.next)c.stopDone=c.next.key;TRF.st.playerRelease++}
      if(DRV.guardHoldT>=5){TRF.st.playerHide++;DRV.guardHoldT=0;trfHide(c,'player');active--;continue}}
    trfDrive(c,dt,t);if(c.hidden){continue}
    if(c.stuck>TRF.cfg.stuckT&&!trfVisible(c.x,c.z,6)){trfHide(c,'stuck');active--}
    else if(c.stuck>8&&Math.hypot(c.x-px,c.z-pz)>=TRF.cfg.hideNear){trfHide(c,'stuck8');active--}}
  if(!TRF.parkLogged&&typeof VEH!=='undefined'&&VEH.park){TRF.parkLogged=1;try{console.log('[load] PARK',JSON.stringify(VEH.park),'deadRoadDirs',trfDead().size)}catch(e){}}
}
function placeBus(c,px,pz){const name=c.route;const l=[];ROADS.forEach((r,i)=>{if(r.name===name&&carOK(r)&&r.L>30){const m=r.ps[Math.floor(r.ps.length/2)];const d=Math.hypot(m[0]-px,m[1]-pz);if(d>70&&d<300)l.push(i)}});if(!l.length)return false;
  for(let k=0;k<6;k++){const ri=l[Math.floor(Math.random()*l.length)],r=ROADS[ri];const dir=r.ow===1?1:r.ow===-1?-1:(Math.random()<0.5?1:-1);const s=r.L*0.5;const q=trfLane(ri,dir,s,0,{x:0,z:0});if(trfVisible(q.x,q.z,8))continue;
    if(Math.hypot(q.x-px,q.z-pz)<TRF.cfg.minD)continue;let ok=true;for(const o of CARS){if(o!==c&&!o.hidden&&(o.mode!=='parked'||o.dbl)&&Math.abs(o.x-q.x)<16&&Math.abs(o.z-q.z)<16){ok=false;break}}if(!ok)continue;
    jxRelease(c);c.ri=ri;c.dir=dir;c.s=s;c.path=null;c.next=null;c.ov=null;c.lo=c.loT=0;c.x=q.x;c.z=q.z;c.yaw=Math.atan2(q.dx*dir,q.dz*dir);c.hidden=false;c.cruise=10.5;c.vf=8;c.wait=0;c.stuck=0;c.busStop=null;c.why='';syncCar(c);return true}return false}
/* ---- look-ahead: sample the car's own future path (lane with its current lateral offset → junction curve → next road) */
function trfSamples(c,S,maxD){const T=TRF,r=ROADS[c.ri];let n=0,d=S.L*0.5-0.3;const step=1.25;const q={x:0,z:0};
  const push=(x,z)=>{if(n<64){T.SX[n]=x;T.SZ[n]=z;T.SD[n]=d;n++}};
  if(c.path){/* inside a junction: rest of the curve, then the new road */
    let u=c.path.u+d;while(u<c.path.len&&d<maxD){trfPathPos(c.path,u,q);push(q.x,q.z);u+=step;d+=step}
    let s=c.s+(u-c.path.len)*c.dir;const rr=ROADS[c.ri];while(d<maxD&&s>=0&&s<=rr.L){trfLane(c.ri,c.dir,s,0,q);push(q.x,q.z);s+=step*c.dir;d+=step}T.SN=n;return}
  const end=c.next?trfD0(r):0;let s=c.s+d*c.dir;const sEnd=c.dir>0?r.L-end:end;
  while(d<maxD&&(c.dir>0?s<=sEnd:s>=sEnd)){const lo=c.ov?c.loT:c.lo;trfLane(c.ri,c.dir,s,(Math.abs(lo)>Math.abs(c.lo)?c.lo+(lo-c.lo)*clamp((d-S.L*0.5)/6,0,1):c.lo),q);push(q.x,q.z);s+=step*c.dir;d+=step}
  if(c.next&&c.next.cv&&d<maxD){const cv=c.next.cv;let u=Math.abs(s-sEnd);while(u<cv.len&&d<maxD){trfPathPos(cv,u,q);push(q.x,q.z);u+=step;d+=step}
    const r2=ROADS[c.next.ri];let s2=cv.sB+(u-cv.len)*c.next.dir;while(d<maxD&&s2>=0&&s2<=r2.L){trfLane(c.next.ri,c.next.dir,s2,0,q);push(q.x,q.z);s2+=step*c.next.dir;d+=step}}
  T.SN=n}
/* nearest thing on the samples: returns gap (front bumper → obstacle) and fills TRF.hit {o, v, kind} */
const _thit={o:null,v:0,kind:'',d:99,ped:false};
function trfScan(c,S){const T=TRF,n=T.SN;const H=_thit;H.o=null;H.v=0;H.kind='';H.d=99;H.ped=false;if(!n)return 99;const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);let best=99;
  const rad0=S.W*0.5;
  for(const o of CARS){if(o===c||o.hidden)continue;const ox=o.x-c.x,oz=o.z-c.z;if(ox*ox+oz*oz>2500)continue;if(o.mode==='parked'&&!o.dbl&&!o.moved)continue;if(c.ov&&o===c.ov.o)continue;
    if(o.mode==='row')continue;const So=CARTYPES[o.type];const ofx=Math.sin(o.yaw),ofz=Math.cos(o.yaw);const hl=Math.max(0,So.L*0.5-So.W*0.5);const ax=o.x-ofx*hl,az=o.z-ofz*hl,bx=o.x+ofx*hl,bz=o.z+ofz*hl;
    const rr=rad0+So.W*0.5+0.2,rr2=rr*rr;const ex=bx-ax,ez=bz-az,el=ex*ex+ez*ez||1e-9;
    for(let k=0;k<n;k++){if(T.SD[k]>=best)break;const px=T.SX[k],pz=T.SZ[k];const u=clamp(((px-ax)*ex+(pz-az)*ez)/el,0,1);const dx=px-(ax+ex*u),dz=pz-(az+ez*u);
      if(dx*dx+dz*dz<rr2){/* hit: but an oncoming car that only grazes the samples on a two-way road is not an obstacle unless it is really in my lane */
        const head=ofx*fx+ofz*fz;const ov=(o===player.car||o.mode==='free'||o.mode==='parked')?(o.vf||0)*head:(o.vf||0)*head;
        best=T.SD[k];H.o=o;H.v=ov;H.kind=o===player.car?'player':(o.mode==='traffic'||o.mode==='bus')?'traffic':'static';H.d=best;break}}}
  const people=(x,z,rad,isPlayer)=>{const dx0=x-c.x,dz0=z-c.z;if(dx0*dx0+dz0*dz0>1600)return;const rr2=(rad0+rad)*(rad0+rad);for(let k=0;k<n;k++){if(T.SD[k]>=best)break;const dx=T.SX[k]-x,dz=T.SZ[k]-z;if(dx*dx+dz*dz<rr2){best=T.SD[k];H.o=null;H.v=0;H.kind=isPlayer?'pplayer':'ped';H.ped=true;H.d=best;break}}};
  if(!player.car&&!player.interior)people(player.x,player.z,0.45,true);
  if(typeof NPCS!=='undefined')for(const p of NPCS){if(!p.cross&&p.state!=='down')continue;people(p.x,p.z,0.4,false)}
  return best}
/* IDM acceleration */
function trfIDM(v,v0,gap,dv,s0){const C=TRF.cfg;const ss=s0+Math.max(0,v*C.T+v*dv/(2*Math.sqrt(C.a*C.b)));const g=Math.max(0.05,gap);const r=v/Math.max(0.3,v0);return C.a*(1-r*r*r*r-(ss/g)*(ss/g))}
/* overtaking: shift into free road space round a stationary obstacle when the corridor is clear (oncoming traffic yields to a car already out) */
function trfTryPass(c,S,o){const r=ROADS[c.ri];const q=trfProj(r,o.x,o.z,{s:0,lat:0,d:0});const So=CARTYPES[o.type];const ang=Math.abs(Math.sin(o.yaw-c.yaw));const hw=So.W*0.5*(1-ang)+So.L*0.5*ang+0.05;
  const ds=(q.s-c.s)*c.dir;if(ds<0||ds>26)return false;const lane=laneAt(r,c.dir,q.s);const latT=(q.lat-lane)*c.dir;/* obstacle offset from my lane, travel frame */
  const sEnd=q.s+c.dir*(hw+S.L*0.5+So.L*0.5+3);if((c.dir>0?sEnd>r.L-trfD0(r)-2:sEnd<trfD0(r)+2))return false;/* never pass into a junction */
  let lo=1e9,hi=-1e9;for(let s=c.s;c.dir>0?s<=sEnd:s>=sEnd;s+=c.dir*3){const f=freeAt(r,s),la=laneAt(r,c.dir,s);const a=(f[0]-la)*c.dir,b=(f[1]-la)*c.dir;const mn=Math.min(a,b),mx=Math.max(a,b);/* travel frame */
    if(lo===1e9){lo=mn;hi=mx}else{lo=Math.max(lo,mn);hi=Math.min(hi,mx)}}
  const kerbL=(c.dir>0?-r.w/2-laneAt(r,c.dir,c.s):(laneAt(r,c.dir,c.s)-r.w/2)),kerbR=(c.dir>0?r.w/2-laneAt(r,c.dir,c.s):(laneAt(r,c.dir,c.s)+r.w/2));
  lo=Math.max(lo,kerbL-0.25);hi=Math.min(hi,kerbR+0.25);
  const need=hw+S.W*0.5+0.45;const left=latT-need,right=latT+need;const cand=[];if(left-S.W*0.5>=lo-0.05)cand.push(left);if(right+S.W*0.5<=hi+0.05)cand.push(right);if(!cand.length)return false;
  cand.sort((a,b)=>Math.abs(a)-Math.abs(b)+(a<0?-0.4:0.4));const shift=cand[0];if(Math.abs(shift)<0.15)return false;
  /* is the corridor clear? (other cars in the shifted lane between here and the end of the pass; oncoming ones count with their travel) */
  const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);const passLen=Math.abs(sEnd-c.s);
  for(const k of CARS){if(k===c||k===o||k.hidden)continue;if(k.mode==='parked'&&!k.dbl&&!k.moved)continue;const dx=k.x-c.x,dz=k.z-c.z;if(dx*dx+dz*dz>4900)continue;
    const al=dx*fx+dz*fz,lat=-dx*fz+dz*fx;/* travel frame relative to me: lat + = left? (fx,fz) forward; right = (-fz,fx)... */
    const latR=dx*(-fz)*-1+dz*fx*-1;/* + = right of travel */const head=Math.sin(k.yaw)*fx+Math.cos(k.yaw)*fz;const Sk=CARTYPES[k.type];
    const vk=Math.abs(k.vf||0);const reach=passLen+8+(head<0?vk*(passLen/3+2.5):0);if(al<-S.L||al>reach)continue;if(Math.abs((latR-c.lo)-shift)<(S.W+Sk.W)*0.5+0.35)return false}
  c.ov={o,shift,sEnd};c.loT=shift;TRF.st.ov++;return true}
const _tq={x:0,z:0};
function trfDrive(c,dt,t){const S=CARTYPES[c.type];const r=ROADS[c.ri];if(!r){trfHide(c,'noroad');return}const C=TRF.cfg;
  if(c.lo===undefined){c.lo=0;c.loT=0}
  /* ---- plan the junction ahead */
  if(!c.path&&!c.next&&trfRemain(c)<42){trfPlan(c);c.deadEnd=!c.next}
  const nx=c.next;
  c.ind=c.dbl?3:(nx&&!c.path&&trfRemain(c)<32?(nx.turn>0.45?1:nx.turn<-0.45?2:0):(c.path&&Math.abs(c.path.turn)>0.45&&c.path.u<c.path.len*0.8?(c.path.turn>0?1:2):(c.ov&&Math.abs(c.lo-c.loT)>0.2?(c.loT<c.lo?1:2):0)));
  /* ---- look ahead along my own path */
  const v=c.vf;const maxD=clamp(10+v*2.6,14,C.maxLook);trfSamples(c,S,maxD);const gap0=trfScan(c,S);const H=_thit;
  let acc=trfIDM(v,c.cruise||10,99,0,C.s0),why='';
  /* curves: the junction curve speed, braking for it in time */
  if(nx&&nx.cv&&!c.path){const dist=Math.max(0,trfRemain(c)-nx.d0);const vC=Math.min(nx.cv.vC,c.cruise||10);const lim=Math.sqrt(vC*vC+2*2.0*dist);if(v>lim)acc=Math.min(acc,-(v*v-lim*lim)/(2*Math.max(1,dist))-0.5);else acc=Math.min(acc,trfIDM(v,lim,99,0,C.s0))}
  if(c.path)acc=Math.min(acc,trfIDM(v,c.path.vC,99,0,C.s0));
  /* the obstacle ahead */
  let blocker=null;
  if(gap0<99){const g=gap0-S.L*0.5+0.9;const stat=Math.abs(H.v)<0.6;const s0=H.kind==='traffic'&&!stat?C.s0:(H.ped?2.2:C.sStat);acc=Math.min(acc,trfIDM(v,c.cruise||10,g,v-Math.max(0,H.v),s0));
    blocker=H.o;if(v<0.5){if(H.ped)why='ped';else if(H.kind==='traffic'&&H.o&&(LEGIT[H.o.why]||Math.abs(H.o.vf)>0.5))why='queue';else why=H.kind==='player'?'player':(H.kind==='pplayer'?'pplayer':'blocked')}
    /* the player's car reversing into me: back off a little if there is room behind */
    if(H.kind==='player'&&H.v<-0.6&&g<5){let free=true;const bx=c.x-Math.sin(c.yaw)*(S.L*0.5+3),bz=c.z-Math.cos(c.yaw)*(S.L*0.5+3);for(const k of CARS){if(k===c||k.hidden)continue;if(k.mode==='parked'&&!k.dbl&&!k.moved)continue;if(Math.hypot(k.x-bx,k.z-bz)<3.2){free=false;break}}
      if(free&&!c.path){c.vf=Math.max(-2.2,Math.min(c.vf,0)-3*dt);c.back=0.4;TRF.st.back+=dt}}}
  /* ---- junction entry: lights, stop signs, reservation box */
  if(nx&&!c.path&&!c.commit&&nx.cv){const dStop=trfRemain(c)-nx.d0-0.6-S.L*0.5;/* front bumper to the stop line */
    if(nx.deg>=3){const near=dStop<Math.max(7,v*v/(2*2.6)+4);
      if(near){if(TRF.stopNodes&&TRF.stopNodes.has(nx.key)&&!TRF.sigNodes.has(nx.key)&&c.stopDone!==nx.key){const first=!(gap0<99&&H.o&&gap0-S.L*0.5<dStop+0.5);/* nobody between me and the stop line */
          if(v<0.4&&(dStop<C.s0+0.8||first)){c.stopT=(c.stopT||0)+dt;if(c.stopT>1.0){c.stopDone=nx.key;c.stopT=0}}else if(v>=0.4)c.stopT=0}
        const gapExit=gap0<99?gap0-S.L*0.5-dStop:99;const g=trfGate(c,S,t,gapExit);
        if(!g)trfCommit(c);else{acc=Math.min(acc,trfIDM(v,c.cruise||10,Math.max(0.05,dStop+0.4),v,0.4));if(v<0.5&&dStop<3){why=g;if(g==='yield')c.gw=(c.gw||0)+dt}}}}
    else if(dStop<2)trfCommit(c)}
  /* mutual wait at a junction (a committed car is held by me while I yield to it): back off up to 3 m if the lane behind is free */
  if(c.backReq){c.backReq=0;if(!c.path&&(c.backD||0)<3){let free=true;const bx=c.x-Math.sin(c.yaw)*(S.L*0.5+2.5),bz=c.z-Math.cos(c.yaw)*(S.L*0.5+2.5);
      for(const k of CARS){if(k===c||k.hidden)continue;if(k.mode==='parked'&&!k.dbl&&!k.moved)continue;if(Math.hypot(k.x-bx,k.z-bz)<3.0){free=false;break}}
      if(free){c.vf=Math.max(-1.5,Math.min(c.vf,0)-3*dt);c.back=0.25;c.backD=(c.backD||0)+Math.abs(c.vf)*dt;TRF.st.back+=dt}}}else if(c.vf>1)c.backD=0;
  if(c.deadEnd&&!c.path){const dl=trfRemain(c)-S.L*0.5-1;acc=Math.min(acc,trfIDM(v,c.cruise||10,Math.max(0.05,dl),v,0.3));
    if(v<0.5&&dl<6){why='deadend';c.deadT=(c.deadT||0)+dt;
      if(c.deadT>0.8&&!r.ow&&r.w>=4.8&&S.L<7){/* turn round in the street (one smooth U-turn path onto the other lane) */
        const ha=[Math.sin(c.yaw),Math.cos(c.yaw)];jxRelease(c);c.path=trfCurve(c.x,c.z,ha,c.ri,-c.dir);c.path.u=0;c.path.vC=Math.min(c.path.vC,3.2);c.dir=-c.dir;c.s=c.path.sB;c.next=null;c.deadEnd=false;c.deadT=0;c.lo=c.loT=0;c.ov=null;TRF.st.uturn++}
      else if(c.deadT>6&&(!trfVisible(c.x,c.z,5)||Math.hypot(c.x-player.x,c.z-player.z)>=C.hideNear)){TRF.st.deadHide++;trfHide(c,'deadend');return}}}
  /* T6: the player driving the wrong way towards me on my road: slow to 15 km/h and keep right; no room → stop 6 m short and wait */
  {const P=player.car;c.wrongP=false;if(P&&!P.hidden&&!c.path){const dx=P.x-c.x,dz=P.z-c.z,fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);const al=dx*fx+dz*fz,latR=-dx*fz+dz*fx;
    if(al>0&&al<30&&Math.abs(latR)<r.w/2+1.5&&Math.cos(P.yaw-c.yaw)<-0.5){const Sp=CARTYPES[P.type];c.wrongP=true;c.wrongT=(c.wrongT||0)+dt;if(c.wrongT<dt*1.5)TRF.st.wrongWay++;
      const la=laneAt(r,c.dir,c.s)*c.dir;const f=freeAt(r,c.s+c.dir*5);const rEdge=c.dir>0?f[1]:-f[0];const sh=clamp(Math.min(r.w/2-S.W/2-0.3,rEdge-S.W/2)-la,0,2.5);
      if(!c.ov)c.loT=Math.max(c.loT,sh);acc=Math.min(acc,trfIDM(v,4.2,99,0,C.s0));
      const latP=la+c.lo+latR;const clear=(la+sh-S.W/2)-(latP+Sp.W/2);
      if(clear<0.8){acc=Math.min(acc,trfIDM(v,c.cruise||10,Math.max(0.05,al-(S.L+Sp.L)/2-6),v,0.3));if(v<0.5)why='player'}}
    else c.wrongT=0}}
  /* ---- the bus pulls in at the real bus stops */
  if(c===TRF.bus&&MAP.props&&MAP.props.bus){const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
    if(c.busStop){c.busStop.t-=dt;acc=Math.min(acc,-4);c.ind=2;why='bus';if(c.busStop.t<=0){c.busStop=null;c.loT=0;c.ind=1}}
    else if(!c.path)for(let k=0;k<MAP.props.bus.length;k++){const b=MAP.props.bus[k];if(c.lastStop===k)continue;const dx=b[0]/10-c.x,dz=b[1]/10-c.z,al=dx*fx+dz*fz,lat=-(dx*fz)*-1;const latR=dx*(-fz)*-1+dz*fx*-1;
      if(al>0&&al<32&&latR>0.4&&latR<9){c.ind=2;c.loT=clamp(latR-S.W*0.5-0.6,0,1.1);acc=Math.min(acc,trfIDM(v,c.cruise,Math.max(0.05,al-S.L*0.5+1),v,0.3));if(al<S.L*0.5+1.5&&v<0.5){c.busStop={k,t:7};c.lastStop=k;if(typeof AC!=='undefined'&&AC&&Math.hypot(c.x-player.x,c.z-player.z)<40)sfx('brakeAir')}break}}}
  /* ---- go round a stationary obstacle that is not queueing */
  if(c.ov){const o=c.ov.o;if(o.hidden||((c.s-c.ov.sEnd)*c.dir>0)){c.loT=0;if(Math.abs(c.lo)<0.08){c.ov=null;c.lo=0}}
    else{/* do not drive into its back before we are out beside it */const dx=o.x-c.x,dz=o.z-c.z,fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);const al=dx*fx+dz*fz;const So=CARTYPES[o.type];const g=al-(S.L+So.L)*0.5;
      const latNow=Math.abs(-dx*fz+dz*fx);if(latNow<(S.W+So.W)*0.5+0.15&&g<3)acc=Math.min(acc,trfIDM(v,4,Math.max(0.05,g),v,0.6));acc=Math.min(acc,trfIDM(v,Math.abs(c.lo-c.loT)>0.3?3.5:7,99,0,1));
      if(H.kind==='traffic'&&H.o&&Math.cos(H.o.yaw-c.yaw)<-0.3&&v<0.5){c.ovB=(c.ovB||0)+dt;if(c.ovB>2.5){c.loT=0;c.ov=null;c.ovB=0;TRF.st.ovAbort++}}else c.ovB=0}}
  else if(blocker&&!c.path&&gap0<22&&(why==='blocked'||why==='player'||(H.kind==='static')||(H.kind==='traffic'&&blocker.why&&!LEGIT[blocker.why]&&blocker.stuck>1.5)||(H.kind==='traffic'&&blocker===TRF.bus&&blocker.busStop))&&Math.abs(H.v)<0.6){
    c.wb=(c.wb||0)+dt;if(c.wb>(H.kind==='player'?1.6:0.7))trfTryPass(c,S,blocker)}else c.wb=0;
  if(why==='pplayer'){c.pw=(c.pw||0)+dt;if(c.pw>2.5&&!c.honk){c.honk=1;if(typeof sfx==='function'&&Math.hypot(c.x-player.x,c.z-player.z)<30&&typeof AC!=='undefined'&&AC)sfx('horn')}}else{c.pw=0;c.honk=0}
  /* T5: bumped by the player: hazards 2.5 s, then drive on in the lane */
  if(c.bumpT>0){c.bumpT-=dt;acc=Math.min(acc,-6);why='bump';c.ind=3;if(c.bumpT<=0){c.ind=0;TRF.st.bumped++}}
  if(c.release>0)c.release-=dt;
  /* ---- integrate speed */
  acc=clamp(acc,-9,C.a);const pv=c.vf;if(c.back>0){c.back-=dt}else{c.vf=Math.max(0,c.vf+acc*dt)}c.brk=acc<-0.8||(c.vf<0.2&&acc<0);
  /* ---- waiting / stuck bookkeeping (why the car is stationary) */
  c.why=c.vf<0.5?(why||'slow'):'';c.blk=c.vf<0.5?blocker:null;if(c.vf<0.3){c.wait=(c.wait||0)+dt;if(!LEGIT[c.why]||c.wait>(c.why==='red'?60:10))c.stuck=(c.stuck||0)+dt}else{c.wait=0;c.stuck=Math.max(0,(c.stuck||0)-dt*2)}
  /* ---- lateral offset (overtaking, bus bay) */
  const lr=Math.min(1.5,0.4+0.22*Math.abs(c.vf));const dlo=clamp(c.loT-c.lo,-lr*dt,lr*dt);c.lo+=dlo;
  /* ---- move along the lane / the junction curve */
  const dist=c.vf*dt;let x=c.x,z=c.z;
  if(c.path){c.path.u+=dist;if(c.path.u>=c.path.len){const over=c.path.u-c.path.len;c.path=null;jxRelease(c);c.s+=over*c.dir;c.lo=c.loT=0}else{trfPathPos(c.path,c.path.u,_tq);x=_tq.x;z=_tq.z}}
  if(!c.path){c.s+=dist*c.dir;const rr=ROADS[c.ri];const d0=c.next?trfD0(rr):0;
    if(c.next&&c.next.cv&&trfRemain(c)<=d0){/* enter the junction curve from where the car really is */const n=c.next;if(!c.commit)trfCommit(c);const ha=[Math.sin(c.yaw),Math.cos(c.yaw)];
      c.path=trfCurve(c.x,c.z,ha,n.ri,n.dir);c.path.u=0;c.ri=n.ri;c.dir=n.dir;c.s=c.path.sB;c.next=null;c.lo=c.loT=0;c.ov=null;c.stopDone=null;trfPathPos(c.path,0,_tq);x=_tq.x;z=_tq.z}
    else{if(c.s>rr.L||c.s<0){c.s=clamp(c.s,0,rr.L);if(!c.next){if(!trfVisible(c.x,c.z,5)){trfHide(c,'deadend');return}c.vf=0}}
      trfLane(c.ri,c.dir,c.s,c.lo,_tq);x=_tq.x;z=_tq.z}}
  const mx=x-c.x,mz=z-c.z,ml=Math.hypot(mx,mz);c.x=x;c.z=z;
  if(ml>0.004){let yT=Math.atan2(mx,mz);if(c.vf<0)yT+=Math.PI;const dy=wrapA(yT-c.yaw);const yr=dy/Math.max(dt,1e-3);c.yaw+=dy*Math.min(1,dt*10);c.steer=clamp(-Math.atan(yr*S.wb/Math.max(1,Math.abs(c.vf)))*0.8,-0.6,0.6)}else c.steer*=0.9;
  const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);const yf=terr(c.x+fx*1.3,c.z+fz*1.3),yb=terr(c.x-fx*1.3,c.z-fz*1.3);c.pitch=-Math.atan2(yf-yb,2.6);c.roll=0;
  const yr2=c.lastYaw===undefined?0:wrapA(c.yaw-c.lastYaw)/Math.max(dt,1e-3);c.lastYaw=c.yaw;
  c.sp+=((clamp(-(c.vf-pv)/Math.max(dt,1e-3)*0.005,-0.035,0.035))-(c.sp||0))*Math.min(1,dt*5);c.sr=(c.sr||0)+((clamp(c.vf*yr2*0.004,-0.04,0.04))-(c.sr||0))*Math.min(1,dt*4);c.fixY=false;syncCar(c)}
/* numbers for tests and the debug overlay */
function trfStats(){let act=0,mov=0,wait={};for(const c of TRF.pool){if(c.hidden)continue;act++;if(c.vf>0.5)mov++;else{const w=c.why||'?';wait[w]=(wait[w]||0)+1}}return{active:act,moving:mov,wait,st:Object.assign({},TRF.st)}}
