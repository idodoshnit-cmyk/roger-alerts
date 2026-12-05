'use strict';
/* 89b_lm_starbucks.js — hand-modelled landmark: Starbucks Kifisia, Kassaveti 19 (owner: bot lm-starbucks; research: docs/research/lm/starbucks.md)
   v6 (2026-12-05): the Starbucks pavilion is OSM way/1076768350 = map b427, NORTH of the Ralph Lauren villa (b425, lm-ralphlauren), its lettered front parallel to the
   villa front (evidence: Commons 0934 + the night photo + a camera fit of the 2008 photo, see the research doc). Built here:
   - b427: two storeys; ground floor = rough limestone piers and four honey-timber French-door bays (door bay 2.95–6.15 m from the west end), full-width balcony
     (cream slab edge with tile frieze, timber balustrade, glass wind-screen), upper floor = limestone with tall timber glazing over each bay, dark band with the
     "STARBUCKS COFFEE" lettering and a dark awning under it (2023); hipped clay-tile roof over the front range + chimney, flat roof over the rear strip; brick/boards elsewhere.
   - b426 (way/1076768349): south part = one-storey rendered unit with glazed fronts under a black awning on its lane side; north part = OPEN terrace (umbrellas, tables).
   - paving of the courtyard, the lane west of the villa, the open terrace and the Starbucks terrace north of the villa; street planters, gate piers + address plate,
     terrace furniture (NPC seats), timber planters, A-frame, lanterns, the umbrella pine. MAP.special.starbucks is pointed at the real door at runtime.
   Plain text signs only (no logo artwork). Everything is in metres, 1:1, on the OSM footprints. */
(function(){
if(typeof LM==='undefined'||typeof defTile!=='function')return;
const FP0=[[150.7,67.2],[156.0,69.2],[156.6,67.6],[157.7,68.0],[158.8,65.1],[157.8,64.7],[158.3,63.3],[159.2,63.6],[160.3,60.8],[159.4,60.5],[159.7,59.8],[160.5,60.1],[162.1,56.1],[156.0,53.7]];
const RL0=[[177.9,48.2],[168.8,45.2],[167.5,49.1],[166.1,48.7],[161.5,62.8],[166.8,64.5],[166.3,66.1],[170.1,67.3],[170.6,65.7],[172.8,66.4],[176.5,55.2],[175.7,55.0]];
const STREET_W=[[156.5,70.7],[160.2,72.0],[164.0,73.3]],GATE=[[164.0,73.3],[167.8,74.6]],STREET_E=[[167.8,74.6],[173.0,76.4],[174.6,76.6]],B423C=[178.7,64.6];
const SB={built:false};window.LM_STARBUCKS=SB;// debug/inspection hook: frame, door, seats, tri count

/* ---------------- material tiles (registered at script load, before boot builds the texture array) ---------------- */
const wood=(g,S,tint,sc)=>pBg(g,'wood',S,tint||'#6a4834',sc||1.4);
function interior(g,x,y,w,h,k){// warm café interior seen through glass (shows dimmed by day, glows at night): stone back wall, shelves, pendant glows, counter, a figure
  const rk=i=>{const v=Math.sin(k*12.9898+i*78.233)*43758.5453;return v-Math.floor(v)};
  const gr=g.createLinearGradient(0,y,0,y+h);gr.addColorStop(0,'#caa06a');gr.addColorStop(0.45,'#b07f4e');gr.addColorStop(1,'#5b3a24');g.fillStyle=gr;g.fillRect(x,y,w,h);
  g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
  for(let j=0;j<5;j++)for(let i=0;i<4;i++){const bx=x+w*(i/4)+(j%2)*w/8-w/16,by=y+h*0.06+j*h*0.09;g.fillStyle=`rgba(${200+rk(i+j*5)*40|0},${170+rk(i*3+j)*30|0},${130+rk(j*7+i)*30|0},.22)`;g.fillRect(bx+1,by+1,w/4-2,h*0.09-2)}// limestone back wall
  if(rk(1)>0.35){for(const sy of[0.3,0.45]){g.fillStyle='rgba(50,30,18,.6)';g.fillRect(x,y+h*sy,w,Math.max(1.2,h*0.012));
    for(let i=0;i<7;i++){const px=x+w*(0.06+i*0.13+rk(i+sy*10)*0.04),ph=h*(0.03+rk(i*2+sy)*0.04);g.fillStyle=['#efe6d2','#2d6b4f','#8a3b2a','#d8b26a','#f5f1e6'][(rk(i*3+sy*7)*5)|0];g.globalAlpha=0.7;g.fillRect(px,y+h*sy-ph,w*0.06,ph);g.globalAlpha=1}}}
  for(let i=0;i<2;i++){const px=x+w*(0.28+0.44*i+0.06*(rk(i+4)-0.5)),py=y+h*(0.1+0.03*rk(i+9)),r=Math.max(3,w*0.16);// pendant lamps: soft glow + shade
    const rg=g.createRadialGradient(px,py,0,px,py,r);rg.addColorStop(0,'rgba(255,236,190,.95)');rg.addColorStop(0.25,'rgba(255,214,150,.55)');rg.addColorStop(1,'rgba(255,200,130,0)');g.fillStyle=rg;g.fillRect(px-r,py-r,2*r,2*r);
    g.fillStyle='rgba(40,26,16,.7)';g.fillRect(px-0.6,y,1.2,py-y-2);g.beginPath();g.moveTo(px-w*0.05,py+1);g.lineTo(px+w*0.05,py+1);g.lineTo(px+w*0.025,py-3);g.lineTo(px-w*0.025,py-3);g.fill()}
  g.fillStyle='rgba(48,30,18,.75)';g.fillRect(x,y+h*0.66,w,h*0.05);g.fillStyle='rgba(70,44,26,.55)';g.fillRect(x,y+h*0.71,w,h*0.29);// counter / tables
  if(rk(3)>0.3){const hx=x+w*(0.25+0.5*rk(5)),hy=y+h*0.55;g.fillStyle='rgba(34,24,18,.62)';g.beginPath();g.ellipse(hx,hy,w*0.045,h*0.035,0,0,TAU);g.fill();g.beginPath();g.ellipse(hx,hy+h*0.1,w*0.09,h*0.075,0,0,TAU);g.fill()}
  g.restore();const r=g.createLinearGradient(x,y,x+w,y+h);r.addColorStop(0,'rgba(255,255,255,.14)');r.addColorStop(0.35,'rgba(255,255,255,0)');r.addColorStop(0.7,'rgba(255,255,255,.04)');r.addColorStop(1,'rgba(255,255,255,.1)');g.fillStyle=r;g.fillRect(x,y,w,h)}
function panes(g,m,x,y,w,h,cols,rows,bar,fc,k){interior(g,x,y,w,h,k);if(m){m.fillStyle='#fff';m.fillRect(x,y,w,h)}g.fillStyle=fc;
  for(let i=1;i<cols;i++){const bx=x+w*i/cols-bar/2;g.fillStyle=fc;g.fillRect(bx,y,bar,h);g.fillStyle='rgba(255,230,190,.18)';g.fillRect(bx,y,0.8,h);if(m){m.fillStyle='#000';m.fillRect(bx,y,bar,h)}}
  for(let j=1;j<rows;j++){const by=y+h*j/rows-bar/2;g.fillStyle=fc;g.fillRect(x,by,w,bar);g.fillStyle='rgba(255,230,190,.18)';g.fillRect(x,by,w,0.8);if(m){m.fillStyle='#000';m.fillRect(x,by,w,bar)}}
  g.fillStyle='rgba(0,0,0,.32)';g.fillRect(x,y,w,2.2);g.fillRect(x,y,2.2,h)}
const GLASS={needs:['wood'],nrm:'wood',nrmK:0.5,spec:0.05,shin:40,glass:0.55,glassDark:0.6,glowK:1.55};
/* one French-door pair: 1.5 m wide x 2.63 m high (sill 0.32 m -> head 2.95 m) */
defTile('sbFrench',(g,S,m)=>{wood(g,S,'#6a4630');const fc='#563823';// 2008 photo: honey-brown varnished frames, many small panes, lit shelves inside
  panes(g,m,14,10,S-28,42,4,1,4,fc,1);// transom
  for(const lx of[12,122]){const lw=106;panes(g,m,lx+8,70,lw-16,150,3,5,4,fc,lx);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(lx+10,221,lw-20,2);g.strokeStyle='rgba(30,18,10,.5)';g.lineWidth=1.5;g.strokeRect(lx+12,224,lw-24,12)}
  g.fillStyle='rgba(20,12,6,.55)';g.fillRect(118,62,4,S-66);g.fillStyle='#c9a866';g.fillRect(110,140,3,16);g.fillRect(127,140,3,16);// meeting stile + brass handles
  g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,58,S,3);g.fillStyle='rgba(255,235,200,.12)';g.fillRect(0,61,S,1.5)},GLASS);
/* terrace-floor band (2008 photo): cream render with a frieze of small square stone tiles along its top */
defTile('sbFrieze',(g,S)=>{pBg(g,'plaster',S,'#efe6d4',1.2);g.fillStyle='rgba(205,190,160,.85)';g.fillRect(0,0,S,S*0.5);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,S*0.5-1,S,2);
  for(let i=0;i<12;i++){const x=i*S/12;g.fillStyle=i%2?'rgba(176,150,112,.95)':'rgba(222,206,176,.95)';g.fillRect(x+3,S*0.12,S/12-6,S*0.26);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x+3,S*0.38-1,S/12-6,1.5)}
  g.fillStyle='rgba(255,255,255,.12)';g.fillRect(0,S*0.52,S,2);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(0,S-3,S,3)},{needs:['plaster'],nrm:'plaster',nrmK:0.5,spec:0.03,shin:10});
/* first-floor gallery bay: 1.2 m wide x 2.1 m high, two small-paned casements under a transom */
defTile('sbGallery',(g,S,m)=>{wood(g,S,'#5c3e2c');const fc='#4a3122';panes(g,m,12,10,S-24,38,3,1,5,fc,3);
  for(const lx of[10,122]){panes(g,m,lx+8,62,100,166,2,4,5,fc,lx+5)}g.fillStyle='rgba(20,12,6,.5)';g.fillRect(118,56,4,S-60);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,54,S,3)},GLASS);
/* first-floor glass wall bay (2008 photo): one tall pane under a narrow transom, thin varnished frames — 1.2 m x 2.1 m */
defTile('sbGlassWall',(g,S,m)=>{wood(g,S,'#6e4630');const fc='#583722';panes(g,m,10,8,S-20,40,2,1,4,fc,2);panes(g,m,10,58,S-20,S-68,1,1,4,fc,7);
  g.fillStyle='rgba(0,0,0,.3)';g.fillRect(0,52,S,3)},GLASS);
