
/* ============================== LEVIDOU ADDITIONS ============================== */
// an edge frame with an explicit orientation (for railings of free-standing balconies)
const mkF=(a,ux,uz,nx,nz,L)=>({a,c:[a[0]+ux*L,a[1]+uz*L],L,ux,uz,nx,nz});
/* individual cantilever balcony (1980s blocks, Levidou 5): marble-edged slab + iron railing on three sides, sometimes a plant pot */
function indivBalc(f,c,w,y0,cfg,seed){const bw=w+0.9,dp=1.0;bx(O,f,c,dp/2,y0-0.16,bw,dp,0.16,MARBLE,TMt('marble'));
  bx(O,f,c,dp-0.03,y0-0.2,bw+0.04,0.06,0.2,shade(MARBLE,0.92),TMt('marble'));
  const A=P(f,c-bw/2,dp),B=P(f,c+bw/2,0);const t=cfg.rail||'iron';
  railing(mkF(A,f.ux,f.uz,f.nx,f.nz,bw),0,bw,y0,t,cfg,0);
  railing(mkF(P(f,c-bw/2,0),f.nx,f.nz,-f.ux,-f.uz,dp),0,dp,y0,t,cfg,0);railing(mkF(B,f.nx,f.nz,f.ux,f.uz,dp),0,dp,y0,t,cfg,0);
  if(cfg.planters&&hf(seed*3+1)<0.5){const p=P(f,c+bw/2-0.35,dp-0.3);O.cyl(p[0],y0,p[1],0.2,0.16,0.38,8,H('#a0522d'),RECT[T.white],true);O.cyl(p[0],y0+0.38,p[1],0.3,0.1,0.55,7,H('#4d6b34'),RECT[TT('hedge',T.white)],true)}}
/* ground-floor windows of a non-shop stretch (lobby side, residential end walls): raised sills, dark frames, some shutters closed */
function winUnit(f,a,b,gy,cfg){const L=b-a;const n=Math.max(1,Math.round(L/2.7)),bw=L/n,out=[];
  for(let i=0;i<n;i++){const c=a+(i+0.5)*bw,w=Math.min(1.25,bw-0.8);if(w<0.5)continue;const ya=gy+1.0,yb=gy+2.55;
    opening(O,f,c-w/2,c+w/2,ya,yb,0.18,{frame:H('#3a3632'),mull:2,gl:hf(c*7+gy)<0.3?1:0,shut:cfg.shut?[0,0.2,0.5,1][Math.floor(hf(c*13)*4)]:0,shutCol:cfg.shut?H(cfg.shut):null,sill:true});out.push([c-w/2,c+w/2,ya,yb])}
  return out.length?out:null}
/* vacant unit: empty glass shop with a red-on-white "ΕΝΟΙΚΙΑΖΕΤΑΙ / TO LET" bill (census tier C/X history or no listing: the honest state of an unknown unit) */
function toletUnit(f,s0,s1,gy,gTop,cfg,neo){const w=s1-s0;const glassTop=Math.min(gTop-0.95,gy+(neo?3.25:2.95));const fr=H(cfg.frame||'#2e2f31');const dw=Math.min(1.2,Math.max(0.9,w*0.3)),dc=(s0+s1)/2;
  opening(O,f,s0,s1,gy+0.02,glassTop,0.2,{glass:TT('kvGlass',T.win),glassCol:H('#bdb8ae'),gl:0,frame:fr,fw:0.07,mull:Math.max(1,Math.round(w/1.7)),tr:gy+2.45,door:[dc-dw/2,dc+dw/2],rev:H('#e8e4dc'),revT:TMt('marbleW','marble'),kick:0.32});
  const su=signUV('tolet');if(su){const pw=Math.min(1.5,w-0.6),c=dc+(w>3?(dw/2+pw/2+0.1):0);fq(O,f,c-pw/2,c+pw/2,gy+1.45,gy+1.45+pw/10,-0.17,C1,su.tile,su.uv,0)}
  const fy0=glassTop+0.06,fy1=Math.min(gTop-0.15,glassTop+0.7);bx(O,f,(s0+s1)/2,0.05,fy0,w-0.04,0.1,fy1-fy0,shade(fr,1.0),T.white);return[s0,s1,gy+0.02,fy1]}
