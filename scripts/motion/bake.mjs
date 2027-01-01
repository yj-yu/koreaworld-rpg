#!/usr/bin/env node
// Cuts the recordings into public/avatar-assets/motion.bin.
//   node scripts/motion/bake.mjs --style <folder of 100STYLE bvh files> --cmu <cmu-mocap/data> --rig <folder with skeleton-woman.glb, skeleton-man.glb>
// The recordings are not in the repository. Sources and terms: LICENSE-DATA.md.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { Quaternion } from 'three';
import { loadSkeleton } from './lib/skeleton.mjs';
import { openTake, mirrorPose } from './lib/source.mjs';
import { analyse, strideCandidates, stillCandidates, closeLoop, openClip, upright, hipWidth, shiftWeight, flatFeet, toFloor, contacts, lockFeet, measure } from './lib/loop.mjs';
import { holdScreen, pocketHands, easePose, oneHand, handPoses } from './lib/arm.mjs';
import { packMotion } from './lib/pack.mjs';
import { WALKS, RUNS, STILLS, ONCE } from './clips.mjs';

const arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const STYLE = arg('style'), CMU = arg('cmu'), RIG = arg('rig'), OUT = arg('out', 'public/avatar-assets/motion.bin');
if (!CMU || !RIG) { console.error('need --style, --cmu and --rig'); process.exit(1); }
const S = loadSkeleton(path.join(RIG, 'skeleton-woman.glb')), M = loadSkeleton(path.join(RIG, 'skeleton-man.glb')), { skel, B, leg } = S;

