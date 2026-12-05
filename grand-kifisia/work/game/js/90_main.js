'use strict';
/* Grand Kifisia — input (touch, keyboard, mouse), main loop, loading slideshow, boot sequence.
   Owners: input + main loop: game agent. boot(): shared — other agents add single lines to it. */
/* ============================== INPUT ==============================
   Touch: the half of the screen on the movement side is a floating analogue stick, everything else is drag-to-look (with inertia).
   Every touch is tracked by its identifier, so move + look + a button work at the same time. Buttons stop their own touches. */
const DEBUG=location.hash==='#debug';
const joyEl=$('joy'),knob=$('knob'),touchEl=$('touch');
const JOY={id:null,cx:0,cy:0,R:60,idle:0,m:0,a:0,run:false,moved:0},LOOK={id:null,x:0,y:0,t:0,vx:0,vy:0},MOUSE={down:false,x:0,y:0,t:0};
const STICK_R={S:52,M:60,L:68};
/* the stick zone (docs/qa/mapctl_SPEC.md §2.3): the movement half of the screen, starting 24 px below the radar (and below 40 % of the height in portrait) */
function stickTop(){const r=$('radar').getBoundingClientRect();return Math.max((r.bottom>0?r.bottom:128)+24,innerHeight>innerWidth?innerHeight*0.40:0)}
const moveSide=(x,y)=>(SETTINGS.lefty?x>innerWidth*0.5:x<innerWidth*0.5)&&y>=stickTop();
function audioOn(){audio();if(typeof ambStart==='function')ambStart()}
/* camera look: 31.8° per 100 px at 844 px wide; no fling after the finger lifts. A drag also turns the stick's locked reference (CTL.B), so the path follows the camera */
function lookBy(dx,dy){const k=0.0052*(SETTINGS.sens||1)*clamp(900/Math.max(innerWidth,innerHeight),0.75,1.5),ay=-dx*k,ap=dy*k*0.6*(SETTINGS.invY?-1:1);
  camYaw+=ay;if(typeof CTL!=='undefined'&&CTL.latched)CTL.B+=ay;camPitch=clamp(camPitch+ap,PITCH_MIN,PITCH_MAX);lastDrag=performance.now();HUDS.look+=Math.abs(ay)+Math.abs(ap)}
/* stick: c = d/R, dead zone 0.12, m = (c-0.12)/0.88 (linear: the walk/run choice is made from m in updatePlayer with hysteresis) */
function joySet(t){let dx=t.clientX-JOY.cx,dy=t.clientY-JOY.cy,d=Math.hypot(dx,dy);const R=JOY.R,lim=R*1.35;
  if(d>lim){const k=(d-lim)/d;JOY.cx+=dx*k;JOY.cy+=dy*k;joyEl.style.left=JOY.cx+'px';joyEl.style.top=JOY.cy+'px';dx=t.clientX-JOY.cx;dy=t.clientY-JOY.cy;d=lim}/* the base follows a thumb that drifts away */
  if(player.car){/* driving: one finger steers — only the sideways distance counts (wide, forgiving), the knob slides on a rail */
    const c=clamp(dx/(R*1.15),-1,1);input.jx=c;input.jy=0;/* dead zone + response curve live in driveCar (72_driving) */
    if(Math.abs(dy)>R*1.6){JOY.cy+=dy-Math.sign(dy)*R*1.6;joyEl.style.top=JOY.cy+'px'}
    knob.style.transform=`translate(${(c*R).toFixed(1)}px,0)`;return}
  const c=Math.min(1,d/R),dz=0.12;const m=c<=dz?0:(c-dz)/(1-dz);JOY.m=m;
  if(d>1e-3&&m>0){input.jx=dx/d*m;input.jy=dy/d*m}else input.jx=input.jy=0;
  const kd=Math.min(d,R);knob.style.transform=d>1e-3?`translate(${(dx/d*kd).toFixed(1)}px,${(dy/d*kd).toFixed(1)}px)`:''}