/* census tier-B shop drawn here without a MAP.pois record: append one so the interiors module makes it enterable (and the map can find it) */
function addPoi(s,idx,ei,f,a,b){if(!Array.isArray(MAP.pois)||!s.n)return 0;const want=nrm(s.n),c=(a+b)/2,cp=P(f,c,0);
  if(MAP.pois.some(p=>nrm(p.name)===want&&Math.hypot((p.fx!=null?p.fx:p.x)-cp[0],(p.fz!=null?p.fz:p.z)-cp[1])<40))return 0;
  const dw=Math.min(1.25,Math.max(0.9,(b-a)*0.32)),dpos=s.door||'c',dc=dpos==='l'?a+0.2+dw/2:dpos==='r'?b-0.2-dw/2:c,dp=P(f,dc,0),r=v=>+v.toFixed(2);
  const p={id:'lm-levidou:'+want,src:'lm-levidou',cat:s.cat,tag:'',name:s.n,nameLatin:s.n,x:r(cp[0]),z:r(cp[1]),focus:1,play:1,bay:'shop',posErrM:14,conf:0.6,bg:s.bg,fg:s.fg,
    b:idx,e:ei,t:+(c/f.L).toFixed(4),w:r(b-a),fx:r(cp[0]),fz:r(cp[1]),nx:+f.nx.toFixed(3),nz:+f.nz.toFixed(3),door:[r(dp[0]),r(dp[1])],street:'Λεβίδου',number:s.no||null,tier:'B',lm:'lm-levidou'};
  MAP.pois.push(p);LV.added.push(s.n);return[p]}
/* glazed octagonal roof lantern (centre of the Kazakos pavilion; the orthophoto shows a raised centre on the flat roof) */
function lantern(ps,top){let cx=0,cz=0;for(const p of ps){cx+=p[0];cz+=p[1]}cx/=ps.length;cz/=ps.length;let rm=0;for(const p of ps)rm+=Math.hypot(p[0]-cx,p[1]-cz);rm/=ps.length;
  const r=rm*0.27,N=8,y0=top,y1=top+0.35,y2=top+1.35,y3=top+2.0,a0=Math.atan2(ps[0][1]-cz,ps[0][0]-cx);const pt=(k,rr)=>[cx+Math.cos(a0+k/N*TAU)*rr,cz+Math.sin(a0+k/N*TAU)*rr];
  const wc=H('#f3ead6'),gc=H('#b9c7cc');
  for(let k=0;k<N;k++){const a=pt(k,r),b=pt(k+1,r),m=a0+(k+0.5)/N*TAU,nx=Math.cos(m),nz=Math.sin(m);const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
    O.wall(a[0],a[1],b[0],b[1],y0,y0,y1,y1,nx,nz,0,L,0,0.35,wc,RECT[TMt('plaster')],0);O.wall(a[0],a[1],b[0],b[1],y1,y1,y2,y2,nx,nz,0,1,0,1,gc,RECT[TT('kvGlass',T.win)],1);
    O.wall(a[0],a[1],b[0],b[1],y2,y2,y2+0.12,y2+0.12,nx,nz,0,L,0,0.12,wc,RECT[TMt('marble')],0);
    const A=pt(k,r+0.12),B=pt(k+1,r+0.12);t3(O,[A[0],y2+0.12,A[1]],[B[0],y2+0.12,B[1]],[cx,y3,cz],[0,0],[1,0],[0.5,0.6],H('#7f8a86'),TMt('metalL','metal'),0,[0,1,0]);
    t3(O,[A[0],y2+0.11,A[1]],[B[0],y2+0.11,B[1]],[a[0],y2+0.11,a[1]],[0,0],[1,0],[0,1],shade(wc,0.8),TMt('plaster'),0,[0,-1,0])}
  O.cyl(cx,y3-0.05,cz,0.05,0.02,0.45,6,H('#4a4f50'),RECT[TMt('metalL','metal')],true)}

