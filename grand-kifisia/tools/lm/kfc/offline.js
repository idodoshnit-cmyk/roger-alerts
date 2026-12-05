// Offline geometry check for the lm-kfc landmark (no browser): runs gk3/js/89d_lm_kfc.js build() in node with the real GB geometry
// builder from 00_core.js, then rasterises the result (z-buffer, flat Lambert shading, per-tile albedo) from any camera.
// usage: node tools/lm/kfc/offline.js <gkDir> <views.json> <outPrefix>   views: [{name, abs:[x,y,z,tx,ty,tz], fov(vertical deg), w, h}]
// writes <outPrefix>_<name>.png and prints triangle counts. Textures are NOT rendered (albedo per tile id) — this is a massing / layout check.
const fs=require('fs'),path=require('path'),vm=require('vm'),zlib=require('zlib');
const [gk,vf,outP]=process.argv.slice(2);const ROOT=path.resolve(__dirname,'../../..');
const THREE=require(path.join(ROOT,'npm/package/build/three.cjs'));
const core=fs.readFileSync(path.join(gk,'js/00_core.js'),'utf8');
const grab=(a,b)=>{const i=core.indexOf(a),j=core.indexOf(b,i);if(i<0||j<0)throw new Error('core: '+a);return core.slice(i,j)};
const MAP=JSON.parse(fs.readFileSync(path.join(gk,'kifisia_map.json'),'utf8'));
const tileNames=[];const tid=n=>{let i=tileNames.indexOf(n);if(i<0){tileNames.push(n);i=tileNames.length-1}return i};
const T=new Proxy({},{get:(o,k)=>typeof k==='string'?'T.'+k:undefined});const TM=new Proxy({},{get:(o,k)=>typeof k==='string'?'TM.'+k:undefined});
const RECT=new Proxy({},{get:(o,k)=>[tid(String(k)),0,0,0]});
const ctx={console,Math,JSON,Object,Array,String,Number,Float32Array,Int8Array,Uint8Array,Uint16Array,Uint32Array,Map,Set,Proxy,Infinity,NaN,isFinite,
  THREE,MAP,T,TM,RECT,TAU:Math.PI*2,clamp:(v,a,b)=>v<a?a:v>b?b:v,lerp:(a,b,t)=>a+(b-a)*t,hf:x=>{const s=Math.sin(x*12.9898)*43758.5453;return s-Math.floor(s)},
  defTile:(n)=>{return 'T.'+n},texSrc:()=>null,tileM:()=>[1,1],addLight:()=>{},addSeg:()=>{},addBoxC:()=>{},placed:()=>{},BLD:{shops:[]},INTER:[],
  LM:{list:[],register(o){this.list.push(o)}},window:{},document:{createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({addColorStop(){}})})})}};
vm.createContext(ctx);
vm.runInContext(grab('class GB{','const hexc')+'\nthis.GB=GB;',ctx);
vm.runInContext(`const hexc=h=>{const n=parseInt(h.replace('#',''),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255]};const C1=[1,1,1];function shade(c,f){return[c[0]*f,c[1]*f,c[2]*f]}
const CH=96,chunks=new Map();${grab('function chunkAt','\n')}
const unp=(a,f)=>{const o=[];for(let i=f||0;i+1<a.length;i+=2)o.push([a[i]/10,a[i+1]/10]);return o};
let TER=MAP.terrain,tH=new Float32Array(TER.h.length);for(let i=0;i<tH.length;i++)tH[i]=TER.h[i]/100;const BOUNDS=MAP.bounds;
const lvW=Math.ceil(BOUNDS[2]-BOUNDS[0]),lvH=Math.ceil(BOUNDS[3]-BOUNDS[1]);const LVL=new Float32Array(lvW*lvH).fill(0.165);
${grab('function terr(','\nfunction lvl')}
function lvl(x,z){const px=Math.floor(x-BOUNDS[0]),py=Math.floor(z-BOUNDS[1]);if(px<0||py<0||px>=lvW||py>=lvH)return 0;return LVL[py*lvW+px]}
function groundY(x,z){return terr(x,z)+lvl(x,z)}
${grab('function pip(','\n')}
${grab('function triangulate(','\n/*')}
${grab('function subdiv(','\n/* lay')}
${grab('function groundPoly(','\n\n')}
this.chunks=chunks;this.terr=terr;this.LVL=LVL;this.pip=pip;this.unp=unp;`,ctx);
const src=fs.readFileSync(path.join(gk,'js/89d_lm_kfc.js'),'utf8');vm.runInContext(src,ctx,{filename:'89d_lm_kfc.js'});
const L=ctx.LM.list.find(o=>o.id==='kfc');let fp=null;
for(const b of MAP.buildings){const ps=ctx.unp(b[10]);if(ps.length>2&&L.at.some(p=>ctx.pip(ps,p[0],p[1]))){fp={b,ps};break}}
L.build({footprints:[fp]});
// collect triangles
const tris=[];const names=tileNames;
for(const c of ctx.chunks.values())for(const [B,kind] of [[c.o,0],[c.cut,1],[c.sg,2]]){const P=B.p,C=B.c,Rr=B.r,I=B.i;
  for(let k=0;k<I.length;k+=3){const a=I[k],b=I[k+1],d=I[k+2];if(a===b||b===d)continue;tris.push([P[a*3],P[a*3+1],P[a*3+2],P[b*3],P[b*3+1],P[b*3+2],P[d*3],P[d*3+1],P[d*3+2],C[a*3],C[a*3+1],C[a*3+2],names[Rr[a*4]]||'?',kind])}}