function joyEnd(){JOY.id=null;JOY.m=0;input.jx=input.jy=0;joyEl.hidden=true;joyEl.classList.remove('run')}
function joyStart(t){JOY.R=STICK_R[SETTINGS.stick||'M']||60;const sz=Math.round(JOY.R*2.2);joyEl.style.width=joyEl.style.height=sz+'px';joyEl.style.margin=(-sz/2)+'px 0 0 '+(-sz/2)+'px';
  JOY.id=t.identifier;JOY.cx=t.clientX;JOY.cy=t.clientY;/* the drawn base is clamped on screen; deflection is measured from the landing point */
  const h=sz/2;joyEl.style.left=clamp(JOY.cx,h,innerWidth-h)+'px';joyEl.style.top=clamp(JOY.cy,h,innerHeight-h)+'px';joyEl.hidden=false;knob.style.transform='';input.jx=input.jy=0;JOY.m=0;
  if(typeof CTL!=='undefined')CTL.waitLift=false}
touchEl.addEventListener('touchstart',e=>{e.preventDefault();setInputMode('touch');audioOn();if(cutSkip&&HUDS.cine)return;
  for(const t of e.changedTouches){if(JOY.id===null&&moveSide(t.clientX,t.clientY)&&running&&!DLG.open)joyStart(t);
    else if(LOOK.id===null){LOOK.id=t.identifier;LOOK.x=t.clientX;LOOK.y=t.clientY;LOOK.t=e.timeStamp;input.looking=true}}},{passive:false});
touchEl.addEventListener('touchmove',e=>{e.preventDefault();for(const t of e.changedTouches){if(t.identifier===JOY.id){joySet(t);joyEl.style.left=clamp(JOY.cx,joyEl.offsetWidth/2,innerWidth-joyEl.offsetWidth/2)+'px';joyEl.style.top=clamp(JOY.cy,joyEl.offsetHeight/2,innerHeight-joyEl.offsetHeight/2)+'px'}
  else if(t.identifier===LOOK.id){lookBy(t.clientX-LOOK.x,t.clientY-LOOK.y);LOOK.x=t.clientX;LOOK.y=t.clientY;LOOK.t=e.timeStamp}}},{passive:false});
