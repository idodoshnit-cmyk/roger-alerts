/* ============================== MAP HELPERS ============================== */
const _bi={};function bIdx(id){if(_bi[id]!==undefined)return _bi[id];let r=-1;if(typeof MAP!=='undefined'&&MAP&&MAP.buildings){for(let i=0;i<MAP.buildings.length;i++){const b=MAP.buildings[i];if(b&&b[11]&&b[11].id===id){r=b._i!=null?b._i:i;break}}}if(r>=0)_bi[id]=r;return r}
const poisOf=idx=>(typeof MAP!=='undefined'&&MAP&&Array.isArray(MAP.pois))?MAP.pois.filter(p=>p.b===idx):[];
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9α-ω]/g,'');

/* ============================== GEOMETRY HELPERS (edge frames) ============================== */
function FR(a,c,sg){const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz)||1e-6,ux=dx/L,uz=dz/L;return{a,c,L,ux,uz,nx:sg>0?uz:-uz,nz:sg>0?-ux:ux}}
const P=(f,s,d)=>[f.a[0]+f.ux*s+f.nx*d,f.a[1]+f.uz*s+f.nz*d];
const V=(f,s,d,y)=>{const p=P(f,s,d);return[p[0],y,p[1]]};
let O,CUT;
function fq(B,f,s0,s1,y0,y1,d,col,tile,uv,gl,dir){if(s1-s0<1e-3||y1-y0<1e-3)return;const a=P(f,s0,d),b=P(f,s1,d),k=dir||1;const u=uv||[s0,s1,y0,y1];B.wall(a[0],a[1],b[0],b[1],y0,y0,y1,y1,f.nx*k,f.nz*k,u[0],u[1],u[2],u[3],col,RECT[tile],gl||0)}
function sq(B,f,s,d0,d1,y0,y1,dir,col,tile,gl){if(Math.abs(d1-d0)<1e-3||y1-y0<1e-3)return;const a=P(f,s,d0),b=P(f,s,d1);B.wall(a[0],a[1],b[0],b[1],y0,y0,y1,y1,f.ux*dir,f.uz*dir,d0,d1,y0,y1,col,RECT[tile],gl||0)}
function hq(B,f,s0,s1,d0,d1,y,down,col,tile,gl){if(s1-s0<1e-3||Math.abs(d1-d0)<1e-3)return;const A=P(f,s0,d0),Bp=P(f,s1,d0),C=P(f,s1,d1),D=P(f,s0,d1);B.hq([A[0],y,A[1]],[Bp[0],y,Bp[1]],[C[0],y,C[1]],[D[0],y,D[1]],[A[0],A[1]],[Bp[0],Bp[1]],[C[0],C[1]],[D[0],D[1]],col,RECT[tile],gl||0,!!down)}
function bx(B,f,s,d,y0,ws,wd,h,col,tile,gl){if(ws<1e-3||wd<1e-3||h<1e-3)return;const p=P(f,s,d);B.box(p[0],y0+h/2,p[1],ws,h,wd,Math.atan2(-f.uz,f.ux),col,RECT[tile],1,gl||0)}
function q3(B,a,b,c,d,ua,ub,uc,ud,col,tile,gl,want){const n=B.nrm(a,b,c);if(n[0]*want[0]+n[1]*want[1]+n[2]*want[2]<0)B.quad(d,c,b,a,ud,uc,ub,ua,col,RECT[tile],gl||0);else B.quad(a,b,c,d,ua,ub,uc,ud,col,RECT[tile],gl||0)}
function t3(B,a,b,c,ua,ub,uc,col,tile,gl,want){const n=B.nrm(a,b,c);if(n[0]*want[0]+n[1]*want[1]+n[2]*want[2]<0)B.tri(a,c,b,ua,uc,ub,col,RECT[tile],gl||0);else B.tri(a,b,c,ua,ub,uc,col,RECT[tile],gl||0)}
function wallHoles(B,f,S0,S1,Y0,Y1,d,holes,col,tile){holes=holes.filter(h=>h[1]>S0&&h[0]<S1&&h[3]>Y0&&h[2]<Y1).sort((a,b)=>a[0]-b[0]);let cur=S0;
  // merge overlapping holes into columns: for each column draw the wall above and below every hole it contains
  let i=0;while(i<holes.length){let c0=Math.max(holes[i][0],S0),c1=Math.min(holes[i][1],S1);const col_=[holes[i]];let j=i+1;while(j<holes.length&&holes[j][0]<c1-1e-3){c1=Math.max(c1,Math.min(holes[j][1],S1));col_.push(holes[j]);j++}
    if(c0>cur)fq(B,f,cur,c0,Y0,Y1,d,col,tile);
    if(col_.length===1){const h=col_[0];if(h[2]>Y0)fq(B,f,c0,c1,Y0,Math.min(h[2],Y1),d,col,tile);if(h[3]<Y1)fq(B,f,c0,c1,Math.max(h[3],Y0),Y1,d,col,tile)}
    else{// several holes sharing a column (e.g. door + fascia): fill the vertical gaps over the column width
      const ys=col_.map(h=>[Math.max(h[2],Y0),Math.min(h[3],Y1)]).sort((a,b)=>a[0]-b[0]);let y=Y0;for(const [a,b] of ys){if(a>y)fq(B,f,c0,c1,y,a,d,col,tile);y=Math.max(y,b)}if(y<Y1)fq(B,f,c0,c1,y,Y1,d,col,tile)}
    cur=c1;i=j}
  if(S1>cur)fq(B,f,cur,S1,Y0,Y1,d,col,tile)}
const ALU=H('#d4d6d6'),MARBLE=H('#eeebe4'),C_SILL=H('#e9e6de'),GREY=H('#9a9ea2'),DARKM=H('#2a2c2e');
/* recessed opening (window, balcony door or shop glazing). o: {glass, glassCol, gl, frame, rev, revT, mull, tr, door:[s0,s1], shut(0..1), shutCol, sill, fw, glassUv} */
function opening(B,f,s0,s1,y0,y1,dep,o){const rev=o.rev||MARBLE,rt=o.revT||TMt('plaster'),fc=o.frame||ALU,fw=o.fw||0.06;
  sq(B,f,s0,0,-dep,y0,y1,1,shade(rev,0.86),rt);sq(B,f,s1,0,-dep,y0,y1,-1,shade(rev,0.86),rt);hq(B,f,s0,s1,-dep,0,y0,false,o.sillCol||C_SILL,TMt('marble'));hq(B,f,s0,s1,-dep,0,y1,true,shade(rev,0.7),rt);
  fq(B,f,s0,s1,y0,y1,-dep,o.glassCol||C1,o.glass||TT('kvGlass',T.win),o.glassUv||[0,1,0,1],o.gl||0);
  const d=-dep+0.025;fq(B,f,s0,s0+fw,y0,y1,d,fc,T.white);fq(B,f,s1-fw,s1,y0,y1,d,fc,T.white);fq(B,f,s0,s1,y1-fw,y1,d,fc,T.white);fq(B,f,s0,s1,y0,y0+fw*1.4,d,fc,T.white);
  const n=o.mull||1;for(let i=1;i<n;i++){const s=s0+(s1-s0)*i/n;if(o.door&&s>o.door[0]-0.1&&s<o.door[1]+0.1)continue;fq(B,f,s-fw/2,s+fw/2,y0,o.tr&&o.door?o.tr:y1,d,fc,T.white)}
  if(o.tr&&o.tr<y1-0.1)fq(B,f,s0,s1,o.tr-fw/2,o.tr+fw/2,d,fc,T.white);
  if(o.door){const [a,b]=o.door;fq(B,f,a-fw,a+fw*0.5,y0,o.tr||y1,d+0.01,fc,T.white);fq(B,f,b-fw*0.5,b+fw,y0,o.tr||y1,d+0.01,fc,T.white);const m=(a+b)/2;bx(B,f,m-0.1,d+0.05,y0+0.9,0.03,0.05,0.85,H('#c0c4c6'),T.white);bx(B,f,m+0.1,d+0.05,y0+0.9,0.03,0.05,0.85,H('#c0c4c6'),T.white)}
  if(o.kick){const kc=shade(fc,0.85);for(const [a,b] of o.door?[[s0,o.door[0]-fw],[o.door[1]+fw,s1]]:[[s0,s1]])fq(B,f,a,b,y0,y0+o.kick,d+0.012,kc,T.white)}
  if(o.shut>0){const hh=(y1-y0)*Math.min(1,o.shut);fq(B,f,s0+fw,s1-fw,y1-hh,y1-fw,d+0.02,o.shutCol||H('#d9d3c3'),TMt('shutterM','shutter'))}
  if(o.sill)bx(B,f,(s0+s1)/2,0.05,y0-0.06,s1-s0+0.14,0.1,0.06,C_SILL,TMt('marble'))}
