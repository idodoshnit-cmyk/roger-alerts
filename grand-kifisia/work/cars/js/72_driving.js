'use strict';
/* Grand Kifisia — player driving (team:cars). Rebuilt to docs/qa/drive_SPEC.md (E1 "the car is still hard to drive").
   ONE THUMB DRIVES: put the thumb down in the steer zone and the car drives at the street's cruise speed (22 / 32 / 45 / 50 km/h by street);
   slide sideways to steer (the base stays where the thumb landed; 80 px landscape / 64 px portrait = full lock); lift the thumb and it
   stops gently and holds. BOOST (right thumb) allows the faster cap of the street; BRAKE stops hard and holds (never reverses); R reverses.
   A crash guard sweeps the arc the player is steering (walls, posts, kerb rails, trees, parked and moving cars, people) and slows/stops
   before it; kerbs are taken at walking pace; a pinned car backs up by itself with opposite lock (automatic 3-point turn); the last
   resort is a fade-reset onto the road just driven (breadcrumbs), never a spin-in-place teleport.
   Physics: fixed 120 Hz step with an accumulator, assists at 30 Hz of game time, the car mesh and the camera use the interpolated pose.
   Steering commands path curvature (same thumb = same circle at town speeds) and a corner governor slows the car for tight turns.
   Damage: nothing below a 6 m/s impact, exotics cosmetic only, +2 hp/s after 8 s, no wreck state.
   This file also owns, without editing other files: the in-car pad (#bBrake #bBoost #bExit #bRev #bHorn + #drvSpeed, CSS injected),
   in-car touch routing (capture-phase listener: steer zone / pad box / look), in-car keys, and the in-car chase camera (wraps updateCamera).
   API kept: driveCar(dt), nearestCar(), enterCar(), exitCar(force), carHit(c,imp,front,hx,hz), carFree(c,x,z,yaw), carCircles(c,out),
   wheelGround(c), carWorldCollide(c,S,d,h), carCarCollide(c,S,d), updateLoose(dt), unstuckCar(c) (non-player cars only), DRV.
   Debug (spec §9): DRV.in + DRV.dbg.lockIn, DRV.dbg.forceRoad={w,ty}, DRV.dbg.noGuard, DRV.m / DRV.mReset(), __gk.drive(), __gk.hudRects().
   Deliberate deviations from the spec §8 constants (each measured with the F probes, dt 1/60): exotic R_min 5.2 (spec 5.6: F13 Ferrari turned only
   57° in 6 s), a_lat 6.5 (6.0), jerk down 20 (14), ω_n while steering fast 15 (12), kV 3.0 when the corner governor is slowing the car (1.6):
   together F5 hatch from 45 km/h 15.0 → 14.4 m forward. Camera: reverse feed-forward of the car's yaw rate 0.55 (C5 14° → 6°). */
const DRV={h:1/120,g:9.81,loose:[],eng:{rpm:800,red:6000,idle:800,load:0,gear:1,voice:'i4',slip:0,scrape:0,shift:0,v:0,on:false,vol:1,horn:'car'},
  hitT:0,revT:0,stk:{x:0,z:0,t:0},unstuckN:0,exitReq:0,jxs:0,circ:[],oc:[],
  P:{h:1/120,assistDt:1/30,
    throwL:80,throwP:64,dead:0.05,
    wnIn:18,wnInFast:15,wnOut:18,tauR:0.07,aLat:6.5,aLatEx:7.5,aCorner:3.2,
    cruise:[22,32,45,50],boost:[30,50,65,80],boostEx:[30,50,80,110],cruisePave:15,boostPave:20,
    kV:1.6,kVBoost:3.0,kVCorner:3.0,jerkUp:8,jerkUpBoost:20,jerkDn:20,jerkBrake:20,decMax:7.5,
    coast:4.5,coastK:0.012,brake:8.0,brakeEx:10,revV:3.3,revA:2.5,
    guardA:4.0,guardABoost:7.0,guardStop:1.2,guardCreep:1.2,guardHz:75,personR:0.6,personT:1.2,
    kerbLook:3,kerbCreep:2.5,pave:0.06,
    pinT:1.0,pinD:0.25,unpinV:1.4,unpinA:2.5,unpinT:2.5,unpinD:2.5,
    resetBackups:3,resetWin:12,resetProg:2.5,resetProgT:8,crumbD:2,crumbN:40,crumbBack:6,
    dmgMin:6,dmgK:1.5,dmgMax:25,regen:2,regenT:8,exitV:4,exitHold:0.5,exitBrake:8},
  in:{touch:false,jx:0,boost:false,brk:false,rev:false},
  dbg:{lockIn:false,forceRoad:null,noGuard:false},
  s:null,m:null,rp:{x:0,y:0,z:0,yaw:0},capWhy:'street',guardBlocker:'',guardHoldT:0};
for(let i=0;i<8;i++){DRV.circ.push({x:0,z:0,r:0,o:0,l:0});DRV.oc.push({x:0,z:0,r:0,o:0,l:0})}
function carDyn(c){return CARTYPES[c.type].dyn}
function gearTop(d,k){return d.vmax*Math.pow(k/d.eng.gears,0.8)}
/* footprint circles (local offsets o along the axis, l to the right): cars = 3 body circles r 0.95·W/2 + 4 corner circles r 0.28
   (the old 3-circle footprint left the corners 0.37 m deep in walls); long vehicles 5 body circles; two-wheelers 2 */
function carCircles(c,out){const S=CARTYPES[c.type];const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),rx=-Math.cos(c.yaw),rz=Math.sin(c.yaw);
  if(S.L>7||S.cls==='moto'){const n=S.L>7?5:2;const r=S.W/2*0.98;const half=Math.max(0,S.L/2-r);
    for(let i=0;i<n;i++){const o=lerp(-half,half,i/(n-1));const q=out[i];q.x=c.x+fx*o;q.z=c.z+fz*o;q.o=o;q.l=0;q.r=r}return n}
  const r=S.W/2*0.95,half=Math.max(0,S.L/2-r);let n=0;
  for(let i=0;i<3;i++){const o=lerp(-half,half,i/2);const q=out[n++];q.x=c.x+fx*o;q.z=c.z+fz*o;q.o=o;q.l=0;q.r=r}
  const cr=0.28,a=S.L/2-cr,b=S.W/2-cr;
  for(let k=0;k<4;k++){const la=k<2?a:-a,lb=k%2?-b:b;const q=out[n++];q.x=c.x+fx*la+rx*lb;q.z=c.z+fz*la+rz*lb;q.o=la;q.l=lb;q.r=cr}
  return n}
/* ground under the four wheels → chassis height, pitch and roll (kerbs and slopes) */
const _wp=[0,0,0,0];
function wheelGround(c){const S=CARTYPES[c.type];const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),lx=Math.cos(c.yaw),lz=-Math.sin(c.yaw);const zf=S.zf,zr=S.zr,t=S.cls==='moto'?0:S.track/2;
  const g=(lo,fo)=>groundY(c.x+lx*lo+fx*fo,c.z+lz*lo+fz*fo);const fl=g(t,zf),fr=g(-t,zf),rl=g(t,zr),rr=g(-t,zr);
  _wp[0]=(fl+fr+rl+rr)/4;_wp[1]=Math.atan2((rl+rr)/2-(fl+fr)/2,S.wb);_wp[2]=t?Math.atan2((fl+rl)/2-(fr+rr)/2,S.track):0;
  _wp[0]-=Math.sin(_wp[1])*((zf+zr)/2);return _wp}

/* ============================== KERB RAILS (car-only collision grid) ==============================
   Short posts (bollards, lamp and sign posts, bins: 'p' segments ≤ 0.41 m, plus every MAP.bollards position) lying on a car road's kerb line
   are joined into continuous rails (neighbours 0.3–2.6 m apart); isolated posts get a car-only circle. People and the camera never see it. */
const KERB={grid:new Map(),stamp:0,posts:0,rails:0,built:false};
function kerbAddSeg(ax,az,bx,bz){const s={ax,az,bx,bz,kind:'k',s:0};const x0=Math.min(ax,bx),x1=Math.max(ax,bx),z0=Math.min(az,bz),z1=Math.max(az,bz);
  for(let gx=Math.floor(x0/CELL);gx<=Math.floor(x1/CELL);gx++)for(let gz=Math.floor(z0/CELL);gz<=Math.floor(z1/CELL);gz++){const k=gx*65536+gz;let a=KERB.grid.get(k);if(!a)KERB.grid.set(k,a=[]);a.push(s)}}
function kerbCollide(p,r){if(!KERB.grid.size)return null;const st=++KERB.stamp;let hit=null;
  for(let gx=Math.floor((p.x-r)/CELL);gx<=Math.floor((p.x+r)/CELL);gx++)for(let gz=Math.floor((p.z-r)/CELL);gz<=Math.floor((p.z+r)/CELL);gz++){const a=KERB.grid.get(gx*65536+gz);if(!a)continue;
    for(const s of a){if(s.s===st)continue;s.s=st;const dx=s.bx-s.ax,dz=s.bz-s.az,L2=dx*dx+dz*dz||1e-9;const u=clamp(((p.x-s.ax)*dx+(p.z-s.az)*dz)/L2,0,1);
      const qx=s.ax+dx*u,qz=s.az+dz*u,ex=p.x-qx,ez=p.z-qz,d=Math.hypot(ex,ez);if(d<r){hit=s;if(d>1e-5){p.x=qx+ex/d*r;p.z=qz+ez/d*r}else{const L=Math.sqrt(L2);p.x=qx-dz/L*r;p.z=qz+dx/L*r}}}}
  return hit}
function buildKerbRails(){if(KERB.built||typeof roadProj!=='function'||!grid||!grid.size)return;KERB.built=true;const mids=[];const seen=new Set();
  grid.forEach(a=>{for(const sg of a){if(sg.kind!=='p'||seen.has(sg))continue;seen.add(sg);const L=Math.hypot(sg.bx-sg.ax,sg.bz-sg.az);if(L>0.41)continue;mids.push([(sg.ax+sg.bx)/2,(sg.az+sg.bz)/2])}});
  if(MAP&&MAP.bollards)for(const b of MAP.bollards)mids.push([b[0]/10,b[1]/10]);
  /* merge duplicates (a post's 4 box sides, a bollard listed twice) */
  const cells=new Map(),cen=[];
  for(const m of mids){const k=Math.floor(m[0]/0.6)*100000+Math.floor(m[1]/0.6);let f=null;
    for(let dx=-1;dx<=1&&!f;dx++)for(let dz=-1;dz<=1&&!f;dz++){const l=cells.get(k+dx*100000+dz);if(l)for(const c of l)if(Math.hypot(c.sx/c.n-m[0],c.sz/c.n-m[1])<0.3){f=c;break}}
    if(f){f.sx+=m[0];f.sz+=m[1];f.n++}else{const c={sx:m[0],sz:m[1],n:1};cen.push(c);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(c)}}
  const P=cen.map(c=>[c.sx/c.n,c.sz/c.n]).filter(p=>{const q=roadProj(p[0],p[1],9,r=>r.ty<=5);if(!q)return false;const h=(q.r.w||6)/2;const at=Math.abs(q.t);return at>h-0.3&&at<h+2.5});
  const G=new Map();P.forEach((p,i)=>{const k=Math.floor(p[0]/3)*100000+Math.floor(p[1]/3);if(!G.has(k))G.set(k,[]);G.get(k).push(i)});
  const deg=new Array(P.length).fill(0);let n=0;
  P.forEach((p,i)=>{const kx=Math.floor(p[0]/3),kz=Math.floor(p[1]/3);for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){const l=G.get((kx+dx)*100000+kz+dz);if(!l)continue;
    for(const j of l){if(j<=i)continue;const q=P[j];const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d>0.3&&d<2.6){kerbAddSeg(p[0],p[1],q[0],q[1]);deg[i]++;deg[j]++;n++}}}});
  P.forEach((p,i)=>{if(deg[i])return;const r=0.15;kerbAddSeg(p[0]-r,p[1]-r,p[0]+r,p[1]-r);kerbAddSeg(p[0]+r,p[1]-r,p[0]+r,p[1]+r);kerbAddSeg(p[0]+r,p[1]+r,p[0]-r,p[1]+r);kerbAddSeg(p[0]-r,p[1]+r,p[0]-r,p[1]-r)});
  KERB.posts=P.length;KERB.rails=n;try{console.log('[load] KERB rails',JSON.stringify({posts:KERB.posts,rails:KERB.rails}))}catch(e){}}

