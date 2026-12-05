'use strict';
/* Grand Kifisia — overlays (one gold ✕, scrim, frame, phone Back guard), title menu, pause menu (RESUME / MAP / MISSIONS / STATS / SETTINGS / CREDITS),
   new-game confirmation, opening cinematic.
   Owner: game agent. Public: MENU, UI, uiTop(), uiClose(how), uiSync(), ensureGuard(), openMenu(tab,opt), closeMenu(), menuTab(name), menuKey(code),
   menuMapInfo(), titleReady(), startGame(opts), openingCinematic().
   Overlays (docs/qa/mapctl_SPEC.md §3): the map, the pause menu, title Settings/Credits, the shop sheet, the mission-failed card, the dialogue and the
   weapon wheel. They never stack (only a confirm sits on top). Every one closes with the same five exits — the gold ✕ in the pause-button square,
   a tap on the dimmed game outside the panel, a tap on the radar, phone Back, Esc / the opener key — and all of them call uiClose(how). */
const MENU={open:false,title:false,tab:'home',drawn:0,confirm:false,fromPause:false};
const MENU_TABS=[['home','Resume'],['map','Map'],['brief','Missions'],['stats','Stats'],['settings','Settings'],['credits','Credits']];
const CREDITS_TXT=`GRAND KIFISIA
A game made by a group of friends, set in the real centre of Kifisia, Athens. Everything is 1:1 in metres, built from open map data.
Names of real businesses appear only as plain text signs at their real locations. No logos are used.

MAP AND TERRAIN
Streets, buildings, shops, trees, lamps and benches: © OpenStreetMap contributors, ODbL — openstreetmap.org/copyright
Additional places: Overture Maps Foundation (CDLA-Permissive 2.0 / ODbL)
Terrain: Copernicus EU-DEM v1.1 (© European Union, Copernicus Land Monitoring Service)

PHOTOS (loading screen)
Wikimedia Commons contributors, CC BY-SA — titles and authors listed in ref/list.json of the project

PEOPLE AND ANIMATION
Microsoft Rocketbox Avatar Library — 41 rigged avatars and 127 motion-capture clips — © Microsoft Corporation, MIT licence — github.com/microsoft/Microsoft-Rocketbox
Hand-keyed clips (punch, basketball shot, fence climb, eating, sitting, giving): original work for Grand Kifisia

MATERIALS
Poly Haven textures and foliage (asphalt, pavers, marble, plaster, stone, brick, bark, leaves…) — Poly Haven contributors, CC0 — polyhaven.com

FONTS
Bebas Neue — Dharma Type, SIL Open Font License 1.1
Barlow Condensed — Jeremy Tribby, SIL Open Font License 1.1
Inter — Rasmus Andersson, SIL Open Font License 1.1
(packaged by Fontsource, MIT)

ENGINE
three.js r147 — MIT licence — threejs.org

SOUND
All sound is synthesised live in the browser (WebAudio); no recordings are used.

Thanks to everyone who maps Kifisia on OpenStreetMap.`;

/* ============================== OVERLAY MANAGER ============================== */
const UI={closedAt:-1e9,openedAt:0,last:undefined,armQuit:false,quitT:0,msgT:0,mapOpens:0,cap:0,
  closers:['uiX','scrim','radar','menuClose']};
try{UI.cap=+(store.get('mapCap',0))||0}catch(e){}
/* input time: guards (reopen 300 ms, HUD presses 250 ms, tap length) compare the events' own timestamps, so a long frame that delays
   event processing cannot turn a tap into a long press or make a later tap look like the closing one */
const UIT={cur:0};
function inT(e){const n=performance.now();const t=e&&e.timeStamp>0&&Math.abs(n-e.timeStamp)<5000?e.timeStamp:n;UIT.cur=t;queueMicrotask(()=>{if(UIT.cur===t)UIT.cur=0});return t}
const uiNow=()=>UIT.cur||performance.now();
/* the open overlay: 'map' | 'pause' | 'titleSettings' | 'titleCredits' | a sheet kind ('shop', 'failed', …) | 'dialogue' | 'wheel' | null */
function uiTop(){if(MENU.open){if(MENU.title)return MENU.tab==='credits'?'titleCredits':'titleSettings';return MENU.tab==='map'?'map':'pause'}
  const sh=$('sheet');if(sh&&!sh.hidden)return(typeof SHEET!=='undefined'&&SHEET.kind)||'sheet';
  if(typeof DLG!=='undefined'&&DLG.open)return'dialogue';
  if(typeof WPN!=='undefined'&&WPN.wheel)return'wheel';
  return null}
/* close whatever is open, the same way for every exit. how: 'x' | 'outside' | 'radar' | 'back' | 'esc' | 'key' | 'resume' | 'go' */
function uiClose(how){how=how||'x';if(!uiTop())return false;
  if(MENU.confirm&&how!=='x'&&how!=='go'){menuConfirmCancel();return true}/* a confirm: outside tap, Back or Esc = Cancel; ✕ closes everything */
  for(let n=0;n<6;n++){const k=uiTop();if(!k)break;
    if(k==='dialogue'){if(typeof dlgCloseAs==='function')dlgCloseAs(how);else dlgClose()}
    else if(k==='wheel'){if(typeof wWheel==='function')wWheel(false);else break}
    else if(MENU.open)closeMenu();
    else if(typeof closeSheetAs==='function')closeSheetAs(how);else closeSheet()}
  uiAfterClose(how);return true}
/* clean resume (§3.4): no dt spike, no stick or look carried over, auto-follow waits its 1 s, and HUD presses are ignored for 250 ms */
function uiAfterClose(how){const now=performance.now();UI.closedAt=uiNow();
  if($('start').hidden&&!uiTop()){running=true;last=now;input.jx=input.jy=0;input.looking=false;input.gas=input.rev=input.brake=false;for(const k in keys)keys[k]=false;
    if(typeof joyEnd==='function'&&JOY.id!==null)joyEnd();if(typeof LOOK!=='undefined'){LOOK.id=null;LOOK.vx=LOOK.vy=0}if(typeof MOUSE!=='undefined')MOUSE.down=false;
    lastDrag=now;if(typeof CTL!=='undefined'){CTL.latched=false;CTL.relT=1}}
  uiSync()}