/* outline offsets: per vertex intersection of the neighbouring edges' offset lines (offset d per edge, outward positive) */
function outline(ps,sg,dOf){const n=ps.length,E=[];for(let i=0;i<n;i++)E.push(FR(ps[i],ps[(i+1)%n],sg));const out=[];
  for(let j=0;j<n;j++){const e0=E[(j-1+n)%n],e1=E[j],d0=dOf((j-1+n)%n),d1=dOf(j);const p=ps[j];
    const a0=[p[0]+e0.nx*d0,p[1]+e0.nz*d0],a1=[p[0]+e1.nx*d1,p[1]+e1.nz*d1];const cr=e0.ux*e1.uz-e0.uz*e1.ux;
    if(Math.abs(cr)<0.08||(d0===0&&d1===0)){out.push(Math.abs(d0)>Math.abs(d1)?a0:a1);continue}
    const t=((a1[0]-a0[0])*e1.uz-(a1[1]-a0[1])*e1.ux)/cr;const q=[a0[0]+e0.ux*t,a0[1]+e0.uz*t];const lim=3*Math.max(Math.abs(d0),Math.abs(d1))+0.5;
    out.push(Math.hypot(q[0]-p[0],q[1]-p[1])>lim?(Math.abs(d0)>Math.abs(d1)?a0:a1):q)}
  return out}
function polyRoof(B,ps,y,col,tile){const tris=triangulate([ps]);for(const t of tris){let [a,b,c]=t;const cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(cr>0){const q=b;b=c;c=q}
  B.tri([a[0],y,a[1]],[b[0],y,b[1]],[c[0],y,c[1]],[a[0],a[1]],[b[0],b[1]],[c[0],c[1]],col,RECT[tile],0,true)}}
/* party wall test: is the ground just outside this edge inside another building? (then no windows / no shops on it) */
let _nb=null;function nearBuildings(cx,cz){const out=[];for(const b of MAP.buildings){const r=b[6];if(!r)continue;if(Math.abs(r[0]-cx)<60&&Math.abs(r[1]-cz)<60){try{out.push(unp(b[10]))}catch(e){}}}return out}
function isParty(f,self){if(f.L<0.3)return true;for(const t of[0.25,0.5,0.75]){const p=P(f,f.L*t,0.7);let hit=false;for(const q of _nb){if(q===self)continue;if(pip(q,p[0],p[1])){hit=true;break}}if(!hit)return false}return true}

/* ============================== SHOPFRONT PIECES ============================== */
function awning(f,s0,s1,yTop,proj,drop,col,type){const c=H(col),y1=yTop-drop,L=s1-s0;const up=[f.nx*0.3,1,f.nz*0.3],dn=[-f.nx*0.3,-1,-f.nz*0.3];
  const fab=TT('kvFabric',T.white);
  if(type==='dome'){// quarter-round "basket" awning: 4 facets
    const N=4;let pa=null;for(let i=0;i<=N;i++){const a=i/N*Math.PI/2;const d=0.04+Math.sin(a)*proj,y=yTop-(1-Math.cos(a))*drop;if(pa){const A=V(f,s0,pa[0],pa[1]),B=V(f,s1,pa[0],pa[1]),C=V(f,s1,d,y),D=V(f,s0,d,y);q3(O,A,B,C,D,[0,0],[L,0],[L,0.5],[0,0.5],c,fab,0,up);q3(O,A,B,C,D,[0,0],[L,0],[L,0.5],[0,0.5],shade(c,0.6),fab,0,dn);
        t3(O,A,D,V(f,s0,0.04,pa[1]),[0,0],[0.4,0],[0,0.4],shade(c,0.85),fab,0,[-f.ux,0,-f.uz]);t3(O,B,C,V(f,s1,0.04,pa[1]),[0,0],[0.4,0],[0,0.4],shade(c,0.85),fab,0,[f.ux,0,f.uz]);
        t3(O,D,V(f,s0,0.04,y),V(f,s0,0.04,pa[1]),[0,0],[0.4,0],[0,0.4],shade(c,0.85),fab,0,[-f.ux,0,-f.uz]);t3(O,C,V(f,s1,0.04,y),V(f,s1,0.04,pa[1]),[0,0],[0.4,0],[0,0.4],shade(c,0.85),fab,0,[f.ux,0,f.uz])}pa=[d,y]}
    return}
  const A=V(f,s0,0.04,yTop),Bv=V(f,s1,0.04,yTop),C=V(f,s1,proj,y1),D=V(f,s0,proj,y1);
  q3(O,A,Bv,C,D,[0,0],[L,0],[L,proj],[0,proj],c,fab,0,up);q3(O,A,Bv,C,D,[0,0],[L,0],[L,proj],[0,proj],shade(c,0.62),fab,0,dn);
  const vh=0.24,v=uvR(0,122,240,182);CUT.wall(C[0],C[2],D[0],D[2],y1-vh,y1-vh,y1,y1,f.nx,f.nz,0,Math.max(1,L/1.4),v[2],v[3],c,RECT[TT('kvBalus',T.rail)],0);
  t3(O,A,D,[D[0],yTop,D[2]],[0,0],[proj,0],[proj,0.3],shade(c,0.8),fab,0,[-f.ux,0,-f.uz]);t3(O,Bv,C,[C[0],yTop,C[2]],[0,0],[proj,0],[proj,0.3],shade(c,0.8),fab,0,[f.ux,0,f.uz]);
}
function signQuad(f,s0,s1,y0,y1,d,key){const su=signUV(key);if(!su)return null;const w=s1-s0,h=y1-y0;let sw=Math.min(w-0.12,(h-0.06)*10),sh=sw/10;if(sw<0.3)return null;const c=(s0+s1)/2,yc=(y0+y1)/2;
  fq(O,f,c-sw/2,c+sw/2,yc-sh/2,yc+sh/2,d,C1,su.tile,su.uv,su.sg.lit===false?0:1);return su}
function fascia(f,s0,s1,y0,y1,s,key,proj){proj=proj||0.1;const bg=H(s.bg||'#1d1d1f');bx(O,f,(s0+s1)/2,proj/2,y0,s1-s0,proj,y1-y0,bg,T.white);signQuad(f,s0,s1,y0,y1,proj+0.006,key)}
function pharmCross(f,s,y){const g=H('#18a558');const p=P(f,s,0.55);bx(O,f,s,0.3,y+0.28,0.08,0.5,0.08,GREY,T.white);
  for(const [w,h] of[[0.62,0.2],[0.2,0.62]])bx(O,f,s,0.62,y-h/2+0.1,0.07,w,h,g,T.white,1);placed('lm_sign',p[0],p[1],'pharmacy cross','lm-levidou')}
