'use strict';
/* Grand Kifisia — save game + stats, player on foot (movement, collision response, stepping), health/respawn,
   camera (on foot / indoors / driving / cut-scenes). See docs/GAMEPLAY.md for the public API. */

/* ============================== SAVE GAME ==============================
   One JSON blob in localStorage (through store.get/set, which are already try/catch-safe; the game works without storage). */
const SAVE_V=3;
function newSave(){return{v:SAVE_V,money:40,done:{},best:{},flags:{},tod:16.5,pos:null,
  stats:{earned:0,spent:0,walked:0,driven:0,played:0,passed:0,failed:0,talked:0,gyros:0,coffees:0,baskets:0,rides:0,topSpeed:0,cars:0,punches:0,given:0,knocked:0}}}
let SAVE=(function(){const s=store.get('save',null);if(s&&s.v===SAVE_V){const n=newSave();Object.assign(n.stats,s.stats||{});return Object.assign(n,s,{stats:n.stats})}
  const n=newSave();const om=store.get('money',null),od=store.get('done',null);if(typeof om==='number')n.money=om;if(od)for(const k in od)n.done[k]=1;return n})();
const STATS=SAVE.stats;
let saveT=0;
function saveGame(){try{SAVE.money=player.money;if(typeof tod==='number')SAVE.tod=tod;
  if(!player.car&&!player.interior&&!player.busy&&!(typeof mission!=='undefined'&&mission))SAVE.pos=[Math.round(player.x*10)/10,Math.round(player.z*10)/10,Math.round(player.yaw*100)/100];
  store.set('save',SAVE)}catch(e){}}
function wipeSave(){try{for(const k of['save','money','done'])localStorage.removeItem('gk2_'+k)}catch(e){}
  const n=newSave();for(const k in SAVE)delete SAVE[k];Object.assign(SAVE,n);for(const k in STATS)delete STATS[k];Object.assign(STATS,n.stats);SAVE.stats=STATS}
/* default settings (00_core.js creates SETTINGS from storage; fill in what this module adds) */
(function(){const d={sens:1,invY:false,lefty:false,vol:0.8,fps:false,haptics:true,subs:true,stick:'M',follow:true};for(const k in d)if(SETTINGS[k]===undefined)SETTINGS[k]=d[k]})();
function saveSettings(){store.set('settings',SETTINGS)}

/* ============================== PLAYER ============================== */
const player={x:0,z:0,y:0,vy:0,yaw:0,spd:0,car:null,health:100,money:SAVE.money,air:false,knock:0,busy:0,interior:null,// interior: key of the walk-in interior the player is inside (null = outdoors)
  vx:0,vz:0,mv:0,step:0,hdg:0,ball:false,frozen:false,blocked:0};
let ph;
const input={jx:0,jy:0,sprint:false,brake:false,gas:false,rev:false,looking:false};const keys={};
let camYaw=0,camPitch=0.2,lastDrag=0,camDist=4.4,camShake=0,camBoomMax=1e9;// camBoomMax: temporary upper limit of the boom (dialogue close-ups)
/* other modules may push fn(dt) here from their boot-time init: called once per simulated frame while the game runs */
const FRAME_HOOKS=[];
/* extra action buttons / keys for other modules (weapons…): registerAction({id,label|()=>label,key:'KeyQ',onDown,onUp,visible:()=>bool,hold:bool}).
   The touch button is created in the HUD when the game starts; the key works on desktop. Returns the record (set .active=true to light the button). */
const XACT=[];
function registerAction(a){if(!a||!a.id)return null;const old=XACT.findIndex(o=>o.id===a.id);if(old>=0){if(XACT[old].el)XACT[old].el.remove();XACT.splice(old,1)}XACT.push(a);if(typeof xactBuild==='function')xactBuild();return a}
/* the absolute weapons rule (docs/OWNER_BRIEF.md): never indoors, in a car, inside the school or within 150 m of it, or in a mission that forbids them */
function distToPoly(poly,x,z){let bd=1e9;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1e-9,u=clamp(((x-a[0])*dx+(z-a[1])*dz)/L2,0,1),d=Math.hypot(x-a[0]-dx*u,z-a[1]-dz*u);if(d<bd)bd=d}return bd}
function weaponsAllowed(){if(player.interior||player.car||player.busy>0||player.knock>0)return false;if(typeof mission!=='undefined'&&mission&&mission.M.noWeapons)return false;
  if(MAP&&MAP.isa){if(Math.hypot(player.x-MAP.isa.gate[0],player.z-MAP.isa.gate[1])<150)return false;if(ISA.poly&&(pip(ISA.poly,player.x,player.z)||distToPoly(ISA.poly,player.x,player.z)<150))return false}return true}
