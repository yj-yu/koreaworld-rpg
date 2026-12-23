#!/usr/bin/env node
// Spots of the Hangang park fittings drawn by public/nature/han-park.js.
// Source: the waterline and revetment width of public/data/han-bank.bin, the paths, roads and buildings of the chunks (OpenStreetMap,
//   ODbL), the bench, pergola and kiosk spots of public/data/hanriver-parks.json (kept clear).
// Estimates, not a survey: the west and east end of each park (PARKS), every spot and spacing. The spots follow what the parks look like:
//   rescue gear at the top of the bank, signs beside the paths, seats on the lawn facing the river.
// The two gate spots with a name of their own (뚝섬나들목, 망원 한강공원입구) come from public/data/seoul-intersections-raw.json.
// Output: public/data/nature/han-park.json { parks: [[name, x, z]], spots: [[kind, park, x*10, z*10, yaw*100, seed, a, b]] }
//   kinds: 0 lifebuoy, 1 deep water sign, 2 cycle sign, 3 direction post, 4 park pillar, 5 lounger pair, 6 swing, 7 deck, 8 delivery board, 9 cycle rack
//   a of a delivery board: its number in the park. a, b of a direction post: next park down and up the river (index), yaw looks along the path towards a.
// Usage: node scripts/nature/han-park.mjs
import fs from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../../src/chunk-format.js';
import { decodeBanks } from '../../public/hanriver/banks.js';
import { hash } from '../../public/nature/kit.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), CH = path.join(ROOT, 'public/chunks'), { hypot, floor, round, min, max, atan2, abs } = Math;
const buf = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, J = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const O = J('public/chunks/manifest.json').origin, xz = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
// name, bank (land lies: 1 south, -1 north), west, east, gate [lat, lon] or null. West to east = up the river.
const PARKS = [
  ['강서', 1, 126.806, 126.834], ['난지', -1, 126.860, 126.887], ['양화', 1, 126.880, 126.911], ['망원', -1, 126.889, 126.911, [37.556119, 126.898973]], ['여의도', 1, 126.9135, 126.950],
  ['이촌', -1, 126.946, 126.990], ['반포', 1, 126.983, 127.0055], ['잠원', 1, 127.0065, 127.030], ['뚝섬', -1, 127.044, 127.082, [37.531077, 127.067013]], ['잠실', 1, 127.067, 127.103], ['광나루', 1, 127.106, 127.135],
];
const ZONES = ['여의도', '반포', '뚝섬']; // parks with a 배달존 (their number and spots here are estimates)
const ISLES = [[126.918, 126.936, 37.5352, 37.543], [126.8935, 126.906, 37.541, 37.5455], [126.953, 126.963, 37.5155, 37.5195]]; // Bamseom, Seonyudo, Nodeul
const isle = (x, z) => { const lo = O.lon + x / O.kx, la = O.lat - z / O.kz; return ISLES.some(b => lo > b[0] && lo < b[1] && la > b[2] && la < b[3]); };

const G = new Map(), ways = new Map(), put = (s, m) => { for (let i = floor((min(s[0], s[2]) - m) / 25); i <= floor((max(s[0], s[2]) + m) / 25); i++) for (let j = floor((min(s[1], s[3]) - m) / 25); j <= floor((max(s[1], s[3]) + m) / 25); j++) { const k = i + ',' + j; (G.get(k) || G.set(k, []).get(k)).push(s); } };
const chunks = new Set();
function loadAt(x, z) {
  for (let i = floor((x - 160) / 500); i <= floor((x + 160) / 500); i++) for (let j = floor((z - 160) / 500); j <= floor((z + 160) / 500); j++) {
    const k = i + '_' + j; if (chunks.has(k)) continue; chunks.add(k); const f = path.join(CH, `c_${k}.bin`); if (!fs.existsSync(f)) continue;
    const d = decodeChunk(buf(f));
    for (const r of d.roads) { if (r.c < 8) for (let q = 2; q < r.pts.length; q += 2) put([r.pts[q - 2], r.pts[q - 1], r.pts[q], r.pts[q + 1], r.w / 2, 0], 16); if ((r.c === 6 || r.c === 7) && r.w < 4 && !(r.flags & 2)) ways.set(r.pts.slice(0, 4).join(), r.pts); }
    for (const { pts: p } of d.buildings) for (let a = 0, b = p.length - 2; a < p.length; b = a, a += 2) put([p[b], p[b + 1], p[a], p[a + 1], 0, 1], 16);
  }
}
const clear = (x, z, kind) => { let best = 14; for (const [ax, az, bx, bz, hw, k] of G.get(floor(x / 25) + ',' + floor(z / 25)) || []) { if (k !== kind) continue; const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); best = min(best, hypot(x - ax - dx * t, z - az - dz * t) - hw); } return best; };

