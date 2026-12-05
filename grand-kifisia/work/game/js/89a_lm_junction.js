'use strict';
/* 89a_lm_junction.js — the player's start junction, hand-modelled (owner: bot lm-junction).
   Kassaveti × Levidou × Agiou Dimitriou: AB Vasilopoulos (Levidou 2 / Kassaveti 8), Mythos Plus (Kassaveti 13) and the corner block next to it,
   PAUL (Levidou 4), the NE corner block (Carpo / Desigual / Germanos), "Pyrgos Kifisias" (SE corner: La Pasteria, Zara), Kassaveti 9 and the Kostarelos building.
   Every building keeps its real OSM footprint (1 unit = 1 m). Facade designs: docs/research/lm/junction.md (what is photo-based and what is inferred).
   Public: window.JN (debug info: built buildings, sign list, triangle count). Nothing else is exported. */
(function(){
if(typeof LM==='undefined'||typeof defTile!=='function')return;
const JN=window.JN={built:[],signs:[],shops:[],tris:0,warn:[],version:2};
const H=hexc;
let SHOPSJ=null,BSPEC=null;// data/shops.json (research-shops) and data/buildings_spec.json (research-arch); both optional
try{fetch('data/shops.json').then(r=>r.ok?r.json():null).then(d=>{if(d&&d.shops)SHOPSJ=d.shops}).catch(()=>{});fetch('data/buildings_spec.json').then(r=>r.ok?r.json():null).then(d=>{if(d)BSPEC=d}).catch(()=>{})}catch(e){}
const shopsJ=()=>SHOPSJ||(typeof BDATA!=='undefined'&&BDATA&&BDATA.shops&&BDATA.shops.shops)||null;
/* full shop list of a map building: [edge, t, name, bg, fg, kind, poiIdx, widthM] (b[11].shops is the complete list; b[8] the signed subset) */
const shopsOf=b=>(b[11]&&Array.isArray(b[11].shops)&&b[11].shops.length?b[11].shops:b[8])||[];

/* ============================== BUILDINGS (OSM way ids, as kifisia_map.json buildings[i][11].id) ============================== */
const IDS={ab:'w668312663',nw:'w1075949834',myth:'w1075949835',kost:'w1075949833',k9:'w1075949836',paul:'w1076768357',ne:'w1076768358',pyr:'w1076626153'};
const AT=[[61.7,78.7],[86.0,41.8],[76.0,42.8],[94.4,31.6],[69.2,43.6],[134.5,35.2],[125.8,48.6],[113.4,94.4]];

/* ============================== MATERIAL TILES (registered at script load) ============================== */
const VFLIP=true;// canvas row 0 = v 1 (top of the quad)
const SG_ROWS=6,SG_TILES=5;// 5 sign tiles × 6 bands (each band 240×40 design px, aspect 6:1)
function fitFont(g,txt,w,h,fam,wt){let fs=Math.max(6,Math.floor(h));g.font=wt+' '+fs+'px '+fam;while(fs>5&&g.measureText(txt).width>w){fs-=1;g.font=wt+' '+fs+'px '+fam}return fs}
const FAM_SERIF='Georgia,"Times New Roman",serif',FAM_SANS='"Helvetica Neue",Helvetica,Arial,sans-serif';
function drawBand(g,m,x,y,w,h,sg){g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle=sg.bg;g.fillRect(x,y,w,h);
  const fam=(sg.style==='serif'||sg.style==='script')?FAM_SERIF:FAM_SANS,wt=sg.style==='script'?'italic bold':'bold';const txt=sg.style==='caps'?sg.text.toUpperCase():sg.text;
  g.fillStyle=sg.fg;g.textAlign='center';g.textBaseline='middle';
  if(sg.sub){fitFont(g,txt,w*0.88,h*0.56,fam,wt);g.fillText(txt,x+w/2,y+h*0.40);fitFont(g,sg.sub,w*0.8,h*0.2,FAM_SANS,'bold');g.fillText(sg.sub,x+w/2,y+h*0.82)}
  else{fitFont(g,txt,w*0.88,h*0.64,fam,wt);g.fillText(txt,x+w/2,y+h*0.54)}
  g.strokeStyle='rgba(255,255,255,0.10)';g.lineWidth=1;g.strokeRect(x+1.5,y+1.5,w-3,h-3);g.restore();if(sg.lit!==false){m.fillStyle='#fff';m.fillRect(x,y,w,h)}}
/* band rectangle (design px) → [u0,u1,v0,v1] */
const uvR=(x0,y0,x1,y1)=>VFLIP?[x0/240,x1/240,1-y1/240,1-y0/240]:[x0/240,x1/240,y0/240,y1/240];

// window glass with a hint of the room behind (curtains, ceiling lamp): reflective by day, warm at night
defTile('jGlass',(g,S,m)=>{const gr=g.createLinearGradient(0,0,0,S);gr.addColorStop(0,'#8d8478');gr.addColorStop(0.5,'#6f6558');gr.addColorStop(1,'#4c463e');g.fillStyle=gr;g.fillRect(0,0,S,S);
  g.fillStyle='rgba(240,228,205,0.75)';g.fillRect(0,0,S*0.2,S);g.fillRect(S*0.8,0,S*0.2,S);g.fillStyle='rgba(120,100,80,0.35)';for(let i=0;i<6;i++){g.fillRect(S*0.03*i+3,0,2,S);g.fillRect(S*0.8+S*0.03*i+3,0,2,S)}
  const l=g.createRadialGradient(S*0.5,S*0.12,2,S*0.5,S*0.2,S*0.5);l.addColorStop(0,'rgba(255,236,190,0.9)');l.addColorStop(1,'rgba(255,236,190,0)');g.fillStyle=l;g.fillRect(0,0,S,S);
  m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:1,glassDark:0.55,spec:0.3,shin:110,glowK:1.8});
// generic lit shop interior (shelves, counter, lights); vertex colour tints it per category
defTile('jShop',(g,S,m)=>{g.fillStyle='#e9e2d6';g.fillRect(0,0,S,S);g.fillStyle='#d8cfc0';g.fillRect(0,S*0.72,S,S*0.28);
  const fl=g.createLinearGradient(0,S*0.72,0,S);fl.addColorStop(0,'#b9ab96');fl.addColorStop(1,'#8f8270');g.fillStyle=fl;g.fillRect(0,S*0.72,S,S*0.28);
  const cols=['#7b5a3c','#3c4f6b','#9b3b3b','#c8b48a','#2f2f33','#e6e0d2','#6b7b5a'];for(let r=0;r<4;r++){g.fillStyle='#8a7b66';g.fillRect(8,S*0.16+r*S*0.13,S-16,3);
    for(let i=0;i<22;i++){g.fillStyle=cols[(i*7+r*3)%cols.length];g.fillRect(12+i*10,S*0.16+r*S*0.13-14+((i*5+r)%3)*2,7,14-((i*5+r)%3)*2)}}
  g.fillStyle='#3a3029';g.fillRect(S*0.55,S*0.62,S*0.4,S*0.16);g.fillStyle='#c9b79a';g.fillRect(S*0.55,S*0.6,S*0.4,4);
  for(let i=0;i<5;i++){const l=g.createRadialGradient(S*(0.1+i*0.2),6,1,S*(0.1+i*0.2),10,40);l.addColorStop(0,'rgba(255,248,225,1)');l.addColorStop(1,'rgba(255,248,225,0)');g.fillStyle=l;g.fillRect(0,0,S,S*0.4)}
  m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:0.55,glassDark:0.12,spec:0.2,shin:80,glowK:1.6});
// supermarket interior: white, cool light, gondolas with colourful products, promo banners
defTile('jSuper',(g,S,m)=>{g.fillStyle='#f2f2ef';g.fillRect(0,0,S,S);g.fillStyle='#c9ccce';g.fillRect(0,S*0.78,S,S*0.22);
  g.fillStyle='#d7262d';g.fillRect(0,S*0.08,S,10);g.fillStyle='#0a4ea1';g.fillRect(0,S*0.08+10,S,4);
  const cols=['#d7262d','#f2c230','#3f8f3a','#0a4ea1','#ffffff','#f08a24','#7a3d8f','#e8e0c8'];
  for(let gi=0;gi<4;gi++){const x0=6+gi*60;g.fillStyle='#b7bcc0';g.fillRect(x0,S*0.26,48,S*0.52);for(let r=0;r<5;r++){g.fillStyle='#9aa0a6';g.fillRect(x0,S*0.3+r*S*0.095,48,2);
      for(let i=0;i<8;i++){g.fillStyle=cols[(i*3+r*5+gi)%cols.length];g.fillRect(x0+2+i*5.8,S*0.3+r*S*0.095-11,4.6,11)}}}
  for(let i=0;i<6;i++){g.fillStyle='rgba(255,255,255,0.95)';g.fillRect(i*42+6,S*0.02,30,4)}
  m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:0.5,glassDark:0.08,spec:0.2,shin:80,glowK:1.5});
// PAUL boulangerie window: dark wooden racks with loaves, pastries vitrine, warm light
defTile('jBakery',(g,S,m)=>{const bg=g.createLinearGradient(0,0,0,S);bg.addColorStop(0,'#5a3d26');bg.addColorStop(1,'#2e1f14');g.fillStyle=bg;g.fillRect(0,0,S,S);
  for(let r=0;r<4;r++){const y=S*0.12+r*S*0.13;g.fillStyle='#3a2416';g.fillRect(6,y+18,S-12,4);for(let i=0;i<11;i++){g.fillStyle=['#c98a3d','#b8742c','#d9a55a','#a8652a'][(i+r)%4];g.beginPath();g.ellipse(18+i*20.5,y+12,8.5,(r%2?5:7),0,0,TAU);g.fill();g.fillStyle='rgba(255,235,190,0.35)';g.fillRect(14+i*20.5,y+8,6,2)}}
  g.fillStyle='#e9dfc9';g.fillRect(0,S*0.68,S,S*0.32);g.fillStyle='rgba(255,255,255,0.5)';g.fillRect(0,S*0.68,S,3);
  for(let i=0;i<14;i++){g.fillStyle=['#e7b86a','#8b4a2b','#f0e2c4','#d65a6a','#c99b4f'][i%5];g.beginPath();g.ellipse(10+i*16.5,S*0.8,6,4,0,0,TAU);g.fill()}
  g.fillStyle='#24170f';g.fillRect(0,S*0.88,S,S*0.12);
  const l=g.createRadialGradient(S/2,S*0.05,4,S/2,S*0.2,S*0.7);l.addColorStop(0,'rgba(255,214,150,0.55)');l.addColorStop(1,'rgba(255,214,150,0)');g.fillStyle=l;g.fillRect(0,0,S,S);
  m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:0.55,glassDark:0.1,spec:0.2,shin:80,glowK:1.7});
// Mythos Plus grill hall seen through the arch: brick-paved aisle, white brick wall right, beige tiled counter left, warm spots, "garden in" at the end
defTile('jGrill',(g,S,m)=>{g.fillStyle='#d9b88a';g.fillRect(0,0,S,S);const vx=S*0.62,vy=S*0.52;
  g.fillStyle='#efe9df';g.beginPath();g.moveTo(S,0);g.lineTo(vx+18,vy-26);g.lineTo(vx+18,vy+18);g.lineTo(S,S);g.fill();
  g.strokeStyle='rgba(180,170,160,0.6)';g.lineWidth=1;for(let i=0;i<12;i++){g.beginPath();g.moveTo(S,i*S/12);g.lineTo(vx+18,vy-26+i*44/12);g.stroke()}
  g.fillStyle='#b5683c';g.beginPath();g.moveTo(0,S);g.lineTo(vx-14,vy+18);g.lineTo(vx+18,vy+18);g.lineTo(S,S);g.fill();
  g.strokeStyle='rgba(90,40,20,0.5)';for(let i=0;i<10;i++){const t=i/10;g.beginPath();g.moveTo(0+t*(vx-14),S-t*(S-vy-18));g.lineTo(S-t*(S-vx-18),S-t*(S-vy-18));g.stroke()}
  g.fillStyle='#cdb48c';g.beginPath();g.moveTo(0,S*0.62);g.lineTo(vx-14,vy);g.lineTo(vx-14,vy+18);g.lineTo(0,S*0.9);g.fill();g.fillStyle='#efe2c8';g.beginPath();g.moveTo(0,S*0.6);g.lineTo(vx-14,vy-2);g.lineTo(vx-14,vy);g.lineTo(0,S*0.63);g.fill();
  g.fillStyle='#c9962e';g.beginPath();g.moveTo(0,0);g.lineTo(vx-14,vy-26);g.lineTo(vx+18,vy-26);g.lineTo(S,0);g.fill();
  for(let i=0;i<7;i++){const t=i/7;const x=lerp(S*0.15,vx,t),y=lerp(10,vy-26,t);const l=g.createRadialGradient(x,y,1,x,y,22*(1-t)+6);l.addColorStop(0,'rgba(255,240,200,1)');l.addColorStop(1,'rgba(255,240,200,0)');g.fillStyle=l;g.fillRect(x-30,y-30,60,60)}
  g.fillStyle='#2b241c';g.fillRect(vx-14,vy-26,32,44);g.fillStyle='#ffd23a';g.font='italic bold 9px Georgia';g.textAlign='center';g.fillText('garden in',vx+2,vy-12);
  g.fillStyle='#e8701e';g.fillRect(S*0.08,S*0.4,10,30);g.fillRect(S*0.2,S*0.42,9,26);g.fillStyle='#7a3e1e';g.fillRect(S*0.08+2,S*0.43,6,24);g.fillRect(S*0.2+2,S*0.45,5,20);
  m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:0.5,glassDark:0.1,spec:0.2,shin:80,glowK:1.7});
// room-in-perspective helper for shop interiors: back wall, floor, ceiling with spots (vanishing point vx,vy)
function roomPersp(g,S,wall,floor,ceil,spot){const vx=S*0.5,vy=S*0.5,bw=S*0.36,bh=S*0.3;const x0=vx-bw/2,x1=vx+bw/2,y0=vy-bh/2,y1=vy+bh/2;
  g.fillStyle=ceil;g.beginPath();g.moveTo(0,0);g.lineTo(S,0);g.lineTo(x1,y0);g.lineTo(x0,y0);g.fill();
  g.fillStyle=floor;g.beginPath();g.moveTo(0,S);g.lineTo(S,S);g.lineTo(x1,y1);g.lineTo(x0,y1);g.fill();
  g.fillStyle=shadeHex(wall,0.9);g.beginPath();g.moveTo(0,0);g.lineTo(x0,y0);g.lineTo(x0,y1);g.lineTo(0,S);g.fill();g.beginPath();g.moveTo(S,0);g.lineTo(x1,y0);g.lineTo(x1,y1);g.lineTo(S,S);g.fill();
  g.fillStyle=wall;g.fillRect(x0,y0,bw,bh);
  g.strokeStyle='rgba(0,0,0,0.08)';g.lineWidth=1;for(let i=1;i<8;i++){const t=i/8;g.beginPath();g.moveTo(t*S,S);g.lineTo(x0+t*bw,y1);g.stroke()}
  for(let i=0;i<4;i++){const t=(i+0.5)/4;for(let k=0;k<3;k++){const d=k/3,x=lerp(t*S,x0+t*bw,d),y=lerp(4,y0,d),r=lerp(26,8,d);const l=g.createRadialGradient(x,y,1,x,y,r);l.addColorStop(0,spot);l.addColorStop(1,'rgba(255,240,210,0)');g.fillStyle=l;g.fillRect(x-r,y-r,2*r,2*r)}}
  return{x0,x1,y0,y1,vx,vy}}
function shadeHex(h,k){const n=parseInt(h.slice(1),16);const r=Math.round(((n>>16)&255)*k),gg=Math.round(((n>>8)&255)*k),b=Math.round((n&255)*k);return 'rgb('+r+','+gg+','+b+')'}
// café / restaurant / fast food: warm wood, counter with menu boards at the back, small tables and chairs, pendant lamps
defTile('jCafe',(g,S,m)=>{const R=roomPersp(g,S,'#d9c3a0','#8a5f3c','#e8dccb','rgba(255,226,170,0.95)');
  g.fillStyle='#2b2420';g.fillRect(R.x0+4,R.y0+6,R.x1-R.x0-8,18);g.fillStyle='#f3e7c9';for(let i=0;i<3;i++)g.fillRect(R.x0+8+i*((R.x1-R.x0-16)/3),R.y0+9,(R.x1-R.x0-16)/3-6,12);
  g.fillStyle='#6b4a30';g.fillRect(R.x0-6,R.y1-26,R.x1-R.x0+12,26);g.fillStyle='#c9a77a';g.fillRect(R.x0-8,R.y1-28,R.x1-R.x0+16,4);
  const tb=(x,y,sc)=>{g.fillStyle='#3b2a1e';g.fillRect(x-1.5*sc,y,3*sc,16*sc);g.fillStyle='#e9e2d4';g.beginPath();g.ellipse(x,y,13*sc,3.5*sc,0,0,TAU);g.fill();
    g.fillStyle='#7a5434';for(const d of[-1,1]){g.fillRect(x+d*15*sc-3*sc,y-6*sc,6*sc,20*sc);g.fillRect(x+d*15*sc-5*sc,y+4*sc,10*sc,3*sc)}};
  tb(S*0.2,S*0.72,1.6);tb(S*0.8,S*0.72,1.6);tb(S*0.33,S*0.62,1.1);tb(S*0.67,S*0.62,1.1);
  for(let i=0;i<3;i++){const x=S*(0.25+i*0.25);g.strokeStyle='#222';g.beginPath();g.moveTo(x,0);g.lineTo(x,S*0.12);g.stroke();g.fillStyle='#1d1d1d';g.beginPath();g.moveTo(x-9,S*0.15);g.lineTo(x+9,S*0.15);g.lineTo(x+4,S*0.11);g.lineTo(x-4,S*0.11);g.fill();
    const l=g.createRadialGradient(x,S*0.16,1,x,S*0.18,22);l.addColorStop(0,'rgba(255,214,140,1)');l.addColorStop(1,'rgba(255,214,140,0)');g.fillStyle=l;g.fillRect(x-24,S*0.12,48,40)}
  m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:0.5,glassDark:0.1,spec:0.2,shin:80,glowK:1.7});
// fashion / shoes / cosmetics: pale room, wall shelves with folded stacks, clothes rails, two mannequins in the window
defTile('jFashion',(g,S,m)=>{const R=roomPersp(g,S,'#efebe4','#cfc6b8','#f6f4ef','rgba(255,250,236,1)');const cols=['#1f2a44','#8a2b2b','#d8cfc0','#3b5a3f','#111','#c9a46a','#7d6b8f','#e9e4da'];
  for(let r=0;r<3;r++){g.fillStyle='#b9b1a4';g.fillRect(R.x0+4,R.y0+10+r*20,R.x1-R.x0-8,2);for(let i=0;i<9;i++){g.fillStyle=cols[(i*3+r)%8];g.fillRect(R.x0+7+i*9.3,R.y0+3+r*20,7,7)}}
  for(const sd of[-1,1]){const xa=sd<0?S*0.06:S*0.94,xb=sd<0?R.x0-6:R.x1+6;g.strokeStyle='#9a9a9a';g.lineWidth=2;g.beginPath();g.moveTo(xa,S*0.36);g.lineTo(xb,R.y0+18);g.stroke();
    for(let i=0;i<10;i++){const t=i/10,x=lerp(xa,xb,t),y=lerp(S*0.36,R.y0+18,t),h=lerp(64,22,t),w=lerp(12,4,t);g.fillStyle=cols[(i*5+(sd>0?3:0))%8];g.fillRect(x-w/2,y,w,h)}}
  for(const x of[S*0.36,S*0.64]){g.fillStyle='#e8e0d6';g.beginPath();g.arc(x,S*0.5,7,0,TAU);g.fill();g.fillStyle=x<S/2?'#1f2a44':'#8a2b2b';g.fillRect(x-12,S*0.54,24,40);g.fillStyle='#2b2b2b';g.fillRect(x-8,S*0.66,16,36);g.fillStyle='#8f8f8f';g.fillRect(x-1,S*0.8,2,22);g.fillRect(x-10,S*0.89,20,3)}
  m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:0.55,glassDark:0.1,spec:0.25,shin:90,glowK:1.6});
// phones / electronics / bank / optician: bright white, display tables with devices, wall screens, back counter
defTile('jTech',(g,S,m)=>{const R=roomPersp(g,S,'#f4f6f8','#d9dde0','#fbfcfd','rgba(240,248,255,1)');
  g.fillStyle='#1d2430';for(let i=0;i<3;i++)g.fillRect(R.x0+6+i*((R.x1-R.x0-12)/3),R.y0+8,(R.x1-R.x0-12)/3-5,22);g.fillStyle='#3d7bd9';for(let i=0;i<3;i++)g.fillRect(R.x0+9+i*((R.x1-R.x0-12)/3),R.y0+11,(R.x1-R.x0-12)/3-11,16);
  const tb=(x,y,w,h)=>{g.fillStyle='#e9e5de';g.fillRect(x-w/2,y,w,h);g.fillStyle='#ffffff';g.fillRect(x-w/2-2,y-4,w+4,5);g.fillStyle='#202428';for(let i=0;i<5;i++)g.fillRect(x-w/2+4+i*(w-8)/5,y-7,(w-8)/5-4,4)};
  tb(S*0.25,S*0.72,70,30);tb(S*0.75,S*0.72,70,30);tb(S*0.5,S*0.6,46,18);
  m.fillStyle='#fff';m.fillRect(0,0,S,S)},{glass:0.55,glassDark:0.08,spec:0.25,shin:90,glowK:1.5});
const CAT_TILE=k=>/cafe|restaurant|fast_food|food|ice_cream|bar|pub|bakery|confectionery|pastry|deli|frozen|chocolate|coffee|tea|wine/.test(k||'')?'jCafe'
  :/cloth|shoe|fashion|boutique|bag|jewel|gift|toy|cosmetic|perfum|beauty|watch|lingerie|accessor|sport|interior|houseware|florist|books|stationery/.test(k||'')?'jFashion'
  :/mobile|phone|electronic|computer|bank|optician|travel|money|insurance|hairdress|pharmacy|chemist/.test(k||'')?'jTech':'jShop';
// brand signs (plain text in the shops' colours — no logos): AB fascia, PAUL fascia, Mythos capsule, Mythos round decal, PAUL blade
const BR={ab:uvR(0,0,240,48),paul:uvR(0,48,240,96),myth:uvR(0,96,240,192),decal:uvR(0,192,48,240),blade:uvR(48,192,96,240),neon:uvR(96,192,240,240)};
defTile('jBrand',(g,S,m)=>{
  // AB Vasilopoulos — white fascia, red ΑΒ + navy ΒΑΣΙΛΟΠΟΥΛΟΣ (plain lettering)
  g.fillStyle='#ffffff';g.fillRect(0,0,240,48);g.textBaseline='middle';g.textAlign='left';g.fillStyle='#d7262d';fitFont(g,'ΑΒ',60,34,FAM_SANS,'bold');g.fillText('ΑΒ',14,25);
  g.fillStyle='#0a3d8f';fitFont(g,'ΒΑΣΙΛΟΠΟΥΛΟΣ',150,22,FAM_SANS,'bold');g.fillText('ΒΑΣΙΛΟΠΟΥΛΟΣ',74,26);g.fillStyle='#d7262d';g.fillRect(0,44,240,4);
  // PAUL — dark brown timber, cream/gold serif capitals
  g.fillStyle='#2b1d14';g.fillRect(0,48,240,48);g.strokeStyle='#b89a5a';g.lineWidth=1.2;g.strokeRect(4,52,232,40);g.fillStyle='#e3cf98';g.textAlign='center';fitFont(g,'PAUL',120,27,FAM_SERIF,'bold');g.fillText('PAUL',120,68);
  fitFont(g,'MAISON DE QUALITÉ DEPUIS 1889',150,7,FAM_SERIF,'');g.fillText('MAISON DE QUALITÉ DEPUIS 1889',120,86);
  // Mythos Plus capsule light box (geometry is a stadium shape; the corners of this area are not shown)
  g.fillStyle='#141416';g.fillRect(0,96,240,96);g.fillStyle='#f5b81c';fitFont(g,'mythos',170,44,FAM_SANS,'bold');g.fillText('mythos',120,128);
  g.fillStyle='#ffffff';fitFont(g,'plus',60,22,FAM_SERIF,'italic');g.fillText('plus',132,154);g.fillRect(52,173,22,1.5);g.fillRect(166,173,22,1.5);fitFont(g,'RESTAURANT - GRILL',86,9,FAM_SANS,'bold');g.fillText('RESTAURANT - GRILL',120,174);
  // round navy decal on the terrace screens
  g.fillStyle='#ffffff';g.fillRect(0,192,48,48);g.fillStyle='#1d2a4a';g.beginPath();g.arc(24,216,23,0,TAU);g.fill();g.strokeStyle='#e9e2cf';g.lineWidth=1;g.beginPath();g.arc(24,216,20,0,TAU);g.stroke();
  g.fillStyle='#f5b81c';fitFont(g,'mythos',36,12,FAM_SANS,'bold');g.fillText('mythos',24,213);g.fillStyle='#fff';fitFont(g,'plus',20,7,FAM_SERIF,'italic');g.fillText('plus',26,223);
  // PAUL blade (projecting oval)
  g.fillStyle='#b89a5a';g.fillRect(48,192,48,48);g.fillStyle='#2b1d14';g.beginPath();g.ellipse(72,216,22,22,0,0,TAU);g.fill();g.fillStyle='#e3cf98';fitFont(g,'PAUL',34,13,FAM_SERIF,'bold');g.fillText('PAUL',72,217);
  // "garden in" neon (yellow on dark) — seen at the end of the Mythos aisle
  g.fillStyle='#1c1814';g.fillRect(96,192,144,48);g.fillStyle='#ffd23a';fitFont(g,'garden in',120,26,FAM_SERIF,'italic bold');g.fillText('garden in',168,216);
  m.fillStyle='#fff';m.fillRect(0,0,240,192);m.beginPath();m.arc(24,216,23,0,TAU);m.fill();m.beginPath();m.ellipse(72,216,22,22,0,0,TAU);m.fill();m.fillRect(96,192,144,48)},{spec:0.08,shin:40,glowK:1.6});
// shop fascia signs: SG_TILES tiles × SG_ROWS bands; filled from MAP + data/shops.json when the materials are painted
function signPainter(k){return (g,S,m)=>{const L=collectSigns();for(let r=0;r<SG_ROWS;r++){const sg=L[k*SG_ROWS+r];if(!sg){g.fillStyle='#e8e2d6';g.fillRect(0,r*40,240,40);continue}drawBand(g,m,0,r*40,240,40,sg)}}}
for(let k=0;k<SG_TILES;k++)defTile('jSign'+k,signPainter(k),{spec:0.08,shin:40,glowK:1.5});
// cut-outs: white turned balusters (top half), scalloped awning valance (rows 120-180), glass-screen frame (rows 180-240)
defTile('jBalus',(g,S,m)=>{g.clearRect(0,0,S,S);g.fillStyle='#f2efe7';
  for(let i=0;i<4;i++){const cx=30+i*60;g.beginPath();g.moveTo(cx-9,118);g.lineTo(cx+9,118);g.bezierCurveTo(cx+9,100,cx+4,96,cx+5,88);g.bezierCurveTo(cx+18,70,cx+16,40,cx+5,28);g.lineTo(cx+8,20);g.lineTo(cx+10,4);g.lineTo(cx-10,4);g.lineTo(cx-8,20);g.lineTo(cx-5,28);g.bezierCurveTo(cx-16,40,cx-18,70,cx-5,88);g.bezierCurveTo(cx-4,96,cx-9,100,cx-9,118);g.fill()}
  g.fillStyle='#ffffff';for(let i=0;i<4;i++){g.beginPath();g.moveTo(i*60,120);g.lineTo(i*60+60,120);g.lineTo(i*60+60,150);g.quadraticCurveTo(i*60+30,182,i*60,150);g.fill()}
  g.fillStyle='#ffffff';g.fillRect(0,180,S,4);g.fillRect(0,236,S,4);g.fillStyle='rgba(255,255,255,0.0)'},{cut:true,spec:0.05,shin:20});
// aluminium balcony railing: top and bottom rail, vertical bars every 12 cm (tint carrier: vertex colour decides)
defTile('jRail',(g,S,m)=>{g.clearRect(0,0,S,S);g.fillStyle='#f4f4f4';g.fillRect(0,0,S,16);g.fillRect(0,S-14,S,14);g.fillRect(0,S*0.62,S,6);for(let i=0;i<8;i++)g.fillRect(i*30+12,0,7,S)},{cut:true,spec:0.25,shin:60});
// awning canvas (tint carrier), soft woven texture with seams
defTile('jFabric',(g,S,m)=>{g.fillStyle='#e6e6e6';g.fillRect(0,0,S,S);for(let i=0;i<240;i+=3){g.fillStyle=i%6?'rgba(0,0,0,0.035)':'rgba(255,255,255,0.05)';g.fillRect(0,i,S,1.5);g.fillRect(i,0,1.5,S)}
  g.fillStyle='rgba(0,0,0,0.08)';g.fillRect(0,0,S,3);g.fillRect(S/2,0,2,S)},{spec:0.03,shin:10});

/* ============================== SIGN LIST ============================== */
let _signs=null,_signKey='';
const nmatch=(a,b)=>{a=nrm(a);b=nrm(b);return a===b||(a.length>=8&&b.length>=8&&(a.startsWith(b)||b.startsWith(a)))};
const nrm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9α-ω]/g,'');
const isBrand=n=>/mythos|^paul$|βασιλ[οό]πουλος|vasilopoulos/i.test(n);
function shopSpec(name,x,z){const SJ=shopsJ();if(!SJ)return null;const k=nrm(name);let best=null,bd=80;for(const s of SJ){if(nrm(s.name)!==k&&nrm(s.nameLatin)!==k)continue;const d=s.x!==undefined?Math.hypot(s.x-x,s.z-z):0;if(d<bd){bd=d;best=s}}return best}
function myBuildings(){const o=[];if(typeof MAP==='undefined'||!MAP||!MAP.buildings)return o;const want=new Set(Object.values(IDS));for(const b of MAP.buildings)if(b[11]&&want.has(b[11].id))o.push(b);return o}
function collectSigns(){const bs=myBuildings();const key=bs.length+':'+(shopsJ()?1:0);if(_signs&&_signKey===key)return _signs;_signKey=key;const L=[];
  for(const b of bs){const id=b[11].id;const ps=unp(b[10]);const cx=ps.reduce((s,p)=>s+p[0],0)/ps.length,cz=ps.reduce((s,p)=>s+p[1],0)/ps.length;
    for(const s of shopsOf(b)){const name=s[2];if(isBrand(name))continue;const sp=shopSpec(name,cx,cz);const sgn=sp&&sp.sign||{};let text=sgn.text||name,sub='';
      if(text.indexOf(' — ')>0){const p=text.split(' — ');text=p[0];sub=p[1]}
      L.push({key:id+'|'+name,text,sub,bg:sgn.bgColour||s[3]||'#1d1d1f',fg:sgn.textColour||s[4]||'#ffffff',style:sgn.style||(/restaurant|cafe|bakery|confectionery/.test(s[5])?'serif':'sans'),lit:sgn.lit!==false,spec:sp})}}
  _signs=L;JN.signs=L.map(s=>s.text);return L}