/* over-the-shoulder aiming camera with a reticle (for the weapons module); the character then faces where the camera looks and strafes */
function setAimMode(on){on=!!on&&!player.car;if(CAMS.aim===on)return;CAMS.aim=on;document.body.classList.toggle('aim',on)}
/* world-space ray through the centre of the screen: returns {o:Vector3,d:Vector3} (shared objects — copy if you keep them) */
const _aim={o:new THREE.Vector3(),d:new THREE.Vector3()};
function aimRay(){camera.getWorldPosition(_aim.o);camera.getWorldDirection(_aim.d);return _aim}
const PMOVE={R:0.3,WALK:1.6,RUN:4.4,SPRINT:6.5,GRAV:19.6,JUMP:5.2,SUB:0.12};
const _ply1={x:0,z:0},SKIP_AIR=['p','t'];
function readStick(car){let jx=input.jx,jy=input.jy;const kx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0),ky=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0);
  if(kx||ky){if(car){jx=kx;jy=ky}else{const l=Math.hypot(kx,ky);jx=kx/l;jy=ky/l}}
  if(car){if(input.gas)jy=-1;else if(input.rev)jy=1}
  _ply1.x=jx;_ply1.z=jy;return _ply1}
/* resolve the on-foot capsule (a circle in plan) against the world at point p; returns true when something pushed back */
function footSolve(p,ox,oz){let hit=false;const skip=player.y-groundY(player.x,player.z)>0.7?SKIP_AIR:null;
  for(let i=0;i<3;i++){if(!collide(p,PMOVE.R,skip))break;hit=true}
  for(let i=0;i<CARS.length;i++){const c=CARS[i],dx=c.x-p.x,dz=c.z-p.z;if(dx*dx+dz*dz<16&&carPush(c,p,PMOVE.R))hit=true}
  for(let i=0;i<NPCS.length;i++){const n=NPCS[i];if(n.state==='down')continue;const dx=p.x-n.x,dz=p.z-n.z,d2=dx*dx+dz*dz;if(d2<0.3025&&d2>1e-6){const d=Math.sqrt(d2),k=(0.55-d)*0.6;p.x+=dx/d*k;p.z+=dz/d*k;hit=true}}
  if(TRAIN.cars.length&&TRAIN.state!=='away')for(const m of TRAIN.cars){const dx=p.x-m.position.x,dz=p.z-m.position.z;if(dx*dx+dz*dz>100)continue;const co=Math.cos(m.rotation.y),si=Math.sin(m.rotation.y);const lx=dx*co-dz*si,lz=dx*si+dz*co;
    if(Math.abs(lx)<1.75&&Math.abs(lz)<8.8){if(TRAIN.state==='depart'||TRAIN.state==='arrive'){hurt(60,'Hit by the train');player.knock=2.5;ph.play('lie')}p.x=m.position.x+co*Math.sign(lx||1)*1.75+si*lz;p.z=m.position.z-si*Math.sign(lx||1)*1.75+co*lz;hit=true}}
  if(!player.interior&&!inPlay(p.x,p.z)){/* slide along the edge of the playable area instead of stopping dead */
    if(inPlay(p.x,oz))p.z=oz;else if(inPlay(ox,p.z))p.x=ox;else{p.x=ox;p.z=oz}hit=true;
    if(performance.now()>edgeMsgT){edgeMsgT=performance.now()+6000;subtitle('That is the edge of Grand Kifisia — head back towards the centre.',2.5)}}
  return hit}
let edgeMsgT=0;
/* direction lock (docs/qa/mapctl_SPEC.md §6.3): while the thumb holds a direction, the stick's reference yaw B is fixed; it is re-taken from the
   camera only when the stick swings more than 25° or after 120 ms in the dead zone. Camera drags add to B, so the auto-follow camera can swing
   behind without bending the path (the cause of "running in circles"). Gait (§6.2): walk 0.9–1.6 m/s, a flat 4.4 m/s run with hysteresis. */
