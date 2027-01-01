#!/usr/bin/env node
/**
 * refit-underpasses.mjs: the underpasses of road-structures.bin (type 8) back on the ground after the terrain moved.
 *
 * build-road-structures.mjs lays them out from raw map data that is not in the repository. This step only needs what is stored: it keeps
 * the plan and gives a passage whose ends left the ground by more than .5 m, or whose cover is too thin, the heights of the same rules:
 * both ends on the ground, stairs at 0.6 or ramps at 0.15 down to the passage. The 나들목 under the Han levee go only as deep as their
 * 2.7 m ceiling and .7 m of cover need; other underpasses 4.6 m under the ground. The covered part (type 9) and the holes in the
 * terrain (type 5) behind each passage follow. Mangwon underpass has a script of its own (fit-mangwon-underpass.mjs).
 * Road underpasses (type 4 between two open cuts, type 3) near the levee go 5.5 m under the ground, grade 6% at most, and their cuts run up
 * to the ground at the far end. The one at Jamsu Bridge belongs to grade-banpo.mjs, Mangwon to its own script.
 * Run after the terrain steps. Usage: node scripts/refit-underpasses.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { hanGround } from './lib/han-ground.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), FILE = path.join(ROOT, 'public/data/road-structures.bin'), CHECK = process.argv.includes('--check');
const { floor, hypot, max, min, round, abs } = Math;
// The ground as the game draws it: by the river it slopes down to the water, up to 7 m below the stored tiles, and the mouths there hung in the air.
const { ground: ht } = hanGround(ROOT);

// read
const b = fs.readFileSync(FILE), items = []; let o = 8;
for (let k = b.readUInt32LE(4); k--;) {
  const it = { type: b[o], w: b[o + 1], P: [], Y: [], nm: '' }, n = b.readUInt16LE(o + 2); o += 4;
  for (let i = 0; i < n; i++, o += 10) { it.P.push([b.readInt32LE(o) / 10, b.readInt32LE(o + 4) / 10]); it.Y.push(b.readInt16LE(o + 8) / 10); }
  items.push(it);
}
for (let k = b.readUInt16LE(o), p = o + 2; k--;) { const l = b[p + 2]; items[b.readUInt16LE(p)].nm = b.toString('utf8', p + 3, p + 3 + l); p += 3 + l; o = p; }
const rest = b.subarray(o); // nothing today, kept as it is

const along = P => { const d = [0]; for (let i = 1; i < P.length; i++) d.push(d[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return d; };
const resample = P => { const out = [P[0]]; for (let i = 1; i < P.length; i++) { const p = P[i - 1], q = P[i], n = max(1, Math.ceil(hypot(q[0] - p[0], q[1] - p[1]))); for (let k = 1; k <= n; k++) out.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); } return out; };
function simp(P, Y, tol) {
  const keep = new Uint8Array(P.length); keep[0] = keep[P.length - 1] = 1;
  const rec = (a, c) => {
    let m = -1, md = tol; const ux = P[c][0] - P[a][0], uz = P[c][1] - P[a][1], L2 = ux * ux + uz * uz;
    for (let i = a + 1; i < c; i++) { const q = L2 ? max(0, min(1, ((P[i][0] - P[a][0]) * ux + (P[i][1] - P[a][1]) * uz) / L2)) : 0, d = hypot(P[a][0] + ux * q - P[i][0], P[a][1] + uz * q - P[i][1], Y[a] + (Y[c] - Y[a]) * q - Y[i]); if (d > md) { md = d; m = i; } }
    if (m > 0) { keep[m] = 1; rec(a, m); rec(m, c); }
  };
  rec(0, P.length - 1); return [P.filter((_, i) => keep[i]), Y.filter((_, i) => keep[i])];
}

let roads = 0;
const LINES = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/han-levee.json'), 'utf8')).lines, near = new Set();
for (const l of LINES) for (let i = 1; i < l.length; i += 3) for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) near.add((floor(l[i] / 150) + a) + ',' + (floor(l[i + 1] / 150) + c));
const same = (p, q) => hypot(p[0] - q[0], p[1] - q[1]) < .15, drop = new Set();
for (let k = 0; k < items.length; k++) {
  const it = items[k]; if (it.type !== 4 || !near.has(floor(it.P[0][0] / 150) + ',' + floor(it.P[0][1] / 150))) continue;
  const ends = [it.P[0], it.P.at(-1)], cuts = ends.map(e => items.find(c => c.type === 3 && c.w === it.w && (same(c.P[0], e) || same(c.P.at(-1), e))));
  if (cuts.some(c => !c) || same(it.P[0], [1864.8, 6372.3]) || it.P.some(p => p[0] > -7430 && p[0] < -7070 && p[1] > 910 && p[1] < 1370)) continue; // Jamsu, Mangwon
  const far = cuts.map((c, i) => same(c.P[0], ends[i]) ? c.P.length - 1 : 0), P = resample(it.P), d = along(P), g = P.map(p => ht(...p));
  const was = along(it.P), y0 = d.map(s => { let j = 1; while (j < was.length - 1 && was[j] < s) j++; return it.Y[j - 1] + (it.Y[j] - it.Y[j - 1]) * (s - was[j - 1]) / (was[j] - was[j - 1] || 1); });
  const cover = min(...g.map((h, i) => h - y0[i])), off = max(...cuts.map((c, i) => abs(c.Y[far[i]] - ht(...c.P[far[i]]))));
  if (off <= .5 && cover > 4 && cuts.every((c, i) => c.Y[far[i]] > (i ? it.Y.at(-1) : it.Y[0]) + 1.6)) continue;
  const tops = cuts.map((c, i) => ht(...c.P[far[i]]) - 2); // and at least 2 m below the far ends of its cuts
  const Y = d.map(s => min(tops[0] + s * .06, tops[1] + (d.at(-1) - s) * .06, ...g.map((h, j) => h - 5.5 + abs(d[j] - s) * .06)));
  let steep = 0;
  cuts.forEach((c, i) => {
    const Q = resample(far[i] ? c.P : c.P.slice().reverse()), e = along(Q), L = e.at(-1), y = i ? Y.at(-1) : Y[0], top = ht(...Q.at(-1)); steep = max(steep, abs(top - y) / L);
    const [A, B] = simp(Q, Q.map((q, j) => j === Q.length - 1 ? top : j ? min(y + (top - y) * e[j] / L, max(y, ht(...q))) : y), .1); if (!far[i]) { A.reverse(); B.reverse(); } c.P = A; c.Y = B;
  });
  const [A, B] = simp(P, Y, .1); it.P = A; it.Y = B; roads++;
  for (let j = k + 1; items[j]?.type === 5 || items[j]?.type === 3 && cuts.includes(items[j]); j++) if (items[j].type === 5) drop.add(items[j]); // no hole is left in the ground over it
  console.log(`[underpasses] road ${ends.map(e => e.map(round))}: floor ${min(...Y).toFixed(1)}, ground above ${min(...g).toFixed(1)} to ${max(...g).toFixed(1)}, ramps up to ${(steep * 100).toFixed(1)}%`);
}
// The east cut at Seorae used to run through the foot passage below
// it. Match the bore, rise at up to 7.5%, then follow the NGII A2
// levels across the passage and out to the surface (docs/places/seorae.md).
const seorae = items.find(c => c.type === 3 && same(c.P[0], [839.9, 6721.1]) && same(c.P.at(-1), [1000, 6669.4]));
if (seorae) {
  const P = [[839.9, 6721.1], [871, 6702.8], [900, 6695.3], [911, 6692.4], [978, 6675.1], [1000, 6669.4]];
  const Y = [9, 11.7, 13.9, 14.5, 15.7, 15.9];
  if (P.length !== seorae.P.length || P.some(([x, z], i) => x !== seorae.P[i][0] || z !== seorae.P[i][1] || Y[i] !== seorae.Y[i])) {
    seorae.P = P;
    seorae.Y = Y;
    roads++;
  }
}
const OWN = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'data/hangang/park-passages.json'), 'utf8')).passages.map(p => p.name)); // add-park-passages.mjs
const out = []; let moved = roads;
for (let k = 0; k < items.length; k++) {
  let it = items[k]; if (drop.has(it)) continue; out.push(it);
  if (it.type !== 8 || it.nm === '망원지하보도' || OWN.has(it.nm)) continue;
  const P = resample(it.P), d = along(P), L = d.at(-1), g = P.map(p => ht(...p)), old = along(it.P), gate = /나들목/.test(it.nm);
  const was = d.map(s => { let j = 1; while (j < old.length - 1 && old[j] < s) j++; return it.Y[j - 1] + (it.Y[j] - it.Y[j - 1]) * (s - old[j - 1]) / (old[j] - old[j - 1]); });
  const cover = max(...g.map((h, i) => h - was[i])), off = max(abs(g[0] - it.Y[0]), abs(g.at(-1) - it.Y.at(-1)));
  if (off <= .5 && cover > 3.3) continue;
  if (gate && !it.longer && L < 60 && min(g[0], g.at(-1)) > max(...g) - 3) { // too short for its ramps: 12 m further down the slope at the river
    const e = g[0] < g.at(-1) ? 0 : it.P.length - 1, n = e ? e - 1 : 1, [x, z] = it.P[e], l = hypot(x - it.P[n][0], z - it.P[n][1]), P2 = it.P.slice();
    P2[e] = [x + (x - it.P[n][0]) / l * 12, z + (z - it.P[n][1]) / l * 12].map(v => round(v * 10) / 10); items[k] = { ...it, P: P2, longer: 1 }; out.pop(); k--; continue;
  }
  const g0 = g[0], g1 = g.at(-1), lin = d.map(s => g0 + (g1 - g0) * s / L), slope = gate || it.w >= 46 ? .15 : .6;
  // the ground over the middle of a levee passage, without its lowest tenth
  const mid = g.filter((_, i) => d[i] > L * .15 && d[i] < L * .85).sort((p, q) => p - q), low = mid[floor(mid.length / 10)] - 3.5;
  const Y = d.map((s, i) => max(gate ? min(lin[i], low) : min(lin[i] - 4.6, g[i] - 4.6), g0 - s * slope, g1 - (L - s) * slope)); Y[0] = g0; Y[Y.length - 1] = g1;
  const [Q, Z] = simp(P, Y, .05); out[out.length - 1] = { ...it, P: Q, Y: Z }; moved++;
  while (items[k + 1]?.type === 9 || items[k + 1]?.type === 5) k++; // they belong to this passage
  const a = g.findIndex((h, i) => h - Y[i] >= 3.3), e = g.findLastIndex((h, i) => h - Y[i] >= 3.3);
  if (a >= 0 && e > a) out.push({ type: 9, w: 36, P: [P[a], P[e]], Y: [Y[a], Y[e]], nm: '' });
  let run = []; const flush = () => { if (run.length > 1) { const [A, B] = simp(run, run.map(() => 0), .4); out.push({ type: 5, w: it.w - 10 + 14, P: A, Y: B, nm: '' }); } run = []; };
  for (let i = 1; i < P.length - 1; i++) if (g[i] < Y[i] + 3.3) run.push(P[i]); else flush(); flush();
  console.log(`[underpasses] ${it.nm || '(no name) ' + it.P[0].map(round)}: ${it.Y[0]}/${it.Y.at(-1)} m to ${g0.toFixed(1)}/${g1.toFixed(1)}, floor ${min(...Y).toFixed(1)}, cover ${max(...g.map((h, i) => h - Y[i])).toFixed(1)} m, covered ${e > a ? round(d[e] - d[a]) : 0} of ${round(L)} m`);
}
if (CHECK) { console.log(`[underpasses] ${moved} off the ground`); process.exit(moved ? 1 : 0); }
if (moved) {
  const head = Buffer.alloc(8); b.copy(head, 0, 0, 4); head.writeUInt32LE(out.length, 4);
  const body = out.map(it => { const r = Buffer.alloc(4 + 10 * it.P.length); r[0] = it.type; r[1] = it.w; r.writeUInt16LE(it.P.length, 2); it.P.forEach(([x, z], i) => { r.writeInt32LE(round(x * 10), 4 + i * 10); r.writeInt32LE(round(z * 10), 8 + i * 10); r.writeInt16LE(round(it.Y[i] * 10), 12 + i * 10); }); return r; });
  const named = out.flatMap((it, i) => { if (!it.nm) return []; const s = Buffer.from(it.nm), h = Buffer.alloc(3); h.writeUInt16LE(i, 0); h[2] = s.length; return [h, s]; }), n = Buffer.alloc(2); n.writeUInt16LE(out.filter(i => i.nm).length, 0);
  fs.writeFileSync(FILE, Buffer.concat([head, ...body, n, ...named, rest]));
}
console.log(`[underpasses] ${moved} passages set on the ground`);