function signUV(key){const L=collectSigns();const i=L.findIndex(s=>s.key===key);if(i<0||i>=SG_ROWS*SG_TILES)return null;const k=Math.floor(i/SG_ROWS),r=i%SG_ROWS;return{tile:T['jSign'+k],uv:uvR(0,r*40,240,r*40+40),sg:L[i]}}

/* ============================== GEOMETRY HELPERS ============================== */
// facade frame on edge a→c: s along the edge, d outward (sg = sign of the polygon area), y up
function FR(a,c,sg){const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz)||1e-6,ux=dx/L,uz=dz/L;return{a,c,L,ux,uz,nx:sg>0?uz:-uz,nz:sg>0?-ux:ux}}
const P=(f,s,d)=>[f.a[0]+f.ux*s+f.nx*d,f.a[1]+f.uz*s+f.nz*d];
let O,CUT;// current opaque / cut-out builders
function fq(B,f,s0,s1,y0,y1,d,col,tile,uv,gl,dir){if(s1-s0<1e-3||y1-y0<1e-3)return;const a=P(f,s0,d),b=P(f,s1,d),k=dir||1;const u=uv||[s0,s1,y0,y1];B.wall(a[0],a[1],b[0],b[1],y0,y0,y1,y1,f.nx*k,f.nz*k,u[0],u[1],u[2],u[3],col,RECT[tile],gl||0)}
function sq(B,f,s,d0,d1,y0,y1,dir,col,tile,gl){if(Math.abs(d1-d0)<1e-3||y1-y0<1e-3)return;const a=P(f,s,d0),b=P(f,s,d1);B.wall(a[0],a[1],b[0],b[1],y0,y0,y1,y1,f.ux*dir,f.uz*dir,d0,d1,y0,y1,col,RECT[tile],gl||0)}
function hq(B,f,s0,s1,d0,d1,y,down,col,tile,gl){if(s1-s0<1e-3||Math.abs(d1-d0)<1e-3)return;const A=P(f,s0,d0),Bp=P(f,s1,d0),C=P(f,s1,d1),D=P(f,s0,d1);B.hq([A[0],y,A[1]],[Bp[0],y,Bp[1]],[C[0],y,C[1]],[D[0],y,D[1]],[A[0],A[1]],[Bp[0],Bp[1]],[C[0],C[1]],[D[0],D[1]],col,RECT[tile],gl||0,!!down)}
function bx(B,f,s,d,y0,ws,wd,h,col,tile,gl){const p=P(f,s,d);B.box(p[0],y0+h/2,p[1],ws,h,wd,Math.atan2(-f.uz,f.ux),col,RECT[tile],1,gl||0)}
// quad / triangle with explicit 3D points, turned to face `want`
function q3(B,a,b,c,d,ua,ub,uc,ud,col,tile,gl,want){const n=B.nrm(a,b,c);if(n[0]*want[0]+n[1]*want[1]+n[2]*want[2]<0)B.quad(d,c,b,a,ud,uc,ub,ua,col,RECT[tile],gl||0);else B.quad(a,b,c,d,ua,ub,uc,ud,col,RECT[tile],gl||0)}
function t3(B,a,b,c,ua,ub,uc,col,tile,gl,want){const n=B.nrm(a,b,c);if(n[0]*want[0]+n[1]*want[1]+n[2]*want[2]<0)B.tri(a,c,b,ua,uc,ub,col,RECT[tile],gl||0);else B.tri(a,b,c,ua,ub,uc,col,RECT[tile],gl||0)}
const V=(f,s,d,y)=>{const p=P(f,s,d);return[p[0],y,p[1]]};
function wallHoles(B,f,S0,S1,Y0,Y1,d,holes,col,tile){holes=holes.filter(h=>h[1]>S0&&h[0]<S1).sort((a,b)=>a[0]-b[0]);let cur=S0;
  for(const h of holes){const h0=Math.max(h[0],cur),h1=Math.min(h[1],S1);if(h1<=h0)continue;if(h0>cur)fq(B,f,cur,h0,Y0,Y1,d,col,tile);if(h[2]>Y0)fq(B,f,h0,h1,Y0,Math.min(h[2],Y1),d,col,tile);if(h[3]<Y1)fq(B,f,h0,h1,Math.max(h[3],Y0),Y1,d,col,tile);cur=h1}
  if(S1>cur)fq(B,f,cur,S1,Y0,Y1,d,col,tile)}