/* ---------- small arched opening as a facade decal (chapel): dark glass/timber rectangle + semicircular head + whitewash/marble surround ---------- */
function archDecal(f,s,y0,w,h,d,col,frameCol,gl){const r=w/2,yc=y0+h-r;fq(O,f,s-r,s+r,y0,yc,d,col,T.white,null,gl||0);
  const K=8;for(let k=0;k<K;k++){const a=k/K*Math.PI,b=(k+1)/K*Math.PI;t3(O,V(f,s,d,yc),V(f,s+Math.cos(a)*r,d,yc+Math.sin(a)*r),V(f,s+Math.cos(b)*r,d,yc+Math.sin(b)*r),[0,0],[1,0],[0,1],col,T.white,gl||0,[f.nx,0,f.nz])}
  if(frameCol){const fc=frameCol,t=0.12;bx(O,f,s-r-t/2,d+0.03,y0,t,0.06,h-r,fc,TMt('marble'));bx(O,f,s+r+t/2,d+0.03,y0,t,0.06,h-r,fc,TMt('marble'));
    for(let k=0;k<K;k++){const a=k/K*Math.PI,b=(k+1)/K*Math.PI,R=r+t;const p1=[s+Math.cos(a)*r,yc+Math.sin(a)*r],p2=[s+Math.cos(b)*r,yc+Math.sin(b)*r],p3=[s+Math.cos(b)*R,yc+Math.sin(b)*R],p4=[s+Math.cos(a)*R,yc+Math.sin(a)*R];
      q3(O,V(f,p1[0],d+0.06,p1[1]),V(f,p4[0],d+0.06,p4[1]),V(f,p3[0],d+0.06,p3[1]),V(f,p2[0],d+0.06,p2[1]),[0,0],[1,0],[1,1],[0,1],fc,TMt('marble'),0,[f.nx,0,f.nz])}
    bx(O,f,s,d+0.08,y0-0.08,w+0.3,0.16,0.08,fc,TMt('marble'))}}
function ironCross(x,y,z,yaw,h){const c=H('#2a2a2a');O.box(x,y+h/2,z,0.06,h,0.06,yaw,c,RECT[TMt('metalL','metal')]);O.box(x,y+h*0.68,z,h*0.55,0.06,0.06,yaw,c,RECT[TMt('metalL','metal')])}

/* ============================== PANAGITSA CHAPEL ==============================
   single nave 16.1 × 8.6 m (OSM), polygonal apse to the east (OSM vertices 1-4), whitewashed walls on a stone plinth, tiled gable roof (ortho),
   arched west door with a marble surround and an oculus, side door on the street (north) side where the map's church door is, round-headed
   windows, a bell-cote on the west gable, iron crosses. No open photo: the type is the standard Attic chapel (inferred). */
