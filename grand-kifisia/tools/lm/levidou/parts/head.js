/* 89n_lm_levidou.js — the Levidou street shop block, hand-modelled (owner: bot lm-levidou, docs/tasks/lm-levidou.md).
   Levidou from the spawn junction to Kolokotroni / Panagitsas and the first buildings beyond, both sides, EXCLUDING the junction corner
   buildings (lm-junction: AB b30, PAUL b434, b435, Pyrgos b388, b292-b295) and the Phoenix mall b33 (lm-kolokotroni).
   West side: Levidou 5 (b299, 50.8 m shop front: American Vintage … Portobello's) + the neoclassical villa behind it (b306);
              north of Panagitsas: the Panagitsa chapel (b320) and the tiled house b322.
   East side: Levidou 10 (b431, Amos Café bistro + Mikel Coffee with terraces), Levidou 8 (b432, SEPHORA — the homeless man sits here),
              the corner block Kolokotroni 2 (b430, tiled hip roof; Panaidis, Georgantas, Anemos), and north of Kolokotroni the
              octagonal pavilion of Charis Kazakos (b469).
   Every building keeps its real OSM footprint (1 unit = 1 m). Shop fronts are laid out in real street order at the positions of their
   OSM-surveyed node / verified address (docs/research/PLACEMENT_AUDIT.md, gk3/data/census.json), real names as plain-text signs (no logos).
   What is photo-based and what is inferred: docs/research/lm/levidou.md (no open-licence photo of these facades exists; roofs from the
   Ktimatologio orthophoto, heights from Urban Atlas / buildings_spec.json).
   Built on the lm-kassaveti framework (89g): same edge-frame helpers; its material tiles kv* are REUSED when present (no new atlas tiles
   except 3 sign tiles lvSign0..2).
   Side effects (documented): MAP.pois records of the shops drawn here are moved onto the drawn shop front (fx/fz/door/e/t/w, lm:'lm-levidou');
   census tier-B shops drawn here that had no MAP.pois record get one appended (src 'lm-levidou', tier 'B') so they are enterable.
   Public: window.LV (debug: built, units, patched, added, warn, tris, ms). */
(function(){
'use strict';
if(typeof LM==='undefined'||typeof defTile!=='function'||typeof GB==='undefined')return;
const LV=window.LV={built:[],warn:[],units:[],patched:[],added:[],tris:0,ms:0,version:1};
const H=hexc;
function tile(name,fn,o){try{if(T[name]===undefined)defTile(name,fn,o)}catch(e){LV.warn.push('tile '+name+': '+e.message)}}
const TT=(n,fb)=>T[n]!==undefined?T[n]:(fb!==undefined?fb:T.white);
const TMt=(n,fb)=>(typeof TM!=='undefined'&&TM[n]!==undefined)?TM[n]:(T[fb||n]!==undefined?T[fb||n]:T.plaster);
// interior impressions behind the glass: lm-kassaveti's painted tiles (C clothes, F food, T tech/services, B beauty) or the engine's generic ones
const INTF={C:'shopA',F:'cafe',T:'shopB',B:'shopB'};
const intTile=k=>T['kvShop'+k]!==undefined?T['kvShop'+k]:TT(INTF[k]||'shopA');