const ALU=H('#d4d6d6'),DARK=H('#1b1c1e'),MARBLE=H('#eeebe4'),C_SILL=H('#e9e6de');
/* recessed opening (window, balcony door or shop glazing). o: {glass, gl, frame, rev(col), revT, mull, tr(transom y), door:[s0,s1], shut(0..1), shutCol, sill, fw} */
function opening(B,f,s0,s1,y0,y1,dep,o){const rev=o.rev||MARBLE,rt=o.revT||TM.plaster,fc=o.frame||ALU,fw=o.fw||0.06;
  sq(B,f,s0,0,-dep,y0,y1,1,shade(rev,0.86),rt);sq(B,f,s1,0,-dep,y0,y1,-1,shade(rev,0.86),rt);hq(B,f,s0,s1,-dep,0,y0,false,o.sillCol||C_SILL,TM.marble);hq(B,f,s0,s1,-dep,0,y1,true,shade(rev,0.7),rt);
  fq(B,f,s0,s1,y0,y1,-dep,o.glassCol||C1,o.glass||T.jGlass,[0,1,0,1],o.gl||0);
  const d=-dep+0.025;fq(B,f,s0,s0+fw,y0,y1,d,fc,T.white);fq(B,f,s1-fw,s1,y0,y1,d,fc,T.white);fq(B,f,s0,s1,y1-fw,y1,d,fc,T.white);fq(B,f,s0,s1,y0,y0+fw*1.4,d,fc,T.white);
  const n=o.mull||1;for(let i=1;i<n;i++){const s=s0+(s1-s0)*i/n;fq(B,f,s-fw/2,s+fw/2,y0,y1,d,fc,T.white)}
  if(o.tr&&o.tr<y1-0.1)fq(B,f,s0,s1,o.tr-fw/2,o.tr+fw/2,d,fc,T.white);
  if(o.door){const [a,b]=o.door;fq(B,f,a-fw,a+fw*0.5,y0,o.tr||y1,d+0.01,fc,T.white);fq(B,f,b-fw*0.5,b+fw,y0,o.tr||y1,d+0.01,fc,T.white);const m=(a+b)/2;bx(B,f,m-0.12,d+0.05,y0+0.9,0.035,0.05,0.9,H('#c0c4c6'),T.white);bx(B,f,m+0.12,d+0.05,y0+0.9,0.035,0.05,0.9,H('#c0c4c6'),T.white)}
  if(o.shut>0){const hh=(y1-y0)*Math.min(1,o.shut);fq(B,f,s0+fw,s1-fw,y1-hh,y1-fw,d+0.02,o.shutCol||H('#d9d3c3'),TM.shutterM)}
  if(o.sill)bx(B,f,(s0+s1)/2,0.05,y0-0.06,s1-s0+0.14,0.1,0.06,C_SILL,TM.marble)}
/* chain/outline offsets: per vertex intersection of the two neighbouring edges' offset lines (offset d per edge, outward positive) */
function outline(ps,sg,dOf){const n=ps.length,E=[];for(let i=0;i<n;i++)E.push(FR(ps[i],ps[(i+1)%n],sg));const out=[];
  for(let j=0;j<n;j++){const e0=E[(j-1+n)%n],e1=E[j],d0=dOf((j-1+n)%n),d1=dOf(j);const p=ps[j];
    const a0=[p[0]+e0.nx*d0,p[1]+e0.nz*d0],a1=[p[0]+e1.nx*d1,p[1]+e1.nz*d1];const cr=e0.ux*e1.uz-e0.uz*e1.ux;
    if(Math.abs(cr)<0.08||(d0===0&&d1===0)){out.push(Math.abs(d0)>Math.abs(d1)?a0:a1);continue}
    const t=((a1[0]-a0[0])*e1.uz-(a1[1]-a0[1])*e1.ux)/cr;const q=[a0[0]+e0.ux*t,a0[1]+e0.uz*t];const lim=3*Math.max(Math.abs(d0),Math.abs(d1))+0.5;
    out.push(Math.hypot(q[0]-p[0],q[1]-p[1])>lim?(Math.abs(d0)>Math.abs(d1)?a0:a1):q)}
  return out}
function polyRoof(B,ps,y,col,tile){const tris=triangulate([ps]);for(const t of tris){let [a,b,c]=t;const cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(cr>0){const q=b;b=c;c=q}
  B.tri([a[0],y,a[1]],[b[0],y,b[1]],[c[0],y,c[1]],[a[0]/1,a[1]/1],[b[0],b[1]],[c[0],c[1]],col,RECT[tile],0,true)}}

/* ============================== SHOPFRONT RENDERERS ============================== */
const CAT_TINT={food:'#ffe2bf',fast_food:'#ffe2bf',restaurant:'#ffdcb4',cafe:'#ffd9b0',ice_cream:'#fff0c8',bakery:'#ffdcae',confectionery:'#ffe6c8',clothes:'#ffffff',shoe_store:'#fff4e8',mobile_phone:'#e4eeff',bank:'#e6eefa',optician:'#eef4ff',hairdresser:'#fff4ec',jewelry:'#fff8e0'};
function fascia(B,f,s0,s1,y0,y1,bg,key,d){const w=s1-s0;d=d||0.07;bx(B,f,(s0+s1)/2,d,y0,w,0.12,y1-y0,H(bg||'#1d1d1f'),T.white);const su=key&&signUV(key);
  if(su){const h=Math.min(y1-y0-0.12,(w-0.2)/6),sw=h*6,c=(s0+s1)/2,yc=(y0+y1)/2;fq(B,f,c-sw/2,c+sw/2,yc-h/2,yc+h/2,d+0.065,C1,su.tile,su.uv,1);return su}return null}
function awning(B,Cb,f,s0,s1,yTop,proj,drop,col,valCol){const c=H(col),y1=yTop-drop;const A=V(f,s0,0.04,yTop),Bv=V(f,s1,0.04,yTop),C=V(f,s1,proj,y1),D=V(f,s0,proj,y1);const up=[f.nx*0.3,1,f.nz*0.3],dn=[-f.nx*0.3,-1,-f.nz*0.3];
  const L=s1-s0;q3(B,A,Bv,C,D,[0,0],[L,0],[L,proj],[0,proj],c,T.jFabric,0,up);q3(B,A,Bv,C,D,[0,0],[L,0],[L,proj],[0,proj],shade(c,0.6),T.jFabric,0,dn);
  // scalloped valance (cut-out band of jBalus rows 120..182)
  const vh=0.26,v=uvR(0,120,240,182);const nU=Math.max(1,Math.round(L/0.5));Cb.wall(C[0],C[2],D[0],D[2],y1-vh,y1-vh,y1,y1,f.nx,f.nz,0,Math.max(1,L/1.4),v[2],v[3],valCol?H(valCol):c,RECT[T.jBalus],0);
  // side cheeks
  t3(B,A,D,[D[0],yTop,D[2]],[0,0],[proj,0],[proj,0.3],shade(c,0.8),T.jFabric,0,[-f.ux,0,-f.uz]);t3(B,Bv,C,[C[0],yTop,C[2]],[0,0],[proj,0],[proj,0.3],shade(c,0.8),T.jFabric,0,[f.ux,0,f.uz])}
function genericShop(f,s0,s1,gy,gfH,shop,id,cfg){const name=shop?shop[2]:'',kind=shop?shop[5]:'';const key=shop?id+'|'+name:null;const su=key?signUV(key):null;const sp=su&&su.sg.spec;
  const top=gy+3.05,w=s1-s0;const tint=H(CAT_TINT[kind]||'#fff6ea');const fr=sp&&sp.shopfront&&sp.shopfront.frameColour?H(sp.shopfront.frameColour):H(cfg.shopFrame||'#3a3b3d');
  const dpos=sp&&sp.shopfront&&sp.shopfront.door||'center';const dw=Math.min(1.1,w*0.35);const dc=dpos==='left'?s0+0.15+dw/2:dpos==='right'?s1-0.15-dw/2:(s0+s1)/2;
  opening(O,f,s0,s1,gy+0.02,top,0.22,{glass:shop?T[CAT_TILE(kind)]:T.jShop,glassCol:shop?tint:H('#9a948a'),gl:shop?1:0,frame:fr,fw:0.07,mull:Math.max(1,Math.round(w/1.8)),tr:gy+2.5,door:[dc-dw/2,dc+dw/2],rev:H(cfg.gfRev||'#e8e4dc'),revT:TM.marbleW});
  if(!shop){fq(O,f,s0+0.07,s1-0.07,gy+0.1,top-0.07,-0.19,H('#cfc9bc'),TM.shutterM);return}
  fascia(O,f,s0+0.02,s1-0.02,top+0.1,gy+3.95,su?su.sg.bg:shop[3],key);
  const aw=sp&&sp.awning;if(aw&&aw.type&&aw.type!=='none'&&aw.colour)awning(O,CUT,f,s0+0.05,s1-0.05,top+0.02,1.35,0.5,aw.colour);
  // tall shop ground floor (~5.5 m on Kassaveti, mythos_01): a mezzanine window band above the fascia
  if(gfH>4.8&&w>1.6){const y0=gy+4.25,y1=gy+gfH-0.35;if(y1-y0>0.5){const nm=Math.max(1,Math.round((w-0.3)/1.25));fq(O,f,s0+0.12,s1-0.12,y0,y1,0.012,C1,T.jGlass,[0,nm,0,1],hf(Math.round(s0*7+gy*3))<0.5?1:0);
    for(let i=0;i<=nm;i++){const s=s0+0.12+(w-0.24)*i/nm;fq(O,f,s-0.035,s+0.035,y0,y1,0.03,fr,T.white)}fq(O,f,s0+0.1,s1-0.1,y0-0.04,y0+0.03,0.03,fr,T.white);fq(O,f,s0+0.1,s1-0.1,y1-0.03,y1+0.04,0.03,fr,T.white);bx(O,f,(s0+s1)/2,0.06,y0-0.1,w-0.1,0.12,0.06,C_SILL,TM.marble)}}
  SHOPFRONTS.push({a:P(f,s0,0),c:P(f,s1,0),nx:f.nx,nz:f.nz,L:w});placed('lm_shop',(P(f,s0,0)[0]+P(f,s1,0)[0])/2,(P(f,s0,0)[1]+P(f,s1,0)[1])/2,name,'lm-junction');regShop(shop,f,s0,s1,dc)}
/* register a drawn shop: move its MAP.pois record onto the drawn unit (so the interiors module puts the door at the drawn door)
   and add it to BLD.shops (runtime sign registry read by tools/data/compare_runtime.py). shop = map bay [edge,t,name,bg,fg,kind,poiIdx,w]. */
function regShop(shop,f,s0,s1,dc,bi){try{const name=shop[2];const c=(s0+s1)/2,cp=P(f,c,0),dp=P(f,dc==null?c:dc,0);let p=null;
  if(Array.isArray(MAP.pois)){p=MAP.pois[shop[6]];if(!p||!nmatch(p.name,name)){p=null;let bd=30;for(const q of MAP.pois){if(!nmatch(q.name,name))continue;const d=Math.hypot((q.fx||q.x)-cp[0],(q.fz||q.z)-cp[1]);if(d<bd){bd=d;p=q}}}}
  const r2=v=>+v.toFixed(2);let old=null;
  if(p){old=[p.fx,p.fz];p.fx=r2(cp[0]);p.fz=r2(cp[1]);p.nx=+f.nx.toFixed(3);p.nz=+f.nz.toFixed(3);p.w=r2(s1-s0);p.door=[r2(dp[0]),r2(dp[1])];p.lm='lm-junction'}
  const rec={name:p&&p.name||name,x:cp[0],z:cp[1],nx:f.nx,nz:f.nz,door:dp,w:s1-s0,b:p?p.b:bi,src:p&&p.src||'lm-junction',id:p&&p.id||'',special:p&&p.special||null,cat:p&&p.cat||shop[5],lm:'lm-junction'};
  if(typeof BLD!=='undefined'&&BLD&&Array.isArray(BLD.shops))BLD.shops.push(rec);JN.shops.push([rec.name,old,[r2(cp[0]),r2(cp[1])],r2(s1-s0)])}catch(e){JN.warn.push('regShop '+(shop&&shop[2])+': '+e.message)}}
/* resolve the ground-floor units of one edge from the map's shop list: [{s0,s1,shop}] */
function units(f,shops,m0,m1){const L=f.L;const U=shops.map(s=>{const w=clamp(s[7]||4,2.4,22);const c=clamp(s[1]*L,m0+w/2,L-m1-w/2);return{c,w,shop:s}}).sort((a,b)=>a.c-b.c);
  for(const u of U){u.s0=u.c-u.w/2;u.s1=u.c+u.w/2}
  for(let i=0;i<U.length-1;i++){const a=U[i],b=U[i+1];if(a.s1>b.s0-0.4){const m=(a.s1+b.s0)/2;a.s1=Math.max(a.s0+1.8,m-0.2);b.s0=Math.min(b.s1-1.8,m+0.2);if(a.s1>b.s0-0.3){b.s0=a.s1+0.3}}}
  return U.filter(u=>u.s1-u.s0>1.2).map(u=>({s0:Math.max(m0,u.s0),s1:Math.min(L-m1,u.s1),shop:u.shop}))}

/* ---------- Mythos Plus (b294 edge 0) — photo-matched to mythos_01 / _02 / _04 (camera solve: docs/research/lm/junction.md "Mythos v3").
   s = metres along b294 edge 0 from its west end; the second room continues on b293 edge 0 (collinear) from s = 6.54.
   A 5.45 m tall street front (the whole row has ~5.5 m ground floors), a 3.0 m semicircular arch ringed with radiating terracotta tiles,
   black steel factory glazing (fixed screen left, door right), capsule light box in front of the fanlight, white brick pier, globe lamps and a
   wall fan; two black drop awnings with scalloped valances; two glass wind-screen enclosures with navy round decals, marble tables,
   cream woven armchairs, patio heaters. Through the glass: a shallow 3-D model of the grill hall (brick aisle, white brick wall, beige
   tiled counter, ochre barrel vault, track spots, "garden in" neon) so the interior has real parallax. */
const MY={gfH:5.45,a0:2.85,a1:5.85,ys:2.64,ring:0.40,door:[4.82,5.85],pier:[6.25,6.54],sign:{s:4.95,w:1.26,h:0.6,y:3.09,d:0.12},
  awL:[2.95,6.85],awR:[6.85,10.1],awTop:5.2,awFront:3.38,proj:2.9,encL:[2.97,3.87,4.77],encR:[6.55,7.65,8.75,9.85],encD:2.9,encH:1.54,
  room2:[0.05,2.95],pier2:[2.95,3.4],split:3.4};
/* painted interior / detail tiles (glow mask everywhere: they are lit rooms at night) */
function brickPaint(g,S,col,jo,rows,cols,stag,vary){g.fillStyle=jo;g.fillRect(0,0,S,S);const bh=S/rows,bw=S/cols;
  for(let r=0;r<rows;r++)for(let c=-1;c<=cols;c++){const x=c*bw+(stag&&r%2?bw/2:0),y=r*bh;const k=1+(((r*7+c*13)%9)-4)*vary;g.fillStyle=shadeHex(col,k);g.fillRect(x+1.2,y+1.2,bw-2.4,bh-2.4)}}
