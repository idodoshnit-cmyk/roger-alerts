'use strict';
/* Grand Kifisia — HUD: radar with GPS route, cash, health, clock, street/district, objective, timer, gauges, subtitles with speaker,
   toasts, banner, objective pointer, cinematic bars, onboarding hints. Public functions are listed in docs/GAMEPLAY.md. */
let running=false;// true while the simulation runs (false in menus, shop sheets and on the title screen)
let inputMode=(('ontouchstart' in window)||(window.matchMedia&&matchMedia('(pointer:coarse)').matches))?'touch':'kb';
function setInputMode(m){if(m===inputMode)return;inputMode=m;document.body.classList.toggle('touch',m==='touch');document.body.classList.toggle('kb',m!=='touch');HUDS.onbKey=''}
/* apply the guessed mode at once, so a desktop never shows the touch pads and the key legend on top of each other before the first input */
if(document.body){document.body.classList.toggle('touch',inputMode==='touch');document.body.classList.toggle('kb',inputMode!=='touch')}
const HUDS={sub:0,ban:0,cash:null,shown:-1,tick:0,last:{},view:58,toasts:[],hurt:0,onb:null,onbT:0,onbKey:'',onbShown:0,look:0,uses:0,mapOpened:0,gauge:null,timer:null,cine:false,street:'',wptOn:false,near:[],nearT:0};
const _hv=new THREE.Vector3();
const money2=v=>'€'+(Math.round(v*100)/100).toFixed(2);
function setTxt(id,t){if(HUDS.last[id]!==t){HUDS.last[id]=t;$(id).textContent=t}}

/* ---------- text feedback ---------- */
function subtitle(t,s,who){if(!t){$('sub').classList.remove('on');HUDS.sub=0;return}$('subWho').textContent=who?who:'';$('subWho').hidden=!who;$('subTxt').textContent=t;$('sub').classList.add('on');HUDS.sub=s||3}
function banner(t,s,fail,extra){if(HUDS.cine){HUDS.banQ=[t,s,fail,extra];return}/* never on top of a title card: it waits for the cinematic to end (§2.4) */const e=$('banner');e.querySelector('.t').textContent=t;e.querySelector('.s').textContent=s||'';const r=e.querySelector('.r');r.textContent=extra||'';r.hidden=!extra;e.classList.toggle('fail',!!fail);e.classList.remove('on');void e.offsetWidth;e.classList.add('on');HUDS.ban=fail?3.4:4.2;
  if(typeof stinger==='function'&&AC)stinger(fail?'fail':'pass');else sfx(fail?'fail':'pass')}
