// Turns the built library (library.py) into what the game downloads:
//   node scripts/people/ship.mjs <library folder> <output folder>
//   node scripts/people/ship.mjs <library folder> <output folder> coat-f coat-m     only these pieces, into a set that is there already
// Full packs keep every value and only get shorter. small/ holds light packs and pictures for everybody further away than 8 m,
// so a street appears after a few hundred kilobytes. list.json says what exists and carries the version of the whole set.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { readPack, writePack } from './kpl.mjs';
import { createParts, SHELLS } from '../../public/people/parts.js';
import { follow } from '../../public/people/shape.js';
import { openPack } from '../../public/people/pack.js';

const [from, to, ...only] = process.argv.slice(2); if (!from || !to || path.resolve(from) === path.resolve(to)) { console.error('usage: node scripts/people/ship.mjs <library folder> <output folder>'); process.exit(1); }
const SMALL = { cloth: 256, skin: 512, strand: 256, marks: 512, close: 512, hairline: 512 }, STRIPS = 280, RUNGS = 5;
fs.mkdirSync(path.join(to, 'small'), { recursive: true });
const get = (p, n) => p.arrays.find(a => a.name === n), rowsOf = (a, pick, name = a.name) => { const w = a.shape.slice(1).reduce((x, y) => x * y, 1), v = new a.v.constructor(pick.length * w); pick.forEach((r, i) => { for (let c = 0; c < w; c++) v[i * w + c] = a.v[r * w + c]; }); return { ...a, name, shape: [pick.length, ...a.shape.slice(1)], v }; };
const u2 = (name, list, cols) => ({ name, type: 'u2', shape: [list.length / cols, cols], v: Uint16Array.from(list) });
const files = {}, note = (name, b) => { fs.writeFileSync(path.join(to, name), b); files[name] = [b.length, createHash('sha256').update(b).digest('hex')]; };

// the four body points a point hangs on, in rising order: the same sum, and neighbours look more alike
function tidy(p) {
  const t = get(p, 'tie')?.v, w = get(p, 'tieWeight')?.v; if (!t) return;
  for (let i = 0; i < t.length; i += 4) { const o = [0, 1, 2, 3].sort((a, b) => t[i + a] - t[i + b] || a - b), T = o.map(k => t[i + k]), W = o.map(k => w[i + k]); t.set(T, i); w.set(W, i); }
}

// ---- cloth further away: the pack's own coarsest step (a tenth of the triangles) with only the points it uses
function smallPiece(p) {
  const lod = get(p, 'lod2'), n = get(p, 'position').shape[0], map = new Int32Array(n).fill(-1), pick = []; for (const i of lod.v) if (map[i] < 0) { map[i] = pick.length; pick.push(i); }
  const weld = get(p, 'weld').v, first = new Map(); pick.forEach((i, k) => { if (!first.has(weld[i])) first.set(weld[i], k); });
  // folds: a point left over speaks for all the points around it
  const P = get(p, 'position').v, xyz = new Int16Array(P.buffer), fold = { ...get(p, 'fold') }, sum = new Float64Array(pick.length * 4), cloth = i => [xyz[i * 3], xyz[i * 3 + 1], xyz[i * 3 + 2]], kept = pick.map(cloth);
  for (let i = 0; i < n; i++) { const [x, y, z] = cloth(i); let best = 0, near = Infinity; kept.forEach(([a, b, c], k) => { const d = (a - x) ** 2 + (b - y) ** 2 + (c - z) ** 2; if (d < near) { near = d; best = k; } }); for (let c = 0; c < 3; c++) sum[best * 4 + c] += fold.v[i * 3 + c]; sum[best * 4 + 3]++; }
  fold.v = fold.v.slice(); pick.forEach((i, k) => { for (let c = 0; c < 3; c++) if (sum[k * 4 + 3]) fold.v[i * 3 + c] = Math.round(sum[k * 4 + c] / sum[k * 4 + 3]); });
  const arrays = p.arrays.map(a => (a.name === 'fold' ? fold : a)).filter(a => !/^lod/.test(a.name)).map(a => (a.name === 'weld' ? { ...a, shape: [pick.length], v: Uint16Array.from(pick, i => first.get(weld[i])) } : a.shape[0] === n && a.name !== 'hides' && a.name !== 'shade' ? rowsOf(a, pick) : a));
  let low = Infinity; for (let i = 1; i < xyz.length; i += 3) low = Math.min(low, xyz[i]);          // how thick a sole is, also when its lowest point was left out
  return { head: { ...p.head, lods: 1, sole: -low * get(p, 'position').step }, arrays: [...arrays, { ...lod, name: 'lod0', v: Uint16Array.from(lod.v, i => map[i]) }] };
}