function chapel(ps,sg,cfg,idx){const n=ps.length;const E=[];for(let i=0;i<n;i++)E.push(FR(ps[i],ps[(i+1)%n],sg));
  let gmin=Infinity,gmax=-Infinity;for(const p of ps){const y=terr(p[0],p[1]);gmin=Math.min(gmin,y);gmax=Math.max(gmax,y)}
  const gy=gmax+0.35,base=gmin-0.5,eave=gy+cfg.eave,ridge=gy+cfg.ridge,wallC=H(cfg.wall),stone=H('#cdbfa6'),marb=H('#f1eee8'),roofC=H(cfg.roofCol),wood=H('#5b3b24'),dark=H('#2b3036');
  let li=0;for(let i=0;i<n;i++)if(E[i].L>E[li].L)li=i;const ux=E[li].ux,uz=E[li].uz,vx=-uz,vz=ux;const loc=p=>[p[0]*ux+p[1]*uz,p[0]*vx+p[1]*vz],glob=(s,t)=>[s*ux+t*vx,s*uz+t*vz];
  const L=ps.map(loc);let smin=1e9,smax=-1e9,tmin=1e9,tmax=-1e9;for(const q of L){smin=Math.min(smin,q[0]);smax=Math.max(smax,q[0]);tmin=Math.min(tmin,q[1]);tmax=Math.max(tmax,q[1])}
  // apse = vertices more than 0.5 m beyond the east wall line (taken from the two outermost corners on that side)
  const eastC=L.filter(q=>q[0]>smax-2.5);let qa=eastC[0],qb=eastC[0];for(const q of eastC){if(q[1]<qa[1])qa=q;if(q[1]>qb[1])qb=q}
  const sEc=(qa[0]+qb[0])/2,east=smax-sEc>0.5,sE=east?sEc:smax;
  const isApse=i=>east&&L[i][0]>sE+0.3||east&&L[(i+1)%n][0]>sE+0.3;const tmid=(tmin+tmax)/2;
  // walls: plinth (stone) + whitewash up to the eave (apse faces lower)
  const apseTop=eave-1.0;
  for(let i=0;i<n;i++){const f=E[i];if(f.L<0.05)continue;const top=isApse(i)?apseTop:eave;fq(O,f,0,f.L,base,gy+0.45,0.04,stone,TMt('ashlar','marble'));fq(O,f,0,f.L,gy+0.45,top,0,wallC,TMt('plaster'));
    bx(O,f,f.L/2,0.06,gy+0.4,f.L+0.08,0.12,0.08,marb,TMt('marble'))}
  // east gable wall over the apse junction
  {const a=glob(sE,tmin),b=glob(sE,tmax);const f=FR(a,b,1);const nn=[ux,uz];if(f.nx*nn[0]+f.nz*nn[1]<0){f.nx=-f.nx;f.nz=-f.nz}fq(O,f,0,f.L,apseTop,eave,0,wallC,TMt('plaster'))}
  // gable roof (eaves overhang 0.35 m), ridge along the nave axis
  const o=0.35,sw=smin-o,se=sE+o,ta=tmin-o,tb=tmax+o;const G=(s,t,y)=>{const g=glob(s,t);return[g[0],y,g[1]]};const ye=eave-0.12;
  for(const [t0,want] of[[ta,-1],[tb,1]]){const A=G(sw,t0,ye),B=G(se,t0,ye),C=G(se,tmid,ridge),D=G(sw,tmid,ridge);const sl=Math.hypot(tmid-t0,ridge-ye),Ls=se-sw;
    q3(O,A,B,C,D,[0,0],[Ls,0],[Ls,sl],[0,sl],roofC,TMt('tiles','tiles'),0,[vx*want*0.5,1,vz*want*0.5]);
    q3(O,[A[0],A[1]-0.06,A[2]],[B[0],B[1]-0.06,B[2]],[C[0],C[1]-0.06,C[2]],[D[0],D[1]-0.06,D[2]],[0,0],[Ls,0],[Ls,sl],[0,sl],shade(wallC,0.8),TMt('plaster'),0,[0,-1,0]);
    // roof edge fascia + ridge tiles
    const Ae=G(sw,t0,ye-0.14),Be=G(se,t0,ye-0.14);q3(O,Ae,[Be[0],Be[1],Be[2]],B,A,[0,0],[1,0],[1,1],[0,1],shade(roofC,0.8),TMt('tiles','tiles'),0,[vx*want,0,vz*want])}
  {const a=G(sw,tmid,ridge),b=G(se,tmid,ridge);O.box((a[0]+b[0])/2,ridge+0.05,(a[2]+b[2])/2,se-sw,0.14,0.26,Math.atan2(-uz,ux),shade(roofC,0.85),RECT[TMt('tiles','tiles')])}
  // gable triangles (west + east)
  for(const [s,dir] of[[smin,-1],[sE,1]]){const A=G(s,tmin,eave),B=G(s,tmax,eave),C=G(s,tmid,ridge);t3(O,A,B,C,[0,0],[1,0],[0.5,0.5],wallC,TMt('plaster'),0,[ux*dir,0,uz*dir]);
    // raking white cornice
    for(const [t0] of[[tmin],[tmax]]){const p=G(s+dir*0.05,t0-(t0<tmid?o:-o)*0.6,ye-0.02),q=G(s+dir*0.05,tmid,ridge+0.02);const p2=[p[0],p[1]+0.14,p[2]],q2=[q[0],q[1]+0.14,q[2]];q3(O,p,q,q2,p2,[0,0],[1,0],[1,1],[0,1],marb,TMt('marble'),0,[ux*dir,0,uz*dir])}}
  // apse half-roof: fan from the apse wall tops to the gable wall
  if(east){const Q=G(sE,tmid,eave-0.15);for(let i=0;i<n;i++){if(!isApse(i))continue;const a=ps[i],b=ps[(i+1)%n];const la=loc(a),lb=loc(b);if(la[0]<sE-0.05&&lb[0]<sE-0.05)continue;
      const A=[a[0]+(a[0]-Q[0])*0.06,apseTop-0.05,a[1]+(a[1]-Q[2])*0.06],B=[b[0]+(b[0]-Q[0])*0.06,apseTop-0.05,b[1]+(b[1]-Q[2])*0.06];t3(O,A,B,Q,[0,0],[1,0],[0.5,1],roofC,TMt('tiles','tiles'),0,[0,1,0])}}
  // openings: west door + oculus, north door at the map's church door, round-headed windows, apse slit
  const fW=E.reduce((m,f,i)=>{const c=loc(P(f,f.L/2,0));return c[0]<m.c?{c:c[0],i}:m},{c:1e9,i:0}).i;const W=E[fW];
  archDecal(W,W.L/2,gy+0.02,1.35,3.0,0.02,wood,marb,0);bx(O,W,W.L/2,0.02,gy+0.02,0.04,0.03,2.3,shade(wood,0.6),T.white);// door leaves split
  for(let k=0;k<2;k++)bx(O,W,W.L/2,0.55+k*0.3,gy-0.35+k*0.17,2.2-k*0.4,0.3,0.18,marb,TMt('marble'));
  {const c=V(W,W.L/2,0.03,gy+3.95);const K=10;for(let k=0;k<K;k++){const a=k/K*TAU,b=(k+1)/K*TAU;t3(O,c,V(W,W.L/2+Math.cos(a)*0.36,0.03,gy+3.95+Math.sin(a)*0.36),V(W,W.L/2+Math.cos(b)*0.36,0.03,gy+3.95+Math.sin(b)*0.36),[0,0],[1,0],[0,1],dark,T.white,1,[W.nx,0,W.nz])}
    bx(O,W,W.L/2,0.04,gy+3.95-0.48,0.96,0.08,0.12,marb,TMt('marble'));bx(O,W,W.L/2,0.04,gy+3.95+0.36,0.96,0.08,0.12,marb,TMt('marble'))}
  const doorP=(()=>{try{const p=MAP.pois.find(q=>q.b===idx&&q.bay==='building');return p?[p.fx,p.fz]:null}catch(e){return null}})();
  for(let i=0;i<n;i++){const f=E[i];if(f.L<6)continue;const c0=loc(P(f,0,0)),c1=loc(P(f,f.L,0));if(Math.abs(c0[1]-c1[1])>2)continue;// long sides only
    let ds=-1;if(doorP){const dx=doorP[0]-f.a[0],dz=doorP[1]-f.a[1],s=dx*f.ux+dz*f.uz,d=dx*f.nx+dz*f.nz;if(Math.abs(d)<2.5&&s>1&&s<f.L-1)ds=s}
    if(ds>0){archDecal(f,ds,gy+0.02,1.1,2.55,0.02,wood,marb,0);bx(O,f,ds,0.45,gy-0.17,1.7,0.9,0.17,marb,TMt('marble'))}
    const nw=f.L>12?3:2;for(let k=0;k<nw;k++){const s=f.L*(k+0.5)/nw;if(ds>0&&Math.abs(s-ds)<1.2)continue;archDecal(f,s,gy+1.55,0.62,1.55,0.02,dark,marb,1)}}
  for(let i=0;i<n;i++)if(isApse(i)&&E[i].L>1.5){archDecal(E[i],E[i].L/2,gy+1.7,0.3,1.2,0.02,dark,marb,1);break}
  // bell-cote on the west gable apex + iron crosses
  {const s=smin+0.22,yb=ridge-0.35;const pier=(t)=>{const g=glob(s,t);O.box(g[0],yb+0.95,g[1],0.45,1.9,0.36,Math.atan2(-uz,ux)+Math.PI/2,wallC,RECT[TMt('plaster')])};pier(tmid-0.62);pier(tmid+0.62);
    const g=glob(s,tmid);O.box(g[0],yb+2.05,g[1],0.5,0.4,1.75,Math.atan2(-uz,ux)+Math.PI/2,wallC,RECT[TMt('plaster')]);O.box(g[0],yb+2.3,g[1],0.6,0.1,1.9,Math.atan2(-uz,ux)+Math.PI/2,marb,RECT[TMt('marble')]);
    O.cyl(g[0],yb+1.35,g[1],0.13,0.25,0.42,10,H('#7a5a2a'),RECT[TMt('metalL','metal')],true);O.box(g[0],yb+1.82,g[1],0.04,0.1,0.8,Math.atan2(-uz,ux),H('#3a3a3a'),RECT[T.white]);
    ironCross(g[0],yb+2.35,g[1],Math.atan2(-uz,ux)+Math.PI/2,0.75)}
  {const g=glob(sE+0.1,tmid);ironCross(g[0],ridge+0.05,g[1],Math.atan2(-uz,ux)+Math.PI/2,0.7)}
  {let cx=0,cz=0;for(const p of ps){cx+=p[0];cz+=p[1]}placed('lm_church',cx/n,cz/n,'Παναγίτσα','lm-levidou')}}

