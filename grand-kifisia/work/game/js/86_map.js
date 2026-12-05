'use strict';
/* Grand Kifisia — vector map drawn from MAP data (shared by the radar and the pause-menu map), points of interest,
   routing on the real road graph (route()), waypoints and GPS state. See docs/GAMEPLAY.md. */

/* ============================== MAP GEOMETRY (Path2D, world metres) ============================== */
const MAPV={ready:false,areas:{},roads:[],labels:[],cells:new Map(),tile:null,tctx:null,tcx:1e9,tcz:1e9,bbox:[0,0,1,1]};
const POIS=[];// every named shop / amenity from the map: {x,z,nx,nz,name,kind,cat,b,special}
const PLACES=[];// landmarks shown on the map: {x,z,name,icon,col}
const MAPCOL={bg:'#10151b',side:'#222932',bld:'#3a4453',bldS:'#4a5564',park:'#1f4d2f',grass:'#255239',wood:'#173f27',scrub:'#2c3f2a',water:'#2a78b8',pool:'#3aa7d8',plaza:'#3b414a',parking:'#262c35',
  school:'#2a3040',sport:'#2a3040',rail:'#1a1f26',platform:'#4a4f58',pitch:'#2b5d7a',garden:'#225032'};
const ROADSTYLE=[/*0 primary*/['#f0c95c','#5d4a18',1],['#dfe5ec','#454d57',1],['#d3dae2','#454d57',1],['#a3adb9','#3a424c',1],['#a3adb9','#3a424c',1],['#737d8a','#30373f',0.8],
  /*6 pedestrian*/['#c2b28a','#4e452c',1],['#8a94a1',null,0.5],['#8a94a1',null,0.5],['#8a94a1',null,0.5]];
const POICAT={restaurant:'food',fast_food:'food',mythos:'food',kfc:'food',cafe:'cafe',coffee:'cafe',starbucks:'cafe',paul:'cafe',confectionery:'cafe',tea:'cafe',chocolate:'cafe',bar:'cafe',
  super:'market',clothes:'fashion',shoes:'fashion',bag:'fashion',jewelry:'fashion',fashion_accessories:'fashion',watches:'fashion',vintage:'fashion',optician:'fashion',gift:'fashion',
  cosmetics:'beauty',perfumery:'beauty',beauty:'beauty',hairdresser:'beauty',bank:'bank',bureau_de_change:'bank',hotel:'hotel',pharmacy:'health',clinic:'health',
  cinema:'culture',gallery:'culture',arts_centre:'culture',books:'culture'};
const CATSTYLE={food:['#ff8a3d','fork','Food'],cafe:['#c9925a','cup','Café & bakery'],market:['#5fd068','cart','Supermarket'],fashion:['#e879b9','bag','Shops'],beauty:['#b48cff','spark','Beauty'],bank:['#4fd1c5','euro','Bank'],
  hotel:['#6aa8ff','bed','Hotel'],health:['#ff6b6b','cross','Pharmacy'],culture:['#ffd166','film','Culture'],other:['#8a94a1','dot','Other'],
  station:['#ffffff','train','Station'],school:['#9ad0ff','cap','School'],park:['#6bd08a','tree','Park'],square:['#d9d4c7','dot','Square'],mission:['#ffc832','star','Mission'],sport:['#ff9f43','ball','Court']};
/* two looks for the pause-menu map (SETTINGS.mapStyle): 'street' (default: a light street atlas — pale land, white streets with grey casings, yellow main
   roads, green parks, blue water, coloured place pins with white pictograms) and 'night' (the dark look of the HUD; the radar always uses it). */
const MAPTHEMES={
  night:{area:MAPCOL,roads:ROADSTYLE,bg:'#10151b',side:'#222932',bld:'#3a4453',bldL:'#4a5565',bldS:'#4a5564',bldSL:'#ffc832',platform:'#4a4f58',railC:'#0b0e12',railD:'#cfd5dc',
    isaF:'rgba(120,180,255,.10)',isaL:'rgba(154,208,255,.8)',dim:'rgba(6,8,12,.62)',street:'#eef2f6',main:'#fff3cf',poi:'#cfd6de',place:'#fff',mis:'#fff',misOn:'#ffc832',done:'#8fa08f',
    halo:'rgba(8,11,16,.92)',ring:'rgba(8,11,16,.9)',ink:'#10151b',inkL:'#10151b',ui:'#fff',wp:'#39b6ff',wpTxt:'#9fdcff',gpsC:'rgba(8,11,16,.85)',obj:'#ffc832',
    me:'#fff',meL:'#10151b',meH:'rgba(255,255,255,.18)',hl:'#ffc832'},
  street:{area:{parking:'#e3e6ea',school:'#ebe6f3',sport:'#dcefe1',rail:'#e4e2de',plaza:'#e7e3da',scrub:'#d8ead2',grass:'#d3ebd5',garden:'#cfe9cf',park:'#c4e5c8',wood:'#b6dcbc',
      water:'#a4d4f7',pool:'#93cdf2',pitch:'#b5e0bf'},
    roads:[['#ffd970','#e6ad2e',1],['#ffffff','#cfd3d8',1],['#ffffff','#cfd3d8',1],['#ffffff','#d5d8dd',1],['#ffffff','#d5d8dd',1],['#fbfbfc','#d9dce0',0.8],
      ['#f4efe3','#d9cfb8',1],['#a7adb4',null,0.5],['#a7adb4',null,0.5],['#a7adb4',null,0.5]],
    bg:'#f1f3f4',side:'#e9ebee',bld:'#dfe1e5',bldL:'#c9ccd1',bldS:'#fbe3bd',bldSL:'#e09a1e',platform:'#cdd1d6',railC:'#8d939b',railD:'#ffffff',
    isaF:'rgba(66,133,244,.07)',isaL:'rgba(66,133,244,.75)',dim:'rgba(255,255,255,.5)',street:'#3c4043',main:'#202124',poi:'#4a4f55',place:'#202124',mis:'#202124',misOn:'#b06f00',done:'#7d8b7d',
    halo:'rgba(255,255,255,.96)',ring:'rgba(255,255,255,.98)',ink:'#ffffff',inkL:'#2a2f35',ui:'#3c4043',wp:'#1a73e8',wpTxt:'#1558b0',gpsC:'rgba(255,255,255,.95)',obj:'#f2a900',
    me:'#1a73e8',meL:'#ffffff',meH:'rgba(26,115,232,.20)',hl:'#e8710a'}};
let MT=MAPTHEMES.night;/* theme of the drawing in progress (bigMapDraw sets it; the radar resets it to night) */
const mapStyleName=()=>SETTINGS.mapStyle==='night'?'night':'street';
function setMapStyle(n){SETTINGS.mapStyle=n==='night'?'night':'street';try{saveSettings()}catch(e){}if(BM.g)bigMapDraw()}
const latin=s=>isGreek(s)?greeklish(s):s;
function mapPoly(P,ring){for(let i=0;i<ring.length;i++){const p=ring[i];i?P.lineTo(p[0],p[1]):P.moveTo(p[0],p[1])}P.closePath()}
function buildMapCanvas(){const [bx0,bz0,bx1,bz1]=BOUNDS;
  let minx=1e9,maxx=-1e9,minz=1e9,maxz=-1e9;for(const r of playPolys)for(const p of r){minx=Math.min(minx,p[0]);maxx=Math.max(maxx,p[0]);minz=Math.min(minz,p[1]);maxz=Math.max(maxz,p[1])}MAPV.bbox=[minx,minz,maxx,maxz];
  MAPV.dim=new Path2D();MAPV.dim.rect(bx0-500,bz0-500,bx1-bx0+1000,bz1-bz0+1000);for(const r of playPolys)mapPoly(MAPV.dim,r);MAPV.edge=new Path2D();for(const r of playPolys)mapPoly(MAPV.edge,r);
  for(const a of MAP.areas){const k=a[0];if(!MAPCOL[k])continue;const P=MAPV.areas[k]||(MAPV.areas[k]=new Path2D());mapPoly(P,unp(a[1][0]))}
  {const P=MAPV.areas.pitch||(MAPV.areas.pitch=new Path2D());for(const p of MAP.pitches){const [x,z,L,W,ang]=p,ca=Math.cos(ang),sa=Math.sin(ang),c=(u,v)=>[x+ca*u-sa*v,z+sa*u+ca*v];mapPoly(P,[c(-L/2,-W/2),c(L/2,-W/2),c(L/2,W/2),c(-L/2,W/2)])}}
  MAPV.side=new Path2D();for(const sw of MAP.sidewalks)for(const r of sw)mapPoly(MAPV.side,unp(r));
  /* roads grouped by (class, width) so each group is one stroke call */
  const groups=new Map();ROADS.forEach((r,ri)=>{if(r.side<0&&r.ty===7)return;const w=Math.round(r.w*2)/2,key=r.ty+'|'+w;let g=groups.get(key);if(!g){g={ty:r.ty,w,P:new Path2D()};groups.set(key,g)}r.ps.forEach((p,i)=>{i?g.P.lineTo(p[0],p[1]):g.P.moveTo(p[0],p[1])})});
  MAPV.roads=[...groups.values()].sort((a,b)=>(b.ty-a.ty)||(a.w-b.w));
  MAPV.rail=new Path2D();for(const r of MAP.rail)unp(r).forEach((p,i)=>{i?MAPV.rail.lineTo(p[0],p[1]):MAPV.rail.moveTo(p[0],p[1])});
  if(STATION.platform){MAPV.plat=new Path2D();mapPoly(MAPV.plat,STATION.platform)}
  const specialB={};for(const k in SPECIAL)if(SPECIAL[k]&&SPECIAL[k].b!=null)specialB[SPECIAL[k].b]=k;
  MAPV.bldAll=new Path2D();MAPV.bldS=new Path2D();
  MAP.buildings.forEach((b,bi)=>{const co=unp(b[10]);if(co.length<3)return;mapPoly(specialB[bi]?MAPV.bldS:MAPV.bldAll,co);
    let cx=0,cz=0;for(const p of co){cx+=p[0];cz+=p[1]}cx/=co.length;cz/=co.length;const ck=Math.floor(cx/160)+','+Math.floor(cz/160);let cell=MAPV.cells.get(ck);if(!cell){cell={P:new Path2D(),x:Math.floor(cx/160)*160,z:Math.floor(cz/160)*160};MAPV.cells.set(ck,cell)}mapPoly(cell.P,co);
    /* points of interest: every shop sign in the map data */
    for(const s of (b[8]||[])){const e=s[0],a=co[e],c=co[(e+1)%co.length];if(!a||!c||!s[2])continue;const x=a[0]+(c[0]-a[0])*s[1],z=a[1]+(c[1]-a[1])*s[1];const l=Math.hypot(c[0]-a[0],c[1]-a[1])||1;let nx=-(c[1]-a[1])/l,nz=(c[0]-a[0])/l;if(pip(co,x+nx*0.8,z+nz*0.8)){nx=-nx;nz=-nz}
      const kind=s[5]||'',sp=SPECIAL[kind]?kind:null;POIS.push({x:sp?SPECIAL[sp].door[0]:x+nx*0.9,z:sp?SPECIAL[sp].door[1]:z+nz*0.9,nx:sp?SPECIAL[sp].nx:nx,nz:sp?SPECIAL[sp].nz:nz,name:sp?({mythos:'Mythos Plus',paul:'PAUL',starbucks:'Starbucks',kfc:'KFC',super:'AB Vasilopoulos'}[sp]):latin(s[2]),kind,cat:POICAT[kind]||'other',b:bi,special:sp})}});
  if(MAP.isa&&MAP.isa.poly){MAPV.isa=new Path2D();mapPoly(MAPV.isa,unp(MAP.isa.poly))}
  /* street-name labels (Latin letters), most important streets first */
  const seenL=[];ROADS.forEach(r=>{if(!r.name||r.ty>6||r.L<28)return;const m=atLen(r.ps,r.cum,r.L/2),a0=atLen(r.ps,r.cum,Math.max(0,r.L/2-12)),a1=atLen(r.ps,r.cum,Math.min(r.L,r.L/2+12));MAPV.labels.push({t:latin(r.name),x:m[0],z:m[1],a:Math.atan2(a1[1]-a0[1],a1[0]-a0[0]),L:r.L,ty:r.ty})});
  MAPV.labels.sort((a,b)=>(a.ty-b.ty)||(b.L-a.L));
  /* landmarks */
  const K=MAP.key||{};const add=(k,name,cat)=>{if(K[k])PLACES.push({x:K[k][0],z:K[k][1],name,cat})};
  add('platanos','Platanos Square','square');add('alsos','Alsos Kifisias','park');add('agora','Kifisia Agora','fashion');add('goulandris','Goulandris Museum','culture');add('kefalari','Kefalari Square','square');add('church','Agios Dimitrios Church','square');
  {const s=STATION.front||(K.station&&{x:K.station[0],z:K.station[1]});if(s)PLACES.push({x:s.x,z:s.z,name:'Kifisia Station · Line 1',cat:'station'})}
  if(MAP.isa)PLACES.push({x:MAP.isa.gate[0],z:MAP.isa.gate[1],name:'International School of Athens',cat:'school'});
  for(const p of MAP.pitches)if(p[5]==='multi'||p[5]==='basketball')PLACES.push({x:p[0],z:p[1],name:'Basketball court',cat:'sport',minor:true});
  MAPV.tile=document.createElement('canvas');MAPV.tile.width=MAPV.tile.height=640;MAPV.tctx=MAPV.tile.getContext('2d');mapC=MAPV.tile;
  navBuild();MAPV.ready=true}