/* ============================== MODEL HELPERS ============================== */
const KMH=3.6;
function drvRmin(S){if(S.cls==='moto')return 3.0;if(S.L>7)return Math.max(5.8,1.5*S.wb);if(S.exotic)return 5.2;return S.L>4.8?5.8:S.L<3.8?4.8:5.2}
function drvKmax(S,v){return Math.min(1/drvRmin(S),(S.exotic?DRV.P.aLatEx:DRV.P.aLat)/Math.max(0.25,v*v))}
function drvShape(u){const a=Math.abs(u);if(a<DRV.P.dead)return 0;const y=Math.min(1,(a-DRV.P.dead)/(1-DRV.P.dead));return Math.sign(u)*y*(0.5+0.5*y)}
function drvNewState(c){return{acc:0,ah:0,a:0,dl:0,dlv:0,r:0,wallT:0,clock:0,gv:99,gvSet:false,guard:99,guardWhy:'',kerbCap:99,cruiseCap:32/KMH,boostCap:50/KMH,roadK:1,road:null,onCarriage:true,
  wrongT:0,wrongWay:false,unpin:0,unpinDir:0,unpinFrom:null,unpinLog:[],prog:{x:c.x,z:c.z,t:0},ring:[],crumbs:[{x:c.x,z:c.z,yaw:c.yaw,s:0}],odo:0,lastCrumbOdo:0,
  reset:0,resetPhase:0,resetTo:null,lastImpT:-99,hp:c.hp===undefined?100:c.hp,lastSide:0,mode:'coast',assistLampT:0,lamp:false,stuckRun:0,prevX:c.x,prevZ:c.z,prevYaw:c.yaw,
  noBoost:false,smokeT:0,tgt:0,cap:0,lastU:0}}
function drvMReset(){DRV.m={t0:0,contacts:[],crashes:0,people:0,backups:0,resets:0,teleports:0,stuck:[],pavementS:0,maxImp:0,assistMs:[],assistMsP95:0,dist:0,vmax:0,unpinLog:[],resetLog:[],teleLog:[]};return DRV.m}
DRV.mReset=drvMReset;drvMReset();
function drvNow(){return DRV.s?DRV.s.clock:0}

/* road class under the car → cruise / BOOST caps (spec §3.3). Keeps the current road while the car is still on its carriageway (no
   cap flicker in junctions), else the nearest car road within 8 m. Off-road / raised pavement / plaza → 15 / 20 km/h. */
function drvRoad(c,st){const P=DRV.P,f=DRV.dbg.forceRoad;let w=6,ty=3,ow=0,on=true,q=null;
  if(f){w=f.w===undefined?8:f.w;ty=f.ty===undefined?2:f.ty;ow=f.ow||0}
  else{if(st.road){q=roadProj(c.x,c.z,8,r=>r===st.road);if(q&&q.d>(q.r.w||6)/2+0.8)q=null}
    if(!q)q=roadProj(c.x,c.z,8,r=>r.ty<=5);
    if(q){w=q.r.w||6;ty=q.r.ty;ow=q.r.ow||0;st.road=q.r}else{st.road=null;on=false}}
  const pave=!f&&lvl(c.x,c.z)>=P.pave;st.onCarriage=on&&!pave;
  const ex=!!CARTYPES[c.type].exotic;let k;
  if(!on||pave)k=-1;else if(w<4.5||ty>=4)k=0;else if(ty===0)k=3;else if(w<6.5)k=1;else k=2;
  st.roadK=k;st.cruiseCap=(k<0?P.cruisePave:P.cruise[k])/KMH;st.boostCap=(k<0?P.boostPave:(ex?P.boostEx:P.boost)[k])/KMH;
  /* wrong way on a one-way road (for the HUD pill / tests) */
  if(q&&ow&&Math.abs(c.vf)>2){const hx=Math.sin(c.yaw)*Math.sign(c.vf),hz=Math.cos(c.yaw)*Math.sign(c.vf);const al=(hx*q.tx+hz*q.tz)*(ow===1?1:-1);if(al<-0.4)st.wrongT+=DRV.P.assistDt;else st.wrongT=Math.max(0,st.wrongT-DRV.P.assistDt*2)}
  else st.wrongT=Math.max(0,st.wrongT-DRV.P.assistDt);
  st.wrongWay=st.wrongT>2}

/* ============================== CRASH GUARD ==============================
   Sweep the footprint along the arc of the commanded curvature; returns the free arc length and what blocks it (spec §3.6). */
const _dgp={x:0,z:0},GNEAR=[],GPPL=[];
const GPTS=new Float32Array(24);
function drvGuardPts(S,rev){const sg=rev?-1:1,e=S.W/2-0.3,hl=S.L/2-0.25,hw=S.W/2-0.18,tl=S.L/2-0.22;const a=GPTS;
  const set=(i,x,y,r)=>{a[i*3]=x;a[i*3+1]=y;a[i*3+2]=r};
  set(0,sg*hl,e,0.3);set(1,sg*hl,e/3,0.3);set(2,sg*hl,-e/3,0.3);set(3,sg*hl,-e,0.3);set(4,0,hw,0.13);set(5,0,-hw,0.13);set(6,-sg*tl,hw,0.13);set(7,-sg*tl,-hw,0.13)}
function drvGather(c,R){GNEAR.length=0;GPPL.length=0;const R2=R*R;
  for(const o of CARS){if(o===c||o.hidden)continue;const dx=o.x-c.x,dz=o.z-c.z;if(dx*dx+dz*dz>R2)continue;const So=CARTYPES[o.type];const mv=(o.mode==='traffic'||o.mode==='bus')&&Math.abs(o.vf||0)>0.3;
    const v=mv?o.vf:(o.lv?Math.hypot(o.lv.x,o.lv.z)>0.3?1:0:0);let vx=0,vz=0;if(mv){vx=Math.sin(o.yaw)*o.vf;vz=Math.cos(o.yaw)*o.vf}else if(o.lv&&v){vx=o.lv.x;vz=o.lv.z}
    GNEAR.push({o,x:o.x,z:o.z,yaw:o.yaw,co:Math.cos(o.yaw),si:Math.sin(o.yaw),hw:So.W/2+0.1,hl:So.L/2+0.1,vx,vz,mv:!!(vx||vz)})}
  if(typeof NPCS!=='undefined'){const now=DRV.s.clock;for(const p of NPCS){if(p.state==='down'||(p.h&&p.h.inCar)||p.inCar)continue;const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>R2)continue;
    let vx=0,vz=0;if(p._gT!==undefined&&now-p._gT>0.01&&now-p._gT<0.5){vx=(p.x-p._gx)/(now-p._gT);vz=(p.z-p._gz)/(now-p._gT);const sp=Math.hypot(vx,vz);if(sp>4){vx*=4/sp;vz*=4/sp}}
    p._gx=p.x;p._gz=p.z;p._gT=now;GPPL.push({p,x:p.x,z:p.z,vx,vz})}}}
function drvBlocked(c,S,x,z,yaw,ts){const fx=Math.sin(yaw),fz=Math.cos(yaw),rx=-Math.cos(yaw),rz=Math.sin(yaw);const a=GPTS;const PR=DRV.P.personR,tp=Math.min(ts,DRV.P.personT);
  for(let k=0;k<8;k++){const la=a[k*3],lb=a[k*3+1],rr=a[k*3+2];const px=x+fx*la+rx*lb,pz=z+fz*la+rz*lb;
    _dgp.x=px;_dgp.z=pz;if(collide(_dgp,rr))return'wall';_dgp.x=px;_dgp.z=pz;if(kerbCollide(_dgp,rr))return'rail';
    for(let i=0;i<GNEAR.length;i++){const g=GNEAR[i];/* a moving car is tested where it will be when the player gets there, ±0.5 s (timing is never exact) */
      const t0=g.mv?Math.min(ts,3):0;for(let q=g.mv?-1:0;q<=(g.mv?1:0);q++){const t=Math.max(0,t0+q*0.5);const dx=px-(g.x+g.vx*t),dz=pz-(g.z+g.vz*t);if(dx*dx+dz*dz>40)continue;
        const lx=dx*g.co-dz*g.si,lz=dx*g.si+dz*g.co;if(Math.abs(lx)<g.hw&&Math.abs(lz)<g.hl)return g.o}}
    for(let i=0;i<GPPL.length;i++){const g=GPPL[i];/* person now and along its velocity for up to 1.2 s (segment test) */
      const ex=g.vx*tp,ez=g.vz*tp,L2=ex*ex+ez*ez;let u=0;if(L2>1e-6)u=clamp(((px-g.x)*ex+(pz-g.z)*ez)/L2,0,1);const dx=px-(g.x+ex*u),dz=pz-(g.z+ez*u);if(dx*dx+dz*dz<PR*PR)return'person'}}
  return null}
/* free arc length ahead (rev: behind) for signed curvature kappa (+ = right on screen); fills DRV.s.guardHit */
function drvFreeArc(c,S,kappa,dmax,rev,gather){if(gather!==false)drvGather(c,dmax+8);drvGuardPts(S,rev);let x=c.x,z=c.z,yaw=c.yaw;const sg=rev?-1:1;const vref=Math.max(Math.abs(c.vf),2);let s=0;
  while(s<dmax){const ds=s<20?0.5:1;yaw+=-kappa*ds*sg;x+=Math.sin(yaw)*ds*sg;z+=Math.cos(yaw)*ds*sg;s+=ds;const b=drvBlocked(c,S,x,z,yaw,s/vref);if(b){DRV.s.guardHit=b;return s-ds}}
  DRV.s.guardHit=null;return 99}
/* soft kerb: distance along the arc at which a front corner leaves the carriageway (lvl steps up), within kerbLook m */
function drvKerbFree(c,S,kappa,rev){if(DRV.dbg.forceRoad||lvl(c.x,c.z)>=DRV.P.pave)return 99;const sg=rev?-1:1;let x=c.x,z=c.z,yaw=c.yaw;const ds=0.5,nose=S.L/2-0.2,hw=S.W/2-0.25;
  for(let s=ds;s<=DRV.P.kerbLook+1e-6;s+=ds){yaw+=-kappa*ds*sg;x+=Math.sin(yaw)*ds*sg;z+=Math.cos(yaw)*ds*sg;const fx=Math.sin(yaw)*sg,fz=Math.cos(yaw)*sg,rx=-Math.cos(yaw),rz=Math.sin(yaw);
    for(const l of[-hw,hw])if(lvl(x+fx*nose+rx*l,z+fz*nose+rz*l)>=DRV.P.pave)return s-ds}
  return 99}
function drvBlockKind(b){return !b?'':typeof b==='string'?b:('car:'+b.id)}

/* ============================== ASSISTS (30 Hz of game time) ============================== */
/* guard speed for the free arc length fr: stop 1.2 m short; walls / posts / parked cars may be crept up to (1.2 m/s while more than
   0.72 m is free); never creep towards people or moving cars. Reaction allowance 0.1 s. */
function drvGuardV(fr,kind,aG,av){const P=DRV.P;if(fr>=99)return 99;let gv=Math.sqrt(2*aG*Math.max(0,fr-P.guardStop-(0.1+aG/40)*av));
  if(kind==='static'){if(fr>0.72)gv=Math.max(gv,P.guardCreep);else gv=0}else if(fr<=P.guardStop)gv=0;return gv}
