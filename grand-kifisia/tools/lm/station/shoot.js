// lm-station screenshot + probe runner.  node tools/lm/station/shoot.js <prefix> <views.json|inline> [WxH] [probe]
// view: {name, cam:[x,yAboveTerr,z,tx,tyAboveTerr,tz], fov?, tod?, hud?:false(default hidden), ortho?:{x,z,half,h}}
const {launch,ROOT}=require('../../harness');const fs=require('fs'),path=require('path');
(async()=>{const prefix=process.argv[2]||'st';let views=process.argv[3]||'[]';if(fs.existsSync(views))views=fs.readFileSync(views,'utf8');views=JSON.parse(views);
  const [W,H]=(process.argv[4]||'960x640').split('x').map(Number);const probe=process.argv[5]==='probe';
  const h=await launch({width:W,height:H});
  try{const secs=await h.play();console.log('loaded in',secs.toFixed(1)+'s');
    if(probe){const info=await h.page.evaluate(()=>{const o={};o.owned=typeof LM!=='undefined'?LM.owned:null;o.built=typeof LM!=='undefined'?LM.built:null;
      o.STATION={front:STATION.front,machine:STATION.machine,validator:STATION.validator,side:STATION.side,mid:STATION.mid,edgeOff:STATION.edgeOff,plat:STATION.platform&&STATION.platform.length};
      const t=[];for(let z=-140;z<=-20;z+=10){const row=[];for(let x=-400;x<=-340;x+=5)row.push(terr(x,z).toFixed(1));t.push(z+': '+row.join(' '))}o.terr=t;
      const g=[];for(let z=-130;z<=-60;z+=5){const row=[];for(let x=-392;x<=-350;x+=3)row.push((groundY(x,z)-terr(x,z)).toFixed(2));g.push(z+': '+row.join(' '))}o.lvl=g;
      o.st=window.LM_STATION?JSON.stringify(LM_STATION.info||{}):null;return o});console.log(JSON.stringify(info,null,1))}
    await h.page.addStyleTag({content:'body>*:not(canvas){visibility:hidden!important}'}).catch(()=>{});
    for(const v of views){if(v.hud)await h.page.addStyleTag({content:'body>*:not(canvas){visibility:visible!important}'});
      await h.page.evaluate(v=>{const g=window.__gk;if(v.fov){g.camera.fov=v.fov;g.camera.updateProjectionMatrix()}},v);
      const f=await h.shot(prefix+'_'+v.name,v);console.log(v.name,'->',path.relative(ROOT,f),JSON.stringify(await h.info()))}
    console.log(h.errors.length?('ERRORS:\n'+[...new Set(h.errors)].slice(0,25).join('\n')):'no errors')}
  catch(e){console.log('FAILED:',e.message);console.log([...new Set(h.errors)].slice(0,25).join('\n'))}finally{await h.close()}})();
