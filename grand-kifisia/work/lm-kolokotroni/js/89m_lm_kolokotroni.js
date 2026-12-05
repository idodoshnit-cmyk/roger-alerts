/* 89m_lm_kolokotroni.js — the Kolokotroni street shop block, hand-modelled (owner: bot lm-kolokotroni, docs/tasks/lm-kolokotroni.md).
   Central Kolokotroni from the Levidou corner (x 144) to Georganta (x 417), both sides, excluding the corner buildings b430 / b469 (lm-levidou)
   and the Agora complex b477 / b478 / b929 (lm-agora).
   North (odd numbers): Kolokotroni 1 "Foinikas" arcade (b33, also its Levidou and Argyropoulou faces), the two shop pavilions on the passage
     (b931 Alda, b930 Chiara), Kolokotroni 3 "Shoppingland" (b475), Kolokotroni 5: b480 (MAX&Co.), the Perraki chalet / SkourasMed (b471, photo
     Commons 0914) in its paved courtyard, b479 (IQOS); Kolokotroni 11 (b482, photo Commons 0907: cream block, rounded glazed corner bay).
   South (even numbers): Kolokotroni 4 (b429), 6 Max Mara (b428), the Aigli arcade 8 (b424 Fogal, b444, b445, b453 Glow), 10 (b443 Zadig &
     Voltaire / The Body Shop / Season / Sofia / Intimissimi Uomo), 12 (b448), 14 (b446 Bottega Veneta, Brides, Uptown, New image on Kyprou),
     16 (b462), 20 (b461 corner Georganta).
   Every building keeps its real OSM footprint (1 unit = 1 m). Every shop bay of MAP.pois on these buildings is drawn at its surveyed position
   (edge, t) with its real name as plain text (no logos); office / arcade listings ("plate", "directory") are brass plates or the arcade
   directory board at the street door. What is photo-based and what is inferred: docs/research/lm/kolokotroni.md.
   Side effect (documented): the MAP.pois records of the shops drawn here get fx/fz/door/e/t/w of the drawn unit (lm:'lm-kolokotroni') so the walk-in
   doors of 35_interiors.js open exactly at the drawn door.
   Public: window.KL (debug: built, units, plates, warn, tris, ms). Nothing else is exported. */
