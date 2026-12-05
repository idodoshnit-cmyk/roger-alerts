// node tools/lm/kolokotroni/shots.js <prefix> <views.json> [WxH]   (GK_DIR / GK_SHOTS as for tools/shot.js)
// Loads the game once, prints the lm-kolokotroni debug record (window.KL) and render stats, then shoots every view.
// view: {name, cam:[x,yAbove,z,tx,tyAbove,tz], fov?, tod?}
const {launch}=require('../../harness');const fs=require('fs'),path=require('path');
(async()=>{const prefix=process.argv[2]||'k';const views=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));const [W,H]=(process.argv[4]||'960x720').split('x').map(Number);
  const h=await launch({width:W,height:H});try{const secs=await h.waitReady();await h.page.evaluate(()=>document.getElementById('play').click());await h.page.waitForTimeout(3000);console.log('loaded in',secs.toFixed(1)+'s');
    const kl=await h.page.evaluate(()=>{const K=window.KL;if(!K)return null;return{built:K.built,warn:K.warn.slice(0,30),nUnits:K.units.length,units:K.units.map(u=>u.name+'@b'+u.b+'e'+u.e+'['+u.s0+','+u.s1+']'),missing:K.missing,plates:K.plates.length,patched:K.patched.length,tris:K.tris,ms:K.ms,tiles:K.tiles,owned:LM.owned.kolokotroni,chalet:K.chalet,lmBuilt:LM.built}});
    console.log('KL',JSON.stringify(kl,null,0));
    for(const v of views){await h.view(v);if(v.fov){await h.page.evaluate(f=>{const c=window.__gk.camera;c.fov=f;c.updateProjectionMatrix()},v.fov);await h.page.waitForTimeout(400)}
      const f=path.join(process.env.GK_SHOTS||'.',prefix+'_'+v.name+'.png');await h.page.screenshot({path:f});console.log(v.name,'->',f,JSON.stringify(await h.info()))}
    console.log(h.errors.length?('ERRORS:\n'+[...new Set(h.errors)].slice(0,25).join('\n')):'no errors')}
  catch(e){console.log('FAILED:',e.message);console.log([...new Set(h.errors)].slice(0,25).join('\n'))}finally{await h.close()}})();