function drvWants(I){return(I.touch||I.boost)&&!I.brk&&!I.rev}
function drvAssist(c,S,I,adt){const st=DRV.s,P=DRV.P;const t0=performance.now();const av=Math.abs(c.vf);
  drvRoad(c,st);
  const rev=st.unpin>0||(I.rev&&c.vf<=0.3&&!I.brk)||(c.vf<-0.5&&!I.touch&&!I.boost);
  const u=st.unpin>0?st.unpinDir:clamp(I.jx+(st.nudge||0),-1,1);const kap=drvKmax(S,Math.max(av,2))*u;const aG=I.boost?P.guardABoost:P.guardA;
  const dmax=clamp(av*av/(2*aG)+0.35*av+4,5,P.guardHz);let free=99,why=null;
  if(!DRV.dbg.noGuard){free=drvFreeArc(c,S,kap,dmax,rev);why=st.guardHit}
  st.guard=free;st.guardWhy=drvBlockKind(why);st.guardObj=why;
  const gk=!why?'':why==='person'?'person':(typeof why==='object'&&(why.mode==='traffic'||why.mode==='bus'))?'mover':'static';
  st.guardOdo=st.odo;st.guardKind=gk;st.aG=aG;const gv=drvGuardV(free,gk,aG,av);
  /* squeeze: a parked car, post or wall edge ahead that the car would just clip while the player steers (nearly) straight on → a small steering
     offset toward the free side, the smallest that clears it (≤ 0.25 of lock when moving, ≤ 0.6 at walking pace); it fades as soon as it is not needed */
  {let nt=0;const ku=drvKmax(S,Math.max(av,2));
    if(!rev&&st.unpin<=0&&drvWants(I)&&Math.abs(I.jx)<0.6&&av<14&&!DRV.dbg.noGuard){
      const u0=clamp(I.jx,-1,1);let f0=free,w0=why;if((st.nudge||0)!==0){f0=drvFreeArc(c,S,ku*u0,dmax,false,false);w0=st.guardHit}
      const k0=!w0?'':w0==='person'?'person':(typeof w0==='object'&&(w0.mode==='traffic'||w0.mode==='bus'))?'mover':'static';
      if(k0==='static'&&f0<dmax&&f0>0.9){const need=Math.min(dmax,f0+4),cap=av<3?0.6:0.25,pref=Math.sign(st.nudge||0)||1;let best=null;
        for(const d of[0.08,0.16,0.25,0.4,0.6]){if(d>cap+1e-6)break;for(const sg of[pref,-pref]){const f=drvFreeArc(c,S,ku*clamp(u0+sg*d,-1,1),dmax,false,false);if(f>=need){best={d:sg*d,f};break}}if(best)break}
        if(best)nt=best.d}
      st.guardHit=why}
    st.nudgeT=nt;const nr=1.6*adt;st.nudge=clamp((st.nudge||0)+clamp(nt-(st.nudge||0),-nr,nr),-0.6,0.6)}
  let kc=99;if(!DRV.dbg.noGuard){const kf=drvKerbFree(c,S,kap,rev);if(kf<99)kc=Math.max(P.kerbCreep,Math.sqrt(2*aG*kf))}
  st.gv=gv;st.kerbCap=kc;st.gvSet=true;
  /* who holds the player (for traffic rule T4 and the tests) */
  const held=gv<0.6&&drvWants(I)&&why&&typeof why==='object';DRV.guardBlocker=why?drvBlockKind(why):'';
  if(held&&(why.mode==='traffic'||why.mode==='bus'))DRV.guardHoldT+=adt;else DRV.guardHoldT=0;DRV.guardHoldCar=held?why:null;
  /* ---- progress + pinned → automatic back-up with opposite lock (spec §3.8) */
  st.clock2=(st.clock2||0)+adt;
  if(Math.hypot(c.x-st.prog.x,c.z-st.prog.z)>P.pinD){st.prog.x=c.x;st.prog.z=c.z;st.prog.t=st.clock}
  const wants=drvWants(I);
  const heldByMover=why&&typeof why==='object'&&(why.mode==='traffic'||why.mode==='bus')||why==='person';
  if(st.unpin>0){st.unpin-=adt;const trav=st.unpinFrom?Math.hypot(c.x-st.unpinFrom[0],c.z-st.unpinFrom[1]):0;
    if(I.brk||!(I.touch||I.boost))st.unpin=0;/* BRAKE or lifting everything cancels it at once */
    else if(trav>=P.unpinD||(trav>=0.8&&drvFreeArc(c,S,drvKmax(S,2)*clamp(I.jx,-1,1),6,false)>=3.5))st.unpin=0;
    if(st.unpin<=0){st.unpin=0;st.prog.t=st.clock;st.prog.x=c.x;st.prog.z=c.z}}
  else if(st.straightPin&&Math.hypot(c.x-st.straightPin[0],c.z-st.straightPin[1])>3)st.straightPin=null;
  /* pointing straight at a wall (no steering, no contact) after one back-up: wait for the player to steer instead of backing up again */
  if(st.straightPin&&!st.straightPin[2])st.straightPin[2]=st.clock;
  const straightWait=Math.abs(I.jx)<=0.1&&!(st.wallT>0)&&!!st.straightPin&&st.clock-st.straightPin[2]<4;/* … for 4 s at most: never stuck */
  if(st.unpin<=0&&wants&&st.reset<=0&&!straightWait&&(st.clock-st.prog.t>P.pinT)&&(st.wallT>0||(gv<0.3&&!heldByMover))){
    if(Math.abs(I.jx)<=0.1)st.straightPin=[c.x,c.z,0];
    let dir;if(Math.abs(I.jx)>0.1)dir=-Math.sign(I.jx);
    else if(st.wallT>0&&Math.abs(st.lastSide)>0.2)dir=st.lastSide>0?1:-1;
    else{const fR=drvFreeArc(c,S,drvKmax(S,2),6,false),fL=drvFreeArc(c,S,-drvKmax(S,2),6,false);dir=fR>=fL?-1:1}
    st.unpinDir=dir;st.unpin=P.unpinT;st.unpinFrom=[c.x,c.z];st.prog.t=st.clock;DRV.m.backups++;st.unpinLog.push([st.clock,c.x,c.z,c.yaw]);
    DRV.m.unpinLog.push([+st.clock.toFixed(2),+c.x.toFixed(1),+c.z.toFixed(1),st.wallT>0?'wall':st.guardWhy]);
    if(!DRV.toldBack){DRV.toldBack=1;if(typeof subtitle==='function')subtitle('Backing up — keep steering to turn round',2.5)}
    /* 3 back-ups in 12 s that got nowhere (less than 60° of turn and 3 m of travel) → safe reset */
    st.unpinLog=st.unpinLog.filter(e=>st.clock-e[0]<P.resetWin);
    if(st.unpinLog.length>=P.resetBackups){const e0=st.unpinLog[0];const turned=Math.abs(wrapA(c.yaw-e0[3])),moved=Math.hypot(c.x-e0[1],c.z-e0[2]);if(turned<1.05&&moved<3){st.unpin=0;drvSafeReset(c,'backups');st.unpinLog.length=0}}}
  /* net progress over 8 s while the player asks to drive, after at least one back-up in that time (traffic, people, red lights and
     simply pointing at a wall excluded) */
  const triedBack=st.unpinLog.some(e=>st.clock-e[0]<P.resetProgT);
  if(wants&&!heldByMover&&st.reset<=0&&triedBack&&!straightWait){st.ring.push([st.clock,c.x,c.z]);while(st.ring.length>2&&st.ring[1][0]<=st.clock-P.resetProgT)st.ring.shift();
    const r0=st.ring[0];if(st.clock-r0[0]>=P.resetProgT-0.05&&Math.hypot(c.x-r0[1],c.z-r0[2])<P.resetProg){st.ring.length=0;drvSafeReset(c,'progress')}}
  else st.ring.length=0;
  /* breadcrumbs: every 2 m of travel, where the car is on the carriageway and free with 4 m free ahead */
  if(st.odo-st.lastCrumbOdo>=P.crumbD&&c.vf>0.5&&st.reset<=0){st.lastCrumbOdo=st.odo;
    if(lvl(c.x,c.z)<P.pave&&carFree(c,c.x,c.z,c.yaw)&&carFree(c,c.x+Math.sin(c.yaw)*2,c.z+Math.cos(c.yaw)*2,c.yaw)&&carFree(c,c.x+Math.sin(c.yaw)*4,c.z+Math.cos(c.yaw)*4,c.yaw)){
      st.crumbs.push({x:c.x,z:c.z,yaw:c.yaw,s:st.odo});if(st.crumbs.length>P.crumbN)st.crumbs.shift()}}
  const ms=performance.now()-t0;const A=DRV.m.assistMs;A.push(ms);if(A.length>400)A.shift();
  return gv}

/* ============================== SAFE RESET (last resort; spec §3.9) ============================== */
function drvSafeReset(c,why){const st=DRV.s;if(st.reset>0)return;const S=CARTYPES[c.type];let to=null;
  const free4=(x,z,y)=>carFree(c,x,z,y)&&carFree(c,x+Math.sin(y)*2,z+Math.cos(y)*2,y)&&carFree(c,x+Math.sin(y)*4,z+Math.cos(y)*4,y);
  for(let i=st.crumbs.length-1;i>=0;i--){const b=st.crumbs[i];if(st.odo-b.s<DRV.P.crumbBack)continue;if(Math.hypot(b.x-c.x,b.z-c.z)<4)continue;if(free4(b.x,b.z,b.yaw)){to={x:b.x,z:b.z,yaw:b.yaw};break}}
  if(!to){/* nearest lane point within 30 m, heading along the lane direction closest to the car's heading */
    for(let rr=4;rr<=30&&!to;rr+=4){for(let k=0;k<12&&!to;k++){const a=k/12*Math.PI*2;const px=c.x+Math.sin(a)*rr,pz=c.z+Math.cos(a)*rr;const q=roadProj(px,pz,6,r=>r.ty<=5);if(!q)continue;
      let y=Math.atan2(q.tx,q.tz);if(Math.cos(y-c.yaw)<0)y+=Math.PI;const off=q.r.ow?0:Math.min(1.8,(q.r.w||6)/4)*1;const nx=-q.tz,nz=q.tx;const sgn=Math.cos(y-Math.atan2(q.tx,q.tz))>0?1:-1;
      const x=q.qx+nx*off*sgn,z=q.qz+nz*off*sgn;if(free4(x,z,y))to={x,z,yaw:y}}}}
  st.reset=0.5;st.resetPhase=0;st.resetTo=to;st.resetWhy=why;st.unpin=0;DRV.m.resets++;DRV.m.resetLog.push([+st.clock.toFixed(2),+c.x.toFixed(1),+c.z.toFixed(1),why,to?'ok':'none']);DUI.fadeT=0.25}
function drvResetTick(c,dt){const st=DRV.s;st.reset-=dt;if(st.resetPhase===0&&st.reset<=0.25){st.resetPhase=1;const to=st.resetTo;
    if(to){c.x=to.x;c.z=to.z;c.yaw=to.yaw;st.prevX=c.x;st.prevZ=c.z;st.prevYaw=c.yaw;st.crumbs=st.crumbs.filter(b=>st.odo-b.s>=0);}
    c.vf=0;c.vr=0;c.yr=0;st.r=0;st.a=0;st.dl=0;st.dlv=0;st.prog={x:c.x,z:c.z,t:st.clock};st.ring.length=0;st.wallT=0;st.skipTele=true;DCAM.ok=false;
    if(typeof sfx==='function')try{sfx('chime')}catch(e){}if(typeof subtitle==='function')subtitle('Back on the road',2)}
  if(st.reset<=0){st.reset=0}}

/* ============================== ONE FIXED PHYSICS STEP ============================== */
function drvStep(c,S,d,h,I){const st=DRV.s,P=DRV.P;let v=c.vf;const av=Math.abs(v);
  const u=st.unpin>0?st.unpinDir:clamp(I.jx+(st.nudge||0),-1,1);st.lastU=u;
  /* steering wheel: critically damped spring toward the shaped stick */
  const wn=u===0?P.wnOut:lerp(P.wnIn,P.wnInFast,clamp(av/16.7,0,1));st.dlv+=(wn*wn*(u-st.dl)-2*wn*st.dlv)*h;st.dl=clamp(st.dl+st.dlv*h,-1,1);
  /* mode and governed target */
  let mode,tgt=0,A=0,kV=P.kV,jUp=P.jerkUp;const ex=!!S.exotic;
  if(st.reset>0)mode='hold';
  else if(DRV.exitReq)mode='exit';
  else if(st.unpin>0){mode='unpin';tgt=-P.unpinV;A=P.unpinA;kV=P.kVBoost}
  else if(I.brk)mode='brake';
  else if(I.rev){if(v>0.3)mode='brake';else{mode='rev';tgt=-P.revV;A=P.revA;kV=P.kVBoost}}
  else if(I.boost&&!st.noBoost){mode='boost';tgt=st.boostCap;const f=1-Math.pow(clamp(av/d.vmax,0,1),2.2);A=0.85*d.acc*(0.45+0.55*f);kV=P.kVBoost;jUp=P.jerkUpBoost}
  else if(I.touch){mode='cruise';tgt=st.cruiseCap;A=clamp(0.5*d.acc,2.8,5.0)}
  else mode='coast';
  let why='street';
  if(mode==='cruise'||mode==='boost'){if(st.roadK<0)why='pavement';
    const kc=Math.abs(u)/drvRmin(S);if(kc>1e-3){const vc=Math.sqrt(P.aCorner/kc);if(vc<tgt){tgt=vc;why='corner'}}
    if(st.kerbCap<tgt){tgt=st.kerbCap;why='kerb'}
    const gvN=drvGuardV(st.guard>=99?99:st.guard-(st.odo-st.guardOdo),st.guardKind,st.aG||P.guardA,av);if(gvN<tgt){tgt=gvN;why='guard'}}
  else if(mode==='rev'||mode==='unpin'){const gvN=drvGuardV(st.guard>=99?99:st.guard-(st.odo-st.guardOdo),st.guardKind,st.aG||P.guardA,av);if(gvN<-tgt){tgt=-gvN;why='guard'}if(st.kerbCap<-tgt){tgt=-st.kerbCap;why='kerb'}}
  st.tgt=tgt;st.mode=mode;DRV.capWhy=why;
  let aCmd,gBind=false;
  if(mode==='brake'||mode==='hold'||mode==='exit'){const b=mode==='hold'?12:mode==='exit'?P.exitBrake:(ex?P.brakeEx:P.brake);aCmd=v>0?-b:v<0?b:0;if(Math.abs(v)<0.3){v=0;aCmd=0}}
  else if(mode==='coast'){const dec=P.coast+P.coastK*av;aCmd=v>0?-dec:v<0?dec:0;if(Math.abs(v)<0.15){v=0;aCmd=0}}
  else{if(why==='corner'&&v>tgt)kV=Math.max(kV,P.kVCorner);/* slowing for a tight turn: settle faster (F5: 90° from 45 km/h within 15 m) */
    if(tgt>=0)aCmd=clamp(kV*(tgt-v),-P.decMax,A);else aCmd=clamp(kV*(tgt-v),-A,P.decMax);
    /* guard binding: brake to stop short of the obstacle (feed-forward v²/2d, so the car does not lag behind the guard curve) */
    if(why==='guard'&&av>Math.abs(tgt)+0.05&&st.guard<99){const fr=st.guard-(st.odo-st.guardOdo);const stop=st.guardKind==='static'&&Math.abs(tgt)>0?0.72:P.guardStop;
      const dd=fr-stop,amx=Math.max(P.decMax,ex?P.brakeEx:P.brake);const aff=dd<=0.05?amx:Math.min(amx,av*av/(2*dd));const sg=v>=0?-1:1;if(sg<0)aCmd=Math.min(aCmd,-aff);else aCmd=Math.max(aCmd,aff);gBind=true}
    /* no throttle while scraping a wall */
    if(st.wallT>0&&av>1&&Math.sign(aCmd)===Math.sign(v))aCmd=0}
  /* jerk limit (brake / coast / hold engage at 20 m/s³) */
  const firm=mode==='brake'||mode==='coast'||mode==='hold'||mode==='exit'||(gBind&&Math.sign(aCmd)===-Math.sign(v));let jr;
  /* lifting the throttle is instant (only the brake builds up with the jerk limit) */
  if(firm&&((v>0&&st.a>0)||(v<0&&st.a<0)))st.a=0;
  /* still rolling the other way (end of a back-up, R pressed while rolling forward): that part is braking → firm jerk */
  const against=(tgt>0.05&&v<-0.05)||(tgt<-0.05&&v>0.05);
  if(firm||against)jr=P.jerkBrake;else jr=(Math.abs(aCmd)>Math.abs(st.a)&&(Math.sign(aCmd)===Math.sign(st.a)||st.a===0))?jUp:P.jerkDn;
  st.a+=clamp(aCmd-st.a,-jr*h,jr*h);if(firm&&aCmd===0)st.a=0;
  let a=st.a;if(Math.abs(v)>0.5)a+=DRV.g*Math.sin(c.pitch||0)*0.6;a-=0.00028*v*Math.abs(v);
  let nv=v+a*h;
  if(v>0&&nv<0&&mode!=='rev'&&mode!=='unpin')nv=0;
  if(gBind&&Math.abs(tgt)<1e-3&&Math.abs(nv)<0.12)nv=0;/* the guard says stop: do not creep on at a few cm/s */
  if(v<0&&nv>0&&(firm||mode==='rev'||mode==='unpin'))nv=0;
  if(v===0&&nv<0&&(mode==='cruise'||mode==='boost'))nv=0;
  c.vf=nv;v=nv;
  /* yaw: kinematic curvature with a first-order lag (no overshoot, cannot spin) */
  const km=drvKmax(S,Math.abs(v));const rT=-v*km*st.dl;st.r+=(rT-st.r)*(1-Math.exp(-h/P.tauR));c.yr=st.r;c.yaw+=st.r*h;c.steer=Math.atan(km*st.dl*S.wb)*(v<0?1:1);
  c.vr=0;const dx=Math.sin(c.yaw)*v*h,dz=Math.cos(c.yaw)*v*h;c.x+=dx;c.z+=dz;st.odo+=Math.hypot(dx,dz);
  /* collisions (global names so test hooks see every call) */
  carWorldCollide(c,S,d,h);
  carCarCollide(c,S,d);
  if(st.wallT>0)st.wallT-=h;
  st.clock+=h;return mode}