/* body classes follow the open overlay: ov (scrim + ✕ + radar CLOSE), ovT (title: opaque), ovD (dialogue: light), ovW (weapon wheel: no scrim) */
function uiSync(){const t=uiTop();if(t===UI.last)return;const was=UI.last;UI.last=t;const b=document.body;
  b.classList.toggle('ov',!!t);b.classList.toggle('ovT',t==='titleSettings'||t==='titleCredits');b.classList.toggle('ovD',t==='dialogue');b.classList.toggle('ovW',t==='wheel');b.classList.toggle('ovM',t==='map');
  $('scrim').hidden=!t||t==='wheel';$('uiX').hidden=!t;
  const cap=t==='map'&&UI.cap<3;$('uiCap').hidden=!cap;if(cap&&was!=='map'){UI.cap++;try{store.set('mapCap',UI.cap)}catch(e){}}
  if(t&&!was)UI.openedAt=performance.now()}
const uiCanOpen=()=>uiNow()-UI.closedAt>300;
function uiMsg(text,secs){const e=$('uiMsg');e.textContent=text;e.hidden=false;clearTimeout(UI.msgT);UI.msgT=setTimeout(()=>{e.hidden=true},(secs||2.5)*1000)}
/* ---------- phone Back (§3.5): one guard history entry; never history.back() ---------- */
function ensureGuard(){if(!$('start').hidden&&!MENU.open&&!MENU.started)return;
  try{if(!history.state||history.state.gk!=='guard')history.pushState({gk:'guard'},'')}catch(e){}
  if(UI.armQuit){UI.armQuit=false;clearTimeout(UI.quitT)}}
addEventListener('popstate',e=>{inT(e);const t=uiTop();
  if(t){uiClose('back');ensureGuard();return}
  if(!$('start').hidden)return;/* on the title with nothing open: Back leaves */
  /* nothing open in the game: pause + "press Back again"; quit stays armed for 2.5 s without the guard, so a second Back really leaves */
  openMenu('home',{force:true});uiMsg('Press Back again to leave Grand Kifisia',2.5);UI.armQuit=true;clearTimeout(UI.quitT);UI.quitT=setTimeout(()=>{UI.armQuit=false;ensureGuard()},2500)});
/* any tap re-arms the guard (inside a user gesture, so the browser keeps the entry) */
for(const ev of['touchend','mouseup','keydown'])addEventListener(ev,e=>{if(ev==='keydown'&&e.code==='Escape')return;if($('start').hidden||MENU.open)ensureGuard()},true);
/* ---------- tap rule (§2.3): act on release within the element + 8 px, ≤ ms, moved < 10 px; a drag is handed to LOOK (turns the camera) ---------- */
function tapBind(el,fn,o){if(typeof el==='string')el=$(el);if(!el)return;o=o||{};const ms=o.ms||350,pad=8;let T=null;
  el.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();const now=inT(e);if(typeof setInputMode==='function')setInputMode('touch');if(T)return;const t=e.changedTouches[0];
    T={id:t.identifier,x:t.clientX,y:t.clientY,lx:t.clientX,ly:t.clientY,t:now,look:false,dead:false};el.classList.add('on')},{passive:false});
  el.addEventListener('touchmove',e=>{e.preventDefault();e.stopPropagation();if(!T)return;for(const t of e.changedTouches){if(t.identifier!==T.id)continue;
    if(!T.look&&!T.dead&&Math.hypot(t.clientX-T.x,t.clientY-T.y)>=10){el.classList.remove('on');if(o.look&&typeof LOOK!=='undefined'&&LOOK.id===null&&running){T.look=true;LOOK.id=t.identifier;input.looking=true}else T.dead=true}
    if(T.look){lookBy(t.clientX-T.lx,t.clientY-T.ly);}T.lx=t.clientX;T.ly=t.clientY}},{passive:false});
  const end=(e,cancel)=>{if(!T)return;const now=inT(e);for(const t of e.changedTouches){if(t.identifier!==T.id)continue;const r=el.getBoundingClientRect();
      const ok=!cancel&&!T.look&&!T.dead&&now-T.t<=ms&&Math.hypot(t.clientX-T.x,t.clientY-T.y)<10&&t.clientX>=r.left-pad&&t.clientX<=r.right+pad&&t.clientY>=r.top-pad&&t.clientY<=r.bottom+pad;
      if(T.look&&LOOK.id===T.id){LOOK.id=null;input.looking=typeof MOUSE!=='undefined'&&MOUSE.down}T=null;el.classList.remove('on');if(ok){ensureGuard();fn('touch')}}};
  el.addEventListener('touchend',e=>{e.preventDefault();e.stopPropagation();end(e,false)},{passive:false});
  el.addEventListener('touchcancel',e=>end(e,true));
  el.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation()});
  el.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();inT(e);fn('click')})}
/* outside taps: the scrim closes on a release within 24 px and 600 ms of its press (a pan that slides off the map never closes it) */
(function(){const s=$('scrim');let T=null;
  s.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();const now=inT(e);const t=e.changedTouches[0];if(!T)T={id:t.identifier,x:t.clientX,y:t.clientY,t:now}},{passive:false});
  s.addEventListener('touchmove',e=>{e.preventDefault()},{passive:false});
  s.addEventListener('touchend',e=>{e.preventDefault();e.stopPropagation();const now=inT(e);if(!T)return;for(const t of e.changedTouches){if(t.identifier!==T.id)continue;const ok=Math.hypot(t.clientX-T.x,t.clientY-T.y)<=24&&now-T.t<=600;T=null;if(ok)uiClose('outside')}},{passive:false});
  s.addEventListener('touchcancel',()=>{T=null});
  s.addEventListener('mousedown',e=>{e.preventDefault();T={id:'m',x:e.clientX,y:e.clientY,t:inT(e)}});
  s.addEventListener('mouseup',e=>{const now=inT(e);if(!T||T.id!=='m')return;const ok=Math.hypot(e.clientX-T.x,e.clientY-T.y)<=24&&now-T.t<=600;T=null;if(ok)uiClose('outside')})})();
tapBind('uiX',()=>uiClose('x'),{ms:600});