/* umbrella canvas: plain woven fabric (tint carrier: the vertex colour gives the green) */
defTile('sbCanvas',(g,S)=>{pRect(g,0,0,S,S,'#ecebe7');g.globalAlpha=0.07;for(let i=0;i<S;i+=2){g.fillStyle=i%4?'#000':'#fff';g.fillRect(i,0,1,S);g.fillRect(0,i,S,1)}g.globalAlpha=1;
  const gr=g.createLinearGradient(0,0,S,S);gr.addColorStop(0,'rgba(255,255,255,.06)');gr.addColorStop(1,'rgba(0,0,0,.06)');g.fillStyle=gr;g.fillRect(0,0,S,S)},{spec:0.02,shin:8});
/* courtyard paving (Commons 0934, c. 2023): exposed-aggregate concrete panels framed by light granite bands (1 tile = 3.0 m panel, band 0.22 m) */
defTile('sbFlags',(g,S)=>{let s=11;const r=()=>{s=(s*16807)%2147483647;return s/2147483647};pRect(g,0,0,S,S,'#77746f');
  for(let i=0;i<9000;i++){const x=r()*S,y=r()*S,z=0.6+r()*1.9,v=r();g.fillStyle=v<0.35?'rgba(52,50,48,.55)':v<0.7?'rgba(150,146,138,.55)':v<0.9?'rgba(196,190,178,.55)':'rgba(120,98,80,.45)';g.fillRect(x,y,z,z)}
  const bw=S*0.073;// granite bands along two edges (they join into a grid when the tile repeats)
  for(const [x,y,w,h] of [[0,0,S,bw],[0,0,bw,S]]){g.fillStyle='#b7b3aa';g.fillRect(x,y,w,h)}
  for(let i=0;i<5;i++){const t=i*S/5;g.fillStyle='rgba(0,0,0,.16)';g.fillRect(t,0,1,bw);g.fillRect(0,t,bw,1)}
  g.fillStyle='rgba(0,0,0,.22)';g.fillRect(bw,bw,S-bw,1.2);g.fillRect(bw,bw,1.2,S-bw);g.fillStyle='rgba(255,255,255,.1)';g.fillRect(0,0,S,1);g.fillRect(0,0,1,S);
  speck(g,900,['rgba(90,88,84,.35)','rgba(230,228,220,.3)'],0.4,1.2)},{nrm:'slabs',nrmK:0.8,spec:0.03,shin:12,macro:0.3});

/* ---------------- sign / lettering atlas (one CanvasTexture, one material; letters glow at night) ---------------- */
const SA={W:1024,H:512};
function signAtlas(){const c=document.createElement('canvas');c.width=SA.W;c.height=SA.H;const g=c.getContext('2d');const e=document.createElement('canvas');e.width=SA.W;e.height=SA.H;const ge=e.getContext('2d');
  g.clearRect(0,0,SA.W,SA.H);ge.fillStyle='#000';ge.fillRect(0,0,SA.W,SA.H);
  const font=(px,w)=>`${w||'bold'} ${px}px "Helvetica Neue",Helvetica,Arial,"DejaVu Sans",sans-serif`;
  const spaced=(ctx,txt,cx,cy,px,sp,fill)=>{ctx.font=font(px);ctx.fillStyle=fill;ctx.textBaseline='middle';const ws=[...txt].map(ch=>ctx.measureText(ch).width);const tot=ws.reduce((a,b)=>a+b,0)+sp*(txt.length-1);let x=cx-tot/2;
    for(let i=0;i<txt.length;i++){ctx.fillText(txt[i],x,cy);x+=ws[i]+sp}return tot};
  // row A (y 0..64): fascia under the eave (photos 2008 + Commons 0934 c. 2023): dark timber band, big green capitals with a pale rim; letters glow green at night
  g.fillStyle='#2b211a';g.fillRect(0,0,SA.W,64);g.fillStyle='rgba(255,255,255,.05)';g.fillRect(0,2,SA.W,2);g.fillStyle='rgba(0,0,0,.35)';g.fillRect(0,60,SA.W,4);
  let px=54;g.font=font(px);while(px>20&&g.measureText('STARBUCKS COFFEE').width+12*16>SA.W-24){px-=2;g.font=font(px)}
  g.lineJoin='round';for(const [ctx,lit] of [[g,0],[ge,1]]){ctx.font=font(px);ctx.textBaseline='middle';ctx.strokeStyle=lit?'#8ff0bd':'#cfdccc';ctx.lineWidth=lit?3:2.5;
    const ws=[...'STARBUCKS COFFEE'].map(ch=>ctx.measureText(ch).width);let x=SA.W/2-(ws.reduce((p,q)=>p+q,0)+12*15)/2;for(let i=0;i<16;i++){ctx.strokeText('STARBUCKS COFFEE'[i],x,33);x+=ws[i]+12}}
  spaced(g,'STARBUCKS COFFEE',SA.W/2,33,px,12,'#2e9a62');spaced(ge,'STARBUCKS COFFEE',SA.W/2,33,px,12,'#3fe896');
  // row B (y 64..174): lit green panel, white letters (door-bay head beam)
  for(const [ctx,lit] of [[g,0],[ge,1]]){ctx.fillStyle=lit?'#0c5a3e':'#1e6b57';ctx.fillRect(0,64,SA.W,110);ctx.strokeStyle=lit?'#9fd8bf':'#e9efe9';ctx.lineWidth=4;ctx.strokeRect(8,72,SA.W-16,94);spaced(ctx,'STARBUCKS COFFEE',SA.W/2,121,70,12,lit?'#f4fff8':'#ffffff')}
  // row C (y 174..259): umbrella valance, cream on charcoal (Commons 0934 c. 2023: dark umbrellas/canopies; 2008 they were green)
  g.fillStyle='#2a2b2b';g.fillRect(0,174,SA.W,85);g.fillStyle='rgba(0,0,0,.18)';g.fillRect(0,250,SA.W,9);spaced(g,'STARBUCKS COFFEE',SA.W/2,214,54,10,'#f6f6f2');
  // D (x 0..170, y 262..510): A-frame chalkboard
  g.fillStyle='#2c2b28';g.fillRect(0,262,170,248);g.strokeStyle='#5b4330';g.lineWidth=10;g.strokeRect(5,267,160,238);g.fillStyle='#e9e4d6';g.textAlign='center';g.font=font(22);g.fillText('STARBUCKS',85,300);
  g.font=font(15,'normal');['Freddo Espresso  3.40','Freddo Cappuccino  3.80','Cappuccino  3.90','Caramel Frapp.  5.20','Croissant  2.60'].forEach((t,i)=>g.fillText(t,85,338+i*24));g.fillStyle='#7fc4a4';g.font=font(16);g.fillText('Welcome!',85,482);g.textAlign='left';
  // E (x 180..436, y 262..326): address plate on the gate pier (white enamel, blue letters)
  g.fillStyle='#f4f2ea';g.fillRect(180,262,256,64);g.strokeStyle='#1d3f8f';g.lineWidth=5;g.strokeRect(186,268,244,52);g.fillStyle='#1d3f8f';g.font=font(30);g.textAlign='center';g.fillText('ΚΑΣΣΑΒΕΤΗ 19',308,296);g.textAlign='left';
  const t=new THREE.CanvasTexture(c),te=new THREE.CanvasTexture(e);for(const x of[t,te]){x.encoding=THREE.sRGBEncoding;x.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());x.flipY=true}
  const mat=new THREE.MeshStandardMaterial({map:t,emissiveMap:te,emissive:0xffffff,emissiveIntensity:0,alphaTest:0.5,roughness:0.78,metalness:0,side:THREE.FrontSide});
  return mat}
const R={A:[0,0,1024,64],B:[0,64,1024,110],C:[0,174,1024,85],D:[0,262,170,248],E:[180,262,256,64]};
const ruv=(k,x0,x1)=>{const r=R[k];x0=x0||0;x1=x1===undefined?1:x1;return[(r[0]+r[2]*x0)/SA.W,1-(r[1]+r[3])/SA.H,(r[0]+r[2]*x1)/SA.W,1-r[1]/SA.H]};

/* ---------------- geometry helpers ---------------- */
let F=null,O=null,CUT=null,yF=0;const TXT={p:[],n:[],u:[],i:[]},GLS={p:[],n:[],i:[]};
function glassQuad(A,B,C2,D){const n=nrmz(cross(sub(B,A),sub(C2,A))),o=GLS.p.length/3;for(const P of[A,B,C2,D]){GLS.p.push(...P);GLS.n.push(...n)}GLS.i.push(o,o+1,o+2,o,o+2,o+3)}
const L3=(s,d,y)=>[s*F.tx+d*F.nx,yF+y,s*F.tz+d*F.nz];
const W2=(s,d)=>[s*F.tx+d*F.nx,s*F.tz+d*F.nz];
const S_=(p)=>p[0]*F.tx+p[1]*F.tz,D_=(p)=>p[0]*F.nx+p[1]*F.nz;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nrmz=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return[a[0]/l,a[1]/l,a[2]/l]};
/* quad A,B,C,D (counter-clockwise seen from outside) — flipped automatically so the face points along `out` */
function q4(G,A,B,C,D,uA,uB,uC,uD,col,tile,gl,out){const n=cross(sub(B,A),sub(C,A));if(out&&dot(n,out)<0)G.quad(D,C,B,A,uD,uC,uB,uA,col,RECT[tile],gl||0);else G.quad(A,B,C,D,uA,uB,uC,uD,col,RECT[tile],gl||0)}
function t3(G,A,B,C,uA,uB,uC,col,tile,out){const n=cross(sub(B,A),sub(C,A));if(out&&dot(n,out)<0)G.tri(A,C,B,uA,uC,uB,col,RECT[tile],0);else G.tri(A,B,C,uA,uB,uC,col,RECT[tile],0)}
const NE=()=>[F.nx,0,F.nz],NW=()=>[-F.nx,0,-F.nz],NN=()=>[F.tx,0,F.tz],NS=()=>[-F.tx,0,-F.tz];
/* vertical rectangle in the local frame from (s0,d0) to (s1,d1), y0..y1, facing `out`; uv in metres (or tile repeats if ru/rv given) */
function vrect(G,s0,d0,s1,d1,y0,y1,out,col,tile,gl,ru,rv,vert){const A=L3(s0,d0,y0),B=L3(s1,d1,y0),C=L3(s1,d1,y1),D=L3(s0,d0,y1);const L=Math.hypot(s1-s0,d1-d0),H=y1-y0;
  const U=ru===undefined?L:ru,V=rv===undefined?H:rv;if(vert)q4(G,A,B,C,D,[0,0],[0,U],[V,U],[V,0],col,tile,gl,out);else q4(G,A,B,C,D,[0,0],[U,0],[U,V],[0,V],col,tile,gl,out)}
