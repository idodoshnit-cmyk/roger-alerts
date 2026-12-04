// lm-isa screenshot script: node shot.js prefix views.json [WxH]  (env GK_DIR, GK_SHOTS)
const {launch}=require('../../harness.js');const fs=require('fs');
(async()=>{const prefix=process.argv[2]||'s';let views=process.argv[3];if(fs.existsSync(views))views=fs.readFileSync(views,'utf8');views=JSON.parse(views);
 const [W,H]=(process.argv[4]||'1000x560').split('x').map(Number);const h=await launch({width:W,height:H});
 try{const s=await h.waitReady(1500000);console.log('ready',s);
  await h.page.evaluate(()=>{const b=document.getElementById('play');b.click()});await h.page.waitForTimeout(2500);
  const pre=await h.page.evaluate(()=>{const o={};try{o.isalm=JSON.stringify({built:ISALM.built,GF:ISALM.GF,Yc:ISALM.Yc,gate:ISALM.gate,hoops:ISALM.hoops,court:ISALM.court})}catch(e){o.err=e.message}try{o.lm=LM.built}catch(e){}return o});console.log(JSON.stringify(pre));
  if(process.env.EVAL){console.log('EVAL',JSON.stringify(await h.page.evaluate(process.env.EVAL)))}
  const path=require('path');const SH=process.env.GK_SHOTS||'.';for(const v of views){if(v.fov||v.hide!==undefined)await h.page.evaluate(v=>{if(v.fov){camera.fov=v.fov;camera.updateProjectionMatrix()}scene.traverse(o=>{if(o.isInstancedMesh)o.visible=!v.hide});try{for(const P of LODP)for(const t of P.tiers)for(const im of t.ms)im.visible=!v.hide}catch(e){}},v);await h.page.evaluate(v=>{const g=window.__gk;if(v.cam){const pl=v.pl||[v.cam[0],v.cam[2]];g.player.x=pl[0];g.player.z=pl[1];g.player.y=g.groundY(pl[0],pl[1])}},v);await h.page.waitForTimeout(600);await h.view(v);await h.page.screenshot({path:path.join(SH,prefix+'_'+v.name+'.png'),timeout:240000});console.log(v.name,JSON.stringify(await h.info()))}
 }catch(e){console.log('FAILED',e.message)}
 console.log('ERRORS',h.errors.slice(0,30).join('\n'));console.log('LOGS',h.logs.filter(l=>/isa|lm-|landmark/i.test(l)).slice(0,20).join('\n'));await h.close()})();