/* ---------- opening / closing the pause menu, the map and the title pages ---------- */
function openMenu(tab,opt){opt=opt||{};const title=!!opt.title;if(!title&&!$('start').hidden)return;if(!title&&(HUDS.cine||player.frozen&&typeof CUT!=='undefined'&&CUT))return;
  if(!opt.force&&!uiCanOpen())return;/* no instant reopen after a close */
  if(MENU.open){menuTab(tab||'home');return}
  if(uiTop())return;/* overlays never stack */
  MENU.open=true;MENU.title=title;MENU.drawn=0;MENU.confirm=false;MENU.fromPause=!!opt.fromPause;
  if(!title){running=false;for(const k in keys)keys[k]=false;input.gas=input.rev=input.brake=false;input.jx=input.jy=0;if(typeof joyEnd==='function'&&JOY.id!==null)joyEnd();if(typeof LOOK!=='undefined')LOOK.id=null;input.looking=false}
  const m=$('menu');m.hidden=false;m.classList.toggle('title',title);
  if(typeof uiSound==='function')uiSound('open');
  menuTab(tab&&MENU_TABS.some(t=>t[0]===tab)?tab:(title?'settings':'home'));uiSync()}
function closeMenu(){if(!MENU.open)return;MENU.open=false;const m=$('menu');m.hidden=true;m.classList.remove('map','title','fromPause');$('tabBody').innerHTML='';$('tabBody').className='';
  if(typeof BM!=='undefined'){if(BM.s)BM.lastS=BM.s;BM.c=null;BM.g=null;BM.ptr.clear();BM.sel=null}
  if(typeof uiSound==='function')uiSound('close');
  if(!MENU.title){saveGame();if(!uiTop()&&$('start').hidden){running=true;last=performance.now()}}MENU.title=false;MENU.confirm=false;MENU.fromPause=false;UI.closedAt=uiNow();uiSync()}
/* the list rows (wired once) */
(function(){$('menuList').querySelectorAll('.mrow[data-t]').forEach(b=>b.addEventListener('click',()=>{const t=b.dataset.t;if(t==='map')MENU.fromPause=true;menuTab(t);if(typeof uiSound==='function')uiSound('tab')}));
  tapBind('menuClose',()=>uiClose('resume'),{ms:900})})();
function menuTab(name){if(!MENU_TABS.some(t=>t[0]===name))name='home';MENU.tab=name;MENU.confirm=false;const m=$('menu');m.classList.toggle('map',name==='map');m.classList.toggle('fromPause',name==='map'&&MENU.fromPause);
  $('menuList').querySelectorAll('.mrow').forEach(b=>b.classList.toggle('on',(b.dataset.t||'home')===name));
  if(name!=='map'&&typeof BM!=='undefined'){if(BM.c&&BM.s)BM.lastS=BM.s;BM.c=null;BM.g=null;BM.ptr.clear();BM.sel=null}
  const body=$('tabBody');body.className=name==='map'?'map':'';body.scrollTop=0;
  ({home:tabHome,map:tabMap,brief:tabBrief,stats:tabStats,settings:tabSettings,credits:tabCredits}[name]||tabHome)(body);uiSync()}
function menuConfirmCancel(){MENU.confirm=false;for(const id of['sConfirm','sQConfirm']){const c=$(id);if(c)c.hidden=true}const n=$('sNew');if(n)n.disabled=false;const q=$('sQuit');if(q)q.disabled=false}
function menuKey(c){if(MENU.tab==='map'&&BM.c){if(c==='Equal'||c==='NumpadAdd'){bigMapZoom(1.35);bigMapQueue()}else if(c==='Minus'||c==='NumpadSubtract'){bigMapZoom(1/1.35);bigMapQueue()}else if(c==='KeyC'){bigMapCentre()}
    else if(c==='KeyW'||c==='KeyS'||c==='KeyA'||c==='KeyD'||c==='ArrowUp'||c==='ArrowDown'||c==='ArrowLeft'||c==='ArrowRight'){const s=60/BM.s;BM.cx+=(c==='KeyD'||c==='ArrowRight')?s:(c==='KeyA'||c==='ArrowLeft')?-s:0;BM.cz+=(c==='KeyS'||c==='ArrowDown')?s:(c==='KeyW'||c==='ArrowUp')?-s:0;bigMapClamp();bigMapQueue()}
    else if(c==='Slash'){const q=$('mfq');if(q)setTimeout(()=>q.focus(),0)}
    else if(c==='Enter'||c==='NumpadEnter'){const g=$('rcGo');if(g)g.click()}
    else if(c==='Delete'){if(GPS.wp){clearWaypoint();BM.sel=null;bigMapDraw();menuMapInfo()}}
    return}
  if(!MENU.title&&(c==='ArrowDown'||c==='ArrowUp')){const rows=MENU_TABS.map(t=>t[0]);let i=rows.indexOf(MENU.tab);i=(i+(c==='ArrowDown'?1:rows.length-1))%rows.length;if(rows[i]==='map')MENU.fromPause=true;menuTab(rows[i])}}

/* ---------- HOME (the pause menu's first page): status at a glance ---------- */
function tabHome(body){const nDone=MISSIONS.filter(M=>SAVE.done[M.id]).length;const hh=Math.floor(tod),mm=Math.floor((tod-hh)*60);
  let obj='',gps='';if(mission&&mission.step){const t=typeof mission.step.text==='function'?mission.step.text(mission):mission.step.text;obj=`<b>${esc(mission.M.title)}</b> · ${String(t||'').replace(/<(?!\/?b>)[^>]*>/g,'')}`;gps='<button class="cta alt gpsb" type="button" id="hGps">GPS ›</button>'}
  else if(GPS.wp){obj=`Route to <b>${esc(GPS.wp.label)}</b> · ${fmtDist(GPS.remain||GPS.len||0)}`;gps='<button class="cta alt gpsb" type="button" id="hGps">MAP ›</button>'}
  else{const next=missionsByDistance().find(m=>!SAVE.done[m.id]&&!(m.hidden&&m.hidden()));obj=next?`Nearest new mission: <b>${esc(next.title)}</b> · ${fmtDist(Math.hypot(mAt(next).x-(player.car||player).x,mAt(next).z-(player.car||player).z))}`:'Every mission done. Explore Kifisia.';if(next)gps=`<button class="cta alt gpsb" type="button" id="hGps" data-id="${next.id}">GPS ›</button>`}
  body.innerHTML=`<div class="pane home"><h3>Paused</h3><div class="hstat"><div><span>Cash</span><b class="cash">${money2(player.money)}</b></div><div><span>Missions</span><b>${nDone} / ${MISSIONS.length}</b></div><div><span>Time</span><b>${String(hh).padStart(2,'0')}:${String(mm).padStart(2,'0')}</b></div></div>
    <div class="hobj">${obj}</div>${gps}<p style="font-size:12px;color:var(--dim)">You are on <b style="color:var(--text)">${esc(streetName())}</b>. Tap ✕, the radar or anywhere outside this panel to play.</p></div>`;
  const g=$('hGps');if(g)g.onclick=()=>{const id=g.dataset.id;if(id){const M=missionById(id);if(M){const q=mAt(M);setWaypoint(q.x,q.z,M.title,true)}}MENU.fromPause=true;menuTab('map')}}