(function(){
'use strict';
if(typeof LM==='undefined'||typeof defTile!=='function'||typeof GB==='undefined')return;
const KL=window.KL={built:[],warn:[],units:[],plates:[],patched:[],missing:[],tris:0,ms:0,version:1};
const H=hexc;
const SRC='lm-kolokotroni';

/* ============================== MATERIAL TILES ==============================
   The shop-interior / glass / fabric / railing tiles are shared with lm-kassaveti (same names; whoever loads first defines them). */
function tile(name,fn,o){try{if(T[name]===undefined)defTile(name,fn,o)}catch(e){KL.warn.push('tile '+name+': '+e.message)}}
const TT=(n,fb)=>T[n]!==undefined?T[n]:(fb!==undefined?fb:T.white);
const TMt=(n,fb)=>(typeof TM!=='undefined'&&TM[n]!==undefined)?TM[n]:(T[fb||n]!==undefined?T[fb||n]:T.plaster);
const FAM_SERIF='Georgia,"Times New Roman",serif',FAM_SANS='"Helvetica Neue",Helvetica,Arial,sans-serif',FAM_DIDOT='Didot,"Bodoni 72","Playfair Display",Georgia,serif';
function fitFont(g,txt,w,h,fam,wt){let fs=Math.max(4,Math.floor(h));g.font=wt+' '+fs+'px '+fam;while(fs>3&&g.measureText(txt).width>w){fs-=0.5;g.font=wt+' '+fs+'px '+fam}return fs}
function spots(g,S,n,y,r,a){for(let i=0;i<n;i++){const x=S*(i+0.5)/n;const l=g.createRadialGradient(x,y,1,x,y+r*0.4,r);l.addColorStop(0,'rgba(255,246,222,'+a+')');l.addColorStop(1,'rgba(255,246,222,0)');g.fillStyle=l;g.fillRect(x-r,y-r,2*r,2*r)}}
tile('kvShopC',(g,S,m)=>{g.fillStyle='#efe9e0';g.fillRect(0,0,S,S);const fl=g.createLinearGradient(0,S*0.74,0,S);fl.addColorStop(0,'#c9b394');fl.addColorStop(1,'#9c8466');g.fillStyle=fl;g.fillRect(0,S*0.74,S,S*0.26);
  g.fillStyle='#6b6258';g.fillRect(10,S*0.3,S*0.55,3);const cols=['#1d1d22','#f3efe6','#8a2a2e','#c8b28a','#2f4a6b','#d9c2b8','#5a6b4a','#e8e2d0','#a35a3a','#3b3b44'];
  for(let i=0;i<15;i++){const x=14+i*8.6;g.fillStyle=cols[(i*7)%cols.length];const hh=58+((i*13)%4)*9;g.beginPath();g.moveTo(x,S*0.3+3);g.lineTo(x+7,S*0.3+3);g.lineTo(x+8.5,S*0.3+hh);g.lineTo(x-1.5,S*0.3+hh);g.fill()}
  g.fillStyle='#e2dbcf';g.fillRect(S*0.68,S*0.16,S*0.29,S*0.58);spots(g,S,6,10,34,0.95);m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:0.5,glassDark:0.1,spec:0.25,shin:90,glowK:1.6});
tile('kvShopF',(g,S,m)=>{const bg=g.createLinearGradient(0,0,0,S);bg.addColorStop(0,'#6a4a32');bg.addColorStop(1,'#3e2a1c');g.fillStyle=bg;g.fillRect(0,0,S,S);g.fillStyle='#e2d3b8';g.fillRect(0,S*0.52,S,S*0.04);
  g.fillStyle='#2c1e14';g.fillRect(0,S*0.72,S,S*0.28);spots(g,S,5,S*0.27,40,0.85);m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:0.5,glassDark:0.08,spec:0.2,shin:80,glowK:1.7});
tile('kvShopT',(g,S,m)=>{g.fillStyle='#f4f4f2';g.fillRect(0,0,S,S);g.fillStyle='#d4d6d8';g.fillRect(0,S*0.76,S,S*0.24);
  for(let p=0;p<3;p++){const x0=10+p*78;g.fillStyle='#e6e8ea';g.fillRect(x0,S*0.12,66,S*0.56);for(let r=0;r<5;r++){g.fillStyle='rgba(255,255,255,0.9)';g.fillRect(x0,S*0.16+r*S*0.105,66,2)}}
  spots(g,S,6,6,30,1);m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:0.5,glassDark:0.1,spec:0.3,shin:100,glowK:1.6});
tile('kvShopB',(g,S,m)=>{g.fillStyle='#f7f5f2';g.fillRect(0,0,S,S);g.fillStyle='#e3ddd5';g.fillRect(0,S*0.78,S,S*0.22);
  for(let r=0;r<7;r++){g.fillStyle='#ffffff';g.fillRect(0,S*0.12+r*S*0.09,S,2.5);for(let i=0;i<34;i++){g.fillStyle=['#e8b4b8','#ffffff','#2b2b2b','#c9a46a','#9cc3d5','#d8e4c8','#b03a48'][(i*5+r*3)%7];g.fillRect(3+i*7,S*0.12+r*S*0.09-7,5,7)}}
  spots(g,S,7,6,26,1);m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:0.5,glassDark:0.1,spec:0.3,shin:100,glowK:1.6});
tile('kvGlass',(g,S,m)=>{const gr=g.createLinearGradient(0,0,0,S);gr.addColorStop(0,'#8f887e');gr.addColorStop(0.55,'#6a6258');gr.addColorStop(1,'#48423b');g.fillStyle=gr;g.fillRect(0,0,S,S);
  g.fillStyle='rgba(238,228,206,0.78)';g.fillRect(0,0,S*0.18,S);g.fillRect(S*0.82,0,S*0.18,S);m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:1,glassDark:0.55,spec:0.3,shin:110,glowK:1.8});
tile('kvFabric',(g,S)=>{g.fillStyle='#e8e8e8';g.fillRect(0,0,S,S);for(let i=0;i<240;i+=3){g.fillStyle=i%6?'rgba(0,0,0,0.035)':'rgba(255,255,255,0.05)';g.fillRect(0,i,S,1.5);g.fillRect(i,0,1.5,S)}},{spec:0.03,shin:10});
tile('kvRail',(g,S)=>{g.clearRect(0,0,S,S);g.fillStyle='#f4f4f4';g.fillRect(0,0,S,16);g.fillRect(0,S-14,S,14);g.fillRect(0,S*0.6,S,6);for(let i=0;i<8;i++)g.fillRect(i*30+12,0,7,S)},{cut:true,spec:0.25,shin:60});
tile('kvIron',(g,S)=>{g.clearRect(0,0,S,S);g.strokeStyle='#ffffff';g.fillStyle='#ffffff';g.fillRect(0,0,S,12);g.fillRect(0,S-12,S,12);g.lineWidth=4;
  for(let i=0;i<6;i++){const x=20+i*40;g.fillRect(x-2,0,4,S);g.beginPath();g.arc(x+20,S*0.3,11,0,TAU);g.stroke();g.beginPath();g.arc(x+20,S*0.7,11,0,TAU);g.stroke()}},{cut:true,spec:0.2,shin:40});
tile('kvBalus',(g,S)=>{g.clearRect(0,0,S,S);g.fillStyle='#f2efe7';
  for(let i=0;i<4;i++){const cx=30+i*60;g.beginPath();g.moveTo(cx-9,118);g.lineTo(cx+9,118);g.bezierCurveTo(cx+9,100,cx+4,96,cx+5,88);g.bezierCurveTo(cx+18,70,cx+16,40,cx+5,28);g.lineTo(cx+8,20);g.lineTo(cx+10,4);g.lineTo(cx-10,4);g.lineTo(cx-8,20);g.lineTo(cx-5,28);g.bezierCurveTo(cx-16,40,cx-18,70,cx-5,88);g.bezierCurveTo(cx-4,96,cx-9,100,cx-9,118);g.fill()}
  g.fillStyle='#ffffff';for(let i=0;i<4;i++){g.beginPath();g.moveTo(i*60,122);g.lineTo(i*60+60,122);g.lineTo(i*60+60,150);g.quadraticCurveTo(i*60+30,182,i*60,150);g.fill()}},{cut:true,spec:0.05,shin:20});
tile('kvShut',(g,S)=>{g.fillStyle='#d8d8d8';g.fillRect(0,0,S,S);for(let y=8;y<S-6;y+=9){g.fillStyle='rgba(0,0,0,0.28)';g.fillRect(10,y+5,S-20,4);g.fillStyle='rgba(255,255,255,0.25)';g.fillRect(10,y,S-20,2)}
  g.fillStyle='rgba(0,0,0,0.22)';g.fillRect(0,0,10,S);g.fillRect(S-10,0,10,S);g.fillRect(0,S/2-4,S,8)},{spec:0.08,shin:20});
// own: carved timber fretwork of the Perraki chalet porch (photo Commons 0914): top half = gable lattice + scroll brackets, bottom half = pierced balustrade
tile('klFret',(g,S)=>{g.clearRect(0,0,S,S);g.fillStyle='#ffffff';g.strokeStyle='#ffffff';
  g.fillRect(0,0,S,8);g.fillRect(0,112,S,8);g.lineWidth=3;for(let i=0;i<12;i++){const x=i*20+10;g.beginPath();g.arc(x,8,10,0,Math.PI);g.stroke();g.beginPath();g.moveTo(x-10,40);g.lineTo(x,28);g.lineTo(x+10,40);g.lineTo(x,52);g.closePath();g.stroke()}
  for(let x=0;x<S;x+=6)g.fillRect(x,60,2,48);g.fillRect(0,58,S,4);g.fillRect(0,104,S,4);
  g.fillRect(0,124,S,10);g.fillRect(0,S-10,S,10);g.lineWidth=5;for(let i=0;i<6;i++){const x=i*40+20;g.beginPath();g.ellipse(x,182,12,30,0,0,TAU);g.stroke();g.beginPath();g.moveTo(x-20,134);g.quadraticCurveTo(x,160,x-20,182);g.quadraticCurveTo(x,204,x-20,230);g.stroke();g.beginPath();g.arc(x,150,5,0,TAU);g.fill();g.beginPath();g.arc(x,214,5,0,TAU);g.fill()}},{cut:true,spec:0.12,shin:30});

/* ============================== SIGN ATLAS (plain text, real names, no logos) ==============================
   klSign0..2: 2 columns × 20 rows of 120×12 design px (aspect 10:1) = 40 fascia signs per tile.
   klPlate0..1: 2 columns × 20 rows of brass / enamel name plates (aspect 10:1). Painted at load with what MAP.pois gives, repainted at build time
   once data/shops.json (sign texts, colours) is loaded. */
const SG_T=3,PL_T=2,COLS=2,ROWS=20,CW=120,RH=12;
const uvR=(x0,y0,x1,y1)=>[x0/240+0.0015,x1/240-0.0015,1-y1/240+0.0015,1-y0/240-0.0015];
function drawSign(g,m,x,y,sg){const w=CW,h=RH;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle=sg.bg;g.fillRect(x,y,w,h);
  const st=sg.st||'sans';const fam=st==='serif'||st==='script'?FAM_SERIF:st==='didot'?FAM_DIDOT:FAM_SANS;const wt=st==='script'?'italic bold':st==='thin'?'300':st==='didot'?'':'bold';
  let txt=st==='caps'||st==='didot'?sg.text.toUpperCase():sg.text;g.fillStyle=sg.fg;g.textAlign='center';g.textBaseline='middle';
  if(sg.plate){g.strokeStyle=sg.fg;g.lineWidth=0.5;g.strokeRect(x+1,y+1,w-2,h-2)}
  if(sg.sub){fitFont(g,txt,w*0.86,h*0.6,fam,wt);g.fillText(txt,x+w/2,y+h*0.40);fitFont(g,sg.sub,w*0.6,h*0.22,FAM_SANS,'bold');g.fillText(sg.sub,x+w/2,y+h*0.84)}
  else{fitFont(g,txt,w*0.88,h*0.68,fam,wt);g.fillText(txt,x+w/2,y+h*0.55)}
  if(sg.rule){g.fillStyle=sg.rule;g.fillRect(x,y+h-1.2,w,1.2)}g.restore();if(sg.lit!==false){m.fillStyle='#fff';m.fillRect(x,y,w,h)}}
let SIGNS=null,PLATES=null;const SIGNIX=new Map(),PLATEIX=new Map();
function sgAdd(key,sg,plate){const L=plate?PLATES:SIGNS,IX=plate?PLATEIX:SIGNIX,cap=(plate?PL_T:SG_T)*COLS*ROWS;if(IX.has(key))return;if(L.length>=cap){KL.warn.push((plate?'plate':'sign')+' atlas full: '+key);return}IX.set(key,L.length);L.push(sg)}
function signLists(){if(SIGNS)return;SIGNS=[];PLATES=[];SIGNIX.clear();PLATEIX.clear();
  try{const cat=catalogue();for(const k in cat){const s=cat[k];if(s.kind==='shop'||s.kind==='mall')sgAdd(k,{text:s.sign,sub:s.sub,bg:s.bg,fg:s.fg,st:s.st,rule:s.rule,lit:true});else sgAdd(k,{text:s.sign,bg:s.bg,fg:s.fg,st:'serif',plate:1,lit:false},true)}}catch(e){KL.warn.push('signs: '+e.message)}
  sgAdd('pharm',{text:'ΦΑΡΜΑΚΕΙΟ',bg:'#ffffff',fg:'#13824a',st:'sans',rule:'#13824a'});
  sgAdd('no:1',{text:'ΚΟΛΟΚΟΤΡΩΝΗ 1',bg:'#1f4f9c',fg:'#ffffff',st:'sans',lit:false},true)}
function painter(list,k){return (g,S,m)=>{signLists();const L=list();for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){const sg=L[k*ROWS*COLS+r*COLS+c];const x=c*CW,y=r*RH;if(!sg){g.fillStyle='#e8e2d6';g.fillRect(x,y,CW,RH);continue}drawSign(g,m,x,y,sg)}}}
for(let k=0;k<SG_T;k++)tile('klSign'+k,painter(()=>SIGNS,k),{spec:0.08,shin:40,glowK:1.5});
for(let k=0;k<PL_T;k++)tile('klPlate'+k,painter(()=>PLATES,k),{spec:0.35,shin:60,glowK:0.3});
function uvOf(i,pre){const per=ROWS*COLS,k=Math.floor(i/per),r=Math.floor((i%per)/COLS),c=i%COLS;if(T[pre+k]===undefined)return null;return{tile:T[pre+k],uv:uvR(c*CW,r*RH,c*CW+CW,r*RH+RH)}}
function signUV(key){signLists();const i=SIGNIX.get(key);if(i===undefined)return null;const o=uvOf(i,'klSign');if(o)o.sg=SIGNS[i];return o}
function plateUV(key){signLists();const i=PLATEIX.get(key);if(i===undefined)return null;const o=uvOf(i,'klPlate');if(o)o.sg=PLATES[i];return o}
function repaintSigns(){SIGNS=null;signLists();if(typeof repaintTile!=='function')return;for(let k=0;k<SG_T;k++){const d=TILE[T['klSign'+k]];if(d)repaintTile(d)}for(let k=0;k<PL_T;k++){const d=TILE[T['klPlate'+k]];if(d)repaintTile(d)}}

/* ============================== BUILDINGS (OSM way id → design) ==============================
   style: poly (1960-90 polykatoikia), modern (glass curtain wall + stone), neo (neoclassical villa), house (tiled hip-roof house with shop ground floor),
   pav (one-storey shop pavilion), chalet (Perraki house, photo), k11 (Kolokotroni 11, photo).  front = edges that carry shopfronts + balconies
   (street faces); other edges are side / party walls. Sources per building: buildings_spec.json (style class, levels, colours, features) unless
   a photo is named. Units are laid out from MAP.pois (surveyed node → edge, t) unless `units` lists them by hand. */
const BLD={
  // Kolokotroni 4 — poly_8000, 3 storeys, stone-clad base, set-back top floor, planters (spec inferred)
  w1076768352:{style:'poly',lv:3,gfH:4.2,fh:3.05,wall:'#f0e4cc',gfMat:'stone',front:[3,2,1],rail:'masonry',dep:1.2,setTop:1.5,shut:'#7a5a3a',frame:'#4a3a2c',awn:['#d8ccb2',null,'#6b4a3a'],solar:2,planters:true},
  // Kolokotroni 6 — Max Mara: poly_8000, 4 storeys, stone base, parapet + low hip roof (spec roof hip #ae5e4d)
  w1076768351:{style:'poly',lv:4,gfH:4.2,fh:3.05,wall:'#dcc3a0',gfMat:'stone',front:[3],rail:'alu',dep:1.3,shut:'#8a6a4a',frame:'#3a3632',awn:['#ece4d4',null],solar:0,planters:true,roof:'hip',roofCol:'#ae5e4d'},
  // Kolokotroni 8 — Aigli arcade, front block: retail_modern, dark glass curtain wall in stone frame (spec), Fogal + the arcade entrance
  w1076768347:{style:'modern',lv:3,gfH:5.0,fh:3.6,wall:'#d9d0c0',glassCol:'#2f3236',gfMat:'stone',front:[1],frame:'#2b2d30',roof:'flat'},
  // Aigli rear block (behind b424, on the arcade courtyard): 4 storeys poly
  w1077035730:{style:'poly',lv:4,gfH:4.2,fh:3.0,wall:'#ece4cf',gfMat:'marble',front:[],rail:'alu',dep:1.2,shut:'#d6cfbf',frame:'#d8d8d2',awn:['#d8ccb2',null],solar:2},
  // Kolokotroni 8 — Aigli (east wing): poly_6080, 3 storeys, marble-edged continuous balconies; e3 faces the arcade passage
  w1077035729:{style:'poly',lv:3,gfH:4.2,fh:3.0,wall:'#ece4cf',gfMat:'marble',front:[2,3],rail:'alu',dep:1.3,setTop:1.6,shut:'#d6cfbf',frame:'#d8d8d2',awn:['#3d5f6a','#d8ccb2',null],solar:2},
  // small 2-storey annex between Aigli and no. 10 (Glow)
  w1077044768:{style:'poly',lv:2,gfH:4.2,fh:3.0,wall:'#efe9dd',gfMat:'marble',front:[7],rail:'iron',railCol:'#2c2f30',dep:0.9,shut:'#d6cfbf',frame:'#2b2622',awn:[null],solar:0},
  // Kolokotroni 10 — 4 storeys poly_6080, solar heaters; arcade passage (Intimissimi, Calzedonia… inside)
  w1077035728:{style:'poly',lv:4,gfH:4.2,fh:3.0,wall:'#f2ede1',gfMat:'marble',front:[2],rail:'alu',dep:1.3,setTop:1.6,shut:'#d6cfbf',frame:'#d8d8d2',awn:['#d8ccb2','#5a6e7a',null],solar:3},
  // Kolokotroni 12 — 3 storeys poly_6080
  w1077044763:{style:'poly',lv:3,gfH:4.2,fh:3.0,wall:'#f2ede1',gfMat:'marble',front:[1],rail:'iron',railCol:'#2c2f30',dep:1.2,setTop:1.5,shut:'#cfc8b6',frame:'#e8e6e0',awn:['#b9b2a3',null,'#4d6b5a'],solar:2},
  // Kolokotroni 14 — poly_8000, recessed balconies, pergola top (corner Kyprou)
  w1077044761:{style:'poly',lv:3,gfH:4.2,fh:3.05,wall:'#f0e4cc',gfMat:'stone',front:[2,3,5,6,7],rail:'masonry',dep:1.1,setTop:1.5,shut:'#7a5a3a',frame:'#4a3a2c',awn:['#d8ccb2',null],solar:1,planters:true},
  // Kolokotroni 16 — poly_modern: stone/HPL cladding, frameless glass rails
  w1077109264:{style:'poly',lv:3,gfH:4.5,fh:3.1,wall:'#f3f1ec',gfMat:'stone',front:[6],rail:'glass',dep:1.0,shut:null,frame:'#2f3032',awn:[null],solar:0},
  // Kolokotroni 20 — corner Georganta, poly_6080, 3 storeys
  w1077109263:{style:'poly',lv:3,gfH:4.2,fh:3.0,wall:'#e3dccd',gfMat:'marble',front:[15,17,19,14],rail:'alu',dep:1.3,setTop:1.6,shut:'#d6cfbf',frame:'#d8d8d2',awn:['#d8ccb2','#8a3a2a',null],solar:3},
  // Kolokotroni 1 — "Foinikas" (Φοίνικας) arcade: 3-storey commercial block, Levidou face (e0), Kolokotroni face (e7), Argyropoulou faces (e11, e13), inner court
  w761788138:{style:'poly',lv:3,gfH:4.4,fh:3.0,wall:'#ece4cf',gfMat:'marble',front:[0,3,7,11,13],rail:'alu',dep:1.2,setTop:1.6,shut:'#d6cfbf',frame:'#d8d8d2',awn:['#d8ccb2','#2f4a5a',null],solar:4,arcade:{e:7}},
  // two one-storey shop pavilions on the service passage
  w1103581204:{style:'pav',lv:1,gfH:3.6,wall:'#e8d6b6',front:[2],roofCol:'#b8664a',frame:'#2b2622'},
  w1103581203:{style:'pav',lv:1,gfH:3.6,wall:'#e8d6b6',front:[2],roofCol:'#b8664a',frame:'#2b2622'},
  // Kolokotroni 3 — "Shoppingland": poly_8000 3 storeys, stone base, pergola top; Hondos Center, Pandora, Coco Chanel
  w1077110413:{style:'poly',lv:3,gfH:4.2,fh:3.05,wall:'#dcc3a0',gfMat:'stone',front:[11,14,16,17,19,1,5,7],rail:'masonry',dep:1.2,setTop:1.6,shut:'#7a5a3a',frame:'#3a3632',awn:['#d8ccb2',null],solar:3,planters:true},
  // Kolokotroni 5 — b480: 2-storey house, tiled hip roof, green shutters, converted shop ground floor (MAX&Co., Regent Fair Hall)
  w1077112778:{style:'neo',lv:2,gfH:4.2,fh:3.6,wall:'#efe6d4',trim:'#f7f3ea',pil:'#d9d0bf',roof:'hip',roofCol:'#b8664a',cornice:0.35,front:[2,3],shutters:'#4f6b55',winW:1.05},
  // Kolokotroni 5 — b479: 2-storey neoclassical villa, rusticated plinth, quoins, window pediments, green shutters, hip roof (IQOS)
  w1077112777:{style:'neo',lv:2,gfH:4.6,fh:4.3,wall:'#e3c48e',trim:'#f6f0e2',pil:'#cdbfa8',roof:'hip',roofCol:'#b45f3f',cornice:0.5,front:[4,5],shutters:'#4f6b55',quoins:1,winW:1.1},
  // Oikia Perraki — SkourasMed (photo Commons "Οικία Περράκη, Κηφισσιά 0914")
  w1077110409:{style:'chalet'},
  // Kolokotroni 11 — photo Commons 0907 (ref r18): cream render, solid parapet bands, rounded glazed corner bay floors 1-2 at the SE corner,
  // recessed ground-floor arcade with square columns, dark fascias with white letters, set-back top floor
  w1077113199:{style:'k11',lv:4,gfH:4.6,fh:3.2,wall:'#e6dcc6',gfMat:'marble',front:[12,17,19,20,21,22,23,24,25,26,29,2],corner:[19,20,21,22,23,24,25,26,27,28],rail:'masonry',dep:0,setTop:1.8,frame:'#1e1f21',solar:2}};
const AT=[[174.3,-3.5],[178.5,9.8],[198.0,13.9],[205.9,35.1],[228.7,20.2],[235.5,29.5],[253.3,49.0],[281.5,36.9],[303.1,39.6],[348.4,34.7],[392.3,29.3],
  [223.6,-48.5],[230.4,-15.7],[240.7,-36.8],[242.8,-13.1],[274.9,0.2],[289.9,-8.0],[294.5,5.5],[379.3,-10.9]];

/* ============================== MAP HELPERS ============================== */
const _bi={};function bIdx(id){if(_bi[id]!==undefined)return _bi[id];let r=-1;if(typeof MAP!=='undefined'&&MAP&&MAP.buildings){for(let i=0;i<MAP.buildings.length;i++){const b=MAP.buildings[i];if(b&&b[11]&&b[11].id===id){r=b._i!=null?b._i:i;break}}}if(r>=0)_bi[id]=r;return r}
const poisOf=idx=>(typeof MAP!=='undefined'&&MAP&&Array.isArray(MAP.pois))?MAP.pois.filter(p=>p.b===idx):[];
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9α-ω]/g,'');

/* ============================== SHOP CATALOGUE ==============================
   Built from MAP.pois of the owned buildings + data/shops.json (sign text / colours / frame / door / awning / terrace, all "inferred" there) + the
   usual livery of chain brands as plain text. Keyed 'p:<poi id>'. kind: shop | mall (arcade name) | plate (office / arcade tenant). */
