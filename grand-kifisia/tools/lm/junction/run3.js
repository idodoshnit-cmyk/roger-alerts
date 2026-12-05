// usage: ROOT=.. GK_DIR=.. GK_SHOTS=.. node run3.js prefix views.json dump.json [WxH]
// like run2.js (JN diag + BLD.shops dump in compare_runtime format) plus per-view options:
//   gyId: building id whose ground-floor level (JN.gy) is the height base of cam; crop:[x,y,w,h] screenshot clip; size:[w,h] viewport for this view, fov: vertical fov in degrees (free camera), hud:false hides every DOM element except the canvas, tod: hour, near: camera near plane (m) to clip a foreground object (free-camera views only)
const {launch}=require(process.env.ROOT+'/tools/harness.js');const fs=require('fs');
(async()=>{const [prefix,vf,out]=process.argv.slice(2);const views=JSON.parse(fs.readFileSync(vf,'utf8'));const [W,H]=(process.argv[5]||'900x420').split('x').map(Number);
 const h=await launch({width:W,height:H});const d={};try{const s=await h.waitReady(1800000);h.page.setDefaultTimeout(240000);await h.page.evaluate(()=>document.getElementById('play').click());
  await h.page.waitForFunction(()=>window.__gk&&window.__gk.player,null,{timeout:400000});await h.page.waitForTimeout(6000);console.log('loaded',s);
  Object.assign(d,await h.page.evaluate(()=>{const r=v=>Math.round(v*100)/100;const S=(typeof BLD!=='undefined'&&BLD.shops)||[];
   return{JN:window.JN&&{ab:JN.ab,built:JN.built,warn:JN.warn,tris:JN.tris,ms:JN.ms,parts:JN.parts,shops:JN.shops,mythos:JN.mythos},LM:typeof LM!=='undefined'&&LM.built,
    signs:S.map(s=>({name:s.name,x:r(s.x),z:r(s.z),nx:r(s.nx||0),nz:r(s.nz||0),w:r(s.w||0),b:s.b,src:s.src,id:s.id||'',special:s.special||null,kind:s.kind||'shop',lm:s.lm||''})),
    landmarkPois:((typeof BLD!=='undefined'&&BLD.landmarkPois)||[]).map(p=>({name:p.name,id:p.id,b:p.b}))}}));
  console.log(JSON.stringify({JN:d.JN,LM:d.LM}));
  for(const v of views){
   if(v.size)await h.page.setViewportSize({width:v.size[0],height:v.size[1]});else await h.page.setViewportSize({width:W,height:H});
   await h.page.evaluate(v=>{const g=window.__gk;const hide=v.hud===false;const main=g.renderer.domElement;document.querySelectorAll('body *').forEach(e=>{if(e!==main&&!e.contains(main)){if(hide){if(e.dataset.jnv==null)e.dataset.jnv=e.style.visibility||'';e.style.visibility='hidden'}else if(e.dataset.jnv!=null){e.style.visibility=e.dataset.jnv;delete e.dataset.jnv}}});
     window.__jnFov=v.fov||null},v);
   const vv=Object.assign({},v);if(!h._warm){h._warm=1;await h.page.waitForTimeout(5000)}
   if(v.fov&&v.cam){// free camera with a custom fov: wrap the harness view
     await h.view(vv);await h.page.evaluate(v=>{const g=window.__gk;const [x,y,z,tx,ty,tz]=v.cam;const b=v.gyId&&window.JN&&JN.gy&&JN.gy[v.gyId];g.setFree(()=>{if(b!=null){g.camera.position.set(x,b+y,z);g.camera.lookAt(tx,b+ty,tz)}else{g.camera.position.set(x,g.terr(x,z)+y,z);g.camera.lookAt(tx,g.terr(tx,tz)+ty,tz)}if(window.__jnNear0==null)window.__jnNear0=g.camera.near;const nn=v.near||window.__jnNear0;if(g.camera.fov!==v.fov||g.camera.near!==nn){g.camera.fov=v.fov;g.camera.near=nn;g.camera.updateProjectionMatrix()}})},v);await h.page.waitForTimeout(1500);
     if(v.crop)await h.page.screenshot({path:require('path').join(process.env.GK_SHOTS,prefix+'_'+v.name+'.png'),clip:{x:v.crop[0],y:v.crop[1],width:v.crop[2],height:v.crop[3]}});else await h.shot(prefix+'_'+v.name)}else await h.shot(prefix+'_'+v.name,vv);
   console.log(v.name,JSON.stringify(await h.info()))}
 }catch(e){console.log('ERR',e.message.slice(0,3000))}finally{d.errors=[...new Set(h.errors)].slice(0,20);fs.writeFileSync(out,JSON.stringify(d));console.log('errors',d.errors.join('\n'));await h.close()}})();