console.log('triangles',tris.length);
// ground: terrain grid around the site (cells inside the sunken court / building footprint skipped), slightly below so paving wins
const ring=[4,5,6,7,8,9,10,11,12,13].map(i=>fp.ps[i]);
for(let x=-70;x<70;x+=1)for(let z=-80;z<40;z+=1){const cx=x+0.5,cz=z+0.5;if(ctx.pip(ring,cx,cz)||ctx.pip(fp.ps,cx,cz))continue;const y=(a,b)=>ctx.terr(a,b)-0.02;
  const g=[0.55,0.55,0.53];tris.push([x,y(x,z),z,x+1,y(x+1,z),z,x+1,y(x+1,z+1),z+1,...g,'ground',0]);tris.push([x,y(x,z),z,x+1,y(x+1,z+1),z+1,x,y(x,z+1),z+1,...g,'ground',0])}
const ALB={'TM.tiles':[0.78,0.4,0.25],'TM.plaster':[0.93,0.91,0.87],'TM.marble':[0.86,0.85,0.82],'TM.slabs':[0.72,0.72,0.7],'TM.metalL':[0.8,0.8,0.8],'TM.rubble':[0.8,0.72,0.58],
  'TM.concrete':[0.72,0.72,0.7],'TM.wood':[0.62,0.42,0.26],'T.hedge':[0.32,0.48,0.22],'T.white':[1,1,1],'T.rail':[0.35,0.35,0.35],ground:[1,1,1],'T.lmMelaGlass':[0.42,0.5,0.55],
  'T.lmMelaGlassG':[0.5,0.62,0.6],'T.lmKfcGlass':[0.8,0.55,0.5],'T.lmKfcSign':[0.15,0.12,0.12],'T.lmMelaSignsA':[0.35,0.3,0.28],'T.lmMelaSignsB':[0.35,0.3,0.28],'T.lmAwnW':[0.95,0.95,0.93],
  'T.lmKioskF':[0.7,0.75,0.8],'T.lmKioskAd':[0.4,0.6,0.85],'T.lmMelaDir':[0.25,0.2,0.15]};