const BRAND={hondoscenter:{sign:'HONDOS CENTER',bg:'#e2001a',fg:'#ffffff',st:'caps'},thebodyshop:{sign:'THE BODY SHOP',bg:'#004236',fg:'#ffffff',st:'caps'},
  pandora:{sign:'PANDORA',bg:'#ffffff',fg:'#1a1a1a',st:'didot'},maxmara:{sign:'MaxMara',bg:'#ffffff',fg:'#1a1a1a',st:'didot'},nikestore:{sign:'NIKE',bg:'#111111',fg:'#ffffff',st:'caps'},
  zadigvoltaire:{sign:'ZADIG&VOLTAIRE',bg:'#111111',fg:'#ffffff',st:'caps'},intimissimiuomo:{sign:'INTIMISSIMI UOMO',bg:'#111111',fg:'#ffffff',st:'caps'},
  follifolliestore:{sign:'FOLLI FOLLIE',bg:'#ffffff',fg:'#1a1a1a',st:'caps'},salomon:{sign:'SALOMON',bg:'#111111',fg:'#ffffff',st:'caps'},
  bottegaveneta:{sign:'BOTTEGA VENETA',bg:'#e9e4d8',fg:'#1a1a1a',st:'didot'},wolford:{sign:'Wolford',bg:'#ffffff',fg:'#111111',st:'serif'},pinko:{sign:'PINKO',bg:'#111111',fg:'#ffffff',st:'caps'},
  maxco:{sign:'MAX&Co.',bg:'#ffffff',fg:'#1a1a1a',st:'sans'},iqos:{sign:'IQOS',bg:'#ffffff',fg:'#1a1a1a',st:'caps'},fogal:{sign:'FOGAL',bg:'#141414',fg:'#ffffff',st:'didot'},
  maccosmetics:{sign:'M·A·C',bg:'#111111',fg:'#ffffff',st:'caps'},alphabank:{sign:'ALPHA BANK',bg:'#1b3f8f',fg:'#ffffff',st:'sans'},calzedonia:{sign:'CALZEDONIA',bg:'#111111',fg:'#ffffff',st:'caps'},
  intimissimi:{sign:'INTIMISSIMI',bg:'#111111',fg:'#ffffff',st:'caps'},barbour:{sign:'BARBOUR',bg:'#1e2a22',fg:'#ffffff',st:'caps'},
  'αιγλη':{sign:'ΑΙΓΛΗ',bg:'#f4f0e6',fg:'#1d1d1f',st:'serif'},'φοινικασ':{sign:'ΦΟΙΝΙΚΑΣ',bg:'#14321f',fg:'#e9d8a6',st:'serif'},shoppingland:{sign:'SHOPPINGLAND',bg:'#f2ede1',fg:'#1d1d1f',st:'caps'},
  bowlingcenter:{sign:'BOWLING CENTER',bg:'#1b1b2a',fg:'#ffd34d',st:'caps'}};
const CAT_INT={restaurant:'F',cafe:'F',fast_food:'F',bakery:'F',confectionery:'F',ice_cream:'F',clothes:'C',bags:'C',bag:'C',shoes:'C',sports:'C',lingerie:'C',fashion_accessories:'C',home:'C',bed:'C',houseware:'C',
  interior_decoration:'C',pet:'C',jewelry:'T',jewellery:'T',optician:'T',telecom:'T',services:'T',electronics_repair:'T',bank:'T',tobacco:'T','e-cigarette':'T',estate_agent:'T',hardware:'T',
  doityourself:'T',travel_agent:'T',gallery:'T',shop:'T',cosmetics:'B',beauty:'B',pharmacy:'B',health_shop:'B',hairdresser:'B',florist:'B'};
const CAT_TINT={F:'#ffdcb4',C:'#fff8f0',T:'#f6f6f2',B:'#fff6f6'};
let CAT=null;
function catalogue(){if(CAT)return CAT;CAT={};if(typeof MAP==='undefined'||!MAP||!Array.isArray(MAP.pois))return CAT;
  const S=(typeof BDATA!=='undefined'&&BDATA.shops&&BDATA.shops.shops)||[];const byName=new Map();for(const r of S){const q=nrm(r.name);if(!byName.has(q))byName.set(q,[]);byName.get(q).push(r)}
  const own=new Set(Object.keys(BLD).map(bIdx).filter(i=>i>=0));
  for(const p of MAP.pois){if(!own.has(p.b)||!p.name&&!/pharm|doctor/.test(p.cat||''))continue;const bay=p.bay;if(bay!=='shop'&&bay!=='plate'&&bay!=='directory'&&bay!=='building')continue;
    const nm=p.name||(/pharm/.test(p.cat)?'ΦΑΡΜΑΚΕΙΟ':'ΙΑΤΡΕΙΟ');const k=nrm(nm);let r=null;for(const c of byName.get(k)||[]){if(Math.hypot((c.x!=null?c.x:0)-p.x,(c.z!=null?c.z:0)-p.z)<90){r=c;break}}
    const br=BRAND[k]||null;const sg=r&&r.sign||{};
    const s={n:nm,poi:p,kind:bay==='shop'?'shop':bay==='building'?'mall':'plate',cat:p.cat||'services',
      sign:br?br.sign:(sg.text&&bay==='shop'?sg.text.split(/\s+[—–]\s+/)[0]:nm),bg:br?br.bg:(sg.bgColour||p.bg||'#1d1d1f'),fg:br?br.fg:(sg.textColour||p.fg||'#f6efe2'),st:br?br.st:(sg.style||'sans'),
      frame:r&&r.shopfront&&r.shopfront.frameColour||null,door:r&&r.shopfront&&r.shopfront.door||'center',
      awn:r&&r.awning&&r.awning.type&&r.awning.type!=='none'&&r.awning.colour?{c:r.awning.colour,t:r.awning.type==='dome'?'dome':'straight'}:null,
      terr:r&&r.terrace&&r.terrace.tables>0?{t:Math.min(4,r.terrace.tables),ch:r.terrace.chairs==='rattan'?'#a8865a':'#2b2b2b',umb:r.terrace.umbrellas||null,planter:!!r.terrace.planters}:null,
      cross:/pharm/.test(p.cat||''),weak:p.tier==='B'||p.tier==='C'};
    if(bay!=='shop'){s.bg='#b89a5a';s.fg='#2a2118';if(/doctor|clinic|dentist/.test(p.cat||'')){s.bg='#f4f4f2';s.fg='#1b3f8f'}if(bay==='building'){const b2=BRAND[k];s.bg=b2?b2.bg:'#f4f0e6';s.fg=b2?b2.fg:'#1d1d1f';s.st=b2?b2.st:'serif';s.sign=b2?b2.sign:nm}}
    if(s.cross){s.sign='ΦΑΡΜΑΚΕΙΟ';s.sub=p.name&&p.name!=='ΦΑΡΜΑΚΕΙΟ'?p.name:undefined;s.bg='#ffffff';s.fg='#13824a';s.rule='#13824a';s.st='sans'}
    CAT['p:'+p.id]=s}
  return CAT}

/* ============================== GEOMETRY HELPERS (edge frames) ============================== */
function FR(a,c,sg){const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz)||1e-6,ux=dx/L,uz=dz/L;return{a,c,L,ux,uz,nx:sg>0?uz:-uz,nz:sg>0?-ux:ux}}
const P=(f,s,d)=>[f.a[0]+f.ux*s+f.nx*d,f.a[1]+f.uz*s+f.nz*d];
const V=(f,s,d,y)=>{const p=P(f,s,d);return[p[0],y,p[1]]};
let O,CUT;
function fq(B,f,s0,s1,y0,y1,d,col,tile,uv,gl,dir){if(s1-s0<1e-3||y1-y0<1e-3)return;const a=P(f,s0,d),b=P(f,s1,d),k=dir||1;const u=uv||[s0,s1,y0,y1];B.wall(a[0],a[1],b[0],b[1],y0,y0,y1,y1,f.nx*k,f.nz*k,u[0],u[1],u[2],u[3],col,RECT[tile],gl||0)}
function sq(B,f,s,d0,d1,y0,y1,dir,col,tile,gl){if(Math.abs(d1-d0)<1e-3||y1-y0<1e-3)return;const a=P(f,s,d0),b=P(f,s,d1);B.wall(a[0],a[1],b[0],b[1],y0,y0,y1,y1,f.ux*dir,f.uz*dir,d0,d1,y0,y1,col,RECT[tile],gl||0)}
function hq(B,f,s0,s1,d0,d1,y,down,col,tile,gl){if(s1-s0<1e-3||Math.abs(d1-d0)<1e-3)return;const A=P(f,s0,d0),Bp=P(f,s1,d0),C=P(f,s1,d1),D=P(f,s0,d1);B.hq([A[0],y,A[1]],[Bp[0],y,Bp[1]],[C[0],y,C[1]],[D[0],y,D[1]],[A[0],A[1]],[Bp[0],Bp[1]],[C[0],C[1]],[D[0],D[1]],col,RECT[tile],gl||0,!!down)}
function bx(B,f,s,d,y0,ws,wd,h,col,tile,gl){if(ws<1e-3||wd<1e-3||h<1e-3)return;const p=P(f,s,d);B.box(p[0],y0+h/2,p[1],ws,h,wd,Math.atan2(-f.uz,f.ux),col,RECT[tile],1,gl||0)}
function q3(B,a,b,c,d,ua,ub,uc,ud,col,tile,gl,want){const n=B.nrm(a,b,c);if(n[0]*want[0]+n[1]*want[1]+n[2]*want[2]<0)B.quad(d,c,b,a,ud,uc,ub,ua,col,RECT[tile],gl||0);else B.quad(a,b,c,d,ua,ub,uc,ud,col,RECT[tile],gl||0)}
function t3(B,a,b,c,ua,ub,uc,col,tile,gl,want){const n=B.nrm(a,b,c);if(n[0]*want[0]+n[1]*want[1]+n[2]*want[2]<0)B.tri(a,c,b,ua,uc,ub,col,RECT[tile],gl||0);else B.tri(a,b,c,ua,ub,uc,col,RECT[tile],gl||0)}
function wallHoles(B,f,S0,S1,Y0,Y1,d,holes,col,tile){holes=holes.filter(h=>h[1]>S0&&h[0]<S1&&h[3]>Y0&&h[2]<Y1).sort((a,b)=>a[0]-b[0]);let cur=S0;
  let i=0;while(i<holes.length){let c0=Math.max(holes[i][0],S0),c1=Math.min(holes[i][1],S1);const col_=[holes[i]];let j=i+1;while(j<holes.length&&holes[j][0]<c1-1e-3){c1=Math.max(c1,Math.min(holes[j][1],S1));col_.push(holes[j]);j++}
    if(c0>cur)fq(B,f,cur,c0,Y0,Y1,d,col,tile);
    if(col_.length===1){const h=col_[0];if(h[2]>Y0)fq(B,f,c0,c1,Y0,Math.min(h[2],Y1),d,col,tile);if(h[3]<Y1)fq(B,f,c0,c1,Math.max(h[3],Y0),Y1,d,col,tile)}
    else{const ys=col_.map(h=>[Math.max(h[2],Y0),Math.min(h[3],Y1)]).sort((a,b)=>a[0]-b[0]);let y=Y0;for(const [a,b] of ys){if(a>y)fq(B,f,c0,c1,y,a,d,col,tile);y=Math.max(y,b)}if(y<Y1)fq(B,f,c0,c1,y,Y1,d,col,tile)}
    cur=Math.max(cur,c1);i=j}
  if(S1>cur)fq(B,f,cur,S1,Y0,Y1,d,col,tile)}
const ALU=H('#d4d6d6'),MARBLE=H('#eeebe4'),C_SILL=H('#e9e6de'),GREY=H('#9a9ea2'),DARK=H('#1e1f21');
function opening(B,f,s0,s1,y0,y1,dep,o){const rev=o.rev||MARBLE,rt=o.revT||TMt('plaster'),fc=o.frame||ALU,fw=o.fw||0.06;
  sq(B,f,s0,0,-dep,y0,y1,1,shade(rev,0.86),rt);sq(B,f,s1,0,-dep,y0,y1,-1,shade(rev,0.86),rt);hq(B,f,s0,s1,-dep,0,y0,false,o.sillCol||C_SILL,TMt('marble'));hq(B,f,s0,s1,-dep,0,y1,true,shade(rev,0.7),rt);
  fq(B,f,s0,s1,y0,y1,-dep,o.glassCol||C1,o.glass||TT('kvGlass'),o.glassUv||[0,1,0,1],o.gl||0);
  const d=-dep+0.025;fq(B,f,s0,s0+fw,y0,y1,d,fc,T.white);fq(B,f,s1-fw,s1,y0,y1,d,fc,T.white);fq(B,f,s0,s1,y1-fw,y1,d,fc,T.white);fq(B,f,s0,s1,y0,y0+fw*1.4,d,fc,T.white);
  const n=o.mull||1;for(let i=1;i<n;i++){const s=s0+(s1-s0)*i/n;if(o.door&&s>o.door[0]-0.1&&s<o.door[1]+0.1)continue;fq(B,f,s-fw/2,s+fw/2,y0,o.tr&&o.door?o.tr:y1,d,fc,T.white)}
  if(o.tr&&o.tr<y1-0.1)fq(B,f,s0,s1,o.tr-fw/2,o.tr+fw/2,d,fc,T.white);
  if(o.door){const [a,b]=o.door;fq(B,f,a-fw,a+fw*0.5,y0,o.tr||y1,d+0.01,fc,T.white);fq(B,f,b-fw*0.5,b+fw,y0,o.tr||y1,d+0.01,fc,T.white);const m=(a+b)/2;bx(B,f,m-0.1,d+0.05,y0+0.9,0.03,0.05,0.85,H('#c0c4c6'),T.white);bx(B,f,m+0.1,d+0.05,y0+0.9,0.03,0.05,0.85,H('#c0c4c6'),T.white)}
  if(o.kick){const kc=shade(fc,0.85);for(const [a,b] of o.door?[[s0,o.door[0]-fw],[o.door[1]+fw,s1]]:[[s0,s1]])fq(B,f,a,b,y0,y0+o.kick,d+0.012,kc,T.white)}
  if(o.shut>0){const hh=(y1-y0)*Math.min(1,o.shut);fq(B,f,s0+fw,s1-fw,y1-hh,y1-fw,d+0.02,o.shutCol||H('#d9d3c3'),TMt('shutterM','shutter'))}
  if(o.sill)bx(B,f,(s0+s1)/2,0.05,y0-0.06,s1-s0+0.14,0.1,0.06,C_SILL,TMt('marble'))}