const taken = J('public/data/hanriver-parks.json').flatMap(p => [...p.r, ...p.g, ...p.k].map(([la, lo]) => [...xz(la, lo), 4])), spots = [], parks = [], count = {};
const open = (x, z, r, road = .4) => clear(x, z, 0) > r + road && clear(x, z, 1) > r + 1 && !taken.some(t => hypot(t[0] - x, t[1] - z) < t[2] + r + 1);
const add = (kind, p, x, z, yaw, r, a = 0, b = 0) => { taken.push([x, z, r]); count[kind] = (count[kind] || 0) + 1; spots.push([kind, p, round(x * 10), round(z * 10), round(atan2(Math.sin(yaw), Math.cos(yaw)) * 100), floor(hash(round(x), round(z), kind) * 1000), a, b]); };

const runs = decodeBanks(buf(path.join(ROOT, 'public/data/han-bank.bin'))), banks = PARKS.map(([, side, w, e]) => {
  const st = [], a = xz(0, w)[0], b = xz(0, e)[0];
  for (const r of runs) { if (r.n < 60) continue; for (let i = 3; i < r.n - 3; i++) if (r.x[i] > a && r.x[i] < b && r.nz[i] * side > .25 && !isle(r.x[i], r.z[i])) st.push({ x: r.x[i], z: r.z[i], w: r.w[i], nx: r.nx[i], nz: r.nz[i], kind: r.kind[i], i, r }); }
  return st;
});
banks.forEach((st, p) => { for (const s of st) loadAt(s.x, s.z); const m = st.slice().sort((a, b) => a.x - b.x)[st.length >> 1]; parks.push([PARKS[p][0], round(m.x), round(m.z)]); });

