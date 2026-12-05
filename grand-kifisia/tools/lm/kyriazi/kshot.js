// lm-kyriazi test: node kshot.js <prefix> <views.json> [WxH]   (env GK_DIR, GK_SHOTS)
const {launch}=require(process.env.ROOTH+'/tools/harness.js');const fs=require('fs');
(async()=>{const prefix=process.argv[2];const views=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));const [W,Hh]=(process.argv[4]||'960x540').split('x').map(Number);
  const h=await launch({width:W,height:Hh});try{const s=await h.play();console.log('loaded',s.toFixed(1)+'s');
    const st=await h.page.evaluate(()=>({KY:typeof KY!=='undefined'?{built:KY.built,warn:KY.warn,slotted:KY.slotted,deco:KY.deco,units:KY.units.length,named:KY.units.filter(u=>u.name&&u.name!=='(blank)').map(u=>u.name+'@b'+u.b+'e'+u.e+'['+u.s0+','+u.s1+']'),patched:KY.patched.length,tris:KY.tris,ms:KY.ms,tiles:KY.tiles}:null,
      owned:LM.owned,lmBuilt:LM.built,nextTile:typeof _nextTile!=='undefined'?_nextTile:null}));
    console.log(JSON.stringify(st,null,0));
    for(const v of views){const f=await h.shot(prefix+'_'+v.name,v);console.log(v.name,JSON.stringify(await h.info()))}
    console.log(h.errors.length?('ERRORS:\n'+[...new Set(h.errors)].slice(0,25).join('\n')):'no errors')}
  catch(e){console.log('FAILED',e.message);console.log([...new Set(h.errors)].slice(0,25).join('\n'))}finally{await h.close()}})();