defTile('jRing',(g,S,m)=>{// radiating terracotta tiles of the arch ring: thin tiles side by side along u, full length along v
  g.fillStyle='#e9d9c0';g.fillRect(0,0,S,S);for(let i=0;i<8;i++){const k=1+((i*5)%7-3)*0.022;g.fillStyle=shadeHex('#dc9358',k);g.fillRect(i*30+2,2,26,S-4);g.fillStyle='rgba(255,220,170,0.16)';g.fillRect(i*30+2,2,26,6)}m.fillStyle='#4a4a4a';m.fillRect(0,0,S,S)},{spec:0.06,shin:24,nrm:'brick',nrmK:0.3,glowK:0.6});
defTile('jMyFloor',(g,S,m)=>{brickPaint(g,S,'#a9694a','#7a5240',4,4,false,0.022);m.fillStyle='#fff';m.fillRect(0,0,S,S)},{spec:0.12,shin:40,glowK:0.9});
defTile('jMyWall',(g,S,m)=>{brickPaint(g,S,'#f1ece3','#d8d0c4',10,4,true,0.02);m.fillStyle='#fff';m.fillRect(0,0,S,S)},{spec:0.05,shin:20,glowK:0.9});
defTile('jMyTile',(g,S,m)=>{g.fillStyle='#cdb48c';g.fillRect(0,0,S,S);for(let i=0;i<24;i++){g.fillStyle=shadeHex('#dcc39b',1+((i*7)%5-2)*0.03);g.fillRect(i*10+1,0,8,S)}m.fillStyle='#fff';m.fillRect(0,0,S,S)},{spec:0.15,shin:50,glowK:0.9});
defTile('jMyVault',(g,S,m)=>{brickPaint(g,S,'#efe7d6','#cdbfa8',10,5,true,0.03);g.fillStyle='rgba(255,252,240,0.35)';for(let r=0;r<10;r++)g.fillRect(0,r*S/10+2,S,2);m.fillStyle='#fff';m.fillRect(0,0,S,S)},{spec:0.1,shin:30,glowK:0.9});
defTile('jWBrick',(g,S,m)=>{brickPaint(g,S,'#efebe3','#cbc3b5',12,4,true,0.025);g.fillStyle='rgba(110,100,85,0.12)';for(let i=0;i<16;i++)g.fillRect((i*67)%S,(i*131)%S,3+(i%4)*3,2)},{spec:0.05,shin:16,nrm:'brick',nrmK:0.45});
defTile('jTerra',(g,S,m)=>{brickPaint(g,S,'#b8744f','#94654f',3,3,false,0.025);g.fillStyle='rgba(60,30,20,0.10)';for(let i=0;i<40;i++)g.fillRect((i*53)%S,(i*97)%S,2+(i%3)*2,2+(i%2)*2);m.fillStyle='#6a6a6a';m.fillRect(0,0,S,S)},{spec:0.16,shin:50,glowK:0.55});
defTile('jMyKitchen',(g,S,m)=>{g.fillStyle='#9a9590';g.fillRect(0,0,S,S);g.fillStyle='#b9b4aa';g.fillRect(0,0,S,S*0.55);g.fillStyle='#3a3836';g.fillRect(0,S*0.55,S,6);
  for(let i=0;i<5;i++){g.fillStyle='#d8d6d2';g.fillRect(14+i*46,S*0.62,30,S*0.3)}g.fillStyle='#e8701e';g.fillRect(20,S*0.2,26,S*0.3);g.fillRect(70,S*0.22,22,S*0.28);m.fillStyle='#fff';m.fillRect(0,0,S,S)},{spec:0.2,shin:60,glowK:0.9});
// the second room: warm yellow walls, the big navy emblem and "SOMETHING NEW IS COMING SOON" (plain text, mythos_01 / mythos_16)
defTile('jMy2Back',(g,S,m)=>{g.fillStyle='#f1b431';g.fillRect(0,0,S,S);g.fillStyle='rgba(255,236,170,0.45)';g.fillRect(0,0,S,S*0.25);
  g.fillStyle='#1e2a4d';g.textAlign='center';g.textBaseline='middle';fitFont(g,'SOMETHING NEW',S*0.62,S*0.1,FAM_SANS,'');g.fillText('SOMETHING NEW',S/2,S*0.12);
  g.beginPath();g.arc(S/2,S*0.55,S*0.26,0,TAU);g.fill();g.strokeStyle='#d8c9a0';g.lineWidth=2;g.beginPath();g.arc(S/2,S*0.55,S*0.235,0,TAU);g.stroke();
  g.fillStyle='#e8c25a';fitFont(g,'mythos',S*0.36,S*0.13,FAM_SANS,'bold');g.fillText('mythos',S/2,S*0.52);g.fillStyle='#f4efe2';fitFont(g,'plus',S*0.16,S*0.07,FAM_SERIF,'italic');g.fillText('plus',S*0.53,S*0.61);
  g.fillStyle='#1e2a4d';fitFont(g,'IS COMING SOON',S*0.6,S*0.07,FAM_SANS,'');g.fillText('IS COMING SOON',S/2,S*0.9);m.fillStyle='#fff';m.fillRect(0,0,S,S)},{spec:0.05,shin:20,glowK:1.1});
defTile('jMy2Wall',(g,S,m)=>{g.fillStyle='#efb02e';g.fillRect(0,0,S,S);g.fillStyle='rgba(255,240,190,0.35)';g.fillRect(0,0,S,S*0.3);m.fillStyle='#fff';m.fillRect(0,0,S,S)},{spec:0.05,shin:20,glowK:1.1});
/* flat disc parallel to the facade (both faces): decals, fans, lamps */
function disc(B,f,s,d,y,r,col,tile,uv,gl,n,both){n=n||16;const c=V(f,s,d,y);const pts=[];for(let i=0;i<=n;i++){const a=i/n*TAU;pts.push([Math.cos(a),Math.sin(a)])}
  const U=p=>uv?[uv[0]+(p[0]*0.5+0.5)*(uv[1]-uv[0]),uv[2]+(p[1]*0.5+0.5)*(uv[3]-uv[2])]:[p[0]*r,p[1]*r],cu=U([0,0]);
  for(let i=0;i<n;i++){const p=pts[i],q=pts[i+1];const P1=V(f,s+p[0]*r,d,y+p[1]*r),Q1=V(f,s+q[0]*r,d,y+q[1]*r);t3(B,c,P1,Q1,cu,U(p),U(q),col,tile,gl,[f.nx,0,f.nz]);
    if(both){const Pm=[-p[0],p[1]],Qm=[-q[0],q[1]];t3(B,c,P1,Q1,cu,U(Pm),U(Qm),col,tile,gl,[-f.nx,0,-f.nz])}}}
/* small sphere (globe lamp) from stacked frustums */
function globe(x,y,z,r,col,gl){const K=4;for(let i=0;i<K;i++){const a0=-Math.PI/2+i*Math.PI/K,a1=a0+Math.PI/K;O.cyl(x,y+Math.sin(a0)*r,z,Math.max(0.01,Math.cos(a0)*r),Math.max(0.01,Math.cos(a1)*r),(Math.sin(a1)-Math.sin(a0))*r,10,col,RECT[T.white],i===K-1,gl||0)}}
function wallFan(f,s,y,d0){const BL=H('#17181a');bx(O,f,s,0.06,y-0.05,0.08,0.12,0.1,BL,T.white);bx(O,f,s,0.16,y-0.03,0.04,0.2,0.05,BL,T.white);
  disc(O,f,s,d0||0.3,y,0.26,H('#2b2c2f'),T.white,null,0,14,true);disc(O,f,s,(d0||0.3)+0.01,y,0.2,H('#45474b'),T.white,null,0,14,true);disc(O,f,s,(d0||0.3)+0.02,y,0.07,H('#1c1d1f'),T.white,null,0,8,true)}
function mythosFront(f,gy,gfH,cfg){const L=f.L,top=gy+gfH,SAL=H('#c47b58'),WBR=H('#ece7dd'),BL=H('#141416');
  const a0=MY.a0,a1=MY.a1,r=(a1-a0)/2,cx=(a0+a1)/2,ys=gy+MY.ys,ring=MY.ring,R2=r+ring,dep=0.30,N=16,want=[f.nx,0,f.nz],p0=MY.pier[0];
  // wall: left (to the ring), jambs below the springing (plaster), right strip, white brick pier, spandrel above the ring
  fq(O,f,0,a0-ring,gy,top,0,SAL,TM.plasterW);fq(O,f,a0-ring,a0,gy,ys,0,SAL,TM.plasterW);fq(O,f,a1,a1+ring,gy,ys,0,SAL,TM.plasterW);
  if(p0>a1+ring+0.01)fq(O,f,a1+ring,p0,gy,top,0,SAL,TM.plasterW);
  fq(O,f,p0,L,gy,top,0.035,WBR,T.jWBrick);sq(O,f,p0,0,0.035,gy,top,-1,WBR,T.jWBrick);
  for(let i=0;i<N;i++){const t0=Math.PI-i*Math.PI/N,t1=Math.PI-(i+1)*Math.PI/N;const s0=cx+R2*Math.cos(t0),y0=ys+R2*Math.sin(t0),s1=cx+R2*Math.cos(t1),y1=ys+R2*Math.sin(t1);
    q3(O,V(f,s0,0,y0),V(f,s1,0,y1),V(f,s1,0,top),V(f,s0,0,top),[s0,y0],[s1,y1],[s1,top],[s0,top],SAL,TM.plasterW,0,want);
    const i0=[cx+r*Math.cos(t0),ys+r*Math.sin(t0)],i1=[cx+r*Math.cos(t1),ys+r*Math.sin(t1)];const seg=Math.PI*R2/N;
    q3(O,V(f,i0[0],0.025,i0[1]),V(f,i1[0],0.025,i1[1]),V(f,s1,0.025,y1),V(f,s0,0.025,y0),[i*seg/0.27,0],[(i+1)*seg/0.27,0],[(i+1)*seg/0.27,1],[i*seg/0.27,1],C1,T.jRing,1,want);
    const cm=(t0+t1)/2;q3(O,V(f,i0[0],0.025,i0[1]),V(f,i1[0],0.025,i1[1]),V(f,i1[0],-dep,i1[1]),V(f,i0[0],-dep,i0[1]),[0,0],[seg/0.27,0],[seg/0.27,0.4],[0,0.4],shade(C1,0.86),T.jRing,0,[-Math.cos(cm)*f.ux,-Math.sin(cm),-Math.cos(cm)*f.uz]);
    // ring edge returns (outer lip, 2.5 cm)
    q3(O,V(f,s0,0,y0),V(f,s1,0,y1),V(f,s1,0.025,y1),V(f,s0,0.025,y0),[0,0],[1,0],[1,1],[0,1],shade(H('#d5884e'),0.8),T.white,0,[Math.cos(cm)*f.ux,Math.sin(cm),Math.cos(cm)*f.uz])}
  // reveals below the springing
  sq(O,f,a0,0,-dep,gy,ys,1,shade(SAL,0.86),TM.plasterW);sq(O,f,a1,0,-dep,gy,ys,-1,shade(SAL,0.86),TM.plasterW);
  // black steel factory glazing in the arch plane (open: the hall behind is modelled); fixed screen left, door right, bars run up into the fanlight
  const d=-dep+0.02,bw=0.05;const yTop=s=>ys+Math.sqrt(Math.max(0,r*r-(s-cx)*(s-cx)));
  const vb=(s,yb,w)=>fq(O,f,s-(w||bw)/2,s+(w||bw)/2,yb,yTop(s),d,BL,T.white);
  const cols=[a0+0.03,a0+0.03+(MY.door[0]-a0)/4,a0+0.03+2*(MY.door[0]-a0)/4,a0+0.03+3*(MY.door[0]-a0)/4,MY.door[0],a1-0.03];cols.forEach((s,i)=>vb(s,gy,i===4?0.08:bw));
  for(const y of[gy+0.04,gy+1.0,gy+1.83])fq(O,f,a0,MY.door[0],y-bw/2,y+bw/2,d,BL,T.white);
  for(const y of[gy+1.0,gy+1.83])fq(O,f,MY.door[0]+0.06,a1-0.06,y-0.025,y+0.025,d+0.01,BL,T.white);
  fq(O,f,a0,a1,ys-0.05,ys+0.05,d,BL,T.white);{const fy=ys+0.78,hw=Math.sqrt(Math.max(0,r*r-0.78*0.78));fq(O,f,cx-hw,cx+hw,fy-bw/2,fy+bw/2,d,BL,T.white)}
  for(let i=0;i<N;i++){const t0=Math.PI-i*Math.PI/N,t1=t0-Math.PI/N;q3(O,V(f,cx+r*Math.cos(t0),d,ys+r*Math.sin(t0)),V(f,cx+r*Math.cos(t1),d,ys+r*Math.sin(t1)),V(f,cx+(r-0.07)*Math.cos(t1),d,ys+(r-0.07)*Math.sin(t1)),V(f,cx+(r-0.07)*Math.cos(t0),d,ys+(r-0.07)*Math.sin(t0)),[0,0],[1,0],[1,1],[0,1],BL,T.white,0,want)}
  // door: long steel pull bar on its left leaf edge, kick plate
  bx(O,f,MY.door[0]+0.2,d+0.06,gy+0.3,0.03,0.05,1.9,H('#b9bdc0'),TM.metalL);for(const yy of[gy+0.3,gy+2.18])bx(O,f,MY.door[0]+0.2,d+0.03,yy,0.02,0.06,0.03,H('#b9bdc0'),TM.metalL);
  hq(O,f,a0,a1,-dep,0.03,gy+0.012,false,H('#6e4a36'),TM.marble);
  // doormat
  hq(O,f,MY.door[0]+0.05,MY.door[1]-0.05,0.08,0.68,gy+0.012,false,H('#2a2a2c'),T.white);
  mythosHall(f,gy,cx,r,ys,dep);
  // capsule light box hung in front of the fanlight on two rods (1.26 × 0.6 m)
  const S=MY.sign,cs=S.s,cy=gy+S.y,cw=S.w,ch2=S.h,cr=ch2/2,cd=S.d,uv=BR.myth;const U=(s,y)=>[uv[0]+(s-(cs-cw/2))/cw*(uv[1]-uv[0]),uv[2]+(y-(cy-ch2/2))/ch2*(uv[3]-uv[2])];
  const cap=[];for(let i=0;i<=16;i++){const a=-Math.PI/2+i*Math.PI/16;cap.push([cs+cw/2-cr+Math.cos(a)*cr,cy+Math.sin(a)*cr])}for(let i=0;i<=16;i++){const a=Math.PI/2+i*Math.PI/16;cap.push([cs-cw/2+cr+Math.cos(a)*cr,cy+Math.sin(a)*cr])}
  for(let i=0;i<cap.length;i++){const p=cap[i],q=cap[(i+1)%cap.length];t3(O,V(f,cs,cd,cy),V(f,p[0],cd,p[1]),V(f,q[0],cd,q[1]),U(cs,cy),U(p[0],p[1]),U(q[0],q[1]),C1,T.jBrand,1,want);
    t3(O,V(f,cs,cd-0.1,cy),V(f,p[0],cd-0.1,p[1]),V(f,q[0],cd-0.1,q[1]),[0,0],[0.1,0],[0.1,0.1],BL,T.white,0,[-f.nx,0,-f.nz]);
    q3(O,V(f,p[0],cd,p[1]),V(f,q[0],cd,q[1]),V(f,q[0],cd-0.1,q[1]),V(f,p[0],cd-0.1,p[1]),[0,0],[0.1,0],[0.1,0.1],[0,0.1],BL,T.white,0,[f.ux*((p[0]+q[0])/2-cs),(p[1]+q[1])/2-cy,f.uz*((p[0]+q[0])/2-cs)])}
  for(const o of[-0.42,0.42])bx(O,f,cs+o,cd-0.05,cy+cr,0.018,0.018,Math.max(0.05,yTop(cs+o)-cy-cr),H('#2a2a2a'),T.white);
  // globe lamps (left wall; right of the arch), electrical boxes on the left pier, wall fan on the white pier
  for(const [s,yy] of[[2.18,2.45],[6.36-0.25,2.48]]){const p=P(f,s,0.2);bx(O,f,s,0.08,gy+yy-0.04,0.05,0.16,0.05,BL,T.white);globe(p[0],gy+yy-0.12,p[1],0.13,H('#fff3dc'),1)}
  bx(O,f,1.98,0.04,gy+2.86,0.17,0.08,0.22,H('#e8e6e0'),T.white);bx(O,f,2.24,0.04,gy+2.9,0.15,0.08,0.18,H('#e8e6e0'),T.white);bx(O,f,2.11,0.03,gy+1.2,0.02,0.03,1.66,H('#d8d6d0'),T.white);
  wallFan(f,6.4,gy+2.72,0.28);
  SHOPFRONTS.push({a:P(f,a0,0),c:P(f,a1,0),nx:f.nx,nz:f.nz,L:a1-a0});placed('lm_shop',P(f,cx,0)[0],P(f,cx,0)[1],'Mythos Plus','lm-junction');
  regShop([0,0,'MYTHOS plus',0,0,'food',5],f,0,L,(MY.door[0]+MY.door[1])/2);
  JN.mythos={a:P(f,0,0),c:P(f,L,0),v:3}}