/* box in the local frame: centre (s,d), bottom y, sizes along s / up / along d; bottom face optional */
function lbox(G,s,d,y,ls,h,ld,col,tile,bottom,gl){const p=W2(s,d);G.box(p[0],yF+y+h/2,p[1],ls,h,ld,F.ry,col,RECT[tile],1,gl||0);
  if(bottom){q4(G,L3(s-ls/2,d-ld/2,y),L3(s+ls/2,d-ld/2,y),L3(s+ls/2,d+ld/2,y),L3(s-ls/2,d+ld/2,y),[0,0],[ls,0],[ls,ld],[0,ld],shade(col,0.8),tile,0,[0,-1,0])}}
/* square beam between two world points (w = width, h = height of the section) */
function beam(G,p0,p1,w,h,col,tile){const a=nrmz(sub(p1,p0));let sd=cross(a,[0,1,0]);if(Math.hypot(...sd)<0.2)sd=cross(a,[1,0,0]);sd=nrmz(sd);const up=nrmz(cross(sd,a));const L=Math.hypot(...sub(p1,p0));
  const c=(p,i,j)=>[p[0]+sd[0]*w/2*i+up[0]*h/2*j,p[1]+sd[1]*w/2*i+up[1]*h/2*j,p[2]+sd[2]*w/2*i+up[2]*h/2*j];
  const fs=[[1,1,-1,1,up],[-1,-1,1,-1,[-up[0],-up[1],-up[2]]],[1,-1,1,1,sd],[-1,1,-1,-1,[-sd[0],-sd[1],-sd[2]]]];
  for(const [i0,j0,i1,j1,o] of fs){q4(G,c(p0,i0,j0),c(p1,i0,j0),c(p1,i1,j1),c(p0,i1,j1),[0,0],[L,0],[L,w],[0,w],col,tile,0,o)}
  q4(G,c(p1,1,1),c(p1,-1,1),c(p1,-1,-1),c(p1,1,-1),[0,0],[w,0],[w,h],[0,h],col,tile,0,a);q4(G,c(p0,1,1),c(p0,-1,1),c(p0,-1,-1),c(p0,1,-1),[0,0],[w,0],[w,h],[0,h],col,tile,0,[-a[0],-a[1],-a[2]])}
/* text quad (sign atlas): local vertical rectangle facing `out` */
function tquad(s0,d0,s1,d1,y0,y1,uv,out){const A=L3(s0,d0,y0),B=L3(s1,d1,y0),C=L3(s1,d1,y1),D=L3(s0,d0,y1);textQuad(A,B,C,D,uv,out)}
function textQuad(A,B,C,D,uv,out){let n=nrmz(cross(sub(B,A),sub(C,A)));let P=[A,B,C,D],U=[[uv[0],uv[1]],[uv[2],uv[1]],[uv[2],uv[3]],[uv[0],uv[3]]];
  if(out&&dot(n,out)<0){P=[B,A,D,C];U=[U[0],U[1],U[2],U[3]];n=[-n[0],-n[1],-n[2]]}const o=TXT.p.length/3;
  for(let k=0;k<4;k++){TXT.p.push(...P[k]);TXT.n.push(...n);TXT.u.push(...U[k])}TXT.i.push(o,o+1,o+2,o,o+2,o+3)}

/* ---------------- colours ---------------- */
const C={timber:hexc('#6b4429'),timberD:hexc('#4b3020'),rail:hexc('#7a5236'),slab:hexc('#e4d8c2'),clad:hexc('#7a573f'),deck:hexc('#6e4c35'),brick:hexc('#f2e2d6'),stone:hexc('#efe6d6'),stoneW:hexc('#e6dccb'),plinth:hexc('#cfc4b0'),
  tile:hexc('#c8704f'),tileD:hexc('#9a4f36'),render:hexc('#ebe6dc'),iron:hexc('#1f2221'),green:hexc('#2a2b2b'),greenD:hexc('#1c1d1d'),planter:hexc('#b48a5c'),trough:hexc('#d9d2c2'),chair:hexc('#4a3426'),table:hexc('#3d2c22'),leaf:hexc('#5f8a45'),alu:hexc('#b9bdbf')};

/* ---------------- the build ---------------- */
// v6 (2026-12-05): the photographed Starbucks pavilion is OSM way/1076768350 (map b427), NORTH of the villa, its lettered front parallel to the villa front (faces SSW);
// OSM way/1076768349 (map b426, the former "pavilion") is a single-storey unit with a dark awning (Commons 0934). Evidence: docs/research/lm/starbucks.md (v6 section).
const ID_SB='w1076768350',ID_U='w1076768349';
const FP427=[[163.0,36.6],[176.2,40.8],[178.2,34.4],[175.3,33.5],[176.8,28.9],[166.0,25.5],[162.9,35.1],[163.4,35.3]];
const TOCOURT=[-0.305,0.952];
// b426 split (Commons 0934 + the 2008 photo): only its SOUTH part is a closed one-storey unit (black awning on the lane side, seen at the photo's left edge);
// its NORTH part is open — 0934 looks through it to the Starbucks terrace under ~2.0–2.7 m dark canopies, and the 2008 photo was taken standing inside it
const SPLIT_P=[158.3,63.3],SPLIT_N=[-0.366,0.931];// keep (p-SPLIT_P)·SPLIT_N >= 0 = south part
function clipHP(ps,p0,n){const o=[],m=ps.length,f=p=>(p[0]-p0[0])*n[0]+(p[1]-p0[1])*n[1];for(let i=0;i<m;i++){const P=ps[i],Q=ps[(i+1)%m],a=f(P),b=f(Q);if(a>=-1e-9)o.push(P);
  if((a>=-1e-9)!==(b>=-1e-9)){const t=a/(a-b);o.push([P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t])}}const c=[];for(const p of o){const q=c[c.length-1];if(!q||Math.hypot(q[0]-p[0],q[1]-p[1])>0.02)c.push(p)}return c}// from the pavilion towards the courtyard / Kassaveti (= the villa front normal)
const NIN=[0.305,-0.952];// from the street into the courtyard
let COURTLVL=0;
function frontFrame(ps){// ps CCW (outward normal of a->c = (dz,-dx)); front = the long edge that faces the courtyard
  const n=ps.length;let bi=0,bs=-1e9;for(let i=0;i<n;i++){const a=ps[i],c=ps[(i+1)%n];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<4)continue;const k=(dz*TOCOURT[0]-dx*TOCOURT[1])/L+Math.min(L,14)/100;if(k>bs){bs=k;bi=i}}
  const a=ps[bi],c=ps[(bi+1)%n],L=Math.hypot(c[0]-a[0],c[1]-a[1]);const nx=(c[1]-a[1])/L,nz=-(c[0]-a[0])/L;return{nx,nz,tx:nz,tz:-nx,ry:Math.atan2(nx,nz),fi:bi}}
function clipBack(ps,dl){// part of the polygon behind the line d = dl (Sutherland-Hodgman, local frame)
  const o=[],n=ps.length,ins=p=>D_(p)<=dl+1e-6;for(let i=0;i<n;i++){const P=ps[i],Q=ps[(i+1)%n],a=ins(P),b=ins(Q);if(a)o.push(P);
    if(a!==b){const t=(dl-D_(P))/(D_(Q)-D_(P));o.push([P[0]+(Q[0]-P[0])*t,P[1]+(Q[1]-P[1])*t])}}return o}