/* ---------- MAP (§4): tap selects (card + dashed preview), GO › routes and closes; search; category chips ---------- */
const MAPCHIPS=[['missions','Missions'],['food','Food'],['cafe','Café'],['shops','Shops'],['pharmacy','Pharmacy'],['transport','Transport']];
const NORTH_SVG='<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M13 2 L19 20 L13 16 L7 20 Z" fill="#ffc832" stroke="#111" stroke-width="1.2"/><text x="13" y="25.5" text-anchor="middle" font-size="7" font-weight="800" fill="currentColor">N</text></svg>';
function tabMap(body){HUDS.mapOpened++;UI.mapOpens++;
  const cats=Object.keys(CATSTYLE).slice(0,8).map(k=>`<span><i style="background:${CATSTYLE[k][0]}"></i>${esc(CATSTYLE[k][2])}</span>`).join('');
  body.innerHTML=`<canvas id="bmc"></canvas>
   ${MENU.fromPause?'<button id="mapMenu" class="mapUi mb txt" type="button" aria-label="Back to the pause menu">‹ MENU</button>':''}
   <div id="mapFind" class="mapUi"><input id="mfq" type="search" placeholder="Search a shop, café or place…" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search"><div id="mfr"></div></div>
   <button id="mKey" class="mapUi mb" type="button" aria-label="Map key (north is up)">${NORTH_SVG}</button>
   <div id="mapChips" class="mapUi">${MAPCHIPS.map(c=>`<button type="button" data-c="${c[0]}">${c[1]}</button>`).join('')}</div>
   <div id="legend" class="mapUi" hidden><span><i style="background:#ffc832"></i>Mission</span><span><i style="background:#39b6ff"></i>GPS route</span>${cats}</div>
   <div id="mapBtns" class="mapUi"><button class="mb" id="mZin" type="button" aria-label="Zoom in">+</button><button class="mb" id="mZout" type="button" aria-label="Zoom out">−</button><button class="mb txt" id="mMe" type="button" aria-label="Centre on you">◎ YOU</button></div>
   <div id="mapInfo" class="mapUi"></div>`;
  $('tabBody').classList.toggle('mapLight',mapStyleName()!=='night');
  if($('mapMenu'))$('mapMenu').onclick=()=>{menuTab('home');if(typeof uiSound==='function')uiSound('tab')};
  const c=$('bmc');bigMapOpen(c);menuMapInfo();
  $('mZin').onclick=()=>{bigMapZoom(1.4);bigMapQueue()};$('mZout').onclick=()=>{bigMapZoom(1/1.4);bigMapQueue()};$('mMe').onclick=()=>bigMapCentre();
  $('mKey').onclick=()=>{const l=$('legend');l.hidden=!l.hidden;$('mKey').classList.toggle('on',!l.hidden)};
  const q=$('mfq'),r=$('mfr');let hits=[];
  const rowsFit=()=>{const vv=window.visualViewport;const top=q.getBoundingClientRect().bottom+6;const H=vv?vv.height+vv.offsetTop:innerHeight;return clamp(Math.floor((H-top-8)/48),1,innerWidth>innerHeight?6:6)};
  const pick=h=>{if(!h)return;mapRecent(h);q.value='';r.innerHTML='';q.blur();BM.chip=null;$('mapChips').querySelectorAll('button').forEach(x=>x.classList.remove('on'));mapSelect(h,{fit:true})};
  const row=(h,i)=>{const p=player.car||player;return`<button type="button" data-i="${i}"><i style="background:${h.col||'#9aa3ad'}"></i><b>${esc(h.name)}</b><span>${esc(h.sub||'')} · ${fmtDist(Math.hypot(h.x-p.x,h.z-p.z))}</span></button>`};
  const show=()=>{const v=q.value.trim();const n=rowsFit();
    if(!v){const rec=mapRecentList().slice(0,3),mis=missionsByDistance().filter(M=>!SAVE.done[M.id]&&!(M.hidden&&M.hidden())).slice(0,3).map(M=>{const a=mAt(M);return{name:M.title,sub:'Mission'+(M.giver?' · '+M.giver:''),x:a.x,z:a.z,col:'#ffc832',kind:'mission'}});
      hits=rec.concat(mis).slice(0,Math.max(n,2));r.innerHTML=(rec.length?'<h5>Recent</h5>'+rec.map((h,i)=>row(h,i)).join(''):'')+(mis.length?'<h5>Missions near you</h5>'+mis.slice(0,Math.max(1,n-rec.length)).map((h,i)=>row(h,i+rec.length)).join(''):'')}
    else{hits=mapSearch(v).slice(0,n);r.innerHTML=hits.map(row).join('')||`<p>Nothing called “${esc(v)}”. Try coffee, gyro, pharmacy, station, ISA.</p>`}
    r.querySelectorAll('button').forEach(b=>b.onclick=()=>pick(hits[+b.dataset.i]))};
  q.oninput=show;q.onfocus=show;q.onblur=()=>setTimeout(()=>{if(document.activeElement!==q&&!q.value)r.innerHTML=''},250);
  q.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'){if(!hits.length&&q.value.trim())hits=mapSearch(q.value.trim());pick(hits[0])}else if(e.key==='Escape'){q.value='';r.innerHTML='';q.blur()}};
  $('mapChips').querySelectorAll('button').forEach(b=>b.onclick=()=>{const on=BM.chip!==b.dataset.c;BM.chip=on?b.dataset.c:null;$('mapChips').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b&&on));
    if(on){hits=mapSearch('',b.dataset.c).slice(0,rowsFit());r.innerHTML=hits.map(row).join('')||'<p>Nothing of that kind nearby.</p>';r.querySelectorAll('button').forEach(x=>x.onclick=()=>pick(hits[+x.dataset.i]))}else r.innerHTML='';bigMapQueue()})}