/* the grill hall behind the arch glazing (inside the footprint, behind the collision line): 7 m of it, modelled so the view through the glass has depth */
function mythosHall(f,gy,cx,r,ys,dep){const D0=-dep-0.01,D1=-7.5,sL=0.25,sR=MY.pier[0]-0.05,yC=gy+3.55,yV=gy+4.75,K=0.82;
  const c=v=>shade(C1,v);
  hq(O,f,sL,sR,D1,D0,gy+0.01,false,c(K),T.jMyFloor,1);
  // right: white painted brick wall; left: kitchen wall behind the counter
  sq(O,f,sR,D1,D0,gy,yC,-1,c(K),T.jMyWall,1);sq(O,f,sL,D1,D0,gy,yC,1,c(K*0.95),T.jMyKitchen,1);
  // barrel vault (ochre tiles) over the aisle: 8 facets between the side walls
  const NV=8,w=sR-sL,ccx=(sL+sR)/2;for(let i=0;i<NV;i++){const a0=Math.PI-i*Math.PI/NV,a1=a0-Math.PI/NV;const s0=ccx+Math.cos(a0)*w/2,s1=ccx+Math.cos(a1)*w/2,y0=yC+Math.sin(a0)*(yV-yC),y1=yC+Math.sin(a1)*(yV-yC);
    q3(O,V(f,s0,D0,y0),V(f,s1,D0,y1),V(f,s1,D1,y1),V(f,s0,D1,y0),[s0,0],[s1,0],[s1,-D1],[s0,-D1],c(K),T.jMyVault,1,[-Math.cos((a0+a1)/2)*f.ux,-Math.sin((a0+a1)/2),-Math.cos((a0+a1)/2)*f.uz])}
  // back wall: dark portal with the "garden in" neon and greenery
  fq(O,f,sL,sR,gy,yV,D1,c(0.55),T.jMyWall,null,1,1);fq(O,f,ccx-1.2,ccx+1.2,gy,gy+2.6,D1+0.02,H('#2a221c'),T.white,null,0,1);
  fq(O,f,ccx-0.75,ccx+0.75,gy+1.9,gy+2.4,D1+0.04,C1,T.jBrand,BR.neon,1,1);
  for(let i=0;i<9;i++){const s=ccx-1.1+i*0.275;bx(O,f,s,D1+0.12,gy+2.4+((i*7)%3)*0.08,0.26,0.16,0.22,H('#3f6b34'),T.hedge,0)}
  // L-shaped beige tiled counter on the left (cream stone top), two gyro spits glowing at the street end
  const cL=sL+0.05,cR=sL+0.85;bx(O,f,(cL+cR)/2,-4.0,gy,cR-cL,5.6,1.06,c(0.95),T.jMyTile,1);bx(O,f,(cL+cR)/2+0.03,-4.0,gy+1.06,cR-cL+0.12,5.7,0.05,H('#efe6d2'),TM.marble,0);
  bx(O,f,cL+0.9,-1.35,gy,1.0,0.6,1.06,c(0.95),T.jMyTile,1);bx(O,f,cL+0.9,-1.35,gy+1.06,1.1,0.7,0.05,H('#efe6d2'),TM.marble,0);
  for(const ss of[0.75,1.15]){const p=P(f,sL+ss,-1.9);O.cyl(p[0],gy+1.1,p[1],0.13,0.11,0.55,8,H('#9a4a22'),RECT[T.white],true,1);O.cyl(p[0],gy+1.0,p[1],0.02,0.02,0.85,4,H('#8a8c8e'),RECT[T.white],false)}
  // track lights along the vault (bright dots) and two pendant lamps
  for(let k=0;k<6;k++)for(const ss of[ccx-0.9,ccx+0.9]){const dd=-0.9-k*1.1;bx(O,f,ss,dd,yC+0.55,0.08,0.08,0.06,H('#fff6dc'),T.white,1)}
  for(let k=0;k<5;k++){const dd=-1.2-k*1.15,ss=sL+1.05;const p=P(f,ss,dd);const yb=gy+2.8;const t=(ccx-ss)/(w/2),yv=yC+(yV-yC)*Math.sqrt(Math.max(0,1-t*t))-0.05;
    O.cyl(p[0],yb,p[1],0.17,0.06,0.24,10,H('#3b2c22'),RECT[T.white],true,0);O.cyl(p[0],yb-0.012,p[1],0.14,0.14,0.012,10,H('#fff2d2'),RECT[T.white],true,1);O.cyl(p[0],yb+0.24,p[1],0.006,0.006,Math.max(0.05,yv-yb-0.24),3,H('#111111'),RECT[T.white],false)}
  // two tables in the middle of the hall (the aisle from the door runs along the white wall)
  for(const dd of[-3.0,-5.0]){const p=P(f,3.1,dd);O.cyl(p[0],gy,p[1],0.04,0.04,0.74,6,H('#222'),RECT[T.white],false);O.cyl(p[0],gy+0.74,p[1],0.3,0.3,0.03,12,H('#efece6'),RECT[TM.marble],true);
    for(const o of[-0.5,0.5])chair(f,3.1+o,dd,gy,o>0?-1:1,0)}}
/* cream woven bistro armchair: seat, curved back + arms (U of boxes), thin legs. face: +1 = looks toward +s, -1 = -s; dface (0/±1) turns it toward ±d */
function chair(f,s,d,gy,face,dface){const C=H('#d6c49c'),Cd=H('#b8a47c');const k=dface||face||1,alongD=!!dface;
  const box=(a,b,y0,wa,wb,h,col)=>{if(alongD)bx(O,f,s+b,d+a,y0,wb,wa,h,col,T.white);else bx(O,f,s+a,d+b,y0,wa,wb,h,col,T.white)};
  box(0,0,gy+0.43,0.46,0.46,0.06,C);box(-k*0.21,0,gy+0.46,0.06,0.48,0.42,Cd);for(const o of[-0.21,0.21])box(-k*0.04,o,gy+0.49,0.38,0.05,0.2,C);
  for(const a of[[-0.19,-0.19],[0.19,-0.19],[-0.19,0.19],[0.19,0.19]])box(a[0],a[1],gy,0.035,0.035,0.43,Cd)}
/* black drop awning with scalloped valance (both faces), front tube */
function mythAwning(f,s0,s1,gy,dy){const c=H('#101012'),yT=gy+MY.awTop,yF=gy+MY.awFront-(dy||0),pr=MY.proj,L=s1-s0;const A=V(f,s0,0.03,yT),Bv=V(f,s1,0.03,yT),C=V(f,s1,pr,yF),D=V(f,s0,pr,yF);
  const sl=Math.hypot(pr,yT-yF);q3(O,A,Bv,C,D,[0,0],[L,0],[L,sl],[0,sl],c,T.jFabric,0,[f.nx*0.5,1,f.nz*0.5]);q3(O,A,Bv,C,D,[0,0],[L,0],[L,sl],[0,sl],shade(c,0.7),T.jFabric,0,[-f.nx*0.5,-1,-f.nz*0.5]);
  const vh=0.24,v=uvR(0,120,240,182);for(const k of[1,-1])CUT.wall(k>0?C[0]:D[0],k>0?C[2]:D[2],k>0?D[0]:C[0],k>0?D[2]:C[2],yF-vh,yF-vh,yF,yF,f.nx*k,f.nz*k,0,L/1.3,v[2],v[3],c,RECT[T.jBalus],0);
  bx(O,f,(s0+s1)/2,pr,yF-0.03,L,0.05,0.05,c,T.white);for(const s of[s0+0.05,s1-0.05]){const a=V(f,s,0.05,yT-0.35),b=V(f,s,pr-0.1,yF+0.05);O.quad(a,[a[0],a[1]+0.04,a[2]],[b[0],b[1]+0.04,b[2]],b,[0,0],[1,0],[1,1],[0,1],H('#1a1a1c'),RECT[T.white],0)}}
/* (mapctl QA-gate r1, 2026-12-05: left wind-screen enclosure now ends at the door's left edge, s 4.77, as in mythos_01 — the walkway in front of
   the door is open from the street; it used to cover half the door and box in the exit spot. Tables/heater/decal moved inside it.)
   Mythos terrace: awnings, posts with fairy lights, two glass wind-screen enclosures with decals, tables, armchairs, heaters, menu */
function mythosTerrace(f,gy){const BL=H('#141416'),BEAD=H('#e8a040'),ed=MY.encD,eh=MY.encH;
  mythAwning(f,MY.awL[0],MY.awL[1],gy);mythAwning(f,MY.awR[0]+0.02,MY.awR[1],gy,0.35);
  // terracotta tile paving of the terrace (mythos_01/02: the same warm tiles from the shopfront to the enclosure line)
  hq(O,f,0,MY.awR[1]+0.3,0.0,3.7,gy+0.018,false,H('#ffffff'),T.jTerra,1);
  // seasonal light garlands (mythos_01, December): a dense cluster round the left awning post and a thick garland draped from the middle post
  // down to the right enclosure's front (warm white bulbs, emissive)
  {const G=(a,b,n,rad,turns)=>{for(let k=0;k<n;k++){const t=k/(n-1),an=t*turns*TAU,s=lerp(a[0],b[0],t),dd=lerp(a[1],b[1],t),y=lerp(a[2],b[2],t);
      bx(O,f,s+Math.cos(an)*rad,dd+Math.sin(an)*rad,y,0.03,0.03,0.03,BEAD,T.white,1);bx(O,f,s+Math.cos(an+2.1)*rad*0.7,dd+Math.sin(an+2.1)*rad*0.7,y+0.02,0.026,0.026,0.026,shade(BEAD,0.9),T.white,1)}};
    G([MY.awL[0]+0.05,MY.proj,gy+MY.awFront-0.25],[MY.awL[0]+0.4,MY.proj-0.1,gy+MY.awFront-1.1],70,0.16,9);
    G([MY.awR[0]+0.25,MY.proj,gy+MY.awFront-0.3],[MY.encR[1]+0.6,MY.encD+0.02,gy+0.05],160,0.13,26)}
  for(const [s,ph] of[[MY.awL[0],MY.awFront],[MY.awL[1],MY.awFront],[MY.awR[1],MY.awFront-0.35]]){bx(O,f,s,MY.proj,gy,0.05,0.05,ph-0.05,BL,T.white);const p=P(f,s,MY.proj);addBoxC(p[0],p[1],0.06,'p');
    for(let k=0;k<Math.floor((ph-0.65)/0.062);k++){const a=k*0.9,y=gy+0.5+k*0.062;bx(O,f,s+Math.cos(a)*0.05,MY.proj+Math.sin(a)*0.05,y,0.022,0.022,0.022,BEAD,T.white,1)}}
  // a string of lights along the left awning's front edge (sagging between the posts)
  for(let i=0;i<=40;i++){const t=i/40,s=lerp(MY.awL[0],MY.awR[1],t),sag=0.12*Math.sin(((s-MY.awL[0])/(MY.awL[1]-MY.awL[0]))%1*Math.PI);bx(O,f,s,MY.proj+0.04,gy+MY.awFront-(s>MY.awR[0]?0.35:0)-0.28-Math.abs(sag),0.022,0.022,0.022,BEAD,T.white,1)}
  const encl=[MY.encL,MY.encR];for(const P0 of encl){const s0=P0[0],s1=P0[P0.length-1];
    for(const s of P0)bx(O,f,s,ed,gy,0.045,0.045,eh,BL,T.white);for(const s of[s0,s1])for(const dd of[0.75,1.82])bx(O,f,s,dd,gy,0.04,0.04,eh,BL,T.white);
    for(const y of[gy,gy+0.71,gy+eh-0.04])bx(O,f,(s0+s1)/2,ed,y,s1-s0,0.04,0.04,BL,T.white);
    for(const s of[s0,s1])for(const y of[gy,gy+0.71,gy+eh-0.04])bx(O,f,s,(ed+0.75)/2,y,0.04,ed-0.75,0.04,BL,T.white);
    // glass: faint cut-out frame tile so the panes read as glass edges
    const a=P(f,s0,ed),b=P(f,s1,ed);addSeg(a[0],a[1],b[0],b[1],'f');for(const s of[s0,s1]){const p=P(f,s,ed),q=P(f,s,0.75);addSeg(p[0],p[1],q[0],q[1],'f')}}
  // round navy decals on the front glass (both faces)
  for(const s of[4.12,8.2])disc(O,f,s,ed+0.012,gy+1.12,0.27,C1,T.jBrand,[BR.decal[0]+0.002,BR.decal[1]-0.002,BR.decal[2]+0.002,BR.decal[3]-0.002],1,18,true);
  // marble tables with cream armchairs (2 in the left enclosure, 3 in the right)
  const tables=[[3.5,1.3],[4.12,2.25],[7.1,1.25],[8.2,2.15],[9.3,1.25]];for(const [ts,td] of tables){const p=P(f,ts,td);O.cyl(p[0],gy,p[1],0.18,0.04,0.04,8,H('#1e1e1e'),RECT[T.white],true);O.cyl(p[0],gy+0.04,p[1],0.035,0.035,0.7,6,H('#1e1e1e'),RECT[T.white],false);
    O.cyl(p[0],gy+0.74,p[1],0.32,0.32,0.03,14,H('#f1eee8'),RECT[TM.marble],true);for(const o of[-0.55,0.55])chair(f,ts+o,td,gy,o>0?-1:1,0)}
  // patio heaters (stainless, dark burner head, reflector)
  for(const [hs,hd] of[[4.45,1.05],[7.03,2.35]]){const p=P(f,hs,hd),M=H('#9a9ea1');O.cyl(p[0],gy,p[1],0.24,0.22,0.08,12,M,RECT[TM.metalL],true);O.cyl(p[0],gy+0.08,p[1],0.12,0.1,0.32,10,shade(M,0.9),RECT[TM.metalL],true);
    O.cyl(p[0],gy+0.4,p[1],0.035,0.035,1.55,6,M,RECT[TM.metalL],false);O.cyl(p[0],gy+1.95,p[1],0.1,0.1,0.3,10,H('#2a2a2c'),RECT[TM.metalL],false);O.cyl(p[0],gy+2.25,p[1],0.12,0.42,0.1,16,M,RECT[TM.metalL],true);O.cyl(p[0],gy+2.35,p[1],0.06,0.03,0.08,8,M,RECT[TM.metalL],true)}
  // the menu clipped to the right enclosure (two A4 sheets in a frame)
  fq(O,f,9.0,9.62,gy+0.32,gy+1.15,ed+0.03,H('#1a1a1a'),T.white);fq(O,f,9.03,9.3,gy+0.6,gy+1.1,ed+0.035,H('#f4f1e8'),T.white);fq(O,f,9.32,9.59,gy+0.6,gy+1.1,ed+0.035,H('#f4f1e8'),T.white)}
/* Mythos Plus second room (b293 edge 0, s 0.05..2.95 of that edge): black steel glazing, yellow room with the navy emblem, white brick pier to the right */
function mythos2(f,s0,s1,gy,gfH){const BL=H('#141416'),SAL=H('#c47b58'),WBR=H('#ece7dd'),top=gy+gfH,yG=gy+4.4,D=-3.6,K=0.85;
  // room box (lit at night)
  hq(O,f,s0,s1,D,-0.02,gy+0.01,false,H('#c8a27a'),TM.wood,0);sq(O,f,s0+0.01,D,-0.02,gy,yG,1,shade(C1,K),T.jMy2Wall,1);sq(O,f,s1-0.01,D,-0.02,gy,yG,-1,shade(C1,K),T.jMy2Wall,1);
  fq(O,f,s0,s1,gy,yG,D,shade(C1,K),T.jMy2Back,[0,1,0,1],1,1);hq(O,f,s0,s1,D,-0.02,yG,true,H('#1d1d1f'),T.white,0);
  for(const ss of[s0+0.6,(s0+s1)/2,s1-0.6])bx(O,f,ss,-1.6,yG-0.08,0.07,0.07,0.06,H('#fff4da'),T.white,1);
  for(const [ts,td] of[[s0+0.75,-1.5],[s1-0.8,-2.5]]){const p=P(f,ts,td);O.cyl(p[0],gy,p[1],0.04,0.04,0.74,6,H('#222'),RECT[T.white],false);O.cyl(p[0],gy+0.74,p[1],0.3,0.3,0.03,12,H('#efece6'),RECT[TM.marble],true);chair(f,ts,td-0.55,gy,0,1);chair(f,ts,td+0.55,gy,0,-1)}
  // glazing frame: verticals, transom at 3.07 m, bottom rail; plaster above the glass
  const d=-0.02;for(const s of[s0,s0+(s1-s0)/3,s0+2*(s1-s0)/3,s1])fq(O,f,s-0.03,s+0.03,gy,yG,d+0.01,BL,T.white);for(const y of[gy+0.05,gy+3.07,yG-0.03])fq(O,f,s0,s1,y-0.03,y+0.03,d+0.01,BL,T.white);
  fq(O,f,s0-0.05,s1,yG,top,0,SAL,TM.plasterW);hq(O,f,s0,s1,d,0,yG,true,shade(SAL,0.8),TM.plasterW);
  // white brick pier (2.95..3.4) with the second wall fan
  fq(O,f,MY.pier2[0],MY.pier2[1],gy,top,0.035,WBR,T.jWBrick);sq(O,f,MY.pier2[0],0,0.035,gy,top,-1,WBR,T.jWBrick);sq(O,f,MY.pier2[1],0,0.035,gy,top,1,WBR,T.jWBrick);
  wallFan(f,(MY.pier2[0]+MY.pier2[1])/2,gy+3.1,0.3);
  placed('lm_shop',P(f,(s0+s1)/2,0)[0],P(f,(s0+s1)/2,0)[1],'Mythos Plus (2nd room)','lm-junction')}