// ---- hair further away: the first strands with fewer rungs, exactly those parts.js would pick, and its closed shells ready made
const parts = createParts({ base: '', simplifier: null, pack: null, pixels: null, bank: null });
function smallHair(p, a) {
  const n = a.position.length / 3, unit = parts.unpack, m = { position: a.position, normal: unit(a.normal), uv: Float32Array.from(a.uv), color: a.depth, joints: a.joints, weights: a.weights, slot: new Uint16Array(n), point: Uint32Array.from({ length: n }, (_, i) => i), strand: new Float32Array(n * 4), index: a.lod0 };
  const all = parts.strips(m), list = all.length > STRIPS / .6 ? all.slice(0, STRIPS) : all, pick = [], lod0 = [];
  for (const [first, k] of list) { const r = Math.min(RUNGS, k), b = pick.length; for (let q = 0; q < r; q++) { const i = first + 2 * Math.round(q * (k - 1) / (r - 1)); pick.push(i, i + 1); } for (let q = 0; q < r - 1; q++) { const i = b + 2 * q; lod0.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); } }
  const shells = SHELLS.map(s => parts.shell(m, ...s)), rows = [...pick], extra = []; for (const s of shells) { extra.push(s.index.map(i => i + rows.length)); rows.push(...s.point); }
  const same = p.arrays.filter(x => ['scalp', 'shade', 'swapAt', 'swap'].includes(x.name)), out = p.arrays.filter(x => x.shape[0] === n && !['scalp', 'shade'].includes(x.name)).map(x => rowsOf(x, rows)), o = Object.fromEntries(out.map(x => [x.name, x])); let at = pick.length;
  for (const s of shells) for (let i = 0; i < s.point.length; i++, at++) { // what shell() decided for its own points
    for (let c = 0; c < 3; c++) { o.position.v[at * 3 + c] = Math.round(s.position[i * 3 + c] / o.position.step); o.depth.v[at * 3 + c] = Math.round(s.color[i * 3 + c] / o.depth.step); }
    for (let c = 0; c < 2; c++) o.uv.v[at * 2 + c] = Math.round(s.uv[i * 2 + c] / o.uv.step); o.normal.v.set(fold(s.normal.subarray(i * 3, i * 3 + 3)), at * 2); o.tangent.v.set(fold([0, -1, 0]), at * 2); if (o.sway) o.sway.v[at] = 0;
  }
  return { head: { ...p.head, ...(list.length < all.length ? { whole: all.length } : {}) }, arrays: [...out, ...same, u2('lod0', lod0, 3), ...extra.map((x, i) => u2('shell' + i, x, 3))] };
}
// a direction in two bytes, the reverse of unpack() in people.js
function fold([x, y, z]) { const l = Math.abs(x) + Math.abs(y) + Math.abs(z) || 1; let a = x / l, b = y / l; if (z < 0) [a, b] = [(1 - Math.abs(b)) * (a < 0 ? -1 : 1), (1 - Math.abs(a)) * (b < 0 ? -1 : 1)]; return [Math.round(a * 127) & 255, Math.round(b * 127) & 255]; }

