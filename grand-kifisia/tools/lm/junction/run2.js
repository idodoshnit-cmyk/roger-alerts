// usage: ROOT=.. GK_DIR=.. GK_SHOTS=.. node run2.js prefix views.json dump.json [WxH] — JN diag + BLD.shops dump (compare_runtime format) + views
const {launch}=require(process.env.ROOT+'/tools/harness.js');const fs=require('fs');
(async()=>{const [prefix,vf,out]=process.argv.slice(2);const views=JSON.parse(fs.readFileSync(vf,'utf8'));const [W,H]=(process.argv[5]||'900x420').split('x').map(Number);
 const h=await launch({width:W,height:H});const d={};try{const s=await h.waitReady(900000);h.page.setDefaultTimeout(180000);await h.page.evaluate(()=>document.getElementById('play').click());
  await h.page.waitForFunction(()=>window.__gk&&window.__gk.player,null,{timeout:300000});await h.page.waitForTimeout(6000);console.log('loaded',s);
  Object.assign(d,await h.page.evaluate(()=>{const r=v=>Math.round(v*100)/100;const S=(typeof BLD!=='undefined'&&BLD.shops)||[];
   return{JN:window.JN&&{ab:JN.ab,built:JN.built,warn:JN.warn,tris:JN.tris,ms:JN.ms,parts:JN.parts,shops:JN.shops},LM:typeof LM!=='undefined'&&LM.built,
    signs:S.map(s=>({name:s.name,x:r(s.x),z:r(s.z),nx:r(s.nx||0),nz:r(s.nz||0),w:r(s.w||0),b:s.b,src:s.src,id:s.id||'',special:s.special||null,kind:s.kind||'shop',lm:s.lm||''})),
    landmarkPois:((typeof BLD!=='undefined'&&BLD.landmarkPois)||[]).map(p=>({name:p.name,id:p.id,b:p.b})),
    doors:(typeof INT!=='undefined'&&INT&&INT.doors)?INT.doors.filter(x=>x&&x.name&&/lm-junction/.test(JSON.stringify(x.lm||''))).length:null}}));
  console.log(JSON.stringify({JN:d.JN,LM:d.LM}));
  for(const v of views){await h.shot(prefix+'_'+v.name,v);console.log(v.name,JSON.stringify(await h.info()))}
 }catch(e){console.log('ERR',e.message.slice(0,3000))}finally{d.errors=[...new Set(h.errors)].slice(0,20);fs.writeFileSync(out,JSON.stringify(d));console.log('errors',d.errors.join('\n'));await h.close()}})();