/* recent picks (last 3), kept on this device */
function mapRecentList(){try{return(store.get('mapRecent',[])||[]).filter(h=>h&&isFinite(h.x))}catch(e){return[]}}
function mapRecent(h){if(h.kind==='mission')return;try{const l=mapRecentList().filter(o=>o.name!==h.name);l.unshift({name:h.name,sub:h.sub,x:h.x,z:h.z,col:h.col,cat:h.cat,door:h.door,key:h.key,kind:h.kind});store.set('mapRecent',l.slice(0,3))}catch(e){}}
/* the place / route card at the bottom of the map */
function menuMapInfo(){const e=$('mapInfo');if(!e)return;e.classList.remove('idle');const sel=BM.sel;let h='';
  const eta=(m,v)=>Math.max(1,Math.round(m/v/60));
  if(sel){const cur=GPS.wp&&Math.hypot(GPS.wp.x-sel.x,GPS.wp.z-sel.z)<2;const L=sel.len!=null?sel.len:Math.hypot(sel.x-(player.car||player).x,sel.z-(player.car||player).z),LC=sel.lenC!=null?sel.lenC:L;
    h=`<div class="rcT"><b>${esc(sel.name)}</b></div><div class="rcS">${esc(sel.sub||'')}</div><div class="rcS">${sel.noRoute?'No street route · follow the arrow':fmtDist(L)+' · ≈'+eta(L,3.0)+' min on foot · ≈'+eta(LC,7)+' min by car'}</div>
     <div class="rcB"><button type="button" class="rcGo" id="rcGo">GO ›</button><button type="button" class="rcClr" id="rcClr">${cur?'Clear route':'Cancel'}</button></div>`}
  else if(GPS.wp){const d=GPS.remain||GPS.len||0;h=`<div class="rcT"><span class="wp">ROUTE</span> <b>${esc(GPS.wp.label)}</b></div><div class="rcS">${fmtDist(d)} · ≈${eta(d,player.car?7:3.0)} min ${player.car?'by car':'on foot'}</div><div class="rcS"> </div>
     <div class="rcB"><button type="button" class="rcGo" id="rcGo">GO ›</button><button type="button" class="rcClr" id="rcClr">Clear route</button></div>`}
  else{e.classList.add('idle');const next=missionsByDistance().find(m=>!SAVE.done[m.id]&&!(m.hidden&&m.hidden()));
    h=`You are on <b>${esc(streetName())}</b>. Tap a place or search, then <b>GO ›</b>.`+(mission&&mission.step?`<br>Mission: <b>${esc(mission.M.title)}</b>`:next?`<br>Nearest new mission: <b>${esc(next.title)}</b>`:'')}
  e.innerHTML=h;
  const go=$('rcGo');if(go)go.onclick=()=>{if(BM.sel)navGo(BM.sel);uiClose('go')};
  const c=$('rcClr');if(c)c.onclick=()=>{const cur=!BM.sel||(GPS.wp&&Math.hypot(GPS.wp.x-BM.sel.x,GPS.wp.z-BM.sel.z)<2);if(cur&&GPS.wp)clearWaypoint();BM.sel=null;bigMapDraw();menuMapInfo()}}
function fmtDist(m){return m>=1000?(m/1000).toFixed(1)+' km':Math.round(m/10)*10+' m'}

/* ---------- BRIEF ---------- */
function tabBrief(body){const p=player.car||player;const list=missionsByDistance().filter(M=>!(M.hidden&&M.hidden())||SAVE.done[M.id]);
  const nDone=MISSIONS.filter(M=>SAVE.done[M.id]).length;
  const card=M=>{const live=mission&&mission.M===M,dn=!!SAVE.done[M.id],a=mAt(M),d=Math.hypot(a.x-p.x,a.z-p.z),best=SAVE.best&&SAVE.best[M.id];
    return `<div class="mcard ${live?'live':dn?'done':''}"><div class="top"><div class="mic">${esc(M.icon||'!')}</div><div><div class="ttl">${esc(M.title)}</div><div class="sb">${esc(M.sub)}${M.giver?' · '+esc(M.giver):''}</div></div>
      <span class="tag ${live?'live':dn?'done':''}" style="margin-left:auto">${live?'Active':dn?'Passed':'New'}</span></div>
      <div class="txt">${esc(M.brief||'')}</div>
      <div class="sb">${fmtDist(d)} away${M.timeLabel?' · starts '+esc(M.timeLabel):''}${best?' · best '+esc(typeof best==='number'?best.toFixed(1)+' s':String(best)):''}</div>
      <div class="foot"><span class="pay">${money2(live?M.reward:rewardFor(M))}</span>${live?`<button class="cta alt" type="button" data-a="retry" data-id="${M.id}">Retry</button><button class="cta bad" type="button" data-a="quit" data-id="${M.id}">Quit</button>`
        :`<button class="cta alt" type="button" data-a="gps" data-id="${M.id}">GPS ›</button><button class="cta" type="button" data-a="go" data-id="${M.id}">${dn?'Replay':'Start'}</button>`}</div></div>`};
  const act=mission?list.filter(M=>mission.M===M):[],todo=list.filter(M=>!SAVE.done[M.id]&&!act.includes(M)),dn=list.filter(M=>SAVE.done[M.id]&&!act.includes(M));
  body.innerHTML=`<div class="pane"><h3>Missions</h3><p>${nDone} of ${MISSIONS.length} passed · ${money2(STATS.earned||0)} earned so far. Replays pay half. Gold beams on the street mark where each mission starts.</p>
    ${act.length?`<h4>Active</h4><div class="grid">${act.map(card).join('')}</div>`:''}
    ${todo.length?`<h4>Available</h4><div class="grid">${todo.map(card).join('')}</div>`:''}
    ${dn.length?`<h4>Passed</h4><div class="grid">${dn.map(card).join('')}</div>`:''}</div>`;
  body.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const M=missionById(b.dataset.id);if(!M)return;const a=b.dataset.a;
    if(a==='gps'){const q=mAt(M);setWaypoint(q.x,q.z,M.title,true);MENU.fromPause=true;menuTab('map')}
    else if(a==='go'){uiClose('go');startMission(M.id)}
    else if(a==='retry'){uiClose('go');if(typeof retryMission==='function'&&mission&&mission.cp)retryMission();else startMission(M.id,{skipIntro:true})}
    else if(a==='quit'){quitMission();menuTab('brief')}})}