/* ============================== PER-FRAME ENTRY ============================== */
function driveCar(dt){const c=player.car;if(!c)return;const S=CARTYPES[c.type],d=S.dyn,E=DRV.eng,P=DRV.P;
  if(!KERB.built)buildKerbRails();
  if(!DRV.s||DRV.s.car!==c){DRV.s=drvNewState(c);DRV.s.car=c;c.fixY=true;const w=wheelGround(c);c.y=w[0];c.pitch=w[1];c.roll=w[2];c.gear=1;c.sh=c.sh||0;c.sp=0;c.sr=0;c.shv=c.shv||0;c.spv=0;c.srv=0}
  const st=DRV.s;if(c.hp===undefined)c.hp=100;
  if(!DRV.dbg.lockIn)drvReadInput(dt,c);
  const I=DRV.in;
  /* hp regeneration and the hp-0 state (smoke, no BOOST; cruise unchanged) */
  if(st.clock-st.lastImpT>P.regenT&&c.hp<100)c.hp=Math.min(100,c.hp+P.regen*dt);st.noBoost=c.hp<=0;
  if(c.hp<=0){st.smokeT-=dt;if(st.smokeT<=0){st.smokeT=0.25;if(typeof vehFX==='function')try{vehFX('dust',c.x+Math.sin(c.yaw)*S.L*0.4,c.y+1,c.z+Math.cos(c.yaw)*S.L*0.4,2)}catch(e){}}}
  const x0=c.x,z0=c.z,yaw0=c.yaw;
  if(st.reset>0)drvResetTick(c,dt);
  st.acc+=Math.min(dt,0.1);let mode=st.mode,ax=0,n=0;const v0=c.vf;
  while(st.acc>=P.h-1e-9){st.acc-=P.h;st.prevX=c.x;st.prevZ=c.z;st.prevYaw=c.yaw;
    st.ah+=P.h;if(!st.gvSet||st.ah>=P.assistDt-1e-9){drvAssist(c,S,I,st.ah||P.assistDt);st.ah=0}
    mode=drvStep(c,S,d,P.h,I);n++}
  ax=dt>0?(c.vf-v0)/dt:0;
  /* render pose: interpolate between the last two physics states */
  const al=clamp(st.acc/P.h,0,1);const rp=DRV.rp;rp.x=lerp(st.prevX,c.x,al);rp.z=lerp(st.prevZ,c.z,al);rp.yaw=st.prevYaw+wrapA(c.yaw-st.prevYaw)*al;
  /* teleport detector (spec §9): a jump not caused by a safe reset */
  const jump=Math.hypot(c.x-x0,c.z-z0);if(st.skipTele)st.skipTele=false;else if(jump>Math.max(1.0,2*Math.abs(c.vf)*dt+0.5)){DRV.m.teleports++;DRV.m.teleLog.push([+st.clock.toFixed(2),+x0.toFixed(1),+z0.toFixed(1),+c.x.toFixed(1),+c.z.toFixed(1)])}
  /* metrics */
  const av=Math.abs(c.vf);DRV.m.dist+=jump<5?jump:0;DRV.m.vmax=Math.max(DRV.m.vmax,av);if(lvl(c.x,c.z)>=P.pave&&!DRV.dbg.forceRoad)DRV.m.pavementS+=dt;
  if(drvWants(I)&&av<0.28&&st.reset<=0){st.stuckRun+=dt;if(st.guardKind==='mover'||st.guardKind==='person')st.stuckHeld=true;const lim=st.stuckHeld?5:2;/* waits for traffic / people count after 5 s */
    if(st.stuckRun>lim&&!st.stuckRec){st.stuckRec={t:+st.clock.toFixed(1),dur:0,x:+c.x.toFixed(1),z:+c.z.toFixed(1),why:st.guardWhy||(st.wallT>0?'wall':'')};DRV.m.stuck.push(st.stuckRec)}
    if(st.stuckRec)st.stuckRec.dur=+st.stuckRun.toFixed(1)}else{st.stuckRun=0;st.stuckRec=null;st.stuckHeld=false}
  {const A=DRV.m.assistMs;if(A.length>20&&(DRV.m._p95n=(DRV.m._p95n||0)+1)%30===0){const s=A.slice().sort((a,b)=>a-b);DRV.m.assistMsP95=+s[Math.floor(s.length*0.95)].toFixed(3)}}
  /* guard lamp: guard binds for more than 0.3 s */
  if(DRV.capWhy==='guard'&&(mode==='cruise'||mode==='boost'))st.assistLampT+=dt;else st.assistLampT=0;st.lamp=st.assistLampT>0.3;
  /* people the guard could not avoid: push aside below 5 m/s, knock-down above (never children / cast / protected) */
  if(av>0.3&&typeof NPCS!=='undefined')for(const p of NPCS){if(p.static||p.state==='down'||p.h&&p.h.inCar)continue;const dx=p.x-c.x,dz=p.z-c.z;if(dx*dx+dz*dz>36)continue;const pp={x:p.x,z:p.z};
    if(carPush(c,pp,0.3)){const prot=p.child||p.cast||p.name||p.protected||p.homeless;DRV.m.people++;DRV.m.contacts.push({t:+st.clock.toFixed(2),vn:+av.toFixed(2),kind:'person',x:+c.x.toFixed(1),z:+c.z.toFixed(1)});
      if(av>5&&!prot){if(typeof npcHitByCar==='function')npcHitByCar(p,c);else{p.state='down';p.timer=5;p.panic=8;if(p.h&&p.h.play)p.h.play('lie');sfx('thud')}}else{p.x=pp.x;p.z=pp.z;p.panic=4}}}
  if(typeof TRAIN!=='undefined'&&TRAIN.state!=='away')for(const m of TRAIN.cars){const dd=Math.hypot(m.position.x-c.x,m.position.z-c.z);if(dd<10){const dx=c.x-m.position.x,dz=c.z-m.position.z,co=Math.cos(m.rotation.y),si=Math.sin(m.rotation.y);const lx=dx*co-dz*si,lz=dx*si+dz*co;if(Math.abs(lx)<2.7&&Math.abs(lz)<9.5){c.x=m.position.x+co*Math.sign(lx||1)*2.7+si*lz;c.z=m.position.z-si*Math.sign(lx||1)*2.7+co*lz;if(TRAIN.state!=='dwell'&&typeof hurt==='function')hurt(40,'Hit by the train');c.vf=0;c.vr=0;st.skipTele=true}}}
  /* edge of the playable area: slide along it like a wall */
  if(typeof inPlay==='function'&&!inPlay(c.x,c.z)){if(inPlay(c.x,z0))c.x=x0;else if(inPlay(x0,c.z))c.z=z0;else{c.x=x0;c.z=z0}c.vf*=0.5;st.wallT=0.5;
    if(!DRV.edgeT||st.clock>DRV.edgeT){DRV.edgeT=st.clock+6;subtitle('That\'s the edge of Grand Kifisia — turn back.',2)}}
  /* ---- sprung body: chassis follows the wheel contacts, low-passed (0.12 s) so kerbs do not jolt; body dive / roll from the accelerations */
  const w=wheelGround(c);const ay=c.vf*c.yr;const cg=d.cg||0.55;const kf=1-Math.exp(-dt/0.12);
  const spT=clamp(-ax*0.0045*cg/0.55,-0.05,0.05)*(S.cls==='moto'?0.4:1),srT=S.cls==='moto'?clamp(-Math.atan(ay/DRV.g),-0.7,0.7):clamp(ay*0.0036*cg/0.55,-0.05,0.05);
  const tgtY=w[0];if(Math.abs(tgtY-c.y)>0.6)c.y=tgtY;else c.y+=(tgtY-c.y)*Math.min(1,kf*1.6);
  c.pitch+=(w[1]-c.pitch)*kf;c.roll+=(w[2]-c.roll)*kf;c.sp+=(spT-c.sp)*Math.min(1,dt*6);c.sr+=(srT-c.sr)*Math.min(1,dt*6);c.sh=0;
  c.brk=mode==='brake'||mode==='exit'||mode==='hold'||(st.a<-1.5&&c.vf>0.5);c.rev=c.vf<-0.3||mode==='rev'||mode==='unpin';c.ind=c.ind===3?3:0;c.gear=c.rev?0:Math.max(1,c.gear||1);
  {const sx=c.x,sz=c.z,sy=c.yaw;c.x=rp.x;c.z=rp.z;c.yaw=rp.yaw;syncCar(c);c.x=sx;c.z=sz;c.yaw=sy}
  player.x=c.x;player.z=c.z;player.y=c.y;rp.y=c.y;
  if(DRV.exitReq&&Math.abs(c.vf)<0.3){DRV.exitReq=0;exitCar(true);if(!player.car&&typeof gameEvent==='function')gameEvent('exitCar',{car:c});return}
  /* ---- sound */
  {const gt=gearTop(d,Math.max(1,c.gear));if(c.gear>=1){if(av>gt*0.93&&c.gear<d.eng.gears){c.gear++;E.shift=1}else if(c.gear>1&&av<gearTop(d,c.gear-1)*0.62){c.gear--;E.shift=0.6}}
    const thr=st.a>0.2&&c.vf>=0?clamp(st.a/4,0,1):0;E.v=av;E.on=true;E.red=d.eng.red;E.idle=d.eng.idle;E.voice=d.eng.voice;E.vol=d.eng.vol||1;E.gear=c.gear;
    const g2=gearTop(d,Math.max(1,c.gear));const rpmT=c.gear===0?lerp(E.idle,E.red*0.55,clamp(av/8,0,1)):lerp(E.idle,E.red,clamp(av/g2,0,1))+(thr>0.1&&av<1?E.idle*0.6*thr:0);
    E.rpm+=(Math.max(E.idle,rpmT)-E.rpm)*Math.min(1,dt*8);E.load=lerp(E.load,clamp(thr+(c.rev?0.6:0),0,1),Math.min(1,dt*6));E.slip=lerp(E.slip,0,Math.min(1,dt*10));E.scrape=st.wallT>0&&av>1?Math.min(1,av/10):0;
    if(typeof engine==='function')engine(av,thr,E);E.shift=0;if(typeof carFX==='function')carFX(c,E.slip,dt)}
  drvHudTick(dt,c)}

