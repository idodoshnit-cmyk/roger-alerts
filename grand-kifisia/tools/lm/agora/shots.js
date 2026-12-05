// lm-agora photo-match shots: node tools/lm/agora/shots.js <prefix> <views.json> 
// env GK_DIR / GK_SHOTS as for tools/shot.js. Each view: {name, w,h (viewport), fov (vertical deg), cam:[x,yAbove,z,tx,tyAbove,tz], tod, eval?:"js"}
const path=require('path');const {launch}=require(path.join(__dirname,'../../harness.js'));const fs=require('fs');
(async()=>{const prefix=process.argv[2]||'a';let views=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
  const h=await launch({width:960,height:768});try{const s=await h.play();console.log('loaded',s.toFixed(1)+'s');
    const st=await h.page.evaluate(()=>({built:typeof LM!=='undefined'?LM.built:null,owned:typeof LM!=='undefined'?LM.owned:null,ag:window.AG?{warn:AG.warn,tris:AG.tris,ms:AG.ms,poi:AG.poi}:null}));console.log(JSON.stringify(st));
    for(const v of views){if(v.w)await h.page.setViewportSize({width:v.w,height:v.h});
      await h.page.evaluate(v=>{const g=window.__gk;g.camera.fov=v.fov||60;g.camera.updateProjectionMatrix();if(v.eval)eval(v.eval)},v);
      const f=await h.shot(prefix+'_'+v.name,Object.assign({wait:2600},v));
      await h.page.evaluate(()=>{const g=window.__gk;g.camera.fov=60;g.camera.updateProjectionMatrix()});
      console.log(v.name,'->',f,JSON.stringify(await h.info()))}
    console.log(h.errors.length?('ERRORS:\n'+[...new Set(h.errors)].slice(0,25).join('\n')):'no errors')}
  catch(e){console.log('FAILED:',e.message);console.log([...new Set(h.errors)].slice(0,25).join('\n'))}finally{await h.close()}})();