/* draw the base map into a 2D context whose transform already maps world metres to pixels (pxm = pixels per metre) */
function drawMapBase(g,pxm,radar,vx0,vz0,vx1,vz1){const A=MAPV.areas,C=radar?MAPTHEMES.night:MT,AC=C.area,RS=C.roads,fill=(P,c,rule)=>{if(P){g.fillStyle=c;rule?g.fill(P,rule):g.fill(P)}};
  for(const k of['parking','school','sport','rail','plaza','scrub','grass','garden','park','wood','water','pool','pitch'])fill(A[k],AC[k]);
  if(!radar)fill(MAPV.side,C.side,'evenodd');
  g.lineCap='round';g.lineJoin='round';
  if(!radar)for(const gr of MAPV.roads){const st=RS[gr.ty];if(!st[1])continue;g.strokeStyle=st[1];g.lineWidth=Math.max(gr.w*st[2]+1.6,(gr.ty<=2?5:3.4)/pxm);g.stroke(gr.P)}
  for(const gr of MAPV.roads){const st=RS[gr.ty];if(gr.ty>=7){if(radar)continue;g.strokeStyle=st[0];g.lineWidth=Math.max(1.2,1.3/pxm);g.setLineDash([3,3]);g.stroke(gr.P);g.setLineDash([]);continue}
    g.strokeStyle=radar?(gr.ty===0?'#e9cf7e':gr.ty<=2?'#d9dee5':gr.ty===6?'#b9ab88':'#8f99a6'):st[0];g.lineWidth=radar?Math.max(gr.w*0.9,(gr.ty<=2?3.2:2.2)/pxm):Math.max(gr.w*st[2],(gr.ty<=2?3.2:2)/pxm);g.stroke(gr.P)}
  if(MAPV.plat)fill(MAPV.plat,C.platform);
  g.strokeStyle=C.railC;g.lineWidth=Math.max(2.6,3/pxm);g.stroke(MAPV.rail);g.strokeStyle=C.railD;g.lineWidth=Math.max(1.1,1.4/pxm);g.setLineDash([4,4]);g.stroke(MAPV.rail);g.setLineDash([]);
  g.fillStyle=radar?'#39424f':C.bld;g.strokeStyle=C.bldL;g.lineWidth=Math.max(0.35,0.7/pxm);
  for(const c of MAPV.cells.values()){if(c.x>vx1+60||c.x+220<vx0||c.z>vz1+60||c.z+220<vz0)continue;g.fill(c.P);if(!radar&&pxm>0.9)g.stroke(c.P)}
  if(!radar){g.fillStyle=C.bldS;g.fill(MAPV.bldS);g.strokeStyle=C.bldSL;g.lineWidth=Math.max(0.5,1.2/pxm);g.stroke(MAPV.bldS);
    if(MAPV.isa){g.fillStyle=C.isaF;g.fill(MAPV.isa);g.strokeStyle=C.isaL;g.lineWidth=Math.max(0.6,1.4/pxm);g.setLineDash([5,3]);g.stroke(MAPV.isa);g.setLineDash([])}}
  g.fillStyle=radar?'rgba(6,8,12,.5)':C.dim;g.fill(MAPV.dim,'evenodd')}
/* radar tile: a north-up bitmap around the player, re-rendered only when the player has moved away from its centre */
const TILE_PXM=2,TILE_SPAN=320;
function radarTile(x,z){if(!MAPV.ready)return null;if(Math.abs(x-MAPV.tcx)<24&&Math.abs(z-MAPV.tcz)<24)return MAPV.tile;MAPV.tcx=x;MAPV.tcz=z;const g=MAPV.tctx,h=TILE_SPAN/2;g.setTransform(1,0,0,1,0,0);g.fillStyle='#161b22';g.fillRect(0,0,640,640);
  g.setTransform(TILE_PXM,0,0,TILE_PXM,-(x-h)*TILE_PXM,-(z-h)*TILE_PXM);drawMapBase(g,TILE_PXM,true,x-h,z-h,x+h,z+h);return MAPV.tile}
/* small pictograms, drawn in a unit box centred on (x,y) with radius r */
function mapIcon(g,ic,x,y,r){g.save();g.translate(x,y);g.scale(r,r);g.lineWidth=0.2;g.lineCap='round';g.lineJoin='round';g.beginPath();
  if(ic==='fork'){g.moveTo(-0.35,-0.7);g.lineTo(-0.35,0.7);g.moveTo(-0.6,-0.7);g.lineTo(-0.6,-0.2);g.lineTo(-0.1,-0.2);g.lineTo(-0.1,-0.7);g.moveTo(0.45,0.7);g.lineTo(0.45,-0.7);g.quadraticCurveTo(0.05,-0.3,0.45,0.05);g.stroke()}
  else if(ic==='cup'){g.moveTo(-0.6,-0.35);g.lineTo(0.3,-0.35);g.lineTo(0.2,0.55);g.lineTo(-0.5,0.55);g.closePath();g.fill();g.beginPath();g.arc(0.38,0,0.26,-1.2,1.2);g.stroke();g.beginPath();g.moveTo(-0.3,-0.75);g.lineTo(-0.3,-0.55);g.moveTo(0,-0.75);g.lineTo(0,-0.55);g.stroke()}
  else if(ic==='cart'){g.moveTo(-0.75,-0.6);g.lineTo(-0.5,-0.6);g.lineTo(-0.3,0.2);g.lineTo(0.5,0.2);g.lineTo(0.7,-0.35);g.lineTo(-0.42,-0.35);g.stroke();g.beginPath();g.arc(-0.2,0.52,0.14,0,TAU);g.arc(0.42,0.52,0.14,0,TAU);g.fill()}
  else if(ic==='bag'){g.rect(-0.5,-0.25,1,0.85);g.fill();g.beginPath();g.arc(0,-0.25,0.3,Math.PI,0);g.stroke()}
  else if(ic==='spark'){for(let i=0;i<4;i++){const a=i*Math.PI/4;g.moveTo(Math.cos(a)*0.7,Math.sin(a)*0.7);g.lineTo(-Math.cos(a)*0.7,-Math.sin(a)*0.7)}g.stroke()}
  else if(ic==='euro'){g.arc(0.1,0,0.55,0.7,TAU-0.7);g.moveTo(-0.7,-0.15);g.lineTo(0.15,-0.15);g.moveTo(-0.7,0.15);g.lineTo(0.15,0.15);g.stroke()}
  else if(ic==='bed'){g.moveTo(-0.7,-0.5);g.lineTo(-0.7,0.6);g.moveTo(-0.7,0.25);g.lineTo(0.7,0.25);g.lineTo(0.7,0.6);g.stroke();g.beginPath();g.rect(-0.45,-0.15,0.4,0.3);g.rect(0.02,-0.02,0.66,0.2);g.fill()}
  else if(ic==='cross'){g.rect(-0.2,-0.65,0.4,1.3);g.rect(-0.65,-0.2,1.3,0.4);g.fill()}
  else if(ic==='film'){g.rect(-0.65,-0.45,1.3,0.9);g.stroke();g.beginPath();g.moveTo(-0.2,-0.22);g.lineTo(0.3,0);g.lineTo(-0.2,0.22);g.closePath();g.fill()}
  else if(ic==='train'){g.rect(-0.5,-0.7,1,1.05);g.fill();g.beginPath();g.moveTo(-0.3,0.4);g.lineTo(-0.55,0.75);g.moveTo(0.3,0.4);g.lineTo(0.55,0.75);g.stroke();g.globalCompositeOperation='destination-out';g.beginPath();g.rect(-0.34,-0.52,0.68,0.36);g.fill();g.beginPath();g.arc(-0.25,0.12,0.1,0,TAU);g.arc(0.25,0.12,0.1,0,TAU);g.fill()}
  else if(ic==='cap'){g.moveTo(0,-0.55);g.lineTo(0.8,-0.15);g.lineTo(0,0.25);g.lineTo(-0.8,-0.15);g.closePath();g.fill();g.beginPath();g.moveTo(-0.45,0.1);g.lineTo(-0.45,0.45);g.quadraticCurveTo(0,0.75,0.45,0.45);g.lineTo(0.45,0.1);g.stroke()}
  else if(ic==='tree'){g.arc(0,-0.2,0.5,0,TAU);g.fill();g.beginPath();g.moveTo(0,0.2);g.lineTo(0,0.75);g.stroke()}
  else if(ic==='ball'){g.arc(0,0,0.62,0,TAU);g.moveTo(-0.62,0);g.lineTo(0.62,0);g.moveTo(0,-0.62);g.lineTo(0,0.62);g.stroke()}
  else if(ic==='star'){for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rr=i%2?0.34:0.8;i?g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr):g.moveTo(Math.cos(a)*rr,Math.sin(a)*rr)}g.closePath();g.fill()}
  else if(ic==='pin'){g.arc(0,-0.2,0.45,0,TAU);g.fill()}
  else{g.arc(0,0,0.32,0,TAU);g.fill()}
  g.restore()}