/* is the car's footprint free of walls, buildings, props, kerb rails and other cars at (x,z,yaw)? */
function carFree(c,x,z,yaw){const C=DRV.oc;const sv=[c.x,c.z,c.yaw];c.x=x;c.z=z;c.yaw=yaw;const n=carCircles(c,C);c.x=sv[0];c.z=sv[1];c.yaw=sv[2];
  for(let i=0;i<n;i++){const p={x:C[i].x,z:C[i].z};if(collide(p,C[i].r+0.05))return false;p.x=C[i].x;p.z=C[i].z;if(kerbCollide(p,C[i].r+0.05))return false;
    for(const o of CARS){if(o===c||o.hidden)continue;const dx=o.x-C[i].x,dz=o.z-C[i].z;const So=CARTYPES[o.type];if(dx*dx+dz*dz>(So.L/2+C[i].r+1)*(So.L/2+C[i].r+1))continue;
      const co=Math.cos(o.yaw),si=Math.sin(o.yaw);const lx=dx*co-dz*si,lz=dx*si+dz*co;if(Math.abs(lx)<So.W/2+C[i].r+0.05&&Math.abs(lz)<So.L/2+C[i].r+0.05)return false}}
  return typeof inPlay!=='function'||inPlay(x,z)}
/* legacy auto-unstuck (NOT used for the player's car any more; kept for other code): nearest free spot behind / around */
function unstuckCar(c){const back=c.vf<0?0:Math.PI;const yaws=[0,0.5,-0.5].map(o=>c.yaw+o);const dirs=[];for(let k=0;k<12;k++)dirs.push(c.yaw+back+(k%2?1:-1)*Math.ceil(k/2)*Math.PI/6);
  for(let r=1.5;r<=8;r+=1)for(const a of dirs){const x=c.x+Math.sin(a)*r,z=c.z+Math.cos(a)*r;for(const y of yaws){if(!carFree(c,x,z,y))continue;c.x=x;c.z=z;c.yaw=y;c.vf=0;c.vr=0;c.yr=0;c.steer=0;DRV.unstuckN++;return true}}
  return false}
/* walls, buildings, props, trees + the car-only kerb rails: push the footprint out, remove the velocity going in, slide along the
   surface; glancing hits (< 40°) turn the nose along the wall; impact (normal speed) returned; carHit only for crashes (≥ 3 m/s) */
function carWorldCollide(c,S,d,h){h=h||DRV.P.h;const C=DRV.circ;const n=carCircles(c,C);let sx=0,sz=0,cnt=0,hitO=0,hitL=0,maxL=0;
  for(let i=0;i<n;i++){const p=C[i];const ox=p.x,oz=p.z;for(let it=0;it<3;it++){const a=collide(p,p.r),b=kerbCollide(p,p.r);if(!a&&!b)break}
    const dx=p.x-ox,dz=p.z-oz,l=Math.hypot(dx,dz);if(l>1e-5){sx+=dx;sz+=dz;cnt++;if(l>maxL){maxL=l;hitO=p.o;hitL=p.l}}}
  if(!cnt)return 0;sx/=cnt;sz/=cnt;
  /* pinched between two posts (pushes from both sides cancel): back out the way the car came instead of slipping through */
  if(cnt>=2&&Math.hypot(sx,sz)<0.35*maxL&&Math.abs(c.vf)>0.05){const sg=c.vf>0?-1:1;sx=Math.sin(c.yaw)*sg*maxL;sz=Math.cos(c.yaw)*sg*maxL}c.x+=sx;c.z+=sz;const l=Math.hypot(sx,sz)||1,nx=sx/l,nz=sz/l;
  const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),rx=-Math.cos(c.yaw),rz=Math.sin(c.yaw);let vx=fx*c.vf+rx*(c.vr||0),vz=fz*c.vf+rz*(c.vr||0);const vn=vx*nx+vz*nz;let imp=0;
  const st=player.car===c?DRV.s:null;if(st){st.wallT=0.5;/* contact side: + = obstacle on the car's right */const sideN=-(nx*rx+nz*rz);st.lastSide=Math.abs(hitL)>0.05?Math.sign(hitL):(Math.abs(sideN)>0.3?Math.sign(sideN):0)}
  if(vn<0){imp=-vn;const e=imp>3?0.12:0;vx-=(1+e)*vn*nx;vz-=(1+e)*vn*nz;const k=Math.exp(-0.6*h);vx*=k;vz*=k;
    const tx=-nz,tz=nx,along=fx*tx+fz*tz,into=-(fx*nx+fz*nz);
    if(into>0&&into<Math.sin(40/57.3)&&Math.abs(c.vf)>1){const sg=Math.sign(along||1);const want=Math.atan2(tx*sg,tz*sg);c.yaw+=wrapA(want-c.yaw)*(1-Math.exp(-6*h))}
    c.vf=vx*Math.sin(c.yaw)+vz*Math.cos(c.yaw);c.vr=0;
    if(st&&imp>0.2){DRV.m.contacts.push({t:+st.clock.toFixed(2),vn:+imp.toFixed(2),kind:'world',x:+c.x.toFixed(1),z:+c.z.toFixed(1)});DRV.m.maxImp=Math.max(DRV.m.maxImp,imp);if(DRV.m.contacts.length>400)DRV.m.contacts.shift()}
    if(imp>=3){if(st)DRV.m.crashes++;carHit(c,imp,hitO>=0,c.x-nx*S.W*0.5,c.z-nz*S.W*0.5)}}
  return imp}
/* damage + feedback for a crash of `imp` m/s (normal speed): no hp below 6 m/s, min(25, 1.5·(v−6)) above, exotics cosmetic only */
function carHit(c,imp,front,hx,hz){const k=Math.min(1,imp/40);if(front)c.dmgF=Math.min(1,(c.dmgF||0)+k*0.6);else c.dmgR=Math.min(1,(c.dmgR||0)+k*0.6);
  const P=DRV.P;const S=CARTYPES[c.type];if(c.hp===undefined)c.hp=100;
  if(imp>P.dmgMin&&!S.exotic)c.hp=Math.max(0,c.hp-Math.min(P.dmgMax,P.dmgK*(imp-P.dmgMin)));
  if(c===player.car){if(DRV.s)DRV.s.lastImpT=DRV.s.clock;if(DRV.hitT<=0){sfx('crash',imp);DRV.hitT=0.22}if(typeof camShake!=='undefined'&&imp>3)camShake=Math.min(1,imp/16);if(imp>16&&typeof hurt==='function')hurt(Math.round((imp-16)*2.2),'Crash')}
  if(typeof vehFX==='function')vehFX('spark',hx===undefined?c.x:hx,c.y+0.5,hz===undefined?c.z:hz,Math.min(24,4+imp*1.2))}
/* car-to-car: circles against circles, momentum exchange by mass; parked cars get shoved and slide (DRV.loose); a bumped traffic car
   keeps its place in the traffic pool (hazards for 2.5 s, then drives on: spec T5); a parked car shoved > 0.3 m is marked o.moved */
function carCarCollide(c,S,d){const C=DRV.circ,O=DRV.oc;const n=carCircles(c,C);const m1=d.mass;const st=player.car===c?DRV.s:null;
  for(const o of CARS){if(o===c||o.hidden)continue;const dx0=o.x-c.x,dz0=o.z-c.z;if(dx0*dx0+dz0*dz0>196)continue;const So=CARTYPES[o.type];const m2=So.dyn?So.dyn.mass:1200;const no=carCircles(o,O);
    for(let i=0;i<n;i++)for(let j=0;j<no;j++){const a=C[i],b=O[j];const dx=a.x-b.x,dz=a.z-b.z,dd=Math.hypot(dx,dz),rr=a.r+b.r;if(dd>=rr||dd<1e-4)continue;const nx=dx/dd,nz=dz/dd,pen=rr-dd;
      const mov=o.mode==='traffic'||o.mode==='bus';const w1=mov?0.85:m2/(m1+m2),w2=1-w1;c.x+=nx*pen*w1;c.z+=nz*pen*w1;a.x+=nx*pen*w1;a.z+=nz*pen*w1;
      if(!o.lv)o.lv={x:0,z:0,r:0};if(mov){o.lv.x=Math.sin(o.yaw)*o.vf;o.lv.z=Math.cos(o.yaw)*o.vf}
      if(!mov){o.x-=nx*pen*w2;o.z-=nz*pen*w2;o.pushD=(o.pushD||0)+pen*w2;if(o.pushD>0.3&&o.mode==='parked')o.moved=true}
      const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),rx=-Math.cos(c.yaw),rz=Math.sin(c.yaw);let vx=fx*c.vf+rx*(c.vr||0),vz=fz*c.vf+rz*(c.vr||0);const vn=(vx-o.lv.x)*nx+(vz-o.lv.z)*nz;
      if(vn<0){const e=0.22,J=-(1+e)*vn/(1/m1+1/m2);vx+=J/m1*nx;vz+=J/m1*nz;if(!mov){o.lv.x-=J/m2*nx;o.lv.z-=J/m2*nz;const ob=b.o;o.lv.r=(o.lv.r||0)-((Math.cos(o.yaw)*ob)*(-nx)-(Math.sin(o.yaw)*ob)*(-nz))*J/m2*6/(So.L*So.L)}
        c.vf=vx*fx+vz*fz;c.vr=0;const imp=-vn;
        if(st&&imp>0.2){DRV.m.contacts.push({t:+st.clock.toFixed(2),vn:+imp.toFixed(2),kind:'car:'+o.mode,x:+c.x.toFixed(1),z:+c.z.toFixed(1)});DRV.m.maxImp=Math.max(DRV.m.maxImp,imp);if(DRV.m.contacts.length>400)DRV.m.contacts.shift();st.wallT=Math.max(st.wallT,0.25)}
        if(imp>=3){if(st)DRV.m.crashes++;carHit(c,imp,a.o>=0,(a.x+b.x)/2,(a.z+b.z)/2);carHit(o,imp,b.o>=0,(a.x+b.x)/2,(a.z+b.z)/2)}
        if(mov&&imp>1.5){o.bumpT=2.5;o.ind=3}
        if(!mov&&DRV.loose.indexOf(o)<0)DRV.loose.push(o)}
      if(!mov)syncCar(o)}}}
/* cars that were shoved slide to a stop with tyre friction and hit walls */
function updateLoose(dt){for(let i=DRV.loose.length-1;i>=0;i--){const o=DRV.loose[i];if(o===player.car||!o.lv){DRV.loose.splice(i,1);continue}const sp=Math.hypot(o.lv.x,o.lv.z);const dec=6.5*dt;
    if(sp<=dec&&Math.abs(o.lv.r)<0.05){o.lv.x=o.lv.z=o.lv.r=0;DRV.loose.splice(i,1);if(o.mode==='free'||o.mode==='parked'){o.fixY=true;const w=wheelGround(o);o.y=w[0];o.pitch=w[1];o.roll=w[2];syncCar(o)}continue}
    const k=sp>0?Math.max(0,sp-dec)/sp:0;o.lv.x*=k;o.lv.z*=k;o.lv.r*=Math.max(0,1-3*dt);o.x+=o.lv.x*dt;o.z+=o.lv.z*dt;o.yaw+=o.lv.r*dt;
    const S=CARTYPES[o.type];const p={x:o.x,z:o.z};if(collide(p,S.W/2)){o.x=p.x;o.z=p.z;o.lv.x*=0.3;o.lv.z*=0.3}o.fixY=true;const w=wheelGround(o);o.y=w[0];o.pitch=w[1];o.roll=w[2];syncCar(o)}}

/* ============================== GETTING IN AND OUT ============================== */
function nearestCar(){let best=null,bd=1e9;for(const c of CARS){if(c.hidden||c===player.car)continue;const T_=CARTYPES[c.type];const dx=player.x-c.x,dz=player.z-c.z;if(dx*dx+dz*dz>144)continue;
    const co=Math.cos(c.yaw),si=Math.sin(c.yaw);const lx=Math.abs(dx*co-dz*si)-T_.W/2,lz=Math.abs(dx*si+dz*co)-T_.L/2;const d=Math.hypot(Math.max(0,lx),Math.max(0,lz))-(S_ex(c)?0.6:0);if(d<3.6&&d<bd){bd=d;best=c}}return best}
