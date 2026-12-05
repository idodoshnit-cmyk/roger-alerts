// lm-ralphlauren screenshot runner: node shot.js prefix views.json [WxH]  (GK_DIR/GK_SHOTS as tools/shot.js). Clicks #play via JS if the normal click times out.
// view kinds: {cam:[...]} / {player:...} (harness), or {pc:{C:[u,y,w], yaw:deg, fx,fy,cx,cy, img:[W,H]}} = "photo camera" in the villa's local frame:
//   level camera with general intrinsics (a perspective-corrected architectural photo), rendered at the photo's aspect (view.h px tall). HUD hidden (view.hud!==true).
const {launch}=require('../../harness');const fs=require('fs'),path=require('path');
(async()=>{const prefix=process.argv[2]||'s';const views=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));const [W,H]=(process.argv[4]||'900x420').split('x').map(Number);
  const h=await launch({width:W,height:H});try{const s=await h.waitReady(Number(process.env.READY_MS||900000));console.log('ready in',s.toFixed(1)+'s');
    try{await h.page.click('#play',{timeout:20000})}catch(e){console.log('click timeout -> JS click');await h.page.evaluate(()=>document.getElementById('play').click())}
    await h.page.waitForTimeout(1500);
    const st=await h.page.evaluate(()=>({lm:typeof LM!=='undefined'?LM.built:null,rl:typeof RL_VILLA!=='undefined'?RL_VILLA.Y0:null}));console.log('LM',JSON.stringify(st));
    const SH=process.env.GK_SHOTS;for(const v of views){
      if(v.pc){const [iw,ih]=v.pc.img,vh=v.h||800,vw=Math.round(vh*iw/ih);await h.page.setViewportSize({width:vw,height:vh});
        await h.page.evaluate(v=>{const g=window.__gk,c=g.camera,V=RL_VILLA,p=v.pc;if(v.tod!=null)g.setTod(v.tod);
          if(!document.getElementById('rlshotcss')){const st=document.createElement('style');st.id='rlshotcss';st.textContent='body.rlshot *{visibility:hidden!important} body.rlshot canvas.rlmain{visibility:visible!important}';document.head.appendChild(st)}
          g.renderer.domElement.classList.add('rlmain');document.body.classList.toggle('rlshot',v.hud!==true);
          const y=p.yaw*Math.PI/180,f=[Math.cos(y),0,Math.sin(y)];const C=V.toWorld(p.C[0],p.C[1],p.C[2]),T=V.toWorld(p.C[0]+f[0]*10,p.C[1],p.C[2]+f[2]*10);
          const gy=g.terr(C[0],C[2]);if(C[1]<gy+0.5)C[1]=gy+0.5;T[1]=C[1];
          const [W,H]=p.img,n=0.1,fa=4000;const M=new THREE.Matrix4().set(2*p.fx/W,0,1-2*p.cx/W,0, 0,2*p.fy/H,2*p.cy/H-1,0, 0,0,-(fa+n)/(fa-n),-2*fa*n/(fa-n), 0,0,-1,0);const Mi=M.clone().invert();
          c.near=n;c.far=fa;c.fov=2*Math.atan(H/2/p.fy)*180/Math.PI;c.aspect=W/H;
          g.setFree(()=>{c.position.set(C[0],C[1],C[2]);c.up.set(0,1,0);c.lookAt(T[0],T[1],T[2]);c.projectionMatrix.copy(M);c.projectionMatrixInverse.copy(Mi)});
          const sh=document.getElementById('sheet');if(sh)sh.hidden=true},v);await h.page.waitForTimeout(v.wait||3500)}
      else{await h.page.evaluate(()=>{document.body.classList.remove('rlshot')});await h.page.setViewportSize({width:W,height:H});await h.view(v)}
      const f=path.join(SH,prefix+'_'+v.name+(v.jpg?'.jpg':'.png'));let ok=false;for(let k=0;k<3&&!ok;k++){try{await h.page.screenshot({path:f,timeout:240000});ok=true}catch(e){console.log('shot retry',v.name,e.message.split('\n')[0])}}console.log(v.name,'->',f,JSON.stringify(await h.info()))}
    if(process.env.EVAL){console.log('EVAL',JSON.stringify(await h.page.evaluate(process.env.EVAL)))}
    console.log(h.errors.length?('ERRORS:\n'+[...new Set(h.errors)].slice(0,25).join('\n')):'no errors')}
  catch(e){console.log('FAILED:',e.message.slice(0,2000));console.log([...new Set(h.errors)].slice(0,25).join('\n'))}finally{await h.close()}})();