/* ---------- PAUL (b434 edge 3): dark-brown painted timber shopfront, stall risers, small-paned upper lights, serif fascia, brass lanterns, blade sign,
   dark awning, bistro terrace with woven chairs and planters (brand-typical; this branch is not photo-verified — see junction.md) */
function paulFront(f,s0,s1,gy,cfg){const TB=H('#2b1d14'),GOLD=H('#b89a5a'),top=gy+3.08,w=s1-s0,nb=3,bw=(w-0.3*(nb+1))/nb;const holes=[];
  for(let i=0;i<nb;i++){const a=s0+0.3+i*(bw+0.3),b=a+bw;const isDoor=i===1;const y0=isDoor?gy+0.02:gy+0.58;holes.push([a,b,y0,top]);
    opening(O,f,a,b,y0,top,0.16,{glass:isDoor?T.jShop:T.jBakery,glassCol:isDoor?H('#ffdcae'):C1,gl:1,frame:TB,fw:0.08,mull:isDoor?2:3,tr:gy+2.42,rev:TB,revT:TM.wood,door:isDoor?[a+0.1,b-0.1]:null,sillCol:TB});
    // small panes in the upper lights
    for(let k=1;k<6;k++){const s=a+(b-a)*k/6;fq(O,f,s-0.02,s+0.02,gy+2.42,top,-0.135,TB,T.white)}
    if(!isDoor){fq(O,f,a,b,gy+0.02,y0,0.0,TB,TM.wood);fq(O,f,a+0.12,b-0.12,gy+0.12,y0-0.1,0.03,shade(TB,1.25),TM.wood);bx(O,f,(a+b)/2,0.05,y0-0.02,b-a+0.06,0.12,0.05,TB,TM.wood)}}
  // timber pilasters + plinth
  for(let i=0;i<=nb;i++){const a=s0+i*(bw+0.3);fq(O,f,a,a+0.3,gy,top+0.1,0.06,TB,TM.wood);sq(O,f,a,0,0.06,gy,top+0.1,-1,TB,TM.wood);sq(O,f,a+0.3,0,0.06,gy,top+0.1,1,TB,TM.wood);bx(O,f,a+0.15,0.07,top-0.05,0.36,0.14,0.16,GOLD,T.white);
    // brass lantern on each pilaster (warm glow)
    if(i>0&&i<nb){bx(O,f,a+0.15,0.22,gy+2.35,0.2,0.2,0.34,H('#ffd79a'),T.white,1);bx(O,f,a+0.15,0.22,gy+2.68,0.26,0.26,0.05,GOLD,T.white);bx(O,f,a+0.15,0.12,gy+2.45,0.04,0.2,0.04,GOLD,T.white)}}
  wallHoles(O,f,s0,s1,gy,top+0.1,0,holes.map(h=>[h[0]-0.001,h[1]+0.001,h[2],h[3]]),TB,TM.wood);
  // fascia: dark timber with gold mouldings and the PAUL lettering
  const fy0=top+0.1,fy1=gy+4.0;bx(O,f,(s0+s1)/2,0.08,fy0,w,0.16,fy1-fy0,TB,TM.wood);bx(O,f,(s0+s1)/2,0.09,fy1-0.02,w+0.1,0.2,0.08,GOLD,T.white);bx(O,f,(s0+s1)/2,0.09,fy0-0.03,w+0.06,0.18,0.05,GOLD,T.white);
  const sh=0.72,sw=sh*5;fq(O,f,(s0+s1)/2-sw/2,(s0+s1)/2+sw/2,(fy0+fy1)/2-sh/2,(fy0+fy1)/2+sh/2,0.165,C1,T.jBrand,BR.paul,1);
  // projecting blade sign at the left end of the fascia (both faces)
  const bp=P(f,s0+0.15,0.6);const bs={a:P(f,s0+0.15,0.25),c:P(f,s0+0.15,0.95)};O.wall(bs.a[0],bs.a[1],bs.c[0],bs.c[1],gy+3.0,gy+3.0,gy+3.7,gy+3.7,f.ux,f.uz,BR.blade[0],BR.blade[1],BR.blade[2],BR.blade[3],C1,RECT[T.jBrand],1);
  O.wall(bs.c[0],bs.c[1],bs.a[0],bs.a[1],gy+3.0,gy+3.0,gy+3.7,gy+3.7,-f.ux,-f.uz,BR.blade[0],BR.blade[1],BR.blade[2],BR.blade[3],C1,RECT[T.jBrand],1);bx(O,f,s0+0.15,0.55,gy+3.72,0.04,0.9,0.04,GOLD,T.white);
  awning(O,CUT,f,s0+0.1,s1-0.1,gy+3.05,1.5,0.45,'#2b1d14','#2b1d14');
  // terrace: bistro tables, woven chairs, planters at both ends
  for(let i=0;i<6;i++){const ts=s0+0.9+i*(w-1.8)/5,td=2.3;const p=P(f,ts,td);O.cyl(p[0],gy,p[1],0.04,0.04,0.72,6,H('#1f1f1f'),RECT[T.white],false);O.cyl(p[0],gy+0.72,p[1],0.3,0.3,0.03,12,H('#2a2421'),RECT[TM.marble],true);chair(f,ts,td-0.55,gy,0,1);chair(f,ts,td+0.55,gy,0,-1)}
  for(const s of[s0+0.25,s1-0.25]){bx(O,f,s,1.1,gy,0.5,0.5,0.55,H('#2b2622'),TM.wood);const p=P(f,s,1.1);O.cyl(p[0],gy+0.55,p[1],0.3,0.22,0.55,8,H('#4f6b3a'),RECT[T.hedge],true)}
  SHOPFRONTS.push({a:P(f,s0,0),c:P(f,s1,0),nx:f.nx,nz:f.nz,L:w});placed('lm_shop',P(f,(s0+s1)/2,0)[0],P(f,(s0+s1)/2,0)[1],'PAUL','lm-junction');regShop([0,0,'PAUL',0,0,'bakery',1],f,s0,s1,s0+0.3+(bw+0.3)+bw/2)}

/* ---------- AB Vasilopoulos (b30 edges 2 + 3): full-height supermarket glazing on slim aluminium mullions, automatic sliding entrance,
   white fascia band with the plain-text name (colours: see junction.md) */
function abFront(f,s0,s1,gy,cfg,entrance){const top=gy+3.15,w=s1-s0;const AL=H('#9ea3a7');
  opening(O,f,s0,s1,gy+0.02,top,0.2,{glass:T.jSuper,gl:1,frame:AL,fw:0.07,mull:Math.max(1,Math.round(w/1.55)),tr:gy+2.6,rev:H('#e9e6df'),revT:TM.marbleW,door:entrance!=null?[entrance-1.2,entrance+1.2]:null});
  fq(O,f,s0+0.07,s1-0.07,gy+0.02,gy+0.5,-0.17,H('#d4d0c8'),TM.marbleW);
  bx(O,f,(s0+s1)/2,0.08,top+0.08,w,0.16,gy+4.15-top-0.08,H('#ffffff'),T.white);bx(O,f,(s0+s1)/2,0.09,gy+4.15-0.12,w,0.18,0.12,H('#d7262d'),T.white,1);
  const sh=Math.min(0.85,(w-0.4)/5),sw=sh*5,c=entrance!=null?clamp(entrance,s0+sw/2+0.1,s1-sw/2-0.1):(s0+s1)/2;fq(O,f,c-sw/2,c+sw/2,top+0.12,top+0.12+sh,0.175,C1,T.jBrand,BR.ab,1);
  if(entrance!=null){// sliding-door canopy and mat
    bx(O,f,entrance,0.6,top-0.05,2.8,1.2,0.12,H('#e9e9e6'),T.white);hq(O,f,entrance-1.2,entrance+1.2,0.05,1.2,gy+0.02,false,H('#3a3c3e'),TM.asph)}
  SHOPFRONTS.push({a:P(f,s0,0),c:P(f,s1,0),nx:f.nx,nz:f.nz,L:w});placed('lm_shop',P(f,(s0+s1)/2,0)[0],P(f,(s0+s1)/2,0)[1],'AB Vasilopoulos','lm-junction');if(entrance!=null)regShop([0,0,'ΑΒ ΒΑΣΙΛΟΠΟΥΛΟΣ',0,0,'super',2],f,s0,s1,entrance)}
/* unnamed glazed unit with frosted window film (no tenant claimed): the corner remainder of b30 edge 2 beyond the AB map bay */
function filmUnit(f,s0,s1,gy){const top=gy+3.15,w=s1-s0;if(w<1)return;const AL=H('#9ea3a7');
  opening(O,f,s0,s1,gy+0.02,top,0.2,{glass:T.jShop,glassCol:H('#e9e6de'),gl:0,frame:AL,fw:0.07,mull:Math.max(1,Math.round(w/1.55)),tr:gy+2.6,rev:H('#e9e6df'),revT:TM.marbleW});
  fq(O,f,s0+0.07,s1-0.07,gy+0.55,gy+2.5,-0.165,H('#f2f0ea'),T.white);
  bx(O,f,(s0+s1)/2,0.08,top+0.08,w,0.16,gy+4.15-top-0.08,H('#ffffff'),T.white);bx(O,f,(s0+s1)/2,0.09,gy+4.15-0.12,w,0.18,0.12,H('#d7262d'),T.white,1);
  SHOPFRONTS.push({a:P(f,s0,0),c:P(f,s1,0),nx:f.nx,nz:f.nz,L:w})}

/* ============================== BUILDING CONFIGURATION ==============================
   lv: storeys incl. ground floor; gfH/fh: storey heights; front: street edges (indices into the OSM footprint ring); wall/trim colours from data/buildings_spec.json;
   rail: alu|iron|glass|masonry|balus; off(e,k,def) may override [wallOffset, balconyOffset, railType] per edge/floor. */
const CFG={};
CFG[IDS.ab]={lv:3,gfH:4.2,fh:3.0,wall:'#e3dccd',gfMat:'marble',front:[1,2,3,4],shopEdges:[2,4],rail:'alu',railCol:'#c9cdd1',dep:1.3,shut:'#d6cfbf',frame:'#d8d8d2',awn:['#3d6a4c','#d8ccb2','#8a8f86',null],solar:3,
  gf(e,f,gy,gfH,id,b){if(e===2){const L=f.L;const shops=shopsOf(b).filter(s=>s[0]===2);const ab=shops.find(s=>/βασιλ/i.test(s[2]));const other=shops.filter(s=>s!==ab);
      // AB occupies the north part of the Agiou Dimitriou front (to the corner); the door is the map's special door
      const sd=SPECIAL&&SPECIAL.super?SPECIAL.super.door:null;let ent=null;if(sd){const t=(sd[0]-f.a[0])*f.ux+(sd[1]-f.a[1])*f.uz;ent=clamp(t,10,L-2)}
      // AB = the map bay (survey t, width); the door is kept inside it; any corner remainder is an unnamed film-glazed unit
      let abS0=9.2,abS1=L-0.35;if(ab){const wb=clamp(ab[7]||18,6,L-0.7);const c=clamp(ab[1]*L,0.35+wb/2,L-0.35-wb/2);abS0=c-wb/2;abS1=c+wb/2}else if(ent!=null)abS0=Math.max(9.2,ent-9);
      if(ent!=null)ent=clamp(ent,abS0+1.6,abS1-1.6);abFront(f,abS0,abS1,gy,this,ent);const holes=[[abS0,abS1,gy+0.02,gy+3.15]];
      if(L-0.35-abS1>=1.2){filmUnit(f,abS1+0.25,L-0.35,gy);holes.push([abS1+0.25,L-0.35,gy+0.02,gy+3.15])}
      JN.ab={L:+L.toFixed(2),s0:+abS0.toFixed(2),s1:+abS1.toFixed(2),ent:ent==null?null:+ent.toFixed(2),entRaw:sd?+(((sd[0]-f.a[0])*f.ux+(sd[1]-f.a[1])*f.uz).toFixed(2)):null};
      if(other.length&&abS0-1.1>=2.4){genericShop(f,0.6,abS0-0.5,gy,gfH,other[0],id,this);holes.push([0.6,abS0-0.5,gy+0.02,gy+3.05])}
      return holes}
    if(e===3){abFront(f,0.3,f.L-0.3,gy,this,null);return[[0.3,f.L-0.3,gy+0.02,gy+3.15]]}
    return null}};
CFG[IDS.nw]={lv:3,keepH:1,gfH:MY.gfH,fh:3.0,wall:'#f1eee7',gfMat:'marble',split:[0,MY.split],front:[0,2,3],shopEdges:[3],rail:'iron',railCol:'#2c2f30',dep:1.3,setTop:1.7,shut:'#cfc8b6',frame:'#e8e6e0',awn:['#b9b2a3','#7a1f1f',null,'#2f5a3a'],solar:0,roof:'hip',roofCol:'#c06f4c',
  // edges after the split: 0 = Mythos 2nd room + white pier (0..3.4 m, terrace with white balustrade above, mythos_01), 1 = 1 cm notch, 2 = UÉ (glass-railed floor above), 3.. = old 1..
  off(e,k,d){if(e===0)return k===1?[-3.0,0.05,'balus']:[-3.0,-3.0,null];if(e===2)return k===1?[0,1.2,'glass']:[-1.7,0,'glass'];return d},
  gf(e,f,gy,gfH,id,b){if(e===0){mythos2(f,MY.room2[0],MY.room2[1],gy,gfH);return 'done'}
    if(e===2&&f.L>3){const ue=shopsOf(b).find(s=>s[0]===0);if(ue){const mz=genericShop(f,0.45,f.L-0.25,gy,gfH,ue,id,this);return[[0.45,f.L-0.25,gy+0.02,gy+3.05]]}}return null}};
CFG[IDS.myth]={keepCol:1,keepH:1,lv:2,gfH:MY.gfH,fh:3.0,wall:'#ece4cf',gfMat:'plaster',front:[0],shopEdges:[0],rail:'balus',dep:0,frame:'#141416',shut:null,solar:2,upWall:'#8f8a84',slabEdge:'#5d6063',parCol:'#5d6063',
  off(e,k,d){return e===0?[-4.0,0.0,'parapet']:d},gf(e,f,gy,gfH){if(e===0){mythosFront(f,gy,gfH,this);mythosTerrace(f,gy);return 'done'}return null}};
CFG[IDS.kost]={lv:3,gfH:3.6,fh:3.1,wall:'#f2ebdd',gfMat:'stone',front:[1,6],shopEdges:[1,6],off:(e,k,d)=>e===6?[0,0,null]:d,rail:'masonry',dep:1.0,shut:'#7a5a3a',frame:'#4a3a2c',solar:0};// edge 6 (NE side, free): Nidodileda shop, no balconies// orthophoto: flat dark roof
CFG[IDS.k9]={lv:3,keepLv:1,keepH:1,gfH:MY.gfH,fh:3.0,wall:'#f1eee7',gfMat:'copper',// mythos_01 photo: left neighbour 2-3 storeys, rust/copper cladding on the ground floor
  front:[1],shopEdges:[1],rail:'alu',dep:1.3,shut:'#d8d2c4',frame:'#3b3c3e',awn:['#c9c2b0',null,'#5a6e5a',null],solar:3,tileEave:2.2};// orthophoto: tiled pent strip along the Kassaveti front of the roof
CFG[IDS.paul]={lv:2,gfH:4.4,fh:3.0,wall:'#f2ede1',gfMat:'marble',front:[3,4,5],shopEdges:[3,5],rail:'iron',railCol:'#2a2c2d',dep:1.3,setTop:1.6,shut:'#d6cfbf',frame:'#e6e4de',awn:['#d8ccb2','#3d5f8a',null,'#9a3b2a'],solar:3,
  gf(e,f,gy,gfH,id,b){if(e!==3)return null;const shops=shopsOf(b).filter(s=>s[0]===3);const U=units(f,shops,0.35,0.35);const holes=[];
    for(const u of U){if(/^paul$/i.test(u.shop[2]))paulFront(f,u.s0,u.s1,gy,this);else genericShop(f,u.s0,u.s1,gy,gfH,u.shop,id,this);holes.push([u.s0,u.s1,gy+0.02,/^paul$/i.test(u.shop[2])?gy+4.0:gy+3.05])}
    return holes}};