/* ---------- STATS ---------- */
function tabStats(body){const S=STATS;const hm=s=>{s=Math.floor(s||0);const h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?`${h}h ${m}m`:`${m}m`};
  const km=v=>((v||0)/1000).toFixed(2)+' km';const nDone=MISSIONS.filter(M=>SAVE.done[M.id]).length;
  const rows=[['Cash',money2(player.money)],['Earned',money2(S.earned||0)],['Spent',money2(S.spent||0)],['Time played',hm(S.played)],
    ['Missions passed',`${nDone} / ${MISSIONS.length}`],['Missions failed',S.failed||0],['Walked',km(S.walked)],['Driven',km(S.driven)],['Top speed',Math.round(S.topSpeed||0)+' km/h'],
    ['Cars taken',S.cars||0],['People talked to',S.talked||0],['Given to people',money2(S.given||0)],['Gyros eaten',S.gyros||0],['Coffees',S.coffees||0],['Train rides',S.rides||0],['Baskets',S.baskets||0],
    ['Knocked out',S.knocked||0]];
  const pct=Math.round(100*nDone/Math.max(1,MISSIONS.length));
  body.innerHTML=`<div class="pane"><h3>Stats</h3><p>${pct}% of the missions done. Every metre counts — in Grand Kifisia one metre is one real metre of Kifisia.</p>
   <div class="stats">${rows.map(r=>`<div class="stat"><span>${r[0]}</span><b>${r[1]}</b></div>`).join('')}</div></div>`}

/* ---------- SETTINGS ---------- */
/* 'auto' resolves exactly like boot (00_core.js), or through autoQuality() if the materials module provides one */
function qAuto(){if(typeof autoQuality==='function')try{return autoQuality()}catch(e){}return Math.min(screen.width,screen.height)<500&&(navigator.hardwareConcurrency||4)<=4?'low':'medium'}
function setQuality(q){SETTINGS.q=q;saveSettings();Q=QP[q==='auto'?qAuto():q]||QP.medium;pixelRatio=Math.min(window.devicePixelRatio||1,Q.pr);applyQuality();resize()}
function tabSettings(body){const S=SETTINGS;const sw=(id,on)=>`<button class="sw ${on?'on':''}" id="${id}" type="button" role="switch" aria-checked="${!!on}"></button>`;
  const seg=['auto'].concat(Object.keys(QP)).map(q=>`<button type="button" data-q="${q}" class="${(S.q||'auto')===q?'on':''}">${q}</button>`).join('');
  body.innerHTML=`<div class="pane"><h3>Settings</h3>
   <h4>Graphics</h4>
   <div class="set"><div class="lb">Quality<small>Auto lowers the resolution when the phone struggles.</small></div><div class="seg" id="sQ">${seg}</div></div>
   <div class="set"><label for="sFps">Show frame rate</label>${sw('sFps',S.fps)}</div>
   <h4>Controls</h4>
   <div class="set"><label for="sSens">Look sensitivity<small id="sSensV">${(S.sens||1).toFixed(2)}×</small></label><input type="range" id="sSens" min="0.4" max="2.2" step="0.05" value="${S.sens||1}"></div>
   <div class="set"><label for="sInv">Invert vertical look</label>${sw('sInv',S.invY)}</div>
   <div class="set"><div class="lb">Stick size<small>How far your thumb travels for full speed.</small></div><div class="seg" id="sStick">${['S','M','L'].map(k=>`<button type="button" data-k="${k}" class="${(S.stick||'M')===k?'on':''}">${k}</button>`).join('')}</div></div>
   <div class="set"><label for="sFollow">Camera follows me<small>On foot, the camera swings behind you while you run.</small></label>${sw('sFollow',S.follow!==false)}</div>
   <div class="set"><label for="sLefty">Left-handed layout<small>Stick on the right, buttons on the left.</small></label>${sw('sLefty',S.lefty)}</div>
   ${typeof setAutoThrottle==='function'?`<div class="set"><label for="sAuto">Auto-throttle when driving<small>Touch: while your thumb steers on the left, the car drives itself. BRAKE stops; hold it to reverse.</small></label>${sw('sAuto',DRV.auto!==false)}</div>`:''}
   <div class="set"><label for="sHap">Vibration</label>${sw('sHap',S.haptics)}</div>
   <h4>Map</h4>
   <div class="set"><div class="lb">Map style<small>Street: light, like a street atlas. Night: dark, like the radar.</small></div><div class="seg" id="sMap"><button type="button" data-m="street" class="${mapStyleName()==='street'?'on':''}">street</button><button type="button" data-m="night" class="${mapStyleName()==='night'?'on':''}">night</button></div></div>
   <h4>Sound and text</h4>
   <div class="set"><label for="sVol">Volume<small id="sVolV">${Math.round((S.vol==null?0.8:S.vol)*100)}%</small></label><input type="range" id="sVol" min="0" max="1" step="0.05" value="${S.vol==null?0.8:S.vol}"></div>
   <div class="set"><label for="sSubs">Subtitles</label>${sw('sSubs',S.subs!==false)}</div>
   <h4>Game</h4>
   ${MENU.title?'':`<div class="set"><div class="lb">Quit to title<small>Your progress is saved.</small></div><button class="cta alt" id="sQuit" type="button">Quit to title</button></div>`}
   <div class="set"><div class="lb">New game<small>Erases cash, missions, stats and position on this device.</small></div><button class="cta bad" id="sNew" type="button">New game</button></div>
   <div id="sQConfirm" hidden style="padding:12px;margin-top:8px;border:1px solid var(--line);border-radius:10px;background:#1b232d"><p style="margin:0 0 10px"><b>Quit to the title screen?</b> Your cash, missions and position are saved.</p><div class="row"><button class="cta" id="sQYes" type="button">Quit to title</button><button class="cta alt" id="sQNo" type="button">Keep playing</button></div></div>
   <div id="sConfirm" hidden style="padding:12px;margin-top:8px;border:1px solid var(--red);border-radius:10px;background:#2a1414">
     <p style="margin:0 0 10px"><b>Start again from the beginning?</b> Your ${money2(player.money)} and ${MISSIONS.filter(M=>SAVE.done[M.id]).length} passed missions will be gone.</p>
     <div class="row"><button class="cta bad" id="sYes" type="button">Erase and start</button><button class="cta alt" id="sNo" type="button">Keep playing</button></div></div>
   <p style="margin-top:16px;color:var(--dim);font-size:12px">Keys: WASD move · Shift sprint · hold X walk · Space jump · E use · F car / exit · J punch / horn · M map · P or Esc menu · C camera behind · mouse drag to look, wheel to zoom.</p></div>`;
  $('sQ').querySelectorAll('button').forEach(b=>b.onclick=()=>{setQuality(b.dataset.q);$('sQ').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b))});
  $('sMap').querySelectorAll('button').forEach(b=>b.onclick=()=>{setMapStyle(b.dataset.m);$('sMap').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));if(typeof uiSound==='function')uiSound('click')});
  const tog=(id,key,after)=>{$(id).onclick=()=>{S[key]=!S[key];$(id).classList.toggle('on',!!S[key]);$(id).setAttribute('aria-checked',!!S[key]);saveSettings();if(after)after(S[key]);if(typeof uiSound==='function')uiSound('click')}};
  tog('sFps','fps',v=>{$('fps').hidden=!v});tog('sInv','invY');tog('sLefty','lefty',v=>document.body.classList.toggle('lefty',v));tog('sHap','haptics',v=>{if(v&&navigator.vibrate)try{navigator.vibrate(30)}catch(e){}});
  if($('sAuto'))$('sAuto').onclick=()=>{const on=setAutoThrottle(!DRV.auto);$('sAuto').classList.toggle('on',on);$('sAuto').setAttribute('aria-checked',on);if(typeof uiSound==='function')uiSound('click')};
  $('sSubs').onclick=()=>{S.subs=S.subs===false;$('sSubs').classList.toggle('on',S.subs);saveSettings()};
  $('sSens').oninput=e=>{S.sens=+e.target.value;$('sSensV').textContent=S.sens.toFixed(2)+'×'};$('sSens').onchange=saveSettings;
  $('sVol').oninput=e=>{const v=+e.target.value;if(typeof ambVolume==='function')ambVolume(v);else S.vol=v;$('sVolV').textContent=Math.round(v*100)+'%'};$('sVol').onchange=()=>{saveSettings();if(typeof uiSound==='function')uiSound('click')};
  $('sNew').onclick=()=>{$('sConfirm').hidden=false;$('sNew').disabled=true;MENU.confirm=true;$('sConfirm').scrollIntoView&&$('sConfirm').scrollIntoView({block:'nearest'})};
  $('sNo').onclick=()=>menuConfirmCancel();
  $('sYes').onclick=()=>{const fromTitle=MENU.title;MENU.confirm=false;closeMenu();newGame(!fromTitle)};
  $('sStick').querySelectorAll('button').forEach(b=>b.onclick=()=>{S.stick=b.dataset.k;saveSettings();$('sStick').querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));if(typeof uiSound==='function')uiSound('click')});
  $('sFollow').onclick=()=>{S.follow=S.follow===false;$('sFollow').classList.toggle('on',S.follow);$('sFollow').setAttribute('aria-checked',S.follow);saveSettings();if(typeof uiSound==='function')uiSound('click')};
  if($('sQuit')){$('sQuit').onclick=()=>{$('sQConfirm').hidden=false;$('sQuit').disabled=true;MENU.confirm=true;$('sQConfirm').scrollIntoView&&$('sQConfirm').scrollIntoView({block:'nearest'})};
    $('sQNo').onclick=()=>{$('sQConfirm').hidden=true;$('sQuit').disabled=false;MENU.confirm=false};$('sQYes').onclick=()=>{MENU.confirm=false;quitToTitle()}}}

