// team:data — ONE browser session for the MASTER_CHECKLIST A2/A3 runtime evidence:
//   (1) every MAP.pois bay drawn? -> BLD.shops, BLD.plates, PLACED('poi') dump (tools/data/compare_runtime.py --all)
//   (2) A2 scale audit at runtime: people heights (player + NPCs, mesh bounds), car type dimensions, building ground-floor/floor/door heights
//       (32_facades archProfile), terrain terr() at given points
//   (3) street-level screenshots of given views
// Usage: GK_DIR=… GK_SHOTS=… node tools/data/runtime_audit.js out.json prefix 'views-json' ['[[x,z],…] terrain points']
const {launch}=require('../harness');const fs=require('fs');const [out,prefix,vj,tj]=process.argv.slice(2);const views=JSON.parse(vj||'[]');const tpts=JSON.parse(tj||'[]');
(async()=>{const h=await launch({width:900,height:420});const d={};const t0=Date.now();
  try{await h.waitReady(1800000);h.page.setDefaultTimeout(240000);await h.page.evaluate(()=>document.getElementById('play').click());
    await h.page.waitForFunction(()=>window.__gk&&window.__gk.player,null,{timeout:400000});await h.page.waitForTimeout(5000);
    Object.assign(d,await h.page.evaluate((tpts)=>{const r=v=>Math.round(v*1000)/1000;const R={};
      const S=(typeof BLD!=='undefined'&&BLD.shops)||[];
      R.signs=S.map(s=>({name:s.name,x:r(s.x),z:r(s.z),w:r(s.w||0),b:s.b,src:s.src,id:s.id||'',special:s.special||null,kind:s.kind||'shop',lm:s.lm||s.by||null}));
      R.plates=((typeof BLD!=='undefined'&&BLD.plates)||[]).map(p=>({name:p.name,x:r(p.x),z:r(p.z),b:p.b,src:p.src}));
      R.placedPoi=PLACED.filter(p=>p[0]==='poi').map(p=>[p[1],p[2],p[3],p[4]]);
      R.placedKinds={};for(const p of PLACED)R.placedKinds[p[0]]=(R.placedKinds[p[0]]||0)+1;
      R.unplaced=((typeof BLD!=='undefined'&&BLD.unplaced)||[]).map(u=>({name:u.name,src:u.src,reason:u.reason}));
      R.landmarkPois=((typeof BLD!=='undefined'&&BLD.landmarkPois)||[]).map(p=>({name:p.name,id:p.id,b:p.b}));
      R.lm=(typeof LM!=='undefined'&&LM)?Object.keys(LM.reg||LM.list||LM||{}).slice(0,60):null;
      // people: union of mesh bounds (sprites/labels excluded)
      const meshH=o=>{if(!o)return null;o.updateMatrixWorld(true);const b=new THREE.Box3(),t=new THREE.Box3();let n=0;
        o.traverse(c=>{if(!c.isMesh||c.isSprite||!c.geometry)return;if(!c.geometry.boundingBox)c.geometry.computeBoundingBox();t.copy(c.geometry.boundingBox).applyMatrix4(c.matrixWorld);b.union(t);n++});
        return n?r(b.max.y-b.min.y):null};
      // r7: stature = avatar model height (rb_people avatars[].h, metres) x root scale y. Mesh bounds are NOT valid for people: 60_people skins in the shader
      // from quantised bind-pose data (the geometry bounding box is not the rendered body), so they are kept only as meshH for reference.
      const stat=p=>{try{const a=p&&(p.av||(p.h&&p.h.av));const rt=p&&(p.root||(p.h&&p.h.root));return a&&a.h?r(a.h*(rt?rt.scale.y:1)):null}catch(e){return null}};
      const ageOf=p=>{try{const a=p&&(p.av||(p.h&&p.h.av));return a?(a.age||''):''}catch(e){return ''}};
      try{R.player=stat(ph);R.playerMesh=meshH(ph&&ph.root);R.playerAv=ph&&ph.av?{id:ph.look&&ph.look.av,h:ph.av.h,eye:ph.av.eye,hip:ph.av.hip,scale:r(ph.root.scale.y)}:null}catch(e){R.playerErr=String(e)}
      R.npc=[];try{for(const n of NPCS.slice(0,80)){const P=n.h||n;if(!P||!P.root)continue;R.npc.push({h:stat(P),meshH:meshH(P.root),age:ageOf(P),kid:ageOf(P)==='child',name:n.name||'',scale:r(P.root.scale.y)})}}catch(e){R.npcErr=String(e)}
      try{R.avatars=Object.entries(PPL.av||{}).map(([k,a])=>({k,h:a.h,eye:a.eye,age:a.age,sex:a.sex}))}catch(e){}
      // cars: type dimensions (+ measured near-mesh bounds when the type was set up)
      R.cars=[];try{for(const k in CARTYPES){const S=CARTYPES[k];const o={k,name:S.name,cls:S.cls,L:S.L,W:S.W,H:S.H,wb:S.wb};
        try{const m=typeof carMeshes!=='undefined'&&carMeshes[k];const g=m&&(m.near&&m.near.geometry||m.geometry||(m.near&&m.near.isGroup&&null));if(g){g.computeBoundingBox();const bb=g.boundingBox;o.meshL=r(bb.max.z-bb.min.z);o.meshW=r(bb.max.x-bb.min.x);o.meshH=r(bb.max.y-bb.min.y)}}catch(e){}
        R.cars.push(o)}}catch(e){R.carErr=String(e)}
      // buildings: ground floor / upper floor / entrance door heights the facade generator uses (32_facades archProfile)
      R.bld=[];try{for(const B of BLD.list){try{const s=typeof archRec==='function'?archRec(B):null;if(!s)continue;const P=archProfile(B,s);const mb=MAP.buildings[B.i];
        R.bld.push({i:B.i,cx:mb?mb[6][0]/10:null,cz:mb?mb[6][1]/10:null,cls:P.cls,lv:P.lv,gfh:r(P.gfh),fh:r(P.fh),doorH:P.door?r(P.door.h):null,doorW:P.door?r(P.door.w):null,h:B.h!=null?r(B.h):null})}catch(e){}}}catch(e){R.bldErr=String(e)}
      R.terr=tpts.map(p=>[p[0],p[1],r(terr(p[0],p[1])),r(groundY(p[0],p[1]))]);R.base=MAP.base;
      R.stats=(typeof BLD!=='undefined'&&BLD.stats)||{};R.meta=MAP.meta?{generated:MAP.meta.generated,v:MAP.v}:null;return R},tpts));
    console.log('signs',d.signs.length,'plates',d.plates.length,'placedPoi',d.placedPoi.length,'npc',d.npc.length,'cars',d.cars.length,'bld',d.bld.length,'boot s',((Date.now()-t0)/1000).toFixed(0));
    for(const v of views){try{const f=await h.shot(prefix+'_'+v.name,v);const i=await h.info();console.log('shot',f,JSON.stringify(i))}catch(e){console.log('shot failed',v.name,e.message)}}
  }catch(e){console.log('FAILED:',e.message);d.failed=e.message}
  d.errors=[...new Set(h.errors)].slice(0,30);await h.close();fs.writeFileSync(out,JSON.stringify(d));console.log('errors',d.errors.length,d.errors.slice(0,5).join(' | '))})();