function S_ex(c){return !!CARTYPES[c.type].exotic}
function enterCar(){const c=nearestCar();if(!c)return;if(typeof ISA!=='undefined'&&ISA.inside){subtitle('No cars inside the school grounds.',2);return}
  const S=CARTYPES[c.type];
  if(c.mode==='traffic'||c.mode==='bus'||(c.mode==='free'&&c.occ)){subtitle(c.mode==='bus'?'You ask the bus driver to take a break. He shrugs and steps off.':'The driver jumps out and stomps off, shouting in Greek.',2.6);
    try{if(typeof Ped==='function'&&typeof randomLook==='function'){const hp=new Ped(randomLook());const lx=Math.cos(c.yaw),lz=-Math.sin(c.yaw);const p={h:hp,ri:0,s:0,dir:1,side:1,spd:1.6,state:'walk',timer:0,x:c.x+lx*(S.W/2+0.8),z:c.z+lz*(S.W/2+0.8),panic:6,yaw:c.yaw};
      if(typeof placeNpc==='function'){placeNpc(p,c.x,c.z,1,25);p.x=c.x+lx*(S.W/2+0.8);p.z=c.z+lz*(S.W/2+0.8)}NPCS.push(p)}}catch(e){}
    if(typeof trafficLost==='function')trafficLost(c)}
  const wasLoose=DRV.loose.indexOf(c);if(wasLoose>=0)DRV.loose.splice(wasLoose,1);
  DRV.exitReq=0;c.mode='player';c.occ=1;c.vr=0;c.vf=0;c.ind=0;c.gear=1;c.bumpT=0;c.abandonT=0;player.car=c;if(typeof ph!=='undefined'&&ph&&ph.root)ph.root.visible=false;sfx('door');
  DRV.s=drvNewState(c);DRV.s.car=c;c.fixY=true;{const w=wheelGround(c);c.y=w[0];c.pitch=w[1];c.roll=w[2]}c.sp=0;c.sr=0;DRV.rp.x=c.x;DRV.rp.z=c.z;DRV.rp.yaw=c.yaw;DRV.rp.y=c.y;
  for(const k in DRV.in)DRV.in[k]=k==='jx'?0:false;DIN.reset();DCAM.ok=false;
  if(typeof JOY!=='undefined'&&JOY.id!==null&&typeof joyEnd==='function')joyEnd();
  if(typeof carDoor==='function')carDoor(c);c.shv=-0.35;
  if(S.exotic&&typeof subtitle==='function')subtitle(`${S.name} — hold BOOST on Kifisias Avenue`,3)}
function exitCar(force){const c=player.car;if(!c)return;if(!force&&Math.abs(c.vf)>1){DRV.exitReq=1;return}const S=CARTYPES[c.type];
  const lx=Math.cos(c.yaw),lz=-Math.sin(c.yaw);let p=null;for(const side of[1,-1]){const q={x:c.x+lx*side*(S.W/2+0.55),z:c.z+lz*side*(S.W/2+0.55)};const ox=q.x,oz=q.z;collide(q,0.35);if(Math.hypot(q.x-ox,q.z-oz)<0.25){p=q;break}if(!p)p=q}
  DRV.exitReq=0;player.x=p.x;player.z=p.z;player.y=groundY(p.x,p.z);player.yaw=c.yaw;c.mode='free';c.occ=0;c.vf=0;c.vr=0;c.brk=false;c.rev=false;c.steer*=0.5;c.abandonT=0;
  player.car=null;if(typeof ph!=='undefined'&&ph&&ph.root)ph.root.visible=true;sfx('door');
  for(const k in DRV.in)DRV.in[k]=k==='jx'?0:false;DIN.reset();DUI.hideRail();if(typeof CAMS!=='undefined')CAMS.ok=false;
  if(typeof carDoor==='function')carDoor(c);DRV.eng.on=false;if(typeof engine==='function')engine(0,0,DRV.eng);syncCar(c)}

/* ============================== IN-CAR INPUT (touch, pad, keys) ==============================
   Steer zone (spec §2): first touch there = the steering finger, base fixed where it landed, only x counts, throw 80/64 px
   (left throw clamp(x_down−8, 24, T) near the edge). Pad box: never look / steer; within 20 px of BRAKE, BOOST or R it presses the
   nearest. Everything else = look. A control belongs to the touch that started on it (sliding onto EXIT never exits). */
const DIN={steer:null,look:null,owned:new Map(),held:{brake:new Set(),boost:new Set(),rev:new Set()},pulse:{brake:false,boost:false,rev:false},
  exitHold:null,exitLabelT:0,keyExitT:-9,keyExitHold:0,keyStopT:0,keyRev:false,keySteer:0,keySteerT:0,keyFWas:false,
  reset(){this.steer=null;this.look=null;this.owned.clear();for(const k in this.held)this.held[k].clear();for(const k in this.pulse)this.pulse[k]=false;this.exitHold=null;this.keyStopT=0;this.keyRev=false;this.keySteer=0;DUI.hideRail();
    if(typeof LOOK!=='undefined'&&LOOK.id!==null){LOOK.id=null;if(typeof input!=='undefined')input.looking=false}}};
function drvActive(){return typeof player!=='undefined'&&!!player.car&&typeof running!=='undefined'&&running&&!(typeof MENU!=='undefined'&&MENU.open)&&!(typeof DLG!=='undefined'&&DLG.open)&&!(typeof HUDS!=='undefined'&&HUDS.cine)&&!(document.getElementById('sheet')&&!document.getElementById('sheet').hidden)}
function drvThrow(){return DUI.L&&DUI.L.port?DRV.P.throwP:DRV.P.throwL}
function drvSteerS(f,x){const T=drvThrow();const W=innerWidth;const lefty=DUI.L&&DUI.L.lefty;
  const TL=lefty?T:clamp(f.x0-8,24,T),TR=lefty?clamp(W-f.x0-8,24,T):T;const dx=x-f.x0;const u=clamp(dx/(dx<0?TL:TR),-1,1);return{u,s:drvShape(u),T,TL,TR}}
function drvInZone(z,x,y){return x>=z.x0&&x<=z.x1&&y>=z.y0&&y<=z.y1}
function drvPress(name,id){const L=DUI.L;if(!L)return;DIN.owned.set(id,name);const b=DUI.b[name];if(b)b.classList.add('on');if(DRV.dbg.tlog)DRV.dbg.tlog.push({press:name,id});
  if(DRV.dbg.dry&&(name==='horn'||name==='exit'))return;
  if(name==='brake'||name==='boost'||name==='rev'){DIN.held[name].add(id);DIN.pulse[name]=true}
  else if(name==='horn'){if(typeof act==='function')act()}
  else if(name==='exit')drvExitPress('touch')}
function drvRelease(id){const name=DIN.owned.get(id);if(name===undefined)return false;DIN.owned.delete(id);
  if(name==='steer'){DIN.steer=null;DUI.hideRail()}
  else if(name==='look'){if(typeof LOOK!=='undefined'){LOOK.id=null;input.looking=typeof MOUSE!=='undefined'&&MOUSE.down}DIN.look=null}
  else{if(DIN.held[name])DIN.held[name].delete(id);if(name==='exit')drvExitRelease();const b=DUI.b[name];if(b&&!(DIN.held[name]&&DIN.held[name].size))b.classList.remove('on')}
  return true}
function drvTargetIsGame(t){if(!t)return false;if(t.id==='touch'||t.id==='c'||t.id==='vign')return true;const pad=DUI.pad;return!!(pad&&pad.contains(t))}
function drvTouchStart(e){if(!drvActive()||!DUI.ok)return;const t0=e.target;if(!drvTargetIsGame(t0))return;
  e.preventDefault();e.stopImmediatePropagation();if(typeof setInputMode==='function')setInputMode('touch');if(typeof audioOn==='function')try{audioOn()}catch(er){}
  drvLayout();const L=DUI.L;
  for(const t of e.changedTouches){const id=t.identifier,x=t.clientX,y=t.clientY;if(DIN.owned.has(id))continue;if(DRV.dbg.tlog)DRV.dbg.tlog.push({x,y,id,tgt:t0.id||t0.tagName});
    /* controls are hit-tested geometrically (circle + 4 px), not by the element box, so the boundary is exact and identical for every control */
    {let hit=null,hd=1e9;for(const k in L.c){const q=L.c[k];const d=Math.hypot(x-q.x,y-q.y);if(d<=q.r+4.01&&d-q.r<hd){hd=d-q.r;hit=k}}
      if(hit){drvPress(hit,id);continue}}
    if(drvInZone(L.pad,x,y)){/* pad box: snap to the nearest of BRAKE / BOOST / R within 20 px, else nothing */
      let best=null,bd=1e9;for(const k of['brake','boost','rev']){const q=L.c[k];const d=Math.hypot(x-q.x,y-q.y)-q.r;if(d<=20&&d<bd){bd=d;best=k}}
      if(best)drvPress(best,id);else DIN.owned.set(id,'none');continue}
    if(!DIN.steer&&drvInZone(L.steer,x,y)){DIN.steer={id,x0:x,y0:y,x,y};DIN.owned.set(id,'steer');DUI.showRail(x,y);continue}
    if(typeof LOOK!=='undefined'&&LOOK.id===null){LOOK.id=id;LOOK.x=x;LOOK.y=y;LOOK.t=e.timeStamp;LOOK.vx=LOOK.vy=0;input.looking=true;if(typeof CAMS!=='undefined')CAMS.lvx=CAMS.lvy=0;DIN.look=id;DIN.owned.set(id,'look')}
    else DIN.owned.set(id,'none')}}
function drvTouchMove(e){let mine=false;for(const t of e.changedTouches)if(DIN.owned.has(t.identifier)){mine=true;break}if(!mine)return;e.preventDefault();e.stopImmediatePropagation();
  for(const t of e.changedTouches){const role=DIN.owned.get(t.identifier);if(role==='steer'&&DIN.steer){DIN.steer.x=t.clientX;DIN.steer.y=t.clientY;DUI.moveKnob()}
    else if(role==='look'&&typeof LOOK!=='undefined'&&LOOK.id===t.identifier){if(typeof lookBy==='function')lookBy(t.clientX-LOOK.x,t.clientY-LOOK.y,e.timeStamp-LOOK.t);LOOK.x=t.clientX;LOOK.y=t.clientY;LOOK.t=e.timeStamp}}}
function drvTouchEnd(e){let mine=false;for(const t of e.changedTouches)if(DIN.owned.has(t.identifier)){mine=true;break}if(!mine)return;e.preventDefault();e.stopImmediatePropagation();
  for(const t of e.changedTouches)drvRelease(t.identifier)}
addEventListener('touchstart',drvTouchStart,{capture:true,passive:false});addEventListener('touchmove',drvTouchMove,{capture:true,passive:false});
addEventListener('touchend',drvTouchEnd,{capture:true,passive:false});addEventListener('touchcancel',drvTouchEnd,{capture:true,passive:false});
/* mouse on the pad (desktop testing): press / release */
addEventListener('mousedown',e=>{if(!drvActive()||!DUI.ok)return;const b=e.target&&e.target.closest?e.target.closest('.dbtn'):null;if(!b||!DUI.pad.contains(b))return;e.preventDefault();e.stopImmediatePropagation();
  drvPress(b.dataset.k,'m');const up=()=>{drvRelease('m');removeEventListener('mouseup',up,true)};addEventListener('mouseup',up,true)},true);
/* keys in the car: F / Enter exit (twice or hold above 4 m/s), H / J horn, C re-centre; weapon keys do nothing in a car */
addEventListener('keydown',e=>{if(!drvActive()||(e.target&&e.target.tagName==='INPUT'))return;const c=e.code;
  if(c==='KeyF'||c==='Enter'||c==='NumpadEnter'){e.preventDefault();e.stopImmediatePropagation();if(typeof keys!=='undefined')keys.KeyF=true;if(!e.repeat)drvExitPress('key');return}
  if(c==='KeyH'||c==='KeyJ'){e.stopImmediatePropagation();if(!e.repeat&&typeof act==='function')act();return}
  if(c==='KeyC'){e.stopImmediatePropagation();DCAM.recentre=true;if(typeof lastDrag!=='undefined')lastDrag=0;return}
  if(c==='KeyQ'||c==='KeyR'||c==='KeyK'||c==='KeyE'||/^Digit[0-9]$/.test(c)||c==='Backquote'){e.stopImmediatePropagation();e.preventDefault();return}},true);
addEventListener('keyup',e=>{if((e.code==='KeyF'||e.code==='Enter')&&typeof keys!=='undefined'){keys.KeyF=false;if(player&&player.car)drvExitRelease()}},true);
/* EXIT: at ≤ 4 m/s one tap gets out (braking at 8 m/s² above 1 m/s); faster, a tap shows HOLD TO EXIT for 1.5 s and a 0.5 s hold confirms */
function drvExitPress(src){const c=player.car;if(!c)return;const v=Math.abs(c.vf||0);
  if(v<=DRV.P.exitV){DIN.exitHold=null;if(typeof carBtn==='function')carBtn();else exitCar();return}
  const now=DRV.s?DRV.s.clock:0;
  if(src==='key'&&now-DIN.keyExitT<1.5){DIN.keyExitT=-9;DIN.exitHold=null;DRV.exitReq=1;return}
  if(src==='key')DIN.keyExitT=now;
  DIN.exitHold={t:0,src};DIN.exitLabelT=1.5}