const CTL={latched:false,B:0,aRef:0,relT:1,run:false,target:0,ignore:0,waitLift:false,hIn:null};
const LATCH_A=25*Math.PI/180;
function updatePlayer(dt){const car=player.car;const st=readStick(!!car);let jx=st.x,jy=st.z;const rawHeld=Math.hypot(jx,jy)>1e-4;let hold=false;
  {const X=typeof INTERIORS!=='undefined'&&INTERIORS&&INTERIORS._;if(X&&X.IN&&X.IN.busy&&!car){jx=jy=0;hold=true}/* input frozen during the shop fades (the direction lock is kept: a thumb held through the exit fade keeps walking out) */}
  if(player.interior&&!car)CTL.hIn=player.yaw;/* last indoor heading (87_missions turns the stick lock by heading change at the exit) */
  if(CTL.ignore>0){CTL.ignore-=dt;if(CTL.waitLift)jx=jy=0}/* after entering a shop: the stick waits for the thumb to lift (or 0.3 s) */
  STATS.played+=dt;
  if(car){driveCar(dt,jx,jy);const v=Math.abs(car.vf||0);STATS.driven+=v*dt;if(v>STATS.topSpeed)STATS.topSpeed=v;player.vx=Math.sin(car.yaw)*car.vf;player.vz=Math.cos(car.yaw)*car.vf;player.mv=v;player.spd=0;player.step=0;return}
  if(player.busy>0){player.busy-=dt;player.spd=player.mv=player.vx=player.vz=0;ph.root.position.set(player.x,player.y,player.z);ph.root.rotation.y=player.yaw;ph.update(dt,0,false);return}
  if(player.knock>0){player.knock-=dt;if(player.knock<=0)ph.stop();player.spd=player.mv=player.vx=player.vz=0;ph.update(dt,0,false);player.y=groundY(player.x,player.z);ph.root.position.set(player.x,player.y,player.z);return}
  if(player.frozen){jx=jy=0;hold=true}
  let mag=Math.min(1,Math.hypot(jx,jy));const aim=CAMS.aim;
  let base=camYaw;
  if(aim){CTL.latched=false;CTL.relT=1}
  else if(mag>1e-4){const a=Math.atan2(jx,-jy);CTL.relT=0;/* a: stick angle on screen, 0 = up, + = right */
    if(!CTL.latched){CTL.B=camYaw;CTL.aRef=a;CTL.latched=true}else if(Math.abs(wrapA(a-CTL.aRef))>LATCH_A){CTL.B=camYaw;CTL.aRef=a}base=CTL.B}
  else if(hold&&rawHeld)CTL.relT=0;/* frozen by a transition while the thumb is still down: keep the latched reference */
  else{CTL.relT+=dt;if(CTL.relT>0.12)CTL.latched=false}
  const sy=Math.sin(base),cy=Math.cos(base);let mx=-sy*jy-cy*jx,mz=-cy*jy+sy*jx;
  CTL.run=CTL.run?mag>0.48:mag>=0.62;if(mag<=1e-4)CTL.run=false;
  const sprint=(input.sprint||keys.ShiftLeft||keys.ShiftRight)&&mag>0.48;
  let target=mag<=1e-4?0:sprint?PMOVE.SPRINT:CTL.run?PMOVE.RUN:0.9+0.7*Math.min(1,mag/0.48);
  if(keys.KeyX)target=Math.min(target,PMOVE.WALK);/* hold X to walk (Ctrl is not used: Ctrl+W closes the tab) */
  if(player.interior)target=Math.min(target,2.6);
  /* scripted short walk (getting into a car: to the driver door at 2.4 m/s for at most 0.6 s); the stick is ignored meanwhile */
  const AW=player.autoWalk;if(AW){const dx=AW.x-player.x,dz=AW.z-player.z,d=Math.hypot(dx,dz);AW.t+=dt;
    /* the dip starts during the last steps (the swap waits for full black anyway), so the door walk adds little to the tap-to-drive time */
    if(AW.done&&(d<0.45||AW.t>=AW.max-0.18)){const f=AW.done;AW.done=null;f()}
    if(d<0.12||AW.t>=AW.max){player.autoWalk=null;target=0;if(AW.done)AW.done()}else{mx=dx/d;mz=dz/d;mag=1;target=Math.min(2.4,0.5+d*4)}}
  CTL.target=target;
  /* heading follows the stick: exponential ease with a speed-dependent rate cap, so it never snaps and never wobbles */
  if(aim){target=Math.min(target,2.6);player.yaw=wrapA(player.yaw+wrapA(camYaw-player.yaw)*(1-Math.exp(-18*dt)));if(mag>0.02)player.hdg=Math.atan2(mx,mz)}
  else if(mag>0.02){const d=wrapA(Math.atan2(mx,mz)-player.yaw),ad=Math.abs(d),s01=clamp(player.spd/PMOVE.SPRINT,0,1);
    /* turn in place: from a standstill (or a slow walk) a big change of direction is a pivot on the spot at a steady ~10 rad/s
       (the legs step round, 60_people), and only then does the character set off; while running, the turn rate drops with speed */
    const still=player.spd<1.2,cap=(still?10.5:lerp(13,6.5,s01))*dt;player.yaw=wrapA(player.yaw+clamp(d*(1-Math.exp(-(still?22:lerp(16,9,s01))*dt)),-cap,cap));
    if(still&&ad>0.9)target=Math.min(target,lerp(0.9,0.12,clamp((ad-0.9)/0.9,0,1)));
    else if(ad>1.9)target*=lerp(1,0.25,clamp((ad-1.9)/1.0,0,1))}// pivot before running back the other way
  if(!aim)player.hdg=player.yaw;
  /* speed: exponential approach with a minimum slope so it settles cleanly (frame-rate independent) */
  /* speed: a critically damped spring, so a start eases in (no jerk), a stop eases out and nothing overshoots; quicker to stop than to start,
     sluggish in the air; settles exactly (frame-rate independent: sdamp is exact for any dt) */
  {const st=player.air?(target>player.spd?0.9:1.6):target>player.spd?(target>PMOVE.RUN?0.32:0.2):(target<0.05?0.13:0.18);
    player.spd=sdamp(player.spd,target,player.spdV||0,st,dt);player.spdV=_sdV;if(player.spd<0.004&&target===0){player.spd=0;player.spdV=0}if(player.spd<0)player.spd=0}
  const ox=player.x,oz=player.z;let px=ox,pz=oz,hit=false;
  if(player.spd>0.001){const dist=player.spd*dt,n=Math.max(1,Math.ceil(dist/PMOVE.SUB)),fx=Math.sin(player.hdg)*dist/n,fz=Math.cos(player.hdg)*dist/n;
    for(let i=0;i<n;i++){_ply2.x=px+fx;_ply2.z=pz+fz;if(footSolve(_ply2,px,pz))hit=true;px=_ply2.x;pz=_ply2.z}}
  const adx=px-ox,adz=pz-oz,mvRaw=dt>0?Math.hypot(adx,adz)/dt:0;player.vx=dt>0?adx/dt:0;player.vz=dt>0?adz/dt:0;
  /* blocked by a wall: bleed the speed so the character shuffles instead of running on the spot */
  if(hit&&player.spd>0.7&&mvRaw<player.spd*0.55){player.spd=Math.max(0.7,mvRaw,player.spd-24*dt);player.spdV=Math.min(player.spdV||0,0);player.blocked=0.2}else if(player.blocked>0)player.blocked-=dt;
  player.mv+=(mvRaw-player.mv)*(1-Math.exp(-14*dt));if(player.mv<0.01)player.mv=0;
  STATS.walked+=mvRaw*dt;
  player.x=px;player.z=pz;
  /* vertical: terrain is followed exactly (no lag on slopes); the 16 cm kerb / platform level is eased like a real step */
  const gT=terr(px,pz),L=lvl(px,pz);
  if(player.air){player.vy-=PMOVE.GRAV*dt;player.y+=player.vy*dt;if(player.y<=gT+L){if(player.vy<-9.5)hurt(10,'Bad landing');player.y=gT+L;player.step=L;player.vy=0;player.air=false;if(typeof ambLand==='function')ambLand()}}
  else{const d=L-player.step;if(d<-0.45){player.air=true;player.vy=0}else{player.step+=d*(1-Math.exp(-dt*(d>0?22:14)));if(Math.abs(L-player.step)<0.002)player.step=L;player.y=gT+player.step}}
  ph.root.position.set(player.x,player.y,player.z);ph.root.rotation.y=player.yaw;ph.update(dt,player.air?0:player.mv,player.air);
  if(player.health<100)player.health=Math.min(100,player.health+dt*1.2)}