function chairAt(x,y,z,yaw,col){O.box(x,y+0.44,z,0.44,0.05,0.44,yaw,col,RECT[T.white]);const bxp=x-Math.sin(yaw)*0.2,bzp=z-Math.cos(yaw)*0.2;O.box(bxp,y+0.68,bzp,0.44,0.44,0.04,yaw,col,RECT[T.white]);
  for(const [a,b] of[[-0.19,-0.19],[0.19,-0.19],[-0.19,0.19],[0.19,0.19]])O.box(x+a,y+0.21,z+b,0.03,0.42,0.03,0,shade(col,0.7),RECT[T.white])}
function terrace(f,s0,s1,gy,t,yAwn){const w=s1-s0;const n=Math.max(1,Math.min(t.t||2,Math.floor((w-0.4)/1.6)));const ch=H(t.ch||'#2b2b2b'),top=H('#e8e4dc');const d0=t.bench?1.0:1.25;
  for(let i=0;i<n;i++){const s=s0+(i+0.5)*w/n;const p=P(f,s,d0+0.35);const y=terr(p[0],p[1])+0.16;
    O.cyl(p[0],y,p[1],0.05,0.05,0.72,6,GREY,RECT[T.white],false);O.cyl(p[0],y+0.72,p[1],0.36,0.36,0.035,10,top,RECT[TMt('marble')],true);O.cyl(p[0],y,p[1],0.22,0.18,0.03,8,GREY,RECT[T.white],true);
    const yaw=Math.atan2(f.ux,f.uz);for(const sd of[-1,1]){const q=P(f,s+sd*0.62,d0+0.35);chairAt(q[0],y,q[1],yaw+sd*Math.PI/2,ch)}
    if(t.umb&&i%2===0){const u=H(t.umb);O.cyl(p[0],y,p[1],0.025,0.025,2.35,4,GREY,RECT[T.white],false);O.cyl(p[0],y+2.0,p[1],1.35,0.04,0.42,8,u,RECT[TT('kvFabric',T.white)],true);O.cyl(p[0],y+1.98,p[1],1.35,1.35,0.06,8,shade(u,0.85),RECT[TT('kvFabric',T.white)],false)}
    addSeg(p[0]-0.3,p[1]-0.3,p[0]+0.3,p[1]+0.3,'p')}
  if(t.planter){for(const s of[s0+0.35,s1-0.35]){const p=P(f,s,0.9);const y=terr(p[0],p[1])+0.16;O.box(p[0],y+0.3,p[1],0.5,0.6,0.5,Math.atan2(-f.uz,f.ux),H('#3a3a3a'),RECT[T.white]);O.cyl(p[0],y+0.6,p[1],0.3,0.16,0.7,7,H('#4d6b34'),RECT[TT('hedge',T.white)],true);addSeg(p[0]-0.25,p[1],p[0]+0.25,p[1],'p')}}}
/* one shop unit. gy = shop floor level, gTop = ceiling of the ground floor (fascia area ends there or earlier) */
function shopUnit(f,s0,s1,gy,gTop,key,s,opt,cfg,neo){const w=s1-s0;const cat=s.cat||'services';const it=intTile(CAT_INT[cat]||'T');
  const glassTop=Math.min(gTop-0.95,gy+(neo?3.25:2.95));const fr=H(s.frame||cfg.frame||'#2e2f31');
  const dw=Math.min(1.25,Math.max(0.9,w*0.32));const dpos=opt&&opt.corner?'c':(s.door||'c');const dc=w<2.2?(s0+s1)/2:dpos==='l'?s0+0.2+dw/2:dpos==='r'?s1-0.2-dw/2:(s0+s1)/2;
  const rev=cfg.gfMat==='stone'?H('#d9c7a6'):H('#e8e4dc');
  opening(O,f,s0,s1,gy+0.02,glassTop,0.2,{glass:it,glassCol:H(CAT_TINT[cat]||'#fff6ea'),gl:1,frame:fr,fw:0.07,mull:Math.max(1,Math.round(w/1.7)),tr:gy+2.45,door:[dc-dw/2,dc+dw/2],rev,revT:TMt(cfg.gfMat==='stone'?'ashlar':'marbleW','marble'),kick:0.32});
  // SEPHORA's black-and-white striped portal either side of the door (plain stripes, no logo)
  if(s.stripes)for(const sd of[-1,1]){const c0=sd<0?dc-dw/2-0.62:dc+dw/2+0.13;for(let k=0;k<7;k++)bx(O,f,c0+k*0.07+0.035,-0.1,gy+0.02,0.07,0.1,glassTop-gy-0.04,H(k%2?'#f4f4f4':'#0b0b0b'),T.white)}
  const fy0=glassTop+0.06,fy1=Math.min(gTop-0.15,glassTop+(w>7?0.85:0.72));
  fascia(f,s0+0.02,s1-0.02,fy0,fy1,s,key.startsWith('p:')?key:'s:'+key,0.1);
  if(s.awn&&s.awn.c)awning(f,s0+0.05,s1-0.05,glassTop+0.02,w>6?1.6:1.2,s.awn.t==='dome'?0.75:0.45,s.awn.c,s.awn.t);
  if(s.cross)pharmCross(f,dpos==='l'?s1-0.3:s0+0.3,fy1+0.1);
  if(s.terr&&!(opt&&opt.second))terrace(f,s0,s1,gy,s.terr,glassTop);
  if(opt&&opt.second)return[s0,s1,gy+0.02,fy1];
  return[s0,s1,gy+0.02,fy1]}
function lobbyUnit(f,s0,s1,gy,opt){const w=s1-s0;const dw=Math.min(1.6,w-0.5);const c=(s0+s1)/2;
  opening(O,f,c-dw/2,c+dw/2,gy+0.02,gy+2.75,0.3,{glass:TT('kvGlass',T.win),glassCol:H('#d8cdb8'),gl:0.7,frame:H('#2f3032'),fw:0.07,mull:2,tr:gy+2.25,rev:H('#efece6'),revT:TMt('marbleW','marble'),door:[c-dw/2+0.04,c+dw/2-0.04]});
  bx(O,f,c,0.45,gy+2.9,dw+0.6,0.9,0.1,H('#efece6'),TMt('marble'));// marble canopy slab
  if(opt&&opt.no){const su=signUV('no:'+opt.no);if(su)fq(O,f,c+dw/2+0.08,c+dw/2+0.08+0.36,gy+2.25,gy+2.25+0.036*3,0.03,C1,su.tile,su.uv,0)}
  let y=gy+1.65;for(const p of(opt&&opt.plates)||[]){const su=signUV('pl:'+p);if(!su)continue;const s=c-dw/2-0.1;if(s-0.42<s0-0.25)break;fq(O,f,s-0.42,s,y,y+0.042,0.02,C1,su.tile,su.uv,0);bx(O,f,s-0.21,0.005,y-0.02,0.46,0.02,0.082,H('#b89a5a'),T.white);y-=0.12}
  return[c-dw/2,c+dw/2,gy+0.02,gy+2.75]}
