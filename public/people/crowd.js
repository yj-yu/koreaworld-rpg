// Walks for the far crowd: each clip is baked once per shared body, the first time somebody far away uses it. The table starts with
// `first` rows and doubles when it is full. Baking takes a millisecond or more, so a new walk is made a few rows a frame (soon, work)
// and somebody who walks or stands does so plainly until theirs is ready. Only new rows go to the graphics card.
import { createBody } from './pose.js';
import { dataTexture } from './batch.js';
import { FAR_BONES } from './parts-layout.js';

const half = (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return x => { f[0] = x; const b = u[0], s = b >>> 16 & 0x8000, e = (b >>> 23 & 255) - 112, m = b & 0x7fffff; if (e <= 0) return e < -10 ? s : s | ((m | 0x800000) >> (14 - e)); return e >= 31 ? s | 0x7bff : s | e << 10 | m >> 13; }; })();

// The hollow of the right hand, seen from its wrist: where a handle is held (props.js, grip).
export function gripOf(bones) {
  const at = n => bones.find(b => b.name === n), w = at('Wrist.R'), sub = (a, b) => a.map((x, i) => x - b[i]), f = sub(at('Middle2.R').bindP, w.bindP), a = sub(at('Index2.R').bindP, at('Pinky2.R').bindP), n = [a[1] * f[2] - a[2] * f[1], a[2] * f[0] - a[0] * f[2], a[0] * f[1] - a[1] * f[0]], l = .03 / Math.hypot(...n), v = f.map((x, i) => x * .98 + n[i] * l), [x, y, z, q] = w.bindQ;
  const t = [2 * (z * v[1] - y * v[2]), 2 * (x * v[2] - z * v[0]), 2 * (y * v[0] - x * v[1])]; return [v[0] + q * t[0] + (z * t[1] - y * t[2]), v[1] + q * t[1] + (x * t[2] - z * t[0]), v[2] + q * t[2] + (y * t[0] - x * t[1])]; // turned back by the wrist's own rest
}
const wrist = { elements: new Float32Array(12), set(...e) { this.elements.set(e.slice(0, 12)); return this; } };
export function handAt(body, palm) { const m = body.joint('Wrist.R', wrist).elements; return [0, 4, 8].map(r => m[r] * palm[0] + m[r + 1] * palm[1] + m[r + 2] * palm[2] + m[r + 3]); }