function outline(ps,sg,dOf){const n=ps.length,E=[];for(let i=0;i<n;i++)E.push(FR(ps[i],ps[(i+1)%n],sg));const out=[];
  for(let j=0;j<n;j++){const e0=E[(j-1+n)%n],e1=E[j],d0=dOf((j-1+n)%n),d1=dOf(j);const p=ps[j];
    const a0=[p[0]+e0.nx*d0,p[1]+e0.nz*d0],a1=[p[0]+e1.nx*d1,p[1]+e1.nz*d1];const cr=e0.ux*e1.uz-e0.uz*e1.ux;
    if(Math.abs(cr)<0.08||(d0===0&&d1===0)){out.push(Math.abs(d0)>Math.abs(d1)?a0:a1);continue}
    const t=((a1[0]-a0[0])*e1.uz-(a1[1]-a0[1])*e1.ux)/cr;const q=[a0[0]+e0.ux*t,a0[1]+e0.uz*t];const lim=3*Math.max(Math.abs(d0),Math.abs(d1))+0.5;
    out.push(Math.hypot(q[0]-p[0],q[1]-p[1])>lim?(Math.abs(d0)>Math.abs(d1)?a0:a1):q)}
  return out}
function polyRoof(B,ps,y,col,tile){let tris;try{tris=triangulate([ps])}catch(e){return}for(const t of tris){let [a,b,c]=t;const cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(cr>0){const q=b;b=c;c=q}
  B.tri([a[0],y,a[1]],[b[0],y,b[1]],[c[0],y,c[1]],[a[0],a[1]],[b[0],b[1]],[c[0],c[1]],col,RECT[tile],0,true)}}
let _nb=null;function nearBuildings(cx,cz){const out=[];for(const b of MAP.buildings){const r=b[6];if(!r)continue;if(Math.abs(r[0]-cx)<70&&Math.abs(r[1]-cz)<70){try{out.push(unp(b[10]))}catch(e){}}}return out}
function isParty(f){if(f.L<0.3)return true;for(const t of[0.25,0.5,0.75]){const p=P(f,f.L*t,0.7);let hit=false;for(const q of _nb){if(pip(q,p[0],p[1])){hit=true;break}}if(!hit)return false}return true}

/* ============================== SHOPFRONT PIECES ============================== */
function awning(f,s0,s1,yTop,proj,drop,col,type){const c=H(col),y1=yTop-drop,L=s1-s0;const up=[f.nx*0.3,1,f.nz*0.3],dn=[-f.nx*0.3,-1,-f.nz*0.3];const fab=TT('kvFabric');
  if(type==='dome'){const N=4;let pa=null;for(let i=0;i<=N;i++){const a=i/N*Math.PI/2;const d=0.04+Math.sin(a)*proj,y=yTop-(1-Math.cos(a))*drop;if(pa){const A=V(f,s0,pa[0],pa[1]),B=V(f,s1,pa[0],pa[1]),C=V(f,s1,d,y),D=V(f,s0,d,y);q3(O,A,B,C,D,[0,0],[L,0],[L,0.5],[0,0.5],c,fab,0,up);q3(O,A,B,C,D,[0,0],[L,0],[L,0.5],[0,0.5],shade(c,0.6),fab,0,dn)}pa=[d,y]}return}
  const A=V(f,s0,0.04,yTop),Bv=V(f,s1,0.04,yTop),C=V(f,s1,proj,y1),D=V(f,s0,proj,y1);
  q3(O,A,Bv,C,D,[0,0],[L,0],[L,proj],[0,proj],c,fab,0,up);q3(O,A,Bv,C,D,[0,0],[L,0],[L,proj],[0,proj],shade(c,0.62),fab,0,dn);
  const vh=0.24,v=uvR(0,122,240,182);CUT.wall(C[0],C[2],D[0],D[2],y1-vh,y1-vh,y1,y1,f.nx,f.nz,0,Math.max(1,L/1.4),v[2],v[3],c,RECT[TT('kvBalus')],0);
  t3(O,A,D,[D[0],yTop,D[2]],[0,0],[proj,0],[proj,0.3],shade(c,0.8),fab,0,[-f.ux,0,-f.uz]);t3(O,Bv,C,[C[0],yTop,C[2]],[0,0],[proj,0],[proj,0.3],shade(c,0.8),fab,0,[f.ux,0,f.uz])}
function signQuad(f,s0,s1,y0,y1,d,key){const su=signUV(key);if(!su)return null;const w=s1-s0,h=y1-y0;let sw=Math.min(w-0.12,(h-0.06)*10),sh=sw/10;if(sw<0.3)return null;const c=(s0+s1)/2,yc=(y0+y1)/2;
  fq(O,f,c-sw/2,c+sw/2,yc-sh/2,yc+sh/2,d,C1,su.tile,su.uv,su.sg.lit===false?0:1);return su}
function fascia(f,s0,s1,y0,y1,s,key,proj){proj=proj||0.1;const bg=H(s.bg||'#1d1d1f');bx(O,f,(s0+s1)/2,proj/2,y0,s1-s0,proj,y1-y0,bg,T.white);signQuad(f,s0,s1,y0,y1,proj+0.006,key)}
function pharmCross(f,s,y){const g=H('#18a558');const p=P(f,s,0.55);bx(O,f,s,0.3,y+0.28,0.08,0.5,0.08,GREY,T.white);
  for(const [w,h] of[[0.62,0.2],[0.2,0.62]])bx(O,f,s,0.62,y-h/2+0.1,0.07,w,h,g,T.white,1);placed('lm_sign',p[0],p[1],'pharmacy cross',SRC)}
function chairAt(x,y,z,yaw,col){O.box(x,y+0.44,z,0.44,0.05,0.44,yaw,col,RECT[T.white]);const bxp=x-Math.sin(yaw)*0.2,bzp=z-Math.cos(yaw)*0.2;O.box(bxp,y+0.68,bzp,0.44,0.44,0.04,yaw,col,RECT[T.white]);
  for(const [a,b] of[[-0.19,-0.19],[0.19,-0.19],[-0.19,0.19],[0.19,0.19]])O.box(x+a,y+0.21,z+b,0.03,0.42,0.03,0,shade(col,0.7),RECT[T.white])}
function terrace(f,s0,s1,t){const w=s1-s0;const n=Math.max(1,Math.min(t.t||2,Math.floor((w-0.4)/1.6)));const ch=H(t.ch||'#2b2b2b'),top=H('#e8e4dc');const d0=1.25;
  for(let i=0;i<n;i++){const s=s0+(i+0.5)*w/n;const p=P(f,s,d0+0.35);const y=terr(p[0],p[1])+0.16;
    O.cyl(p[0],y,p[1],0.05,0.05,0.72,6,GREY,RECT[T.white],false);O.cyl(p[0],y+0.72,p[1],0.36,0.36,0.035,10,top,RECT[TMt('marble')],true);
    const yaw=Math.atan2(f.ux,f.uz);for(const sd of[-1,1]){const q=P(f,s+sd*0.62,d0+0.35);chairAt(q[0],y,q[1],yaw+sd*Math.PI/2,ch)}
    if(t.umb&&i%2===0){const u=H(t.umb);O.cyl(p[0],y,p[1],0.025,0.025,2.35,4,GREY,RECT[T.white],false);O.cyl(p[0],y+2.0,p[1],1.35,0.04,0.42,8,u,RECT[TT('kvFabric')],true)}
    addSeg(p[0]-0.3,p[1]-0.3,p[0]+0.3,p[1]+0.3,'p')}
  if(t.planter){for(const s of[s0+0.35,s1-0.35]){const p=P(f,s,0.9);const y=terr(p[0],p[1])+0.16;O.box(p[0],y+0.3,p[1],0.5,0.6,0.5,Math.atan2(-f.uz,f.ux),H('#3a3a3a'),RECT[T.white]);O.cyl(p[0],y+0.6,p[1],0.3,0.16,0.7,7,H('#4d6b34'),RECT[TT('hedge',T.white)],true);addSeg(p[0]-0.25,p[1],p[0]+0.25,p[1],'p')}}}
/* one shop unit. gy = shop floor level, gTop = ceiling of the ground floor */
function shopUnit(f,s0,s1,gy,gTop,key,s,cfg,neo){const w=s1-s0;const ci=CAT_INT[s.cat]||'T';const it=TT('kvShop'+ci);
  const glassTop=Math.min(gTop-0.95,gy+(neo?3.25:2.95));const fr=H(s.frame||cfg.frame||'#2e2f31');
  const dw=Math.min(1.25,Math.max(0.9,w*0.32));const dpos=s.door==='left'?'l':s.door==='right'?'r':'c';const dc=w<2.4?(s0+s1)/2:dpos==='l'?s0+0.2+dw/2:dpos==='r'?s1-0.2-dw/2:(s0+s1)/2;
  const rev=cfg.gfMat==='stone'?H('#d9c7a6'):H('#e8e4dc');
  opening(O,f,s0,s1,gy+0.02,glassTop,s.door==='recessed'?0.55:0.2,{glass:it,glassCol:H(CAT_TINT[ci]),gl:1,frame:fr,fw:0.07,mull:Math.max(1,Math.round(w/1.7)),tr:gy+2.45,door:[dc-dw/2,dc+dw/2],rev,revT:TMt(cfg.gfMat==='stone'?'ashlar':'marbleW','marble'),kick:0.32});
  const fy0=glassTop+0.06,fy1=Math.min(gTop-0.15,glassTop+(w>7?0.85:0.7));
  fascia(f,s0+0.02,s1-0.02,fy0,fy1,s,key,0.1);
  if(s.awn&&s.awn.c)awning(f,s0+0.05,s1-0.05,glassTop+0.02,w>6?1.6:1.2,s.awn.t==='dome'?0.75:0.45,s.awn.c,s.awn.t);
  if(s.cross)pharmCross(f,dpos==='l'?s1-0.3:s0+0.3,fy1+0.1);
  if(s.terr)terrace(f,s0,s1,s.terr);
  return{hole:[s0,s1,gy+0.02,fy1],door:dc}}
/* street door of the offices upstairs / arcade entrance: glazed door, marble canopy slab, plates beside it */
function lobbyUnit(f,s0,s1,gy,plates,no,mall){const w=s1-s0;const dw=Math.min(mall?2.8:1.6,w-0.4);const c=(s0+s1)/2;const top=gy+(mall?3.1:2.75);
  opening(O,f,c-dw/2,c+dw/2,gy+0.02,top,mall?1.6:0.3,{glass:TT('kvGlass'),glassCol:H(mall?'#efe6d2':'#d8cdb8'),gl:0.8,frame:H('#2f3032'),fw:0.07,mull:2,tr:gy+2.25,rev:H('#efece6'),revT:TMt('marbleW','marble'),door:[c-dw/2+0.04,c+dw/2-0.04]});
  bx(O,f,c,0.45,top+0.15,dw+0.6,0.9,0.1,H('#efece6'),TMt('marble'));
  if(mall){const su=signUV(mall);if(su){const sw=Math.min(dw+0.4,3.6),sh=sw/10;fq(O,f,c-sw/2,c+sw/2,top+0.3,top+0.3+sh,0.92,C1,su.tile,su.uv,1);bx(O,f,c,0.46,top+0.25,sw+0.1,0.9,sh+0.1,H(su.sg.bg),T.white)}}
  let n=0;const side=[c-dw/2-0.08,c+dw/2+0.08];
  for(const k of plates||[]){const su=plateUV(k);if(!su)continue;const col=n%2,row=Math.floor(n/2);const s=col===0?side[0]-0.46:side[1];if((col===0&&s<s0-0.6)||(col===1&&s+0.46>s1+0.6)){KL.warn.push('plate no room '+k);continue}
    const y=gy+1.75-row*0.13;if(y<gy+0.7){KL.warn.push('plate column full '+k);continue}fq(O,f,s,s+0.42,y,y+0.042,0.025,C1,su.tile,su.uv,0);bx(O,f,s+0.21,0.006,y-0.02,0.46,0.024,0.082,H(su.sg.bg),T.white);n++;
    const p=P(f,s+0.21,0.03);KL.plates.push({name:su.sg.text,x:+p[0].toFixed(1),z:+p[1].toFixed(1)})}
  if(no){const su=plateUV(no);if(su)fq(O,f,c+dw/2+0.1,c+dw/2+0.46,top-0.45,top-0.41,0.03,C1,su.tile,su.uv,0)}
  return[c-dw/2,c+dw/2,gy+0.02,top]}