function closedUnit(f,s0,s1,gy,cfg){fq(O,f,s0+0.05,s1-0.05,gy+0.02,gy+2.95,-0.12,H('#c9c4b8'),TMt('shutterM','shutter'));sq(O,f,s0+0.05,0,-0.12,gy,gy+2.95,1,MARBLE,TMt('marble'));sq(O,f,s1-0.05,0,-0.12,gy,gy+2.95,-1,MARBLE,TMt('marble'));
  bx(O,f,(s0+s1)/2,0.05,gy+2.95,s1-s0,0.1,0.28,H('#d8d4cc'),T.white);return[s0+0.05,s1-0.05,gy+0.02,gy+3.23]}
/* move the MAP.pois record(s) of a shop onto the unit drawn here, so the interiors module puts its door exactly at the drawn door */
function patchPoi(s,idx,ei,f,s0,s1){if(!Array.isArray(MAP.pois)||!s.n)return;const want=nrm(s.n);const c=(s0+s1)/2;const cp=P(f,c,0);
  let cands=MAP.pois.filter(p=>p.b===idx&&(nrm(p.name)===want||(s.poi&&p.cat===s.poi&&!p.name)));
  if(!cands.length)cands=MAP.pois.filter(p=>nrm(p.name)===want&&Math.hypot((p.fx||p.x)-cp[0],(p.fz||p.z)-cp[1])<25);
  if(s.poi==='pharmacy')cands=cands.sort((a,b)=>Math.hypot(a.fx-cp[0],a.fz-cp[1])-Math.hypot(b.fx-cp[0],b.fz-cp[1])).slice(0,1);
  for(const p of cands){const dpos=s.door||'c';const dw=Math.min(1.25,Math.max(0.9,(s1-s0)*0.32));const dc=dpos==='l'?s0+0.2+dw/2:dpos==='r'?s1-0.2-dw/2:c;
    const old=[p.fx,p.fz];p.b=idx;p.e=ei;p.t=+(c/f.L).toFixed(4);p.w=+(s1-s0).toFixed(2);p.fx=+cp[0].toFixed(2);p.fz=+cp[1].toFixed(2);p.nx=+f.nx.toFixed(3);p.nz=+f.nz.toFixed(3);
    const dp=P(f,dc,0);p.door=[+dp[0].toFixed(2),+dp[1].toFixed(2)];if(p.bay!=='shop')p.bay='shop';p.lm='lm-levidou';LV.patched.push([p.name,old,[p.fx,p.fz]])}
  return cands.length?cands:0}

/* ============================== FACADE BUILDERS ============================== */
function polyBays(f,y0,y1,k,cfg,seed,bal,wallC){const L=f.L;if(L<1.3){fq(O,f,0,L,y0,y1,0,wallC,TMt('plaster'));return}
  const nb=L<2.8?1:Math.max(1,Math.round((L-0.4)/3.3)),bw=L/nb;const holes=[];const fr=H(cfg.frame||'#e6e4de'),sc=cfg.shut?H(cfg.shut):null;
  for(let i=0;i<nb;i++){const c=(i+0.5)*bw,h=hf(seed*13+i*7+k*101);let w,ya,yb,door;
    const ind=!bal&&cfg.indiv&&k>0&&bw>=2.4;if(bal||ind){door=h<(ind?0.62:0.72)||bw<2;w=door?Math.min(bw<2?0.9:1.4,bw-0.5):Math.min(1.6,bw-0.6);ya=door?y0:y0+0.95;yb=y0+2.4}
    else{door=false;w=Math.min(1.3,bw-0.7);ya=y0+0.95;yb=y0+2.3}if(w<0.5)continue;
    const lit=hf(seed+i*3+k*17)<0.3?1:0;const shut=sc?[0,0,0.15,0.35,0.6,1.0][Math.floor(hf(seed*7+i+k*5)*6)]:0;
    opening(O,f,c-w/2,c+w/2,ya,yb,0.18,{frame:fr,mull:w>1.1?2:1,gl:lit,shut,shutCol:sc,sill:!door});holes.push([c-w/2,c+w/2,ya,yb]);
    if(ind&&door)indivBalc(f,c,w,y0,cfg,seed+i*7+k);
    if(bal){const ac=cfg.awn&&cfg.awn[Math.floor(hf(seed+i*11+k)*cfg.awn.length)];if(ac&&hf(seed*3+i*5+k*9)<0.55)awning(f,c-bw/2+0.15,c+bw/2-0.15,y1-0.22,(cfg.dep||1.3)+0.1,1.0,ac,'straight');
      if(hf(seed+i*19+k*3)<0.4){const s=c+(hf(seed+i)<0.5?-1:1)*(w/2+0.55);if(s>0.5&&s<L-0.5){bx(O,f,s,0.35,y0,0.8,0.3,0.55,H('#ecebe7'),T.white);fq(O,f,s-0.3,s+0.2,y0+0.08,y0+0.48,0.505,H('#6a6c6e'),T.white)}}
      if(cfg.planters&&hf(seed+i*23+k)<0.6){const s=c+w/2+0.3;if(s<L-0.3){const p=P(f,s,(cfg.dep||1.3)-0.35);O.cyl(p[0],y0,p[1],0.22,0.18,0.42,8,H('#a0522d'),RECT[T.white],true);O.cyl(p[0],y0+0.42,p[1],0.32,0.1,0.6,7,H('#4d6b34'),RECT[TT('hedge',T.white)],true)}}}}
  wallHoles(O,f,0,L,y0,y1,0,holes,wallC,TMt('plaster'))}
function sideWindows(f,y0,y1,k,cfg,seed,wallC){const L=f.L;const holes=[];if(L>=3.2){const nb=Math.max(1,Math.round(L/4.2)),bw=L/nb;for(let i=0;i<nb;i++){const c=(i+0.5)*bw,w=Math.min(1.1,bw-1.0);if(w<0.6)continue;const ya=y0+1.0,yb=y0+2.25;
    opening(O,f,c-w/2,c+w/2,ya,yb,0.14,{frame:H(cfg.frame||'#e6e4de'),gl:hf(seed+i*7+k)<0.25?1:0,shut:cfg.shut?[0,0.3,0.6,1][Math.floor(hf(seed*5+i+k)*4)]:0,shutCol:cfg.shut?H(cfg.shut):null,sill:true});holes.push([c-w/2,c+w/2,ya,yb])}}
  wallHoles(O,f,0,L,y0,y1,0,holes,wallC,TMt('plaster'))}
function railing(f,s0,s1,y,type,cfg,d){const L=s1-s0;if(L<0.05)return;
  if(type==='masonry'){fq(O,f,s0,s1,y,y+0.95,d,H(cfg.wall),TMt('plaster'));fq(O,f,s0,s1,y,y+0.95,d-0.15,H(cfg.wall),TMt('plaster'),null,0,-1);hq(O,f,s0,s1,d-0.15,d+0.02,y+0.95,false,MARBLE,TMt('marble'));return}
  if(type==='glass'){fq(CUT,f,s0,s1,y+0.08,y+1.0,d,H('#bfd0d6'),TT('glassR',T.white),[0,L,0,1]);bx(O,f,(s0+s1)/2,d,y+1.0,L,0.06,0.05,H('#b8bcbf'),T.white);return}
  if(type==='balus'){const bh=0.62;bx(O,f,(s0+s1)/2,d-0.02,y,L,0.24,0.12,MARBLE,TMt('marble'));const v=uvR(0,0,240,120);fq(CUT,f,s0,s1,y+0.12,y+0.12+bh,d-0.02,C1,TT('kvBalus',T.rail),[0,L/0.55,v[2],v[3]]);
    bx(O,f,(s0+s1)/2,d-0.02,y+0.12+bh,L+0.04,0.3,0.12,MARBLE,TMt('marble'));return}
  if(type==='ironN'){fq(CUT,f,s0,s1,y,y+0.95,d,H('#1f2224'),TT('kvIron',T.rail),[0,L/1.0,0,1]);bx(O,f,(s0+s1)/2,d,y+0.95,L,0.05,0.04,H('#1f2224'),T.white);return}
  const col=type==='alu'?H(cfg.railCol||'#c9cdd1'):H(cfg.railCol||'#2a2c2d');fq(CUT,f,s0,s1,y,y+1.0,d,col,TT('kvRail',T.rail),[0,L/(type==='alu'?1.0:1.2),0,1]);bx(O,f,(s0+s1)/2,d,y+1.0,L,0.06,0.05,col,T.white)}