function build(ctx){const t0=performance.now();const fps=(ctx&&ctx.footprints)||[];const idOf=f=>f&&f.b&&f.b[11]&&f.b[11].id;
  const fS=fps.find(f=>idOf(f)===ID_SB)||fps.find(f=>f.ps&&pip(f.ps,170.5,33.5)),fU=fps.find(f=>idOf(f)===ID_U)||fps.find(f=>f.ps&&pip(f.ps,156.5,61.5));
  let ps=(fS&&fS.ps&&fS.ps.length>3?fS.ps:FP427).map(p=>[p[0],p[1]]),pu=(fU&&fU.ps&&fU.ps.length>3?fU.ps:FP0).map(p=>[p[0],p[1]]);
  if(polyArea(ps)<0)ps.reverse();if(polyArea(pu)<0)pu.reverse();SB.src={pavilion:fS?'map':'fallback',unit:fU?'map':'fallback'};
  F=frontFrame(ps);const n=ps.length;const cx=ps.reduce((s,p)=>s+p[0],0)/n,cz=ps.reduce((s,p)=>s+p[1],0)/n;const ch=chunkAt(164,52);O=ch.o;CUT=ch.cut;
  COURTLVL=Math.max(0,lvl(163.5,70.5));const yPave=terr(158,70)+COURTLVL+0.025;const fa=ps[F.fi],fc=ps[(F.fi+1)%n];
  // floor: the terrace paving level along the front (the ground falls ~0.9 m from the courtyard to the pavilion)
  let gmax=-1e9;for(let k=0;k<=6;k++){const x=fa[0]+(fc[0]-fa[0])*k/6+F.nx*1.2,z=fa[1]+(fc[1]-fa[1])*k/6+F.nz*1.2;gmax=Math.max(gmax,terr(x,z)+COURTLVL+0.025)}yF=gmax+0.06;
  let dW=1e9,sS=1e9,sN=-1e9;for(const p of ps){const s=S_(p),d=D_(p);dW=Math.min(dW,d);sS=Math.min(sS,s);sN=Math.max(sN,s)}
  const dF=(D_(fa)+D_(fc))/2,sW=Math.min(S_(fa),S_(fc)),sE=Math.max(S_(fa),S_(fc)),dM=dF,dBal=dF+1.3;
  const E=[];for(let i=0;i<n;i++){const a=ps[i],c=ps[(i+1)%n];const dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.05)continue;const on=[dz/L,-dx/L];const kn=on[0]*F.nx+on[1]*F.nz,kt=on[0]*F.tx+on[1]*F.tz;
    const e={a,c,L,s0:S_(a),d0:D_(a),s1:S_(c),d1:D_(c),on,kind:'odd'};if(i===F.fi)e.kind='F';else if(L<1.6)e.kind='ret';else if(kn<-0.8)e.kind='W';else if(Math.abs(kt)>0.8)e.kind=kt<0?'S':'N';E.push(e)}
  Object.assign(F,{dW,dB:dBal,dM,dF,sS,sN,sW,sE,yF});SB.F=F;SB.edges=E.map(e=>e.kind);
  const H={pl:0.32,gfTop:2.95,beam:3.30,deck:3.48,glass0:3.62,glass1:5.72,wall1:6.16,eave:6.42};
  for(const e of E)addSeg(e.a[0],e.a[1],e.c[0],e.c[1],'b');
  placed('poi',cx,cz,'Starbucks (Kassaveti 19) — landmark model','osm:way/1076768350');

  /* ===== ground floor ===== */
  // front (2008 photo): rough limestone piers and recessed honey-timber French-door bays; the door is the bay facing the lane from the courtyard
  const Lf=sE-sW,kf=Lf/13.85;const SEG=[['p',0,0.55],['b',0.55,1.95],['p',1.95,2.95],['b',2.95,6.15,1],['p',6.15,6.85],['b',6.85,10.05],['p',10.05,10.75],['b',10.75,13.3],['p',13.3,13.85]].map(q=>[q[0],sW+q[1]*kf,sW+q[2]*kf,q[3]]);
  let doorS=sW+4.55*kf;const outF=NE();
  for(const [t,a,b,isDoor] of SEG){const w=b-a,m=(a+b)/2;
    if(t==='p')lbox(O,m,dF-0.03,-0.7,w,H.beam+0.7,0.34,C.stone,TM.rubble);
    else{const dr=dF-0.08;vrect(O,a,dr,b,dr,-0.7,H.pl,outF,C.plinth,TM.rubble);const np=Math.max(1,Math.round(w/1.5));vrect(O,a,dr,b,dr,H.pl,H.gfTop,outF,C1,T.sbFrench,1,np,1);
      for(let j=0;j<=np;j++){const s=a+w*j/np;lbox(O,s,dr+0.05,H.pl,j===0||j===np?0.14:0.09,H.gfTop-H.pl,0.1,C.timber,TM.wood)}
      lbox(O,m,dF-0.02,H.gfTop,w,H.beam-H.gfTop,0.16,C.timberD,TM.wood);lbox(O,m,dr+0.07,H.pl-0.1,w,0.1,0.18,C.stone,TM.ashlar);if(isDoor)doorS=m}}
  // the other sides: brick on a stone plinth, timber floor band, vertical dark boards upstairs, small-paned windows
  const winGF=[],win1=[];
  for(const e of E){if(e.kind==='F')continue;const out=[e.on[0],0,e.on[1]],L=e.L;
    vrect(O,e.s0,e.d0,e.s1,e.d1,-0.8,H.pl,out,C.plinth,TM.rubble);vrect(O,e.s0,e.d0,e.s1,e.d1,H.pl,H.beam,out,C.brick,TM.brickw);
    vrect(O,e.s0,e.d0,e.s1,e.d1,H.beam-0.02,H.deck,out,C.timberD,TM.wood);vrect(O,e.s0,e.d0,e.s1,e.d1,H.deck,H.wall1,out,C.clad,TM.wood,0,undefined,undefined,true);
    if(e.kind==='W'||e.kind==='S'||e.kind==='N'){const nw=L<2.6?0:Math.max(1,Math.floor(L/3.4));for(let k=0;k<nw;k++){winGF.push({e,t:(k+0.5)/nw,w:1.0,y0:1.05,y1:2.35});win1.push({A:[e.s0,e.d0],B:[e.s1,e.d1],t:(k+0.5)/nw,out,w:1.05})}}}
  for(const [s,d] of [[sW,dF],[sE,dF]])lbox(O,s,d-0.25,H.beam,0.24,H.wall1-H.beam,0.24,C.stoneW,TM.rubble);// limestone corner piers upstairs
  for(const w of winGF){const e=w.e,ux=(e.s1-e.s0)/e.L,ud=(e.d1-e.d0)/e.L,o=0.04;const ts=w.t*e.L;const a=[e.s0+ux*(ts-w.w/2),e.d0+ud*(ts-w.w/2)],b=[e.s0+ux*(ts+w.w/2),e.d0+ud*(ts+w.w/2)];
    const ons=e.on[0]*F.tx+e.on[1]*F.tz,ond=e.on[0]*F.nx+e.on[1]*F.nz,out=[e.on[0],0,e.on[1]];
    vrect(O,a[0]+ons*o,a[1]+ond*o,b[0]+ons*o,b[1]+ond*o,w.y0,w.y1,out,C1,T.sbGallery,0,1,1);
    const ms=(a[0]+b[0])/2+ons*0.06,md=(a[1]+b[1])/2+ond*0.06;const ls=Math.abs(ux)*(w.w+0.3)+Math.abs(ons)*0.14,ld=Math.abs(ud)*(w.w+0.3)+Math.abs(ond)*0.14;
    lbox(O,ms,md,w.y1,ls,0.22,ld,C.stoneW,TM.ashlar);lbox(O,ms,md,w.y0-0.08,ls,0.08,ld,C.stoneW,TM.ashlar,true)}
  for(const w of win1){const L=Math.hypot(w.B[0]-w.A[0],w.B[1]-w.A[1]),ux=(w.B[0]-w.A[0])/L,ud=(w.B[1]-w.A[1])/L,ts=w.t*L;const ons=w.out[0]*F.tx+w.out[2]*F.tz,ond=w.out[0]*F.nx+w.out[2]*F.nz,o=0.035;
    const a=[w.A[0]+ux*(ts-w.w/2)+ons*o,w.A[1]+ud*(ts-w.w/2)+ond*o],b=[w.A[0]+ux*(ts+w.w/2)+ons*o,w.A[1]+ud*(ts+w.w/2)+ond*o];vrect(O,a[0],a[1],b[0],b[1],4.0,5.55,w.out,C1,T.sbGallery,hf(Math.round(a[0]*10))>0.5?1:0,1,1);
    const ms=(a[0]+b[0])/2+ons*0.04,md=(a[1]+b[1])/2+ond*0.04,ls=Math.abs(ux)*(w.w+0.2)+Math.abs(ons)*0.1,ld=Math.abs(ud)*(w.w+0.2)+Math.abs(ond)*0.1;
    lbox(O,ms,md,5.55,ls,0.12,ld,C.timberD,TM.wood);lbox(O,ms,md,3.92,ls,0.08,ld,C.timberD,TM.wood,true)}

  /* ===== first floor front: limestone wall, one tall recessed timber-glazed opening over each French bay (Commons 0934), dark fascia band with the lettering ===== */
  {const out=NE(),yO0=H.deck,yO1=5.5;const ops=SEG.filter(q=>q[0]==='b').map(q=>{const w=Math.min(3.0,q[2]-q[1]-0.3),m=(q[1]+q[2])/2;return[m-w/2,m+w/2]}).filter(o=>o[1]-o[0]>0.8);
    let s=sW;const rd=0.2,dd=dM-rd;
    for(const [a,b] of ops){if(a>s+0.01)vrect(O,s,dM,a,dM,yO0,H.glass1,out,C.stone,TM.rubble);vrect(O,a,dM,b,dM,yO1,H.glass1,out,C.stone,TM.rubble);s=b;
      vrect(O,a,dd,b,dd,yO0,yO1,out,C1,T.sbGlassWall||T.sbGallery,1,Math.max(1,Math.round((b-a)/1.2)),1);
      vrect(O,a,dM,a,dd,yO0,yO1,NN(),C.stoneW,TM.rubble);vrect(O,b,dd,b,dM,yO0,yO1,NS(),C.stoneW,TM.rubble);
      q4(O,L3(a,dd,yO1),L3(b,dd,yO1),L3(b,dM,yO1),L3(a,dM,yO1),[0,0],[b-a,0],[b-a,rd],[0,rd],C.stoneW,TM.rubble,0,[0,-1,0]);
      lbox(O,(a+b)/2,dM+0.04,yO1,b-a+0.36,0.2,0.1,C.timberD,TM.wood)}
    if(sE>s+0.01)vrect(O,s,dM,sE,dM,yO0,H.glass1,out,C.stone,TM.rubble);
    vrect(O,sW,dM+0.012,sE,dM+0.012,H.glass1,H.wall1+0.02,out,C.timberD,TM.wood);SB.upper=ops.map(o=>o.map(v=>+(v-sW).toFixed(2)))}

  /* ===== balcony along the whole front (2008 photo: cream slab edge with a tile frieze, timber balustrade + glass wind-screen, café tables) ===== */
  {const d0=dM,d1=dBal,yb=H.beam,yt=H.deck;lbox(O,(sW+sE)/2,(d0+d1)/2,yb-0.24,sE-sW+0.04,yt-yb+0.24,d1-d0,C.slab,TM.plaster,true);
    vrect(O,sW-0.02,d1+0.004,sE+0.02,d1+0.004,yb-0.24,yt,NE(),C1,T.sbFrieze,0,Math.max(1,Math.round((sE-sW)/1.4)),1);
    for(const s of[sW-0.02,sE+0.02])vrect(O,s,d0,s,d1,yb-0.24,yt,s<(sW+sE)/2?NS():NN(),C.slab,TM.plaster);
    lbox(O,(sW+sE)/2,(d0+d1)/2,yt,sE-sW-0.02,0.015,d1-d0-0.04,C.deck,TM.wood);
    const rd=d1-0.07,y0=yt,ys=[0.1,0.98];const sA=sW+0.06,sB=sE-0.06;
    const rail=(pa,pb)=>{const L=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]);const np=Math.max(1,Math.ceil(L/1.7));for(let k=0;k<=np;k++){const t=k/np;lbox(O,pa[0]+(pb[0]-pa[0])*t,pa[1]+(pb[1]-pa[1])*t,y0,0.1,1.06,0.1,C.timberD,TM.wood)}
      const P=(t,y)=>L3(pa[0]+(pb[0]-pa[0])*t,pa[1]+(pb[1]-pa[1])*t,y);beam(O,P(0,y0+ys[1]+0.03),P(1,y0+ys[1]+0.03),0.13,0.06,C.timberD,TM.wood);beam(O,P(0,y0+ys[0]),P(1,y0+ys[0]),0.06,0.06,C.timberD,TM.wood);
      beam(O,P(0,y0+0.55),P(1,y0+0.55),0.04,0.05,C.timberD,TM.wood);const nbl=Math.floor(L/0.13);for(let k=1;k<nbl;k++){const t=k/nbl;beam(O,P(t,y0+ys[0]+0.03),P(t,y0+ys[1]),0.04,0.04,C.rail,TM.wood)}};
    rail([sA,rd],[sB,rd]);rail([sA,dM+0.05],[sA,rd]);rail([sB,dM+0.05],[sB,rd]);
    const gy0=y0+1.1,gy1=y0+1.75;const screen=(pa,pb)=>{const L=Math.hypot(pb[0]-pa[0],pb[1]-pa[1]);const np=Math.max(1,Math.round(L/1.35));
      for(let k=0;k<=np;k++){const t=k/np;lbox(O,pa[0]+(pb[0]-pa[0])*t,pa[1]+(pb[1]-pa[1])*t,y0+1.04,0.045,gy1-y0-1.0,0.045,C.alu,T.metal)}
      beam(O,L3(pa[0],pa[1],gy1+0.03),L3(pb[0],pb[1],gy1+0.03),0.05,0.035,C.alu,T.metal);glassQuad(L3(pa[0],pa[1],gy0),L3(pb[0],pb[1],gy0),L3(pb[0],pb[1],gy1),L3(pa[0],pa[1],gy1))};
    screen([sA,rd],[sB,rd]);screen([sA,dM+0.05],[sA,rd]);screen([sB,dM+0.05],[sB,rd]);
    for(const a of [1.25,4.55,8.45,11.9]){const s=sW+a*kf;if(s<sW+0.8||s>sE-0.8)continue;const d=rd-0.45;lbox(CUT,s,d,yt+0.73,0.6,0.035,0.6,C.table,TM.wood,true);lbox(CUT,s,d,yt,0.06,0.73,0.06,C.iron,T.metal);lbox(CUT,s,d,yt,0.4,0.03,0.4,C.iron,T.metal);
      chair(CUT,s-0.56,d,yt,Math.PI/2);chair(CUT,s+0.56,d,yt,-Math.PI/2)}
    for(const q of SEG)if(q[0]==='p'){const s=(q[1]+q[2])/2;beam(O,L3(s,dM+0.12,2.35),L3(s,d1-0.05,H.beam-0.02),0.1,0.1,C.timberD,TM.wood)}
    // dark retractable awning right under the lettering band, over the balcony (Commons 0934, c. 2023)
    {const ya=H.glass1-0.05,yb2=H.glass1-0.38,da=dM+0.03,db=d1+0.2,sa=sW+0.15,sb=sE-0.15,cv=hexc('#2a2c2b');
      q4(O,L3(sa,da,ya),L3(sb,da,ya),L3(sb,db,yb2),L3(sa,db,yb2),[0,0],[sb-sa,0],[sb-sa,db-da],[0,db-da],cv,T.sbCanvas,0,[F.nx*0.6,1,F.nz*0.6]);
      q4(O,L3(sa,db,yb2),L3(sb,db,yb2),L3(sb,da,ya-0.01),L3(sa,da,ya-0.01),[0,0],[sb-sa,0],[sb-sa,db-da],[0,db-da],shade(cv,0.6),T.sbCanvas,0,[0,-1,0]);
      vrect(O,sa,db,sb,db,yb2-0.2,yb2,NE(),shade(cv,0.85),T.sbCanvas,0,Math.max(1,Math.round((sb-sa)/2)),1);
      for(let s=sa+0.2;s<sb;s+=Math.max(1.6,(sb-sa-0.4)/Math.round((sb-sa)/2.4)))beam(O,L3(s,da,ya-0.35),L3(s,db-0.05,yb2+0.02),0.035,0.035,C.alu,T.metal);
      beam(O,L3(sa,db,yb2-0.02),L3(sb,db,yb2-0.02),0.05,0.05,C.alu,T.metal)}}

  /* ===== roof: hipped clay-tile roof over the front range (steep short hips: 2008 photo), flat roof over the rear strip (Ktimatologio orthophoto) ===== */
  let dRb=dF-6.7;{let best=1e9;for(const p of ps){const d=D_(p);if(d>dF-8&&d<dF-5&&Math.abs(d-(dF-6.7))<best){best=Math.abs(d-(dF-6.7));dRb=d}}}
  const pitch=26*Math.PI/180,er=1.0;const s0=sS-0.5,s1=sN+0.5,d0=Math.max(dW,dRb)-0.3,d1=dM+0.5,hw=(d1-d0)/2,dc=(d0+d1)/2,yE=H.eave,rise=hw*Math.tan(pitch),yR=yE+rise,sl=hw/Math.cos(pitch),sle=Math.hypot(er,rise);
  {const A=L3(s0,d0,yE),B=L3(s1,d0,yE),Cc=L3(s1,d1,yE),D=L3(s0,d1,yE),R1=L3(s0+er,dc,yR),R2=L3(s1-er,dc,yR);const up=(v)=>[v[0],1.2,v[2]];
    q4(O,A,B,R2,R1,[s0,0],[s1,0],[s1-er,sl],[s0+er,sl],C.tile,TM.tiles,0,up(NW()));q4(O,Cc,D,R1,R2,[s1,0],[s0,0],[s0+er,sl],[s1-er,sl],C.tile,TM.tiles,0,up(NE()));
    t3(O,D,A,R1,[d1,0],[d0,0],[dc,sle],C.tile,TM.tiles,up(NS()));t3(O,B,Cc,R2,[d0,0],[d1,0],[dc,sle],C.tile,TM.tiles,up(NN()));
    const lift=(p,k)=>[p[0],p[1]+k,p[2]];beam(O,lift(R1,0.06),lift(R2,0.06),0.26,0.15,C.tileD,TM.tiles);for(const [p,r] of [[A,R1],[D,R1],[B,R2],[Cc,R2]])beam(O,lift(p,0.07),lift(r,0.07),0.24,0.13,C.tileD,TM.tiles);
    const fy0=yE-0.27,fy1=yE+0.05;vrect(O,s0,d0,s1,d0,fy0,fy1,NW(),C.timberD,TM.wood);vrect(O,s1,d1,s0,d1,fy0,fy1,NE(),C.timberD,TM.wood);vrect(O,s0,d1,s0,d0,fy0,fy1,NS(),C.timberD,TM.wood);vrect(O,s1,d0,s1,d1,fy0,fy1,NN(),C.timberD,TM.wood);
    const dn=[0,-1,0],ys=fy0,dIn=Math.max(dW,dRb);const ring=[[s0,d0,sS,dIn],[s1,d0,sN,dIn],[s1,d1,sN,dM],[s0,d1,sS,dM]];
    for(let k=0;k<4;k++){const [a0,b0,a1,b1]=ring[k],[c0,e0,c1,e1]=ring[(k+1)%4];q4(O,L3(a0,b0,ys),L3(c0,e0,ys),L3(c1,e1,ys),L3(a1,b1,ys),[a0,b0],[c0,e0],[c1,e1],[a1,b1],shade(C.clad,0.9),TM.wood,0,dn)}
    for(let s=sS+0.4;s<sN-0.2;s+=0.6)lbox(O,s,(dM+d1)/2,ys-0.11,0.07,0.11,d1-dM-0.05,C.timberD,TM.wood);
    // rendered chimney with a small tiled hood (2008 + 0934: above "CK" of the lettering)
    const sc=clamp(sW+4.8*kf,sS+1.2,sN-1.2),dcc=dc+0.3;
    lbox(O,sc,dcc,yE+0.6,0.66,yR+1.0-(yE+0.6),0.66,C.stoneW,TM.rubble);lbox(O,sc,dcc,yR+1.0,0.8,0.09,0.8,C.stone,TM.ashlar,true);
    for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]])lbox(O,sc+i*0.26,dcc+j*0.26,yR+1.09,0.08,0.24,0.08,C.render,TM.plaster);
    const hA=L3(sc-0.42,dcc-0.42,yR+1.33),hB=L3(sc+0.42,dcc-0.42,yR+1.33),hC=L3(sc+0.42,dcc+0.42,yR+1.33),hD=L3(sc-0.42,dcc+0.42,yR+1.33),hR1=L3(sc-0.42,dcc,yR+1.55),hR2=L3(sc+0.42,dcc,yR+1.55);
    q4(O,hA,hB,hR2,hR1,[0,0],[0.84,0],[0.84,0.5],[0,0.5],C.tileD,TM.tiles,0,[0,1,-1]);q4(O,hC,hD,hR1,hR2,[0,0],[0.84,0],[0.84,0.5],[0,0.5],C.tileD,TM.tiles,0,[0,1,1]);
    t3(O,hD,hA,hR1,[0,0],[0.84,0],[0.42,0.2],C.render,TM.plaster,NS());t3(O,hB,hC,hR2,[0,0],[0.84,0],[0.42,0.2],C.render,TM.plaster,NN());
    SB.roof={yE:yF+yE,yR:yF+yR,dRb:+(dRb-dF).toFixed(2)};SB.pts={chimTop:L3(sc,dcc,yR+1.55),eaveSW:L3(s0,d1,yE),eaveSE:L3(s1,d1,yE),ridgeW:R1,ridgeE:R2,deckW:L3(sW,dBal,H.deck),deckE:L3(sE,dBal,H.deck),footW:L3(sW,dM,0),footE:L3(sE,dM,0)}}
  // flat roof with a low parapet over the rear strip
  {const rp=clipBack(ps,dRb+0.02);if(rp.length>2){const yr=yF+H.wall1+0.06;const tris=triangulate([rp]);for(const t of tris){let [a,b,c]=t;const cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(cr>0){const q=b;b=c;c=q}
      O.tri([a[0],yr,a[1]],[b[0],yr,b[1]],[c[0],yr,c[1]],[a[0]/2,a[1]/2],[b[0]/2,b[1]/2],[c[0]/2,c[1]/2],hexc('#b8b8b3'),RECT[TM.plaster],0,true)}
    for(let i=0;i<rp.length;i++){const a=rp[i],c=rp[(i+1)%rp.length];if(Math.abs(D_(a)-dRb-0.02)<0.05&&Math.abs(D_(c)-dRb-0.02)<0.05)continue;const L=Math.hypot(c[0]-a[0],c[1]-a[1]);if(L<0.05)continue;
      const on=[(c[1]-a[1])/L,-(a[0]-c[0])/L*-1];const out=[on[0],0,on[1]];vrect(O,S_(a),D_(a),S_(c),D_(c),H.wall1,H.wall1+0.42,out,shade(C.clad,0.95),TM.wood);
      const m=[(a[0]+c[0])/2,(a[1]+c[1])/2];O.box(m[0],yF+H.wall1+0.45,m[1],L+0.1,0.06,0.22,Math.atan2(-(c[1]-a[1]),c[0]-a[0]),C.stoneW,RECT[TM.ashlar],1)}}}

  /* ===== lettering ===== */
  {const sm=sW+4.75*kf,L=Math.min(5.3,sE-sW-1);tquad(sm-L/2,dM+0.026,sm+L/2,dM+0.026,H.glass1+0.03,H.wall1+0.01,ruv('A'),NE());SB.fascia={s0:+(sm-L/2-sW).toFixed(2),s1:+(sm+L/2-sW).toFixed(2)};
    SB.pts=Object.assign(SB.pts||{},{letL:L3(sm-L/2,dM,(H.glass1+H.wall1)/2),letR:L3(sm+L/2,dM,(H.glass1+H.wall1)/2)})}
  {const poi=(typeof MAP!=='undefined'&&MAP.pois||[]).find(p=>p.id==='special:starbucks'),L=3.1;tquad(doorS-L/2,dF+0.065,doorS+L/2,dF+0.065,H.gfTop+0.03,H.beam-0.03,ruv('B'),NE());SB.door=W2(doorS,dF);
    // register the real door in the runtime "what was built" registry (tools/data/compare_runtime.py); MAP data still has it on b426 until data moves it (ORDERS_DONE 2026-12-05)
    if(typeof BLD!=='undefined'&&BLD&&Array.isArray(BLD.shops)){const c=W2(doorS,dF+0.07),dr=W2(doorS,dF+0.4),r2=v=>Math.round(v*100)/100;BLD.shops.push({name:poi?poi.name:'STARBUCKS COFFEE',x:r2(c[0]),z:r2(c[1]),nx:r2(F.nx),nz:r2(F.nz),door:[r2(dr[0]),r2(dr[1])],w:L,cat:'cafe',b:427,mapB:poi?poi.b:null,src:'lm-starbucks',id:poi?poi.id:'special:starbucks',special:'starbucks',kind:'shop',by:'lm-starbucks'})}
    // runtime correction (until data moves it, ORDERS_DONE 2026-12-05): MAP.special.starbucks still puts the door on b426's lane side; interiors (door), map marker, missions
    // and the IB student read it after buildBuildings(), so point it at the real door. x,z = facade point, door = 2.4 m outside (same convention as the map record).
    {const sp=typeof MAP!=='undefined'&&MAP.special&&MAP.special.starbucks;if(sp&&SB.src.pavilion==='map'){const r2=v=>Math.round(v*100)/100,f=W2(doorS,dF+0.06),o=W2(doorS,dF+2.4);
      SB.specialWas={x:sp.x,z:sp.z,nx:sp.nx,nz:sp.nz,door:sp.door&&sp.door.slice()};Object.assign(sp,{x:r2(f[0]),z:r2(f[1]),nx:r2(F.nx),nz:r2(F.nz),door:[r2(o[0]),r2(o[1])]});SB.specialMoved=true}}}

  /* ===== b426 unit, courtyard + lane + terrace ===== */
  const puS=clipHP(pu,SPLIT_P,SPLIT_N),puN=clipHP(pu,SPLIT_P,[-SPLIT_N[0],-SPLIT_N[1]]);SB.split={south:puS.length,north:puN.length};
  buildUnit(puS.length>2?puS:pu);
  buildCourt(ps,pu,puS.length>2?puS:pu,puN,yPave,H,doorS);
  /* text mesh */
  if(TXT.i.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(TXT.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(TXT.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(TXT.u,2));g.setIndex(TXT.i);g.computeBoundingSphere();
    const mat=signAtlas();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;m.onBeforeRender=()=>{const nt=typeof SKY!=='undefined'?SKY.night:0;mat.emissiveIntensity=nt*1.15};scene.add(m);ch.detail.push(m);SB.textMesh=m}
  if(GLS.i.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(GLS.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(GLS.n,3));g.setIndex(GLS.i);g.computeBoundingSphere();
    const mat=new THREE.MeshStandardMaterial({color:0xc4d2d4,roughness:0.04,metalness:0.15,transparent:true,opacity:0.17,depthWrite:false,side:THREE.DoubleSide});if(typeof useEnv==='function')useEnv(mat);
    const m=new THREE.Mesh(g,mat);m.renderOrder=2;scene.add(m);ch.detail.push(m);SB.glassMesh=m}
  // night light: the shop windows light the terrace
  if(typeof addLight==='function')for(const q of SEG)if(q[0]==='b'){const m=W2((q[1]+q[2])/2,dF+2.2);addLight(m[0],m[1],6.5,1,0.75)}
  SB.built=true;SB.ms=Math.round(performance.now()-t0)}

