// node tiles.js <89c file> <out dir> [N] [names...] -> raw RGB dumps of per-pixel painter tiles (rlStone, rlQuoin, ...) for a quick look (converted to PNG by tiles.py)
const fs=require('fs'),path=require('path');const [file,out,NN]=process.argv.slice(2);const N=+NN||512;const names=process.argv.slice(5);
global.clamp=(v,a,b)=>v<a?a:v>b?b:v;global.TAU=Math.PI*2;const P={};global.defTile=(n,p,o)=>{P[n]=p};global.LM={register(){}};global.T={};global.TM={};
global.THREE={Color:function(h){this.r=this.g=this.b=1}};global.texSrc=()=>null;
eval(fs.readFileSync(file,'utf8').replace(/^'use strict';/,''));
for(const n of(names.length?names:['rlStone','rlQuoin'])){const buf=new Uint8ClampedArray(N*N*4);
  const g={canvas:{width:N,height:N},getImageData:()=>({data:buf}),putImageData:()=>{},fillRect(){},drawImage(){}};P[n](g,240,g);
  const rgb=Buffer.alloc(N*N*3);for(let i=0;i<N*N;i++){rgb[i*3]=buf[i*4];rgb[i*3+1]=buf[i*4+1];rgb[i*3+2]=buf[i*4+2]}fs.writeFileSync(path.join(out,n+'_'+N+'.rgb'),rgb);console.log(n,'ok')}