function roofStuff(R,top,cfg,seed){let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;for(const p of R){minx=Math.min(minx,p[0]);maxx=Math.max(maxx,p[0]);minz=Math.min(minz,p[1]);maxz=Math.max(maxz,p[1])}
  let n=0;for(let k=0;k<40&&n<(cfg.solar||0);k++){const x=lerp(minx+1.5,maxx-1.5,hf(seed*5+k*7)),z=lerp(minz+1.5,maxz-1.5,hf(seed*11+k*13));if(!pip(R,x,z)||!pip(R,x,z-1.8)||!pip(R,x+1.1,z)||!pip(R,x-1.1,z))continue;n++;
    O.hq([x-1.0,top+0.35,z-0.6],[x+1.0,top+0.35,z-0.6],[x+1.0,top+1.25,z-1.5],[x-1.0,top+1.25,z-1.5],[0,0],[1,0],[1,1],[0,1],C1,RECT[TT('solar',T.white)],0,false);
    O.box(x,top+1.45,z-1.65,1.9,0.55,0.55,0,H('#efefec'),RECT[T.white]);O.box(x,top+0.6,z-1.4,1.6,1.2,0.06,0,H('#8a8c8e'),RECT[TMt('metalL','metal')])}
  for(let k=0;k<24;k++){const x=lerp(minx+2,maxx-2,hf(seed*3+k)),z=lerp(minz+2,maxz-2,hf(seed*17+k));if(!pip(R,x,z)||!pip(R,x+1.4,z)||!pip(R,x-1.4,z)||!pip(R,x,z+1.4)||!pip(R,x,z-1.4))continue;
    O.box(x,top+1.25,z,2.4,2.5,2.4,0,H(cfg.wall),RECT[TMt('plaster')]);O.box(x,top+2.55,z,2.6,0.12,2.6,0,MARBLE,RECT[TMt('marble')]);O.cyl(x+0.9,top+2.6,z+0.9,0.025,0.025,2.4,4,GREY,RECT[T.white],false);
    for(let j=0;j<3;j++)O.box(x+0.9,top+4.2+j*0.3,z+0.9,1.2-j*0.25,0.03,0.03,0.4,GREY,RECT[T.white]);break}}
/* tiled hip "skirt" roof for any outline: slopes up from the eaves to an inner ring (inset by `ins`), flat tiled top inside */
function skirtRoof(ps,sg,y,ins,rise,col,tex){const inner=outline(ps,sg,()=>-ins);const n=ps.length;const tl=tex!==undefined?tex:TT('tiles',T.white),c=H(col);const eave=outline(ps,sg,()=>0.35);
  for(let i=0;i<n;i++){const j=(i+1)%n;const a=eave[i],b=eave[j],ia=inner[i],ib=inner[j];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.05)continue;
    q3(O,[a[0],y-0.12,a[1]],[b[0],y-0.12,b[1]],[ib[0],y+rise,ib[1]],[ia[0],y+rise,ia[1]],[0,0],[L,0],[L,ins*1.1],[0,ins*1.1],c,tl,0,[0,1,0]);
    {const fe=FR(a,b,sg);fq(O,fe,0,fe.L,y-0.3,y-0.12,0,MARBLE,TMt('marble'))}
    O.hq([a[0],y-0.3,a[1]],[b[0],y-0.3,b[1]],[ps[j][0],y-0.3,ps[j][1]],[ps[i][0],y-0.3,ps[i][1]],[0,0],[1,0],[1,1],[0,1],shade(MARBLE,0.8),RECT[TMt('marble')],0,true)}
  polyRoof(O,inner,y+rise,shade(c,0.95),tl)}

/* neoclassical facade of one edge (2 storeys): pilasters + shop bays below a string course, tall moulded windows with hood cornices above,
   frieze + projecting cornice at the top */
