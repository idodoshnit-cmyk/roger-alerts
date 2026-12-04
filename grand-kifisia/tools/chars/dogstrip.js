// dog gait strips in the stand-alone viewer:  node dogstrip.js outprefix '[{"name":"trot","speed":1.3,"n":8,"dt":0.05,"view":"side"}, ...]' [WxH]
const path=require('path');const {open}=require('./viewer');
(async()=>{const [W,H]=(process.argv[4]||'1600x360').split('x').map(Number);const V=await open({width:W,height:H});
  try{const jobs=JSON.parse(process.argv[3]);await V.eval(async()=>{await loadDogs();window.DG=[]});
    for(const o of jobs){await V.eval(o=>{for(const d of DG)d.dispose();DG=[];const n=o.n||8,sp=o.spacing||0.9,along=o.view==='side'||o.view==='side2';
        for(let k=0;k<n;k++){const d=new Dog({scale:o.scale||1});const off=(k-(n-1)/2)*sp;d.root.position.set(along?0:off,0,along?off:0);d.ph=0;d.sniff=o.sniff||0;d.lookYaw=o.look||0;d.v=o.speed||0;d.amp=0;d.trot=(o.speed||0)>1?1:0;
          const T=(o.pre||1.5)+k*(o.dt||0.06);let t=0;while(t<T){const s=Math.min(1/60,T-t);d.update(s,o.speed||0);t+=s}d.root.updateMatrixWorld(true);DG.push(d)}
        VW.cam(o.view||'side',0,o.cy||0.3,0,o.hh||0.55,o.persp)},o);
      await V.page.waitForTimeout(800);const st=await V.eval(()=>VW.render());const f=process.argv[2]+'_'+(o.name||'x')+'.png';await V.page.screenshot({path:f});console.log(path.basename(f),JSON.stringify(st))}
    console.log(V.errors.length?V.errors.join('\n'):'no errors')}finally{await V.close()}})();