/* ---------- CREDITS ---------- */
function tabCredits(body){body.innerHTML=`<div class="pane"><h3>Credits</h3><div class="credits">${esc(CREDITS_TXT)}</div></div>`}

/* ---------- new game / continue ---------- */
function hasProgress(){return!!(SAVE.pos||Object.keys(SAVE.done||{}).length||(STATS.played||0)>60)}
function newGame(inGame){if(typeof mission!=='undefined'&&mission)missionCleanup();if(typeof DLG!=='undefined'&&DLG.open)dlgClose();
  wipeSave();player.money=SAVE.money;HUDS.shown=-1;HUDS.cash=null;tod=SAVE.tod;clearWaypoint(true);try{store.set('hudOnb',{})}catch(e){}if(HUDS.onbDone)HUDS.onbDone={};
  if(inGame){respawn();faceJunction();startGame({fresh:true})}else startGame({fresh:true})}
function faceJunction(){const m=SPECIAL&&SPECIAL.mythos;if(m){player.yaw=player.hdg=Math.atan2(m.x-player.x,m.z-player.z);camYaw=player.yaw}if(ph)ph.root.rotation.y=player.yaw}
/* titleReady(): called once by the main loop when loading has finished (#play visible): fills the title menu */
function titleReady(){const prog=hasProgress();$('play').textContent=prog?'Continue':'Play';$('newGame').hidden=!prog;$('tSet').hidden=false;$('tCred').hidden=false;
  if(prog){const n=Object.keys(SAVE.done||{}).length;$('saveInfo').hidden=false;$('saveInfo').innerHTML=`${money2(SAVE.money)} · ${n} of ${MISSIONS.length} missions · ${Math.round((STATS.played||0)/60)} min played`}
  $('play').onclick=()=>{audioOn();startGame({fresh:!prog})};
  $('newGame').onclick=()=>titleConfirm();
  $('tSet').onclick=()=>{openMenu('settings',{title:true,force:true});ensureGuard()};$('tCred').onclick=()=>{openMenu('credits',{title:true,force:true});ensureGuard()}}