function neoEdge(f,i,gy,cfg,ctx){const L=f.L,wallC=H(cfg.wall),trim=H(cfg.trim),pil=H(cfg.pil||'#b0aaa0');const y1=gy+cfg.gfH,y2=y1+cfg.fh,top=y2;const seed=ctx.seed+i*31;
  const modern=(cfg.modern||[]).indexOf(i)>=0;
  // ground floor
  const holes=[];const U=(cfg.units&&cfg.units[i])||[];for(const u of U){const r=unitAt(f,i,u,ctx,y1,true);if(r){if(Array.isArray(r[0]))holes.push(...r);else holes.push(r)}}
  if(!U.length&&L>2.5){const nb=Math.max(1,Math.round(L/3.2)),bw=L/nb;for(let k=0;k<nb;k++){const c=(k+0.5)*bw,w=Math.min(1.2,bw-0.8);if(w<0.5)continue;opening(O,f,c-w/2,c+w/2,gy+1.0,gy+3.2,0.2,{frame:H('#3a3632'),gl:0,shut:0.0,sill:true});holes.push([c-w/2,c+w/2,gy+1.0,gy+3.2])}}
  wallHoles(O,f,0,L,ctx.loE[i],y1,0,holes,shade(wallC,0.97),TMt('plaster'));
  // stone pilasters between the shop bays and at the corners
  const cuts=[0,L];for(const h of holes){cuts.push(h[0]-0.02,h[1]+0.02)}cuts.sort((a,b)=>a-b);
  if(!cfg.noPil)for(let k=0;k<cuts.length-1;k++){const a=cuts[k],b=cuts[k+1];if(b-a<0.12)continue;let inHole=false;for(const h of holes)if(a>=h[0]-0.05&&b<=h[1]+0.05){inHole=true;break}if(inHole)continue;
    bx(O,f,(a+b)/2,0.04,gy-0.05,b-a,0.08,y1-gy-0.3,pil,TMt('ashlar','marble'))}
  bx(O,f,L/2,0.12,y1-0.32,L+0.1,0.24,0.32,trim,TMt('marble'));// string course
  if(modern){for(let k=1;k<3;k++){const ya=y1+(k-1)*3.0;polyBays(f,ya,ya+3.0,k,Object.assign({},cfg,{frame:'#d8d8d2',shut:'#d6cfbf',awn:['#d8ccb2',null]}),seed,false,H('#f1eee7'))}return y1+6.0}
  // first floor: tall windows every ~2.5 m
  const winW=cfg.winW||1.15,nb=Math.max(1,Math.round(L/2.55)),bw=L/nb;const wh=[];
  for(let k=0;k<nb;k++){const c=(k+0.5)*bw;if(bw<winW+0.5)continue;const ya=y1+0.55,yb=Math.min(y2-0.75,ya+2.55);const centre=cfg.centreBalc&&k===Math.floor(nb/2)&&nb%2===1;const balc=centre||(cfg.balcEvery&&((k+i)%cfg.balcEvery===0));
    const y0w=balc?y1+0.08:ya;opening(O,f,c-winW/2,c+winW/2,y0w,yb,0.22,{frame:H('#5a4a3a'),mull:2,gl:hf(seed+k*5)<0.3?1:0,tr:yb-0.55,sill:!balc,rev:trim});wh.push([c-winW/2,c+winW/2,y0w,yb]);
    // moulded architrave + hood cornice (+ small pediment on the central bay)
    bx(O,f,c-winW/2-0.08,0.03,y0w,0.14,0.06,yb-y0w,trim,TMt('marble'));bx(O,f,c+winW/2+0.08,0.03,y0w,0.14,0.06,yb-y0w,trim,TMt('marble'));bx(O,f,c,0.04,yb,winW+0.3,0.08,0.18,trim,TMt('marble'));
    bx(O,f,c,0.12,yb+0.2,winW+0.55,0.24,0.1,trim,TMt('marble'));
    if(centre){const A=V(f,c-winW/2-0.3,0.12,yb+0.3),B=V(f,c+winW/2+0.3,0.12,yb+0.3),C=V(f,c,0.12,yb+0.75);t3(O,A,B,C,[0,0],[1,0],[0.5,0.5],trim,TMt('marble'),0,[f.nx,0,f.nz])}
    if(cfg.shutters){const sc=H(cfg.shutters);for(const sd of[-1,1]){const s=c+sd*(winW/2+0.16+winW/4);if(s-winW/4<0.05||s+winW/4>L-0.05)continue;fq(O,f,s-winW/4,s+winW/4,y0w,yb,0.07,sc,TT('kvShut',T.shutter),[0,1,0,1]);sq(O,f,s+sd*winW/4,0,0.07,y0w,yb,sd,shade(sc,0.75),T.white)}}
    if(balc){const bw2=centre?winW+1.4:winW+0.5,dep=centre?0.9:0.5;bx(O,f,c,dep/2,y1,bw2,dep,0.14,MARBLE,TMt('marble'));
      for(const sd of[-1,1])bx(O,f,c+sd*(bw2/2-0.2),0.2,y1-0.42,0.14,0.36,0.42,trim,TMt('marble'));// consoles
      const g=FR(P(f,c-bw2/2,dep),P(f,c+bw2/2,dep),ctx.sg);railing(g,0,g.L,y1+0.14,'ironN',cfg,0);
      for(const sd of[-1,1]){const g2=sd<0?FR(P(f,c-bw2/2,0),P(f,c-bw2/2,dep),ctx.sg):FR(P(f,c+bw2/2,dep),P(f,c+bw2/2,0),ctx.sg);railing(g2,0,g2.L,y1+0.14,'ironN',cfg,0)}}}
  wallHoles(O,f,0,L,y1,y2,0,wh,wallC,TMt('plaster'));
  if(cfg.quoins){for(const s of[0.25,L-0.25])for(let y=gy+0.2,k=0;y<top-0.4;y+=0.42,k++)bx(O,f,s+(k%2?0:(s<1?0.12:-0.12)),0.025,y,k%2?0.5:0.74,0.05,0.36,trim,TMt('ashlar','marble'))}
  // frieze + cornice
  bx(O,f,L/2,0.03,top-0.62,L,0.06,0.5,shade(trim,0.97),TMt('plaster'));bx(O,f,L/2,(cfg.cornice||0.5)/2,top-0.12,L+0.3,cfg.cornice||0.5,0.24,trim,TMt('marble'));
  bx(O,f,L/2,(cfg.cornice||0.5)*0.3,top-0.26,L+0.1,(cfg.cornice||0.5)*0.6,0.14,shade(trim,0.9),TMt('marble'));
  for(let s=0.3;s<L-0.2;s+=0.6)bx(O,f,s,0.12,top-0.36,0.12,0.24,0.1,trim,T.white);// modillions
  return top}

/* ============================== UNITS ============================== */
// registry for team tools (tools/data/compare_runtime.py reads the engine's BLD.shops; this file's own `BLD` is the building config, so reach the
// engine's global through a global-scope Function)
let _GB;function gBLD(){if(_GB===undefined){try{_GB=Function('return typeof BLD!=="undefined"?BLD:null')()}catch(e){_GB=null}}return _GB}
function regShop(f,a,b,s,list,idx){const G=gBLD();if(!G||!Array.isArray(G.shops))return;const c=P(f,(a+b)/2,0),r=v=>Math.round(v*100)/100;
  const L=list&&list.length?list:[null];for(const q of L)G.shops.push({name:q&&q.name||s.n,x:r(c[0]),z:r(c[1]),nx:f.nx,nz:f.nz,door:q&&q.door||P(f,(a+b)/2,1.2),w:r(b-a),cat:s.cat,b:idx,src:'lm-levidou',id:q&&q.id||'',kind:'shop',lm:'lm-levidou'})}
function unitAt(f,ei,u,ctx,gTop,neo){const [s0,s1,key,opt]=u;if(s1>f.L+0.05||s0<-0.05){LV.warn.push('unit off edge '+key+' e'+ei+' L='+f.L.toFixed(1))}
  const a=Math.max(0,s0),b=Math.min(f.L,s1);if(b-a<0.4)return null;const s=SH[key]||{n:key};
  // floor level of this unit: highest pavement point in front of it (+ step), so shops step down the 7 % slope of Kassaveti
  let gy=-1e9;for(const t of[a,(a+b)/2,b]){const p=P(f,t,0.6);gy=Math.max(gy,terr(p[0],p[1])+0.17)}if(gy>ctx.gyMax)gy=ctx.gyMax;if(ctx.cfg.raised)gy+=ctx.cfg.raised;
  // plinth under the unit down to the pavement
  let lo=1e9;for(const t of[a,b]){const p=P(f,t,0.2);lo=Math.min(lo,terr(p[0],p[1]))}fq(O,f,a,b,lo-0.4,gy,0.0,H('#cfcac0'),TMt('marbleW','marble'));
  if(ctx.cfg.raised){for(let k=0;k<2;k++)bx(O,f,(a+b)/2,0.25+k*0.3,gy-ctx.cfg.raised+k*ctx.cfg.raised/2-0.05,b-a-0.4,0.6-k*0.3,ctx.cfg.raised/2+0.05,MARBLE,TMt('marble'))}
  let r;if(key==='lobby')r=lobbyUnit(f,a,b,gy,opt);else if(key==='closed')r=closedUnit(f,a,b,gy,ctx.cfg);else if(key==='wall')return null;
  else if(key==='win')r=winUnit(f,a,b,gy,ctx.cfg);else if(key==='tolet')r=toletUnit(f,a,b,gy,gTop,ctx.cfg,neo);
  else if(s.showOf||(opt&&opt.sec)){r=shopUnit(f,a,b,gy,gTop,key,s.showOf?Object.assign({},SH[s.showOf],{noSign:1}):s,opt,ctx.cfg,neo);SHOPFRONTS.push({a:P(f,a,0),c:P(f,b,0),nx:f.nx,nz:f.nz,L:b-a})}
  else{r=shopUnit(f,a,b,gy,gTop,key,s,opt,ctx.cfg,neo);let n=ctx.pp[ei+':'+s0]||(opt&&opt.poi?[opt.poi]:0);if(!n&&s.tier==='B')n=addPoi(s,ctx.idx,ei,f,a,b);const p=P(f,(a+b)/2,0);placed('lm_shop',p[0],p[1],s.n,'lm-levidou');regShop(f,a,b,s,n,ctx.idx);
    SHOPFRONTS.push({a:P(f,a,0),c:P(f,b,0),nx:f.nx,nz:f.nz,L:b-a});LV.units.push({b:ctx.idx,e:ei,s0:+a.toFixed(2),s1:+b.toFixed(2),name:s.n,x:+p[0].toFixed(1),z:+p[1].toFixed(1),poi:n?n.length:0,weak:!!s.weak})}
  return r}
