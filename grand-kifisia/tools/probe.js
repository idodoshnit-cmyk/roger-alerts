// Boot check: node tools/probe.js   (env GK_DIR=/path/to/a/gk3 copy tests another copy; GK_OWNED=1 also prints LM.owned)
// Old docs say `node shots/probe.js <dir>`: that is now `GK_DIR=<dir> GK_OWNED=1 node tools/probe.js`.
// Loads the game headless (tools/harness.js), waits until the Play button appears, then prints the load timeline,
// the landmark modules that built (LM.built) and every console error / failed request. "err":0 = boots clean.
const {launch}=require('./harness');
(async()=>{const h=await launch({width:900,height:420});let code=0;
  try{const secs=await h.waitReady();
    for(const l of h.logs.filter(l=>l.startsWith('[load]')))console.log(' ',l);
    const st=await h.page.evaluate(()=>({lm:typeof LM!=='undefined'?LM.built:[],shops:(typeof BLD!=='undefined'&&BLD.shops)?BLD.shops.length:0}));
    console.log(JSON.stringify({ready_s:+secs.toFixed(1),lm:st.lm,shops:st.shops,err:h.errors.length}));
    if(process.env.GK_OWNED)console.log('OWNED '+JSON.stringify(await h.page.evaluate(()=>typeof LM!=='undefined'?LM.owned:{})));
    if(h.errors.length){code=1;console.log([...new Set(h.errors)].slice(0,30).join('\n'))}}
  catch(e){code=1;console.log('BOOT FAILED:',e.message.slice(0,2000))}
  finally{await h.close();process.exit(code)}})();