function objective(html,timer){const e=$('obj');if(!html){$('objBox').hidden=true;HUDS.last.obj='';return}$('objBox').hidden=false;if(HUDS.last.obj!==html){const was=HUDS.last.obj;HUDS.last.obj=html;e.innerHTML=html;e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');if(was!==undefined&&typeof stinger==='function'&&running)stinger('obj')}
  if(timer!==undefined)hudTimer(timer)}
/* mm:ss countdown under the objective; pass null to hide */
function hudTimer(secs,warnAt){const e=$('objTimer');if(secs==null){e.hidden=true;HUDS.timer=null;return}e.hidden=false;const s=Math.max(0,Math.ceil(secs));const t=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(HUDS.timer!==t){HUDS.timer=t;e.textContent=t}e.classList.toggle('warn',secs<=(warnAt==null?20:warnAt))}
/* labelled bar under the objective (car condition, noise…); v = 0..1; pass null to hide */
function hudGauge(label,v,col){const e=$('gauge');if(label==null){e.hidden=true;return}e.hidden=false;setTxt('gaugeLbl',label);$('gaugeFill').style.width=Math.round(clamp(v,0,1)*100)+'%';$('gaugeFill').style.background=col||'';}
function hudDetect(v){const e=$('detect');if(v==null||v<=0){e.hidden=true;return}e.hidden=false;$('detectFill').style.width=Math.round(clamp(v,0,1)*100)+'%';e.classList.toggle('hot',v>0.6)}
function toast(text,icon){const box=$('toasts');const el=document.createElement('div');el.className='toast '+(icon||'info');el.textContent=text;box.appendChild(el);HUDS.toasts.push({el,t:3.6});while(HUDS.toasts.length>3){const o=HUDS.toasts.shift();o.el.remove()}requestAnimationFrame(()=>el.classList.add('on'))}
/* ---------- money ---------- */
function addMoney(delta,label){delta=Math.round(delta*100)/100;if(!delta)return;const from=HUDS.shown<0?player.money:HUDS.shown;player.money=Math.max(0,Math.round((player.money+delta)*100)/100);if(delta>0)STATS.earned+=delta;else STATS.spent-=delta;
  HUDS.cash={from,to:player.money,t:0,dur:clamp(Math.abs(delta)*0.035,0.45,1.5),tick:0};const d=$('cashDelta');d.textContent=(delta>0?'+':'−')+money2(Math.abs(delta)).slice(0)+(label?'  '+label:'');d.className=delta>0?'plus':'minus';void d.offsetWidth;d.classList.add('on');$('money').classList.toggle('up',delta>0);$('money').classList.toggle('down',delta<0);
  if(typeof saveGame==='function')saveGame()}
/* pay for something; returns false (and tells the player) when there is not enough money */
function spend(amount,label){if(player.money+1e-6<amount){subtitle('Not enough money — you need '+money2(amount)+'.',2.2);if(typeof uiSound==='function')uiSound('no');return false}addMoney(-amount,label);sfx('buy');return true}
function cashFlash(a,b){HUDS.cash={from:a,to:b,t:0,dur:1.2,tick:0}}
function hudHurt(n){HUDS.hurt=Math.min(1,HUDS.hurt+n/40+0.25);if(SETTINGS.haptics&&navigator.vibrate){try{navigator.vibrate(Math.min(120,20+n*3))}catch(e){}}}
/* ---------- cinematic bars (cut-scenes, mission intros) ---------- */
function cinema(on,title,sub){HUDS.cine=!!on;document.body.classList.toggle('cine',!!on);$('cineT').textContent=title||'';$('cineS').textContent=sub||'';if(!on&&HUDS.banQ){const q=HUDS.banQ;HUDS.banQ=null;banner(q[0],q[1],q[2],q[3])}}
function hudShow(on){$('hud').hidden=!on}
/* weapon / item slot under the clock: hudWeapon('Paint pistol','12 / 48') — hudWeapon(null) hides it */
function hudWeapon(name,ammo){const e=$('wslot');if(!name){e.hidden=true;return}e.hidden=false;setTxt('wName',name);setTxt('wAmmo',ammo==null?'':String(ammo))}

/* ---------- radar ---------- */
const RAD={c:$('mmc'),g:null,px:0,d:1};
function radarResize(){const css=$('radar').clientWidth||118;RAD.d=Math.min(2,window.devicePixelRatio||1);const px=Math.round(css*RAD.d);if(px!==RAD.px){RAD.px=px;RAD.c.width=RAD.c.height=px}RAD.g=RAD.c.getContext('2d')}
function drawMinimap(dt){if(!RAD.g||!MAPV.ready)return;const g=RAD.g,W=RAD.px,p=player.car||player,d=RAD.d;dt=dt||0;
  const want=player.interior?26:player.car?lerp(72,120,clamp(Math.abs(player.car.vf||0)/26,0,1)):58;HUDS.view+=(want-HUDS.view)*(1-Math.exp(-2.4*dt));/* frame-rate independent (§4.4) */const R=HUDS.view,pxm=W/2/R,cx=W/2,cy=W*0.57,phi=camYaw+Math.PI,co=Math.cos(phi),si=Math.sin(phi);
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#161b22';g.fillRect(0,0,W,W);
  const tile=radarTile(p.x,p.z);g.translate(cx,cy);g.rotate(phi);g.scale(pxm,pxm);g.translate(-p.x,-p.z);
  if(!player.interior){g.imageSmoothingQuality='high';g.drawImage(tile,MAPV.tcx-TILE_SPAN/2,MAPV.tcz-TILE_SPAN/2,TILE_SPAN,TILE_SPAN)}
  if(GPS.pts&&GPS.dest&&!player.interior)gpsStroke(g,pxm,gpsColor(),3.4*d);
  /* indoors: the walk-in interior's floor plan (its collision walls, 35_interiors IN.alive.segs) and the counters / doors you can use, as gold dots */
  if(player.interior&&typeof IN!=='undefined'&&IN.alive&&IN.alive.segs){const L=IN.alive;
    if(!L.mmBox){let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const e of L.segs){const q=e[1];if(!q||q.ax===undefined)continue;x0=Math.min(x0,q.ax,q.bx);x1=Math.max(x1,q.ax,q.bx);z0=Math.min(z0,q.az,q.bz);z1=Math.max(z1,q.az,q.bz)}L.mmBox=x1>x0?[x0,z0,x1,z1]:null}
    if(L.mmBox){const b=L.mmBox;g.fillStyle='#2a313b';g.fillRect(b[0],b[1],b[2]-b[0],b[3]-b[1])}
    g.strokeStyle='rgba(236,240,245,.9)';g.lineWidth=2.4*d/pxm;g.lineCap='round';g.beginPath();
    for(const e of L.segs){const q=e[1];if(!q||q.ax===undefined||q.kind==='t')continue;g.moveTo(q.ax,q.az);g.lineTo(q.bx,q.bz)}g.stroke();
    if(L.inter)for(const it of L.inter){g.fillStyle=/^Leave/.test(typeof it.label==='string'?it.label:'')?'#7fd3ff':'#ffc832';g.beginPath();g.arc(it.x,it.z,4.2*d/pxm,0,TAU);g.fill()}}
  g.setTransform(1,0,0,1,0,0);
  const edge=9*d,blip=(x,z,pin)=>{const rx=x-p.x,rz=z-p.z;let sx=(rx*co-rz*si)*pxm,sy=(rx*si+rz*co)*pxm;let X=cx+sx,Y=cy+sy;const out=X<edge||X>W-edge||Y<edge||Y>W-edge;if(out){if(!pin)return null;/* clamp along the ray from the centre to the frame */
      const kx=sx>0?(W-edge-cx)/sx:sx<0?(edge-cx)/sx:1e9,ky=sy>0?(W-edge-cy)/sy:sy<0?(edge-cy)/sy:1e9,k=Math.min(kx,ky);X=cx+sx*k;Y=cy+sy*k}_bl[0]=X;_bl[1]=Y;_bl[2]=out;return _bl};
  /* places worth knowing about */
  for(let i=0;i<PLACES.length;i++){const P=PLACES[i];if(P.minor)continue;const q=blip(P.x,P.z,false);if(q){const st=CATSTYLE[P.cat]||CATSTYLE.other;mapBadge(g,q[0],q[1],6.5*d,st[0],st[1])}}
  for(let i=0;i<POIS.length;i++){const P=POIS[i];if(!P.special)continue;const q=blip(P.x,P.z,false);if(q){const st=CATSTYLE[P.cat]||CATSTYLE.other;mapBadge(g,q[0],q[1],6.5*d,st[0],st[1])}}
  if(typeof MISSIONS!=='undefined'){if(!mission){let n=0;for(const m of HUDS.near){if(m.hidden&&m.hidden())continue;const a=mAt(m);const q=blip(a.x,a.z,n<3);if(q)mapBadge(g,q[0],q[1],(q[2]?7:8.5)*d,SAVE.done[m.id]?'#8fa08f':'#ffc832',null,m.icon);n++}}
    else{if(mission.blips)for(const b of mission.blips()){const q=blip(b.x,b.z,!!b.pin);if(q){g.fillStyle='rgba(8,11,16,.9)';g.beginPath();g.arc(q[0],q[1],5.5*d,0,TAU);g.fill();g.fillStyle=b.col||'#ff4d3d';g.beginPath();g.arc(q[0],q[1],4*d,0,TAU);g.fill()}}}}
  const D=GPS.dest;if(D){const q=blip(D.x,D.z,true);if(q){const s=(q[2]?5.5:7)*d,pulse=1+Math.sin(performance.now()/260)*0.12;g.save();g.translate(q[0],q[1]);g.rotate(Math.PI/4);g.fillStyle='rgba(8,11,16,.95)';g.fillRect(-s*pulse-1.5*d,-s*pulse-1.5*d,(s*pulse+1.5*d)*2,(s*pulse+1.5*d)*2);g.fillStyle=gpsColor();g.fillRect(-s*pulse,-s*pulse,s*pulse*2,s*pulse*2);g.restore()}}
  /* north */
  {const k=Math.min((W/2-10*d)/Math.max(1e-3,Math.abs(si)),(cy-10*d)/Math.max(1e-3,Math.abs(co)),1e5);let nx=cx+si*k,ny=cy-co*k;if(-co>0)ny=Math.min(ny,W-10*d);nx=clamp(nx,10*d,W-10*d);ny=clamp(ny,10*d,W-10*d);g.fillStyle='rgba(8,11,16,.85)';g.beginPath();g.arc(nx,ny,7.5*d,0,TAU);g.fill();g.fillStyle='#fff';g.font=`700 ${Math.round(10.5*d)}px "Barlow Condensed",Inter,Arial,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('N',nx,ny+0.5*d)}
  /* player arrow (view cone hint + arrow) */
  g.save();g.translate(cx,cy);g.rotate(-((player.car?player.car.yaw:player.yaw)-camYaw));const a=7.5*d;g.fillStyle='#fff';g.strokeStyle='#0b0e12';g.lineWidth=2*d;g.lineJoin='round';g.beginPath();g.moveTo(0,-a*1.25);g.lineTo(a*0.85,a*0.9);g.lineTo(0,a*0.45);g.lineTo(-a*0.85,a*0.9);g.closePath();g.stroke();g.fill();g.restore();
  if(HUDS.hurt>0.01){g.fillStyle=`rgba(255,60,40,${HUDS.hurt*0.35})`;g.fillRect(0,0,W,W)}}
const _bl=[0,0,false];

/* ---------- pointer in the 3D view (§5.3): the route point 15-45 m ahead (GPS.arrow, 86_map), labelled with the remaining route distance;
   at the end of the route it switches to the destination, with its name under 60 m ---------- */
function hudPointer(){const el=$('wpt'),D=GPS.dest,A=GPS.arrow;if(!D||!A||HUDS.cine||player.interior||!running||GPS.arrived){if(HUDS.wptOn){HUDS.wptOn=false;el.hidden=true}return}
  const p=player.car||player;const dist=Math.hypot(D.x-p.x,D.z-p.z);if(dist<2.5){if(HUDS.wptOn){HUDS.wptOn=false;el.hidden=true}return}
  _hv.set(A.x,groundY(A.x,A.z)+(A.end?2.6:2.0),A.z).project(camera);const W=innerWidth,H=innerHeight;let x=(_hv.x*0.5+0.5)*W,y=(-_hv.y*0.5+0.5)*H;const behind=_hv.z>1;
  const mx=46,mt=58,mb=H>W?300:96;let off=behind||x<mx||x>W-mx||y<mt||y>H-mb,ang=0;
  if(off){let dx=x-W/2,dy=y-H/2;if(behind){dx=-dx;dy=Math.abs(dy)+H}const k=Math.min((W/2-mx)/Math.max(1,Math.abs(dx)),(dy<0?(H/2-mt):(H/2-mb))/Math.max(1,Math.abs(dy)));x=W/2+dx*k;y=H/2+dy*k;ang=Math.atan2(dy,dx)}
  x=clamp(x,mx,W-mx);
  /* never on top of the radar, the money/clock, ☰, the turn banner or the objective: slide below them (the distance text hangs ~30 px under the icon) */
  {const now=performance.now();if(!HUDS.avoid||now-HUDS.avoid.t>400){const L=[];for(const id of['radar','topr','pauseBtn','topc','objBox']){const e=$(id);if(!e||e.hidden||!e.offsetParent)continue;const r=e.getBoundingClientRect();if(r.width>0&&r.height>0)L.push(r)}HUDS.avoid={t:now,L}}
   for(let k=0;k<3;k++){let moved=false;for(const r of HUDS.avoid.L)if(x>r.left-20&&x<r.right+20&&y>r.top-20&&y<r.bottom+34){y=r.bottom+34;moved=true}if(!moved)break}}
  if(!HUDS.wptOn){HUDS.wptOn=true;el.hidden=false}el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;el.classList.toggle('off',off);el.classList.toggle('wp',D.kind==='wp');el.classList.toggle('end',!!A.end);$('wptIc').style.transform=off?`rotate(${(ang+Math.PI/2).toFixed(2)}rad)`:'';
  const m=GPS.pts&&!GPS.fallback?GPS.remain:dist;let t=m>=1000?(m/1000).toFixed(1)+' km':m<100?Math.max(5,Math.round(m/5)*5)+' m':Math.round(m/10)*10+' m';if(A.end&&m<60&&D.label)t=D.label+' · '+t;
  if(HUDS.last.wptD!==t){HUDS.last.wptD=t;$('wptD').textContent=t}}

/* ---------- turn-by-turn banner (top centre): next manoeuvre of the GPS route (86_map gpsNext), distance to it, destination + ETA ---------- */
const NAVIC={straight:'<path d="M12 21V4M5.5 10.5 12 4l6.5 6.5"/>',turn:'<path d="M6 21v-7.5a4.5 4.5 0 0 1 4.5-4.5H19M14 4l5 5-5 5"/>',slight:'<path d="M7 21v-6.5l9.5-9.5M10 5h6.5v6.5"/>',
  uturn:'<path d="M15 21V9.5a4.5 4.5 0 0 0-9 0V13M2.5 10 6 13.5 9.5 10"/>',dest:'<path d="M12 21.5s6.5-6.3 6.5-11.4a6.5 6.5 0 0 0-13 0c0 5.1 6.5 11.4 6.5 11.4z"/><circle cx="12" cy="10" r="2.4"/>'};
function navIcon(type,dir){const k=type==='dest'?'dest':NAVIC[type]?type:'straight';const flip=dir<0&&k!=='dest'&&k!=='straight'&&k!=='uturn'||(k==='uturn'&&dir>0);
  return`<svg viewBox="0 0 24 24"${flip?' style="transform:scaleX(-1)"':''}>${NAVIC[k]}</svg>`}
const fmtNavD=m=>m>=1000?(m/1000).toFixed(1)+' km':m>=100?Math.round(m/10)*10+' m':Math.max(5,Math.round(m/5)*5)+' m';
function fmtEta(m,drive){const s=m/(drive?7.5:1.35);if(s<50)return'<1 min';return Math.round(s/60)+' min'}
/* the banner (§5.2): navBanner() (86_map) text, changed at most every 0.5 s; indoors "Leave <shop> to continue"; with no street route "follow the arrow".
   During a mission it is a compact line under the objective (class obj) */
function hudNav(dt){const el=$('nav');const b=(running&&!HUDS.cine&&GPS.dest&&!(typeof DLG!=='undefined'&&DLG.open))?navBanner():null;
  if(!b){if(HUDS.navOn){HUDS.navOn=false;el.hidden=true;document.body.classList.remove('navOn')}HUDS.navShown=null;return}
  HUDS.navT=(HUDS.navT||0)+(dt||0);const sh=HUDS.navShown;
  if(!sh||(b.t!==sh.t&&HUDS.navT>=0.5)||(b.t===sh.t)){if(!sh||b.t!==sh.t)HUDS.navT=0;HUDS.navShown=b}
  const n=HUDS.navShown;
  if(!HUDS.navOn){HUDS.navOn=true;el.hidden=false;document.body.classList.add('navOn')}
  const ik=n.type+'|'+n.dir+'|'+(GPS.kind==='obj');if(HUDS.last.navIk!==ik){HUDS.last.navIk=ik;$('navIc').innerHTML=navIcon(n.type,n.dir);el.classList.toggle('obj',GPS.kind==='obj')}
  el.classList.toggle('mis',typeof mission!=='undefined'&&!!mission&&GPS.kind==='obj');
  setTxt('navD',n.d||'');setTxt('navT',n.t);setTxt('navS',n.s||'')}

/* ---------- onboarding: one small hint at a time, gone for good once done ---------- */
const ONB=[
 {id:'move',foot:1,t:'Drag the <b>left side</b> of the screen to walk. Push further to run.',k:'<b>W A S D</b> to move',done:s=>STATS.walked-s.w>7},
 {id:'look',t:'Drag the <b>right side</b> to look around.',k:'Hold the <b>mouse button</b> and drag to look around',done:()=>HUDS.look>1.3},
 {id:'sprint',foot:1,t:'Tap <b>SPRINT</b> to go faster.',k:'Hold <b>Shift</b> to sprint · <b>Space</b> jumps',done:()=>player.spd>PMOVE.RUN+1},
 {id:'use',foot:1,t:'Walk up to a person or a door — a <b>gold button</b> appears. Tap it.',k:'Walk up to a person or a door and press <b>E</b>',done:()=>HUDS.uses>0},
 {id:'car',t:'Stand next to any car and tap <b>CAR</b> to drive it.',k:'Stand next to any car and press <b>F</b> to drive it',done:()=>STATS.cars>0||!!player.car},
 {id:'map',t:'Tap the <b>radar</b> for the map, missions and settings.',k:'Press <b>M</b> for the map, missions and settings',done:()=>HUDS.mapOpened>0}];
function onboardTick(dt){const f=SAVE.flags.onb||(SAVE.flags.onb={});const el=$('hint');el.classList.toggle('held',$('sub').classList.contains('on'));
  if(HUDS.cine||(typeof DLG!=='undefined'&&DLG.open)||(typeof mission!=='undefined'&&mission&&mission.quiet)||(player.car&&HUDS.onb&&HUDS.onb.o.foot)){el.classList.remove('on');HUDS.onbKey='';return}/* walking hints wait while driving */
  if(!HUDS.onb){const next=ONB.find(o=>!f[o.id]&&!(o.foot&&player.car));if(!next){el.classList.remove('on');return}HUDS.onbT+=dt;if(HUDS.onbT<1.2)return;HUDS.onb={o:next,w:STATS.walked,t:0};HUDS.onbKey=''}
  const cur=HUDS.onb;cur.t+=dt;const key=cur.o.id+inputMode;if(HUDS.onbKey!==key){HUDS.onbKey=key;el.innerHTML=inputMode==='touch'?cur.o.t:cur.o.k;el.classList.add('on')}
  if(cur.o.done(cur)||cur.t>40){f[cur.o.id]=1;HUDS.onb=null;HUDS.onbT=0;el.classList.remove('on');if(cur.t<=40&&typeof uiSound==='function')uiSound('ok')}}

/* extra action buttons registered by other modules (80_player registerAction): a column of round buttons above the on-foot pad, shown only while
   a.visible() is true (and never in a car / dialogue); the label and the lit state (a.active) are refreshed by hudUpdate. Keys: a.key (KeyboardEvent.code). */
function xactBuild(){const host=$('hud');if(!host)return;let col=$('xact');if(!col){col=document.createElement('div');col.id='xact';host.appendChild(col)}
  for(const a of XACT){if(a.el&&a.el.parentNode===col)continue;const b=document.createElement('button');b.type='button';b.className='btn xbtn';b.dataset.id=a.id;b.hidden=true;a._v=false;a._l=null;
    b.textContent=typeof a.label==='function'?a.label():(a.label||a.id);let tid=null;
    const dn=e=>{e.preventDefault();e.stopPropagation();if(e.changedTouches){if(tid!==null)return;tid=e.changedTouches[0].identifier;setInputMode('touch')}b.classList.add('down');try{a.onDown&&a.onDown()}catch(er){console.warn(er)}},
      up=e=>{if(e.changedTouches){let mine=false;for(const t of e.changedTouches)if(t.identifier===tid)mine=true;if(!mine)return;tid=null}b.classList.remove('down');try{a.onUp&&a.onUp()}catch(er){console.warn(er)}};
    b.addEventListener('touchstart',dn,{passive:false});b.addEventListener('touchend',e=>{e.preventDefault();up(e)},{passive:false});b.addEventListener('touchcancel',up);
    b.addEventListener('mousedown',e=>{dn(e);const u=()=>{up(e);removeEventListener('mouseup',u)};addEventListener('mouseup',u)});a.el=b;col.appendChild(b)}}
function xactKey(code,down){if(!XACT.length||player.car||(typeof DLG!=='undefined'&&DLG.open))return false;for(const a of XACT){if(a.key!==code)continue;if(down&&a.visible&&!a.visible())continue;try{down?(a.onDown&&a.onDown()):(a.onUp&&a.onUp())}catch(e){console.warn(e)}return true}return false}
/* ---------- per-frame HUD update (called from the main loop) ---------- */
function hudUpdate(dt){
  if(HUDS.sub>0){HUDS.sub-=dt;if(HUDS.sub<=0)$('sub').classList.remove('on')}
  if(HUDS.ban>0){HUDS.ban-=dt;if(HUDS.ban<=0)$('banner').classList.remove('on')}
  for(let i=HUDS.toasts.length-1;i>=0;i--){const o=HUDS.toasts[i];o.t-=dt;if(o.t<=0){o.el.classList.remove('on');const el=o.el;setTimeout(()=>el.remove(),350);HUDS.toasts.splice(i,1)}}
  if(!running)return;
  /* cash: count towards the real balance (also catches changes made by other modules) */
  if(!HUDS.cash&&HUDS.shown!==player.money){if(HUDS.shown<0){HUDS.shown=player.money;setTxt('money',money2(player.money))}else HUDS.cash={from:HUDS.shown,to:player.money,t:0,dur:0.6,tick:0}}
  if(HUDS.cash){const c=HUDS.cash;c.t+=dt;const u=Math.min(1,c.t/c.dur),e=1-Math.pow(1-u,3);HUDS.shown=u>=1?c.to:c.from+(c.to-c.from)*e;setTxt('money',money2(HUDS.shown));c.tick-=dt;if(c.tick<=0&&u<1){c.tick=0.07;if(typeof uiSound==='function')uiSound('coin')}
    if(u>=1){HUDS.cash=null;HUDS.shown=player.money;$('money').classList.remove('up','down')}}
  if(HUDS.hurt>0){HUDS.hurt=Math.max(0,HUDS.hurt-dt*1.6);$('vign').style.boxShadow=HUDS.hurt>0.01?`inset 0 0 ${Math.round(60+HUDS.hurt*90)}px rgba(255,40,20,${(HUDS.hurt*0.55).toFixed(2)})`:''}
  gpsUpdate(dt);drawMinimap(dt);hudPointer();hudNav(dt);onboardTick(dt);hudTags(dt);
  HUDS.tick-=dt;if(HUDS.tick>0)return;HUDS.tick=0.2;
  HUDS.nearT-=0.2;if(HUDS.nearT<=0&&typeof MISSIONS!=='undefined'){HUDS.nearT=1;HUDS.near=missionsByDistance()}
  for(let i=0;i<XACT.length;i++){const a=XACT[i];if(!a.el)continue;const v=!player.car&&(!a.visible||!!a.visible());if(a._v!==v){a._v=v;a.el.hidden=!v}if(v){const l=typeof a.label==='function'?a.label():a.label;if(a._l!==l){a._l=l;a.el.textContent=l}const on=!!a.active;if(a._on!==on){a._on=on;a.el.classList.toggle('on',on)}}}
  const h=Math.floor(tod),m=Math.floor((tod%1)*60);setTxt('clock',String(h).padStart(2,'0')+':'+String(m).padStart(2,'0'));
  setTxt('street',player.interior?districtName():streetName());setTxt('district',player.interior?'Indoors':districtName());
  const hp=Math.round(clamp(player.health,0,100));if(HUDS.last.hp!==hp){HUDS.last.hp=hp;$('hpFill').style.width=hp+'%';$('hp').classList.toggle('low',hp<35)}
  const inCar=!!player.car;if(HUDS.last.inCar!==inCar){HUDS.last.inCar=inCar;$('btnsFoot').hidden=inCar;$('btnsCar').hidden=!inCar;document.body.classList.toggle('driving',inCar)}
  if(!inCar){const ind=!!player.interior;if(HUDS.last.ind!==ind){HUDS.last.ind=ind;document.body.classList.toggle('indoor',ind);$('bCar').textContent=ind?'Exit':'Car';HUDS.last.nearCar=null}
    const near=ind||(!!nearestCar());if(HUDS.last.nearCar!==near){HUDS.last.nearCar=near;$('bCar').classList.toggle('dim',!near);$('bCar').classList.toggle('ready',near)}const sp=!!input.sprint;if(HUDS.last.sp!==sp){HUDS.last.sp=sp;$('bSprint').classList.toggle('on',sp)}
    const act=player.ball?'SHOOT':'PUNCH';setTxt('bActL',act)}
  else{const v=Math.round(Math.abs(player.car.vf||0)*3.6);setTxt('speedo',v+'');}
  if(HUDS.last.spd!==inCar){HUDS.last.spd=inCar;$('speedBox').hidden=!inCar}}

/* overhead name tags (DOM): NPC records with `tag` AND `domTag` (the fallback IB students of 87b; the characters module draws its own sprite tags for cast members) gets a floating label above the head, e.g. n.tag='ISA IB Student'.
   Readable at any distance up to 34 m, fading out beyond 22 m; hidden behind the camera, indoors-vs-outdoors mismatches and in cutscenes. */
const TAGS={list:[],t:0,pool:[],_v:new THREE.Vector3()};
function hudTags(dt){TAGS.t-=dt;if(TAGS.t<=0){TAGS.t=1;TAGS.list=NPCS.filter(n=>n.tag&&n.domTag)}
  let used=0;const W=innerWidth,H=innerHeight,hide=HUDS.cine||(typeof DLG!=='undefined'&&DLG.open);
  if(!hide)for(const n of TAGS.list){const h=n.h;if(!h||!h.root.visible)continue;if(!!n.interior!==!!player.interior)continue;const d=camera.position.distanceTo(h.root.position);if(d>34)continue;
    const v=TAGS._v.copy(h.root.position);v.y+=(n.tagH||2.08)*(h.scale||1);v.project(camera);if(v.z>1||v.x<-1.1||v.x>1.1||v.y<-1.1||v.y>1.1)continue;
    let el=TAGS.pool[used];if(!el){el=document.createElement('div');el.className='ntag';$('hud').appendChild(el);TAGS.pool.push(el)}used++;
    const txt=n.tag;if(el._t!==txt){el._t=txt;el.textContent=txt}const k=clamp((34-d)/12,0,1),sc=clamp(9/Math.max(d,4),0.62,1.15);
    el.style.display='';el.style.opacity=k.toFixed(2);el.style.transform=`translate(${((v.x+1)/2*W).toFixed(1)}px,${((1-v.y)/2*H).toFixed(1)}px) translate(-50%,-100%) scale(${sc.toFixed(3)})`}
  for(let i=used;i<TAGS.pool.length;i++)if(TAGS.pool[i].style.display!=='none')TAGS.pool[i].style.display='none'}

/* layout audit for QA (§11 C1/B9): every visible HUD control and text lane, the stick zone and the overlay frame, in CSS pixels */
function hudRects(){const out={},W=innerWidth,H=innerHeight;
  const ids=['radar','pauseBtn','topr','objBox','nav','hint','sub','offer','wpt','bJump','bSprint','bAct','bCar','bUse','bExit','bGas','bBrake','bHand','bHorn','wFire','wAimB','wRel','wslot','xact','speedBox','toasts','skip','uiX'];
  for(const id of ids){const e=$(id);if(!e)continue;const cs=getComputedStyle(e);if(e.hidden||cs.display==='none'||cs.visibility==='hidden'||+cs.opacity===0)continue;const r=e.getBoundingClientRect();if(r.width<1||r.height<1)continue;
    let p=e.parentElement,vis=true;while(p&&p!==document.body){const c=getComputedStyle(p);if(p.hidden||c.display==='none'||c.visibility==='hidden'){vis=false;break}p=p.parentElement}if(!vis)continue;
    out[id]={x:+r.left.toFixed(1),y:+r.top.toFixed(1),w:+r.width.toFixed(1),h:+r.height.toFixed(1)}}
  const st=typeof stickTop==='function'?stickTop():H*0.4;out.stick={x:0,y:+st.toFixed(1),w:W/2,h:+(H-st).toFixed(1)};
  const f=$('menu')&&!$('menu').hidden?$('menu'):($('sheet')&&!$('sheet').hidden?$('sheet'):null);if(f){const r=f.getBoundingClientRect();out.frame={x:r.left,y:r.top,w:r.width,h:r.height}}
  return out}