const touchEnd=e=>{for(const t of e.changedTouches){if(t.identifier===JOY.id)joyEnd();else if(t.identifier===LOOK.id){LOOK.id=null;input.looking=MOUSE.down}}};
touchEl.addEventListener('touchend',touchEnd);touchEl.addEventListener('touchcancel',touchEnd);
/* mouse: hold a button and drag to look, wheel to zoom */
touchEl.addEventListener('mousedown',e=>{MOUSE.down=true;MOUSE.x=e.clientX;MOUSE.y=e.clientY;MOUSE.t=e.timeStamp;input.looking=true;audioOn();e.preventDefault()});
addEventListener('mouseup',()=>{if(MOUSE.down){MOUSE.down=false;input.looking=LOOK.id!==null}});
addEventListener('mousemove',e=>{if(!MOUSE.down)return;lookBy(e.clientX-MOUSE.x,e.clientY-MOUSE.y);MOUSE.x=e.clientX;MOUSE.y=e.clientY});
addEventListener('wheel',e=>{if(!running||MENU.open||uiTop())return;camDist=clamp(camDist*Math.exp(e.deltaY*0.0012),2.4,8.5);e.preventDefault()},{passive:false});
addEventListener('contextmenu',e=>e.preventDefault());addEventListener('gesturestart',e=>e.preventDefault());addEventListener('dblclick',e=>e.preventDefault());
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;input.gas=input.rev=input.brake=false;if(JOY.id!==null)joyEnd()});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(running)saveGame()}else last=performance.now()});
addEventListener('pagehide',()=>{if(!booting)saveGame()});
/* keyboard. While an overlay is open: Esc / Backspace close it, and so does the key that opened it (M map, P/Tab pause) */
addEventListener('keydown',e=>{inT(e);const c=e.code;if(e.target&&e.target.tagName==='INPUT')return;keys[c]=true;if(!e.repeat&&inputMode!=='kb'&&c!=='Escape')setInputMode('kb');
  if(c==='Space'||c==='Tab'||c==='Backspace'||c.startsWith('Arrow'))e.preventDefault();if(e.repeat)return;
  if(cutSkip&&HUDS.cine&&(c==='Escape'||c==='Enter'||c==='Space')){cutSkip();return}
  const top=uiTop();
  if(top&&top!=='wheel'){
    if(top==='dialogue'){if(c==='Digit1'||c==='Digit2'||c==='Digit3')dlgPick(+c.slice(5)-1);else if(c==='Enter'||c==='Space'||c==='KeyE')dlgPick(0);else if(c==='Escape'||c==='Backspace')uiClose('esc');return}
    if(c==='Escape'||c==='Backspace'){uiClose('esc');return}
    if(top==='map'&&(c==='KeyM'||c==='Tab')){uiClose('key');return}
    if((top==='pause'||top==='titleSettings'||top==='titleCredits')&&(c==='KeyP'||c==='Tab')){uiClose('key');return}
    if(top==='shop'&&c==='KeyE'){uiClose('key');return}
    if(MENU.open){menuKey(c);return}
    if(c==='Enter'){const b=$('card').querySelector('.cta:not(.alt)')||$('card').querySelector('.cta');if(b)b.click()}return}
  if(!running)return;
  if(typeof xactKey==='function'&&xactKey(c,true))return;
  if(c==='KeyF')carBtn();else if(c==='KeyE'||c==='Enter')use();else if(c==='KeyJ'||c==='KeyH')act();else if(c==='Space'){if(!player.car)jump()}else if(c==='KeyM')openMenu('map');else if(c==='Escape'||c==='KeyP'||c==='Tab')openMenu('home');
  else if(c==='KeyC'){camYaw=player.car?player.car.yaw:player.yaw;lastDrag=0;if(typeof CTL!=='undefined')CTL.latched=false}});
addEventListener('keyup',e=>{keys[e.code]=false;if(running&&typeof xactKey==='function')xactKey(e.code,false)});
/* on-screen press buttons (JUMP, PUNCH, SPRINT, GAS, BRAKE, H-BRAKE, HORN): down() on press, up() on release of the same touch.
   For 250 ms after an overlay closes they ignore presses (the closing touch never reaches the game). */
function bind(id,down,up){const el=$(id);let tid=null;
  el.addEventListener('touchstart',e=>{e.preventDefault();e.stopPropagation();if(tid!==null)return;inT(e);if(uiNow()-UI.closedAt<250||uiTop())return;tid=e.changedTouches[0].identifier;if(up!==false)el.classList.add('on');setInputMode('touch');audioOn();down()},{passive:false});
  const end=e=>{for(const t of e.changedTouches)if(t.identifier===tid){tid=null;if(up!==false)el.classList.remove('on');if(up)up()}};
  el.addEventListener('touchend',e=>{e.preventDefault();end(e)},{passive:false});el.addEventListener('touchcancel',end);
  el.addEventListener('mousedown',e=>{e.preventDefault();e.stopPropagation();if(uiTop())return;audioOn();down();if(up){const u=()=>{up();removeEventListener('mouseup',u)};addEventListener('mouseup',u)}})}
bind('bJump',()=>jump());bind('bSprint',()=>{input.sprint=!input.sprint;JOY.idle=0},false);bind('bAct',()=>act());bind('bHorn',()=>act());
bind('bGas',()=>input.gas=true,()=>input.gas=false);bind('bBrake',()=>input.rev=true,()=>input.rev=false);bind('bHand',()=>input.brake=true,()=>input.brake=false);
/* tap controls (act on release; a drag that starts on them turns the camera): CAR / EXIT, USE, the radar (opens the map; closes any overlay), ☰ */
const hudTapOK=()=>uiNow()-UI.closedAt>=300;
tapBind('bCar',()=>{if(hudTapOK())carBtn()},{look:true});tapBind('bExit',()=>{if(hudTapOK())carBtn()},{look:true});
tapBind('bUse',()=>{if(hudTapOK())use()},{look:true});
tapBind('radar',()=>{if(uiTop()){uiClose('radar');return}if(hudTapOK())openMenu('map')},{look:true});
tapBind('pauseBtn',()=>{if(uiTop()){uiClose('x');return}if(hudTapOK())openMenu('home')},{look:true});
tapBind('skip',()=>{if(cutSkip)cutSkip()},{ms:900});
/* one tap: get into the nearest car / get out. A short dip of the screen (TF) hides the moment the character disappears into the car or
   reappears beside it; when the car is still moving, 72_driving brakes to a stop first and the dip follows the last metres of braking. */