// next park on the same bank, down (west) and up (east) the river
const next = (p, d) => { for (let q = p + d; q >= 0 && q < PARKS.length; q += d) if (PARKS[q][1] === PARKS[p][1]) return q; return -1; };
banks.forEach((st, p) => {
  let last = -99, lr = null, n = 0;
  for (const s of st) { // rescue gear, about every 110 m of bank
    if (s.r === lr && s.i - last < 20) continue; 
    let d = s.w ? s.w + 1.1 : 3; while (d < 15 && !open(s.x + s.nx * d, s.z + s.nz * d, .5)) d += s.w ? 99 : .5; if (d > 15) continue; // no revetment: the first room behind the waterline
    const x = s.x + s.nx * d, z = s.z + s.nz * d;
    last = s.i + floor(hash(s.i, p) * 5); lr = s.r; n++;
    add(0, p, x, z, atan2(s.nx, s.nz), 1);
    if (n % 2) continue; // a warning sign 9 to 17 m further on
    const o = s.i + 2 + floor(hash(s.i, p, 3) * 2), q = st.find(t => t.r === s.r && t.i === o); if (!q?.w) continue;
    const X = q.x + q.nx * (q.w + .7), Z = q.z + q.nz * (q.w + .7); if (open(X, Z, .4)) add(1, p, X, Z, atan2(q.nx, q.nz) + (hash(s.i, 9) - .5) * .5, .7);
  }
  // samples along the paths with the distance to the water
  const grid = new Map(); for (const s of st) { const k = floor(s.x / 150) + ',' + floor(s.z / 150); (grid.get(k) || grid.set(k, []).get(k)).push(s); }
  const water = (x, z) => { let b = null, bd = 150; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of grid.get((floor(x / 150) + i) + ',' + (floor(z / 150) + j)) || []) { const d = hypot(s.x - x, s.z - z); if (d < bd) { bd = d; b = s; } } return b && { s: b, d: bd }; };
  const P = [];
  for (const w of [...ways.values()].sort((a, b) => a[0] - b[0] || a[1] - b[1])) for (let i = 2, c = 0; i < w.length; i += 2) { const dx = w[i] - w[i - 2], dz = w[i + 1] - w[i - 1], l = hypot(dx, dz); for (; c < l; c += 9) { const x = w[i - 2] + dx / l * c, z = w[i - 1] + dz / l * c, q = water(x, z); if (q) P.push({ x, z, tx: dx / l, tz: dz / l, ...q }); } c -= l; }
  const far = (kind, x, z, r) => !spots.some(s => s[0] === kind && hypot(s[2] / 10 - x, s[3] / 10 - z) < r);
  const side = (q, off) => [1, -1].map(k => [q.x - q.tz * off * k, q.z + q.tx * off * k]); // both edges of a path
  const down = next(p, -1), up = next(p, 1);
  const beside = (kind, r, gap, off, fn) => { let c = 0; for (const q of P) for (const [x, z] of side(q, off)) if (far(kind, x, z, gap) && [2, 3, 4].every(k => far(k, x, z, 30)) && open(x, z, r, .15)) { fn(q, x, z); c++; break; } return c; };
  // pillar: at the named gate, else at the path nearest to the middle of the park and far from the water
  const KP = J('public/data/hanriver-parks.json').find(k => k.name === PARKS[p][0] + ' 한강공원'), [mx, mz] = KP ? xz(...KP.c) : parks[p].slice(1), g = PARKS[p][4] && xz(...PARKS[p][4]), H = P.slice().sort((a, b) => (g ? hypot(a.x - g[0], a.z - g[1]) - hypot(b.x - g[0], b.z - g[1]) : hypot(a.x - mx, a.z - mz) - a.d * 2 - hypot(b.x - mx, b.z - mz) + b.d * 2));
  let pil = 0; for (const q of H) { if (pil >= 3) break; for (const [x, z] of side(q, 2.4)) if (far(4, x, z, 420) && open(x, z, .7)) { add(4, p, x, z, atan2(q.tx, q.tz), 2); pil++; break; } }
  beside(3, .4, 520, 2.1, (q, x, z) => { const s = q.tx < 0 ? 1 : -1; add(3, p, x, z, atan2(q.tx * s, q.tz * s), 1.2, down, up); });
  beside(2, .4, 210, 1.95, (q, x, z) => { const s = hash(round(x), round(z)) < .5 ? 1 : -1; add(2, p, x, z, atan2(q.tx * s, q.tz * s), 1); });
  const lawn = []; for (const s of st) if (s.i % 4 === 0) for (let d = 16; d < 72; d += 7) lawn.push({ x: s.x + s.nx * d, z: s.z + s.nz * d, tx: s.nz, tz: -s.nx, d });
  // seats on the lawn, looking at the water. [kind, radius, gap to the next one, at most, distance to the water]
  for (const [kind, r, gap, most0, d0, d1] of [[6, 1.9, 200, 6, 14, 75], [7, 2.4, 260, 5, 16, 90], [5, 1.8, 110, 12, 11, 55], [8, 1.2, 700, 2, 25, 150], [9, 1.6, 420, 4, 15, 150]]) {
    const most = kind === 8 && !ZONES.includes(PARKS[p][0]) ? 0 : most0; let c = 0; const Q = (kind < 8 ? [...P, ...lawn] : P).filter(q => q.d < 150).sort((a, b) => hypot(a.x - mx, a.z - mz) - hypot(b.x - mx, b.z - mz));
    for (const q of Q) { if (c >= most) break; for (const [x, z] of side(q, kind > 7 ? kind === 9 ? 4.3 : 3.3 : 2.6 + r + hash(round(q.x), round(q.z), kind) * 3)) {
      const v = water(x, z); if (!v || v.d < max(d0, v.s.w + 3 + r) || v.d > d1 || !far(kind, x, z, gap) || !open(x, z, r, .5)) continue;
      const yaw = kind > 7 ? atan2(q.x - x, q.z - z) : atan2(-v.s.nx, -v.s.nz) + (hash(round(x), round(z), 7) - .5) * .3; add(kind, p, x, z, yaw, r + 1, c + 1); c++; break;
    } }
  }
});
const out = JSON.stringify({ version: 1, estimated: true, source: 'scripts/nature/han-park.mjs: spots estimated from han-bank.bin and the paths, roads and buildings of the chunks (OpenStreetMap contributors, ODbL)', parks, spots });
fs.mkdirSync(path.join(ROOT, 'public/data/nature'), { recursive: true }); fs.writeFileSync(path.join(ROOT, 'public/data/nature/han-park.json'), out);
for (let k = 0; k < 10; k++) console.log(k, parks.map((p, i) => p[0] + spots.filter(s => s[0] === k && s[1] === i).length).join(' '));
console.log(out.length, 'bytes', count, parks.map((p, i) => p[0] + ' ' + banks[i].length + '/' + spots.filter(s => s[1] === i).length).join(', '));