const _ply2={x:0,z:0};
function playerJump(){if(player.car||player.busy>0||player.air||player.knock>0||player.frozen)return false;player.vy=PMOVE.JUMP;player.air=true;return true}
/* place the player somewhere (missions, respawn, interiors): keeps the vertical state and camera consistent */
function placePlayer(x,z,yaw,soft){player.x=x;player.z=z;player.step=lvl(x,z);player.y=terr(x,z)+player.step;player.vy=0;player.air=false;player.spd=player.mv=player.vx=player.vz=0;player.spdV=0;if(yaw!=null){player.yaw=player.hdg=yaw;if(!soft)camYaw=yaw}
  if(ph){ph.root.position.set(x,player.y,z);ph.root.rotation.y=player.yaw}if(!soft)CAMS.ok=false}
function hurt(n,why){if(player.health<=0)return;player.health-=n;if(typeof hudHurt==='function')hudHurt(n);
  if(player.health<=0){player.health=100;const fee=Math.min(player.money,15);STATS.knocked++;if(fee>0){if(typeof addMoney==='function')addMoney(-fee,'Hospital bill');else player.money=Math.round((player.money-fee)*100)/100}
    if(typeof mission!=='undefined'&&mission&&typeof failMission==='function'){respawn(true);failMission(why+'.');return}
    banner('KNOCKED OUT',why+(fee?` · hospital bill €${fee.toFixed(2)}`:''),true);respawn()}}