/* ============================== SIMPLE TILED HOUSE (b322) ============================== */
function house(ps,sg,cfg,idx,seed){const n=ps.length;const E=[];for(let i=0;i<n;i++)E.push(FR(ps[i],ps[(i+1)%n],sg));const party=E.map(f=>isParty(f,null));
  let gmin=Infinity,gmax=-Infinity;for(const p of ps){const y=terr(p[0],p[1]);gmin=Math.min(gmin,y);gmax=Math.max(gmax,y)}
  const gy=gmax+0.25,base=gmin-0.5,wallC=H(cfg.wall),trim=H(cfg.trim||'#f4efe4'),top=gy+cfg.gfH+(cfg.lv-1)*cfg.fh;let wmin=1e9;for(const f of E)if(f.L>1)wmin=Math.min(wmin,f.L);
  let di=0;for(let i=0;i<n;i++)if(!party[i]&&E[i].L>E[di].L)di=i;
  for(let i=0;i<n;i++){const f=E[i];if(f.L<0.05)continue;fq(O,f,0,f.L,base,gy,0.02,H('#cfc6b4'),TMt('ashlar','marble'));
    if(party[i]){fq(O,f,0,f.L,gy,top,0,shade(wallC,0.9),TMt('plaster'));continue}
    for(let k=0;k<cfg.lv;k++){const y0=gy+(k?cfg.gfH+(k-1)*cfg.fh:0),y1=k?y0+cfg.fh:gy+cfg.gfH;const holes=[];const nb=f.L<2.2?0:Math.max(1,Math.round(f.L/3.4)),bw=f.L/Math.max(1,nb);
      for(let j=0;j<nb;j++){const c=(j+0.5)*bw;const door=k===0&&i===di&&j===Math.floor(nb/2);const w=door?1.0:Math.min(1.05,bw-0.8);if(w<0.5)continue;const ya=door?y0+0.02:y0+0.95,yb=door?y0+2.25:y0+2.25;
        opening(O,f,c-w/2,c+w/2,ya,yb,0.16,{frame:door?H('#5b3b24'):H('#f1eee6'),glass:door?T.white:undefined,glassCol:door?H('#6a4a32'):undefined,mull:door?1:2,gl:!door&&hf(seed+i*5+j+k*3)<0.3?1:0,
          shut:door?0:[0,0.5,1,1][Math.floor(hf(seed*3+i+j*7+k)*4)],shutCol:H(cfg.shut),sill:!door});
        if(!door){const sc=H(cfg.shut);for(const sd of[-1,1]){const s=c+sd*(w/2+0.06+w/4);if(s-w/4<0.05||s+w/4>f.L-0.05)continue;fq(O,f,s-w/4,s+w/4,ya,yb,0.05,sc,TT('kvShut',T.shutter),[0,1,0,1])}}
        else bx(O,f,c,0.4,y0-0.15,1.6,0.8,0.15,MARBLE,TMt('marble'));holes.push([c-w/2,c+w/2,ya,yb])}
      wallHoles(O,f,0,f.L,y0,y1,0,holes,k?wallC:shade(wallC,0.97),TMt('plaster'))}
    bx(O,f,f.L/2,0.08,top-0.18,f.L,0.16,0.18,trim,TMt('marble'))}
  skirtRoof(ps,sg,top+0.05,Math.max(0.5,wmin/2-0.15),Math.max(1.2,wmin*0.32),cfg.roofCol)}