function quitToTitle(){if(typeof mission!=='undefined'&&mission)missionCleanup();saveGame();uiClose('x');running=false;hudShow(false);$('start').hidden=false;if(typeof titleCam==='function')titleCam();titleReady();uiSync()}
function titleConfirm(){const mm=$('mainMenu');const keep=mm.innerHTML;
  mm.innerHTML=`<div style="font:600 13px/1.45 var(--f-ui);text-shadow:0 1px 3px #000;margin-bottom:4px">Erase your progress on this device and start a new game?</div>
   <button class="cta bad" id="tcYes" type="button">Erase and start</button><button class="cta alt" id="tcNo" type="button">Cancel</button>`;
  $('tcNo').onclick=()=>{mm.innerHTML=keep;titleReady()};
  $('tcYes').onclick=()=>{audioOn();mm.innerHTML=keep;newGame(false)}}
/* startGame({fresh}): leave the title screen. fresh → spawn at the junction + opening cinematic (skippable); otherwise resume at the saved spot. */
function startGame(o){o=o||{};if(MENU.open)closeMenu();$('start').hidden=true;ensureGuard();hudShow(true);radarResize();freeCam=null;booting=false;
  if(typeof tod==='number'&&SAVE.tod!=null)tod=SAVE.tod;player.money=SAVE.money;
  const P=SAVE.pos;if(!o.fresh&&P&&isFinite(P[0])&&inPlay(P[0],P[1])&&!collide({x:P[0],z:P[1]},0.4,null)){placePlayer(P[0],P[1],P[2])}else if(o.fresh){respawn(true);faceJunction()}
  CAMS.ok=false;running=true;last=performance.now();updateChunkVis(player.x,player.z);if(!MENU.started){MENU.started=true;gameEvent('start',{fresh:!!o.fresh})}
  if(o.fresh&&!DEBUG&&!o.noIntro)openingCinematic();else if(typeof stinger==='function')stinger('obj');
  saveGame()}

/* ---------- opening cinematic: aerial sweep over Kifisia down to the spawn junction, with title cards ---------- */
function kassavetiLine(){let best=null,bl=0;for(const r of ROADS){if(!/Κασσαβ/.test(r.name)||!r.focus)continue;if(r.L>bl){bl=r.L;best=r}}return best}
async function openingCinematic(){const P=MAP.key.platanos,J={x:player.x,z:player.z},yaw=player.yaw;player.frozen=true;let skipped=false;
  const fovSet=v=>{if(Math.abs(camera.fov-v)>0.01){camera.fov=v;camera.updateProjectionMatrix()}};
  const st=MAP.key.station||(STATION&&STATION.pos?[STATION.pos.x,STATION.pos.z]:[P[0]+120,P[1]-60]);
  if(typeof stinger==='function')stinger('intro');
  /* 1 — high over the town, slow orbit around Platanos square */
  skipped=await camCut(5.2,t=>{const e=sstep(t),a=-2.2+e*0.55,r=lerp(260,200,e),h=lerp(150,120,e);const cx=(P[0]+J.x)/2,cz=(P[1]+J.z)/2;
    camera.position.set(cx+Math.cos(a)*r,terr(cx,cz)+h,cz+Math.sin(a)*r);camera.lookAt(cx,terr(cx,cz)+8,cz);fovSet(46)},{title:'GRAND KIFISIA',sub:'Kifisia · north of Athens · 1:1'});
  if(!skipped&&st){/* 2 — down over the station and the Line 1 terminus */
    const sx=st[0],sz=st[1];skipped=await camCut(4.2,t=>{const e=sstep(t),a=0.6+e*0.5,r=lerp(110,70,e),h=lerp(70,34,e);
      camera.position.set(sx+Math.cos(a)*r,terr(sx,sz)+h,sz+Math.sin(a)*r);camera.lookAt(sx,terr(sx,sz)+3,sz);fovSet(48)},{title:'KIFISIA STATION',sub:'The end of Line 1'})}
  if(!skipped){/* 3 — glide along Kassaveti towards the junction */
    const K=kassavetiLine();let A,B;if(K){const a=K.ps[0],b=K.ps[K.ps.length-1];const da=Math.hypot(a[0]-J.x,a[1]-J.z),db=Math.hypot(b[0]-J.x,b[1]-J.z);A=da>db?a:b;B=[J.x,J.z]}else{A=[P[0],P[1]];B=[J.x,J.z]}
    skipped=await camCut(4.6,t=>{const e=sstep(t);const x=lerp(A[0],B[0],e*0.75),z=lerp(A[1],B[1],e*0.75);const h=lerp(46,26,e);const dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz)||1;
      camera.position.set(x-dz/L*18,terr(x,z)+h,z+dx/L*18);camera.lookAt(lerp(x,B[0],0.6),terr(B[0],B[1])+2,lerp(z,B[1],0.6));fovSet(50)},{title:'KASSAVETI',sub:'Shops, cafés and old mansions'})}
  if(!skipped){/* 4 — come down behind the player at the junction next to Mythos, AB and PAUL */
    const gy=groundY(J.x,J.z);const bx=J.x-Math.sin(yaw)*4.6,bz=J.z-Math.cos(yaw)*4.6;const sx=J.x-Math.sin(yaw+0.9)*28,sz=J.z-Math.cos(yaw+0.9)*28;
    skipped=await camCut(4.0,t=>{const e=sstep(t);const x=lerp(sx,bx,e),z=lerp(sz,bz,e),h=lerp(24,2.1,e*e*(3-2*e));
      camera.position.set(x,Math.max(gy+h,groundY(x,z)+1.2),z);camera.lookAt(J.x+Math.sin(yaw)*lerp(0,6,e),gy+lerp(1.2,1.5,e),J.z+Math.cos(yaw)*lerp(0,6,e));fovSet(lerp(50,58,e))},{title:'THE JUNCTION',sub:'Mythos · AB · PAUL — your start'})}
  player.frozen=false;camYaw=yaw;CAMS.ok=false;updateChunkVis(player.x,player.z);
  if(typeof stinger==='function')stinger('obj');toast('Welcome to Grand Kifisia. Gold beams mark missions.','star')}
/* apply stored presentation settings at load */
document.body.classList.toggle('lefty',!!SETTINGS.lefty);$('fps').hidden=!SETTINGS.fps;