/* move the MAP.pois record of a shop onto the unit drawn here, so the interiors module puts its door exactly at the drawn door */
function patchPoi(p,idx,ei,f,s0,s1,dc){const c=(s0+s1)/2,cp=P(f,c,0);const old=[p.fx,p.fz];
  p.b=idx;p.e=ei;p.t=+(c/f.L).toFixed(4);p.w=+(s1-s0).toFixed(2);p.fx=+cp[0].toFixed(2);p.fz=+cp[1].toFixed(2);p.nx=+f.nx.toFixed(3);p.nz=+f.nz.toFixed(3);
  const dp=P(f,dc,0);p.door=[+dp[0].toFixed(2),+dp[1].toFixed(2)];p.lm=SRC;if(old[0]==null||Math.hypot(old[0]-p.fx,old[1]-p.fz)>0.5)KL.patched.push([p.name,old,[p.fx,p.fz]])}
let _GB;function gBLD(){if(_GB===undefined){try{_GB=Function('return typeof BLD!=="undefined"?BLD:null')()}catch(e){_GB=null}}return _GB}
function regShop(f,a,b,s,idx,dc){const G=gBLD();if(!G||!Array.isArray(G.shops))return;const c=P(f,(a+b)/2,0),r=v=>Math.round(v*100)/100;const p=s.poi;
  G.shops.push({name:s.n,x:r(c[0]),z:r(c[1]),nx:f.nx,nz:f.nz,door:p&&p.door||P(f,dc,0),w:r(b-a),cat:s.cat,b:idx,src:SRC,id:p&&p.id||'',kind:'shop',lm:SRC})}

/* ============================== AUTOMATIC UNIT LAYOUT ==============================
   Shops sit at their surveyed position along the edge (MAP.pois t) with their bay width (w, from the spacing of neighbouring survey nodes);
   overlaps are resolved by pushing apart / shrinking; free stretches go to the office door (plates), the arcade entrance (mall name) or are shared
   out to the neighbouring shopfronts so the street reads as a continuous row of shop windows (as on the real street). */
function autoUnits(f,ei,idx){const L=f.L,cat=catalogue();const ps=poisOf(idx).filter(p=>p.e===ei&&cat['p:'+p.id]);
  const shops=ps.filter(p=>p.bay==='shop'),plates=ps.filter(p=>p.bay==='plate'||p.bay==='directory'),malls=ps.filter(p=>p.bay==='building');
  let U=shops.map(p=>{const w=clamp(p.w||3.5,2.2,Math.min(10,L-0.4));return{c:clamp(p.t*L,0.2+w/2,L-0.2-w/2),w,key:'p:'+p.id,t:'shop'}}).sort((a,b)=>a.c-b.c);
  const need=(malls.length?3.2:0)+(plates.length?1.9:0);const tot=U.reduce((s,u)=>s+u.w+0.12,0)+need;if(tot>L-0.4){const k=Math.max(0.35,(L-0.4-need)/Math.max(1,tot-need));for(const u of U)u.w=Math.max(1.5,u.w*k)}
  const fix=()=>{for(let i=0;i<U.length;i++){const lo=i?U[i-1].c+U[i-1].w/2+0.12:0.2;if(U[i].c-U[i].w/2<lo)U[i].c=lo+U[i].w/2}
    for(let i=U.length-1;i>=0;i--){const hi=i<U.length-1?U[i+1].c-U[i+1].w/2-0.12:L-0.2;if(U[i].c+U[i].w/2>hi)U[i].c=hi-U[i].w/2}
    for(const u of U){if(u.c-u.w/2<0.2){const d=0.2-(u.c-u.w/2);u.w-=d;u.c+=d/2}}};
  fix();
  const gaps=()=>{const g=[];let x=0.2;for(const u of U){if(u.c-u.w/2-x>0.05)g.push([x,u.c-u.w/2]);x=u.c+u.w/2}if(L-0.2-x>0.05)g.push([x,L-0.2]);return g};
  const reserve=(want,mw,t,key,extra)=>{let best=null;for(const g of gaps()){if(g[1]-g[0]<mw)continue;const c=clamp(want,g[0]+mw/2,g[1]-mw/2);const sc=Math.abs(c-want);if(!best||sc<best[0])best=[sc,c]}
    if(!best){// no free gap: shrink the unit nearest to `want`
      let k=-1,dm=1e9;U.forEach((u,i)=>{if(u.t==='shop'&&Math.abs(u.c-want)<dm&&u.w>mw+1.6){dm=Math.abs(u.c-want);k=i}});if(k<0){KL.warn.push('no room for '+key+' on e'+ei);return false}
      const u=U[k];const left=want<u.c;u.w-=mw+0.12;u.c+=left?(mw+0.12)/2:-(mw+0.12)/2;best=[0,left?u.c-u.w/2-0.06-mw/2:u.c+u.w/2+0.06+mw/2]}
    U.push(Object.assign({c:best[1],w:mw,key,t},extra||{}));U.sort((a,b)=>a.c-b.c);return true};
  for(const m of malls)reserve(m.t*L,3.2,'mall','p:'+m.id,{plates:plates.filter(p=>p.bay==='directory').map(p=>'p:'+p.id)});
  const pl=malls.length?plates.filter(p=>p.bay!=='directory'):plates;if(pl.length){const tm=pl.reduce((s,p)=>s+p.t,0)/pl.length;reserve(tm*L,1.9,'lobby',null,{plates:pl.map(p=>'p:'+p.id)})}
  // share free stretches out to the neighbouring shopfronts (max +60 % width)
  for(const g of gaps()){const a=U.find(u=>Math.abs(u.c+u.w/2-g[0])<0.01),b=U.find(u=>Math.abs(u.c-u.w/2-g[1])<0.01);const len=g[1]-g[0];if(len<0.3)continue;
    const give=(u,amt,leftSide)=>{if(!u||u.t!=='shop')return 0;const mx=Math.max(0,u.w*0.6);const d=Math.min(mx,amt);u.w+=d;u.c+=leftSide?-d/2:d/2;return d};
    if(a&&b){const d1=give(a,len/2-0.06,false);give(b,len-d1-0.12,true)}else if(a)give(a,len,false);else if(b)give(b,len,true)}
  return U.map(u=>[u.c-u.w/2,u.c+u.w/2,u.t,u])}

/* ============================== FACADE BUILDERS ============================== */
function polyBays(f,y0,y1,k,cfg,seed,bal,wallC){const L=f.L;if(L<1.3){fq(O,f,0,L,y0,y1,0,wallC,TMt('plaster'));return}
  const nb=L<2.8?1:Math.max(1,Math.round((L-0.4)/3.3)),bw=L/nb;const holes=[];const fr=H(cfg.frame||'#e6e4de'),sc=cfg.shut?H(cfg.shut):null;
  for(let i=0;i<nb;i++){const c=(i+0.5)*bw,h=hf(seed*13+i*7+k*101);let w,ya,yb,door;
    if(bal){door=h<0.72||bw<2;w=door?Math.min(bw<2?0.9:1.4,bw-0.5):Math.min(1.6,bw-0.6);ya=door?y0:y0+0.95;yb=y0+2.4}
    else{door=false;w=Math.min(1.3,bw-0.7);ya=y0+0.95;yb=y0+2.3}if(w<0.5)continue;
    const lit=hf(seed+i*3+k*17)<0.3?1:0;const shut=sc?[0,0,0.15,0.35,0.6,1.0][Math.floor(hf(seed*7+i+k*5)*6)]:0;
    opening(O,f,c-w/2,c+w/2,ya,yb,0.18,{frame:fr,mull:w>1.1?2:1,gl:lit,shut,shutCol:sc,sill:!door});holes.push([c-w/2,c+w/2,ya,yb]);
    if(bal){const ac=cfg.awn&&cfg.awn[Math.floor(hf(seed+i*11+k)*cfg.awn.length)];if(ac&&hf(seed*3+i*5+k*9)<0.5)awning(f,c-bw/2+0.15,c+bw/2-0.15,y1-0.22,(cfg.dep||1.3)+0.1,1.0,ac,'straight');
      if(hf(seed+i*19+k*3)<0.35){const s=c+(hf(seed+i)<0.5?-1:1)*(w/2+0.55);if(s>0.5&&s<L-0.5){bx(O,f,s,0.35,y0,0.8,0.3,0.55,H('#ecebe7'),T.white)}}
      if(cfg.planters&&hf(seed+i*23+k)<0.55){const s=c+w/2+0.3;if(s<L-0.3){const p=P(f,s,(cfg.dep||1.3)-0.35);O.cyl(p[0],y0,p[1],0.22,0.18,0.42,8,H('#a0522d'),RECT[T.white],true);O.cyl(p[0],y0+0.42,p[1],0.32,0.1,0.6,7,H('#4d6b34'),RECT[TT('hedge',T.white)],true)}}}}
  wallHoles(O,f,0,L,y0,y1,0,holes,wallC,TMt('plaster'))}
function sideWindows(f,y0,y1,k,cfg,seed,wallC){const L=f.L;const holes=[];if(L>=3.2){const nb=Math.max(1,Math.round(L/4.2)),bw=L/nb;for(let i=0;i<nb;i++){const c=(i+0.5)*bw,w=Math.min(1.1,bw-1.0);if(w<0.6)continue;const ya=y0+1.0,yb=y0+2.25;
    opening(O,f,c-w/2,c+w/2,ya,yb,0.14,{frame:H(cfg.frame||'#e6e4de'),gl:hf(seed+i*7+k)<0.25?1:0,shut:cfg.shut?[0,0.3,0.6,1][Math.floor(hf(seed*5+i+k)*4)]:0,shutCol:cfg.shut?H(cfg.shut):null,sill:true});holes.push([c-w/2,c+w/2,ya,yb])}}
  wallHoles(O,f,0,L,y0,y1,0,holes,wallC,TMt('plaster'))}
function railing(f,s0,s1,y,type,cfg,d){const L=s1-s0;if(L<0.05)return;
  if(type==='masonry'){fq(O,f,s0,s1,y,y+0.95,d,H(cfg.wall),TMt('plaster'));fq(O,f,s0,s1,y,y+0.95,d-0.15,H(cfg.wall),TMt('plaster'),null,0,-1);hq(O,f,s0,s1,d-0.15,d+0.02,y+0.95,false,MARBLE,TMt('marble'));return}
  if(type==='glass'){fq(CUT,f,s0,s1,y+0.08,y+1.0,d,H('#bfd0d6'),TT('glassR',T.white),[0,L,0,1]);bx(O,f,(s0+s1)/2,d,y+1.0,L,0.06,0.05,H('#b8bcbf'),T.white);return}
  if(type==='balus'){const bh=0.62;bx(O,f,(s0+s1)/2,d-0.02,y,L,0.24,0.12,MARBLE,TMt('marble'));const v=uvR(0,0,240,120);fq(CUT,f,s0,s1,y+0.12,y+0.12+bh,d-0.02,C1,TT('kvBalus'),[0,L/0.55,v[2],v[3]]);
    bx(O,f,(s0+s1)/2,d-0.02,y+0.12+bh,L+0.04,0.3,0.12,MARBLE,TMt('marble'));return}
  if(type==='ironN'){fq(CUT,f,s0,s1,y,y+0.95,d,H('#1f2224'),TT('kvIron'),[0,L/1.0,0,1]);bx(O,f,(s0+s1)/2,d,y+0.95,L,0.05,0.04,H('#1f2224'),T.white);return}
  const col=type==='alu'?H(cfg.railCol||'#c9cdd1'):H(cfg.railCol||'#2a2c2d');fq(CUT,f,s0,s1,y,y+1.0,d,col,TT('kvRail'),[0,L/(type==='alu'?1.0:1.2),0,1]);bx(O,f,(s0+s1)/2,d,y+1.0,L,0.06,0.05,col,T.white)}
function roofStuff(R,top,cfg,seed,wallC){let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;for(const p of R){minx=Math.min(minx,p[0]);maxx=Math.max(maxx,p[0]);minz=Math.min(minz,p[1]);maxz=Math.max(maxz,p[1])}
  let n=0;for(let k=0;k<40&&n<(cfg.solar||0);k++){const x=lerp(minx+1.5,maxx-1.5,hf(seed*5+k*7)),z=lerp(minz+1.5,maxz-1.5,hf(seed*11+k*13));if(!pip(R,x,z)||!pip(R,x,z-1.8)||!pip(R,x+1.1,z)||!pip(R,x-1.1,z))continue;n++;
    O.hq([x-1.0,top+0.35,z-0.6],[x+1.0,top+0.35,z-0.6],[x+1.0,top+1.25,z-1.5],[x-1.0,top+1.25,z-1.5],[0,0],[1,0],[1,1],[0,1],C1,RECT[TT('solar',T.white)],0,false);
    O.box(x,top+1.45,z-1.65,1.9,0.55,0.55,0,H('#efefec'),RECT[T.white]);O.box(x,top+0.6,z-1.4,1.6,1.2,0.06,0,H('#8a8c8e'),RECT[TMt('metalL','metal')])}
  for(let k=0;k<24;k++){const x=lerp(minx+2,maxx-2,hf(seed*3+k)),z=lerp(minz+2,maxz-2,hf(seed*17+k));if(!pip(R,x,z)||!pip(R,x+1.4,z)||!pip(R,x-1.4,z)||!pip(R,x,z+1.4)||!pip(R,x,z-1.4))continue;
    O.box(x,top+1.25,z,2.4,2.5,2.4,0,wallC,RECT[TMt('plaster')]);O.box(x,top+2.55,z,2.6,0.12,2.6,0,MARBLE,RECT[TMt('marble')]);O.cyl(x+0.9,top+2.6,z+0.9,0.025,0.025,2.4,4,GREY,RECT[T.white],false);
    for(let j=0;j<3;j++)O.box(x+0.9,top+4.2+j*0.3,z+0.9,1.2-j*0.25,0.03,0.03,0.4,GREY,RECT[T.white]);break}}