/* chapel / house: own chunk bookkeeping */
function special(fp,cfg,id){const ps=fp.ps.slice(),n=ps.length,sg=polyArea(ps)>0?1:-1,idx=bIdx(id);let cx=0,cz=0;for(const p of ps){cx+=p[0];cz+=p[1]}cx/=n;cz/=n;
  const ch=chunkAt(cx,cz);O=ch.o;CUT=ch.cut;const v0=O.size()+CUT.size();_nb=nearBuildings(cx,cz);
  for(let i=0;i<n;i++){const a=ps[i],b=ps[(i+1)%n];if(Math.hypot(b[0]-a[0],b[1]-a[1])>0.05)addSeg(a[0],a[1],b[0],b[1],'b')}
  if(cfg.style==='chapel')chapel(ps,sg,cfg,idx);else house(ps,sg,cfg,idx,(fp.b[5]|0)+7);
  LV.tris+=Math.round((O.size()+CUT.size()-v0)/2);LV.built.push('b'+idx+' '+id);return true}

/* ============================== REGISTER ============================== */
LM.register({id:'levidou',at:AT,build(ctx){const t0=performance.now();signList();
  for(const fp of ctx.footprints){try{if(!buildOne(fp))LV.warn.push('no design for '+(fp.b[11]&&fp.b[11].id))}catch(e){console.error('lm-levidou: building',fp.b[11]&&fp.b[11].id,e);LV.warn.push(String(e&&e.stack||e).slice(0,300))}}
  LV.ms=Math.round(performance.now()-t0);LV.tiles=typeof _nextTile!=='undefined'?_nextTile:null}});
})();