/* ---------- b426 (OSM way/1076768349): single-storey unit, Commons 0934 — light render, glazed timber shopfronts and a dark awning on the lane side, flat roof ---------- */
function buildUnit(pu){const n=pu.length,H1=3.05,PAR=0.22,toLane=[0.931,0.366];let ymax=-1e9;for(const p of pu)ymax=Math.max(ymax,terr(p[0],p[1])+COURTLVL+0.025);const y0=ymax+0.03;
  const W=(p,y)=>[p[0],y,p[1]],rend=hexc('#d9d3c6'),cv=hexc('#121313');let dLine=-1e9;const lane=[];
  for(let i=0;i<n;i++){const a=pu[i],c=pu[(i+1)%n],dx=c[0]-a[0],dz=c[1]-a[1],L=Math.hypot(dx,dz);if(L<0.05)continue;const on=[dz/L,-dx/L],out=[on[0],0,on[1]];const k=on[0]*toLane[0]+on[1]*toLane[1];
    const wall=(ya,yb,col,tile,ru)=>q4(O,W(a,ya),W(c,ya),W(c,yb),W(a,yb),[0,0],[ru||L,0],[ru||L,ru?1:yb-ya],[0,ru?1:yb-ya],col,tile,0,out);
    wall(y0-0.8,y0+0.3,C.plinth,TM.rubble);
    if(k>0.8&&L>1.2){const o=0.07,A=[a[0]-on[0]*o,a[1]-on[1]*o],B=[c[0]-on[0]*o,c[1]-on[1]*o],np=Math.max(1,Math.round(L/1.5));
      q4(O,W(A,y0+0.3),W(B,y0+0.3),W(B,y0+2.6),W(A,y0+2.6),[0,0],[np,0],[np,1],[0,1],C1,RECT[T.sbFrench]?T.sbFrench:TM.wood,1,out);
      for(const p of [a,c])O.box(p[0]-on[0]*0.02,y0+1.45,p[1]-on[1]*0.02,0.12,2.3,0.12,Math.atan2(-dz,dx),C.timber,RECT[TM.wood],1);
      wall(y0+2.6,y0+H1,rend,TM.plaster);lane.push({a,c,on,L});dLine=Math.max(dLine,a[0]*toLane[0]+a[1]*toLane[1],c[0]*toLane[0]+c[1]*toLane[1])}
    else wall(y0+0.3,y0+H1,rend,TM.plaster);
    wall(y0+H1,y0+H1+PAR,rend,TM.plaster);const m=[(a[0]+c[0])/2,(a[1]+c[1])/2];O.box(m[0]+on[0]*0.02,y0+H1+PAR+0.03,m[1]+on[1]*0.02,L+0.06,0.06,0.26,Math.atan2(-dz,dx),C.stoneW,RECT[TM.ashlar],1)}
  // dark awning over the lane-side shopfronts, outer edge on one line (0934: one continuous dark canopy)
  for(const q of lane){const {a,c,on}=q;const da=Math.min(1.9,dLine+0.9-(a[0]*toLane[0]+a[1]*toLane[1])),dc=Math.min(1.9,dLine+0.9-(c[0]*toLane[0]+c[1]*toLane[1]));const ya=y0+2.98,yb=y0+2.3;
    const A2=[a[0]+toLane[0]*da,yb,a[1]+toLane[1]*da],C2=[c[0]+toLane[0]*dc,yb,c[1]+toLane[1]*dc];
    q4(O,W(a,ya),W(c,ya),C2,A2,[0,0],[q.L,0],[q.L,1],[0,1],cv,T.sbCanvas,0,[on[0]*0.5,1,on[1]*0.5]);q4(O,A2,C2,W(c,ya-0.01),W(a,ya-0.01),[0,0],[q.L,0],[q.L,1],[0,1],shade(cv,0.6),T.sbCanvas,0,[0,-1,0]);
    q4(O,[A2[0],yb-0.22,A2[2]],[C2[0],yb-0.22,C2[2]],C2,A2,[0,0],[q.L,0],[q.L,0.22],[0,0.22],shade(cv,0.85),T.sbCanvas,0,[toLane[0],0,toLane[1]])}
  // flat roof
  {const tris=triangulate([pu]);for(const t of tris){let [a,b,c]=t;const cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(cr>0){const q=b;b=c;c=q}
    O.tri([a[0],y0+H1+0.05,a[1]],[b[0],y0+H1+0.05,b[1]],[c[0],y0+H1+0.05,c[1]],[a[0]/2,a[1]/2],[b[0]/2,b[1]/2],[c[0]/2,c[1]/2],hexc('#a9a7a1'),RECT[TM.plaster],0,true)}}
  for(let i=0;i<n;i++){const a=pu[i],c=pu[(i+1)%n];addSeg(a[0],a[1],c[0],c[1],'b')}
  if(typeof addLight==='function'&&lane.length){const q=lane[Math.floor(lane.length/2)];addLight((q.a[0]+q.c[0])/2+toLane[0]*1.5,(q.a[1]+q.c[1])/2+toLane[1]*1.5,5,1,0.6)}
  SB.unit={h:H1,shopfronts:lane.length,y0:+y0.toFixed(2)}}