/* shops of non-curated edges (back streets) from MAP.pois */
function poiUnits(f,ei,ctx){const ps=poisOf(ctx.idx).filter(p=>p.e===ei&&p.bay==='shop'&&!p.lm);const L=f.L;const U=ps.map(p=>{const w=clamp(p.w||4,2.4,Math.min(10,L-0.4));const c=clamp(p.t*L,0.2+w/2,L-0.2-w/2);return{c,w,p}}).sort((a,b)=>a.c-b.c);
  for(let i=0;i<U.length-1;i++){const a=U[i],b=U[i+1];if(a.c+a.w/2>b.c-b.w/2-0.3){const m=(a.c+a.w/2+b.c-b.w/2)/2;a.w=Math.max(2,2*(m-0.15-a.c+a.w/2)-a.w);}}
  return U.filter(u=>u.p.name||/pharm/.test(u.p.cat||'')).map(u=>{const s0=Math.max(0.2,u.c-u.w/2),s1=Math.min(L-0.2,u.c+u.w/2);const nm=u.p.name||'ΦΑΡΜΑΚΕΙΟ';const key='p:'+nm;const s={n:nm,cat:CAT_INT[u.p.cat]?u.p.cat:(/pharm/.test(u.p.cat)?'pharmacy':'services'),bg:u.p.bg||'#1d1d1f',fg:u.p.fg||'#f6efe2',cross:/pharm/.test(u.p.cat||'')};
    return[s0,s1,key,{poiShop:s,poi:u.p}]}).filter(u=>u[1]-u[0]>1.6)}

