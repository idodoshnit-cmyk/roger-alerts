// lm-church screenshot script: node shot.js prefix views.json [WxH]  (env GK_DIR, GK_SHOTS)
// view: {name, cam:[x,yAboveTerrain,z,tx,tyAboveTerrain,tz], fov?, tod?, pl?:[x,z] player position (default under the camera, keeps chunks loaded)}
const {launch}=require('../../harness.js');const fs=require('fs'),path=require('path');
(async()=>{const prefix=process.argv[2]||'s';let views=process.argv[3];if(fs.existsSync(views))views=fs.readFileSync(views,'utf8');views=JSON.parse(views);
 const [W,H]=(process.argv[4]||'960x720').split('x').map(Number);const h=await launch({width:W,height:H});
 try{const s=await h.waitReady(1500000);console.log('ready',s);
  await h.page.evaluate(()=>{document.getElementById('play').click()});await h.page.waitForTimeout(2500);
  console.log('LM',JSON.stringify(await h.page.evaluate(()=>{try{return {built:LM.built,owned:LM.owned,church:typeof CHURCH!=='undefined'?CHURCH.info:null}}catch(e){return e.message}})));
  if(process.env.EVAL)console.log('EVAL',JSON.stringify(await h.page.evaluate(process.env.EVAL)));
  const SH=process.env.GK_SHOTS||'.';
  for(const v of views){await h.page.evaluate(v=>{camera.fov=v.fov||60;camera.updateProjectionMatrix();const g=window.__gk;const pl=v.pl||(v.cam?[v.cam[0],v.cam[2]]:null);if(pl){g.player.x=pl[0];g.player.z=pl[1];g.player.y=g.groundY(pl[0],pl[1])}},v);
    await h.page.waitForTimeout(500);await h.view(v);await h.page.screenshot({path:path.join(SH,prefix+'_'+v.name+'.png'),timeout:240000});console.log(v.name,JSON.stringify(await h.info()))}
 }catch(e){console.log('FAILED',e.message)}
 console.log('ERRORS',[...new Set(h.errors)].slice(0,30).join('\n'));console.log('LOGS',h.logs.filter(l=>/church|lm-|landmark|warn/i.test(l)).slice(0,20).join('\n'));await h.close()})();