/* tiled hip "skirt" roof: slopes up from the eaves to an inner ring (inset by `ins`), flat tiled top inside */
function skirtRoof(ps,sg,y,ins,rise,col,tex){const inner=outline(ps,sg,()=>-ins);const n=ps.length;const tl=tex!==undefined?tex:TT('tiles',T.white),c=H(col);const eave=outline(ps,sg,()=>0.4);
  for(let i=0;i<n;i++){const j=(i+1)%n;const a=eave[i],b=eave[j],ia=inner[i],ib=inner[j];const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<0.05)continue;
    q3(O,[a[0],y-0.12,a[1]],[b[0],y-0.12,b[1]],[ib[0],y+rise,ib[1]],[ia[0],y+rise,ia[1]],[0,0],[L,0],[L,ins*1.1],[0,ins*1.1],c,tl,0,[0,1,0]);
    {const fe=FR(a,b,sg);fq(O,fe,0,fe.L,y-0.3,y-0.12,0,MARBLE,TMt('marble'))}
    O.hq([a[0],y-0.3,a[1]],[b[0],y-0.3,b[1]],[ps[j][0],y-0.3,ps[j][1]],[ps[i][0],y-0.3,ps[i][1]],[0,0],[1,0],[1,1],[0,1],shade(MARBLE,0.8),RECT[TMt('marble')],0,true)}
  polyRoof(O,inner,y+rise,shade(c,0.95),tl)}

/* ============================== UNITS ============================== */
function unitAt(f,ei,u,ctx,gTop,neo){const [s0,s1,kind,info]=u;const a=Math.max(0,s0),b=Math.min(f.L,s1);if(b-a<0.4)return null;
  let gy=-1e9;for(const t of[a,(a+b)/2,b]){const p=P(f,t,0.6);gy=Math.max(gy,terr(p[0],p[1])+0.17)}if(gy>ctx.gyMax)gy=ctx.gyMax;
  let lo=1e9;for(const t of[a,b]){const p=P(f,t,0.2);lo=Math.min(lo,terr(p[0],p[1]))}fq(O,f,a,b,lo-0.4,gy,0.0,H('#cfcac0'),TMt('marbleW','marble'));
  if(kind==='lobby'||kind==='mall'){const r=lobbyUnit(f,a,b,gy,info.plates,null,kind==='mall'?info.key:null);
    if(kind==='mall'){const s=catalogue()[info.key];if(s&&s.poi){const p=s.poi;const c=P(f,(a+b)/2,0);const old=[p.fx,p.fz];p.fx=+c[0].toFixed(2);p.fz=+c[1].toFixed(2);p.e=ei;p.t=+(((a+b)/2)/f.L).toFixed(4);p.lm=SRC;placed('lm_shop',c[0],c[1],s.n,SRC);KL.units.push({b:ctx.idx,e:ei,s0:+a.toFixed(2),s1:+b.toFixed(2),name:s.n,kind:'arcade',x:+c[0].toFixed(1),z:+c[1].toFixed(1)})}}
    return r}
  const key=info.key,s=catalogue()[key];if(!s)return null;
  const r=shopUnit(f,a,b,gy,gTop,key,s,ctx.cfg,neo);if(s.poi)patchPoi(s.poi,ctx.idx,ei,f,a,b,r.door);const p=P(f,(a+b)/2,0);placed('lm_shop',p[0],p[1],s.n,SRC);regShop(f,a,b,s,ctx.idx,r.door);
  SHOPFRONTS.push({a:P(f,a,0),c:P(f,b,0),nx:f.nx,nz:f.nz,L:b-a});
  KL.units.push({b:ctx.idx,e:ei,s0:+a.toFixed(2),s1:+b.toFixed(2),name:s.n,poi:s.poi?s.poi.id:'',x:+p[0].toFixed(1),z:+p[1].toFixed(1),weak:!!s.weak});
  return r.hole}
function edgeUnits(f,i,ctx){const cfg=ctx.cfg;if(cfg.units&&cfg.units[i])return cfg.units[i];return autoUnits(f,i,ctx.idx)}

/* neoclassical / house facade of one edge (2 storeys) */
function neoEdge(f,i,gy,cfg,ctx){const L=f.L,wallC=H(cfg.wall),trim=H(cfg.trim),pil=H(cfg.pil||'#b0aaa0');const y1=gy+cfg.gfH,y2=y1+cfg.fh,top=y2;const seed=ctx.seed+i*31;
  const holes=[];const U=edgeUnits(f,i,ctx);for(const u of U){const r=unitAt(f,i,u,ctx,y1,true);if(r)holes.push(r)}
  if(!U.length&&L>2.5){const nb=Math.max(1,Math.round(L/3.2)),bw=L/nb;for(let k=0;k<nb;k++){const c=(k+0.5)*bw,w=Math.min(1.2,bw-0.8);if(w<0.5)continue;opening(O,f,c-w/2,c+w/2,gy+1.0,gy+3.2,0.2,{frame:H('#3a3632'),gl:0,sill:true,shut:cfg.shutters?0:0});holes.push([c-w/2,c+w/2,gy+1.0,gy+3.2])}}
  wallHoles(O,f,0,L,ctx.loE[i],y1,0,holes,shade(wallC,0.97),TMt('plaster'));
  const cuts=[0,L];for(const h of holes){cuts.push(h[0]-0.02,h[1]+0.02)}cuts.sort((a,b)=>a-b);
  for(let k=0;k<cuts.length-1;k++){const a=cuts[k],b=cuts[k+1];if(b-a<0.12)continue;let inHole=false;for(const h of holes)if(a>=h[0]-0.05&&b<=h[1]+0.05){inHole=true;break}if(inHole)continue;
    bx(O,f,(a+b)/2,0.04,gy-0.05,b-a,0.08,y1-gy-0.3,pil,TMt('ashlar','marble'))}
  bx(O,f,L/2,0.12,y1-0.32,L+0.1,0.24,0.32,trim,TMt('marble'));
  const winW=cfg.winW||1.15,nb=Math.max(1,Math.round(L/2.55)),bw=L/nb;const wh=[];
  for(let k=0;k<nb;k++){const c=(k+0.5)*bw;if(bw<winW+0.5)continue;const ya=y1+0.55,yb=Math.min(y2-0.75,ya+2.4);
    opening(O,f,c-winW/2,c+winW/2,ya,yb,0.22,{frame:H('#5a4a3a'),mull:2,gl:hf(seed+k*5)<0.3?1:0,tr:yb-0.55,sill:true,rev:trim});wh.push([c-winW/2,c+winW/2,ya,yb]);
    bx(O,f,c-winW/2-0.08,0.03,ya,0.14,0.06,yb-ya,trim,TMt('marble'));bx(O,f,c+winW/2+0.08,0.03,ya,0.14,0.06,yb-ya,trim,TMt('marble'));bx(O,f,c,0.04,yb,winW+0.3,0.08,0.18,trim,TMt('marble'));
    if(cfg.quoins){const A=V(f,c-winW/2-0.25,0.1,yb+0.2),B=V(f,c+winW/2+0.25,0.1,yb+0.2),C=V(f,c,0.1,yb+0.55);t3(O,A,B,C,[0,0],[1,0],[0.5,0.5],trim,TMt('marble'),0,[f.nx,0,f.nz])}
    else bx(O,f,c,0.12,yb+0.2,winW+0.55,0.24,0.1,trim,TMt('marble'));
    if(cfg.shutters){const sc=H(cfg.shutters);for(const sd of[-1,1]){const s=c+sd*(winW/2+0.16+winW/4);if(s-winW/4<0.05||s+winW/4>L-0.05)continue;fq(O,f,s-winW/4,s+winW/4,ya,yb,0.07,sc,TT('kvShut'),[0,1,0,1]);sq(O,f,s+sd*winW/4,0,0.07,ya,yb,sd,shade(sc,0.75),T.white)}}}
  wallHoles(O,f,0,L,y1,y2,0,wh,wallC,TMt('plaster'));
  if(cfg.quoins){for(const s of[0.25,L-0.25])for(let y=gy+0.2,k=0;y<top-0.4;y+=0.42,k++)bx(O,f,s+(k%2?0:(s<1?0.12:-0.12)),0.025,y,k%2?0.5:0.74,0.05,0.36,trim,TMt('ashlar','marble'))}
  bx(O,f,L/2,0.03,top-0.62,L,0.06,0.5,shade(trim,0.97),TMt('plaster'));bx(O,f,L/2,(cfg.cornice||0.5)/2,top-0.12,L+0.3,cfg.cornice||0.5,0.24,trim,TMt('marble'));
  return top}

/* ============================== BUILD ONE BUILDING ============================== */
function prep(fp){const b=fp.b,id=b[11]&&b[11].id,cfg=BLD[id];if(!cfg)return null;const ps=fp.ps.slice(),n=ps.length;const sg=polyArea(ps)>0?1:-1;const idx=bIdx(id);const seed=(b[5]|0)+13;
  const front=new Set((cfg.front||[]).filter(e=>e<n));let gmin=Infinity,gmax=-Infinity;for(const p of ps){const y=terr(p[0],p[1]);gmin=Math.min(gmin,y);gmax=Math.max(gmax,y)}
  const E=[];for(let i=0;i<n;i++)E.push(FR(ps[i],ps[(i+1)%n],sg));
  let gyMax=-Infinity;for(const e of front){const f=E[e];for(const t of[0,0.5,1]){const p=P(f,f.L*t,0.6);gyMax=Math.max(gyMax,terr(p[0],p[1])+0.17)}}if(!isFinite(gyMax))gyMax=gmax+0.17;
  const cx=ps.reduce((s,p)=>s+p[0],0)/n,cz=ps.reduce((s,p)=>s+p[1],0)/n;const ch=chunkAt(cx,cz);O=ch.o;CUT=ch.cut;
  _nb=nearBuildings(cx,cz).filter(q=>!(q.length===ps.length&&Math.abs(q[0][0]-ps[0][0])<0.01&&Math.abs(q[0][1]-ps[0][1])<0.01));
  const party=E.map(f=>isParty(f));for(let i=0;i<n;i++)if(E[i].L>0.05)addSeg(ps[i][0],ps[i][1],ps[(i+1)%n][0],ps[(i+1)%n][1],'b');
  const loE=E.map(f=>{let lo=1e9;for(const t of[0,0.25,0.5,0.75,1]){const p=P(f,f.L*t,0.3);lo=Math.min(lo,terr(p[0],p[1]))}return lo-0.4});
  return{b,id,cfg,ps,n,sg,idx,seed,front,gmin,gmax,E,gy:gyMax,base:gmin-0.6,party,loE,ctx:{cfg,idx,seed,sg,gyMax:gyMax+0.6,id,loE}}}

function buildPoly(B){const {cfg,ps,n,sg,E,front,party,loE,ctx,seed}=B;const gy=B.gy,lv=cfg.lv,gfH=cfg.gfH,fh=cfg.fh;const yAt=k=>k===0?gy:gy+gfH+(k-1)*fh;const top=yAt(lv);const wallC=H(cfg.wall);
  const off=(e,k)=>{let d=[0,0,null];if(k>0&&front.has(e)){d=[0,cfg.dep||0,cfg.rail];if(cfg.setTop&&k===lv-1&&lv>2)d=[-cfg.setTop,cfg.dep||0,cfg.rail]}return d};
  const gfC=cfg.gfMat==='marble'?H('#e6e2d8'):cfg.gfMat==='stone'?H('#d9c7a6'):wallC,gfT=TMt(cfg.gfMat==='marble'?'marbleW':cfg.gfMat==='stone'?'ashlar':'plasterW',cfg.gfMat==='stone'?'ashlar':'marble');
  for(let i=0;i<n;i++){const f=E[i];if(f.L<0.05)continue;const isF=front.has(i);
    if(!isF){fq(O,f,0,f.L,B.base,gy,0,shade(wallC,0.8),TMt('plaster'));if(party[i])fq(O,f,0,f.L,gy,yAt(1),0,shade(wallC,0.9),TMt('plaster'));else sideWindows(f,gy,yAt(1),0,cfg,seed+i,shade(wallC,0.93));continue}
    const holes=[];for(const u of edgeUnits(f,i,ctx)){const r=unitAt(f,i,u,ctx,yAt(1),false);if(r)holes.push(r)}
    wallHoles(O,f,0,f.L,loE[i],yAt(1),0.0,holes,gfC,gfT);bx(O,f,f.L/2,0.09,yAt(1)-0.22,f.L+0.06,0.18,0.22,MARBLE,TMt('marble'))}
  let prevOut=ps;
  for(let k=1;k<lv;k++){const y0=yAt(k),y1=yAt(k+1);const W=outline(ps,sg,e=>off(e,k)[0]),Rr=outline(ps,sg,e=>{const o=off(e,k);return Math.max(o[0],o[1])});
    for(let i=0;i<n;i++){const a=W[i],c=W[(i+1)%n];const f=FR(a,c,sg);if(f.L<0.05)continue;const isF=front.has(i);const o=off(i,k);
      if(!isF){if(party[i])fq(O,f,0,f.L,y0,y1,0,shade(wallC,0.9),TMt('plaster'));else sideWindows(f,y0,y1,k,cfg,seed+i*7,shade(wallC,0.95));continue}
      if(cfg.style==='modern'&&k<lv)curtain(f,y0,y1,cfg,seed+i*31+k*7);else polyBays(f,y0,y1,k,cfg,seed+i*31+k*7,o[1]-o[0]>0.6,wallC)}
    for(let i=0;i<n;i++){if(!front.has(i))continue;const o=off(i,k);if(o[1]-o[0]<0.05)continue;const j=(i+1)%n;
      const a=W[i],c=W[j],ra=Rr[i],rc=Rr[j];const ys=y0;
      O.hq([a[0],ys,a[1]],[c[0],ys,c[1]],[rc[0],ys,rc[1]],[ra[0],ys,ra[1]],[a[0],a[1]],[c[0],c[1]],[rc[0],rc[1]],[ra[0],ra[1]],H('#d9d4ca'),RECT[TMt('marble')],0,false);
      O.hq([a[0],ys-0.2,a[1]],[c[0],ys-0.2,c[1]],[rc[0],ys-0.2,rc[1]],[ra[0],ys-0.2,ra[1]],[0,0],[1,0],[1,1],[0,1],shade(wallC,0.78),RECT[TMt('plaster')],0,true);
      const fr=FR(ra,rc,sg);if(fr.L>0.05){fq(O,fr,0,fr.L,ys-0.2,ys+0.04,0.0,MARBLE,TMt('marble'));railing(fr,0,fr.L,ys+0.04,o[2],cfg,-0.06)}
      for(const [p,q,dir] of[[a,ra,-1],[c,rc,1]]){const nb=dir<0?(i-1+n)%n:j;const on=off(nb,k);if(front.has(nb)&&on[1]-on[0]>=0.05)continue;const g=FR(p,q,sg);if(g.L<0.1)continue;
        fq(O,g,0,g.L,ys-0.2,ys+0.04,0,MARBLE,TMt('marble'),null,0,1);fq(O,g,0,g.L,ys-0.2,ys+0.04,0,MARBLE,TMt('marble'),null,0,-1);railing(g,0,g.L,ys+0.04,o[2],cfg,0)}}
    prevOut=W}
  const Rf=prevOut;
  if(cfg.roof==='hip'){skirtRoof(Rf,sg,top+0.3,Math.min(4,cfg.roofIns||3.5),cfg.roofRise||1.6,cfg.roofCol||'#ae5e4d')}
  else{polyRoof(O,Rf,top,H('#d6d2ca'),TMt('flatroof','plaster'));
    for(let i=0;i<n;i++){const f=FR(Rf[i],Rf[(i+1)%n],sg);if(f.L<0.05)continue;fq(O,f,0,f.L,top,top+0.85,0,front.has(i)?wallC:shade(wallC,0.93),TMt('plaster'));fq(O,f,0,f.L,top,top+0.85,-0.2,shade(wallC,0.85),TMt('plaster'),null,0,-1);
      hq(O,f,0,f.L,-0.2,0.04,top+0.85,false,MARBLE,TMt('marble'))}
    roofStuff(Rf,top,cfg,seed,wallC)}}