/* ---------- courtyard (street -> villa front), lane (b426 | villa west wall) and the Starbucks terrace (villa north wall | pavilion front) ---------- */
function buildCourt(ps,pu,puS,puN,yPave,H,doorS){const Y=p=>terr(p[0],p[1])+COURTLVL+0.025;
  const rlB=(typeof MAP!=='undefined'&&MAP.buildings||[]).find(b=>b[11]&&b[11].id==='w1076768348');let rl=rlB?unp(rlB[10]):RL0;
  const snap=pts=>pts.map(p=>{let bd=1e9,bp=p;for(const q of rl){const d=Math.hypot(q[0]-p[0],q[1]-p[1]);if(d<bd){bd=d;bp=q}}return bd<1.5?bp:p});
  const rlFront=snap([[172.8,66.4],[170.6,65.7],[170.1,67.3],[166.3,66.1],[166.8,64.5],[161.5,62.8]]),rlNorth=snap([[166.1,48.7],[167.5,49.1],[168.8,45.2],[177.9,48.2]]);
  // the b426 lane side: its vertices from the NW corner over the east side to the SE corner
  const near=(a,q)=>{let bi=0,bd=1e9;a.forEach((p,i)=>{const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<bd){bd=d;bi=i}});return bi};
  const iNW=near(puS,SPLIT_P),iSE=near(puS,[156.0,69.2]);const walk=st=>{const o=[];for(let i=iNW,k=0;k<puS.length;k++,i=(i+puS.length+st)%puS.length){o.push(puS[i]);if(i===iSE)break}return o};const mx=a=>a.reduce((t,p)=>t+p[0],0)/a.length;
  const fw=walk(1),bw=walk(-1),uE=mx(fw)>mx(bw)?fw:bw;// the walk that runs along the east (lane) side
  const fa=ps[F.fi],fc=ps[(F.fi+1)%ps.length],pE=fa[0]>fc[0]?fa:fc,pW=fa[0]>fc[0]?fc:fa;
  const ring=[...STREET_W,...STREET_E,B423C,...rlFront,...rlNorth,[179.3,47.2],[179.0,41.6],pE,pW,[161.0,38.6],[158.9,44.6],[154.6,50.2],...(puN.length>2?(()=>{const w=puN.filter(p=>Math.abs(p[0]-SPLIT_P[0])+Math.abs(p[1]-SPLIT_P[1])>0.05&&Math.abs((p[0]-SPLIT_P[0])*SPLIT_N[0]+(p[1]-SPLIT_P[1])*SPLIT_N[1])<0.005);const nw=puN[near(puN,[156.0,53.7])];return[nw,...w]})():[]),...uE];
  const clean=[];for(const p of ring){const q=clean[clean.length-1];if(!q||Math.hypot(q[0]-p[0],q[1]-p[1])>0.05)clean.push(p)}
  if(Math.hypot(clean[0][0]-clean[clean.length-1][0],clean[0][1]-clean[clean.length-1][1])<0.05)clean.pop();if(polyArea(clean)<0)clean.reverse();
  const tris=triangulate([clean]);let nt=0;for(const t of tris){const out=[];subdiv(t[0],t[1],t[2],2.5,out);for(let i=0;i<out.length;i+=3){let a=out[i],b=out[i+1],c=out[i+2];const cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(cr>0){const q=b;b=c;c=q}
      const uv=p=>[S_(p)/3.0,D_(p)/3.0];O.tri([a[0],Y(a),a[1]],[b[0],Y(b),b[1]],[c[0],Y(c),c[1]],uv(a),uv(b),uv(c),C1,RECT[T.sbFlags],0,true);nt++}}
  SB.court={ring:clean,tris:nt,y:yPave};
  if(typeof MAP!=='undefined'&&Array.isArray(MAP.garden_trees)){const n0=MAP.garden_trees.length;MAP.garden_trees=MAP.garden_trees.filter(t=>{const x=t[0]/10,z=t[1]/10;return !(pip(clean,x,z)||pip(ps,x,z)||pip(pu,x,z))});SB.treesRemoved=n0-MAP.garden_trees.length}
  const segL=(P,Q,w,h,col,tile)=>{const dx=Q[0]-P[0],dz=Q[1]-P[1],L=Math.hypot(dx,dz);const ry=Math.atan2(-dz,dx);const y=Math.max(terr(P[0],P[1]),terr(Q[0],Q[1]))+COURTLVL;O.box((P[0]+Q[0])/2,y+h/2-0.08,(P[1]+Q[1])/2,L,h+0.08,w,ry,col,RECT[tile],1)};
  // street-edge stone planter troughs with clipped shrubs on the west wall segment (2008 photo foreground), replacing the generic wall there
  if(typeof MAP!=='undefined'&&MAP.walls)for(const w of MAP.walls){const pts=unp(w[1]);if(pts.length>=2&&pts.every(p=>Math.hypot(p[0]-160.2,p[1]-72.0)<5))w[1]=[]}
  {const P0=STREET_W[0],P1=STREET_W[STREET_W.length-1],dx=P1[0]-P0[0],dz=P1[1]-P0[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L;const ix=NIN[0],iz=NIN[1];
    const nT=3,gap=0.35,tl=(L-0.2-gap*(nT-1))/nT;for(let k=0;k<nT;k++){const t0=0.1+k*(tl+gap),tm=t0+tl/2;const x=P0[0]+ux*tm+ix*0.38,z=P0[1]+uz*tm+iz*0.38;const y=terr(x,z)+COURTLVL;
      O.box(x,y+0.31,z,tl,0.62,0.7,Math.atan2(-uz,ux),C.trough,RECT[TM.ashlar],1);O.box(x,y+0.6,z,tl-0.12,0.04,0.58,Math.atan2(-uz,ux),hexc('#4a3b2c'),RECT[TM.soil||T.soil],1);
      shrubRow(x,y+0.62,z,ux,uz,tl-0.2,0.5,0.55,k*7+1);for(const s of[-1,1])addSeg(x-ux*tl/2+ix*0.35*s,z-uz*tl/2+iz*0.35*s,x+ux*tl/2+ix*0.35*s,z+uz*tl/2+iz*0.35*s,'w');
      placed('planter',x,z,'Kassaveti 19 street planter','lm-starbucks (photo starbucks_01)')}
    segL([P0[0]+ix*0.02,P0[1]+iz*0.02],[P1[0]+ix*0.02,P1[1]+iz*0.02],0.3,0.12,hexc('#b9b4aa'),TM.curb||T.curb)}
  // gate piers (rusticated stone, 1.25 m) either side of the courtyard entrance, with the address plate
  {const gx=GATE[1][0]-GATE[0][0],gz=GATE[1][1]-GATE[0][1],gl=Math.hypot(gx,gz),ux=gx/gl,uz=gz/gl,ry=Math.atan2(-uz,ux);
    for(const p of GATE){const x=p[0]+NIN[0]*0.25,z=p[1]+NIN[1]*0.25,y=terr(x,z)+COURTLVL;O.box(x,y+0.6,z,0.5,1.25,0.5,ry,C.stoneW,RECT[TM.rubble],1);O.box(x,y+1.27,z,0.6,0.1,0.6,ry,C.trough,RECT[TM.ashlar],1);addBoxC(x,z,0.27,'w')}
    const p=GATE[0],x=p[0]+NIN[0]*0.25-NIN[0]*0.255,z=p[1]+NIN[1]*0.25-NIN[1]*0.255,y=terr(p[0],p[1])+COURTLVL;const A=[x-ux*0.2,y+0.78,z-uz*0.2],B=[x+ux*0.2,y+0.78,z+uz*0.2];
    textQuad(A,B,[B[0],B[1]+0.1,B[2]],[A[0],A[1]+0.1,A[2]],ruv('E'),[-NIN[0],0,-NIN[1]])}

  /* --- Starbucks terrace in front of the pavilion: bistro tables, slatted chairs (NPC seats), charcoal umbrellas, timber planter boxes, A-frame --- */
  const dF=F.dF,sW=F.sW,kf=(F.sE-F.sW)/13.85;const seats=[],G=CUT;const yL=(s,d)=>{const p=W2(s,d);return Y(p)-yF};
  const tables=[[1.25,0.95,2],[8.45,0.95,2],[12.0,0.95,2],[2.0,3.7,4],[7.3,3.7,4],[11.2,3.7,4],[0.9,7.2,4]];
  for(const [a,dd,nc] of tables){const s=sW+a*kf,d=dF+dd,p=W2(s,d),y=yL(s,d);const tt=hf(Math.round(s*13+d*7));
    lbox(G,s,d,y+0.72,0.72,0.04,0.72,C.table,TM.wood,true);lbox(G,s,d,y+0.04,0.07,0.68,0.07,C.iron,T.metal);lbox(G,s,d,y,0.46,0.04,0.46,C.iron,T.metal);
    addBoxC(p[0],p[1],0.38,'p');placed('table',p[0],p[1],'Starbucks terrace table','lm-starbucks (photos starbucks_01 + Commons 0934, estimated layout)');
    const ang=nc===2?[Math.PI/2,-Math.PI/2]:nc===3?[0,Math.PI/2,-Math.PI/2]:[0,Math.PI/2,Math.PI,-Math.PI/2];
    for(const a0 of ang){const ox=Math.sin(a0),od=Math.cos(a0);const cs=s+ox*0.62,cd=d+od*0.62;chair(G,cs,cd,y,Math.atan2(-ox,-od)+(tt-0.5)*0.25);
      const w=W2(cs,cd);const yaw=Math.atan2(-(ox*F.tx+od*F.nx),-(ox*F.tz+od*F.nz));seats.push({x:w[0],z:w[1],yaw,seatH:0.45,kind:'chair',name:'Starbucks',table:[p[0],p[1]]})}}
  for(const [a,dd,sz] of [[2.0,3.7,3.0],[7.3,3.7,3.0],[11.2,3.7,2.8],[0.9,7.2,3.0]]){const s=sW+a*kf,d=dF+dd,p=W2(s,d);umbrella(s,d,yL(s,d),sz,false);addBoxC(p[0],p[1],0.12,'p')}
  for(const [a,dd,l] of [[2.45,0.5,0.9],[6.5,0.5,0.6],[10.4,0.5,0.6]]){const s=sW+a*kf,d=dF+dd,y=yL(s,d);lbox(O,s,d,y,l,0.5,0.42,C.planter,TM.wood);
    for(let k=0;k<3;k++)lbox(O,s,d+0.215,y+0.06+k*0.15,l-0.02,0.012,0.01,shade(C.planter,0.7),TM.wood);const w=W2(s,d);shrubRow(w[0],yF+y+0.5,w[1],F.tx,F.tz,l-0.15,0.36,0.42,Math.round(s*10));addBoxC(w[0],w[1],0.3,'p')}
  {const s=doorS+1.45,d=dF+1.55,y=yL(s,d);const A=L3(s-0.3,d+0.18,y),B=L3(s+0.3,d+0.18,y),Cc=L3(s+0.3,d,y+0.95),D=L3(s-0.3,d,y+0.95);
    textQuad(A,B,Cc,D,ruv('D'),NE());const A2=L3(s+0.3,d-0.18,y),B2=L3(s-0.3,d-0.18,y);q4(G,A2,B2,D,Cc,[0,0],[0.6,0],[0.6,0.95],[0,0.95],hexc('#2c2b28'),TM.wood,0,NW());
    beam(G,L3(s-0.31,d+0.19,y),L3(s-0.31,d,y+0.96),0.03,0.03,C.timber,TM.wood);beam(G,L3(s+0.31,d+0.19,y),L3(s+0.31,d,y+0.96),0.03,0.03,C.timber,TM.wood)}
  // cast-iron lanterns: terrace (lane mouth) + gate; the step-foot lanterns are lm-ralphlauren's
  for(const p of [W2(sW-0.6,dF+6.3),[163.78,72.62]])lantern(p[0],p[1],Y(p));
  // litter bin by the street planters (photo)
  {const p=[163.0,72.2],y=Y(p);O.cyl(p[0],y,p[1],0.22,0.24,0.9,10,hexc('#3a3d3b'),RECT[T.metal],true,0,1);addBoxC(p[0],p[1],0.24,'p')}
  // the tall courtyard pine (2008 photo: trunk left of the pavilion front; Commons 0934: ~18 m crown left of the villa)
  if(typeof treeGeo==='function'&&typeof treeChunk==='function'){const p=[159.8,48.6];plantOne(p[0],p[1],'pine',1.25);addBoxC(p[0],p[1],0.4,'t');placed('tree',p[0],p[1],'pine','lm-starbucks (photos starbucks_01 + Commons 0934)')}
  if(puN.length>2){let k=0;for(const [x,z,sz] of [[157.2,56.9,2.6],[156.5,60.6,2.6],[160.2,54.0,2.6]]){if(!pip(puN,x,z)&&!pip(SB.court.ring,x,z))continue;/* (160.2,54.0) = the 2008 photo's near umbrella */const s=S_([x,z]),d=D_([x,z]),y=yL(s,d);k++;
      lbox(G,s,d,y+0.72,0.72,0.04,0.72,C.table,TM.wood,true);lbox(G,s,d,y+0.04,0.07,0.68,0.07,C.iron,T.metal);lbox(G,s,d,y,0.46,0.04,0.46,C.iron,T.metal);addBoxC(x,z,0.38,'p');
      for(const a0 of [0,Math.PI/2,Math.PI,-Math.PI/2]){const ox=Math.sin(a0),od=Math.cos(a0),cs=s+ox*0.62,cd=d+od*0.62;chair(G,cs,cd,y,Math.atan2(-ox,-od));const w=W2(cs,cd);
        seats.push({x:w[0],z:w[1],yaw:Math.atan2(-(ox*F.tx+od*F.nx),-(ox*F.tz+od*F.nz)),seatH:0.45,kind:'chair',name:'Kassaveti 19 courtyard',table:[x,z]})}
      umbrella(s,d,y,sz,false);placed('table',x,z,'Kassaveti 19 open terrace (b426 north)','lm-starbucks (photos starbucks_01 + Commons 0934)')}SB.openTables=k}
  if(typeof SEATS!=='undefined')for(const q of seats)SEATS.push(q);SB.seats=seats.length}