function spawnPoint(){const P=JUNCTION();for(let r=0;r<30;r+=1.5)for(let a=0;a<16;a++){const x=P[0]+Math.cos(a/16*TAU)*r,z=P[1]+Math.sin(a/16*TAU)*r;if(lvl(x,z)>0.1&&!collide({x,z},0.6,null))return{x,z}}return{x:P[0],z:P[1]}}
function JUNCTION(){if(MAP.key&&MAP.key.junction)return MAP.key.junction;const t=[SPECIAL.mythos&&SPECIAL.mythos.door,SPECIAL.super&&SPECIAL.super.door,SPECIAL.paul&&SPECIAL.paul.door].filter(Boolean);let best=null,bd=1e9;
  for(const [k,l] of ROADNODES){const ns=l.filter(e=>ROADS[e.ri].ty<=4);if(ns.length<2)continue;const [x,z]=k.split(',').map(v=>+v/10);const d=t.reduce((s,q)=>s+Math.hypot(q[0]-x,q[1]-z),0);if(d<bd){bd=d;best=[x,z]}}return best||MAP.key.platanos}
function respawn(quiet){if(player.car)exitCar(true);if(player.interior&&typeof exitInterior==='function'){try{exitInterior(true)}catch(e){}}player.interior=null;const s=spawnPoint();placePlayer(s.x,s.z);player.knock=0;player.busy=0;player.frozen=false;ph.root.visible=true;ph.stop();if(typeof lastMarker!=='undefined')lastMarker=performance.now()+5000}

/* ============================== CAMERA ==============================
   The orbit (camYaw, camPitch, camDist) is the only thing the player or the auto-follow changes. The pivot is a critically damped
   copy of the player's position, the boom length is eased against obstacles (in fast, out slow), and the camera is then placed rigidly
   from those smooth values — so nothing in the chain can jerk. freeCam (a function) takes over for cut-scenes. */
let camT=new THREE.Vector3(),camP=new THREE.Vector3(),freeCam=null;
const CAMS={ok:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,ax:0,az:0,avx:0,avz:0,d:4.4,dv:0,fov:60,fv:0,lvx:0,lvy:0,yv:0,pv:0,roll:0,rv:0,rev:0,t:0,rise:0,risev:0,sh:0,shv:0,hide:false,aim:false};
const PITCH_MIN=-0.25,PITCH_MAX=1.15;
let _sdV=0;
/* critically damped spring (Game Programming Gems 4 "SmoothDamp"); returns the new value, new velocity in _sdV */
function sdamp(cur,tgt,vel,st,dt){const om=2/Math.max(1e-4,st),x=om*dt,e=1/(1+x+0.48*x*x+0.235*x*x*x),ch=cur-tgt,tmp=(vel+om*ch)*dt;_sdV=(vel-om*tmp)*e;return tgt+(ch+tmp)*e}
/* fraction (0..1) of the way from a to b at which a camera-blocking segment is hit */
function camRay(ax,az,bx,bz,indoor,trees){stamp++;let best=1;const dx=bx-ax,dz=bz-az;const gx0=Math.floor(Math.min(ax,bx)/CELL),gx1=Math.floor(Math.max(ax,bx)/CELL),gz0=Math.floor(Math.min(az,bz)/CELL),gz1=Math.floor(Math.max(az,bz)/CELL);
  for(let gx=gx0;gx<=gx1;gx++)for(let gz=gz0;gz<=gz1;gz++){const a=grid.get(gx*65536+gz);if(!a)continue;
    for(let i=0;i<a.length;i++){const s=a[i];if(s.s===stamp)continue;s.s=stamp;const k=s.kind;if(indoor?(k==='p'||k==='t'):!(k==='b'||(trees===2&&(k==='w'||k==='f'||k==='t'))||(trees===1&&(k==='w'||k==='f'))))continue;
      const ex=s.bx-s.ax,ez=s.bz-s.az,den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)continue;const t=((s.ax-ax)*ez-(s.az-az)*ex)/den,u=((s.ax-ax)*dz-(s.az-az)*dx)/den;if(t>0&&t<best&&u>=-0.02&&u<=1.02)best=t}}
  return best}
