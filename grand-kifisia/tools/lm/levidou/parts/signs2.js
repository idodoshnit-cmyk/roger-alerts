/* ============================== SIGNS (plain text, real names, no logos) ============================== */
const SG_ROWS=10,SG_TILES=3,BAND=24;// 3 tiles × 10 bands of 240×24 design px (aspect 10:1)
const uvR=(x0,y0,x1,y1)=>[x0/240,x1/240,1-y1/240,1-y0/240];
function drawSign(g,m,y,sg){const x=0,w=240,h=BAND;g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.fillStyle=sg.bg;g.fillRect(x,y,w,h);
  const st=sg.st||'sans';const fam=st==='serif'||st==='script'?FAM_SERIF:st==='didot'?FAM_DIDOT:FAM_SANS;const wt=st==='script'?'italic bold':st==='thin'?'300':st==='didot'?'':'bold';
  let txt=st==='caps'||st==='didot'?sg.text.toUpperCase():sg.text;g.fillStyle=sg.fg;g.textAlign='center';g.textBaseline='middle';
  if(st==='caps'||st==='didot')txt=txt.split('').join(String.fromCharCode(8202));
  if(sg.sub){fitFont(g,txt,w*0.86,h*0.6,fam,wt);g.fillText(txt,x+w/2,y+h*0.40);fitFont(g,sg.sub,w*0.6,h*0.22,FAM_SANS,'bold');g.fillText(sg.sub,x+w/2,y+h*0.84)}
  else{fitFont(g,txt,w*0.88,h*0.68,fam,wt);g.fillText(txt,x+w/2,y+h*0.55)}
  if(sg.rule){g.fillStyle=sg.rule;g.fillRect(x,y+h-2,w,2)}g.restore();if(sg.lit!==false){m.fillStyle='#fff';m.fillRect(x,y,w,h)}}
let SIGNS=null;const SIGNIX=new Map();
function signList(){if(SIGNS)return SIGNS;SIGNS=[];
  const add=(key,sg)=>{if(SIGNIX.has(key))return;if(SIGNS.length>=SG_ROWS*SG_TILES){LV.warn.push('sign atlas full: '+key);return}SIGNIX.set(key,SIGNS.length);SIGNS.push(sg)};
  for(const id in DES){const c=DES[id];for(const e in c.units||{})for(const u of c.units[e]){const s=u[2]&&SH[u[2]];if(s&&!s.noSign)add('s:'+u[2],{text:s.sign||s.n,sub:s.sub,bg:s.bg,fg:s.fg,st:s.st,rule:s.rule,lit:s.lit});
      if(u[2]==='lobby'&&u[3]){if(u[3].no)add('no:'+u[3].no,{text:u[3].no,bg:'#1f4f9c',fg:'#ffffff',st:'sans'});for(const p of u[3].plates||[])add('pl:'+p,{text:p,bg:'#b89a5a',fg:'#2a2118',st:'serif',lit:false})}}}
  // shops of the back streets come from MAP.pois (generic layout)
  try{for(const id in DES){const idx=bIdx(id);if(idx<0||!DES[id].units)continue;for(const p of poisOf(idx))if(p.bay==='shop'&&!DES[id].units[p.e]){if(p.name)add('p:'+p.name,{text:p.name,bg:p.bg||'#1d1d1f',fg:p.fg||'#f6efe2',st:'sans'});else if(/pharm/.test(p.cat||''))add('p:ΦΑΡΜΑΚΕΙΟ',{text:'ΦΑΡΜΑΚΕΙΟ',bg:'#ffffff',fg:'#13824a',st:'sans',rule:'#13824a'})}}}catch(e){}
  add('pharm',{text:'ΦΑΡΜΑΚΕΙΟ',bg:'#ffffff',fg:'#13824a',st:'sans',rule:'#13824a'});
  add('tolet',{text:'ΕΝΟΙΚΙΑΖΕΤΑΙ',sub:'TO LET',bg:'#ffffff',fg:'#c8102e',st:'sans',lit:false});
  return SIGNS}
function signPainter(k){return (g,S,m)=>{const L=signList();for(let r=0;r<SG_ROWS;r++){const sg=L[k*SG_ROWS+r];if(!sg){g.fillStyle='#e8e2d6';g.fillRect(0,r*BAND,240,BAND);continue}drawSign(g,m,r*BAND,sg)}}}
for(let k=0;k<SG_TILES;k++)tile('lvSign'+k,signPainter(k),{spec:0.08,shin:40,glowK:1.5});
function signUV(key){signList();const i=SIGNIX.get(key);if(i===undefined)return null;const k=Math.floor(i/SG_ROWS),r=i%SG_ROWS;if(T['lvSign'+k]===undefined)return null;return{tile:T['lvSign'+k],uv:uvR(0,r*BAND,240,r*BAND+BAND),sg:SIGNS[i]}}