/* glass curtain wall in a stone frame (Aigli front block, buildings_spec retail_modern: curtain_wall, stone_cladding) */
function curtain(f,y0,y1,cfg,seed){const L=f.L,stone=H(cfg.wall),gc=H(cfg.glassCol||'#2f3236');const m=0.45;
  fq(O,f,0,m,y0,y1,0,stone,TMt('ashlar','marble'));fq(O,f,L-m,L,y0,y1,0,stone,TMt('ashlar','marble'));fq(O,f,m,L-m,y1-0.35,y1,0,stone,TMt('ashlar','marble'));
  fq(O,f,m,L-m,y0,y1-0.35,-0.12,gc,TT('kvGlass'),[0,1,0,1],hf(seed)<0.4?0.6:0);sq(O,f,m,0,-0.12,y0,y1-0.35,1,stone,TMt('ashlar','marble'));sq(O,f,L-m,0,-0.12,y0,y1-0.35,-1,stone,TMt('ashlar','marble'));
  hq(O,f,m,L-m,-0.12,0,y1-0.35,true,stone,TMt('ashlar','marble'));const nm=Math.max(2,Math.round((L-2*m)/1.5));for(let i=1;i<nm;i++){const s=m+(L-2*m)*i/nm;fq(O,f,s-0.04,s+0.04,y0,y1-0.35,-0.09,H('#3a3d40'),T.white)}
  fq(O,f,m,L-m,y0+1.05,y0+1.12,-0.09,H('#3a3d40'),T.white)}

function buildNeo(B){const {cfg,ps,n,sg,E,front,party,ctx,seed}=B;const gy=B.gy,wallC=H(cfg.wall);let topY=gy+cfg.gfH+cfg.fh;
  for(let i=0;i<n;i++){const f=E[i];if(f.L<0.05)continue;if(!front.has(i))fq(O,f,0,f.L,B.base,gy,0,H('#cfcac0'),TMt('marbleW','marble'));
    if(front.has(i)){topY=Math.max(topY,neoEdge(f,i,gy,cfg,ctx))}
    else{const c=party[i]?shade(wallC,0.9):shade(wallC,0.95);if(party[i])fq(O,f,0,f.L,gy,gy+cfg.gfH+cfg.fh,0,c,TMt('plaster'));else{sideWindows(f,gy,gy+cfg.gfH,0,cfg,seed+i,c);sideWindows(f,gy+cfg.gfH,gy+cfg.gfH+cfg.fh,1,cfg,seed+i,c)}
      bx(O,f,f.L/2,0.1,gy+cfg.gfH+cfg.fh-0.12,f.L,0.2,0.22,H(cfg.trim),TMt('marble'))}}
  const top2=gy+cfg.gfH+cfg.fh;if(cfg.roof==='hip')skirtRoof(ps,sg,top2,3.0,1.5,cfg.roofCol||'#b5573c');else polyRoof(O,ps,top2,H('#d6d2ca'),TMt('flatroof','plaster'))}

/* one-storey shop pavilion (b930, b931): full-width shop glazing on the passage, stuccoed ends, low tiled hip roof */
function buildPav(B){const {cfg,ps,n,sg,E,front,ctx}=B;const gy=B.gy,top=gy+cfg.gfH,wallC=H(cfg.wall);
  for(let i=0;i<n;i++){const f=E[i];if(f.L<0.05)continue;fq(O,f,0,f.L,B.base,gy,0,H('#cfcac0'),TMt('marbleW','marble'));
    if(front.has(i)){const holes=[];for(const u of edgeUnits(f,i,ctx)){const r=unitAt(f,i,u,ctx,top,false);if(r)holes.push(r)}
      if(holes.length){// the rest of the long front: display windows of the same shop
        const h0=holes[0];const fr=H(cfg.frame);for(const [a,b] of[[0.3,h0[0]-0.15],[h0[1]+0.15,f.L-0.3]])if(b-a>1.2){opening(O,f,a,b,gy+0.45,gy+2.85,0.15,{glass:TT('kvShopC'),glassCol:H(CAT_TINT.C),gl:1,frame:fr,mull:Math.round((b-a)/1.6)});holes.push([a,b,gy+0.45,gy+2.85])}}
      wallHoles(O,f,0,f.L,gy,top,0,holes,wallC,TMt('plaster'))}else fq(O,f,0,f.L,gy,top,0,shade(wallC,0.93),TMt('plaster'))}
  skirtRoof(ps,sg,top+0.2,0.9,0.5,cfg.roofCol||'#b8664a')}

/* ============================== OIKIA PERRAKI — SkourasMed (photo Commons 0914, CC BY-SA 4.0, C messier) ==============================
   Single-storey chalet on a raised base: peach plaster walls with white corner pilasters and window surrounds, red-brown window frames,
   red clay tile hip roof with a chimney; central porch block (e5-e6-e7) under a steep gable of red-brown carved timber (fretwork bargeboards,
   lattice in the gable, slender posts, pierced balustrade); a wide white marble stair of ~12 steps with low side walls and two pier posts;
   courtyard of grey-brown concrete pavers with marble bands, two black lantern posts with square lanterns. Hydé café on the west wing. */