CFG[IDS.ne]={lv:3,gfH:4.2,fh:3.05,wall:'#ead9b8',gfMat:'stone',front:[1,2,7,8,9],shopEdges:[2,7,9],rail:'iron',railCol:'#2a2c2d',dep:1.4,setTop:1.8,shut:'#6b5a44',frame:'#5a4a3a',shutters:'timber',awn:['#5b1f2a',null,'#d8ccb2',null],solar:2,planters:true};
CFG[IDS.pyr]={lv:4,gfH:4.2,fh:3.0,wall:'#e9e2d0',gfMat:'marble',front:[1,2,3,4,5,6,7,8],shopEdges:[1,8],rail:'iron',railCol:'#2a2c2d',dep:1.3,shut:'#d6cfbf',frame:'#e6e4de',awn:['#d8ccb2','#3d6a4c','#c58a3a',null,'#8a8f86'],solar:0,
  roof:'atrium',roofCol:'#b4683f',tower:{c:[104.6,75.6],r:3.25,h:3.5,dome:'#d6d8d8'},
  // round corner facing the junction (edges 2..7, ~10 m of arc): no business is mapped there, so a glazed wrap-round display front with a plain dark band
  // (inferred: central Kifisia corners are shopfronts; a blank stone drum read as a wall at the most visible spot) — door on the arc facing the junction
  gf(e,f,gy,gfH){if(e<2||e>7||f.L<0.6)return null;const c=f.L/2,dw=Math.min(1.0,f.L-0.5),y0=gy+(e===5?0.02:0.3);
    opening(O,f,0.05,f.L-0.05,y0,gy+3.0,0.2,{glass:T.jShop,glassCol:H('#efe6d6'),gl:1,frame:H('#2a2c2e'),fw:0.06,mull:Math.max(1,Math.round(f.L/1.0)),tr:gy+2.55,rev:H('#e8e4dc'),revT:TM.marbleW,door:e===5?[c-dw/2,c+dw/2]:undefined});
    bx(O,f,c,0.06,gy+3.12,f.L+0.04,0.12,0.72,H('#2b2d30'),T.white);return[[0.05,f.L-0.05,y0,gy+3.0]]}};// orthophoto: one tiled hip roof round a glazed atrium + domed round corner tower

