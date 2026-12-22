// node scripts/rider/pack.mjs <dense.bin> : cuts the dense figure of dress.py to its two versions and writes scripts/lib/fleet-bake/rider.bin
// Points keep the normal and the shade of the dense mesh, so creases that lost their triangles still show.
import fs from 'node:fs';
import zlib from 'node:zlib';
import { simplify, outside } from '../lib/fleet-bake/lighten.js';

const b = fs.readFileSync(process.argv[2]), n = b.readUInt32LE(0), F = (at, k) => new Float32Array(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + k * 4));
const P = F(4, n * 9), N = F(4 + n * 36, n * 9), S = F(4 + n * 72, n * 3), C = b.subarray(4 + n * 84, 4 + n * 85);
// groups of parts, and the triangles each may use: near, far. Parts: see dress.py
const groups = [[[1, 10, 11], 2550, 350], [[2], 1550, 260], [[3, 6, 7, 12], 1600, 190], [[4], 850, 100], [[8, 9], 520, 80], [[5], 40, 0]];
const drop = { 0: [], 1: [11, 12] }; // too small for the far version
const seen = outside(P, .003);
// The waist under the jacket goes first. Everything else is thinned whole, holes would keep their ragged edges, and what stays hidden is dropped at the end.
for (let t = 0; t < n; t++) if (C[t] !== 2 || P[t * 9 + 1] < .86) seen[t] = 1;
function level(l) {
  const out = { p: [], n: [], s: [], m: [] };
  for (const [parts, ...most] of groups) {
    if (!most[l]) continue;
    const T = []; for (let t = 0; t < n; t++) if (seen[t] && parts.includes(C[t]) && !(l && drop[1].includes(C[t]))) T.push(t);
    const pick = (a, k) => T.flatMap(t => Array.from(a.subarray(t * k, t * k + k)));
    const Q = 16 /* simplify() rounds to half a millimetre, too coarse for the seals of the helmet */, mesh = { p: pick(P, 9).map(x => x * Q), n: pick(N, 9), s: pick(S, 3), m: T.map(t => l && C[t] === 7 ? 6 : C[t]) }; mesh.c = mesh.p.map(() => .5);
    let e = l ? .016 : .002, r; const hard = parts.includes(3);
    do { r = simplify(mesh, e * Q, { normal: Q * (l ? .012 : hard ? .02 : .014), color: Q * (l ? .01 : .02), keep: !l, prune: true }); e *= 1.06; } while (r.m.length > most[l] && e < .06); r.p = r.p.map(x => x / Q);
    console.log(l ? 'far ' : 'near', parts.join(), T.length, '->', r.m.length, 'error', (e / 1.06 * 1000).toFixed(1), 'mm');
    for (const k of ['p', 'n', 's', 'm']) for (const v of r[k]) out[k].push(v);
  }
  { const see = outside(out.p, .003), pick = (a, k) => a.filter((_, i) => see[i / k | 0]); for (const [k, w] of [['p', 9], ['n', 9], ['s', 3], ['m', 1]]) out[k] = pick(out[k], w); }
  const ids = new Map(), V = [], I = [];
  for (let i = 0; i < out.p.length / 3; i++) {
    const v = [...out.p.slice(i * 3, i * 3 + 3).map(x => Math.round(x * 2000)), ...out.n.slice(i * 3, i * 3 + 3).map(x => Math.round(x * 127)), Math.round(out.s[i] * 255)], k = v.join();
    if (!ids.has(k)) { ids.set(k, V.length); V.push(v); } I.push(ids.get(k));
  }
  const head = Buffer.alloc(8); head.writeUInt32LE(V.length, 0); head.writeUInt32LE(out.m.length, 4);
  // columns, each as differences: neighbours are alike
  const col = (a, T) => { const d = new T(a.length); let was = 0; a.forEach((x, i) => { d[i] = x - was; was = x; }); return Buffer.from(d.buffer); };
  const bytes = [head, ...[0, 1, 2].map(k => col(V.map(v => v[k]), Int16Array)), ...[3, 4, 5].map(k => Buffer.from(Int8Array.from(V, v => v[k]).buffer)), Buffer.from(V.map(v => v[6])), col(I, Int16Array), Buffer.from(out.m)];
  console.log(l ? 'far ' : 'near', out.m.length, 'triangles', V.length, 'points'); return Buffer.concat(bytes);
}
const file = new URL('../lib/fleet-bake/rider.bin', import.meta.url), data = zlib.deflateRawSync(Buffer.concat([level(0), level(1)]), { level: 9 });
fs.writeFileSync(file, data); console.log('rider.bin', data.length);