// the same angles on other proportions: travel scales with leg length, height is kept relative to standing
const manRoot = (r, k) => { const v = r.clone().multiplyScalar(k); v.y += M.skel.offset[0].y - S.skel.offset[0].y * k; return v; };
const cuts = {};
if (STYLE) for (const l of fs.readFileSync(path.join(STYLE, 'Frame_Cuts.csv'), 'utf8').trim().split(/\r?\n/).slice(1)) {
  const c = l.split(','); ['BR', 'BW', 'FR', 'FW', 'ID', 'SR', 'SW'].forEach((m, i) => { cuts[`${c[0]}_${m}`] = [+c[1 + i * 2], +c[2 + i * 2]]; });
}
const styleFile = f => [path.join(STYLE, f), path.join(STYLE, f.split('_')[0], f)].find(p => fs.existsSync(p));
const memo = new Map(), once = (k, f) => { if (!memo.has(k)) memo.set(k, f()); return memo.get(k); };
const stride = (style, move, n) => once(`${style}_${move}`, () => {
  const t = openTake(styleFile(`${style}_${move}.bvh`), 'style', S, cuts[`${style}_${move}`]), A = analyse(skel, t.poses, t.dt, B);
  const c = strideCandidates(A, t.dt, move === 'FR' ? { min: .4, max: 1.2 } : {})[0]; if (!c) throw new Error(`no stride in ${style}_${move}`);
  return closeLoop(t.poses, A, c, n);
});
const still = (kind, file, from, to, cut, { min, max } = {}) => {
  const t = openTake(file, kind, S, cut), poses = to ? t.poses.slice(Math.round(from / t.dt), Math.round(to / t.dt)) : t.poses, A = analyse(skel, poses, t.dt, B);
  const c = stillCandidates(A, t.dt, { trim: kind === 'cmu' ? .05 : 1, ...(min ? { min } : {}), ...(max ? { max } : {}), step: poses.length > 1800 ? 12 : 6 })[0]; if (!c) throw new Error(`no loop in ${file}`);
  return closeLoop(poses, A, c, Math.round(c.T * 15));
};
function finish(name, clip, { sway, look, pocket, ...meta } = {}) {
  Object.assign(clip, { name, meta }); if (meta.kind === 'stand') { upright(skel, clip, B); if (!meta.steps) hipWidth(skel, clip, B); if (sway !== undefined) shiftWeight(skel, clip, B, { from: sway, look }); } flatFeet(skel, clip, B); toFloor(skel, clip, B);
  const on = contacts(skel, clip, B, clip.stride ? {} : { slow: meta.kind === 'sit' || !meta.steps ? 99 : .22 }), a = measure(skel, clip, B, on), r = lockFeet(skel, clip, B, on, clip.open ? 5 : clip.stride ? 3 : 4), b = measure(skel, clip, B, on);
  if (meta.hold === 'screen') clip.frames.forEach(p => holdScreen(S, p));
  if (pocket) clip.frames.forEach(p => pocketHands(S, p));
  // the same angles on the man's proportions
  const k = M.leg / leg, man = { ...clip, stride: clip.stride * k, frames: clip.frames.map(p => ({ root: manRoot(p.root, k), q: p.q })) }, m = measure(M.skel, man, M.B, on);
  const cm = v => (v * 100).toFixed(1).padStart(5);
  console.log(name.padEnd(13), `${clip.T.toFixed(2)}s`, `${(clip.stride / clip.T || 0).toFixed(2)} m/s`, '| slide raw', cm(a.slide), 'locked', cm(b.slide), 'man', cm(m.slide), '| sink', cm(b.sink), cm(m.sink), '| float', cm(b.float), cm(m.float), '| seam', b.seam.toFixed(2), '| drop', cm(r.drop), 'miss', cm(r.miss));
  return Object.assign(clip, { q: { slide: b.slide, man: m.slide, sink: b.sink, seam: b.seam } });
}
const clips = [];
const base = (file, move, n, cut) => once(file, () => {
  const t = openTake(path.join(CMU, `${file}.bvh`), 'cmu', S), A = analyse(skel, t.poses, t.dt, B);
  if (cut) { // short takes: a stride between two right steps, mirrored so that it starts on the left like the others
    const [i, j] = cut, a = A.W[i].P[0], b = A.W[j].P[0], T = (j - i) * t.dt, l = closeLoop(t.poses, A, { i, j, T, v: Math.hypot(b.x - a.x, b.z - a.z) / T }, n);
    return { ...l, frames: l.frames.map(p => mirrorPose(skel, p)) };
  }
  const c = strideCandidates(A, t.dt, move === 'FR' ? { min: .4, max: 1.1, trim: 0 } : { trim: .1 })[0];
  if (!c) throw new Error(`no stride in ${file}`); return closeLoop(t.poses, A, c, n);
});
const ARM = skel.names.map(n => /^(Shoulder|UpperArm|LowerArm|Wrist)/.test(n)), one = new Quaternion();
for (const [list, n] of [[WALKS, 32], [RUNS, 24]]) for (const w of list) {
  const b = base(w.base, w.move, n, w.rightSteps), c = { T: b.T, stride: b.stride, frames: b.frames.map(p => ({ root: p.root.clone(), q: p.q.map(q => q.clone()) })) };
  for (const [style, v] of Object.entries(STYLE ? w.add : {})) {
    const N = stride('Neutral', w.move, n), s = stride(style, w.move, n), part = (a, b, lo) => Math.max(lo, 1 + (a / b - 1) * v);
    c.T *= part(s.T, N.T, .7); c.stride *= part(s.stride, N.stride, .6);
    c.frames.forEach((p, i) => {
      p.root.add(s.frames[i].root.clone().sub(N.frames[i].root).multiplyScalar(v));
      p.q.forEach((q, m) => { if ((w.arms && ARM[m]) || (w.arms === 'head' && /Neck|Head/.test(skel.names[m]))) q.copy(s.frames[i].q[m]); else q.multiply(one.clone().slerp(N.frames[i].q[m].clone().invert().multiply(s.frames[i].q[m]), v)).normalize(); });
    });
  }
  clips.push(finish(w.name, c, { kind: w.move === 'FR' ? 'run' : 'walk', ...(w.hold ? { hold: w.hold } : {}), ...(w.grip ? { grip: w.grip } : {}), pocket: w.pocket }));
}
const quiet = {};
for (const [at, s] of STILLS.entries()) {
  if (s.style && !STYLE) continue;
  const f = s.cmu ? path.join(CMU, `${s.cmu}.bvh`) : styleFile(`${s.style}_ID.bvh`);
  const { min, max, ease, turns, hold, steps, grip, pocket, look } = s.meta || {}, sits = /^sit/.test(s.name), c = s.cmu ? still('cmu', f, s.from, s.to, null, { min, max }) : still('style', f, 0, 0, cuts[`${s.style}_ID`]);
  if (ease) c.frames.forEach(p => easePose(skel, p, quiet[sits ? 'sit' : 'stand'], ease));
  if (turns) c.frames.forEach((p, k) => oneHand(S, p, quiet.stand, k / c.frames.length));
  const d = finish(s.name, c, { kind: sits ? 'sit' : 'stand', ...(hold ? { hold } : {}), ...(grip ? { grip } : {}), ...(steps ? { steps } : {}), pocket, look, sway: s.style ? at * .37 % 1 : undefined }); clips.push(d);
  quiet[s.name] = d.frames[0];
}
for (const o of ONCE) {
  const t = openTake(path.join(CMU, `${o.cmu}.bvh`), 'cmu', S), A = analyse(skel, t.poses, t.dt, B);
  clips.push(finish(o.name, openClip(t.poses, A, o.cut[0], Math.min(o.cut[1], t.poses.length - 1), t.dt), { kind: 'once', steps: 1 }));
}
// finger poses, bent from the shape the hands were modelled in, which is already a little curled
const hands = handPoses(S.hands, {
  relaxed: { finger: [16, 26, 16], close: 32, thumb: [0, 8, 12], scale: { Index: .6, Middle: .9, Ring: 1.2, Pinky: 1.3 } },
  phone: { finger: [22, 28, 16], thumb: [10, 12, 8] }, fist: { finger: [55, 65, 45], thumb: [15, 22, 22] },
});
const bin = packMotion({ version: 1, bones: skel.names, hands, credit: '100STYLE (Mason, Starke, Komura, CC BY 4.0); CMU Graphics Lab Motion Capture Database' }, clips, leg, skel.offset[0].y);
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, bin);
const worst = k => Math.max(...clips.map(c => c.q[k]));
console.log(`${clips.length} clips, ${(bin.length / 1024).toFixed(0)} KB, ${(zlib.gzipSync(bin, { level: 9 }).length / 1024).toFixed(0)} KB gzip; worst slide ${(worst('slide') * 100).toFixed(2)} cm, on the man ${(worst('man') * 100).toFixed(2)} cm`);