/* ============================== GENERIC POLYKATOIKIA BUILDER ============================== */
function buildBlock(fp){const b=fp.b,id=b[11]&&b[11].id,cfg=CFG[id];if(!cfg)return false;let ps=fp.ps.slice();const sg=polyArea(ps)>0?1:-1;
  // cfg.split=[edge,s]: cut that edge at s with a 1 cm notch so the two parts get their own upper-floor offsets (edge indices after it shift by 2)
  let remap=e=>e;if(cfg.split){const [se,ss]=cfg.split,a=ps[se],c=ps[(se+1)%ps.length],f0=FR(a,c,sg);if(ss>0.3&&ss<f0.L-0.3){const p1=P(f0,ss,0),p2=P(f0,ss,-0.01);ps.splice(se+1,0,p1,p2);
    remap=(e,t)=>e<se?e:e>se?e+2:(t*f0.L<ss?se:se+2)}}
  const n=ps.length;
  const seed=(b[5]|0)+7;const front=new Set(cfg.front.filter(e=>e<n));
  // research-arch spec (data/buildings_spec.json) wins for storeys / storey heights / wall colour when it is loaded
  const sp=BSPEC&&BSPEC[id];if(sp){if(sp.levels>=1&&sp.levels<=8&&!cfg.keepLv)cfg.lv=sp.levels;if(sp.gfH>2.8&&sp.gfH<6&&!cfg.keepH)cfg.gfH=sp.gfH;if(sp.floorH>2.6&&sp.floorH<4)cfg.fh=sp.floorH;if(sp.facade&&/^#[0-9a-f]{6}$/i.test(sp.facade.colour||'')&&!cfg.keepCol)cfg.wall=sp.facade.colour;JN.spec=(JN.spec||0)+1}
  const wallC=H(cfg.wall),upC=H(cfg.upWall||cfg.wall);
  let gmin=Infinity,gmax=-Infinity;for(const p of ps){const y=terr(p[0],p[1]);gmin=Math.min(gmin,y);gmax=Math.max(gmax,y)}
  let gF=-Infinity;for(const i of front){const a=ps[i],c=ps[(i+1)%n],f0=FR(a,c,sg);if(f0.L<1)continue;for(let k=0;k<=4;k++){const q=P(f0,f0.L*(0.1+0.2*k),0.7);gF=Math.max(gF,groundY(q[0],q[1]))}}
  const gy=isFinite(gF)&&gF>gmax-1.5&&gF<gmax+1.0?gF+0.02:gmax+0.17,base=Math.min(gmin,gy)-0.6,lv=cfg.lv,gfH=cfg.gfH,fh=cfg.fh;(JN.gy=JN.gy||{})[id]=gmax+0.17;const yAt=k=>k===0?gy:gy+gfH+(k-1)*fh;const top=yAt(lv);
  const cx=ps.reduce((s,p)=>s+p[0],0)/n,cz=ps.reduce((s,p)=>s+p[1],0)/n;const ch=chunkAt(cx,cz);O=ch.o;CUT=ch.cut;const v0=O.size()+CUT.size();
  const E=[];for(let i=0;i<n;i++)E.push(FR(ps[i],ps[(i+1)%n],sg));
  for(let i=0;i<n;i++)if(E[i].L>0.05)addSeg(ps[i][0],ps[i][1],ps[(i+1)%n][0],ps[(i+1)%n][1],'b');
  // per floor offsets
  const off=(e,k)=>{let d=[0,0,null];if(k>0&&front.has(e)){d=[0,cfg.dep||0,cfg.rail];if(cfg.setTop&&k===lv-1)d=[-cfg.setTop,cfg.dep||0,cfg.rail]}if(cfg.off&&front.has(e)&&k>0)d=cfg.off(e,k,d);return d};
  const gfMatT=cfg.gfMat==='copper'?TM.metal:cfg.gfMat==='marble'?TM.marbleW:cfg.gfMat==='stone'?TM.ashlar:TM.plasterW,gfMatC=cfg.gfMat==='copper'?H('#93573a'):cfg.gfMat==='marble'?H('#e6e2d8'):cfg.gfMat==='stone'?H('#d9c7a6'):wallC;
  const shopsBy={};for(const s of shopsOf(b)){const e=remap(s[0],s[1]);(shopsBy[e]=shopsBy[e]||[]).push(s)}
  // ---------- ground floor ----------
  for(let i=0;i<n;i++){const f=E[i];if(f.L<0.05)continue;const isF=front.has(i);
    // plinth from the lowest terrain to the ground-floor level
    fq(O,f,0,f.L,base,gy,0,isF?H('#d8d3c8'):shade(wallC,0.8),isF?TM.marbleW:TM.plaster);
    if(!isF){fq(O,f,0,f.L,gy,yAt(1),0,shade(wallC,0.93),TM.plaster);continue}
    let holes=cfg.gf?cfg.gf(i,f,gy,gfH,id,b):null;if(holes==='done')continue;
    if(!holes){holes=[];const shops=shopsBy[i]||[];if(shops.length&&(cfg.shopEdges||[]).indexOf(i)>=0){const U=units(f,shops,f.L>4?0.35:0.1,f.L>4?0.35:0.1);for(const u of U){genericShop(f,u.s0,u.s1,gy,gfH,u.shop,id,cfg);holes.push([u.s0,u.s1,gy+0.02,gy+3.05])}}
      else if(f.L>=2.2){// residential entrance (glass door in a marble surround) + small windows
        const c=f.L/2,dw=Math.min(1.6,f.L-0.6);opening(O,f,c-dw/2,c+dw/2,gy+0.02,gy+2.7,0.25,{glass:T.jShop,glassCol:H('#c8c0b0'),gl:0.6,frame:H('#2f3032'),fw:0.07,mull:2,tr:gy+2.2,rev:H('#efece6'),revT:TM.marbleW,door:[c-dw/2+0.05,c+dw/2-0.05]});holes.push([c-dw/2,c+dw/2,gy+0.02,gy+2.7]);
        bx(O,f,c,0.5,gy+2.85,dw+0.9,1.0,0.12,H('#efece6'),TM.marble);
        for(const s of[c-dw/2-1.6,c+dw/2+0.6])if(s>0.3&&s+1.0<f.L-0.3){opening(O,f,s,s+1.0,gy+1.5,gy+2.6,0.18,{frame:ALU,mull:1,gl:hf(seed+i)>0.6?1:0});holes.push([s,s+1.0,gy+1.5,gy+2.6])}}}
    wallHoles(O,f,0,f.L,gy,yAt(1),0,holes,gfMatC,gfMatT)}
  // ---------- upper floors ----------
  let prevOut=ps;
  for(let k=1;k<lv;k++){const y0=yAt(k),y1=yAt(k+1);const W=outline(ps,sg,e=>off(e,k)[0]),Rr=outline(ps,sg,e=>{const o=off(e,k);return Math.max(o[0],o[1])});
    for(let i=0;i<n;i++){const a=W[i],c=W[(i+1)%n];const f=FR(a,c,sg);if(f.L<0.05)continue;const isF=front.has(i);const o=off(i,k);
      if(!isF){fq(O,f,0,f.L,y0,y1,0,shade(upC,0.93),TM.plaster);continue}
      bays(f,y0,y1,k,cfg,seed+i*31+k*7,o[1]-o[0]>0.6,upC)}
    // slabs: ring between the wall outline and the balcony/terrace outline on front edges; railings on the outer line
    const ys=y0;for(let i=0;i<n;i++){if(!front.has(i))continue;const o=off(i,k);if(o[1]-o[0]<0.05)continue;const j=(i+1)%n;
      const a=W[i],c=W[j],ra=Rr[i],rc=Rr[j];const Ap=[a[0],ys,a[1]],Cp=[c[0],ys,c[1]],RA=[ra[0],ys,ra[1]],RC=[rc[0],ys,rc[1]];
      O.hq(Ap,Cp,RC,RA,[a[0],a[1]],[c[0],c[1]],[rc[0],rc[1]],[ra[0],ra[1]],H('#d9d4ca'),RECT[TM.marble],0,false);
      O.hq([a[0],ys-0.2,a[1]],[c[0],ys-0.2,c[1]],[rc[0],ys-0.2,rc[1]],[ra[0],ys-0.2,ra[1]],[0,0],[1,0],[1,1],[0,1],shade(wallC,0.78),RECT[TM.plaster],0,true);
      const fr=FR(ra,rc,sg);if(fr.L>0.05){fq(O,fr,0,fr.L,ys-0.2,ys+0.04,0.0,cfg.slabEdge?H(cfg.slabEdge):MARBLE,cfg.slabEdge?TM.concrete:TM.marble);railing(fr,0,fr.L,ys+0.04,o[2],cfg,-0.06)}
      // returns of the railing / slab ends where the next/previous edge is not a balcony edge
      for(const [p,q,dir] of[[a,ra,-1],[c,rc,1]]){const nb=dir<0?(i-1+n)%n:j;const on=off(nb,k);if(front.has(nb)&&on[1]-on[0]>=0.05)continue;{const pa=ps[nb],pb=ps[(nb+1)%n];if(Math.hypot(pb[0]-pa[0],pb[1]-pa[1])<0.05&&o[0]<-1)continue}const g=FR(p,q,sg);if(g.L<0.1)continue;
        fq(O,g,0,g.L,ys-0.2,ys+0.04,0,MARBLE,TM.marble,null,0,1);fq(O,g,0,g.L,ys-0.2,ys+0.04,0,MARBLE,TM.marble,null,0,-1);railing(g,0,g.L,ys+0.04,o[2],cfg,0)}}
    // floor/terrace slab where this floor steps back from the one below (roof of the lower floor)
    prevOut=W}
  // ---------- roof ----------
  const R=prevOut;if(cfg.roof==='hip'){hipRoofP(R,top,sg,cfg.roofCol)}else if(cfg.roof==='atrium'){atriumRoof(R,top,sg,cfg);if(cfg.tower)tower(cfg.tower,top,gy,cfg)}else{polyRoof(O,R,top,H('#d6d2ca'),TM.flatroof);
    for(let i=0;i<n;i++){const f=FR(R[i],R[(i+1)%n],sg);if(f.L<0.05)continue;fq(O,f,0,f.L,top,top+0.85,0,front.has(i)?upC:shade(upC,0.93),TM.plaster);fq(O,f,0,f.L,top,top+0.85,-0.2,shade(upC,0.85),TM.plaster,null,0,-1);
      hq(O,f,0,f.L,-0.2,0.04,top+0.85,false,MARBLE,TM.marble);fq(O,f,0,f.L,top+0.85-0.06,top+0.85,0.04,MARBLE,TM.marble)}
    if(cfg.tileEave)for(const i of front){const f=FR(R[i],R[(i+1)%n],sg);if(f.L>2)tileEave(f,top,cfg.tileEave,cfg.roofCol)}
    roofStuff(R,top,cfg,seed)}
  // lower-floor roofs exposed by set-back floors (terraces) are covered by the slab rings above
  const v1=O.size()+CUT.size();JN.tris+=Math.round((v1-v0)/2);JN.built.push(id);return true}
/* upper-floor facade: bays of balcony doors / windows with roller shutters, awnings and a/c units on balconies */
function bays(f,y0,y1,k,cfg,seed,bal,wallC){const L=f.L;if(L<1.3){fq(O,f,0,L,y0,y1,0,wallC,TM.plaster);return}
  const nb=L<2.8?1:Math.max(1,Math.round((L-0.4)/3.3)),bw=L/nb;const holes=[];const fr=H(cfg.frame||'#e6e4de'),sc=cfg.shut?H(cfg.shut):null;
  for(let i=0;i<nb;i++){const c=(i+0.5)*bw,h=hf(seed*13+i*7+k*101);let w,ya,yb,door;
    if(bal){door=h<0.72||bw<2;w=door?Math.min(bw<2?0.9:1.4,bw-0.5):Math.min(1.6,bw-0.6);ya=door?y0:y0+0.95;yb=y0+2.4}
    else{door=false;w=Math.min(1.4,bw-0.7);ya=y0+0.95;yb=y0+2.35}if(w<0.5)continue;
    const lit=hf(seed+i*3+k*17)<0.32?1:0;const shut=sc?[0,0,0.15,0.35,0.6,1.0][Math.floor(hf(seed*7+i+k*5)*6)]:0;
    opening(O,f,c-w/2,c+w/2,ya,yb,0.18,{frame:fr,mull:w>1.1?2:1,gl:lit,shut,shutCol:sc,sill:!door,tr:door&&w>1.1?null:null});holes.push([c-w/2,c+w/2,ya,yb]);
    if(cfg.shutters==='timber'){for(const sd of[-1,1]){const ss=c+sd*(w/2+w/4+0.03);if(ss-w/4<0.05||ss+w/4>L-0.05)continue;fq(O,f,ss-w/4,ss+w/4,ya,yb,0.04,sc,TM.wood);sq(O,f,ss+sd*w/4,0,0.04,ya,yb,sd,shade(sc,0.8),TM.wood)}}
    if(bal){// fabric awning (tenta) hanging from the slab above
      const ac=cfg.awn&&cfg.awn[Math.floor(hf(seed+i*11+k)*cfg.awn.length)];if(ac&&hf(seed*3+i*5+k*9)<0.55)awning(O,CUT,f,c-bw/2+0.15,c+bw/2-0.15,y1-0.22,(cfg.dep||1.3)+0.1,1.0,ac);
      if(hf(seed+i*19+k*3)<0.4){const s=c+(hf(seed+i)<0.5?-1:1)*(w/2+0.55);if(s>0.5&&s<L-0.5){bx(O,f,s,0.35,y0,0.8,0.3,0.55,H('#ecebe7'),T.white);fq(O,f,s-0.3,s+0.2,y0+0.08,y0+0.48,0.505,H('#6a6c6e'),T.white)}}
      if(cfg.planters&&hf(seed+i*23+k)<0.6){const s=c+w/2+0.3;if(s<L-0.3){const p=P(f,s,(cfg.dep||1.3)-0.35);O.cyl(p[0],y0,p[1],0.22,0.18,0.42,8,H('#a0522d'),RECT[T.white],true);O.cyl(p[0],y0+0.42,p[1],0.32,0.1,0.6,7,H('#4d6b34'),RECT[T.hedge],true)}}}}
  wallHoles(O,f,0,L,y0,y1,0,holes,wallC,TM.plaster)}
function railing(f,s0,s1,y,type,cfg,d){const L=s1-s0;if(L<0.05)return;
  if(type==='parapet'){const c=H(cfg.parCol||'#6c6f72');fq(O,f,s0,s1,y,y+0.24,d+0.06,c,TM.concrete);fq(O,f,s0,s1,y,y+0.24,d-0.12,shade(c,0.9),TM.concrete,null,0,-1);hq(O,f,s0,s1,d-0.12,d+0.06,y+0.24,false,shade(c,1.08),TM.concrete);return}
  if(type==='masonry'){fq(O,f,s0,s1,y,y+0.95,d,H(cfg.wall),TM.plaster);fq(O,f,s0,s1,y,y+0.95,d-0.15,H(cfg.wall),TM.plaster,null,0,-1);hq(O,f,s0,s1,d-0.15,d+0.02,y+0.95,false,MARBLE,TM.marble);return}
  if(type==='glass'){fq(CUT,f,s0,s1,y+0.08,y+1.0,d,H('#bfd0d6'),T.glassR,[0,L,0,1]);bx(O,f,(s0+s1)/2,d,y+1.0,L,0.06,0.05,H('#b8bcbf'),T.white);return}
  if(type==='balus'){const bh=0.68;bx(O,f,(s0+s1)/2,d-0.02,y,L,0.24,0.12,MARBLE,TM.marble);const v=uvR(0,0,240,120);fq(CUT,f,s0,s1,y+0.12,y+0.12+bh,d-0.02,C1,T.jBalus,[0,L/0.6,v[2],v[3]]);
    bx(O,f,(s0+s1)/2,d-0.02,y+0.12+bh,L+0.04,0.28,0.13,MARBLE,TM.marble);for(let s=s0;s<=s1+0.01;s+=Math.max(1.2,L/Math.max(1,Math.round(L/2.4))))bx(O,f,clamp(s,s0+0.13,s1-0.13),d-0.02,y,0.26,0.26,0.12+bh,MARBLE,TM.marble);return}
  const col=type==='alu'?H(cfg.railCol||'#c9cdd1'):H(cfg.railCol||'#2a2c2d');fq(CUT,f,s0,s1,y,y+1.0,d,col,type==='alu'?T.jRail:T.rail,[0,L/(type==='alu'?1.0:1.2),0,1]);bx(O,f,(s0+s1)/2,d,y+1.0,L,0.06,0.05,col,T.white)}
function hipRoofP(ps,yb,sg,rc){// pitched (hip) roof on the real outline: every eave edge is a tile plane rising inward at the same pitch, the roof is their lower envelope
  // (exact straight-skeleton roof of the convex hull; the old min-area-rectangle roof overhung the lower Mythos building next door — its eave floated in the sky)
  const T0=0.48,EV=0.45,col=H(rc||'#b85a3a'),fc=H('#f1eee7'),y0=yb-0.08;
  let pts=ps.map(p=>[p[0],p[1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];
  for(const p of pts){while(lo.length>1&&cr(lo[lo.length-2],lo[lo.length-1],p)<=0)lo.pop();lo.push(p)}for(let i=pts.length-1;i>=0;i--){const p=pts[i];while(up.length>1&&cr(up[up.length-2],up[up.length-1],p)<=0)up.pop();up.push(p)}
  let hull=lo.slice(0,-1).concat(up.slice(0,-1)).filter((p,i,a)=>{const q=a[(i+1)%a.length];return Math.hypot(q[0]-p[0],q[1]-p[1])>0.05});const n=hull.length;if(n<3)return;
  // CCW hull (x,z): inward normal of edge a->b is (-dz,dx)/L
  const E=[];for(let i=0;i<n;i++){const a=hull[i],b=hull[(i+1)%n],L=Math.hypot(b[0]-a[0],b[1]-a[1]);const tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L;E.push({a,b,tx,tz,nx:-tz,nz:tx,L})}
  // eave polygon: every edge line pushed out by EV, consecutive lines intersected
  const line=(e,o)=>[[e.a[0]-e.nx*o,e.a[1]-e.nz*o],[e.tx,e.tz]];const X=(l1,l2)=>{const [p,d]=l1,[q,f]=l2;const den=d[0]*f[1]-d[1]*f[0];if(Math.abs(den)<1e-6)return[p[0],p[1]];const t=((q[0]-p[0])*f[1]-(q[1]-p[1])*f[0])/den;return[p[0]+d[0]*t,p[1]+d[1]*t]};
  const EP=[];for(let i=0;i<n;i++)EP.push(X(line(E[(i-1+n)%n],EV),line(E[i],EV)));// EP[i] = eave corner at hull vertex i
  const dist=(e,p)=>(p[0]-e.a[0])*e.nx+(p[1]-e.a[1])*e.nz+EV;// 0 on the eave line of e, growing inward
  const clip=(poly,g)=>{const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],gp=g(p),gq=g(q);if(gp<=0)out.push(p);if((gp<=0)!==(gq<=0)){const t=gp/(gp-gq);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return out};
  for(let i=0;i<n;i++){const e=E[i];let F=EP.slice();for(let k=0;k<n&&F.length>2;k++)if(k!==i)F=clip(F,p=>dist(e,p)-dist(E[k],p)+1e-7);if(F.length<3)continue;
    const V3=p=>[p[0],y0+Math.max(0,dist(e,p))*T0,p[1]],UV=p=>[p[0]*e.tx+p[1]*e.tz,Math.max(0,dist(e,p))*1.103];
    for(let k=1;k+1<F.length;k++)t3(O,V3(F[0]),V3(F[k]),V3(F[k+1]),UV(F[0]),UV(F[k]),UV(F[k+1]),shade(col,0.96+0.04*((i*3)%3)),TM.tiles,0,[0,1,0])}
  // white fascia board along the eaves and the soffit back to the wall line
  for(let i=0;i<n;i++){const p=EP[i],q=EP[(i+1)%n],e=E[i],l=Math.hypot(q[0]-p[0],q[1]-p[1]);O.wall(p[0],p[1],q[0],q[1],y0-0.22,y0-0.22,y0+0.02,y0+0.02,-e.nx,-e.nz,0,l,0,0.24,fc,RECT[TM.plaster],0);
    O.hq([p[0],y0-0.22,p[1]],[q[0],y0-0.22,q[1]],[e.b[0],y0-0.22,e.b[1]],[e.a[0],y0-0.22,e.a[1]],[0,0],[l,0],[l,EV],[0,EV],shade(fc,0.7),RECT[TM.plaster],0,true)}
  addInfo('hipEnv',n);for(let i=0;i<ps.length;i++){const f=FR(ps[i],ps[(i+1)%ps.length],sg);if(f.L>0.05)fq(O,f,0,f.L,yb-0.01,yb+0.02,0,MARBLE,TM.marble)}}
function roofStuff(R,top,cfg,seed){let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;for(const p of R){minx=Math.min(minx,p[0]);maxx=Math.max(maxx,p[0]);minz=Math.min(minz,p[1]);maxz=Math.max(maxz,p[1])}
  let placedN=0;for(let k=0;k<30&&placedN<(cfg.solar||0);k++){const x=lerp(minx+1.5,maxx-1.5,hf(seed*5+k*7)),z=lerp(minz+1.5,maxz-1.5,hf(seed*11+k*13));if(!pip(R,x,z))continue;placedN++;
    // solar water heater: tilted collector facing south + horizontal white tank on a frame
    O.hq([x-1.0,top+0.35,z-0.6],[x+1.0,top+0.35,z-0.6],[x+1.0,top+1.25,z-1.5],[x-1.0,top+1.25,z-1.5],[0,0],[1,0],[1,1],[0,1],C1,RECT[T.solar],0,false);
    O.box(x,top+1.45,z-1.65,1.9,0.55,0.55,0,H('#efefec'),RECT[T.white]);O.box(x,top+0.6,z-1.4,1.6,1.2,0.06,0,H('#8a8c8e'),RECT[TM.metalL])}
  // stair bulkhead with door + TV antenna
  for(let k=0;k<20;k++){const x=lerp(minx+2,maxx-2,hf(seed*3+k)),z=lerp(minz+2,maxz-2,hf(seed*17+k));if(!pip(R,x,z)||!pip(R,x+1.3,z)||!pip(R,x-1.3,z)||!pip(R,x,z+1.3)||!pip(R,x,z-1.3))continue;
    O.box(x,top+1.25,z,2.4,2.5,2.4,0,H(cfg.upWall||cfg.wall),RECT[TM.plaster]);O.box(x,top+2.55,z,2.6,0.12,2.6,0,MARBLE,RECT[TM.marble]);O.cyl(x+0.9,top+2.6,z+0.9,0.025,0.025,2.4,4,H('#9a9ea2'),RECT[T.white],false);
    for(let j=0;j<3;j++)O.box(x+0.9,top+4.2+j*0.3,z+0.9,1.2-j*0.25,0.03,0.03,0.4,H('#9a9ea2'),RECT[T.white]);break}}

/* pent strip of Kifisia red tiles over the parapet of one roof edge (seen on the orthophoto along Kassaveti 9) */
function tileEave(f,top,dep,rc){const col=H(rc||'#b85a3a'),y0=top+0.55,y1=top+0.55+dep*0.45;
  q3(O,V(f,0,0.45,y0),V(f,f.L,0.45,y0),V(f,f.L,-dep,y1),V(f,0,-dep,y1),[0,0],[f.L,0],[f.L,dep],[0,dep],col,TM.tiles,0,[f.nx,1,f.nz]);
  fq(O,f,0,f.L,y0-0.12,y0,0.45,MARBLE,TM.marble);hq(O,f,0,f.L,0,0.45,y0-0.12,true,shade(MARBLE,0.8),TM.marble);
  for(const s of[0,f.L])t3(O,V(f,s,0.45,y0),V(f,s,-dep,y1),V(f,s,-dep,y0),[0,0],[dep,0.5],[dep,0],shade(H('#efe8da'),0.9),TM.plaster,0,[f.ux*(s?1:-1),0,f.uz*(s?1:-1)])}
/* one terracotta hip roof running round a central glazed atrium (Pyrgos Kifisias, orthophoto): eaves → ridge ring → short inner slope → glass lantern */
function atriumRoof(R,top,sg,cfg){let P2=R.filter((p,i)=>{const n=R.length,a=R[(i-1+n)%n],c=R[(i+1)%n];return Math.hypot(p[0]-a[0],p[1]-a[1])>2.2||Math.hypot(c[0]-p[0],c[1]-p[1])>2.2});
  const s2=polyArea(P2)>0?1:-1,n=P2.length,tp=Math.tan(28*Math.PI/180),col=H(cfg.roofCol||'#b4683f'),UP=[0,1,0];
  const ev=0.55,rin=5.4,iin=6.6,yE=top-0.06-ev*tp,yR=top+rin*tp,yI=yR-(iin-rin)*tp;
  const Eo=outline(P2,s2,()=>ev),Er=outline(P2,s2,()=>-rin),Ei=outline(P2,s2,()=>-iin);const Y=(p,y)=>[p[0],y,p[1]];
  // flat lid inside the walls under the roof (keeps the inside closed when seen through the atrium glass)
  polyRoof(O,R,top-0.02,H('#8f8a82'),TM.flatroof);
  for(let i=0;i<n;i++){const j=(i+1)%n;const lo=Math.hypot(Eo[j][0]-Eo[i][0],Eo[j][1]-Eo[i][1]),lr=Math.hypot(Er[j][0]-Er[i][0],Er[j][1]-Er[i][1]),sl=(rin+ev)/Math.cos(28*Math.PI/180);
    q3(O,Y(Eo[i],yE),Y(Eo[j],yE),Y(Er[j],yR),Y(Er[i],yR),[0,0],[lo,0],[(lo+lr)/2,sl],[(lo-lr)/2,sl],col,TM.tiles,0,UP);
    const li=Math.hypot(Ei[j][0]-Ei[i][0],Ei[j][1]-Ei[i][1]),s3=(iin-rin)/Math.cos(28*Math.PI/180);
    q3(O,Y(Er[i],yR),Y(Er[j],yR),Y(Ei[j],yI),Y(Ei[i],yI),[0,0],[lr,0],[(lr+li)/2,s3],[(lr-li)/2,s3],shade(col,0.93),TM.tiles,0,UP);
    // white eaves fascia + soffit
    const g=FR(Eo[i],Eo[j],s2);if(g.L>0.05){fq(O,g,0,g.L,yE-0.22,yE+0.02,0,MARBLE,TM.marble)}
    // ridge cap
    const rg=FR(Er[i],Er[j],s2);if(rg.L>0.05)bx(O,rg,rg.L/2,0,yR-0.05,rg.L,0.24,0.14,shade(col,0.85),TM.tiles)}
  // soffit: one ring between the wall outline and the eaves line
  for(let i=0;i<n;i++){const j=(i+1)%n;const a=outline(P2,s2,()=>-0.05);q3(O,Y(a[i],yE-0.2),Y(a[j],yE-0.2),Y(Eo[j],yE-0.2),Y(Eo[i],yE-0.2),[0,0],[1,0],[1,1],[0,1],shade(MARBLE,0.75),TM.plaster,0,[0,-1,0])}
  // atrium lantern: low glass pyramid with a dark metal frame
  const c=[Ei.reduce((s,p)=>s+p[0],0)/n,Ei.reduce((s,p)=>s+p[1],0)/n],yT=yI+1.1,GL=H('#9fb3bd'),FRM=H('#3a3d40');
  for(let i=0;i<n;i++){const j=(i+1)%n;t3(O,Y(Ei[i],yI+0.15),Y(Ei[j],yI+0.15),[c[0],yT,c[1]],[0,0],[1,0],[0.5,1],GL,T.glassR,0,UP);
    const g=FR(Ei[i],Ei[j],s2);if(g.L>0.05){fq(O,g,0,g.L,yI-0.1,yI+0.15,0,FRM,TM.metalL);fq(O,g,0,g.L,yI-0.1,yI+0.15,0,FRM,TM.metalL,null,0,-1)}
  }
  addInfo('atriumRoof',n)}
/* round corner tower rising above the eaves, light-grey dome (Pyrgos Kifisias, orthophoto: Ø 6.5 m, 3.5 m above the eaves) */
function tower(t,top,gy,cfg){const [cx,cz]=t.c,r=t.r,y0=top-0.3,y1=top+t.h,wall=H(cfg.wall),N=20;
  O.cyl(cx,y0,cz,r,r,y1-y0,N,wall,RECT[TM.plaster],false,0,6);
  O.cyl(cx,top-0.25,cz,r+0.12,r+0.12,0.28,N,MARBLE,RECT[TM.marble],false);// string course at the eaves
  O.cyl(cx,y1-0.05,cz,r+0.28,r+0.28,0.32,N,MARBLE,RECT[TM.marble],true);// crowning cornice
  for(let k=0;k<8;k++){const a=(k+0.5)/8*TAU,ca=Math.cos(a),sa=Math.sin(a),ang=Math.atan2(-ca,-sa);const x=cx+ca*(r+0.01),z=cz+sa*(r+0.01),yw=top+0.55;
    O.box(x,yw+0.85,z,1.0,1.7,0.08,ang,H('#2a2d30'),RECT[T.glassR],1,hf(k*7+3)<0.4?1:0);
    O.box(cx+ca*(r+0.06),yw+1.75,cz+sa*(r+0.06),1.2,0.14,0.14,ang,MARBLE,RECT[TM.marble]);O.box(cx+ca*(r+0.06),yw-0.06,cz+sa*(r+0.06),1.2,0.1,0.16,ang,MARBLE,RECT[TM.marble])}
  // dome: 6 stacked frustums approximating a hemisphere (light grey metal / render), lantern finial
  const R0=r+0.05,dc=H(t.dome||'#d6d8d8'),yb=y1+0.27,K=6;
  for(let i=0;i<K;i++){const p0=i/K*Math.PI/2,p1=(i+1)/K*Math.PI/2;const ra=R0*Math.cos(p0),rb=Math.max(0.12,R0*Math.cos(p1)),ya=yb+R0*0.82*Math.sin(p0),yb2=yb+R0*0.82*Math.sin(p1);
    O.cyl(cx,ya,cz,ra,rb,yb2-ya,N,shade(dc,0.9+0.1*i/K),RECT[TM.metalL],i===K-1)}
  const yt=yb+R0*0.82;O.cyl(cx,yt-0.05,cz,0.22,0.18,0.55,8,MARBLE,RECT[TM.marble],true);O.cyl(cx,yt+0.5,cz,0.04,0.02,0.8,4,H('#7a7d80'),RECT[TM.metalL],true);
  addInfo('tower',1)}
const addInfo=(k,v)=>{(JN.parts=JN.parts||{})[k]=v};

/* brass name plates of the offices upstairs (MAP.pois bay 'plate': doctors, architects, post office) beside their street door */
function plates(bs){if(!Array.isArray(MAP.pois))return;const idx=new Map();bs.forEach(fp=>idx.set(MAP.buildings.indexOf(fp.b),fp));
  for(const p of MAP.pois){if(p.bay!=='plate'||p.fx==null||!idx.has(p.b))continue;const gy=JN.gy&&JN.gy[idx.get(p.b).b[11].id];if(gy==null)continue;const ch=chunkAt(p.fx,p.fz);
    const tx=-p.nz,tz=p.nx,x=p.fx+p.nx*0.03,z=p.fz+p.nz*0.03;ch.o.box(x,gy+1.55,z,0.32,0.24,0.025,Math.atan2(-tz,tx),H('#b8913a'),RECT[TM.metalL],1,0);
    placed('lm_plate',x,z,p.name,'lm-junction')}}
/* ============================== REGISTER ============================== */
LM.register({id:'junction',at:AT,build(ctx){const t0=performance.now();collectSigns();
  for(const fp of ctx.footprints){try{if(!buildBlock(fp))JN.warn.push('no config for '+(fp.b[11]&&fp.b[11].id))}catch(e){console.error('lm-junction: building',fp.b[11]&&fp.b[11].id,e);JN.warn.push(String(e))}}
  try{plates(ctx.footprints)}catch(e){JN.warn.push('plates '+e)}
  JN.ms=Math.round(performance.now()-t0)}});
})();