const TF={v:0,t:0,el:null,next:null,hold:0};
function tfTick(dt){if(TF.next&&TF.v>=TF.t-0.02){const f=TF.next;TF.next=null;try{f()}catch(e){console.warn(e)}TF.hold=0.06}
  if(TF.hold>0)TF.hold-=dt;else if(!TF.next)TF.t=0;
  if(typeof DRV!=='undefined'&&DRV.exitReq&&player.car){const v=Math.abs(player.car.vf||0);TF.t=Math.max(TF.t,clamp((3.2-v)/2,0,1)*0.6);TF.hold=0.1}
  const k=TF.v<TF.t?1-Math.exp(-dt*22):1-Math.exp(-dt*(TF.deep?10:7));TF.v+=(TF.t-TF.v)*k;if(TF.v<0.004&&TF.t===0)TF.v=0;
  if(!TF.el&&TF.v>0){TF.el=document.createElement('div');TF.el.style.cssText='position:fixed;inset:0;z-index:18;background:#05070a;pointer-events:none;opacity:0';document.body.appendChild(TF.el)}
  if(TF.el){const o=TF.v.toFixed(3);if(TF.el._o!==o){TF.el._o=o;TF.el.style.opacity=o}}}
function tfDip(fn,depth){if(TF.next)return;TF.t=depth||0.62;TF.deep=TF.t>=0.99;TF.next=fn}
function carBtn(){if(!running||DLG.open||TF.next)return;
  /* indoors the CAR button is EXIT: one tap leaves the shop */
  if(player.interior){if(typeof exitInterior==='function'){const X=typeof INTERIORS!=='undefined'&&INTERIORS._;if(!X||!X.IN.busy)exitInterior()}return}
  if(player.frozen||player.busy>0)return;
  if(player.car){const c=player.car;if(Math.abs(c.vf||0)>4||typeof DRV==='undefined'){exitCar();if(!player.car)gameEvent('exitCar',{car:c});return}
    tfDip(()=>{if(player.car!==c)return;exitCar();if(!player.car)gameEvent('exitCar',{car:c})})}
  /* getting in: a full black dip (1.0); the swap happens in the dark, the camera keeps its yaw (no snap) and then eases behind the car */
  else if(!player.interior&&!player.autoWalk){const c=nearestCar();if(!c)return;input.jx=input.jy=0;input.sprint=false;
    const go=()=>{player.frozen=true;CARIN.c=null;if(typeof carDoor==='function')try{carDoor(c)}catch(e){}
      tfDip(()=>{player.frozen=false;player.autoWalk=null;if(player.car||player.interior)return;const cy=camYaw,cpt=camPitch;enterCar();if(player.car){camYaw=cy;camPitch=cpt;camSnap();lastDrag=0;STATS.cars++;input.sprint=false;gameEvent('enterCar',{car:player.car})}},1.0)};
    /* §7.1: turn to the door on the side you stand and walk to it (2.4 m/s, at most 0.6 s) while the camera eases toward the car's heading; then the full dip */
    const S=(typeof CARTYPES!=='undefined'&&CARTYPES[c.type])||{W:1.8},lx=Math.cos(c.yaw),lz=-Math.sin(c.yaw),fx=Math.sin(c.yaw),fz=Math.cos(c.yaw);
    const side=((player.x-c.x)*lx+(player.z-c.z)*lz)>=0?1:-1,dx=c.x+lx*side*(S.W/2+0.42)+fx*0.25,dz=c.z+lz*side*(S.W/2+0.42)+fz*0.25,d=Math.hypot(dx-player.x,dz-player.z);
    if(d<0.6||d>4.2||(typeof collide==='function'&&collide({x:dx,z:dz},0.3)))go();else{CARIN.c=c;player.autoWalk={x:dx,z:dz,t:0,max:0.6,done:go}}}}