function chair(G,s,d,y,yawLocal){// slatted dark-timber café chair, seat 0.45 m; yawLocal: facing direction in the local frame (0 = +d)
  const fs=Math.sin(yawLocal),fd=Math.cos(yawLocal),rs=fd,rd=-fs;const P=(a,b,h)=>L3(s+fs*a+rs*b,d+fd*a+rd*b,y+h);
  for(const [a,b] of [[0.19,0.19],[0.19,-0.19],[-0.19,0.19],[-0.19,-0.19]])beam(G,P(a,b,0),P(a,b,0.43),0.035,0.035,C.chair,TM.wood);
  for(let k=0;k<4;k++){const a=-0.2+k*0.135;beam(G,P(a,-0.22,0.44),P(a,0.22,0.44),0.03,0.11,C.chair,TM.wood)}
  for(const b of[0.19,-0.19])beam(G,P(-0.19,b,0.43),P(-0.24,b,0.86),0.035,0.035,C.chair,TM.wood);for(let k=0;k<3;k++){const h=0.58+k*0.1;beam(G,P(-0.2-(h-0.43)*0.12,-0.2,h),P(-0.2-(h-0.43)*0.12,0.2,h),0.025,0.065,C.chair,TM.wood)}}
function umbrella(s,d,y,sz,small,szD){const h=small?1.95:2.5,yc=y+h-0.15,ya=y+h+(small?0.25:0.35),hs=sz/2,hd=(szD||sz)/2;const G=CUT;
  lbox(G,s,d,y,0.5,0.07,0.5,hexc('#2b2b2a'),T.metal);beam(G,L3(s,d,y+0.05),L3(s,d,ya+0.1),0.05,0.05,hexc('#cfc9bd'),T.metal);
  const cor=[[-hs,-hd],[hs,-hd],[hs,hd],[-hs,hd]],apex=L3(s,d,ya);
  for(let k=0;k<4;k++){const [a0,b0]=cor[k],[a1,b1]=cor[(k+1)%4];const A=L3(s+a0,d+b0,yc),B=L3(s+a1,d+b1,yc);const mid=[(a0+a1)/2,(b0+b1)/2];const out=[mid[0]*F.tx+mid[1]*F.nx,1.5,mid[0]*F.tz+mid[1]*F.nz];
    t3(O,A,B,apex,[0,0],[1,0],[0.5,0.6],C.green,T.sbCanvas,out);t3(O,B,A,[apex[0],apex[1]-0.02,apex[2]],[0,0],[1,0],[0.5,0.6],shade(C.green,0.62),T.sbCanvas,[-out[0],-1,-out[2]]);
    // valance: canvas inside, lettering outside
    const yv=yF+yc-0.24,o=[out[0],0,out[2]];const A2=[A[0],yv,A[2]],B2=[B[0],yv,B[2]];q4(O,B,A,A2,B2,[0,0],[1,0],[1,0.2],[0,0.2],shade(C.green,0.7),T.sbCanvas,0,[-o[0],0,-o[2]]);
    const e=0.006,on=nrmz(o);const P=q=>[q[0]+on[0]*e,q[1],q[2]+on[2]*e];const side=Math.hypot(a1-a0,b1-b0);textQuad(P(A2),P(B2),P(B),P(A),side>2?ruv('C',0.04,0.96):ruv('C',0.002,0.02),o);
    // strut from the pole to the corner
    beam(G,L3(s,d,yc-0.55),L3(s+a0*0.96,d+b0*0.96,yc-0.01),0.025,0.025,hexc('#cfc9bd'),T.metal)}
  lbox(G,s,d,ya-0.02,0.12,0.1,0.12,C.greenD,T.sbCanvas)}