const mapLight=c=>{const m=/^#([0-9a-f]{6})$/i.exec(c);if(!m)return false;const v=parseInt(m[1],16);return(0.299*(v>>16)+0.587*(v>>8&255)+0.114*(v&255))>190};
function mapBadge(g,x,y,r,col,ic,letter){g.fillStyle=MT.ring;g.beginPath();g.arc(x,y,r+1.5,0,TAU);g.fill();g.fillStyle=col;g.beginPath();g.arc(x,y,r,0,TAU);g.fill();if(MT!==MAPTHEMES.night&&mapLight(col)){g.strokeStyle='rgba(60,64,67,.45)';g.lineWidth=1;g.stroke()}g.fillStyle=g.strokeStyle=mapLight(col)?MT.inkL:MT.ink;
  if(letter){g.font=`700 ${Math.round(r*1.35)}px "Barlow Condensed",Inter,Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(letter,x,y+r*0.08)}else mapIcon(g,ic,x,y,r*0.72)}
function mapText(g,t,x,y,px,col,align,weight){g.font=`${weight||600} ${px}px Inter,Arial,sans-serif`;g.textAlign=align||'left';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=Math.max(3,px*0.3);g.strokeStyle=MT.halo;g.strokeText(t,x,y);g.fillStyle=col||MT.ui;g.fillText(t,x,y)}

/* ============================== ROUTING ON THE ROAD GRAPH ==============================
   Every polyline vertex is a node (junctions share exact coordinates in the map data), every polyline segment an edge. */
const NAV={id:new Map(),x:[],z:[],adj:[],ok:false};
function navBuild(){const nid=(p)=>{const k=Math.round(p[0]*10)+','+Math.round(p[1]*10);let i=NAV.id.get(k);if(i===undefined){i=NAV.x.length;NAV.id.set(k,i);NAV.x.push(p[0]);NAV.z.push(p[1]);NAV.adj.push([])}return i};
  ROADS.forEach((r,ri)=>{if(r.side<0&&r.ty===7)return;r._n=[];for(const p of r.ps)r._n.push(nid(p));for(let i=0;i<r.ps.length-1;i++){const a=r._n[i],b=r._n[i+1],l=Math.hypot(r.ps[i+1][0]-r.ps[i][0],r.ps[i+1][1]-r.ps[i][1]);if(a===b)continue;NAV.adj[a].push({to:b,l,ri,si:i,fw:1});NAV.adj[b].push({to:a,l,ri,si:i,fw:-1})}});NAV.ok=true}
const navWalkOK=r=>!(r.side<0&&r.ty===7),navDriveOK=r=>r.ty<=5&&r.side>=0;
const navCost=(r,l,drive)=>drive?l*(r.ty===0?0.8:r.ty<=2?0.9:r.ty===5?1.5:1):l*(r.ty===9?1.3:r.ty===6?0.9:1);
/* nearest point on a road the mode may use: {ri,i,u,x,z,d} */
function navNearest(x,z,drive,maxD){let best=null,bd=maxD||400;const ok=drive?navDriveOK:navWalkOK;for(let ri=0;ri<ROADS.length;ri++){const r=ROADS[ri];if(!r._n||!ok(r))continue;const ps=r.ps;for(let i=0;i<ps.length-1;i++){const a=ps[i],b=ps[i+1];if((a[0]<x-bd&&b[0]<x-bd)||(a[0]>x+bd&&b[0]>x+bd)||(a[1]<z-bd&&b[1]<z-bd)||(a[1]>z+bd&&b[1]>z+bd))continue;
    const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-9,u=clamp(((x-a[0])*dx+(z-a[1])*dz)/L2,0,1),qx=a[0]+dx*u,qz=a[1]+dz*u,d=Math.hypot(x-qx,z-qz);if(d<bd){bd=d;best={ri,i,u,x:qx,z:qz,d}}}}return best}
/* the nearest point on each of the k nearest distinct roads the mode may use, sorted by distance: [{ri,i,u,x,z,d}] */
function navNearestK(x,z,drive,maxD,k){const ok=drive?navDriveOK:navWalkOK,bd=maxD||400,best=new Map();
  for(let ri=0;ri<ROADS.length;ri++){const r=ROADS[ri];if(!r._n||!ok(r))continue;const ps=r.ps;for(let i=0;i<ps.length-1;i++){const a=ps[i],b=ps[i+1];if((a[0]<x-bd&&b[0]<x-bd)||(a[0]>x+bd&&b[0]>x+bd)||(a[1]<z-bd&&b[1]<z-bd)||(a[1]>z+bd&&b[1]>z+bd))continue;
    const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-9,u=clamp(((x-a[0])*dx+(z-a[1])*dz)/L2,0,1),qx=a[0]+dx*u,qz=a[1]+dz*u,d=Math.hypot(x-qx,z-qz);if(d>=bd)continue;const c=best.get(ri);if(!c||d<c.d)best.set(ri,{ri,i,u,x:qx,z:qz,d})}}
  return[...best.values()].sort((p,q)=>p.d-q.d).slice(0,k||3)}
/* start / end snap: the nearest edge within 60 m that can be reached with no building in between */
const navSeen=(ax,az,bx,bz)=>typeof camRay!=='function'||camRay(ax,az,bx,bz,false)>=0.999;
/* a footway segment that the map data runs through a building is never walked (§11 B7: no drawn segment crosses a building).
   Checked lazily with camRay once the collision grid exists; cached per road segment. */
const NAVBK=new Map();
function navSegBlocked(ri,i){if(typeof camRay!=='function'||typeof grid==='undefined'||!grid.size)return false;const k=ri*100000+i;let b=NAVBK.get(k);
  if(b===undefined){const p=ROADS[ri].ps,a=p[i],c=p[i+1];b=camRay(a[0],a[1],c[0],c[1],false)<0.999&&camRay(c[0],c[1],a[0],a[1],false)<0.999;NAVBK.set(k,b)}return b}
function navSnap(x,z,drive){const c=navNearestK(x,z,drive,60,6);for(const q of c)if((drive||!navSegBlocked(q.ri,q.i))&&(q.d<0.8||navSeen(x,z,q.x,q.z)))return q;return c.find(q=>drive||!navSegBlocked(q.ri,q.i))||c[0]||navNearest(x,z,drive)}
/* shortest path between two world points. mode 'walk' (default) or 'drive' (driveable roads, one-way respected).
   Returns {pts:[[x,z],…], rs (road per segment), nv (graph node per point, -1 for snap points), len} or null. When the best snap has no route
   (an island of the graph), the 3 nearest edges at each end are tried. A drive with no route falls back to walking. */
function route(ax,az,bx,bz,mode){if(!NAV.ok)return null;const drive=mode==='drive';const A=navSnap(ax,az,drive),B=navSnap(bx,bz,drive);if(!A||!B)return drive?route(ax,az,bx,bz,'walk'):null;
  let r=routeAB(A,B,drive);
  if(!r){const fr=q=>drive||!navSegBlocked(q.ri,q.i);const As=navNearestK(ax,az,drive,150,5).filter(fr).slice(0,3),Bs=navNearestK(bx,bz,drive,150,5).filter(fr).slice(0,3);outer:for(const a of As)for(const b of Bs){if(a.ri===A.ri&&b.ri===B.ri)continue;r=routeAB(a,b,drive);if(r)break outer}}
  if(!r&&drive)return route(ax,az,bx,bz,'walk');return r}
function routeAB(A,B,drive){const ok=drive?navDriveOK:navWalkOK;const rA=ROADS[A.ri],rB=ROADS[B.ri];const segL=(r,i)=>Math.hypot(r.ps[i+1][0]-r.ps[i][0],r.ps[i+1][1]-r.ps[i][1]);
  const dirOK=(r,fw)=>!drive||!r.ow||(r.ow===1?fw>0:fw<0);
  if(A.ri===B.ri&&A.i===B.i&&dirOK(rA,B.u>=A.u?1:-1)){return{pts:[[A.x,A.z],[B.x,B.z]],rs:[A.ri],nv:[-1,-1],len:Math.hypot(B.x-A.x,B.z-A.z)}}
  const n=NAV.x.length,dist=new Float64Array(n).fill(1e12),prev=new Int32Array(n).fill(-1),prevR=new Int32Array(n).fill(-1),heap=[];
  const push=(v,d)=>{heap.push([d,v]);let i=heap.length-1;while(i>0){const p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;const t=heap[p];heap[p]=heap[i];heap[i]=t;i=p}};
  const pop=()=>{const top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;let i=0;for(;;){const l=i*2+1,r=l+1;let m=i;if(l<heap.length&&heap[l][0]<heap[m][0])m=l;if(r<heap.length&&heap[r][0]<heap[m][0])m=r;if(m===i)break;const t=heap[m];heap[m]=heap[i];heap[i]=t;i=m}}return top};
  {const l=segL(rA,A.i);if(dirOK(rA,-1)){const v=rA._n[A.i],d=navCost(rA,l*A.u,drive);if(d<dist[v]){dist[v]=d;push(v,d)}}if(dirOK(rA,1)){const v=rA._n[A.i+1],d=navCost(rA,l*(1-A.u),drive);if(d<dist[v]){dist[v]=d;push(v,d)}}}
  const lB=segL(rB,B.i),b0=rB._n[B.i],b1=rB._n[B.i+1];let bestEnd=-1,bestD=1e12;
  while(heap.length){const [d,v]=pop();if(d>dist[v])continue;if(d>=bestD)break;
    if(v===b0&&dirOK(rB,1)){const t=d+navCost(rB,lB*B.u,drive);if(t<bestD){bestD=t;bestEnd=v}}if(v===b1&&dirOK(rB,-1)){const t=d+navCost(rB,lB*(1-B.u),drive);if(t<bestD){bestD=t;bestEnd=v}}
    const ad=NAV.adj[v];for(let k=0;k<ad.length;k++){const e=ad[k],r=ROADS[e.ri];if(!ok(r)||!dirOK(r,e.fw))continue;if(!drive&&navSegBlocked(e.ri,e.si))continue;const nd=d+navCost(r,e.l,drive);if(nd<dist[e.to]){dist[e.to]=nd;prev[e.to]=v;prevR[e.to]=e.ri;push(e.to,nd)}}}
  if(bestEnd<0)return null;
  /* rs[k] = road index of segment pts[k]->pts[k+1] (for street names and turn-by-turn directions); nv[k] = graph node of pts[k] */
  const pts=[[B.x,B.z]],rs=[B.ri],nv=[-1];for(let v=bestEnd;v>=0;v=prev[v]){pts.push([NAV.x[v],NAV.z[v]]);rs.push(prevR[v]>=0?prevR[v]:A.ri);nv.push(v)}pts.push([A.x,A.z]);nv.push(-1);pts.reverse();rs.reverse();nv.reverse();
  let len=0;for(let i=1;i<pts.length;i++)len+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);return{pts,rs,nv,len}}

/* ---------- turn-by-turn directions (docs/qa/mapctl_SPEC.md §5.2) ----------
   navManeuvers(pts, rs, nv): a turn is announced for a heading change > 35° at a junction (a graph node with ≥ 3 roads), or a street-name change
   with a bend > 20°; turns less than 15 m apart are merged. Each: {cum (m from the route start), x, z, type:'turn'|'slight'|'uturn', dir:-1 left / 1 right, name} */
function navManeuvers(pts,rs,nv){const out=[];if(!pts||!rs||pts.length<3)return out;const cum=cumlen(pts),L=cum[cum.length-1];
  const nm=k=>{const r=ROADS[rs[k]];return r&&r.name&&r.ty<=7?latin(r.name):''};
  const dirAt=(c,back)=>{const a=back?atLen(pts,cum,Math.max(0,c-9)):atLen(pts,cum,c),b=back?atLen(pts,cum,c):atLen(pts,cum,Math.min(L,c+9));const dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;return[dx/l,dz/l]};
  const angAt=c=>{const d1=dirAt(c,true),d2=dirAt(c,false);const dot=d1[0]*d2[0]+d1[1]*d2[1],cr=d1[0]*d2[1]-d1[1]*d2[0];return Math.atan2(cr,dot)};
  /* street of each segment, with short unnamed links (crossings) folded into the next street */
  const legName=[];for(let k=0;k<pts.length-1;k++)legName.push(nm(k));
  for(let k=legName.length-1;k>=0;k--){if(legName[k])continue;let j=k+1,run=0;while(j<legName.length&&!legName[j]){run+=cum[j+1]-cum[j];j++}if(j<legName.length&&cum[j]-cum[k]<22)legName[k]=legName[j]}
  const cand=[];
  for(let k=1;k<pts.length-1;k++){const c=cum[k];if(c<4||L-c<3)continue;const a=angAt(c),ad=Math.abs(a)*180/Math.PI;const v=nv?nv[k]:-1,deg=v>=0&&NAV.adj[v]?NAV.adj[v].length:0;
    const nameCh=legName[k]&&legName[k-1]&&legName[k]!==legName[k-1];
    if((deg>=3&&ad>35)||(nameCh&&ad>20))cand.push({cum:c,x:pts[k][0],z:pts[k][1],a,ad,name:legName[k]||''})}
  /* merge turns closer than 15 m: keep the sharper one's position, the combined direction and the later street name */
  for(const q of cand){const p=out[out.length-1];if(p&&q.cum-p.cum<15){p.a+=q.a;p.ad=Math.abs(p.a)*180/Math.PI;p.name=q.name||p.name;continue}out.push(Object.assign({},q))}
  for(const m of out){m.type=m.ad<55?'slight':m.ad<150?'turn':'uturn';m.dir=m.a>0?1:-1}
  return out.filter(m=>m.ad>20)}
function navText(m){if(!m)return'';const s=m.dir>0?'right':'left',on=m.name?' onto '+m.name:'';
  return m.type==='straight'?(m.name?'Continue onto '+m.name:'Continue straight'):m.type==='slight'?'Keep '+s+on:m.type==='uturn'?'Turn around'+on:'Turn '+s+on}
const navRound=m=>m<30?Math.max(5,Math.round(m/5)*5)+' m':m<200?Math.round(m/10)*10+' m':m<1000?Math.round(m/50)*50+' m':(m/1000).toFixed(1)+' km';

/* ============================== GPS ==============================
   The HUD guides to whichever was confirmed last: the mission objective (mission.target()) or the player's own route (GO › on the map).
   Routes follow the streets only (no straight line through buildings: with no street route the banner says so and the arrow points at the target),
   end at the destination's USE point, reroute after 1 s off the route (12 m on foot, 20 m by car), and arrive exactly when USE names the place. */
const GPS={wp:null,pts:null,cum:null,rs:null,len:0,remain:0,prog:0,i:0,px:0,pz:0,key:'',t:0,dest:null,kind:'',man:[],drive:false,offT:0,fallback:false,arrived:null,
  wpT:0,misT:0,misK:'',arrow:null,rerouteN:0,carArr:false,flash:0};
function setWaypoint(x,z,label,quiet,o){o=o||{};GPS.wp={x,z,label:label||'Waypoint',door:o.door||null,key:o.key||null};GPS.key='';GPS.arrived=null;GPS.carArr=false;GPS.fallback=false;GPS.wpT=performance.now();GPS.pts=null;
  if(!quiet){toast('Route to '+(label||'Waypoint'),'pin');if(typeof uiSound==='function')uiSound('wp')}}
function clearWaypoint(quiet){if(GPS.wp&&!quiet)toast('Route cleared','pin');GPS.wp=null;GPS.key='';GPS.arrived=null;GPS.pts=null;GPS.fallback=false}
function navGo(sel){setWaypoint(sel.x,sel.z,sel.name,false,{door:sel.door,key:sel.key});mapRecent&&typeof mapRecent==='function'&&mapRecent(sel)}
function gpsDest(){const M=typeof mission!=='undefined'&&mission?mission:null;let mt=null;
  if(M){const k=M.id+'|'+M.i;if(k!==GPS.misK){GPS.misK=k;GPS.misT=performance.now()}if(M.gps!==false&&M.target){const t=M.target();if(t)mt=t}}
  const wpFirst=GPS.wp&&(!mt||GPS.wpT>GPS.misT);
  if(mt&&!wpFirst)return{x:mt.x,z:mt.z,kind:'obj',path:M.path||null,drive:mt.drive,label:M.M.title};
  return GPS.wp?{x:GPS.wp.x,z:GPS.wp.z,kind:'wp',label:GPS.wp.label,door:GPS.wp.door}:null}
function gpsUpdate(dt){const p=player.car||player,d=gpsDest();GPS.dest=d;
  if(!d){GPS.pts=null;GPS.key='';GPS.fallback=false;GPS.arrow=null;return}
  if(d.kind==='wp'){if(GPS.arrived){const a=GPS.arrived;if(player.interior||performance.now()-a.t>20000||Math.hypot(p.x-a.x,p.z-a.z)>25){clearWaypoint(true);GPS.dest=null;GPS.arrow=null;return}}
    else if(!player.interior&&running)gpsArrival(d,p)}
  if(player.interior){GPS.key='';GPS.arrow=null;GPS.offT=0;return}/* indoors: no line, pointer or distance; recomputed from the exit spot */
  const drive=!!player.car;const key=d.kind+'|'+Math.round(d.x/4)+'|'+Math.round(d.z/4)+'|'+(drive?1:0)+'|'+(d.path?'p':'');
  let off=0;if(GPS.pts){off=gpsProject(p.x,p.z).d}
  if(GPS.pts&&off>(drive?20:12))GPS.offT+=dt;else GPS.offT=0;
  if(GPS.fallback)GPS.t-=dt;
  if(key!==GPS.key||(!GPS.pts&&!GPS.fallback)||GPS.offT>=1.0||(GPS.fallback&&GPS.t<=0)){if(GPS.offT>=1.0)GPS.rerouteN++;GPS.key=key;GPS.offT=0;GPS.t=2;
    let r=null;if(d.path)r={pts:d.path,len:0};else r=route(p.x,p.z,d.x,d.z,drive?'drive':'walk');
    if(r&&r.pts&&r.pts.length>=2){const pts=r.pts.slice(),rs=r.rs?r.rs.slice():null,nv=r.nv?r.nv.slice():null;const l=pts[pts.length-1];if(Math.hypot(l[0]-d.x,l[1]-d.z)>1.5&&!d.path){pts.push([d.x,d.z]);if(rs)rs.push(-1);if(nv)nv.push(-1)}
      GPS.pts=pts;GPS.rs=rs;GPS.cum=cumlen(pts);GPS.len=GPS.cum[GPS.cum.length-1];GPS.fallback=false;try{GPS.man=rs?navManeuvers(pts,rs,nv):[]}catch(e){GPS.man=[]}}
    else{GPS.pts=null;GPS.rs=null;GPS.fallback=true;GPS.man=[];GPS.len=Math.hypot(d.x-p.x,d.z-p.z)}
    GPS.drive=drive;if(GPS.pts)gpsProject(p.x,p.z)}
  GPS.kind=d.kind;
  if(GPS.pts){GPS.prog=GPS.cum[GPS.i]+Math.hypot(GPS.px-GPS.pts[GPS.i][0],GPS.pz-GPS.pts[GPS.i][1]);GPS.remain=Math.max(0,GPS.len-GPS.prog)}else GPS.remain=Math.hypot(d.x-p.x,d.z-p.z);
  GPS.arrow=gpsArrowTarget(p)}
/* arrival (§5.4): USE shows the destination's own option within 3 m, or within 2.5 m of its USE point (a door: 1.0 m); by car within 12 m below 3 m/s */
function gpsArrival(d,p){const dist=Math.hypot(d.x-p.x,d.z-p.z);
  if(player.car){const v=Math.abs(player.car.vf||0);if(dist<12&&v<3&&!GPS.carArr){GPS.carArr=true;toast('Arrived: get out here','pin');if(typeof uiSound==='function')uiSound('ok')}return}
  GPS.carArr=false;let named=false;
  if(dist<=3.0&&typeof useTarget!=='undefined'&&useTarget&&typeof useTarget.label==='string'&&d.label){const L=foldTxt(useTarget.label),n=foldTxt(d.label);named=n.length>1&&L.includes(n)}
  /* a shop door: arrive when its own USE option shows (the label is what the player acts on), at the latest on the USE point itself */
  if(d.door?(named||dist<=1.0):(dist<=2.5||named)){GPS.arrived={t:performance.now(),x:p.x,z:p.z,d:dist,named};GPS.flash=performance.now();toast('Arrived: '+d.label,'pin');if(typeof uiSound==='function')uiSound('ok')}}
/* the 3D pointer's target (§5.3): the route point L ahead (15–40 m on foot, 25–45 m by car), on foot shifted onto the player's pavement */
/* on foot the pointer never asks for a straight line through a wall: a lookahead point (or the door) hidden behind a building, garden wall or fence
   (camRay kinds b/w/f, three parallel rays 0.7 m apart = the body's width) is pulled back along the route to the furthest point in clear view */
const walkSeen=(ax,az,bx,bz)=>{if(typeof camRay!=='function'||typeof grid==='undefined')return true;const dx=bx-ax,dz=bz-az,l=Math.hypot(dx,dz);if(l<0.5)return true;const nx=-dz/l*0.35,nz=dx/l*0.35;
  return camRay(ax,az,bx,bz,false,1)>=0.999&&camRay(ax+nx,az+nz,bx+nx,bz+nz,false,1)>=0.999&&camRay(ax-nx,az-nz,bx-nx,bz-nz,false,1)>=0.999};
const ARWC={x:1e9,z:1e9,pts:null,prog:-1,r:null};
function gpsArrowTarget(p){const r0=gpsArrowTarget0(p);if(!r0||player.car||!GPS.pts||GPS.fallback||GPS.arrived)return r0;
  if(ARWC.r&&ARWC.pts===GPS.pts&&Math.hypot(p.x-ARWC.x,p.z-ARWC.z)<0.25&&Math.abs(GPS.prog-ARWC.prog)<0.25)return ARWC.r;
  let r=r0;if(!walkSeen(p.x,p.z,r0.x,r0.z)){r=null;const sp=player.mv||0,L=Math.min(GPS.len-GPS.prog,clamp(sp*2.5,15,40));
    for(let LL=L-2;LL>=2;LL-=2){const q=atLen(GPS.pts,GPS.cum,Math.min(GPS.len,GPS.prog+LL));if(walkSeen(p.x,p.z,q[0],q[1])){r={x:q[0],z:q[1],end:false,pulled:+LL.toFixed(1)};break}}
    if(!r){const q=atLen(GPS.pts,GPS.cum,Math.min(GPS.len,GPS.prog+2));r={x:q[0],z:q[1],end:false,pulled:2}}}
  ARWC.x=p.x;ARWC.z=p.z;ARWC.pts=GPS.pts;ARWC.prog=GPS.prog;ARWC.r=r;return r}
function gpsArrowTarget0(p){const d=GPS.dest;if(!d)return null;if(GPS.arrived)return{x:d.x,z:d.z,end:true};
  if(!GPS.pts||GPS.fallback)return{x:d.x,z:d.z,end:true,straight:true};
  const sp=player.car?Math.abs(player.car.vf||0):player.mv;const L=player.car?clamp(sp*2.5,25,45):clamp(sp*2.5,15,40);const at=GPS.prog+L;
  if(at>=GPS.len-0.5)return{x:d.x,z:d.z,end:true};
  const q=atLen(GPS.pts,GPS.cum,at);if(player.car)return{x:q[0],z:q[1],end:false};
  const q2=atLen(GPS.pts,GPS.cum,Math.min(GPS.len,at+2));let tx=q2[0]-q[0],tz=q2[1]-q[1];const tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
  const a=GPS.pts[GPS.i],b=GPS.pts[Math.min(GPS.i+1,GPS.pts.length-1)];const sx=b[0]-a[0],sz=b[1]-a[1],sl=Math.hypot(sx,sz)||1;const side=((p.x-a[0])*(-sz)+(p.z-a[1])*sx)/sl>=0?1:-1;
  let k=0;while(k<GPS.cum.length-2&&GPS.cum[k+1]<at)k++;const r=GPS.rs&&GPS.rs[k]>=0?ROADS[GPS.rs[k]]:null;const half=r?(r.w||6)/2+(r.sw||2)/2:3;const off=Math.min(half,0.2*L);
  return{x:q[0]-tz*off*side,z:q[1]+tx*off*side,end:false}}
/* banner text (§5.2): the next turn from 60 m on foot / 120 m by car ("Now" at 8 / 20 m); in between "Straight on <street>" */
function navBanner(){const d=GPS.dest;if(!d)return null;const nm=d.label||'Destination';
  if(player.interior){let n='the shop';try{const I=INTERIORS[player.interior];if(I&&I.name)n=I.name}catch(e){}return{t:'Leave '+n+' to continue',d:'',type:'dest',dir:0,s:nm}}
  if(GPS.arrived)return{t:'Arrived: '+nm,d:'',type:'dest',dir:0,s:''};
  if(!GPS.pts||GPS.fallback)return{t:'No street route: follow the arrow',d:navRound(GPS.remain),type:'dest',dir:0,s:nm};
  const drive=GPS.drive,show=drive?120:60,now=drive?20:8,pr=GPS.prog||0;let m=null;for(const q of GPS.man){if(q.cum>pr+2){m=q;break}}
  const sub=nm+' · '+navRound(GPS.remain)+' · '+fmtEta(GPS.remain,drive);
  if(m&&m.cum-pr<=show){const dd=m.cum-pr;return{t:navText(m),d:dd<=now?'Now':navRound(dd),type:m.type,dir:m.dir,s:sub}}
  if(!m&&GPS.remain<=show){const nx=gpsNext();const side=nx&&nx.final?nx.dir:0;return{t:'Arrive at '+nm+(side?(side>0?' on your right':' on your left'):''),d:GPS.remain<=now?'Now':navRound(GPS.remain),type:'dest',dir:side,s:sub}}
  let k=GPS.i||0;let st='';if(GPS.rs){for(let j=k;j<GPS.rs.length&&!st;j++){const r=ROADS[GPS.rs[j]];if(r&&r.name&&r.ty<=7)st=latin(r.name)}}
  return{t:'Straight on '+(st||'this street'),d:navRound(m?m.cum-pr:GPS.remain),type:'straight',dir:0,s:sub}}
/* the next instruction for the HUD: {text, dist (m to the manoeuvre or to the destination), type, dir, final} or null */
function gpsNext(){if(!GPS.pts||!GPS.dest)return null;const pr=GPS.prog||0;const ms=GPS.man||[];
  for(const m of ms){if(m.cum>pr+2)return{text:navText(m),dist:m.cum-pr,type:m.type,dir:m.dir,final:false}}
  /* last leg: which side the destination is on */
  const ps=GPS.pts,n=ps.length;let side=0;if(n>=3){const D=GPS.dest,isD=Math.hypot(ps[n-1][0]-D.x,ps[n-1][1]-D.z)<1.6,a=ps[isD?n-3:n-2],b=ps[isD?n-2:n-1],dx=b[0]-a[0],dz=b[1]-a[1];const cr=dx*(D.z-a[1])-dz*(D.x-a[0]);const l=Math.hypot(dx,dz)||1;if(Math.abs(cr/l)>1.2)side=cr>0?1:-1}
  const nm=GPS.dest.label||'Destination';
  return{text:nm+(side?(side>0?' on the right':' on the left'):''),dist:GPS.remain,type:'dest',dir:side,final:true}}
/* read-only state for scripted checks (#debug: __gk.nav) */
function navState(){const d=GPS.dest;const b=d?(HUDS.navShown||navBanner()):null;
  return{dest:d?{x:d.x,z:d.z,label:d.label||'',kind:d.kind,door:!!d.door}:null,mode:GPS.drive?'drive':'walk',routeLen:GPS.pts?GPS.len:0,remaining:d?GPS.remain:0,banner:b?b.t:'',bannerD:b?b.d:'',
    arrowTarget:GPS.arrow?{x:GPS.arrow.x,z:GPS.arrow.z}:null,arrived:!!GPS.arrived,arrivedAt:GPS.arrived?GPS.arrived.d:null,fallback:!!GPS.fallback,reroutes:GPS.rerouteN,offT:GPS.offT,
    pts:GPS.pts?GPS.pts.map(q=>[+q[0].toFixed(2),+q[1].toFixed(2)]):null,prog:GPS.prog,man:(GPS.man||[]).map(m=>({cum:+m.cum.toFixed(1),type:m.type,dir:m.dir,name:m.name}))}}
/* nearest point of the current route to (x,z): sets GPS.i (segment), GPS.px/pz; returns {d} */
const _gp={d:0};
function gpsProject(x,z){const ps=GPS.pts;let bd=1e9,bi=0,bx=ps[0][0],bz=ps[0][1];for(let i=0;i<ps.length-1;i++){const a=ps[i],b=ps[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-9,u=clamp(((x-a[0])*dx+(z-a[1])*dz)/L2,0,1),qx=a[0]+dx*u,qz=a[1]+dz*u,d=(x-qx)*(x-qx)+(z-qz)*(z-qz);if(d<bd){bd=d;bi=i;bx=qx;bz=qz}}
  GPS.i=bi;GPS.px=bx;GPS.pz=bz;_gp.d=Math.sqrt(bd);return _gp}
/* stroke the remaining route in a context whose transform maps world metres to pixels: blue 6 px with a white edge (mission routes gold) */
function gpsStroke(g,pxm,col,wpx){const ps=GPS.pts;if(!ps)return;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(GPS.px,GPS.pz);for(let i=GPS.i+1;i<ps.length;i++)g.lineTo(ps[i][0],ps[i][1]);
  g.strokeStyle=MT.gpsC;g.lineWidth=(wpx+4)/pxm;g.stroke();g.strokeStyle=col;g.lineWidth=wpx/pxm;g.stroke()}
const gpsColor=()=>GPS.kind==='wp'?MT.wp:MT.obj;

/* ============================== NAMES OF PLACES ============================== */
let streetCache={t:'',r:null};
function streetName(){const p=player.car||player;const n=navNearestNamed(p.x,p.z);return n?latin(n):'Kifisia'}
function navNearestNamed(x,z,maxD){let best='',bd=maxD||30;for(const r of ROADS){if(!r.name||r.ty>6)continue;const ps=r.ps;for(let i=0;i<ps.length-1;i++){const a=ps[i],b=ps[i+1];if((a[0]<x-bd&&b[0]<x-bd)||(a[0]>x+bd&&b[0]>x+bd)||(a[1]<z-bd&&b[1]<z-bd)||(a[1]>z+bd&&b[1]>z+bd))continue;const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1,u=clamp(((x-a[0])*dx+(z-a[1])*dz)/L2,0,1),d=Math.hypot(x-a[0]-dx*u,z-a[1]-dz*u);if(d<bd){bd=d;best=r.name}}}return best}
const DISTRICTS=[['Kifisia Centre','platanos',260],['Station','station',170],['Alsos','alsos',120],['Kefalari','kefalari',230],['Kolokotroni','agora',170]];
function districtName(){const p=player.car||player;if(player.interior){const I=typeof INTERIORS!=='undefined'&&INTERIORS&&INTERIORS[player.interior];if(I&&I.name)return enName(I.name);const P=POIS.find(q=>q.special===player.interior);return P?enName(P.name):'Indoors'}
  if(MAP.isa&&Math.hypot(p.x-MAP.isa.gate[0],p.z-MAP.isa.gate[1])<150)return'ISA · Kefalari';let best='Kifisia',bd=1e9;for(const [n,k,r] of DISTRICTS){const q=MAP.key[k];if(!q)continue;const d=Math.hypot(p.x-q[0],p.z-q[1])/r;if(d<1&&d<bd){bd=d;best=n}}return best}

/* ============================== SEARCH (docs/qa/mapctl_SPEC.md §4.3) ==============================
   One index of everything with a name: interiors-registry doors (end point = the door's USE point), research shops, research places, map landmarks,
   map shop signs, missions and streets. Accents are folded and Greek is transliterated, so "Μύθος", "mythos" and "MYTHOS" are the same query. */
const foldTxt=s=>latin(String(s||'')).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const FAMOUS={mythos:1,super:1,paul:1,starbucks:1,kfc:1};
const RAWCAT={fast_food:'food',restaurant:'food',bakery:'cafe',ice_cream:'cafe',supermarket:'market',convenience:'market',kiosk:'market',pharmacy:'health',doctors:'health',dentist:'health',
  hairdresser:'beauty',hotel:'hotel',museum:'culture',cinema:'culture',bank:'bank',atm:'bank'};
const catOf=raw=>RAWCAT[raw]||POICAT[raw]||'other';
const SPCAT={mythos:'food',super:'market',paul:'cafe',starbucks:'cafe',kfc:'food',sephora:'beauty',hondos:'beauty'};
/* names shown in English letters: Greek names are transliterated (a pharmacy sign reads ΦΑΡΜΑΚΕΙΟ) */
const showName=n=>enName(n);
/* every UI string that carries a name from the data (USE pill, shop sheet, place line, map labels, search) is in English letters:
   the research data's own Latin name (shops.json nameLatin) when the whole name matches, else only the Greek runs are transliterated
   (so "Κηφισιά Cinemax 3" -> "Kifisia Cinemax 3"; Latin parts such as "KFC" are kept). World signs are not touched. */
let ENMAP=null;const GRRUN=/[\u0370-\u03ff\u1f00-\u1fff]+(?:[\s.'’-]+[\u0370-\u03ff\u1f00-\u1fff]+)*/g;
const enRun=n=>{if(/^farmakei/.test(foldTxt(n))){const rest=n.replace(/^\s*\S+\s*/,'');return'Pharmacy'+(rest?' '+enRun(rest):'')}return n.replace(GRRUN,w=>greeklish(w))};
function enName(n){n=String(n==null?'':n);if(!isGreek(n))return n;
  if(!ENMAP){const m=new Map();try{const S=(typeof IN_SHOPS!=='undefined'?IN_SHOPS:(typeof INTERIORS!=='undefined'&&INTERIORS._&&INTERIORS._.IN.shopsData&&INTERIORS._.IN.shopsData.shops))||[];
    for(const s of S)if(s.name&&s.nameLatin&&isGreek(s.name)&&!isGreek(s.nameLatin))m.set(s.name.trim(),s.nameLatin.trim())}catch(e){}if(!m.size)return enRun(n);ENMAP=m}
  return ENMAP.get(n.trim())||enRun(n)}
function enLabel(l){l=String(l==null?'':l);if(!isGreek(l))return l;const m=/^(Enter|Leave|Order at|Talk to|Shop at|Buy at) (.+)$/.exec(l);return m?m[1]+' '+enName(m[2]):enName(l)}
/* names for research places (places.json) */
const PLACENAME={platanos_square:'Platanos Square',agios_dimitrios:'Agios Dimitrios Church',cinema_chloe:'Cinema Chloe (open-air)',cinema_bomboniera:'Cinema Bomboniera (open-air)',
  drosinis_museum:'Drosinis Museum & Library',town_hall:'Kifisia Town Hall',police:'Kifisia Police Station',zirinio:'Zirinio Stadium',villa_kazouli:'Villa Kazouli',archaeological_collection:'Archaeological Collection',
  hotel_semiramis:'Semiramis Hotel',hotel_theoxenia_palace:'Theoxenia Palace Hotel',hotel_pentelikon:'Pentelikon Hotel',national_bank:'National Bank of Greece',mela_arcade:'Mela Arcade',kotsika_house_ralph_lauren:'Kotsika House (Ralph Lauren)',
  kifisias_297:'Neoclassical house, Kifisias 297',levidou_26:'Villa, Levidou 26',deligianni_48:'Abandoned villa, Deligianni 48',palace_hotel:'Former Palace Hotel',perraki_house:'Oikia Perraki'};
const PLACECAT={platanos_square:'square',agios_dimitrios:'square',cinema_chloe:'culture',cinema_bomboniera:'culture',drosinis_museum:'culture',town_hall:'other',police:'other',zirinio:'sport',
  archaeological_collection:'culture',hotel_semiramis:'hotel',hotel_theoxenia_palace:'hotel',hotel_pentelikon:'hotel',national_bank:'bank',mela_arcade:'fashion'};
/* aliases: query -> named targets (exact answers) and/or raw categories */
const ALIAS=[
  [['isa','school','international school','ib'],{names:['international school of athens']}],
  [['gyro','gyros','souvlaki','pita','giros'],{names:['mythos plus'],raw:['fast_food']}],
  [['coffee','cafe','kafe','cafes','espresso','freddo'],{raw:['cafe','coffee'],near:true}],
  [['pharmacy','farmakeio','chemist','pharmacies','drugstore'],{raw:['pharmacy'],near:true}],
  [['train','metro','isap','line 1','station','mall','subway','railway'],{names:['kifisia station line 1']}],
  [['basketball','court'],{court:true}],
  [['supermarket','groceries','grocery','ab','vasilopoulos'],{names:['ab vasilopoulos']}],
  [['bank','atm','banks'],{raw:['bank','atm'],near:true}],
  [['burger','burgers','fast food'],{raw:['fast_food'],near:true}],
  [['barber','haircut','hairdresser'],{raw:['hairdresser'],near:true}],
  [['bakery','bread','bakeries','fournos'],{raw:['bakery'],near:true}],
  [['park','alsos','grove'],{names:['alsos kifisias']}],
  [['platanos','platanos square','plateia','square'],{names:['platanos square']}],
  [['church','ekklisia'],{names:['agios dimitrios church']}],
  [['cinema','movies','movie','cinemas'],{names:['cinema chloe open air','cinema bomboniera open air'],raw:['cinema']}]];
const SIDX={list:null,n:-1};
function searchIndex(){const D=(typeof INTERIORS!=='undefined'&&INTERIORS._)?INTERIORS._.DOORS:[];if(SIDX.list&&SIDX.n===D.length)return SIDX.list;
  const L=[],near=(x,z,f,r)=>L.find(e=>e.f===f&&Math.hypot(e.x-x,e.z-z)<r);
  /* a door merging into a landmark of the same name gives it its USE point: GO then leads to the door you can enter, and arrival waits for "Enter …" */
  const add=e=>{if(!e.name)return;e.f=foldTxt(e.name);if(!e.f)return;if(e.kind!=='street'&&e.kind!=='mission'){const o=near(e.x,e.z,e.f,e.kind==='place'?200:30);if(o){if(e.door&&!o.door){o.door=e.door;o.key=e.key;o.x=e.x;o.z=e.z;if(e.items&&!o.items)o.items=e.items}return}}e.name=showName(e.name);e.w=' '+e.f;e.col=e.col||(CATSTYLE[e.cat]||CATSTYLE.other)[0];L.push(e)};
  /* landmarks first, so a door of the same name merges into them */
  for(const P of PLACES){if(P.minor)continue;add({name:P.name,sub:(CATSTYLE[P.cat]||CATSTYLE.other)[2],x:P.x,z:P.z,cat:P.cat,kind:'place',land:true})}
  try{const J=PLACES_JSON&&PLACES_JSON.places||[];for(const p of J){if(p.x==null||p.key==='spawn_junction'||p.key==='station'||p.key==='alsos'||p.key==='agora'||p.key==='isa'||p.key==='goulandris'||p.key==='kefalari')continue;
    let nm=PLACENAME[p.key];if(!nm){const m=/\(([^)]*[a-z][^)]*)\)/i.exec(p.name);nm=m?m[1].split(',')[0]:latin(p.name)}if(typeof inPlay==='function'&&!inPlay(p.x,p.z))continue;
    add({name:nm,sub:(CATSTYLE[PLACECAT[p.key]||'other']||CATSTYLE.other)[2],x:p.x,z:p.z,cat:PLACECAT[p.key]||'other',kind:'place',land:true,raw:p.key.startsWith('cinema')?'cinema':''})}}catch(e){}
  for(const d of D){const def=d.def;if(!def||!def.name)continue;const raw=def.cat||'',st=def.data&&def.data.street?latin(def.data.street)+(def.data.number?' '+def.data.number:''):'';
    const items=def.data&&Array.isArray(def.data.items)?foldTxt(def.data.items.map(i=>Array.isArray(i)?i[0]:i&&i.name||'').join(' ')):'';
    const sp=def.special?String(def.key||def.name||'').toLowerCase().replace(/^.*?(mythos|super|paul|starbucks|kfc|sephora|hondos).*$/,'$1'):'';const cat=SPCAT[sp]||(raw?catOf(raw):catOf(def.data&&def.data.category));
    add({name:def.name,sub:(CATSTYLE[cat]||CATSTYLE.other)[2]+(st?' · '+st:''),x:d.px,z:d.pz,cat,raw:raw||(def.data&&def.data.category)||'',kind:'shop',door:{x:def.door.x,z:def.door.z},key:def.key,items,famous:!!FAMOUS[sp]||/^(mythos plus|paul|starbucks|kfc|ab vasilopoulos)$/i.test(def.name)})}
  try{const S=(typeof IN_SHOPS!=='undefined'?IN_SHOPS:(INTERIORS._&&INTERIORS._.IN.shopsData&&INTERIORS._.IN.shopsData.shops))||[];for(const s of S){if(s.x==null)continue;const nm=isGreek(s.name)&&s.nameLatin?s.nameLatin:s.name;
    add({name:nm,sub:(CATSTYLE[catOf(s.category)]||CATSTYLE.other)[2]+(s.street?' · '+latin(s.street)+(s.number?' '+s.number:''):''),x:s.x,z:s.z,cat:catOf(s.category),raw:s.category||'',kind:'shop'})}}catch(e){}
  for(const P of POIS){add({name:P.name,sub:(CATSTYLE[P.cat]||CATSTYLE.other)[2],x:P.x,z:P.z,cat:P.cat,raw:P.kind,kind:'shop',famous:!!P.special})}
  if(typeof MISSIONS!=='undefined')for(const M of MISSIONS){const a=mAt(M);add({name:M.title,sub:'Mission'+(M.giver?' · '+M.giver:''),x:a.x,z:a.z,cat:'mission',kind:'mission',mid:M.id,giver:foldTxt(M.giver||'')})}
  {const seen=new Map();ROADS.forEach((r,ri)=>{if(!r.name||r.ty>7||!r.L)return;const n=latin(r.name),k=foldTxt(n);const o=seen.get(k);if(!o||r.L>o.L)seen.set(k,{n,ri,L:r.L})});
    for(const [k,o] of seen){const r=ROADS[o.ri],m=atLen(r.ps,r.cum,r.L/2);add({name:o.n,sub:'Street',x:m[0],z:m[1],cat:'other',kind:'street',ri:o.ri,col:'#9aa3ad'})}}
  SIDX.list=L;SIDX.n=D.length;return L}
/* the point of a street nearest to (x,z) */
function streetPoint(name,x,z){const k=foldTxt(name);let best=null,bd=1e9;for(const r of ROADS){if(!r.name||foldTxt(latin(r.name))!==k)continue;const ps=r.ps;for(let i=0;i<ps.length-1;i++){const a=ps[i],b=ps[i+1],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-9,u=clamp(((x-a[0])*dx+(z-a[1])*dz)/L2,0,1),qx=a[0]+dx*u,qz=a[1]+dz*u,d=Math.hypot(x-qx,z-qz);if(d<bd){bd=d;best={x:qx,z:qz}}}}return best}
/* the player's position on the street map (indoors: the shop's exit spot) */
function navFrom(){if(player.interior&&typeof INTERIORS!=='undefined'&&INTERIORS._&&INTERIORS._.IN.ret){const r=INTERIORS._.IN.ret;return{x:r.x,z:r.z}}const p=player.car||player;return{x:p.x,z:p.z}}
/* mapSearch(query, chip) -> ranked hits [{name, sub, x, z, col, cat, kind, door, key}] */
function mapSearch(q,chip){const L=searchIndex(),p=navFrom(),dist=e=>Math.hypot(e.x-p.x,e.z-p.z);const out=[];
  if(chip&&!q){const f={missions:e=>e.kind==='mission',food:e=>e.cat==='food',cafe:e=>e.cat==='cafe',shops:e=>e.kind==='shop'&&(e.cat==='fashion'||e.cat==='beauty'||e.cat==='market'),
      pharmacy:e=>e.raw==='pharmacy'||/farmakei|pharmac/.test(e.f),transport:e=>e.cat==='station'}[chip]||(()=>false);
    return L.filter(f).map(e=>({e,d:dist(e)})).sort((a,b)=>a.d-b.d).slice(0,30).map(o=>mapHit(o.e))}
  const f=foldTxt(q);if(!f)return[];const al=ALIAS.find(a=>a[0].includes(f));const A=al?al[1]:null;
  let court=null;if(A&&A.court){const isa=L.find(e=>e.f==='international school of athens');let bd=1e9;for(const P of PLACES){if(P.name!=='Basketball court')continue;const d=isa?Math.hypot(P.x-isa.x,P.z-isa.z):dist(P);if(d<bd){bd=d;court=P}}}
  for(const e of L){let s=0;
    if(A&&A.names&&A.names.includes(e.f))s=1100-A.names.indexOf(e.f);/* an alias with a named answer is a declared synonym (§4.3 table) */else if(e.f===f)s=1000;else if(e.f.startsWith(f))s=800;else if(e.w.includes(' '+f))s=600;
    else if(A&&A.raw&&A.raw.includes(e.raw))s=A.near?520:450;else if(e.kind==='mission'&&e.giver&&e.giver.includes(f))s=480;else if(foldTxt((CATSTYLE[e.cat]||[])[2]).startsWith(f)||(e.raw&&e.raw.replace(/_/g,' ').startsWith(f)))s=400;
    else if(f.length>=3&&e.f.includes(f))s=250;else if(f.length>=3&&e.items&&(' '+e.items).includes(' '+f))s=180;
    if(!s)continue;const d=dist(e);if(e.famous)s+=A&&A.near?0:40;if(e.land)s+=30;out.push({e,s:s-Math.min(99,d/30),d})}
  if(court)out.push({e:{name:'Basketball court (ISA)',sub:'Court',x:court.x,z:court.z,cat:'sport',kind:'place',col:CATSTYLE.sport[0]},s:2000});
  out.sort((a,b)=>b.s-a.s);return out.slice(0,30).map(o=>mapHit(o.e))}
function mapHit(e){return{name:e.name,sub:e.sub,x:e.x,z:e.z,col:e.col,cat:e.cat,kind:e.kind,door:e.door||null,key:e.key||null,street:e.kind==='street'}}

/* ============================== BIG MAP (map screen, §4) ============================== */
const BM={c:null,g:null,cx:0,cz:0,s:1,w:0,h:0,dpr:1,ptr:new Map(),moved:0,t0:0,pd:0,legend:false,raf:0,minS:0.3,maxS:8,lastS:1.4,sel:null,chip:null,lastTap:null,two:null,labels:[],uiRects:[]};
/* UI rects over the canvas, in canvas pixels, padded by p */
function bigMapUi(p){const out=[];if(!BM.c)return out;const cr=BM.c.getBoundingClientRect();
  for(const id of['mapFind','mapChips','mKey','mapBtns','mapInfo','mapMenu','legend']){const e=$(id);if(!e||e.hidden)continue;const r=e.getBoundingClientRect();if(r.width<1||r.height<1)continue;out.push([r.left-cr.left-p,r.top-cr.top-p,r.right-cr.left+p,r.bottom-cr.top+p,id])}
  /* the search results list, when open */
  const fr=$('mfr');if(fr&&fr.childElementCount){const r=fr.getBoundingClientRect();if(r.height>1)out.push([r.left-cr.left-p,r.top-cr.top-p,r.right-cr.left+p,r.bottom-cr.top+p,'mfr'])}
  return out}
/* fit world points into the largest part of the canvas that no UI covers, with pad px around them; scale at most maxS */
function bigMapFitPts(P,pad,maxS){if(!BM.c||!P.length)return;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const q of P){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);z0=Math.min(z0,q[1]);z1=Math.max(z1,q[1])}
  const w=Math.max(20,x1-x0),h=Math.max(20,z1-z0),U=bigMapUi(4).filter(r=>r[4]!=='mfr'&&r[4]!=='legend'),W=BM.w,H=BM.h;
  const xs=[0,W],ys=[0,H];for(const r of U){xs.push(clamp(r[0],0,W),clamp(r[2],0,W));ys.push(clamp(r[1],0,H),clamp(r[3],0,H))}
  let best=null;for(const a of xs)for(const b of xs){if(b-a<80)continue;for(const c of ys)for(const d of ys){if(d-c<80)continue;if(U.some(r=>r[0]<b&&r[2]>a&&r[1]<d&&r[3]>c))continue;
    const s=Math.min((b-a-2*pad)/w,(d-c-2*pad)/h);if(!best||s>best.s)best={s,a,b,c,d}}}
  if(!best)best={s:Math.min((W-2*pad)/w,(H-2*pad)/h),a:0,b:W,c:0,d:H};
  /* a long route may need a little more than the whole-map zoom; the fitted centre is always allowed by the pan clamp (no jump on the next pan) */
  const lo=Math.min(BM.minS,Math.max(BM.minS*0.6,best.s));BM.s=clamp(best.s,lo,maxS||3);const mx=(x0+x1)/2,mz=(z0+z1)/2;BM.cx=mx-((best.a+best.b)/2-W/2)/BM.s;BM.cz=mz-((best.c+best.d)/2-H/2)/BM.s;BM.fitRect=[best.a,best.c,best.b,best.d];BM.fitC=[BM.cx,BM.cz];bigMapClamp()}
function bigMapOpen(canvas){BM.c=canvas;BM.g=canvas.getContext('2d');BM.fitC=null;const p=navFrom();BM.cx=p.x;BM.cz=p.z;bigMapResize();BM.s=clamp(BM.lastS||1.4,BM.minS,BM.maxS);
  if(GPS.dest&&GPS.pts&&!player.interior){const P=[[p.x,p.z],[GPS.dest.x,GPS.dest.z]];for(let i=GPS.i;i<GPS.pts.length;i++)P.push(GPS.pts[i]);bigMapFitPts(P,48,3)}
  else if(GPS.dest){bigMapFitPts([[p.x,p.z],[GPS.dest.x,GPS.dest.z]],48,3)}
  bigMapDraw();
  if(canvas._gkBound)return;canvas._gkBound=true;
  const pos=e=>{const r=canvas.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture&&canvas.setPointerCapture(e.pointerId);const q=pos(e);BM.ptr.set(e.pointerId,{x:q[0],y:q[1],x0:q[0],y0:q[1]});BM.fling=0;BM.fvx=BM.fvz=0;BM.lt=performance.now();
    if(BM.ptr.size===1){BM.moved=0;BM.t0=performance.now();BM.two=null}else if(BM.ptr.size===2){BM.two={t:performance.now(),moved:0};BM.moved=99}else BM.moved=99;e.preventDefault()});
  canvas.addEventListener('pointermove',e=>{const o=BM.ptr.get(e.pointerId);if(!o)return;const q=pos(e);const ddx=q[0]-o.x,ddy=q[1]-o.y;
    if(BM.ptr.size===1){const mv=Math.hypot(q[0]-o.x0,q[1]-o.y0);BM.moved=Math.max(BM.moved,mv);if(BM.moved>=10){const dx=ddx/BM.s,dz=ddy/BM.s;BM.cx-=dx;BM.cz-=dz;
      /* pan velocity (world m per ms), smoothed, for the fling when the finger lifts */const now=performance.now(),dtm=Math.max(4,now-(BM.lt||now));BM.lt=now;BM.fvx=BM.fvx*0.6+dx/dtm*0.4;BM.fvz=BM.fvz*0.6+dz/dtm*0.4}}
    else if(BM.ptr.size===2){const other=[...BM.ptr.entries()].find(v=>v[0]!==e.pointerId)[1];const d0=Math.hypot(o.x-other.x,o.y-other.y),d1=Math.hypot(q[0]-other.x,q[1]-other.y);const mx=(q[0]+other.x)/2,mz=(q[1]+other.y)/2;
      if(BM.two)BM.two.moved+=Math.abs(ddx)+Math.abs(ddy);if(!BM.two||BM.two.moved>10){if(d0>8)bigMapZoom(d1/d0,mx,mz);BM.cx-=ddx/2/BM.s;BM.cz-=ddy/2/BM.s}}
    o.x=q[0];o.y=q[1];bigMapClamp();bigMapQueue();e.preventDefault()});
  const up=e=>{const o=BM.ptr.get(e.pointerId);if(!o)return;const n0=BM.ptr.size;BM.ptr.delete(e.pointerId);const now=performance.now();
    /* two-finger tap: zoom out x0.5 */
    if(BM.two&&n0===2&&now-BM.two.t<=300&&BM.two.moved<=10){BM.two.done=true;bigMapZoom(0.5,o.x,o.y);bigMapQueue();return}
    if(BM.ptr.size===0&&BM.two){BM.two=null;return}
    if(BM.ptr.size===0&&BM.moved<10&&now-BM.t0<=300){const lt=BM.lastTap;
      if(lt&&now-lt.t<320&&Math.hypot(lt.x-o.x,lt.y-o.y)<30){BM.lastTap=null;bigMapZoom(2,o.x,o.y);bigMapQueue();return}/* double-tap: x2 there; the first tap's selection stays */
      BM.lastTap={t:now,x:o.x,y:o.y};bigMapTap(o.x,o.y);return}
    if(BM.ptr.size===0&&BM.moved>=10&&now-BM.lt<80){/* fling: at most 3000 px/s, decaying as e^(-5t) */let vx=BM.fvx*BM.s,vz=BM.fvz*BM.s;const sp=Math.hypot(vx,vz);if(sp<0.25)return;if(sp>3){vx*=3/sp;vz*=3/sp}BM.fvx=vx/BM.s;BM.fvz=vz/BM.s;
      const id=BM.fling=now;let t=now;const fl=tt=>{if(BM.fling!==id||!BM.c)return;const dtm=Math.min(40,tt-t);t=tt;BM.cx-=BM.fvx*dtm;BM.cz-=BM.fvz*dtm;const k=Math.exp(-5*dtm/1000);BM.fvx*=k;BM.fvz*=k;bigMapClamp();bigMapDraw();if(Math.hypot(BM.fvx,BM.fvz)*BM.s>0.02)requestAnimationFrame(fl)};requestAnimationFrame(fl)}};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',e=>{BM.ptr.delete(e.pointerId);BM.two=null});
  canvas.addEventListener('wheel',e=>{const q=pos(e);bigMapZoom(Math.exp(-e.deltaY*0.0016),q[0],q[1]);bigMapQueue();e.preventDefault()},{passive:false})}
function bigMapResize(){const c=BM.c;if(!c)return;const r=c.getBoundingClientRect();BM.dpr=Math.min(2,window.devicePixelRatio||1);BM.w=Math.max(50,r.width);BM.h=Math.max(50,r.height);c.width=Math.round(BM.w*BM.dpr);c.height=Math.round(BM.h*BM.dpr);
  const b=MAPV.bbox;BM.minS=Math.min(BM.w/(b[2]-b[0]+80),BM.h/(b[3]-b[1]+80))}
function bigMapClamp(){const b=MAPV.bbox,mx=Math.max(40,BM.w*0.45/BM.s),mz=Math.max(40,BM.h*0.45/BM.s),f=BM.fitC;let x0=b[0]-mx,x1=b[2]+mx,z0=b[1]-mz,z1=b[3]+mz;if(f){x0=Math.min(x0,f[0]);x1=Math.max(x1,f[0]);z0=Math.min(z0,f[1]);z1=Math.max(z1,f[1])}BM.cx=clamp(BM.cx,x0,x1);BM.cz=clamp(BM.cz,z0,z1)}
function bigMapZoom(f,sx,sy){const s0=BM.s,s1=clamp(s0*f,Math.min(BM.minS,s0),BM.maxS);if(sx==null){sx=BM.w/2;sy=BM.h/2}const wx=BM.cx+(sx-BM.w/2)/s0,wz=BM.cz+(sy-BM.h/2)/s0;BM.s=s1;BM.cx=wx-(sx-BM.w/2)/s1;BM.cz=wz-(sy-BM.h/2)/s1;bigMapClamp()}
function bigMapQueue(){if(BM.raf)return;BM.raf=requestAnimationFrame(()=>{BM.raf=0;bigMapDraw()})}
function bigMapCentre(){const p=navFrom();BM.cx=p.x;BM.cz=p.z;BM.s=Math.max(BM.s,1.4);bigMapQueue()}
/* single tap (§4.2): selects at once, never routes. Hit radius 24 px; mission > landmark > famous five > shop > street point */
function bigMapTap(sx,sy){const wx=BM.cx+(sx-BM.w/2)/BM.s,wz=BM.cz+(sy-BM.h/2)/BM.s;const R=24/BM.s;let hit=null,hp=-1,hd=1e9;
  const cand=(pr,x,z,h)=>{const d=Math.hypot(x-wx,z-wz);if(d>R)return;if(pr>hp||(pr===hp&&d<hd)){hp=pr;hd=d;hit=h}};const POI_=P=>()=>mapSearchDoor(P);
  if(typeof MISSIONS!=='undefined')for(const M of MISSIONS){if(M.hidden&&M.hidden()&&!SAVE.done[M.id])continue;const a=mAt(M);cand(5,a.x,a.z,{name:M.title,sub:'Mission'+(M.giver?' · '+M.giver:''),x:a.x,z:a.z,col:'#ffc832',cat:'mission',kind:'mission'})}
  for(const P of PLACES){if(P.minor&&BM.s<1.2)continue;cand(4,P.x,P.z,{name:P.name,sub:(CATSTYLE[P.cat]||CATSTYLE.other)[2],x:P.x,z:P.z,col:(CATSTYLE[P.cat]||CATSTYLE.other)[0],cat:P.cat,kind:'place'})}
  for(const P of POIS){if(!P.special&&BM.s<1.5)continue;cand(P.special?3:2,P.x,P.z,POI_(P))}
  if(typeof hit==='function')hit=hit();
  if(!hit){if(!inPlay(wx,wz)){toast('That is outside Grand Kifisia','pin');return}const n=navNearestNamed(wx,wz,40);const sn=n?latin(n):'';
    hit={name:sn?'Pin · '+sn:'Pin',sub:sn?'On '+sn:'Dropped pin',x:wx,z:wz,col:MT.wp,cat:'other',kind:'pin'}}
  mapSelect(hit,{fit:false})}
/* the registry door that belongs to a map shop sign (so the route ends at its USE point) */
function mapSearchDoor(P){const st=CATSTYLE[P.cat]||CATSTYLE.other;let h={name:P.name,sub:st[2],x:P.x,z:P.z,col:st[0],cat:P.cat,kind:'shop'};
  const L=searchIndex(),f=foldTxt(P.name);let best=null,bd=14;for(const e of L){if(e.kind!=='shop'||!e.door)continue;const d=Math.hypot(e.x-P.x,e.z-P.z)*(e.f===f?0.3:1);if(d<bd){bd=d;best=e}}
  if(best&&(best.f===f||bd<3))h=mapHit(best);return h}
/* select a place: dashed preview of the walking route, card with route lengths (foot and car), nothing routes until GO › */
function mapSelect(h,o){o=o||{};if(!h)return;const p=navFrom();const sel=Object.assign({},h);
  if(sel.street){const q=streetPoint(sel.name,p.x,p.z);if(q){sel.x=q.x;sel.z=q.z}}
  let r=null,rc=null;try{r=route(p.x,p.z,sel.x,sel.z,'walk')}catch(e){}try{rc=route(p.x,p.z,sel.x,sel.z,'drive')}catch(e){}
  const tail=q=>q&&q.pts?Math.hypot(q.pts[q.pts.length-1][0]-sel.x,q.pts[q.pts.length-1][1]-sel.z):0;
  if(r&&r.pts){sel.pts=r.pts.slice();const t=tail(r);if(t>1.5)sel.pts.push([sel.x,sel.z]);sel.len=r.len+t;sel.noRoute=false}else{sel.pts=null;sel.len=Math.hypot(sel.x-p.x,sel.z-p.z);sel.noRoute=true}
  sel.lenC=rc&&rc.pts?rc.len+tail(rc):sel.len;BM.sel=sel;BM.hl={x:sel.x,z:sel.z,t:performance.now()};if(typeof menuMapInfo==='function')menuMapInfo();
  if(o.fit){const P=[[p.x,p.z],[sel.x,sel.z]];if(sel.pts)for(const q of sel.pts)P.push(q);bigMapFitPts(P,24,4)}
  bigMapDraw();if(typeof uiSound==='function')uiSound('tab')}
/* frame the whole active route (player -> destination) */
function bigMapFit(){const ps=GPS.pts;if(!BM.c||!ps||ps.length<2)return;const p=navFrom();const P=[[p.x,p.z]];for(const q of ps)P.push(q);bigMapFitPts(P,48,3)}
function bigMapAfterWp(fit){GPS.t=0;try{gpsUpdate(0)}catch(e){}if(fit&&GPS.wp)bigMapFit();bigMapDraw();if(typeof menuMapInfo==='function')menuMapInfo()}
function bigMapDraw(){if(!BM.g||!MAPV.ready)return;MT=MAPTHEMES[mapStyleName()];try{bigMapDraw0()}finally{MT=MAPTHEMES.night}}
function bigMapDraw0(){const g=BM.g;const W=BM.w,H=BM.h,s=BM.s,d=BM.dpr;g.setTransform(d,0,0,d,0,0);g.fillStyle=MT.bg;g.fillRect(0,0,W,H);
  const vx0=BM.cx-W/2/s,vx1=BM.cx+W/2/s,vz0=BM.cz-H/2/s,vz1=BM.cz+H/2/s;const SX=x=>(x-BM.cx)*s+W/2,SY=z=>(z-BM.cz)*s+H/2;
  g.setTransform(d*s,0,0,d*s,d*(W/2-BM.cx*s),d*(H/2-BM.cz*s));drawMapBase(g,s,false,vx0,vz0,vx1,vz1);
  if(MAPV.edge&&MT!==MAPTHEMES.night){g.strokeStyle='rgba(60,64,67,.55)';g.lineWidth=1.5/s;g.setLineDash([6/s,5/s]);g.stroke(MAPV.edge);g.setLineDash([])}
  /* the active route: blue 6 px with a white edge (mission routes gold) */
  if(GPS.pts&&GPS.dest&&!player.interior)gpsStroke(g,s,gpsColor(),6);
  /* the selection's preview: dashed */
  const sel=BM.sel;if(sel&&sel.pts){g.lineCap='round';g.lineJoin='round';g.beginPath();sel.pts.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));g.strokeStyle=MT.gpsC;g.lineWidth=8/s;g.setLineDash([]);g.stroke();g.strokeStyle=MT.wp;g.lineWidth=5/s;g.setLineDash([9/s,7/s]);g.stroke();g.setLineDash([])}
  g.setTransform(d,0,0,d,0,0);const vis=(x,z,m)=>x>vx0-m&&x<vx1+m&&z>vz0-m&&z<vz1+m;
  if(GPS.pts&&GPS.dest&&GPS.man&&s>0.7&&!player.interior)for(const m of GPS.man){if(m.cum<(GPS.prog||0)+2||!vis(m.x,m.z,10))continue;const X=SX(m.x),Y=SY(m.z);g.fillStyle='#fff';g.strokeStyle=gpsColor();g.lineWidth=2.5;g.beginPath();g.arc(X,Y,4.2,0,TAU);g.fill();g.stroke()}
  /* points: badges (shops < landmarks < famous five < missions) */
  const chipOn=!!BM.chip,chipF={food:P=>P.cat==='food',cafe:P=>P.cat==='cafe',shops:P=>P.cat==='fashion'||P.cat==='beauty'||P.cat==='market',pharmacy:P=>P.cat==='health'}[BM.chip]||null;
  const marks=[],obst=[],hitB=(b,list)=>{for(const q of list)if(b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]&&b[3]>q[1])return true;return false};
  const mark=(x,z,r,col,ic,letter,text,pr,tcol,w)=>{if(!vis(x,z,10))return;const X=SX(x),Y=SY(z);marks.push({X,Y,r,col,ic,letter,text,pr,tcol,w})};
  const nameS=chipOn?2.4:3.4;
  if(s>=1.5)for(const P of POIS){if(P.special)continue;if(chipF&&!chipF(P))continue;const st=CATSTYLE[P.cat]||CATSTYLE.other;mark(P.x,P.z,s>=2.6?7:2.6,st[0],s>=2.6?st[1]:null,null,s>=nameS?enName(P.name):null,1,MT.poi,600)}
  for(const P of PLACES){if(P.minor&&s<1.2)continue;const st=CATSTYLE[P.cat]||CATSTYLE.other;mark(P.x,P.z,9,st[0],st[1],null,P.minor?null:P.name,4,MT.place,700)}
  for(const P of POIS){if(!P.special)continue;const st=CATSTYLE[P.cat]||CATSTYLE.other;mark(P.x,P.z,9,st[0],st[1],null,enName(P.name),3,MT.place,700)}
  if(typeof MISSIONS!=='undefined')for(const m of MISSIONS){const a=mAt(m),act=mission&&mission.id===m.id;mark(a.x,a.z,11,SAVE.done[m.id]&&!act?MT.done:'#ffc832',null,m.icon,m.title,act?7:6,act?MT.misOn:MT.mis,800)}
  for(const k of marks){if(k.r<3){g.fillStyle=k.col;g.beginPath();g.arc(k.X,k.Y,k.r,0,TAU);g.fill()}else{mapBadge(g,k.X,k.Y,k.r,k.col,k.ic,k.letter);obst.push([k.X-k.r,k.Y-k.r,k.X+k.r,k.Y+k.r])}}
  /* labels: one collision pass in priority order (§4.4). Occupied: the UI (4 px padding), the player (40 px circle), the badges */
  const U=bigMapUi(4);BM.uiRects=U.map(r=>r.slice(0,4));const pl=navFrom(),PX=SX(pl.x),PY=SY(pl.z);const boxes=[[PX-20,PY-20,PX+20,PY+20]];const labs=[];
  const free=b=>b[0]>=2&&b[2]<=W-2&&b[1]>=2&&b[3]<=H-2&&!hitB(b,boxes)&&!hitB(b,U)&&!hitB(b,obst);
  const place=(t,X,Y,r,px,col,w,more)=>{g.font=`${w} ${px}px Inter,Arial,sans-serif`;const tw=g.measureText(t).width,hh=px*0.62,gap=r+4;
    const C=[[X+gap,Y,'left'],[X-gap,Y,'right'],[X,Y-gap-hh,'center'],[X,Y+gap+hh,'center']];
    /* mission badges are always labelled (§11 B6): further positions around the badge before giving up */
    if(more)C.push([X+gap,Y-hh*2.3,'left'],[X+gap,Y+hh*2.3,'left'],[X-gap,Y-hh*2.3,'right'],[X-gap,Y+hh*2.3,'right'],[X,Y-gap-hh*3.4,'center'],[X,Y+gap+hh*3.4,'center'],[X+gap,Y-hh*4.6,'left'],[X-gap,Y+hh*4.6,'right']);
    for(const o of C){const x0=o[2]==='left'?o[0]:o[2]==='right'?o[0]-tw:o[0]-tw/2,bx=[x0-2,o[1]-hh,x0+tw+2,o[1]+hh];if(!free(bx))continue;boxes.push(bx);labs.push({t,x:o[0],y:o[1],px,col,al:o[2],w,box:bx});return true}
    /* a mission title that fits nowhere on one line is wrapped onto two (same positions, half the width) */
    const ws=String(t).split(' ');if(!more||ws.length<2)return false;let bi=1,bw=1e9;for(let i=1;i<ws.length;i++){const a=g.measureText(ws.slice(0,i).join(' ')).width,b=g.measureText(ws.slice(i).join(' ')).width;if(Math.max(a,b)<bw){bw=Math.max(a,b);bi=i}}
    const lines=[ws.slice(0,bi).join(' '),ws.slice(bi).join(' ')],h2=px*1.18;
    const C2=[[X+gap,Y,'left'],[X-gap,Y,'right'],[X,Y-gap-h2,'center'],[X,Y+gap+h2,'center'],[X+gap,Y-h2*1.6,'left'],[X+gap,Y+h2*1.6,'left'],[X-gap,Y-h2*1.6,'right'],[X-gap,Y+h2*1.6,'right']];
    for(const o of C2){const x0=o[2]==='left'?o[0]:o[2]==='right'?o[0]-bw:o[0]-bw/2,bx=[x0-2,o[1]-h2,x0+bw+2,o[1]+h2];if(!free(bx))continue;boxes.push(bx);labs.push({t,lines,x:o[0],y:o[1],px,col,al:o[2],w,box:bx});return true}return false};
  const Q=[];/* [priority, fn] */
  if(sel&&vis(sel.x,sel.z,0))Q.push([9,()=>place(sel.name,SX(sel.x),SY(sel.z),12,13,MT.wpTxt,800)]);
  if(GPS.wp&&!(sel&&Math.hypot(sel.x-GPS.wp.x,sel.z-GPS.wp.z)<2)&&vis(GPS.wp.x,GPS.wp.z,0))Q.push([8,()=>place(GPS.wp.label,SX(GPS.wp.x),SY(GPS.wp.z)-16,10,12.5,MT.wpTxt,700)]);
  /* one label per place: the selection / waypoint label replaces the badge's own label */
  const dupe=k=>(sel&&k.text===sel.name&&Math.hypot(k.X-SX(sel.x),k.Y-SY(sel.z))<10)||(GPS.wp&&k.text===GPS.wp.label&&Math.hypot(k.X-SX(GPS.wp.x),k.Y-SY(GPS.wp.z))<10);
  for(const k of marks)if(k.text&&!dupe(k)){const px=k.pr>=6?12.5:k.pr>=3?12:12;Q.push([k.pr,()=>place(k.text,k.X,k.Y,k.r,px,k.tcol,k.w,k.pr>=6)])}
  /* streets between the famous five and shops */
  const sfs=s>2.4?13:12;const streets=[];
  for(const L of MAPV.labels){if(!vis(L.x,L.z,0))continue;if(L.ty>2&&s<0.75)continue;if(L.ty>3&&s<1.3)continue;streets.push(L)}
  Q.push([2,()=>{g.font=`600 ${sfs}px Inter,Arial,sans-serif`;const seen=[];for(const L of streets){const tw=g.measureText(L.t).width;if(L.L*s<tw+16)continue;const X=SX(L.x),Y=SY(L.z);if(seen.some(q=>q[0]===L.t&&Math.hypot(q[1]-X,q[2]-Y)<240))continue;
    let a=L.a;if(a>Math.PI/2)a-=Math.PI;if(a<-Math.PI/2)a+=Math.PI;const ca=Math.abs(Math.cos(a)),sa=Math.abs(Math.sin(a)),hw=tw/2+3,hh=sfs*0.62;const ex=hw*ca+hh*sa,ey=hw*sa+hh*ca;const bx=[X-ex,Y-ey,X+ex,Y+ey];
    if(!free(bx))continue;boxes.push(bx);seen.push([L.t,X,Y]);labs.push({t:L.t,x:X,y:Y,px:sfs,col:L.ty===0?MT.main:MT.street,al:'center',w:L.ty<=2?700:600,rot:a,box:bx})}}]);
  Q.sort((a,b)=>b[0]-a[0]);for(const q of Q)q[1]();
  for(const L of labs){if(L.rot!=null){g.save();g.translate(L.x,L.y);g.rotate(L.rot);mapText(g,L.t,0,0,L.px,L.col,'center',L.w);g.restore()}else if(L.lines){mapText(g,L.lines[0],L.x,L.y-L.px*0.56,L.px,L.col,L.al,L.w);mapText(g,L.lines[1],L.x,L.y+L.px*0.56,L.px,L.col,L.al,L.w)}else mapText(g,L.t,L.x,L.y,L.px,L.col,L.al,L.w)}
  BM.labels=labs.map(L=>({t:L.t,px:L.px,box:L.box.map(v=>+v.toFixed(1))}));
  /* destination + waypoint */
  const dd=GPS.dest;if(dd&&dd.kind==='obj'){const X=SX(dd.x),Y=SY(dd.z);g.save();g.translate(X,Y);g.rotate(Math.PI/4);g.fillStyle=MT.ring;g.fillRect(-8.5,-8.5,17,17);g.fillStyle=MT.obj;g.fillRect(-6.5,-6.5,13,13);g.restore()}
  const pin=(x,z,col)=>{const X=SX(x),Y=SY(z);g.fillStyle=MT.ring;g.beginPath();g.moveTo(X,Y+2);g.lineTo(X-9,Y-13);g.arc(X,Y-16,9.5,Math.PI*0.9,Math.PI*2.1);g.closePath();g.fill();g.fillStyle=col;g.beginPath();g.moveTo(X,Y);g.lineTo(X-6.5,Y-12);g.arc(X,Y-16,7.5,Math.PI*0.9,Math.PI*2.1);g.closePath();g.fill();g.fillStyle=MT.ring;g.beginPath();g.arc(X,Y-16,2.8,0,TAU);g.fill()};
  if(GPS.wp)pin(GPS.wp.x,GPS.wp.z,MT.wp);
  /* the selection: a ring */
  if(sel&&vis(sel.x,sel.z,20)){const X=SX(sel.x),Y=SY(sel.z);g.strokeStyle=MT.ring;g.lineWidth=6;g.beginPath();g.arc(X,Y,15,0,TAU);g.stroke();g.strokeStyle=MT.hl||MT.wp;g.lineWidth=3;g.stroke()}
  /* player */
  {const p=player.car||player,yaw=player.car?player.car.yaw:player.yaw;g.save();g.translate(PX,PY);g.rotate(Math.PI-yaw);g.fillStyle=MT.meH;g.beginPath();g.arc(0,0,17,0,TAU);g.fill();g.fillStyle=MT.me;g.strokeStyle=MT.meL;g.lineWidth=2.5;g.beginPath();g.moveTo(0,-12);g.lineTo(8.5,9);g.lineTo(0,4.5);g.lineTo(-8.5,9);g.closePath();g.stroke();g.fill();g.restore()}
  /* scale bar: bottom right, clear of the card and the zoom column */
  {let m=50;for(const c of[20,50,100,200,500])if(c*s>=60){m=c;break}const port=H>W;const L=m*s;let x=W-L-70,y=H-14;if(port){x=14;const card=U.find(r=>r[4]==='mapInfo');y=card?card[1]-8:H-16}
    g.strokeStyle=MT.ui;g.lineWidth=2;g.beginPath();g.moveTo(x,y-5);g.lineTo(x,y);g.lineTo(x+L,y);g.lineTo(x+L,y-5);g.stroke();mapText(g,m+' m',x+L+8,y-3,12,MT.ui)}}
