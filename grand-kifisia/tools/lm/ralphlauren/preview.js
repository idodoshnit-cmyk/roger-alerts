// node preview.js <89c file> <views.json> <outdir> : builds the villa with stubbed game globals (like stubtest.js) and writes, per "pc" view,
// the projected triangles (pixel coords in the photo's image, depth, tile name, uv, linear colour, normal) -> <outdir>/<name>.tris.json for preview.py
const fs=require('fs'),vm=require('vm'),path=require('path');const ROOT=path.resolve(__dirname,'../../..');
const THREE=require(ROOT+'/npm/package/build/three.cjs');
const core=fs.readFileSync(ROOT+'/gk3/js/00_core.js','utf8');const gbSrc=core.slice(core.indexOf('class GB{'),core.indexOf('size(){return this.vc}'))+'size(){return this.vc}}';
const hfSrc=(core.match(/const hf=[^\n]*/)||[''])[0];
const ctx={THREE,console,Math,performance:{now:()=>0},document:{createElement:()=>({width:0,height:0,getContext:()=>new Proxy({},{get:(t,k)=>k==='createImageData'?(w,h)=>({data:new Uint8ClampedArray(w*h*4)}):k==='canvas'?{width:256}:()=>({addColorStop(){}})})})}};
vm.createContext(ctx);
vm.runInContext(`const TAU=Math.PI*2;${hfSrc};const clamp=(v,a,b)=>v<a?a:v>b?b:v;${gbSrc};
const TILES=[];const T={},TM={};const RECT=new Proxy({},{get:(t,k)=>[+k,0,1,1]});function defTile(n){if(T[n]===undefined){T[n]=TILES.length;TILES.push(n)}return T[n]}
for(const n of['white','rail','glassR','leaves','hedge','sbFlags'])defTile(n);for(const n of['marble','marbleW','plaster','plasterC','ashlar','tiles','wood','metal','flatroof','brickw','bark','hedge','soil'])TM[n]=defTile(n+'_m');
const CH={o:new GB(),cut:new GB()};function chunkAt(){return CH}function terr(x,z){return 30}let groundY=(x,z)=>terr(x,z);function lvl(){return 0}
const SEGS=[];function addSeg(){SEGS.push([...arguments])}function addBoxC(){}function placed(){}function shade(c,f){return[c[0]*f,c[1]*f,c[2]*f]}
function triangulate(r){const o=r[0];const t=[];for(let i=1;i<o.length-1;i++)t.push([o[0],o[i],o[i+1]]);return t}
const scene={children:[],add(m){this.children.push(m)}};const FRAME_HOOKS=[];const SKY={night:0};function addLight(){}
const LM={list:[],built:[],register(o){this.list.push(o)}};function texSrc(){return null}function pGrad(){}function pRect(){}function speck(){}
this.__x={CH,LM,TILES};`,ctx);
vm.runInContext(fs.readFileSync(process.argv[2],'utf8')+';this.__x.RL=RL_VILLA;',ctx);
const X=ctx.__x;const ps=[[177.9,48.2],[168.8,45.2],[167.5,49.1],[166.1,48.7],[161.5,62.8],[166.8,64.5],[166.3,66.1],[170.1,67.3],[170.6,65.7],[172.8,66.4],[176.5,55.2],[175.7,55.0]];
X.LM.list[0].build({footprints:[{ps}]});const RL=X.RL;
const views=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
for(const v of views){if(!v.pc)continue;const p=v.pc,yaw=p.yaw*Math.PI/180,f=[Math.cos(yaw),0,Math.sin(yaw)],r=[-f[2],0,f[0]],C=p.C;const out=[];
  for(const [G,cut] of[[X.CH.o,0],[X.CH.cut,1]]){for(let i=0;i<G.i.length;i+=3){const vs=[G.i[i],G.i[i+1],G.i[i+2]];const pts=[];let ok=true,zs=0;
      for(const k of vs){const l=RL.toLocal(G.p[k*3],G.p[k*3+2]);const L=[l[0],G.p[k*3+1]-RL.Y0,l[1]];const d=[L[0]-C[0],L[1]-C[1],L[2]-C[2]];const zc=d[0]*f[0]+d[2]*f[2];if(zc<0.2){ok=false;break}
        const xc=d[0]*r[0]+d[2]*r[2];pts.push([+(p.cx+p.fx*xc/zc).toFixed(1),+(p.cy-p.fy*d[1]/zc).toFixed(1)]);zs+=zc}
      if(!ok)continue;const k=vs[0];const nl=RL.toLocal(G.n[k*3]+RL.toWorld(0,0,0)[0],G.n[k*3+2]+RL.toWorld(0,0,0)[2]);
      out.push([pts,+(zs/3).toFixed(3),X.TILES[G.r[k*4]]||'?',[G.u[k*2],G.u[k*2+1],G.u[vs[1]*2],G.u[vs[1]*2+1],G.u[vs[2]*2],G.u[vs[2]*2+1]].map(a=>+a.toFixed(3)),[G.c[k*3],G.c[k*3+1],G.c[k*3+2]].map(a=>+a.toFixed(3)),[+nl[0].toFixed(3),+G.n[k*3+1].toFixed(3),+nl[1].toFixed(3)],cut])}}
  fs.writeFileSync(path.join(process.argv[4],v.name+'.tris.json'),JSON.stringify({img:p.img,tris:out}));console.log(v.name,out.length,'tris')}