function drvExitRelease(){DIN.exitHold=null}
/* per frame: build DRV.in from the steering finger, the pad and the keys */
function drvReadInput(dt,c){const I=DRV.in;const k=typeof keys!=='undefined'?keys:{};
  let s=0,touch=false;if(DIN.steer){const r=drvSteerS(DIN.steer,DIN.steer.x);s=r.s;touch=true}
  const kW=!!(k.KeyW||k.ArrowUp),kS=!!(k.KeyS||k.ArrowDown||k.Space),kSh=!!(k.ShiftLeft||k.ShiftRight),kA=!!(k.KeyA||k.ArrowLeft),kD=!!(k.KeyD||k.ArrowRight);
  /* keyboard steering: ±1 through the wheel spring; above 40 km/h a key gives at most 0.6 for its first 0.4 s */
  const kx=(kD?1:0)-(kA?1:0);if(kx!==DIN.keySteer){DIN.keySteer=kx;DIN.keySteerT=0}else DIN.keySteerT+=dt;
  let ks=kx;if(kx&&Math.abs(c.vf)>40/KMH&&DIN.keySteerT<0.4)ks=kx*0.6;
  if(ks)s=clamp(s+ks,-1,1);
  /* S: brake; held 0.5 s more after a stop → reverse (keyboard only) */
  let kBrk=false,kRev=false;if(kS){if(DIN.keyRev)kRev=true;else{kBrk=true;if(Math.abs(c.vf)<0.3){DIN.keyStopT+=dt;if(DIN.keyStopT>0.5){DIN.keyRev=true;kRev=true;kBrk=false}}else DIN.keyStopT=0}}else{DIN.keyStopT=0;DIN.keyRev=false}
  const pb=DIN.held.brake.size>0||DIN.pulse.brake,pB=DIN.held.boost.size>0||DIN.pulse.boost,pR=DIN.held.rev.size>0||DIN.pulse.rev;DIN.pulse.brake=DIN.pulse.boost=DIN.pulse.rev=false;
  I.touch=touch||kW;I.jx=s;I.boost=pB||kSh;I.brk=pb||kBrk;I.rev=(pR||kRev)&&!I.brk;
  /* EXIT hold (touch held or F held) */
  if(DIN.exitHold){if(DIN.exitHold.src==='key'&&!k.KeyF){DIN.exitHold=null}else{DIN.exitHold.t+=dt;if(DIN.exitHold.t>=DRV.P.exitHold){DIN.exitHold=null;DRV.exitReq=1}}}
  if(DIN.exitLabelT>0)DIN.exitLabelT-=dt}

/* ============================== PAD, SPEED GROUP, RAIL (DOM + CSS) ============================== */
const DUI={ok:false,pad:null,b:{},L:null,key:'',fadeT:0,
  showRail(x,y){if(!this.rail)return;const T=drvThrow();this.rail.style.display='block';this.rail.style.left=(x-T)+'px';this.rail.style.top=(y-3)+'px';this.rail.style.width=(2*T)+'px';this.knob.style.display='block';this.moveKnob()},
  moveKnob(){if(!this.rail||!DIN.steer)return;const f=DIN.steer;const r=drvSteerS(f,f.x);const kx=f.x0+(r.u<0?r.u*r.TL:r.u*r.TR);this.knob.style.left=(kx-24)+'px';this.knob.style.top=(f.y0-24)+'px'},
  hideRail(){if(this.rail){this.rail.style.display='none';this.knob.style.display='none'}}};
const DRV_CSS=`
#skip{pointer-events:none!important}
body.cine.skippable #skip{pointer-events:auto!important;opacity:1}
#drvPad{position:absolute;inset:0;pointer-events:none;display:none;z-index:2}
body.driving #drvPad{display:block}
body.driving #btnsCar,body.driving #speedBox,body.driving #bUse,body.driving #hint,body.driving #joy{display:none!important}
body.talking #drvPad,body.dlgOpen #drvPad{display:none!important}
body.kb #drvPad .dbtn{display:none}
#drvPad .dbtn,#drvPad .dbtn:active,#drvPad .dbtn.on{position:absolute;box-sizing:border-box;border-radius:50%;padding:0;margin:0;border:0!important;background:transparent!important;box-shadow:none!important;
  pointer-events:auto;touch-action:none;-webkit-tap-highlight-color:transparent;color:#fff;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:2px;
  font:700 14px/1 var(--f-cond);letter-spacing:.08em;text-transform:uppercase;text-shadow:0 1px 2px #000;transform:none;opacity:1;user-select:none;-webkit-user-select:none}
#drvPad .dbtn::before{content:'';position:absolute;inset:4.75px;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(11,14,18,.55);box-shadow:0 2px 10px rgba(0,0,0,.35);z-index:-1;transition:background .08s,transform .08s}
#drvPad .dbtn>*{pointer-events:none}
#drvPad .dbtn.on::before{background:rgba(255,200,50,.9);transform:scale(.95)}
#drvPad .dbtn.on{color:#111;text-shadow:none}
#drvPad #bBrake::before{border:3px solid rgba(255,96,78,.95)}#drvPad #bBrake.on::before{background:rgba(235,58,40,.95)}#drvPad #bBrake.on{color:#fff}
#drvPad #bBoost::before{border:3px solid rgba(110,226,104,.95)}#drvPad #bBoost.on::before{background:rgba(70,190,70,.95)}#drvPad #bBoost.on{color:#fff}
#drvPad #bRev::before{border:2px solid rgba(255,255,255,.7)}
#drvPad .dbtn small{font:600 9px var(--f-ui);letter-spacing:.03em;text-transform:none;opacity:.85}
#drvPad #bExit.hold{font-size:10px;line-height:1.05;text-align:center}
#drvPad #bExit.hold::before{background:conic-gradient(rgba(255,200,50,.95) calc(var(--p,0)*1turn),rgba(11,14,18,.7) 0)}
#drvSpeed{position:absolute;pointer-events:none;display:flex;align-items:center;gap:8px;justify-content:flex-end;text-shadow:var(--out,0 1px 3px #000)}
#drvSpeed .dv{display:flex;flex-direction:column;align-items:flex-end;line-height:.9}
#drvSpeed b{font:400 34px/0.9 var(--f-big,Impact,sans-serif);color:#fff;letter-spacing:.02em}
#drvSpeed span{font:700 10px var(--f-cond);letter-spacing:.18em;color:#cfd6de}
#drvSpeed i{font:700 13px/1 var(--f-cond);font-style:normal;color:#9fe39a;border:1px solid rgba(255,255,255,.35);border-radius:4px;padding:2px 4px;background:rgba(11,14,18,.55)}
#drvSpeed i.r{color:#ffd24a}
#drvSpeed em{width:32px;height:32px;box-sizing:border-box;border-radius:50%;border:3px solid #e8352a;background:#fff;color:#111;display:flex;align-items:center;justify-content:center;font:800 13px/1 var(--f-cond);font-style:normal}
#drvSpeed em.as{border-color:#f2a11a;background:#f2a11a;color:#111;font-size:7px;letter-spacing:.02em}
#drvRail{position:fixed;z-index:6;height:6px;border-radius:3px;background:rgba(255,255,255,.28);pointer-events:none;display:none}
#drvKnob{position:fixed;z-index:6;width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 2px 10px rgba(0,0,0,.4);pointer-events:none;display:none}
#drvFade{position:fixed;inset:0;z-index:18;background:#05070a;opacity:0;pointer-events:none}
`;
function drvUIInit(){if(DUI.ok)return;const hud=document.getElementById('hud');if(!hud)return;DUI.ok=true;
  const st=document.createElement('style');st.id='drvCss';st.textContent=DRV_CSS;(document.head||document.body).appendChild(st);
  const pad=document.createElement('div');pad.id='drvPad';hud.appendChild(pad);DUI.pad=pad;
  const mk=(id,k,html)=>{let b=document.getElementById(id);if(!b){b=document.createElement('button');b.id=id;b.type='button'}b.className='dbtn';b.dataset.k=k;b.innerHTML=html;b.removeAttribute('hidden');pad.appendChild(b);DUI.b[k]=b;return b};
  mk('bBrake','brake','<span>Brake</span>');mk('bBoost','boost','<span>Boost ▲</span>');
  mk('bExit','exit','<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3H5v18h5M14 8l4 4-4 4M18 12H9"/></svg><span>Exit</span>');
  mk('bRev','rev','<span>R</span><small>reverse</small>');mk('bHorn','horn','<span>Horn</span>');
  const sp=document.createElement('div');sp.id='drvSpeed';sp.innerHTML='<i id="drvGear">D</i><div class="dv"><b id="drvKmh">0</b><span>KM/H</span></div><em id="drvLim">32</em>';pad.appendChild(sp);DUI.speed=sp;
  DUI.kmh=sp.querySelector('#drvKmh');DUI.gear=sp.querySelector('#drvGear');DUI.lim=sp.querySelector('#drvLim');
  const rail=document.createElement('div');rail.id='drvRail';document.body.appendChild(rail);const knob=document.createElement('div');knob.id='drvKnob';document.body.appendChild(knob);DUI.rail=rail;DUI.knob=knob;
  const fade=document.createElement('div');fade.id='drvFade';document.body.appendChild(fade);DUI.fade=fade;
  drvLayout(true)}
/* layout (spec §2.1 / §2.2): box offsets from the safe bottom-right corner; left-handed mirrors x */
function drvSafe(){const cs=getComputedStyle(document.documentElement);const g=n=>parseFloat(cs.getPropertyValue(n))||0;return{t:g('--sat'),r:g('--sar'),b:g('--sab'),l:g('--sal')}}
function drvLayout(force){const W=innerWidth,H=innerHeight,lefty=!!(typeof SETTINGS!=='undefined'&&SETTINGS.lefty);const key=W+'x'+H+(lefty?'L':'R');if(!force&&key===DUI.key&&DUI.L)return DUI.L;DUI.key=key;
  const port=H>W;const sa=drvSafe();const spec=port?{brake:[16,20,88],boost:[118,12,72],exit:[108,98,60],rev:[18,124,60],horn:[106,178,52]}:{brake:[16,16,100],boost:[136,12,80],exit:[108,98,60],rev:[18,128,60],horn:[100,172,52]};
  const c={};for(const k in spec){const [r,b,d]=spec[k];let cx=W-sa.r-r-d/2;const cy=H-sa.b-b-d/2;if(lefty)cx=W-cx;c[k]={x:cx,y:cy,r:d/2,d}}
  const spd=port?{w:112,h:52,x:W-sa.r-16-112,y:H-sa.b-246-52}:{w:120,h:56,x:W-sa.r-16-120,y:sa.t+72};if(lefty)spd.x=W-spd.x-spd.w;
  const bxR=lefty?W-c.boost.x:c.boost.x;/* pad box in right-handed coordinates, mirrored below */
  let pad;if(port){const bl=bxR-c.boost.r-4;pad={x0:bl,x1:W,y0:Math.min(spd.y,c.horn.y-c.horn.r)-6,y1:H}}else{pad={x0:bxR-c.boost.r-16,x1:W,y0:c.horn.y-c.horn.r-16,y1:H}}
  if(lefty){const a=W-pad.x1,b=W-pad.x0;pad.x0=a;pad.x1=b}
  const rad=document.getElementById('radar');const rb=rad?rad.getBoundingClientRect().bottom:128;
  const sy0=port?Math.max(rb+24,0.40*H):rb+24;let steer;
  if(!lefty)steer={x0:0,x1:port?Math.min(W/2,pad.x0-4):W/2,y0:sy0,y1:H};else steer={x0:port?Math.max(W/2,pad.x1+4):W/2,x1:W,y0:sy0,y1:H};
  const L={W,H,port,lefty,c,spd,pad,steer};DUI.L=L;
  if(DUI.ok){for(const k in c){const b=DUI.b[k];if(!b)continue;const q=c[k];const s=q.d+9.5;b.style.left=(q.x-s/2)+'px';b.style.top=(q.y-s/2)+'px';b.style.width=s+'px';b.style.height=s+'px';b.style.right='auto';b.style.bottom='auto';
      b.style.fontSize=(k==='brake'?(port?15:16):k==='boost'?14:k==='horn'?11:12)+'px'}
    const sp=DUI.speed;sp.style.left=spd.x+'px';sp.style.top=spd.y+'px';sp.style.width=spd.w+'px';sp.style.height=spd.h+'px';sp.style.right='auto';sp.style.bottom='auto'}
  return L}
function drvHudTick(dt,c){if(!DUI.ok)drvUIInit();if(!DUI.ok)return;drvLayout();const st=DRV.s;const kmh=Math.round(Math.abs(c.vf)*KMH);
  if(DUI._k!==kmh){DUI._k=kmh;DUI.kmh.textContent=kmh}
  const R=c.vf<-0.3||st.mode==='rev'||st.mode==='unpin';const g=R?'R':'D';if(DUI._g!==g){DUI._g=g;DUI.gear.textContent=g;DUI.gear.className=R?'r':''}
  const cap=Math.round((DRV.in.boost&&!st.noBoost?st.boostCap:st.cruiseCap)*KMH);const lim=st.lamp?'ASSIST':String(cap);if(DUI._l!==lim){DUI._l=lim;DUI.lim.textContent=lim;DUI.lim.className=st.lamp?'as':''}
  const ex=DUI.b.exit;if(ex){const hold=DIN.exitHold||DIN.exitLabelT>0;if(hold!==DUI._h){DUI._h=hold;ex.classList.toggle('hold',!!hold);ex.innerHTML=hold?'<span>Hold to<br>exit</span>':'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3H5v18h5M14 8l4 4-4 4M18 12H9"/></svg><span>Exit</span>'}
    if(hold){const p=DIN.exitHold?clamp(DIN.exitHold.t/DRV.P.exitHold,0,1):0;ex.style.setProperty('--p',p.toFixed(2))}}
  if(DUI.rev)DUI.rev=null;
  /* safe-reset fade */
  if(DUI.fade){let o=0;if(st.reset>0)o=st.reset>0.25?clamp((0.5-st.reset)/0.25,0,1):clamp(st.reset/0.25,0,1);if(DUI._fo!==o){DUI._fo=o;DUI.fade.style.opacity=o.toFixed(2)}}}