function camSnap(){const c=player.car;CAMS.x=c?c.x:player.x;CAMS.z=c?c.z:player.z;CAMS.y=(c?(c.y||terr(c.x,c.z))+1.15:player.y+1.5);CAMS.ptx=CAMS.x;CAMS.ptz=CAMS.z;CAMS.pty=CAMS.y;CAMS.afv=0;CAMS.vx=CAMS.vy=CAMS.vz=CAMS.ax=CAMS.az=CAMS.avx=CAMS.avz=CAMS.dv=CAMS.yv=CAMS.pv=CAMS.lvx=CAMS.lvy=0;CAMS.d=Math.min(CAMS.d,c?7:camDist);CAMS.ok=true}
function updateCamera(dt){if(CUT&&freeCam!==CUT.f)CUT.end(true,true);if(freeCam){freeCam(dt);CAMS.ok=false;return}
  /* time since the last camera drag, counted in game time (a long frame or a pause never ends the 1 s wait early); lastDrag <= 0 means "long ago" */
  /* CAMS.dragSeen (not CAMS.ld: that is the portrait look-down spring — sharing the name pointed the camera straight down after every drag) */
  if(lastDrag!==CAMS.dragSeen){CAMS.dragSeen=lastDrag;CAMS.idle=lastDrag<=0?99:0}else CAMS.idle=Math.min(99,(CAMS.idle||0)+dt);
  const c=player.car,indoor=!!player.interior,idle=CAMS.idle,portrait=camera.aspect<1;
  const tx=c?c.x:player.x,tz=c?c.z:player.z,ty=c?(c.y||terr(c.x,c.z))+1.15:player.y+1.5;
  if(!CAMS.ok||Math.abs(CAMS.x-tx)+Math.abs(CAMS.z-tz)>14)camSnap();
  if(CAMS.ptx===undefined){CAMS.ptx=tx;CAMS.ptz=tz;CAMS.pty=ty}
  /* targets for this frame */
  let want,fovT,lax=0,laz=0,pivUp=0.25,stXZ=0.07,stY=0.16,rollT=0,lookDn=0;
  let carYaw=null,carSt=0.6,carPitchT=0.17,follow=false,fw=0;
  if(c){const sp=Math.abs(c.vf||0);if((c.vf||0)<-1.5)CAMS.rev+=dt;else CAMS.rev=0;carYaw=c.yaw+(CAMS.rev>0.6?Math.PI:0);carSt=lerp(0.6,0.24,clamp(sp/12,0,1));carPitchT=0.17+Math.min(0.05,sp*0.002);
    const pa=portrait?clamp((1-camera.aspect)/0.55,0,1):0;/* cars: portrait phones get a longer boom and wider lens so the road ahead stays in view */want=(5.4+Math.min(4.2,sp*0.11))*(1+0.28*pa);fovT=58+16*pa+Math.min(22,sp*0.72);const la=clamp((c.vf||0)*0.16,-1.5,4.5);lax=Math.sin(c.yaw)*la;laz=Math.cos(c.yaw)*la;stXZ=0.05;stY=0.22;pivUp=0.35;
    rollT=clamp(-(c.steer||0)*sp*0.004,-0.04,0.04);if(!(idle>1.5&&!input.looking))carYaw=null}
  else{/* auto-follow (§6.4): touch only, ≥ 1 s after a drag, above 1 m/s; full up to 100° off, zero at 135° (never whips round when running at the camera) */
    if(inputMode==='touch'&&SETTINGS.follow!==false&&idle>=1.0&&!input.looking&&player.mv>1.0&&!player.frozen&&!CAMS.aim){const d=Math.abs(wrapA(player.hdg-camYaw))*180/Math.PI;fw=1-sstep(clamp((d-100)/35,0,1));follow=fw>0}
    const sprinting=player.spd>PMOVE.RUN+0.6;
    if(portrait){want=Math.min(indoor?Math.min(camDist*1.11,2.9):camDist*1.11,camBoomMax);fovT=indoor?74:(sprinting?78:72);lookDn=0.35}/* portrait framing (§6.6): boom 4.9, FOV 72/78/74, hips at 52–60 % */
    else{want=Math.min(indoor?Math.min(camDist,2.9):camDist,camBoomMax);fovT=indoor?64:(sprinting?66:60)}
    if(CAMS.aim){want=Math.min(want,2.1);fovT=47;pivUp=0.2;lookDn=0}const la=indoor?0.08:0.2;lax=player.vx*la;laz=player.vz*la;if(player.air)stY=0.3}
  if(!follow)CAMS.afv=0;
  /* obstacle avoidance once per frame: centre ray + two whiskers (buildings, garden walls, fences; trunks only while the player stands still) */
  if(!c&&player.mv<1.0)CAMS.slowT=(CAMS.slowT||0)+dt;else CAMS.slowT=0;const kinds=c?0:(CAMS.slowT>=0.3?2:1);
  const cp0=Math.cos(camPitch),sy0=Math.sin(camYaw),cy0=Math.cos(camYaw),rx0=-cy0,rz0=sy0;
  let laf=1;if(Math.abs(CAMS.ax)+Math.abs(CAMS.az)>0.05){const tl=camRay(CAMS.x,CAMS.z,CAMS.x+CAMS.ax*1.15,CAMS.z+CAMS.az*1.15,indoor);if(tl<1)laf=Math.max(0,tl*0.85)}
  {const px=CAMS.x+CAMS.ax*laf,pz=CAMS.z+CAMS.az*laf,hd=Math.max(0.6,want*cp0);
    let t=camRay(px,pz,px-sy0*hd,pz-cy0*hd,indoor,kinds);const wsk=indoor?0.22:0.4;
    t=Math.min(t,camRay(px,pz,px-sy0*hd+rx0*wsk,pz-cy0*hd+rz0*wsk,indoor,kinds),camRay(px,pz,px-sy0*hd-rx0*wsk,pz-cy0*hd-rz0*wsk,indoor,kinds));
    CAMS.dT=t<1?Math.max(0.45,(hd*t-0.28)/Math.max(0.2,cp0)):want;CAMS.dHit=t<1}
  const dT=CAMS.dT;
  /* every spring runs in equal sub-steps of at most 1/120 s, with the pivot target interpolated from last frame's position (no judder at a varying frame rate) */
  const n=Math.max(1,Math.ceil(dt*120-1e-6)),h=dt/n,ax0=CAMS.ptx,az0=CAMS.ptz,ay0=CAMS.pty;
  for(let i=1;i<=n;i++){const f=i/n,ix=ax0+(tx-ax0)*f,iz=az0+(tz-az0)*f,iy=ay0+(ty-ay0)*f;
    if(carYaw!=null){camYaw=carYaw+sdamp(wrapA(camYaw-carYaw),0,CAMS.yv,carSt,h);CAMS.yv=_sdV;camPitch=sdamp(camPitch,carPitchT,CAMS.pv,0.7,h);CAMS.pv=_sdV}else if(c){CAMS.yv=0;CAMS.pv=0}
    if(follow){const d=wrapA(player.hdg-camYaw);const nd=sdamp(d,0,CAMS.afv||0,0.8,h);CAMS.afv=_sdV;const cap=1.2217*h;camYaw+=clamp((d-nd)*fw,-cap,cap);camPitch+=(0.2-camPitch)*(1-Math.exp(-h*0.5*fw))}
    CAMS.x=sdamp(CAMS.x,ix,CAMS.vx,stXZ,h);CAMS.vx=_sdV;CAMS.z=sdamp(CAMS.z,iz,CAMS.vz,stXZ,h);CAMS.vz=_sdV;CAMS.y=sdamp(CAMS.y,iy,CAMS.vy,stY,h);CAMS.vy=_sdV;
    CAMS.ax=sdamp(CAMS.ax,lax,CAMS.avx,0.4,h);CAMS.avx=_sdV;CAMS.az=sdamp(CAMS.az,laz,CAMS.avz,0.4,h);CAMS.avz=_sdV;
    CAMS.d=sdamp(CAMS.d,dT,CAMS.dv,dT<CAMS.d?0.05:0.5,h);CAMS.dv=_sdV;if(CAMS.dHit&&CAMS.d>dT+0.2){CAMS.d=dT+0.2;if(CAMS.dv>0)CAMS.dv=0}
    const squeeze=1-clamp(CAMS.d/Math.max(1.4,want*0.6),0,1);/* 0 = full boom, 1 = pressed against the player */
    CAMS.rise=sdamp(CAMS.rise,squeeze*0.6,CAMS.risev,0.18,h);CAMS.risev=_sdV;
    const shT=c?0:CAMS.aim?0.62:indoor?0:0.3*clamp((CAMS.d-1.2)/2,0,1);CAMS.sh=sdamp(CAMS.sh,shT,CAMS.shv,CAMS.aim?0.14:0.3,h);CAMS.shv=_sdV;
    CAMS.roll=sdamp(CAMS.roll,rollT,CAMS.rv,0.35,h);CAMS.rv=_sdV;CAMS.fov=sdamp(CAMS.fov,fovT,CAMS.fv,0.45,h);CAMS.fv=_sdV;
    CAMS.ld=sdamp(CAMS.ld||0,lookDn,CAMS.ldv||0,0.4,h);CAMS.ldv=_sdV}
  CAMS.ptx=tx;CAMS.ptz=tz;CAMS.pty=ty;
  /* place the camera rigidly from the smooth values */
  const cp=Math.cos(camPitch),sp_=Math.sin(camPitch),sy=Math.sin(camYaw),cy=Math.cos(camYaw),rx=-cy,rz=sy;
  const px=CAMS.x+CAMS.ax*laf,pz=CAMS.z+CAMS.az*laf;
  const d=CAMS.d,piv=CAMS.y+pivUp+CAMS.rise;let cx=px-sy*d*cp+rx*CAMS.sh,cz=pz-cy*d*cp+rz*CAMS.sh,cyy=piv+d*sp_+(c?0.55:0.1);
  const floor=groundY(cx,cz)+0.35;if(cyy<floor)cyy=floor;
  camP.set(cx,cyy,cz);camT.set(px+rx*CAMS.sh,piv+(c?0.1:0.12)-(CAMS.ld||0),pz+rz*CAMS.sh);
  camera.position.copy(camP);
  if(camShake>0.001){CAMS.t+=dt;const a=Math.min(1,camShake),tt=CAMS.t;camera.position.x+=(Math.sin(tt*41)+Math.sin(tt*67+1.3))*0.07*a;camera.position.y+=(Math.sin(tt*53+0.7)+Math.sin(tt*79))*0.05*a;camShake=Math.max(0,camShake-dt*1.9)}else camShake=0;
  camera.lookAt(camT);if(Math.abs(CAMS.roll)>1e-4)camera.rotateZ(CAMS.roll);
  if(Math.abs(camera.fov-CAMS.fov)>0.02){camera.fov=CAMS.fov;camera.updateProjectionMatrix()}
  /* do not look through the character's head when the camera is squeezed right up to it (only below a 0.6 m boom) */
  if(!c&&ph&&player.busy<=0){const hide=d<0.6;if(hide||CAMS.hide)ph.root.visible=!hide;CAMS.hide=hide}}
/* cut-scene helper: run fn(t,dt) as the camera for `secs` seconds (t = 0..1), then return to the chase camera; resolves when done or skipped */
let cutSkip=null,CUT=null;
function camCut(secs,fn,opt){if(CUT)CUT.end(true);return new Promise(res=>{let t=0,over=false;const o=opt||{};
  const end=(skipped,taken)=>{if(over)return;over=true;if(!taken&&freeCam===f)freeCam=null;if(CUT&&CUT.f===f)CUT=null;cutSkip=null;CAMS.ok=false;document.body.classList.remove('skippable');if(typeof cinema==='function'&&!o.keepBars)cinema(false);res(skipped===true)};
  const f=dt=>{t+=dt/secs;fn(Math.min(1,t),dt,t*secs);if(t>=1)end(false)};freeCam=f;CUT={f,end};cutSkip=o.noSkip?null:()=>end(true);document.body.classList.toggle('skippable',!o.noSkip);if(typeof cinema==='function'&&!o.noBars)cinema(true,o.title,o.sub)})}
