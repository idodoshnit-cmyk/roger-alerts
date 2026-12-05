// node smoke test of 89n_lm_levidou.js with stubbed engine globals
const fs=require('fs'),vm=require('vm');const R=process.argv[2];
const MAP=JSON.parse(fs.readFileSync(R+'/kifisia_map.json','utf8'));
let tiles=64;const T=new Proxy({white:63,plaster:16,tiles:21,solar:23,hedge:45,glassR:48,shutter:35,marble:4,ashlar:17,rail:43},{get:(o,k)=>o[k],set:(o,k,v)=>{o[k]=v;return true}});
const painters={};
class GB{constructor(){this.vc=0}v(){return this.vc++}nrm(a,b,c){return[0,1,0]}chk(...a){for(const x of a.flat(3))if(typeof x==='number'&&!isFinite(x))throw new Error('NaN in geometry')}
 tri(a,b,c){this.chk(a,b,c);this.vc+=3}quad(a,b,c,d){this.chk(a,b,c,d);this.vc+=4}hq(a,b,c,d){this.chk(a,b,c,d);this.vc+=4}wall(...a){this.chk(a.slice(0,10));if(!a[15])throw new Error('wall no rect');this.vc+=4}
 box(...a){this.chk(a.slice(0,7));if(!a[8])throw new Error('box no rect');this.vc+=24}cyl(...a){this.chk(a.slice(0,7));this.vc+=a[6]*4}size(){return this.vc}}
const chunks={};const unp=c=>{const o=[];for(let i=0;i+1<c.length;i+=2)o.push([c[i]/10,c[i+1]/10]);return o};
function pip(ps,x,z){let c=false;for(let i=0,j=ps.length-1;i<ps.length;j=i++){const a=ps[i],b=ps[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c}
const ctx={console,Math,JSON,Array,Object,Set,Map,String,Number,Error,isFinite,performance:{now:()=>Date.now()},
 window:{},MAP,T,TM:new Proxy({},{get:(o,k)=>typeof k==='string'?100:undefined}),RECT:new Proxy([],{get:(o,k)=>[1,0,0,0]}),GB,TAU:Math.PI*2,C1:[1,1,1],
 clamp:(v,a,b)=>v<a?a:v>b?b:v,lerp:(a,b,t)=>a+(b-a)*t,hf:n=>{const x=Math.sin(n*12.9898)*43758.5453;return x-Math.floor(x)},hexc:h=>[0.5,0.5,0.5],shade:(c,f)=>c.map(v=>v*f),
 polyArea:ps=>{let s=0;for(let i=0;i<ps.length;i++){const a=ps[i],b=ps[(i+1)%ps.length];s+=a[0]*b[1]-b[0]*a[1]}return s/2},triangulate:r=>{const p=r[0],o=[];for(let i=1;i<p.length-1;i++)o.push([p[0],p[i],p[i+1]]);return o},
 unp,pip,terr:(x,z)=>26+0.07*(x+45),chunkAt:(x,z)=>{const k=Math.floor(x/96)+','+Math.floor(z/96);return chunks[k]||(chunks[k]={o:new GB(),cut:new GB()})},addSeg(){},placed(){},SHOPFRONTS:[],
 defTile:(n,fn,o)=>{T[n]=tiles++;painters[n]=fn}};
ctx.LM={list:[],register(o){this.list.push(o)}};ctx.BLD={shops:[]};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(R+'/js/89n_lm_levidou.js','utf8'),ctx);
// paint sign tiles with a fake canvas
const g=new Proxy({},{get:(o,k)=>k==='measureText'?(t=>({width:String(t).length*5})):k==='createLinearGradient'||k==='createRadialGradient'?(()=>({addColorStop(){}})):(typeof o[k]!=='undefined'?o[k]:()=>{}),set:(o,k,v)=>{o[k]=v;return true}});
for(const n in painters)painters[n](g,240,g);
const L=ctx.LM.list[0];const fp=[];for(const b of MAP.buildings){const ps=unp(b[10]);for(const p of L.at)if(pip(ps,p[0],p[1]))fp.push({b,ps})}
console.log('footprints',fp.length,fp.map(f=>f.b[11].id).join(' '));L.build({footprints:fp});const KV=ctx.window.LV;
console.log('built',KV.built.length,'tris',KV.tris,'tiles',tiles,'warn',JSON.stringify(KV.warn,null,1));
for(const u of KV.units)console.log(' unit',u.b,u.e,u.s0,u.s1,u.name,u.x,u.z,'poi',u.poi,u.weak?'weak':'');
console.log('patched',KV.patched.length);for(const p of KV.patched)console.log(' ',p[0],JSON.stringify(p[1]),'->',JSON.stringify(p[2]));
fs.writeFileSync(process.argv[3]||'/dev/null',JSON.stringify({signs:ctx.BLD.shops}));console.log('BLD.shops',ctx.BLD.shops.length);