/* ============================== IN-CAR CHASE CAMERA (spec §4) ==============================
   Behind the car always (no flip when reversing), yaw spring with |ω| ≤ 120°/s and |α| ≤ 400°/s², car centre held in the framing
   band (64 % of the height landscape, 56 % portrait), obstacle rays against b/w/f/t/p with a 3 m minimum boom and a rise. */
const DCAM={ok:false,yaw:0,w:0,pitch:0.25,pv:0,d:6,dv:0,hold:0,rise:0,riseV:0,y:0,yv:0,fov:60,fv:0,ease:1,recentre:false,lastW:0};
const DCAM_K={b:1,w:1,f:1,t:1,p:1};
function drvCamRay(ax,az,bx,bz){stamp++;let best=1;const dx=bx-ax,dz=bz-az;const gx0=Math.floor(Math.min(ax,bx)/CELL),gx1=Math.floor(Math.max(ax,bx)/CELL),gz0=Math.floor(Math.min(az,bz)/CELL),gz1=Math.floor(Math.max(az,bz)/CELL);
  for(let gx=gx0;gx<=gx1;gx++)for(let gz=gz0;gz<=gz1;gz++){const a=grid.get(gx*65536+gz);if(!a)continue;
    for(let i=0;i<a.length;i++){const s=a[i];if(s.s===stamp)continue;s.s=stamp;if(!DCAM_K[s.kind])continue;
      const ex=s.bx-s.ax,ez=s.bz-s.az,den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)continue;const t=((s.ax-ax)*ez-(s.az-az)*ex)/den,u=((s.ax-ax)*dz-(s.az-az)*dx)/den;if(t>0&&t<best&&u>=-0.02&&u<=1.02)best=t}}
  return best}
const _dcv=new THREE.Vector3();
function drvCamera(dt){const c=player.car,S=CARTYPES[c.type],rp=DRV.rp;const port=camera.aspect<1;const v=c.vf||0,kmh=Math.abs(v)*KMH;const rev=v<-0.5||(DRV.s&&(DRV.s.mode==='rev'||DRV.s.mode==='unpin'));
  dt=Math.max(1e-4,Math.min(0.1,dt));
  if(!DCAM.ok){DCAM.ok=true;DCAM.yaw=camYaw;DCAM.w=0;DCAM.pitch=clamp(camPitch,0.05,0.6);DCAM.pv=0;const dx=camera.position.x-c.x,dz=camera.position.z-c.z;DCAM.d=clamp(Math.hypot(dx,dz)||6,3,8);DCAM.dv=0;DCAM.hold=0;DCAM.rise=0;DCAM.riseV=0;DCAM.y=rp.y;DCAM.yv=0;DCAM.fov=camera.fov;DCAM.fv=0;DCAM.ease=1;DCAM.lastW=0;DCAM.lastCar=rp.yaw}
  /* ---- yaw: manual look pauses auto-follow; it resumes 1.0 s after the last look move, easing in over 0.5 s */
  const idle=(performance.now()-(typeof lastDrag!=='undefined'?lastDrag:0))/1000;const looking=(typeof input!=='undefined'&&input.looking)||idle<1.0;
  if(DCAM.recentre){DCAM.recentre=false;DCAM.yaw=rp.yaw;DCAM.w=0;camYaw=DCAM.yaw}
  if(looking){DCAM.w=wrapA(camYaw-DCAM.yaw)/dt;DCAM.yaw=camYaw;DCAM.ease=0;DCAM.manual=true}
  else{DCAM.manual=false;DCAM.ease=Math.min(1,DCAM.ease+dt/0.5);const err=wrapA(DCAM.yaw-rp.yaw);const stT=lerp(0.45,0.25,clamp(Math.abs(v)/15,0,1));const om=2/stT;
    const wc=DCAM.lastCar===undefined?0:wrapA(rp.yaw-DCAM.lastCar)/dt;const kff=rev?0.55:0;
    let al=(-om*om*err-2*om*(DCAM.w-kff*wc))*DCAM.ease;const AM=400/57.2958,WM=120/57.2958;al=clamp(al,-AM,AM);
    DCAM.w=clamp(DCAM.w+al*dt,-WM,WM);DCAM.yaw=wrapA(DCAM.yaw+DCAM.w*dt);camYaw=DCAM.yaw}
  DCAM.lastCar=rp.yaw;
  /* ---- pitch, boom, fov */
  const pitT=(Math.min(20,12+0.1*kmh)+(port?3:0)+(rev?5:0))/57.2958;
  if(looking)DCAM.pitch=clamp(camPitch,-0.1,0.9);else{DCAM.pitch=sdamp(DCAM.pitch,pitT,DCAM.pv,0.6,dt);DCAM.pv=_sdV;camPitch=DCAM.pitch}
  const want=Math.min(8,5.6+0.035*kmh)*(port?1.2:1)-(rev?0.5:0);
  const fovT=(port?72:60)+Math.min(14,0.15*kmh);DCAM.fov=sdamp(DCAM.fov,fovT,DCAM.fv,0.45,dt);DCAM.fv=_sdV;
  /* ---- pivot: interpolated car pose (no body pitch / roll), height smoothed */
  DCAM.y=sdamp(DCAM.y,rp.y,DCAM.yv,0.15,dt);DCAM.yv=_sdV;const px=rp.x,pz=rp.z,piv=DCAM.y+1.15;
  const sy=Math.sin(DCAM.yaw),cy=Math.cos(DCAM.yaw),rx=-cy,rz=sy;let pit=DCAM.pitch;const cp=Math.cos(pit);
  /* ---- obstacles: centre ray + whiskers at ±0.5 m; pull in fast (0.05 s), hold 0.4 s, ease out over 0.6 s; min boom 3 m, then rise */
  const hd=want*cp;let t=drvCamRay(px,pz,px-sy*hd,pz-cy*hd);t=Math.min(t,drvCamRay(px,pz,px-sy*hd+rx*0.5,pz-cy*hd+rz*0.5),drvCamRay(px,pz,px-sy*hd-rx*0.5,pz-cy*hd-rz*0.5));
  let hA=t<1?Math.max(0.4,t*hd-0.35):hd;let dT=hA/cp,riseT=0;
  if(dT<3.0){const sq=clamp(1-hA/(3.0*cp),0,1);riseT=1.8*sq;pit=pit+(35/57.2958-pit)*sq}
  if(dT<DCAM.d-0.01){DCAM.d=sdamp(DCAM.d,dT,DCAM.dv,0.05,dt);DCAM.dv=_sdV;if(DCAM.d>dT+0.15)DCAM.d=dT+0.15;DCAM.hold=0.4}
  else{if(DCAM.hold>0){DCAM.hold-=dt;DCAM.dv=0}else{DCAM.d=sdamp(DCAM.d,dT,DCAM.dv,0.3,dt);DCAM.dv=_sdV}}
  /* never further out than the free distance this frame */
  if(t<1&&DCAM.d*cp>hA+0.05)DCAM.d=hA/cp;
  DCAM.rise=sdamp(DCAM.rise,riseT,DCAM.riseV,0.18,dt);DCAM.riseV=_sdV;
  const d=DCAM.d,hz=Math.min(d*Math.cos(pit),hA);let cx=px-sy*hz,cz=pz-cy*hz,cyy=piv+d*Math.sin(pit)+DCAM.rise;
  const floor=groundY(cx,cz)+0.35;if(cyy<floor)cyy=floor;
  /* shake only for crashes, ≤ 5 cm, as a pure translation of camera and aim point (the view never rotates: C1) */
  let ox=0,oy=0,oz=0;if(camShake>0.001){DCAM.t=(DCAM.t||0)+dt;const a=Math.min(1,camShake)*0.05,tt=DCAM.t;ox=Math.sin(tt*41)*a;oy=Math.sin(tt*53+0.7)*a;oz=Math.sin(tt*67+1.3)*a;camShake=Math.max(0,camShake-dt*2.5)}else camShake=0;
  camera.position.set(cx+ox,cyy+oy,cz+oz);
  if(Math.abs(camera.fov-DCAM.fov)>0.02){camera.fov=DCAM.fov;camera.updateProjectionMatrix()}
  /* framing band: look at the car centre, then tilt up so it sits at 64 % (landscape) / 56 % (portrait) of the height */
  const ccy=rp.y+S.H*0.5;_dcv.set(px+ox,ccy+oy,pz+oz);camera.lookAt(_dcv);const aim=port?0.56:0.64;const th=Math.tan(camera.fov*Math.PI/360);camera.rotateX(Math.atan((2*aim-1)*th));
  if(typeof CAMS!=='undefined'){CAMS.ok=false;CAMS.x=px;CAMS.z=pz;CAMS.y=piv;CAMS.d=Math.min(d,camDist||4.4)}
  if(typeof camP!=='undefined'){camP.copy(camera.position);camT.set(px,ccy,pz)}}
/* install: wrap updateCamera (80_player.js loads after this file), the UI, the debug hooks */
function drvInstall(){if(DRV.installed)return;DRV.installed=true;
  if(typeof updateCamera==='function'&&!updateCamera._drv){const base=updateCamera;const f=function(dt){if(player.car&&!freeCam&&!(typeof CUT!=='undefined'&&CUT)){drvCamera(dt);return}if(!player.car)DCAM.ok=false;return base(dt)};f._drv=true;f.base=base;updateCamera=f}
  drvUIInit();
  if(window.__gk){const g=window.__gk;g.DRV=DRV;g.KERB=KERB;
    g.drive=()=>{const c=player.car,st=DRV.s;if(!c||!st)return null;return{mode:st.mode,v:+c.vf.toFixed(3),kmh:+(Math.abs(c.vf)*KMH).toFixed(1),cap:+(st.tgt*KMH).toFixed(1),capWhy:DRV.capWhy,
      cruiseCap:+(st.cruiseCap*KMH).toFixed(1),boostCap:+(st.boostCap*KMH).toFixed(1),guardFree:+(+st.guard).toFixed(2),guardBlocker:st.guardWhy,onCarriage:st.onCarriage,wallT:+st.wallT.toFixed(2),
      unpin:+st.unpin.toFixed(2),hp:+(c.hp||0).toFixed(1),x:+c.x.toFixed(2),z:+c.z.toFixed(2),yaw:+c.yaw.toFixed(4),wrongWay:st.wrongWay,lamp:st.lamp,reset:st.reset>0,s:+DRV.in.jx.toFixed(3),dl:+st.dl.toFixed(3)}};
    if(!g.hudRects)g.hudRects=drvHudRects;g.drvLayout=()=>drvLayout(true)}}
/* rects of every visible control (+ the steer zone, the pad box and the car's projected screen box) */
function drvHudRects(){const out={W:innerWidth,H:innerHeight,controls:{}};const ids=['bBrake','bBoost','bExit','bRev','bHorn','drvSpeed','radar','pauseBtn','bCar','bJump','bAct','bSprint','bUse','sub','hint','toasts','objBox'];
  for(const id of ids){const e=document.getElementById(id);if(!e)continue;const cs=getComputedStyle(e);const r=e.getBoundingClientRect();let vis=r.width>0&&cs.display!=='none'&&cs.visibility!=='hidden';
    for(let p=e.parentElement;p&&vis;p=p.parentElement){const s=getComputedStyle(p);if(s.display==='none'||s.visibility==='hidden')vis=false}
    if(!vis)continue;const o={x:r.left,y:r.top,w:r.width,h:r.height};if(e.classList.contains('dbtn')){const L=DUI.L;const k=e.dataset.k;if(L&&L.c[k]){o.cx=L.c[k].x;o.cy=L.c[k].y;o.r=L.c[k].r;o.hitR=L.c[k].r+4}}out.controls[id]=o}
  if(DUI.L){out.steer=Object.assign({},DUI.L.steer);out.pad=Object.assign({},DUI.L.pad)}
  if(player.car){const c=player.car,S=CARTYPES[c.type];let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;const fx=Math.sin(c.yaw),fz=Math.cos(c.yaw),rx=-Math.cos(c.yaw),rz=Math.sin(c.yaw);
    for(const a of[-1,1])for(const b of[-1,1])for(const hh of[0,1]){_dcv.set(DRV.rp.x+fx*a*S.L/2+rx*b*S.W/2,DRV.rp.y+hh*S.H,DRV.rp.z+fz*a*S.L/2+rz*b*S.W/2).project(camera);const sx=(_dcv.x+1)/2*innerWidth,sy=(1-_dcv.y)/2*innerHeight;x0=Math.min(x0,sx);x1=Math.max(x1,sx);y0=Math.min(y0,sy);y1=Math.max(y1,sy)}
    out.car={x:x0,y:y0,w:x1-x0,h:y1-y0};_dcv.set(DRV.rp.x,DRV.rp.y+S.H/2,DRV.rp.z).project(camera);out.carCentre={x:(_dcv.x+1)/2*innerWidth,y:(1-_dcv.y)/2*innerHeight}}
  return out}
if(document.readyState==='loading')addEventListener('DOMContentLoaded',drvInstall);else setTimeout(drvInstall,0);