export function createWalks({ THREE, bank, rigs, rows = 4096, first = rows / 8 }) {
  const W = FAR_BONES * 3; let data = new Uint16Array(W * 4 * first);
  const texture = dataTexture(THREE, data, W, first, { type: 1016 }), bodies = rigs.map(r => createBody(THREE, bank, { ...r, skirt: .08 })), made = new Map(), jobs = new Map(), line = new Float32Array(W * 4); let next = 0, sent = 0;
  texture.onUpdate = () => { sent = texture.image.height; };
  // steps, 24 a stride and four a second for slow standing; the last row repeats the first. Standing with an act on it gets one a
  // second, because walkers.js bakes that for every rig at the start: mixed between such rows no joint of the plain stand is a
  // centimetre from the recording (measured on the four rigs of tests/fixtures), half a pixel where a far walker is largest.
  const count = (c, act) => (c.stride ? 24 : c.once ? Math.ceil(c.T * 12) : Math.max(8, Math.ceil(c.T * (act ? 1 : 4))));
  // knees: how far apart a seated person's clothes let them be. It only matters for sitting.
  const others = new Map(), body = (rig, knees, seats = {}) => { const key = `${rig} ${knees} ${JSON.stringify(seats)}`; if (!others.has(key)) others.set(key, createBody(THREE, bank, { ...rigs[rig], skirt: .08, knees, seats })); return others.get(key); }, folds = new Map();
  // act: something the body does on top of the clip, { key, pose(rig, body) }. Then the entry also keeps where the hollow of the
  // right hand is in every row, for the thing in it.
  const label = (rig, name, knees, act) => rig + name + (knees < 9 ? knees : '') + (act ? '+' + act.key : '');
  const kneesOf = (name, knees) => (bank.clips.get(name)?.kind === 'sit' ? knees : 9), clipOf = name => bank.clips.get(name) || bank.clips.get('stand');
  // full: the nearest thing there is, and nobody glides along standing
  const nearest = (rig, name, c) => made.get(rig + name) || made.get(rig + (c.stride ? 'plain' : 'stand')) || made.get(rig + 'stand') || made.values().next().value;
  function open(rig, name, knees, act, key) {
    const c = clipOf(name), n = count(c, act); if (next + n + 1 > rows) return null;
    if (next + n + 1 > texture.image.height) { const h = Math.min(rows, Math.max(next + n + 1, texture.image.height * 2)), d = new Uint16Array(W * 4 * h); d.set(data); data = d; texture.dispose(); texture.image = { data, width: W, height: h }; whole(); } // the same texture, made anew at its next use
    const e = { row: next, n, once: !!c.once, clip: c, step: c.stride * rigs[rig].leg, grip: act && new Float32Array((n + 1) * 3) }; next += n + 1;
    return { key, e, act, rig, b: knees < 9 ? body(rig, knees) : bodies[rig], palm: act && gripOf(rigs[rig].bones), k: 0 };
  }
  // bakes up to `most` rows of a walk; what is left of `most`
  function go(j, most) {
    const { e, b, act } = j, { clip: c, n } = e, from = j.k;
    for (; j.k <= n && most > 0; j.k++, most--) { const k = j.k; b.play(c, c.once ? k / n : k % n / n); act?.pose(j.rig, b); b.settle(); b.world(); if (act) e.grip.set(handAt(b, j.palm), k * 3); b.writeFar(line, 0); const o = (e.row + k) * W * 4; for (let i = 0; i < line.length; i++) data[o + i] = half(line[i]); }
    // three sends only the ranges it is given, so a table the card does not have yet must have none
    if (first < rows && sent === texture.image.height) for (let k = from; k < j.k; k++) texture.addUpdateRange((e.row + k) * W * 4, W * 4);
    texture.needsUpdate = true; if (j.k > n) { made.set(j.key, e); jobs.delete(j.key); } return most;
  }
  function whole() { sent = 0; texture.clearUpdateRanges(); texture.needsUpdate = true; }
  function bake(rig, name, knees = 9, act = null) {
    knees = kneesOf(name, knees); const key = label(rig, name, knees, act), e = made.get(key); if (e) return e;
    const j = jobs.get(key) || open(rig, name, knees, act, key); if (!j) return nearest(rig, name, clipOf(name)); go(j, Infinity); return j.e;
  }
  // the walk if it is there. Otherwise it is asked for, and the answer is null, or the plain way of moving with `now`
  function soon(rig, name, act = null, now = true) {
    const key = label(rig, name, 9, act), e = made.get(key); if (e) return e; const c = clipOf(name), plain = c.stride ? 'plain' : 'stand';
    if (name === plain || c.holds || c.once || c.kind === 'run' || !c.stride && !/^(stand|wait)/.test(name)) return bake(rig, name, 9, act);
    if (!jobs.has(key)) { const j = open(rig, name, 9, act, key); if (!j) return nearest(rig, name, c); jobs.set(key, j); } return now ? bake(rig, plain, 9, act) : null;
  }
  // once a frame
  function work(most = 8) { for (const j of jobs.values()) { most = go(j, most); if (most <= 0) break; } }
  // which sitting shape of somebody's clothes fits a clip, '' for none
  function fold({ rig, seats, knees }, name) {
    name = low(name);
    const c = bank.clips.get(name); if (c?.kind !== 'sit' || !seats || !Object.keys(seats).length) return ''; const key = `${rig} ${name} ${knees} ${JSON.stringify(seats)}`; if (folds.has(key)) return folds.get(key);
    const b = body(rig, knees, seats); b.play(c, 0); const pose = b.settle(); folds.set(key, pose); return pose;
  }
  // asked for everybody far away on every frame, so the entries are also kept by body and clip
  // a long recording is only for people close by: from afar its short stand-in
  const low = name => bank.clips.get(name)?.far || name;
  const known = rigs.map(() => new Map()), entry = (rig, name, knees = 9) => { name = low(name); if (knees < 9) return bake(rig, name, knees); const m = known[rig]; let e = m.get(name); if (!e) { e = soon(rig, name); if (made.has(label(rig, name, 9))) m.set(name, e); } return e; };
  const has = (rig, name, act) => made.has(label(rig, name, 9, act));
  return { texture, bake, soon, work, whole, has, fold, bodies, rigs, get used() { return next; }, get waiting() { return jobs.size; },
    // two neighbouring rows and the mix between them
    at(rig, clip, phase, out, o, knees) { const e = entry(rig, clip, knees), f = (e.once ? Math.min(.99999, Math.max(0, phase)) : phase - Math.floor(phase)) * e.n, a = Math.floor(f); out[o] = e.row + a + Math.min(.999, f - a); out[o + 1] = e.row + a + 1; } };
}