function buildChalet(B){const {ps,n,sg,E,idx}=B;const wallC=H('#e8c9ae'),white=H('#f4f1ea'),wood=H('#8a3b2a'),tile=H('#b4573d');
  const ground=Math.min(B.gmin,B.gmax);const fl=B.gmax+2.1;const eave=fl+3.7;// main floor ~2.1 m above the courtyard (photo: 12 risers × 0.17 m)
  const porch=6;// e6 = the front of the porch block
  for(let i=0;i<n;i++){const f=E[i];if(f.L<0.05)continue;
    // raised base: rough stone plinth
    fq(O,f,0,f.L,ground-0.5,fl,0,H('#cdbfa6'),TMt('rubble','ashlar'));bx(O,f,f.L/2,0.08,fl-0.12,f.L+0.16,0.16,0.14,white,TMt('marble'));
    if(i===porch){// open porch: back wall with the double door inset 2.0 m, posts + fretwork at the front line
      const g=FR(P(f,0,-2.0),P(f,f.L,-2.0),sg);const dW=1.5,c=f.L/2;opening(O,g,c-dW/2,c+dW/2,fl,fl+2.75,0.15,{glass:TT('kvShut'),glassCol:H('#8a3b2a'),frame:wood,mull:2,tr:fl+2.2,door:[c-dW/2+0.05,c+dW/2-0.05]});
      wallHoles(O,g,0,g.L,fl,eave,0,[[c-dW/2,c+dW/2,fl,fl+2.75]],wallC,TMt('plaster'));bx(O,g,c,0.04,fl+2.75,dW+0.3,0.08,0.2,white,TMt('marble'));
      const su=plateUV('p:'+(B.skouras||''));
      hq(O,f,0,f.L,-2.0,0,fl,false,H('#e9e4da'),TMt('marble'));hq(O,f,0,f.L,-2.0,0,eave-0.05,true,shade(wood,1.1),TT('wood',T.white));
      for(const s of[0.15,f.L*0.27,f.L*0.73,f.L-0.15])bx(O,f,s,-0.1,fl,0.16,0.16,eave-fl,wood,TT('wood',T.white));
      for(const [a,b] of[[0.15,f.L/2-1.0],[f.L/2+1.0,f.L-0.15]]){fq(CUT,f,a,b,fl,fl+0.95,-0.1,wood,TT('klFret'),[0,(b-a)/1.2,0,0.5]);fq(CUT,f,a,b,fl,fl+0.95,-0.1,wood,TT('klFret'),[0,(b-a)/1.2,0,0.5],0,-1)}
      // carved brackets between posts (upper half of the fret tile)
      fq(CUT,f,0.15,f.L-0.15,eave-0.65,eave-0.05,-0.1,wood,TT('klFret'),[0,(f.L-0.3)/1.2,0.5,1]);fq(CUT,f,0.15,f.L-0.15,eave-0.65,eave-0.05,-0.1,wood,TT('klFret'),[0,(f.L-0.3)/1.2,0.5,1],0,-1);
      // stair: 12 marble steps out from the porch, flanked by sloping side walls and two pier posts
      const sw=Math.min(3.6,f.L-1.2),rise=(fl-ground)/12,run=0.36;for(let k=0;k<12;k++){const d=0.02+k*run,y=fl-(k+1)*rise;bx(O,f,c,d+run/2,ground-0.3,sw+k*0.12,run,y-ground+0.3+rise,H('#ecebe6'),TMt('marbleW','marble'))}
      for(const sd of[-1,1]){const s=c+sd*(sw/2+0.9);const A=V(f,s,0,fl+0.3),Bq=V(f,s,12*run,ground+0.6),C=V(f,s,12*run,ground),D=V(f,s,0,ground);q3(O,A,Bq,C,D,[0,0],[1,0],[1,1],[0,1],H('#f2f0ea'),TMt('marbleW','marble'),0,[f.ux*sd,0,f.uz*sd]);q3(O,A,Bq,C,D,[0,0],[1,0],[1,1],[0,1],H('#f2f0ea'),TMt('marbleW','marble'),0,[-f.ux*sd,0,-f.uz*sd]);
        const p=P(f,s,12*run+0.3);O.cyl(p[0],ground,p[1],0.28,0.28,1.05,10,H('#f2f0ea'),RECT[TMt('marble')],true);O.cyl(p[0],ground+1.05,p[1],0.33,0.33,0.1,10,white,RECT[TMt('marble')],true);addSeg(p[0]-0.3,p[1],p[0]+0.3,p[1],'p')}
      // gable over the porch: steep pitch, bargeboards
      const ridge=eave+3.2,ov=0.5;const A=V(f,-ov,0.6,eave-0.1),Bq=V(f,f.L+ov,0.6,eave-0.1),C=V(f,f.L/2,0.6,ridge);
      t3(CUT,A,Bq,C,[0,0],[f.L/1.2,0],[f.L/2.4,1],wood,TT('klFret'),0,[f.nx,0,f.nz]);t3(O,V(f,0,-0.2,eave),V(f,f.L,-0.2,eave),V(f,f.L/2,-0.2,ridge-0.3),[0,0],[1,0],[0.5,1],shade(wallC,0.9),TMt('plaster'),0,[f.nx,0,f.nz]);
      for(const [p0,p1] of[[[-ov,eave-0.1],[f.L/2,ridge]],[[f.L/2,ridge],[f.L+ov,eave-0.1]]]){const a3=V(f,p0[0],0.62,p0[1]),b3=V(f,p1[0],0.62,p1[1]),a4=V(f,p0[0],0.62,p0[1]+0.3),b4=V(f,p1[0],0.62,p1[1]+0.3);
        q3(O,a3,b3,b4,a4,[0,0],[1,0],[1,1],[0,1],wood,TT('wood',T.white),0,[f.nx,0,f.nz]);const a5=V(f,p0[0],-4.5,p0[1]+0.3),b5=V(f,p1[0],-4.5,p1[1]+0.3);q3(O,a4,b4,b5,a5,[0,0],[f.L,0],[f.L,5],[0,5],tile,TT('tiles',T.white),0,[0,1,0])}
      const fin=V(f,f.L/2,0.65,ridge+0.1);O.cyl(fin[0],fin[1],fin[2],0.05,0.08,0.5,6,wood,RECT[T.white],true);
      // SkourasMed name board on the porch beam (sign atlas), plate of the doctor beside the door
      const sk=B.skKey&&signUV(B.skKey);if(sk){fq(O,f,c-1.5,c+1.5,eave-1.0,eave-0.7,-0.05,C1,sk.tile,sk.uv,1);bx(O,f,c,-0.1,eave-1.05,3.1,0.06,0.4,H(sk.sg.bg),T.white)}
      continue}
    if(i===porch-1||i===porch+1){// porch sides: open bays (posts + balustrade) on the outer 2 m, wall behind
      const outer=i===porch-1?[f.L-2.0,f.L]:[0,2.0];const inner=i===porch-1?[0,f.L-2.0]:[2.0,f.L];fq(O,f,inner[0],inner[1],fl,eave,0,wallC,TMt('plaster'));
      fq(CUT,f,outer[0],outer[1],fl,fl+0.95,0,wood,TT('klFret'),[0,0.9,0,0.5]);fq(CUT,f,outer[0],outer[1],fl,fl+0.95,0,wood,TT('klFret'),[0,0.9,0,0.5],0,-1);continue}
    // walls with windows (white surrounds, red-brown frames)
    const holes=[];if(f.L>2.2){const nb=Math.max(1,Math.round(f.L/3.4)),bw=f.L/nb;for(let k=0;k<nb;k++){const c=(k+0.5)*bw,w=Math.min(1.15,bw-1.0);if(w<0.6)continue;const ya=fl+0.75,yb=fl+2.65;
      opening(O,f,c-w/2,c+w/2,ya,yb,0.2,{frame:wood,mull:2,tr:yb-0.5,sill:true,rev:white,gl:hf(idx+i*5+k)<0.3?1:0});holes.push([c-w/2,c+w/2,ya,yb]);
      for(const sd of[-1,1])bx(O,f,c+sd*(w/2+0.1),0.03,ya-0.05,0.2,0.06,yb-ya+0.1,white,TMt('marble'));bx(O,f,c,0.04,yb,w+0.4,0.08,0.22,white,TMt('marble'))}}
    wallHoles(O,f,0,f.L,fl,eave,0,holes,wallC,TMt('plaster'));
    for(const s of[0.14,f.L-0.14])if(f.L>1)bx(O,f,s,0.03,fl,0.28,0.06,eave-fl,white,TMt('marble'));// white corner pilasters
    bx(O,f,f.L/2,0.12,eave-0.3,f.L+0.1,0.24,0.3,H('#c0563c'),T.white)}// red frieze band under the eaves (photo)
  skirtRoof(ps,sg,eave+0.05,3.0,2.4,'#b4573d');
  // chimney (photo: red brick, right-hand roof slope)
  {const f=E[porch+2]||E[0];const p=P(f,f.L*0.5,-3.2);O.box(p[0],eave+2.6,p[1],0.55,2.0,0.55,0,H('#b5654a'),RECT[TT('brickw',T.white)]);O.box(p[0],eave+3.65,p[1],0.7,0.12,0.7,0,H('#c87a5a'),RECT[T.white])}
  // courtyard in front: pavers with marble bands (photo), between the chalet and Kolokotroni
  const f=E[porch];const c=f.L/2;const y=ground+0.03;const d0=0,d1=12;
  hq(O,f,c-7,c+7,d0,d1,y,false,H('#8f857c'),TMt('pavers','slabs'));for(let k=0;k<4;k++){const d=d0+0.5+k*3.6;hq(O,f,c-7,c+7,d,d+0.35,y+0.005,false,H('#d9d6cf'),TMt('marble'))}
  for(const sd of[-1,1]){const p=P(f,c+sd*3.7,5.2);const gy2=terr(p[0],p[1]);O.cyl(p[0],gy2,p[1],0.16,0.12,0.5,8,H('#1d1e20'),RECT[T.white],true);O.cyl(p[0],gy2+0.5,p[1],0.07,0.07,3.0,6,H('#1d1e20'),RECT[T.white],false);
    O.box(p[0],gy2+3.75,p[1],0.42,0.55,0.42,0,H('#f3e6c2'),RECT[T.white],1,1);O.cyl(p[0],gy2+4.02,p[1],0.3,0.02,0.3,4,H('#1d1e20'),RECT[T.white],true);addSeg(p[0]-0.2,p[1],p[0]+0.2,p[1],'p')}
  // the café (Hydé) and the doctor: units / plates on the west wing (MAP.pois e4)
  const cat=catalogue();for(const p of poisOf(idx)){const s=cat['p:'+p.id];if(!s)continue;const g=E[p.e];if(!g)continue;
    if(s.kind==='shop'){const s0=Math.max(0.2,p.t*g.L-1.2),s1=Math.min(g.L-0.2,p.t*g.L+1.2);const dc=(s0+s1)/2;patchPoi(p,idx,p.e,g,s0,s1,dc);const q=P(g,dc,0);placed('lm_shop',q[0],q[1],s.n,SRC);regShop(g,s0,s1,s,idx,dc);
      // Hydé hangs its name on a lantern-post board in the courtyard (photo) — sign on a projecting bracket at the wing corner
      const su=signUV('p:'+p.id);if(su){const pp=P(f,c-3.7,5.2);const gy2=terr(pp[0],pp[1]);const g2=FR(P(f,c-3.7-0.7,5.6),P(f,c-3.7+0.7,5.6),sg);fq(O,g2,0,1.4,gy2+2.45,gy2+2.59,0,C1,su.tile,su.uv,1);fq(O,g2,0,1.4,gy2+2.45,gy2+2.59,0,C1,su.tile,su.uv,1,-1);bx(O,g2,0.7,0,gy2+2.4,1.5,0.06,0.25,H(su.sg.bg),T.white)}
      KL.units.push({b:idx,e:p.e,s0:+s0.toFixed(2),s1:+s1.toFixed(2),name:s.n,poi:p.id,x:+q[0].toFixed(1),z:+q[1].toFixed(1)})}}
  KL.chalet={floor:+fl.toFixed(2),eave:+eave.toFixed(2),ground:+ground.toFixed(2)}}

/* ============================== KOLOKOTRONI 11 (photo Commons 0907) ============================== */
function buildK11(B){const {cfg,ps,n,sg,E,front,party,ctx,seed}=B;const gy=B.gy,wallC=H(cfg.wall),lv=cfg.lv;const yAt=k=>k===0?gy:gy+cfg.gfH+(k-1)*cfg.fh;const top=yAt(lv);const corner=new Set(cfg.corner||[]);
  const REC=1.6;// ground floor recessed behind square columns on the street faces
  for(let i=0;i<n;i++){const f=E[i];if(f.L<0.05)continue;const isF=front.has(i);
    if(!isF){fq(O,f,0,f.L,B.base,yAt(1),0,shade(wallC,0.9),TMt('plaster'));continue}
    const g=FR(P(f,0,-REC),P(f,f.L,-REC),sg);const holes=[];for(const u of edgeUnits(f,i,ctx)){const r=unitAt(g,i,u,ctx,yAt(1),false);if(r)holes.push(r)}
    wallHoles(O,g,0,g.L,B.loE[i],yAt(1),0,holes,H('#2a2b2d'),T.white);
    hq(O,f,0,f.L,-REC,0,yAt(1)-0.02,true,H('#f1ece2'),TMt('plaster'));hq(O,f,0,f.L,-REC,0,gy+0.01,false,H('#d8d4cc'),TMt('marbleW','marble'));
    fq(O,f,0,f.L,yAt(1)-0.55,yAt(1),0,H('#f3efe6'),TMt('plaster'));// white slab edge over the arcade (photo)
    if(f.L>2.5){const nc=Math.max(1,Math.round(f.L/3.6));for(let k=0;k<=nc;k++){const s=clamp(k*f.L/nc,0.22,f.L-0.22);bx(O,f,s,-0.22,gy,0.42,0.42,yAt(1)-0.55-gy,H('#e9e3d6'),TMt('plaster'));const p=P(f,s,-0.22);addSeg(p[0]-0.2,p[1],p[0]+0.2,p[1],'p')}}}
  for(let k=1;k<lv;k++){const y0=yAt(k),y1=yAt(k+1);const set=k===lv-1?cfg.setTop:0;const W=set?outline(ps,sg,e=>front.has(e)?-set:0):ps;
    for(let i=0;i<n;i++){const f=FR(W[i],W[(i+1)%n],sg);if(f.L<0.05)continue;const isF=front.has(i);
      if(!isF){if(party[i])fq(O,f,0,f.L,y0,y1,0,shade(wallC,0.9),TMt('plaster'));else sideWindows(f,y0,y1,k,cfg,seed+i*7,shade(wallC,0.95));continue}
      if(corner.has(i)&&!set){// rounded glazed corner bay: floor-to-ceiling glass with slim white mullions, solid band at the slab
        fq(O,f,0,f.L,y0,y0+0.25,0,wallC,TMt('plaster'));fq(O,f,0,f.L,y0+0.25,y1-0.3,-0.05,H('#c9d2d6'),TT('kvGlass'),[0,1,0,1],hf(seed+i+k)<0.4?0.7:0);fq(O,f,0,f.L,y1-0.3,y1,0,wallC,TMt('plaster'));
        for(const s of[0.03,f.L-0.03])bx(O,f,s,-0.02,y0+0.25,0.06,0.08,y1-y0-0.55,H('#f4f1ea'),T.white);continue}
      // ribbon windows between solid parapet bands (photo: strong horizontal bands)
      const holes=[];if(f.L>2.2){const nb=Math.max(1,Math.round(f.L/3.0)),bw=f.L/nb;for(let j=0;j<nb;j++){const c=(j+0.5)*bw,w=Math.min(2.3,bw-0.5);if(w<0.6)continue;const ya=y0+1.0,yb=y1-0.35;
        opening(O,f,c-w/2,c+w/2,ya,yb,0.16,{frame:H('#d8d8d2'),mull:w>1.4?2:1,gl:hf(seed+i*3+j+k*11)<0.3?1:0,shut:[0,0,0.3,0.7][Math.floor(hf(seed*5+i+j+k)*4)],shutCol:H('#cfc8b6')});holes.push([c-w/2,c+w/2,ya,yb])}}
      wallHoles(O,f,0,f.L,y0,y1,0,holes,wallC,TMt('plaster'));bx(O,f,f.L/2,0.08,y0+0.9,f.L+0.04,0.16,0.12,H('#f4f0e6'),TMt('marble'))}
    if(set){// terrace of the set-back top floor: slab ring + railing on the street faces
      for(let i=0;i<n;i++){if(!front.has(i))continue;const f=E[i];if(f.L<0.3)continue;railing(f,0,f.L,y0,'alu',{railCol:'#d0d3d6'},0)}
      const S=ps;polyRoof(O,S,y0,H('#d9d4ca'),TMt('marble'))}}
  const Rf=cfg.setTop?outline(ps,sg,e=>front.has(e)?-cfg.setTop:0):ps;polyRoof(O,Rf,top,H('#d6d2ca'),TMt('flatroof','plaster'));
  for(let i=0;i<n;i++){const f=FR(Rf[i],Rf[(i+1)%n],sg);if(f.L<0.05)continue;fq(O,f,0,f.L,top,top+0.7,0,wallC,TMt('plaster'));hq(O,f,0,f.L,-0.2,0.04,top+0.7,false,MARBLE,TMt('marble'))}
  roofStuff(Rf,top,cfg,seed,wallC)}

function buildOne(fp){const B=prep(fp);if(!B)return false;const v0=O.size()+CUT.size();const st=B.cfg.style;
  if(st==='chalet'){const cat=catalogue();for(const p of poisOf(B.idx)){const s=cat['p:'+p.id];if(!s)continue;if(/skouras/i.test(p.name||'')){B.skKey='p:'+p.id;s.kind='shop';s.bg='#2b2b2d';s.fg='#f2efe8';s.st='serif';s.sign='SkourasMed';s.noUnit=1}}buildChalet(B)}
  else if(st==='k11')buildK11(B);else if(st==='neo')buildNeo(B);else if(st==='pav')buildPav(B);else buildPoly(B);
  const v1=O.size()+CUT.size();KL.tris+=Math.round((v1-v0)/2);KL.built.push('b'+B.idx+' '+B.id);return true}

/* ============================== REGISTER ============================== */
LM.register({id:'kolokotroni',at:AT,build(ctx){const t0=performance.now();CAT=null;
  try{catalogue();repaintSigns()}catch(e){KL.warn.push('catalogue: '+e.message)}
  for(const fp of ctx.footprints){try{if(!buildOne(fp))KL.warn.push('no design for '+(fp.b[11]&&fp.b[11].id))}catch(e){console.error('lm-kolokotroni: building',fp.b[11]&&fp.b[11].id,e);KL.warn.push(String(e&&e.stack||e).slice(0,300))}}
  // every shop bay of MAP.pois on the owned buildings must be drawn (0 missing)
  const drawn=new Set(KL.units.map(u=>u.poi).filter(Boolean));for(const fp of ctx.footprints){const idx=bIdx(fp.b[11]&&fp.b[11].id);for(const p of poisOf(idx))if(p.bay==='shop'&&!drawn.has(p.id)&&!/skouras/i.test(p.name||''))KL.missing.push(p.name+' (b'+idx+' e'+p.e+')')}
  KL.ms=Math.round(performance.now()-t0);KL.tiles=typeof _nextTile!=='undefined'?_nextTile:null}});
})();