// one pack, away from the others: { [file]: bytes }. swaps: what moves hair to the other body, one file for every style of a sex
async function pack(f, swaps) {
  const b = fs.readFileSync(path.join(from, f)), p = readPack(b), out = {}; tidy(p); let light = null;
  if (p.head.kind === 'piece') light = smallPiece(p); else if (p.head.kind === 'hair') light = smallHair(p, (await openPack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length))).a);
  if (p.head.kind === 'hair' && swaps[p.head.sex] === swapOf(p)) for (const q of [p, light]) { q.arrays = q.arrays.filter(a => !/^swap/.test(a.name)); q.head.with = `swap-${p.head.sex}`; }
  out[f] = writePack(p); if (light) out[`small/${f}`] = writePack(light); return out;
}
const swapOf = p => createHash('sha256').update(Buffer.concat(p.arrays.filter(a => /^swap/.test(a.name)).map(a => Buffer.from(a.v.buffer)))).digest('hex');
if (!isMainThread) { parentPort.on('message', async f => parentPort.postMessage(await pack(f, workerData))); await new Promise(() => {}); }

const names = fs.readdirSync(from).filter(f => !only.length || only.includes(f.replace(/(-[cn])?\.(kpl|webp)$/, ''))).sort(), small = { kpl: [], webp: [] }, swaps = {};
if (only.some(n => !names.includes(n + '.kpl') || /^hair-/.test(n))) throw new Error('a piece is not in the library, or it is hair, whose way to the other body is shared by all styles');
for (const f of names.filter(f => /^hair-.*\.kpl$/.test(f))) { const p = readPack(fs.readFileSync(path.join(from, f))); if (swaps[p.head.sex]) continue; swaps[p.head.sex] = swapOf(p); note(`swap-${p.head.sex}.kpl`, writePack({ head: { kind: 'swap' }, arrays: p.arrays.filter(a => /^swap/.test(a.name)) })); }
const todo = names.filter(f => f.endsWith('.kpl'));
await Promise.all(Array.from({ length: Math.min(os.availableParallelism(), todo.length) }, () => new Promise((ok, no) => {
  const w = new Worker(new URL(import.meta.url), { argv: process.argv.slice(2), workerData: swaps }), next = () => { const f = todo.shift(); if (f) w.postMessage(f); else w.terminate().then(ok); };
  w.on('error', no); w.on('message', o => { for (const k in o) { note(k, Buffer.from(o[k])); if (k.startsWith('small/')) small.kpl.push(k.slice(6, -4)); } next(); }); next();
})));
await Promise.all(names.filter(f => f.endsWith('.webp')).map(async f => {
  const name = f.slice(0, -5), src = fs.readFileSync(path.join(from, f)), size = /-[fm]-[cn]$/.test(name) ? SMALL.cloth : /^skin-[fm]$/.test(name) ? SMALL.skin : SMALL[name]; note(f, src); if (!size) return;
  note(`small/${f}`, await sharp(src).resize(size, null, { kernel: 'mitchell' }).webp({ quality: /-n$/.test(name) ? 90 : 84, alphaQuality: 90, smartSubsample: true, effort: 6 }).toBuffer()); small.webp.push(name);
}));
if (only.length) { // the rest of the set stays as it is
  const old = JSON.parse(fs.readFileSync(path.join(to, 'list.json'))).small; for (const k of ['kpl', 'webp']) small[k] = [...new Set([...old[k], ...small[k]])];
  for (const f of [...fs.readdirSync(to), ...fs.readdirSync(path.join(to, 'small')).map(f => `small/${f}`)]) if (/\.(kpl|webp)$/.test(f) && !files[f]) { const b = fs.readFileSync(path.join(to, f)); files[f] = [b.length, createHash('sha256').update(b).digest('hex')]; }
}
const v = createHash('sha256').update(Object.keys(files).sort().map(k => k + files[k][1]).join('\n')).digest('hex').slice(0, 10), sum = t => Object.entries(files).filter(([k]) => t(k)).reduce((a, [, x]) => a + x[0], 0) / 1048576;
for (const f of [...fs.readdirSync(to), ...fs.readdirSync(path.join(to, 'small')).map(f => `small/${f}`)]) if (/\.(kpl|webp)$/.test(f) && !files[f]) fs.rmSync(path.join(to, f)); // left over from an earlier set
fs.writeFileSync(path.join(to, 'list.json'), JSON.stringify({ v, small: { kpl: small.kpl.sort(), webp: small.webp.sort() } }));
console.log(`people packs ${v}: ${Object.keys(files).length} files, full ${sum(k => !k.startsWith('small/')).toFixed(1)} MB, small ${sum(k => k.startsWith('small/')).toFixed(1)} MB`);
