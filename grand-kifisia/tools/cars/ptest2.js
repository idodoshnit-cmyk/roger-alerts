// team:cars drive test 2: (1) wall check on pedestrian Levidou in front of Sephora (game's report: Ferrari ended inside the shop),
// (2) a filmed drive: frames every 0.3 s of game time (fixed 1/30 s physics steps) on a straight, a junction turn, a handbrake turn and a wall hit.
// node tools/cars/ptest2.js <prefix> [WxH]
const {launch,ROOT}=require('../harness');const fs=require('fs'),path=require('path');
(async()=>{const prefix=process.argv[2]||'p2';const [W,H]=(process.argv[3]||'390x844').split('x').map(Number);const SH=process.env.GK_SHOTS||ROOT;
  const h=await launch({width:W,height:H});const out=[];const log=s=>{console.log(s);out.push(s)};
  const shot=async(n,wait)=>{await h.page.waitForTimeout(wait||700);await h.page.screenshot({path:path.join(SH,prefix+'_'+n+'.png')})};
  try{log('ready in '+(await h.waitReady()).toFixed(1)+'s');await h.page.evaluate(()=>document.getElementById('play').click());await h.page.waitForTimeout(2500);
    await h.page.evaluate(()=>{window.__sim=(segs)=>{const c=player.car;if(!c)return 'nocar';const res=[];let t=0;for(const sg of segs){const n=Math.round(sg.secs*30);for(let i=0;i<n;i++){JOY.id=sg.touch?7:null;input.brake=!!sg.hand;input.gas=false;input.rev=false;
        driveCar(1/30,sg.jx||0,sg.jy||0);if(typeof updateCamera==='function'&&sg.cam)updateCamera(1/30);t+=1/30;if(i%15===14)res.push([+t.toFixed(1),+c.x.toFixed(2),+c.z.toFixed(2),+c.yaw.toFixed(2),+(c.vf*3.6).toFixed(1),+c.vr.toFixed(2),+c.steer.toFixed(2),c.gear,Math.round(c.hp),DRV.unstuckN])}}
      JOY.id=null;input.brake=false;return res};
      window.__enter=(pred)=>{__gk.setFree(null);if(player.car)exitCar(true);let best=null,bd=1e9;for(const c of CARS){if(c.hidden||!pred(c))continue;const d=Math.hypot(c.x-player.x,c.z-player.z);if(d<bd){bd=d;best=c}}
        const c=best,S=CARTYPES[c.type],lx=Math.cos(c.yaw),lz=-Math.sin(c.yaw);player.x=c.x+lx*(S.W/2+2.4);player.z=c.z+lz*(S.W/2+2.4);carBtn();return [c.type,Math.round(c.x),Math.round(c.z),+c.yaw.toFixed(2),!!player.car]};
      window.__place=(x,z,yaw)=>{const c=player.car;c.x=x;c.z=z;c.yaw=yaw;c.vf=0;c.vr=0;c.yr=0;c.steer=0;c.gear=undefined;syncCar(c);return [x,z]}});
    const run=async(name,segs)=>{const r=await h.page.evaluate(s=>__sim(s),segs);log(name+' [t,x,z,yaw,kmh,vr,steer,gear,hp,unstuck]: '+JSON.stringify(r));return r};
    // ---- (1) Levidou / Sephora frontage
    const geo=await h.page.evaluate(()=>{const o={};const pts=[];for(let x=134;x<=150;x+=2)for(let z=-14;z<=6;z+=2){const p={x,z};const hit=collide(p,0.05);if(hit)pts.push([x,z,hit.kind])}o.hitPts=pts;
      const segs=[];stamp++;for(let gx=Math.floor(130/8);gx<=Math.floor(152/8);gx++)for(let gz=Math.floor(-16/8);gz<=Math.floor(8/8);gz++){const a=grid.get(gx*65536+gz);if(!a)continue;for(const s of a){if(s.s===stamp)continue;s.s=stamp;segs.push([s.kind,+s.ax.toFixed(1),+s.az.toFixed(1),+s.bx.toFixed(1),+s.bz.toFixed(1)])}}o.segs=segs;
      o.lm=(typeof LM!=='undefined'&&LM.list)?LM.list.map(l=>l.id):null;o.sephora=(MAP.pois||[]).filter(p=>/SEPHORA/i.test(JSON.stringify(p))).slice(0,2);return o});
    log('Levidou collide hits (x,z,kind): '+JSON.stringify(geo.hitPts));log('segments near Sephora: '+JSON.stringify(geo.segs));log('LM: '+JSON.stringify(geo.lm)+' sephora poi: '+JSON.stringify(geo.sephora));
    log('enter ferrari: '+JSON.stringify(await h.page.evaluate(()=>__enter(c=>c.type==='ferrari'))));
    await h.page.evaluate(()=>__place(128.8,9.1,2.64));await shot('s0_levidou',1500);
    await run('S ferrari toward Sephora (game\'s path)',[{secs:3,touch:1,cam:1}]);await shot('s1_after',1500);
    log('car after: '+JSON.stringify(await h.page.evaluate(()=>{const c=player.car;return{x:c.x,z:c.z,yaw:c.yaw,cam:[camera.position.x,camera.position.y,camera.position.z]}})));
    // ---- (2) filmed drive with an everyday car
    log('enter: '+JSON.stringify(await h.page.evaluate(()=>__enter(c=>c.mode==='parked'&&!c.exotic&&CARTYPES[c.type].cls!=='moto'&&CARTYPES[c.type].L<4.3))));await shot('f00',1500);
    const film=[['straight',[{secs:0.3,touch:1}],10],['turn',[{secs:0.3,touch:1,jx:0.8}],6],['straight2',[{secs:0.3,touch:1}],5],['handbrake',[{secs:0.3,touch:1,jx:1,hand:1}],5],['wall',[{secs:0.3,touch:1,jx:-1}],8]];
    let k=1;for(const [nm,seg,n] of film){for(let i=0;i<n;i++){await run(nm+' '+i,seg);await shot('f'+String(k).padStart(2,'0'),250);k++}}
    await h.page.evaluate(()=>__gk.setTod(21.5));await shot('f_night',1500);
    log(h.errors.length?('ERRORS:\n'+[...new Set(h.errors)].slice(0,25).join('\n')):'no errors')}
  catch(e){log('FAILED: '+e.message);log([...new Set(h.errors)].slice(0,25).join('\n'))}finally{await h.close();fs.writeFileSync(path.join(SH,prefix+'.log'),out.join('\n'))}})();