const CARIN={c:null};
/* while walking to the car door the camera swings toward the car's heading (sdamp-like ease, at most 240°/s) */
function carInTick(dt){const c=CARIN.c;if(!c||!player.autoWalk){if(c&&!player.autoWalk&&!TF.next)CARIN.c=null;return}const d=wrapA(c.yaw-camYaw);camYaw+=clamp(d*(1-Math.exp(-dt*4.4)),-4.19*dt,4.19*dt);lastDrag=performance.now()}
function jump(){if(!running||DLG.open)return;if(playerJump()&&typeof ambJump==='function')ambJump()}
function act(){if(!running||player.frozen||DLG.open)return;
  if(player.car){sfx('horn');for(const p of NPCS)if(!p.static&&Math.hypot(p.x-player.x,p.z-player.z)<15)p.panic=3;gameEvent('horn',{});return}
  if(player.ball){if(typeof shootBall==='function')shootBall();return}
  if(player.busy>0||player.interior||player.air)return;
  ph.play('punch',true);STATS.punches++;setTimeout(()=>{if(ph.override==='punch')ph.stop()},550);const fx=Math.sin(player.yaw),fz=Math.cos(player.yaw);
  for(const p of NPCS){if(p.static||p.state==='down')continue;const dx=p.x-player.x,dz=p.z-player.z,d=Math.hypot(dx,dz);if(d<1.5&&(dx*fx+dz*fz)>0){setTimeout(()=>{p.state='down';p.timer=4;p.panic=6;p.h.play('lie');sfx('thud');gameEvent('punch',{npc:p})},180);break}}}
/* per-frame input upkeep: the sprint toggle lets go when the stick has been released for a moment */
function inputTick(dt){tfTick(dt);carInTick(dt);
  /* the run ring turns gold while running; the ghost stick shows until the player has walked 10 m with the stick (once per save) */
  const rn=JOY.id!==null&&!player.car&&CTL.run;if(JOY.run!==rn){JOY.run=rn;joyEl.classList.toggle('run',rn)}
  if(!SAVE.flags.stick){if(JOY.id!==null&&!player.car){JOY.moved+=player.mv*dt;if(JOY.moved>10){SAVE.flags.stick=1}}const g=!SAVE.flags.stick&&inputMode==='touch'&&!player.car&&JOY.id===null;if(JOY.gh!==g){JOY.gh=g;$('joyG').hidden=!g}}else if(JOY.gh){JOY.gh=false;$('joyG').hidden=true}
  if(input.sprint){if(Math.hypot(input.jx,input.jy)<0.3&&!keys.KeyW&&!keys.ArrowUp){JOY.idle+=dt;if(JOY.idle>0.7)input.sprint=false}else JOY.idle=0}}

/* ============================== MAIN LOOP ==============================
   step(dt) advances the whole simulation by dt seconds (also used by scripted tests through __gk.step); frame() adds rendering. */
let last=performance.now(),frames=0,fpsT=0,fpsV=60,visT=0,booting=true,simT=0,errN=0,saveT2=0,titleShown=false;
const DBG={manual:false};
function step(dt,now){
  if(running){simT+=dt;updateSky(dt);inputTick(dt);updatePlayer(dt);updateTraffic(dt,player.x,player.z,now/1000);updatePeople(dt,player.x,player.z);updateTrain(dt);missionTick(dt);interactions();
    for(let i=0;i<FRAME_HOOKS.length;i++)FRAME_HOOKS[i](dt);if(typeof ambienceTick==='function')ambienceTick(dt);saveT2+=dt;if(saveT2>15){saveT2=0;saveGame()}}
  else if(booting&&MAP)updateSky(0);
  if(running||freeCam)updateCamera(dt);flushCars();
  visT-=dt;if(visT<=0){visT=0.35;updateChunkVis(camera.position.x,camera.position.z);updateLenses(now/1000);updateLOD()}
  hudUpdate(dt)}
