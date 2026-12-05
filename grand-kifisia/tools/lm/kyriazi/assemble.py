import re,sys
W=sys.argv[1]
head=open(W+'/src/head.js').read(); tail=open(W+'/src/tail.js').read(); cat=open(W+'/src/cat.js').read(); extra=open(W+'/src/extra.js').read()
HDR='''/* 89o_lm_kyriazi.js — the Kyriazi street shop block, hand-modelled (owner: bot lm-kyriazi, docs/tasks/lm-kyriazi.md).
   Central Kyriazi between the spawn junction and Alonion, both sides, excluding the junction corner (Kifisia Tower b388 = lm-junction) and Sephora
   (Levidou 8, b432 = lm-levidou, see docs/research/lm/OWNERSHIP.md).
   East (even numbers, N→S): b389 forecourt block, b390 Zara (Kyriazi 40), b391 Kyriazi 36 (eyeQ, Κωτσόβολος, ALE, Regalinas, pharmacy Tsitsou, Gap),
         b392 (Sugarfree, Kyriazi 36A), b393 (HEEL, Kyriazi 34), b395 Kyriazi 30 (Lynne, Petros Tasoulis), b394 (Ariel Motor Greece, corner Alonion).
   West (odd numbers, the wedge between Kyriazi and Agiou Dimitriou): b285 (Simple Caracters, Miss Simbolo), b282, b283 (Vice Versa Studio, Detroit), b284 (The Dalliance House).
   Every building keeps its real OSM footprint (1 unit = 1 m). Real names are plain-text signs (no logo artwork). What is photo-based and what is inferred:
   docs/research/lm/kyriazi.md. Built on the facade toolkit of 89g_lm_kassaveti.js (forked, so the two blocks share one architectural language).
   Side effect (documented): MAP.pois records of the shops drawn here are moved onto the drawn shopfront (fx/fz/door/e/t/w), so walk-in doors match.
   Public: window.KY (debug: built buildings, units, warnings, slotted POIs, triangle count). Nothing else is exported. */
'''
i=head.index('(function(){'); head=HDR+head[i:]
head=re.sub(r'\bKV\b','KY',head).replace("{built:[],warn:[],units:[],patched:[],tris:0,ms:0,version:2}","{built:[],warn:[],units:[],patched:[],slotted:[],deco:[],tris:0,ms:0,version:1}")
head=head.replace("'kvSign'","'kySign'").replace('SG_TILES=7','SG_TILES=3').replace('// 7 tiles','// 3 tiles')
# sign list: slot late POIs first, use the right key for slotted p: units, add the "36" plaque
a="function signList(){if(SIGNS)return SIGNS;SIGNS=[];"
assert a in head; head=head.replace(a,"function signList(){if(SIGNS)return SIGNS;SIGNS=[];try{slotPois()}catch(e){KY.warn.push('slotPois '+e.message)}")
a="if(s&&!s.noSign)add('s:'+u[2],"
assert a in head; head=head.replace(a,"if(s&&!s.noSign)add(u[2].startsWith('p:')?u[2]:'s:'+u[2],")
a="  add('pharm',"
assert a in head; head=head.replace(a,"  add('no:36',{text:'36',bg:'#f4f4f2',fg:'#2a2c2e',st:'sans',lit:false});\n  add('pharm',")
tail=re.sub(r'\bKV\b','KY',tail).replace("lm-kassaveti","lm-kyriazi")
# shopUnit: taller glazing per building, optional no fascia (Kotsovolos draws its own)
a="const glassTop=Math.min(gTop-0.95,gy+(neo?3.25:2.95));"
assert a in tail; tail=tail.replace(a,"const glassTop=Math.min(gTop-0.95,gy+(cfg.glassH||(neo?3.25:2.95)));")
a="  fascia(f,s0+0.02,s1-0.02,fy0,fy1,s,key.startsWith('p:')?key:'s:'+key,0.1);"
assert a in tail; tail=tail.replace(a,"  if(!s.noFascia)fascia(f,s0+0.02,s1-0.02,fy0,fy1,s,key.startsWith('p:')?key:'s:'+key,0.1);")
# unitAt: blank shopfronts (no invented name)
a="  else{r=shopUnit(f,a,b,gy,gTop,key,s,opt,ctx.cfg,neo);const n="
assert a in tail; tail=tail.replace(a,"  else if(key==='blank'){r=shopUnit(f,a,b,gy,gTop,key,Object.assign({},s,{bg:ctx.cfg.blankBg||'#e2ddd3',frame:ctx.cfg.frame}),opt,ctx.cfg,neo);SHOPFRONTS.push({a:P(f,a,0),c:P(f,b,0),nx:f.nx,nz:f.nz,L:b-a});KY.units.push({b:ctx.idx,e:ei,s0:+a.toFixed(2),s1:+b.toFixed(2),name:'(blank)'})}\n  else{r=shopUnit(f,a,b,gy,gTop,key,s,opt,ctx.cfg,neo);const n=")
# buildOne: retail style + deco + tiled hip roofs
a="  if(cfg.style==='neo'){"
assert a in tail; tail=tail.replace(a,"  if(cfg.style==='retail'){retailBuild({E,ps,n,sg,front,party,gy,base,yAt,ctx,cfg,wallC,seed,loE})}\n  else if(cfg.style==='neo'){",1)
a="    if(cfg.roof==='hipSheet'){"
assert a in tail; tail=tail.replace(a,"    if(cfg.roof==='hipTile'){skirtRoof(Rf,sg,top+0.3,cfg.roofIns||4,cfg.roofRise||2,cfg.roofCol||'#b5573c')}else if(cfg.roof==='hipSheet'){")
a="  const v1=O.size()+CUT.size();"
assert a in tail; tail=tail.replace(a,"  if(DECO[id])try{DECO[id]({E,ps,n,sg,gy,yAt,ctx,cfg})}catch(e){KY.warn.push('deco '+id+': '+e.message)}\n  const v1=O.size()+CUT.size();")
REG='''/* ============================== REGISTER ============================== */
LM.register({id:'kyriazi',at:AT,build(ctx){const t0=performance.now();signList();
  for(const fp of ctx.footprints){try{if(!buildOne(fp))KY.warn.push('no design for '+(fp.b[11]&&fp.b[11].id))}catch(e){console.error('lm-kyriazi: building',fp.b[11]&&fp.b[11].id,e);KY.warn.push(String(e&&e.stack||e).slice(0,300))}}
  KY.ms=Math.round(performance.now()-t0);KY.tiles=typeof _nextTile!=='undefined'?_nextTile:null}});
})();
'''
open(W+'/gk3/js/89o_lm_kyriazi.js','w').write(head+cat+tail+extra+REG)
print('ok')