const sun=(()=>{const v=[-0.55,0.62,0.56];const l=Math.hypot(...v);return v.map(a=>a/l)})();// low winter sun from the south-west (photo: afternoon, long shadows to the NE)
function render(V){const W=V.w||1200,H=V.h||900,[x,y,z,tx,ty,tz]=V.abs;const f=[tx-x,ty-y,tz-z];let l=Math.hypot(...f);f[0]/=l;f[1]/=l;f[2]/=l;
  let r=[f[1]*0-f[2]*1,f[2]*0-f[0]*0,f[0]*1-f[1]*0];// f x up
  l=Math.hypot(...r);r=r.map(a=>a/l);const u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  const O=V.off||[W,H,0,0,W,H];const k=W/O[4];const F=O[1]/2/Math.tan(V.fov*Math.PI/360)*k;const cx0=(O[0]/2-O[2])*k,cy0=(O[1]/2-O[3])*k;const zb=new Float32Array(W*H).fill(1e9);const img=new Uint8Array(W*H*3);
  for(let i=0;i<W*H;i++){img[i*3]=200;img[i*3+1]=215;img[i*3+2]=235}
  const pr=(px,py,pz)=>{const dx=px-x,dy=py-y,dz=pz-z;const cz=dx*f[0]+dy*f[1]+dz*f[2];return[cx0+F*(dx*r[0]+dy*r[1]+dz*r[2])/cz,cy0-F*(dx*u[0]+dy*u[1]+dz*u[2])/cz,cz]};
  for(const t of tris){const A=pr(t[0],t[1],t[2]),B=pr(t[3],t[4],t[5]),C=pr(t[6],t[7],t[8]);if(A[2]<0.5||B[2]<0.5||C[2]<0.5)continue;
    const ux=t[3]-t[0],uy=t[4]-t[1],uz=t[5]-t[2],vx=t[6]-t[0],vy=t[7]-t[1],vz=t[8]-t[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
    // face the camera
    const vdx=x-t[0],vdy=y-t[1],vdz=z-t[2];if(nx*vdx+ny*vdy+nz*vdz<0){nx=-nx;ny=-ny;nz=-nz}
    const al=ALB[t[12]]||[0.6,0.6,0.6];const dif=Math.max(0,nx*sun[0]+ny*sun[1]+nz*sun[2]);const sh=0.42+0.68*dif;
    const col=[0,1,2].map(i=>Math.min(255,255*al[i]*t[9+i]*sh));
    const x0=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0]))),x1=Math.min(W-1,Math.ceil(Math.max(A[0],B[0],C[0]))),y0=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1]))),y1=Math.min(H-1,Math.ceil(Math.max(A[1],B[1],C[1])));
    if(x1<x0||y1<y0||(x1-x0)*(y1-y0)>W*H)continue;const den=(B[1]-C[1])*(A[0]-C[0])+(C[0]-B[0])*(A[1]-C[1]);if(Math.abs(den)<1e-9)continue;
    for(let py=y0;py<=y1;py++)for(let px=x0;px<=x1;px++){const qx=px+0.5,qy=py+0.5;const w0=((B[1]-C[1])*(qx-C[0])+(C[0]-B[0])*(qy-C[1]))/den,w1=((C[1]-A[1])*(qx-C[0])+(A[0]-C[0])*(qy-C[1]))/den,w2=1-w0-w1;
      if(w0<0||w1<0||w2<0)continue;const d=1/(w0/A[2]+w1/B[2]+w2/C[2]);const k=py*W+px;if(d<zb[k]-0.003){zb[k]=d;img[k*3]=col[0];img[k*3+1]=col[1];img[k*3+2]=col[2]}}}
  return png(W,H,img)}
function png(W,H,rgb){const raw=Buffer.alloc((W*3+1)*H);for(let y=0;y<H;y++){raw[y*(W*3+1)]=0;Buffer.from(rgb.buffer,y*W*3,W*3).copy(raw,y*(W*3+1)+1)}
  const crcT=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;crcT[n]=c>>>0}const crc=b=>{let c=0xffffffff;for(const x of b)c=crcT[(c^x)&255]^(c>>>8);return(c^0xffffffff)>>>0};
  const chunk=(t,d)=>{const l=Buffer.alloc(4);l.writeUInt32BE(d.length);const td=Buffer.concat([Buffer.from(t),d]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])};
  const ih=Buffer.alloc(13);ih.writeUInt32BE(W,0);ih.writeUInt32BE(H,4);ih[8]=8;ih[9]=2;return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])}
for(const V of JSON.parse(fs.readFileSync(vf,'utf8'))){if(!V.abs)continue;const t0=Date.now();fs.writeFileSync(`${outP}_${V.name}.png`,render(V));console.log(V.name,'->',`${outP}_${V.name}.png`,(Date.now()-t0)+' ms')}