function frame(now){requestAnimationFrame(frame);const dt=Math.min(0.05,Math.max(0,(now-last)/1000));last=now;
  if(!DBG.manual){try{step(dt,now)}catch(e){if(errN++<8)console.error(e&&e.stack||e)}}
  if(!titleShown&&!$('play').hidden){titleShown=true;titleReady()}
  uiSync();
  if(MENU.open&&!MENU.title&&MENU.drawn++>2)return;/* the pause menu covers the screen: stop drawing the world (saves the battery) */
  renderer.render(scene,camera);if(typeof postFX==='function')postFX();// mats: bloom + vignette (82_sky.js)
  frames++;fpsT+=dt;if(fpsT>=1){fpsV=frames/fpsT;frames=0;fpsT=0;if(SETTINGS.fps)$('fps').textContent=Math.round(fpsV)+' fps · '+pixelRatio.toFixed(2)+'x · '+renderer.info.render.calls+' draws · '+Math.round(renderer.info.render.triangles/1000)+'k tris';
    /* adaptive resolution keeps it smooth */
    if(SETTINGS.q==='auto'&&running){const mx=Math.min(window.devicePixelRatio||1,1.5);if(fpsV<(Q.fpsLo||40)&&pixelRatio>(Q.prMin||0.6)){pixelRatio=Math.max(Q.prMin||0.6,pixelRatio-0.1);renderer.setPixelRatio(pixelRatio);resize()}else if(fpsV>57&&pixelRatio<mx){pixelRatio=Math.min(mx,pixelRatio+0.05);renderer.setPixelRatio(pixelRatio);resize()}}}}
addEventListener('resize',()=>{radarResize();if(MENU.open&&MENU.tab==='map'){bigMapResize();bigMapDraw()}});

/* loading-screen slideshow with real Kifisia photos */
(function(){const caps=['Platanos Square','Kifisia ISAP station','Kassaveti Street','Kolokotroni Street','Kifisia from above','Line 1 platforms'];
  const tips=['Kassaveti and Levidou are two of the oldest shopping streets in the northern suburbs of Athens.','Line 1 (ΗΣΑΠ) starts at Kifisia. Neratziotissa, a few stops south, is the stop for The Mall Athens.','Yellow taxis wait at Platanos Square, next to the old plane tree.','Mythos Plus on Kassaveti has been serving gyros in Kifisia since 2003.','Gold beams mark missions. Tap the radar for the full map, your missions and the settings.','On the map, tap a place (or search one), then GO › — the GPS route follows the real streets.'];
  const box=$('slides');caps.forEach((c,i)=>{const d=document.createElement('div');d.className='sl'+(i===0?' on':'');d.style.backgroundImage=`url(photos/k${i}.jpg)`;d.style.animationDelay=(-i*3)+'s';box.appendChild(d)});
  let i=0;const iv=setInterval(()=>{if($('start').hidden){clearInterval(iv);return}const s=box.children;s[i].classList.remove('on');i=(i+1)%s.length;s[i].classList.add('on');const k=i;setTimeout(()=>{$('slideCap').textContent=caps[k]},800);/* the caption changes half way through the 1.6 s cross-fade */$('tip').textContent=tips[i%tips.length]},5200)})();
/* title fly-over */
function titleCam(){let t=0;freeCam=(dt)=>{t+=dt*0.04;const P=MAP.key.platanos;const r=95;const x=P[0]+60+Math.cos(t)*r,z=P[1]+Math.sin(t)*r;camera.position.set(x,terr(x,z)+42,z);camera.lookAt(P[0]+60,terr(P[0],P[1])+4,P[1])}}