function lantern(x,z,y){const G=O,ic=C.iron;G.cyl(x,y,z,0.15,0.11,0.55,10,ic,RECT[T.metal],false,0,1);G.cyl(x,y+0.55,z,0.06,0.05,2.55,8,ic,RECT[T.metal],false,0,1);G.cyl(x,y+3.08,z,0.1,0.07,0.1,8,ic,RECT[T.metal],false,0,1);
  G.box(x,y+3.4,z,0.3,0.42,0.3,F.ry,[1,0.93,0.78],RECT[T.white],1,1);for(const [i,j] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const px=x+(F.tx*i+F.nx*j)*0.155,pz=z+(F.tz*i+F.nz*j)*0.155;G.box(px,y+3.4,pz,0.03,0.46,0.03,F.ry,ic,RECT[T.metal],1)}
  G.cyl(x,y+3.61,z,0.25,0.04,0.22,4,ic,RECT[T.metal],true,0,1);G.cyl(x,y+3.83,z,0.03,0.0,0.14,6,ic,RECT[T.metal],true,0,1);addBoxC(x,z,0.15,'p');
  if(typeof addLight==='function')addLight(x,z,8,0,0.9);placed('lamp',x,z,'courtyard lantern','lm-starbucks (photo ralphlauren_03)')}
function shrubRow(x,y,z,ux,uz,len,depth,h,seed){// clipped evergreen shrubs: dark core + alpha-cut leaf cards
  const G=CUT;const nb=Math.max(1,Math.round(len/0.55));for(let k=0;k<nb;k++){const t=(k+0.5)/nb-0.5;const cx=x+ux*t*len,cz=z+uz*t*len;const r=0.32+hf(seed*31+k)*0.12,hh=h*(0.75+hf(seed+k*7)*0.5);
    O.box(cx,y+hh*0.42,cz,r*1.5,hh*0.8,depth*0.8,Math.atan2(-uz,ux),shade(hexc('#3f5f30'),0.8+hf(k+seed)*0.25),RECT[T.hedge],1);
    for(let q=0;q<9;q++){const u=hf(seed*97+k*13+q),v=hf(seed*31+k*7+q*3),w=hf(seed*17+k*29+q*5);const th=u*TAU;const px=cx+Math.cos(th)*r*0.8*w,pz=cz+Math.sin(th)*depth*0.5*w,py=y+hh*(0.25+0.7*v);
      const sz=0.38+0.2*hf(q+k+seed),a=hf(q*7+seed+k)*TAU,ax=Math.cos(a)*sz/2,az=Math.sin(a)*sz/2,nn=nrmz([Math.cos(th),0.6,Math.sin(th)]);const c=shade(C.leaf,0.8+0.35*v);
      const o=G.v(px-ax,py-sz/2,pz-az,nn[0],nn[1],nn[2],0,0,c,RECT[T.leaves],0);G.v(px+ax,py-sz/2,pz+az,nn[0],nn[1],nn[2],1,0,c,RECT[T.leaves],0);G.v(px+ax,py+sz/2,pz+az,nn[0],nn[1],nn[2],1,1,c,RECT[T.leaves],0);G.v(px-ax,py+sz/2,pz-az,nn[0],nn[1],nn[2],0,1,c,RECT[T.leaves],0);G.i.push(o,o+1,o+2,o,o+2,o+3)}}}
function plantOne(x,z,kind,sc,sy){const G=treeGeo(kind,0),y=terr(x,z),rot=hf(Math.floor(x*13+z*7))*TAU;
  if(!sy&&Array.isArray(G)&&typeof lodPool==='function'){const d=(typeof TREE_D!=='undefined'&&TREE_D[kind])||[60,130];// same LOD pool path as 45_trees plantTrees()
    lodPool([[x,y,z,rot,sc,1,1]],[{geos:[[G[0].solid,MAT.atlas],[G[0].leaf,MAT.leaf]],d:d[0],cast:true},{geos:[[G[1].leaf,MAT.leaf]],d:d[1],cast:true},{geos:[[G[2].leaf,MAT.leaf]],d:0,cast:false}]);
    if(typeof updateTreeLOD==='function')updateTreeLOD(x,z,true);return}
  const Gt=Array.isArray(G)?G[0]:G,c=treeChunk(x,z);const m=new THREE.Matrix4(),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),rot);
  m.compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(sc,sy||sc,sc));for(const [geo,mat] of [[Gt.solid,MAT.atlas],[Gt.leaf,MAT.leaf]]){if(!geo)continue;const im=new THREE.InstancedMesh(geo,mat,1);im.setMatrixAt(0,m);im.castShadow=true;im.frustumCulled=false;c.detail.push(im);scene.add(im)}}

LM.register({id:'starbucks',at:[[156.5,61.5],[170.5,33.5]],build(ctx){try{build(ctx)}catch(e){console.error('lm-starbucks build failed',e);throw e}}});
})();
