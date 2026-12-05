// D1 animation QA: simulate one person the way the GAME drives them (player stick model copied from 80_player.js, or NPC speed/yaw scripts),
// measure foot skating and pose pops at 60 Hz, and render a frame strip of the same run.
//   node d1.js <outPrefix> <scenarios.json | built-in names comma separated> [av]
// Output per scenario: PNG strip <outPrefix>_<name>.png and one JSON line of metrics:
//   skate: contact-point slip while a foot is planted (cm/s mean, p95, max) and total slip per metre travelled (cm/m)
//   pop:   largest frame-to-frame change of any body bone orientation (deg/frame at 60 Hz) and of the pelvis position (cm/frame), with the time
'use strict';
const { open } = require('./viewer'); const fs = require('fs'), path = require('path');
const BUILTIN = {
  // player: stick angle (rad, relative to the start facing) and magnitude as functions of t
  p_walk: { player: 1, T: 5.0, input: 't=>t<0.6?[0,0]:t<3.4?[0,0.55]:[0,0]', frames: [0.5, 0.7, 0.85, 1.0, 1.15, 1.3, 3.3, 3.45, 3.6, 3.75, 3.9, 4.2] },
  p_run: { player: 1, T: 5.0, input: 't=>t<0.6?[0,0]:t<3.0?[0,1]:[0,0]', frames: [0.5, 0.65, 0.8, 0.95, 1.1, 1.3, 2.95, 3.1, 3.25, 3.4, 3.6, 4.0] },
  p_pivot: { player: 1, T: 4.0, input: 't=>t<0.6?[0,0]:t<1.6?[Math.PI*0.999,0.3]:t<2.2?[Math.PI*0.999,0]:t<3.0?[Math.PI*0.5,0.3]:[0,0]', frames: [0.55, 0.65, 0.75, 0.85, 1.0, 1.2, 2.2, 2.3, 2.4, 2.55, 2.75, 3.2], view: 'q' },
  p_runturn: { player: 1, T: 4.0, input: 't=>t<0.3?[0,0]:t<1.6?[0,1]:t<3.0?[Math.PI*0.999,1]:[Math.PI*0.999,0]', frames: [1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.1, 2.3, 2.9, 3.05, 3.2, 3.5], view: 'top' },
  // NPC: speed (m/s) and yaw (rad) scripts, exactly what 75_npc.js feeds into update()
  n_turn: { T: 3.5, speed: 't=>0', yaw: 't=>t<0.5?0:t<1.3?(t-0.5)/0.8*1.6:1.6', frames: [0.4, 0.6, 0.75, 0.9, 1.05, 1.2, 1.4, 1.7, 2.1, 2.6, 3.0, 3.4], view: 'q' },
  n_startstop: { T: 5.0, speed: 't=>t<0.5?0:t<1.2?(t-0.5)/0.7*1.3:t<3.4?1.3:t<4.0?1.3*(4.0-t)/0.6:0', yaw: 't=>0', frames: [0.45, 0.6, 0.75, 0.9, 1.05, 1.25, 3.3, 3.5, 3.7, 3.9, 4.1, 4.6] },
  n_circle: { T: 4.0, speed: 't=>t<0.3?0:1.35', yaw: 't=>t<0.8?0:(t-0.8)*0.9', frames: [1.0, 1.3, 1.6, 1.9, 2.2, 2.5, 2.8, 3.1, 3.4, 3.7, 3.85, 4.0], view: 'top' },
  n_nat: { T: 3.0, speed: 't=>t<0.3?0:p.walkSpeed', yaw: 't=>0', frames: [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.1] },
  n_walkrun: { T: 5.0, speed: 't=>t<0.3?1.3:t<1.0?1.3+(t-0.3)/0.7*2.6:t<2.6?3.9:t<3.3?3.9-(t-2.6)/0.7*2.6:1.3', yaw: 't=>0', frames: [0.3, 0.6, 0.9, 1.1, 1.3, 2.5, 2.8, 3.0, 3.2, 3.4, 3.7, 4.0] },
};
const PAGE_CODE = `
VW.d1 = function (o) {
  VW.clear(); const p = VW.person(Object.assign({ av: o.av, seed: o.seed == null ? 1000 : o.seed }, o.spec || {}), 0, 0, 0);
  const inp = o.input ? eval(o.input) : null, spf = o.speed ? eval(o.speed) : null, ywf = o.yaw ? eval(o.yaw) : null;
  const dt = 1 / 60, N = Math.round(o.T / dt); const PM = { WALK: 1.6, RUN: 4.4 };
  const pl = { yaw: 0, spd: 0, spdV: 0, mv: 0, x: 0, z: 0 };
  let sdV = 0; const sdamp = (cur, tgt, vel, st, dt) => { const om = 2 / Math.max(1e-4, st), x = om * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), ch = cur - tgt, tmp = (vel + om * ch) * dt; sdV = (vel - om * tmp) * e; return tgt + (ch + tmp) * e; };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  const FT = [BN.LFOOT, BN.LTOE, BN.RFOOT, BN.RTOE], V = new THREE.Vector3(); let h0 = null;
  const prev = [], cont = [0, 0, 0, 0], slip = [], frames = (o.frames || []).slice().sort((a, b) => a - b); let fi = 0; const shots = []; const top = [];
  let prevQ = null, prevP = null, popA = 0, popAt = 0, popAb = -1, popP = 0, popPt = 0, dist = 0, totSlip = 0;
  const W = innerWidth, H = innerHeight, nF = frames.length || 1, w = Math.floor(W / nF);
  renderer.setScissorTest(true);
  for (let k = 0; k <= N; k++) { const t = k * dt;
    let spd, yaw;
    if (inp) { const [ang, mag] = inp(t); let target = mag < 0.02 ? 0 : mag < 0.6 ? lerp(0.8, PM.WALK, mag / 0.6) : lerp(PM.WALK, PM.RUN, (mag - 0.6) / 0.4);
      if (mag > 0.02) { const d = wrap(ang - pl.yaw), ad = Math.abs(d), s01 = clamp(pl.spd / 6.5, 0, 1); const still = pl.spd < 1.2, cap = (still ? 10.5 : lerp(13, 6.5, s01)) * dt;
        pl.yaw = wrap(pl.yaw + clamp(d * (1 - Math.exp(-(still ? 22 : lerp(16, 9, s01)) * dt)), -cap, cap));
        if (still && ad > 0.9) target = Math.min(target, lerp(0.9, 0.12, clamp((ad - 0.9) / 0.9, 0, 1))); else if (ad > 1.9) target *= lerp(1, 0.25, clamp((ad - 1.9) / 1.0, 0, 1)); }
      const st = target > pl.spd ? (target > PM.RUN ? 0.32 : 0.2) : (target < 0.05 ? 0.13 : 0.18); pl.spd = sdamp(pl.spd, target, pl.spdV, st, dt); pl.spdV = sdV; if (pl.spd < 0.004 && target === 0) { pl.spd = 0; pl.spdV = 0; }
      pl.mv += (pl.spd - pl.mv) * (1 - Math.exp(-14 * dt)); if (pl.mv < 0.01) pl.mv = 0; spd = pl.mv; yaw = pl.yaw; pl.x += Math.sin(yaw) * pl.spd * dt; pl.z += Math.cos(yaw) * pl.spd * dt; }
    else { spd = spf(t); yaw = ywf(t); pl.x += Math.sin(yaw) * spd * dt; pl.z += Math.cos(yaw) * spd * dt; }
    if (k > 0) dist += Math.hypot(pl.x - p.root.position.x, pl.z - p.root.position.z);
    p.root.position.set(pl.x, 0, pl.z); p.root.rotation.y = yaw; p.update(k ? dt : 0, spd, false);
    const pos = FT.map(b => { p.bonePos(b, V); return [V.x, V.y, V.z]; });
    if (!h0) h0 = pos.map(q => q[1]);
    for (let f = 0; f < 4; f++) { const c = pos[f][1] < h0[f] + (f % 2 ? 0.012 : 0.018); if (c && cont[f] && prev[f]) { const s = Math.hypot(pos[f][0] - prev[f][0], pos[f][2] - prev[f][2]); slip.push(s / dt); totSlip += s; } cont[f] = c; prev[f] = pos[f]; }
    /* pops: largest change of any body-bone world orientation from one frame to the next */
    const q = []; const ry = p.root.rotation.y, cy = Math.cos(ry / 2), sy = Math.sin(ry / 2);
    for (let b = 1; b < PPL.NBODY; b++) { const i = b * 4, x = p.wq[i], y = p.wq[i + 1], z = p.wq[i + 2], ww = p.wq[i + 3]; q.push([cy * x + sy * z, cy * y + sy * ww, cy * z - sy * x, cy * ww - sy * y]); }
    if (prevQ) { let fm = 0, fb = 0; for (let b = 0; b < q.length; b++) { const d = Math.abs(q[b][0] * prevQ[b][0] + q[b][1] * prevQ[b][1] + q[b][2] * prevQ[b][2] + q[b][3] * prevQ[b][3]); const a = 2 * Math.acos(Math.min(1, d)) * 180 / Math.PI; if (a > fm) { fm = a; fb = b + 1; } if (a > popA) { popA = a; popAt = t; popAb = b + 1; } } top.push([+t.toFixed(3), +fm.toFixed(1), fb, p.feet ? p.feet.map(P => (P.pl ? 'P' : P.st >= 0 ? 'S' + P.st.toFixed(2) : '-') + Math.round(Math.hypot(P.ox, P.oz) * 100)).join('|') : '']); }
    p.bonePos(BN.PELVIS, V); const pp = [V.x - pl.x, V.y, V.z - pl.z]; if (prevP) { const d = Math.hypot(pp[0] - prevP[0], pp[1] - prevP[1], pp[2] - prevP[2]) * 100; if (d > popP) { popP = d; popPt = t; } } prevP = pp; prevQ = q;
    while (fi < frames.length && t >= frames[fi] - 1e-6) { const r = p.root.position, a = w / H, hh = o.hh || 1.2; VW.cam2(o.view || 'side', r.x, (o.cy == null ? 0.95 : o.cy), r.z, hh, a); p.root.updateMatrixWorld(true);
      renderer.setViewport(fi * w, 0, w, H); renderer.setScissor(fi * w, 0, w, H); renderer.render(scene, camera); shots.push(+t.toFixed(2)); fi++; } }
  renderer.setScissorTest(false); renderer.setViewport(0, 0, W, H);
  slip.sort((a, b) => a - b); const pc = f => slip.length ? slip[Math.min(slip.length - 1, Math.floor(slip.length * f))] * 100 : 0, mean = slip.length ? slip.reduce((a, b) => a + b, 0) / slip.length * 100 : 0;
  return { skate: { mean: +mean.toFixed(1), p95: +pc(0.95).toFixed(1), max: +pc(1).toFixed(1), perM: +(totSlip * 100 / Math.max(0.5, dist)).toFixed(1), n: slip.length }, pop: { deg: +popA.toFixed(1), t: +popAt.toFixed(2), bone: PPL.names ? PPL.names[popAb] : popAb, pelvisCm: +popP.toFixed(2), tp: +popPt.toFixed(2) }, dist: +dist.toFixed(2), shots, top: o.dbg ? top.sort((a, b) => b[1] - a[1]).slice(0, 10) : undefined };
};`;
(async () => {
  const out = process.argv[2]; let sc = process.argv[3] || Object.keys(BUILTIN).join(','); const av = process.argv[4] || 'm16';
  let jobs; if (/\.json$/.test(sc)) jobs = JSON.parse(fs.readFileSync(sc, 'utf8')); else jobs = sc.split(',').map(n => Object.assign({ name: n }, BUILTIN[n]));
  const V = await open({ width: 2400, height: 520, game: process.env.GAME });
  try { await V.eval(code => { (0, eval)(code); }, PAGE_CODE);
    await V.eval(av => { VW.clear(); VW.person({ av }, 0, 0, 0); VW.cam('side', 0, 1, 0, 1.2); VW.render(); }, av); await V.texReady();
    for (const j of jobs) { j.av = j.av || av; const r = await V.eval(j => VW.d1(j), j); const f = out + '_' + j.name + '.png'; await V.page.screenshot({ path: f });
      console.log(JSON.stringify(Object.assign({ name: j.name, av: j.av }, r))); }
    if (V.errors.length) console.log('ERRORS:\n' + [...new Set(V.errors)].slice(0, 20).join('\n'));
  } catch (e) { console.log('FAILED', e.stack, V.errors.join('\n')); } finally { await V.close(); }
})();