/* ============================== BOOT ============================== */
async function boot(){try{
  setLoad(0.04,'Loading the map of Kifisia…');const res=await fetch('kifisia_map.json');if(!res.ok)throw new Error('map '+res.status);MAP=await res.json();
  TER=MAP.terrain;tH=new Float32Array(TER.h.length);for(let i=0;i<tH.length;i++)tH[i]=TER.h[i]/100;BOUNDS=MAP.bounds;focusPolys=MAP.focus.map(r=>unp(r));playPolys=MAP.playable.map(r=>unp(r));
  ROADS=MAP.roads.map(r=>{const ps=unp(r,8);const o={ty:r[0],name:MAP.names[r[1]]||'',ow:r[2],w:r[3],surf:r[4],side:r[5],sw:r[6],focus:r[7],ps};o.cum=cumlen(ps);o.L=o.cum[o.cum.length-1];o.k0=r[8]+','+r[9];o.k1=r[r.length-2]+','+r[r.length-1];return o});
  ROADS.forEach((r,i)=>{for(const [k,end] of[[r.k0,0],[r.k1,1]]){let a=ROADNODES.get(k);if(!a)ROADNODES.set(k,a=[]);a.push({ri:i,end})}});
  SPECIAL=MAP.special;ISA.poly=unp(MAP.isa.poly);
  await tick();setLoad(0.08,'Loading the stone, plaster and asphalt of Kifisia…');await initMaterials(p=>setLoad(0.08+0.1*p));paintChar();// mats: photo texture array + world materials (10_atlas.js)
  signTex=new THREE.CanvasTexture(signC);signTex.encoding=THREE.sRGBEncoding;signTex.anisotropy=4;MAT.signs=atlasMat(signTex,false);
  const chT=new THREE.CanvasTexture(chC);chT.encoding=THREE.sRGBEncoding;charMat=new THREE.MeshLambertMaterial({map:chT,vertexColors:true,side:THREE.DoubleSide});
  updateSky(0);const env=skyEnv();// mats: reflection environment rendered from the sky (82_sky.js); useEnv(material) keeps a material's envMap in sync with the time of day
  carMat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:0.38,metalness:0.25,envMap:env,envMapIntensity:0.9,side:THREE.DoubleSide});useEnv(carMat);
  await tick();setLoad(0.18,'Shaping the hills of Kifisia…');buildTerrain();buildRail();buildLevelGrid();
  await tick();setLoad(0.28,'Laying asphalt, pavers and marble…');buildRoads();buildAreas();
  await tick();setLoad(0.45,`Building ${MAP.buildings.length} buildings…`);if(typeof bldLoad==='function')await bldLoad();/* buildings: loads data/shops.json + census.json */buildBuildings();
  if(typeof buildInteriors==='function')buildInteriors();/* interiors (35_interiors.js): every shop door becomes enterable; rooms are built lazily on entry */
  await tick();setLoad(0.6,'Garden walls, railings and hedges…');measureShopDepths();buildWalls();buildForecourts();buildISA();buildPlatform();buildFurniture();
  await tick();setLoad(0.7,'Planting plane trees, pines and cypresses…');plantTrees();buildProps();
  await tick();setLoad(0.8,'Uploading to the graphics card…');{const im=sgx.getImageData(0,0,SG,SG),d=im.data;for(let i=3;i<d.length;i+=4)if(d[i]===255)d[i]=128;sgx.putImageData(im,0,0)}signTex.needsUpdate=true;finalize();buildMapCanvas();
  await tick();setLoad(0.88,'Parking cars, starting the trains…');makeClips();initCars();buildTrain();
  const tcol=['#d9d9d9','#1e1e1e','#7a0f16','#284b7a','#5b6b5e','#e8e2d4','#3a3f47','#8d99ae','#ffffff','#9aa0a6','#2f4f6f','#b8b0a0'];const types=['hatch','hatch','hatch','sedan','suv','hatch','sedan'];
  const P=MAP.key.platanos;MAP.parked.forEach((p,i)=>{const x=p[0]/10,z=p[1]/10;const nearPl=Math.hypot(x-P[0],z-P[1])<45;const ty=nearPl&&i%2===0?'taxi':(hf(i*7)<0.04?'van':types[i%types.length]);addCar(ty,x,z,p[2]===undefined?0:Math.PI/2-p[2],ty==='taxi'?'#f2c200':(ty==='van'?'#f2f2f0':tcol[i%tcol.length]),'parked')});
  for(const t in carMeshes)if(carMeshes[t].n)carMeshes[t].cdirty=true;/* data: skip car types with no instance (instanceColor is null) */
  await tick();setLoad(0.94,'Filling the streets with people…');
  setLoad(0.95,'Bringing the people of Kifisia to life…');try{await loadReal()}catch(e){console.warn('realistic people unavailable',e)}
  ph=new Ped({fem:false,skin:'#d9a47c',hair:'#2c1d14',hairStyle:'short',shirt:'#ffffff',pants:'#2b3445',shoes:'#f2f2f2',sleeves:'short',face:1,height:1.0,build:1.0,beard:true,cap:false},true);
  respawn();{const m=SPECIAL.mythos;player.yaw=Math.atan2(m.x-player.x,m.z-player.z);camYaw=player.yaw}
  spawnPeople(player.x,player.z);for(let k=0;k<16;k++){const c=addCar(k%3===0?'taxi':pick(['hatch','sedan','suv','hatch']),0,0,0,k%3===0?'#f2c200':pick(tcol),'traffic');if(c){c.cruise=R(7,10.5);c.vf=c.cruise;placeTraffic(c,player.x,player.z,25,220)}}
  for(const t in carMeshes)if(carMeshes[t].n)carMeshes[t].cdirty=true;/* data: skip car types with no instance (instanceColor is null) */flushCars();
  TRAIN.state='away';TRAIN.next=20;placeTrain();applyQuality();updateSky(0);updateChunkVis(player.x,player.z);titleCam();
  setLoad(1,'Kifisia is ready.');$('play').hidden=false;$('loadRow').hidden=true;
}catch(err){console.error(err);$('loadTxt').textContent='Could not load Kifisia: '+err.message}}
/* debug hook for the test harness (page opened with #debug) */
if(DEBUG)window.__gk={REAL,RealHuman,POSES,player,camera,scene,renderer,get mission(){return mission},startMission,SPECIAL:()=>SPECIAL,STATION,MAP:()=>MAP,setTod:v=>tod=v,setFree:f=>freeCam=f,terr,groundY,TRAIN,ISA,NPCS,CARS,use:()=>use(),useTarget:()=>useTarget,
  input,keys,SAVE,STATS,GPS,HUDS,DLG,MENU,CAMS,MISSIONS,DBG,INTER,step:(dt,n)=>{for(let i=0;i<(n||1);i++)step(dt,performance.now())},get running(){return running},set running(v){running=v},get tod(){return tod},get camYaw(){return camYaw},set camYaw(v){camYaw=v},
  route,setWaypoint,clearWaypoint,say,dlgPick,openMenu,closeMenu,menuTab,openShop,placePlayer,startGame,JOY,LOOK,UI,TF,BM,
  ui:{top:()=>uiTop(),closers:()=>UI.closers.slice()},get ctl(){return typeof CTL!=='undefined'?{latched:CTL.latched,B:CTL.B,aRef:CTL.aRef,running:CTL.run,target:CTL.target,relT:CTL.relT}:null},
  get nav(){return typeof navState==='function'?navState():null},hudRects:()=>hudRects(),mapSearch:(q,c)=>mapSearch(q,c),exitSpot:d=>exitSpot(d),
  stickTop:()=>stickTop(),interiors:()=>typeof INTERIORS!=='undefined'&&INTERIORS._?INTERIORS._:null,mAt:M=>mAt(M),opening:()=>openingCinematic(),act:()=>act(),jump:()=>jump(),carBtn:()=>carBtn(),failMission,retryMission,quitMission,missionNext,gameEvent,castNpc:typeof castNpc==='function'?castNpc:null};
resize();requestAnimationFrame(frame);boot();