/* ============================== BUILD ONE BUILDING ============================== */
function buildOne(fp){const b=fp.b,id=b[11]&&b[11].id,cfg=DES[id];if(!cfg)return false;if(cfg.style==='chapel'||cfg.style==='house')return special(fp,cfg,id);const ps=fp.ps.slice(),n=ps.length;const sg=polyArea(ps)>0?1:-1;
  const idx=bIdx(id);const seed=(b[5]|0)+13;const front=new Set(cfg.front.filter(e=>e<n));
  const wallC=H(cfg.wall);let gmin=Infinity,gmax=-Infinity;for(const p of ps){const y=terr(p[0],p[1]);gmin=Math.min(gmin,y);gmax=Math.max(gmax,y)}
  // ground-floor datum: highest pavement level along the front edges (shops on the low end step down; upper floors are level)
  let gyMax=-Infinity;for(const e of front){const f=FR(ps[e],ps[(e+1)%n],sg);for(const t of[0,0.5,1]){const p=P(f,f.L*t,0.6);gyMax=Math.max(gyMax,terr(p[0],p[1])+0.17)}}if(!isFinite(gyMax))gyMax=gmax+0.17;
  const gy=gyMax+(cfg.raised||0),base=gmin-0.6,lv=cfg.lv,gfH=cfg.gfH,fh=cfg.fh;const yAt=k=>k===0?gy:gy+gfH+(k-1)*fh;const top=yAt(lv);
  const cx=ps.reduce((s,p)=>s+p[0],0)/n,cz=ps.reduce((s,p)=>s+p[1],0)/n;const ch=chunkAt(cx,cz);O=ch.o;CUT=ch.cut;const v0=O.size()+CUT.size();
  _nb=nearBuildings(cx,cz);const E=[];for(let i=0;i<n;i++)E.push(FR(ps[i],ps[(i+1)%n],sg));const party=E.map(f=>isParty(f,null)&&true);
  for(const e of [...front])if(party[e]&&!(cfg.units&&cfg.units[e]))front.delete(e);// a listed street face that is really a party wall stays plain
  // own footprint is in _nb too: isParty skips nothing by identity, so test with the point outside (0.7 m) — own polygon never contains it
  for(let i=0;i<n;i++)if(E[i].L>0.05)addSeg(ps[i][0],ps[i][1],ps[(i+1)%n][0],ps[(i+1)%n][1],'b');
  const ctx={cfg,idx,seed,sg,gyMax:gy-(cfg.raised||0)+0.6,id,pp:{}};
  // pre-pass: move the POIs of every curated shop onto its drawn unit before any generic (MAP.pois-driven) edge is laid out
  for(const e in cfg.units||{}){const f=E[e];if(!f)continue;for(const u of cfg.units[e]){const s=SH[u[2]];if(!s||s.noSign||(u[3]&&(u[3].corner||u[3].sec)))continue;ctx.pp[e+':'+u[0]]=patchPoi(s,idx,+e,f,Math.max(0,u[0]),Math.min(f.L,u[1]))||0}}
  const loE=E.map(f=>{let lo=1e9;for(const t of[0,0.25,0.5,0.75,1]){const p=P(f,f.L*t,0.3);lo=Math.min(lo,terr(p[0],p[1]))}return lo-0.4});ctx.loE=loE;
  if(cfg.style==='neo'){
    let topY=gy+gfH+fh;for(let i=0;i<n;i++){const f=E[i];if(f.L<0.05)continue;if(!front.has(i))fq(O,f,0,f.L,base,gy,0,H('#cfcac0'),TMt('marbleW','marble'));
      if(front.has(i)){topY=Math.max(topY,neoEdge(f,i,gy,cfg,ctx))}
      else{const c=party[i]?shade(wallC,0.9):shade(wallC,0.95);if(party[i])fq(O,f,0,f.L,gy,gy+gfH+fh,0,c,TMt('plaster'));else{sideWindows(f,gy,gy+gfH,0,cfg,seed+i,c);sideWindows(f,gy+gfH,gy+gfH+fh,1,cfg,seed+i,c)}
        bx(O,f,f.L/2,0.1,gy+gfH+fh-0.12,f.L,0.2,0.22,H(cfg.trim),TMt('marble'))}}
    const top2=gy+gfH+fh;
    if(cfg.roof==='hip')skirtRoof(ps,sg,top2,cfg.roofIns||3.2,cfg.roofRise||1.25,cfg.roofCol||'#b5573c');
    else{polyRoof(O,ps,top2,H('#d6d2ca'),TMt('flatroof','plaster'));for(let i=0;i<n;i++){const f=E[i];if(f.L<0.05)continue;if(front.has(i)&&cfg.balus)railing(f,0.15,f.L-0.15,top2,'balus',cfg,-0.05);else{fq(O,f,0,f.L,top2,top2+0.6,0,shade(wallC,0.95),TMt('plaster'));fq(O,f,0,f.L,top2,top2+0.6,-0.18,shade(wallC,0.85),TMt('plaster'),null,0,-1);hq(O,f,0,f.L,-0.18,0.03,top2+0.6,false,MARBLE,TMt('marble'))}}}
    if(cfg.lantern)lantern(ps,top2);
    if(cfg.pediment){const pd=cfg.pediment,f=E[pd.e];if(f){const s0=pd.s0,s1=Math.min(f.L,pd.s1),w=s1-s0,hgt=w*0.2,y=top2+0.12;const A=V(f,s0,0.18,y),B=V(f,s1,0.18,y),C=V(f,(s0+s1)/2,0.18,y+hgt);
        t3(O,A,B,C,[s0,y],[s1,y],[(s0+s1)/2,y+hgt],H(pd.col),TMt('plaster'),0,[f.nx,0,f.nz]);
        const g1=FR(P(f,s0-0.2,0.3),P(f,(s0+s1)/2,0.3),sg);// raking cornices
        for(const [p0,p1] of[[[s0-0.25,y-0.05],[(s0+s1)/2,y+hgt+0.12]],[[(s0+s1)/2,y+hgt+0.12],[s1+0.25,y-0.05]]]){const a3=V(f,p0[0],0.34,p0[1]),b3=V(f,p1[0],0.34,p1[1]),a4=V(f,p0[0],0.34,p0[1]+0.22),b4=V(f,p1[0],0.34,p1[1]+0.22);
          q3(O,a3,b3,b4,a4,[0,0],[1,0],[1,1],[0,1],H(cfg.trim),TMt('marble'),0,[f.nx,0,f.nz]);const a5=V(f,p0[0],-3.0,p0[1]+0.22),b5=V(f,p1[0],-3.0,p1[1]+0.22);q3(O,a4,b4,b5,a5,[0,0],[w,0],[w,3],[0,3],H(cfg.roofCol),TT('tiles',T.white),0,[0,1,0])}
        // gable roof behind the pediment back into the hip
        const D=V(f,(s0+s1)/2,-3.2,y+hgt);t3(O,A,C,V(f,s0,-3.2,y),[0,0],[1,0],[0,1],H(cfg.roofCol),TT('tiles',T.white),0,[0,1,0]);t3(O,B,C,V(f,s1,-3.2,y),[0,0],[1,0],[0,1],H(cfg.roofCol),TT('tiles',T.white),0,[0,1,0])}}
  }else{
    // ---------- polykatoikia ----------
    const off=(e,k)=>{let d=[0,0,null];if(k>0&&front.has(e)){d=[0,cfg.dep||0,cfg.rail];if(cfg.setTop&&k===lv-1)d=[-cfg.setTop,cfg.dep||0,cfg.rail]}return d};
    const gfC=cfg.gfMat==='marble'?H('#e6e2d8'):cfg.gfMat==='stone'?H('#d9c7a6'):wallC,gfT=TMt(cfg.gfMat==='marble'?'marbleW':cfg.gfMat==='stone'?'ashlar':'plasterW',cfg.gfMat==='stone'?'ashlar':'marble');
    for(let i=0;i<n;i++){const f=E[i];if(f.L<0.05)continue;const isF=front.has(i);
      if(!isF)fq(O,f,0,f.L,base,gy,0,shade(wallC,0.8),TMt('plaster'));
      if(!isF){if(party[i])fq(O,f,0,f.L,gy,yAt(1),0,shade(wallC,0.9),TMt('plaster'));else sideWindows(f,gy,yAt(1),0,cfg,seed+i,shade(wallC,0.93));continue}
      const holes=[];let U=(cfg.units&&cfg.units[i])||null;
      if(U){for(const u of U){const r=unitAt(f,i,u,ctx,yAt(1),false);if(r){if(Array.isArray(r[0]))holes.push(...r);else holes.push(r)}}}
      else{for(const u of poiUnits(f,i,ctx)){const s=u[3].poiShop;SH[u[2]]=s;const r=unitAt(f,i,[u[0],u[1],u[2],{poi:u[3].poi}],ctx,yAt(1),false);if(r)holes.push(r)}
        if(!holes.length&&f.L>=2.6){const r=lobbyUnit(f,f.L/2-0.9,f.L/2+0.9,gy,null);holes.push(r)}}
      // marble-clad piers between shops; fascia band continuity
      wallHoles(O,f,0,f.L,loE[i],yAt(1),0.0,holes,gfC,gfT);
      bx(O,f,f.L/2,0.09,yAt(1)-0.22,f.L+0.06,0.18,0.22,MARBLE,TMt('marble'))}
    let prevOut=ps;
    for(let k=1;k<lv;k++){const y0=yAt(k),y1=yAt(k+1);const W=outline(ps,sg,e=>off(e,k)[0]),Rr=outline(ps,sg,e=>{const o=off(e,k);return Math.max(o[0],o[1])});
      for(let i=0;i<n;i++){const a=W[i],c=W[(i+1)%n];const f=FR(a,c,sg);if(f.L<0.05)continue;const isF=front.has(i);const o=off(i,k);
        if(!isF){if(party[i])fq(O,f,0,f.L,y0,y1,0,shade(wallC,0.9),TMt('plaster'));else sideWindows(f,y0,y1,k,cfg,seed+i*7,shade(wallC,0.95));continue}
        polyBays(f,y0,y1,k,cfg,seed+i*31+k*7,o[1]-o[0]>0.6,wallC)}
      for(let i=0;i<n;i++){if(!front.has(i))continue;const o=off(i,k);if(o[1]-o[0]<0.05)continue;const j=(i+1)%n;
        const a=W[i],c=W[j],ra=Rr[i],rc=Rr[j];const ys=y0;
        O.hq([a[0],ys,a[1]],[c[0],ys,c[1]],[rc[0],ys,rc[1]],[ra[0],ys,ra[1]],[a[0],a[1]],[c[0],c[1]],[rc[0],rc[1]],[ra[0],ra[1]],H('#d9d4ca'),RECT[TMt('marble')],0,false);
        O.hq([a[0],ys-0.2,a[1]],[c[0],ys-0.2,c[1]],[rc[0],ys-0.2,rc[1]],[ra[0],ys-0.2,ra[1]],[0,0],[1,0],[1,1],[0,1],shade(wallC,0.78),RECT[TMt('plaster')],0,true);
        const fr=FR(ra,rc,sg);if(fr.L>0.05){fq(O,fr,0,fr.L,ys-0.2,ys+0.04,0.0,MARBLE,TMt('marble'));railing(fr,0,fr.L,ys+0.04,o[2],cfg,-0.06)}
        for(const [p,q,dir] of[[a,ra,-1],[c,rc,1]]){const nb=dir<0?(i-1+n)%n:j;const on=off(nb,k);if(front.has(nb)&&on[1]-on[0]>=0.05)continue;const g=FR(p,q,sg);if(g.L<0.1)continue;
          fq(O,g,0,g.L,ys-0.2,ys+0.04,0,MARBLE,TMt('marble'),null,0,1);fq(O,g,0,g.L,ys-0.2,ys+0.04,0,MARBLE,TMt('marble'),null,0,-1);railing(g,0,g.L,ys+0.04,o[2],cfg,0)}}
      // roof of the floor below where this floor steps back (set-back top floor): covered by the balcony slab ring
      prevOut=W}
    const Rf=prevOut;
    // low hip roof of grey-green metal sheet (b288: Ktimatologio orthophoto via buildings_spec roofDetail)
    if(cfg.roof==='hipTile'){skirtRoof(Rf,sg,top+0.25,cfg.roofIns||4,cfg.roofRise||2.4,cfg.roofCol||'#b5573c')}else if(cfg.roof==='hipSheet'){skirtRoof(Rf,sg,top+0.3,cfg.roofIns||4,cfg.roofRise||2,cfg.roofCol||'#707874',TMt('metalL','metal'))}else{polyRoof(O,Rf,top,H('#d6d2ca'),TMt('flatroof','plaster'));
    for(let i=0;i<n;i++){const f=FR(Rf[i],Rf[(i+1)%n],sg);if(f.L<0.05)continue;fq(O,f,0,f.L,top,top+0.85,0,front.has(i)?wallC:shade(wallC,0.93),TMt('plaster'));fq(O,f,0,f.L,top,top+0.85,-0.2,shade(wallC,0.85),TMt('plaster'),null,0,-1);
      hq(O,f,0,f.L,-0.2,0.04,top+0.85,false,MARBLE,TMt('marble'));fq(O,f,0,f.L,top+0.79,top+0.85,0.04,MARBLE,TMt('marble'))}
    roofStuff(Rf,top,cfg,seed)}}
  const v1=O.size()+CUT.size();LV.tris+=Math.round((v1-v0)/2);LV.built.push('b'+idx+' '+id);return true}
