// Rocketbox dog GLB (FBX2glTF of Assets/Animals/Dog_Beagle_01) -> models/dog_beagle.json (compact skinned mesh, rest pose baked in metres, y up, facing +z)
// Bones are stored as rest-pose pivots in character space + parent index; the runtime (75_npc.js Dog) animates them procedurally with rotations about
// character-space axes (no bone-local frames needed).  usage: node build_dog.js in.glb out.json
'use strict';
const { readGLB, accessor, M } = require('./lib'), { scene } = require('./lib'), fs = require('fs');
const [,, inF, outF] = process.argv; const g = readGLB(inF), sc = scene(g), j = g.json;
const skin = j.skins[0], joints = skin.joints, ibm = accessor(g, skin.inverseBindMatrices), W = sc.world();
const S = joints.map((n, k) => M.mul(W[n], Array.from(ibm.subarray(k * 16, k * 16 + 16))));
const nm = i => j.nodes[i].name.replace(/^beagle\s*/, '').replace(/\s+/g, '');
const KEEP = ['Pelvis', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Neck1', 'Neck2', 'Head', 'EarR', 'EarL', 'XtraMouth', 'LClavicle', 'LUpperArm', 'LForearm', 'LHand', 'RClavicle', 'RUpperArm', 'RForearm', 'RHand', 'LThigh', 'LCalf', 'LFoot', 'RThigh', 'RCalf', 'RFoot', 'Tail', 'Tail1', 'Tail2'];
const idxOf = {}; j.nodes.forEach((n, i) => { idxOf[nm(i)] = i; });
for (const k of KEEP) if (idxOf[k] === undefined) throw new Error('missing ' + k);
const keepOf = n => { let i = n; while (i >= 0 && KEEP.indexOf(nm(i)) < 0) i = sc.parent[i]; return i < 0 ? 0 : KEEP.indexOf(nm(i)); };
const jmap = joints.map(keepOf);
// mesh-space -> character space: FBX2glTF output is y up already; find facing (head ahead of pelvis) and rotate so the dog faces +z
const wp = KEEP.map(k => M.pos(W[idxOf[k]]));
const hd = wp[KEEP.indexOf('Head')], pv = wp[KEEP.indexOf('Pelvis')]; const yaw = Math.atan2(hd[0] - pv[0], hd[2] - pv[2]); const c = Math.cos(-yaw), s = Math.sin(-yaw);
const rotY = v => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
const P = [], N = [], UV = [], BI = [], BW = []; const pr = j.meshes[0].primitives[0];
const pos = accessor(g, pr.attributes.POSITION), nor = accessor(g, pr.attributes.NORMAL), uv = accessor(g, pr.attributes.TEXCOORD_0), ji = accessor(g, pr.attributes.JOINTS_0), jw = accessor(g, pr.attributes.WEIGHTS_0), ix = accessor(g, pr.indices);
for (let v = 0; v < pos.length / 3; v++) { const p = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]], n = [nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]]; const o = [0, 0, 0], on = [0, 0, 0]; let ws = 0; const acc = new Map();
  for (let k = 0; k < 4; k++) { const w = jw[v * 4 + k]; if (w <= 0) continue; const jj = ji[v * 4 + k], a = M.pt(S[jj], p), b = M.dir(S[jj], n); for (let q = 0; q < 3; q++) { o[q] += a[q] * w; on[q] += b[q] * w; } ws += w; acc.set(jmap[jj], (acc.get(jmap[jj]) || 0) + w); }
  const nl = Math.hypot(...on) || 1; P.push(...rotY(o.map(x => x / ws))); N.push(...rotY(on.map(x => x / nl)));
  UV.push(Math.min(1, Math.max(0, uv[v * 2])), Math.min(1, Math.max(0, uv[v * 2 + 1])));
  const bw = [...acc.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4), tot = bw.reduce((t, e) => t + e[1], 0); for (let k = 0; k < 4; k++) { BI.push(k < bw.length ? bw[k][0] : 0); BW.push(k < bw.length ? Math.round(bw[k][1] / tot * 255) : 0); }
  const d = 255 - BW.slice(-4).reduce((a, b) => a + b, 0); BW[BW.length - 4] += d; }
let ymin = 9, ymax = -9, ext = 0; for (let v = 0; v < P.length / 3; v++) { ymin = Math.min(ymin, P[v * 3 + 1]); ymax = Math.max(ymax, P[v * 3 + 1]); ext = Math.max(ext, Math.abs(P[v * 3]), Math.abs(P[v * 3 + 1]), Math.abs(P[v * 3 + 2])); }
for (let v = 0; v < P.length / 3; v++) P[v * 3 + 1] -= ymin; // paws on y = 0
const PS = Math.ceil(ext * 20 + 1) / 20, b64 = a => Buffer.from(a.buffer, a.byteOffset, a.byteLength).toString('base64');
const out = { id: 'beagle', nv: P.length / 3, ps: PS, p: b64(Int16Array.from(P, x => Math.round(x / PS * 32767))), n: b64(Int8Array.from(N, x => Math.round(x * 127))), uv: b64(Uint16Array.from(UV, x => Math.round(x * 65535))),
  bi: b64(Uint8Array.from(BI)), bw: b64(Uint8Array.from(BW)), ix: b64(Uint16Array.from(ix)),
  bones: KEEP.map((k, i) => { let p = sc.parent[idxOf[k]]; while (p >= 0 && KEEP.indexOf(nm(p)) < 0) p = sc.parent[p]; const q = rotY(wp[i]); return { n: k, p: p < 0 ? -1 : KEEP.indexOf(nm(p)), at: [q[0], q[1] - ymin, q[2]].map(x => +x.toFixed(4)) }; }),
  h: +(ymax - ymin).toFixed(3), tex: 'models/tex/dog_beagle.webp' };
fs.writeFileSync(outF, JSON.stringify(out));
console.log('verts', out.nv, 'tris', ix.length / 3, 'h', out.h, 'yaw', yaw.toFixed(2), 'bytes', fs.statSync(outF).size);
for (const b of out.bones) console.log(b.n.padEnd(10), b.p, b.at.join(' '));
