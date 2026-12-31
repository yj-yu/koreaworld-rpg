#!/usr/bin/env node
/**
 * add-park-passages.mjs: the 나들목 of data/hangang/park-passages.json as pedestrian underpasses of road-structures.bin.
 *
 * Problem: 25 of the 70 entrances of the Hangang parks ended at the riverside expressway. Each passage keeps the line of the map. In the game
 * the town side is often as high as the expressway, so the passage starts further out where needed, up to EXTRA metres along the line:
 * floor 3.45 m under the lowest road above it, ramps of 0.15 or, where a road is in the way, stairs of 0.6. An end stands on dry ground beside
 * roads and 4 m from buildings, and no road crosses the open part (less than 3.3 m of cover). The shortest such passage is taken.
 * Type 8 is the passage, type 9 its covered part, type 5 the holes in the terrain (scripts/refit-underpasses.mjs leaves them to this script).
 * It also writes data/roads/park-passage-links.json, footpaths from both ends to the next path or street, for scripts/add-river-paths.mjs.
 * ramps: true: the passage also goes under the ramps beside the expressway, which the map marks as bridges.
 * Estimates: every height, the width of 3.6 m, the length of the ramps and the stairs.
 * Usage: node scripts/add-park-passages.mjs [--check] after the terrain steps and refit-underpasses.mjs, then add-river-paths.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { hanGround } from './lib/han-ground.mjs';
import { decodeChunk, RFLAG_BRIDGE } from '../src/chunk-format.js';

const ROOT = path.resolve(import.meta.dirname, '..'), at = p => path.join(ROOT, p), CHECK = process.argv.includes('--check'), { hypot, floor, max, min, abs, round } = Math;
const BIN = 'public/data/road-structures.bin', LINKS = 'data/roads/park-passage-links.json', EXTRA = 60, LONG = 130, COVER = 3.3, WIDTH = 36, LINK = 70;
const { ground, wet } = hanGround(ROOT), { passages } = JSON.parse(fs.readFileSync(at('data/hangang/park-passages.json'), 'utf8')), names = new Set(passages.map(p => p.name));

// the stored structures without ours
const b = fs.readFileSync(at(BIN)); let items = [], o = 8;
for (let k = b.readUInt32LE(4); k--;) { const n = b.readUInt16LE(o + 2); items.push({ raw: b.subarray(o, o + 4 + 10 * n), type: b[o], nm: '' }); o += 4 + 10 * n; }
for (let k = b.readUInt16LE(o), p = o + 2; k--;) { const l = b[p + 2]; items[b.readUInt16LE(p)].nm = b.toString('utf8', p + 3, p + 3 + l); p += 3 + l; }
let mine = false, place = items.findIndex(it => it.type === 8 && names.has(it.nm)); // they go back where they stood, other scripts keep theirs at the end
const stored = new Map(items.filter(it => it.type === 8 && names.has(it.nm)).map(it => [it.nm, it]));
const coords = ({ raw }) => Array.from({ length: raw.readUInt16LE(2) }, (_, i) => [raw.readInt32LE(4 + i * 10) / 10, raw.readInt32LE(8 + i * 10) / 10, raw.readInt16LE(12 + i * 10) / 10]);
items = items.filter(it => { mine = it.type === 8 ? names.has(it.nm) : mine && (it.type === 9 || it.type === 5); return !mine; });

const kept = items.length;
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, u = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return hypot(ax + dx * u - x, az + dz * u - z); };
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const chunks = new Map(), chunk = k => { if (!chunks.has(k)) { const f = at(`public/chunks/c_${k}.bin`); chunks.set(k, fs.existsSync(f) ? decodeChunk(Uint8Array.from(fs.readFileSync(f)).buffer) : { roads: [], buildings: [] }); } return chunks.get(k); };
const around = (x, z) => { const out = []; for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) out.push(chunk((floor(x / 500) + a) + '_' + (floor(z / 500) + c))); return out; };
const simp = (P, Y, tol) => {
  const keep = new Set([0, P.length - 1]), todo = [[0, P.length - 1]];
  while (todo.length) { const [a, c] = todo.pop(), dx = P[c][0] - P[a][0], dz = P[c][1] - P[a][1], L = dx * dx + dz * dz || 1; let far = tol, m = -1; for (let i = a + 1; i < c; i++) { const u = max(0, min(1, ((P[i][0] - P[a][0]) * dx + (P[i][1] - P[a][1]) * dz) / L)), d = hypot(P[a][0] + dx * u - P[i][0], P[a][1] + dz * u - P[i][1], Y[a] + (Y[c] - Y[a]) * u - Y[i]); if (d > far) { far = d; m = i; } } if (m > 0) { keep.add(m); todo.push([a, m], [m, c]); } }
  return [P.filter((_, i) => keep.has(i)), Y.filter((_, i) => keep.has(i))];
};
const item = (type, w, P, Y, nm = '') => { const raw = Buffer.alloc(4 + 10 * P.length); raw[0] = type; raw[1] = w; raw.writeUInt16LE(P.length, 2); P.forEach(([x, z], i) => { raw.writeInt32LE(round(x * 10), 4 + i * 10); raw.writeInt32LE(round(z * 10), 8 + i * 10); raw.writeInt16LE(round(Y[i] * 10), 12 + i * 10); }); return { raw, type, nm }; };

// footpaths of 2.7 m may be the links of an earlier run: the lines they come from are read instead
const walks = ['river-paths', 'river-paths-more'].flatMap(f => JSON.parse(fs.readFileSync(at(`data/roads/${f}.json`), 'utf8')).ways).filter(w => !w[0]).map(([, ...v]) => { for (let i = 2; i < v.length; i++) v[i] += v[i - 2]; return { c: 7, w: 2.7, flags: 0, pts: v.map(q => q / 10) }; });
const links = []; let failed = 0;
for (const { name, tunnel: [a, e], line, ramps } of passages) {
  const p = []; for (let i = 0; i < line.length; i += 2) p.push([line[i] / 10, line[i + 1] / 10]);
  const s = [0]; for (let i = 1; i < p.length; i++) s.push(s[i - 1] + hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const L = s.at(-1);
  const on = t => { let i = 1; while (i < p.length - 1 && s[i] < t) i++; const u = (t - s[i - 1]) / (s[i] - s[i - 1] || 1); return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * u, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * u]; };
  const point = t => { if (t >= 0 && t <= L) return on(t); const [A, B] = t < 0 ? [on(min(4, L)), on(0)] : [on(max(0, L - 4)), on(L)], l = hypot(B[0] - A[0], B[1] - A[1]), m = (t < 0 ? -t : t - L) / l; return [B[0] + (B[0] - A[0]) * m, B[1] + (B[1] - A[1]) * m]; };
  const mid = on((a + e) / 2), near = around(...mid), roads = [], houses = near.flatMap(c => c.buildings.map(q => q.pts)).filter(P => abs(P[0] - mid[0]) < 250 && abs(P[1] - mid[1]) < 250);
  for (const r of [...near.flatMap(c => c.roads).filter(q => q.c !== 7 || abs(q.w - 2.7) > .01), ...walks]) if ((ramps && r.c < 5 || !(r.flags & RFLAG_BRIDGE)) && (r.flags >> 6 & 1) === 0) for (let i = 2; i < r.pts.length; i += 2) { const q = r.pts.slice(i - 2, i + 2); if (segD(...mid, ...q) < 160) roads.push([...q, r.w / 2, r.c]); }
  const S = []; for (let t = a - EXTRA; t <= e + EXTRA; t++) { const q = point(t), hit = roads.filter(r => segD(...q, r[0], r[1], r[2], r[3]) < r[4] + .5), way = hit.some(r => r[5] <= 4);
    S.push({ t, p: q, g: ground(...q), way, big: t > a - 6 && t < e + 6 && hit.some(r => r[5] <= 1), house: houses.some(P => inside(P, ...q)), close: houses.some(P => { for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (segD(...q, P[j], P[j + 1], P[i], P[i + 1]) < 4) return true; }), path: hit.some(r => { const w = point(t + 1), u = hypot(r[2] - r[0], r[3] - r[1]) || 1; return r[5] > 4 && r[5] < 8 && abs((r[2] - r[0]) * (w[0] - q[0]) + (r[3] - r[1]) * (w[1] - q[1])) / u < .8; }), wet: wet(...q) }); }
  const m0 = S.findIndex(q => q.big), m1 = S.findLastIndex(q => q.big), free = q => !q.way && !q.house && !q.close && !q.wet; let best = null;
  // The mouths of the last run are preferred: the paths to them are graded (lay-han-levee.mjs) and would move them a little each time.
  const Q = stored.has(name) ? coords(stored.get(name)) : [], ends = Q.length ? [Q[0], Q.at(-1)].map(q => S.findIndex(s => hypot(s.p[0] - q[0], s.p[1] - q[1]) < .12)) : [];
  // Seorae also has a low median between the carriageways. Keep
  // the mapped tunnel covered there, with a gentle 1.2% transition
  // back to the floor under each carriageway and the existing mouths.
  const sag = name === '서래섬나들목' && m0 >= 0 && S.slice(m0, m1 + 1).reduce((a, b) => a.g < b.g ? a : b);
  if (m0 >= 0) for (const [k0, k1] of [[.15, .15], [.15, .6], [.6, .15], [.6, .6]]) for (let i = m0 - 4; i >= 0; i--) if (free(S[i])) for (let j = m1 + 4; j < S.length && S[j].t - S[i].t <= LONG; j++) {
    if (!free(S[j])) continue;
    const R = S.slice(i, j + 1), n = j - i, g0 = R[0].g, g1 = R[n].g, low = min(...R.filter(q => q.way || q.house).map(q => q.g)) - 3.45;
    const Y = R.map((q, k) => {
      const floor = sag ? min(low, sag.g - 3.45 + .012 * abs(q.t - sag.t)) : low;
      return max(min(g0 + (g1 - g0) * k / n, floor), g0 - k * k0, g1 - (n - k) * k1);
    });
    let open = 0, cross = 0;
    if (min(...Y) < 3.8 || R.some((q, k) => { if (Y[k] > q.g + .4) return true; if (q.g - Y[k] >= COVER) return false; open++; if (q.path) cross++; return q.way || q.house; })) continue;
    const cost = n + open + 6 * cross + (k0 > .2 ? 45 : 0) + (k1 > .2 ? 45 : 0) - (i === ends[0] && j === ends[1] ? 60 : 0); if (!best || cost < best.cost) best = { cost, R, Y, open, k: [k0, k1], n };
  }
  if (!best) { console.error(`[park-passages] ${name}: no room`); failed++; continue; }
  const { R, Y, n } = best, P = R.map(q => q.p), hid = R.map((q, i) => q.g - Y[i] >= COVER), i0 = hid.indexOf(true), i1 = hid.lastIndexOf(true); Y[0] = R[0].g; Y[n] = R[n].g;
  items.push(item(8, WIDTH, ...simp(P, Y, .05), name), item(9, WIDTH, [P[i0], P[i1]], [Y[i0], Y[i1]]));
  let run = []; const flush = () => { if (run.length > 1) items.push(item(5, WIDTH + 4, ...simp(run, run.map(() => 0), .4))); run = []; };
  for (let i = 1; i < n; i++) if (!hid[i]) run.push(P[i]); else flush(); flush();
  // on from both ends: along the line of the map, then straight to the nearest path or street
  for (const [q, dir] of [[R[0], -1], [R[n], 1]]) {
    const way = [q.p]; let t = q.t, end = null;
    const next = (x, z) => { let d = Infinity, px, pz; for (const [ax, az, bx, bz, hw, c] of roads) { if (c < 2 || c > 7) continue; const dx = bx - ax, dz = bz - az, u = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), X = ax + dx * u, Z = az + dz * u, l = hypot(X - x, Z - z) - hw; if (l < d && ((X - R[0].p[0]) * (R[n].p[0] - R[0].p[0]) + (Z - R[0].p[1]) * (R[n].p[1] - R[0].p[1])) * dir > (dir > 0 ? hypot(R[n].p[0] - R[0].p[0], R[n].p[1] - R[0].p[1]) ** 2 : 0) - 1) { d = l; px = X; pz = Z; } } return { d, px, pz }; };
    for (let k = 0; k < LINK && !end; k += 4) { const c = point(t + dir * k), f = next(...c); if (k && dir * (t + dir * k) <= dir * (dir > 0 ? L : 0)) way.push(c); else if (k) break; if (f.d < 6) end = f; }
    end ??= next(...way.at(-1)); if (end.d < LINK) way.push([end.px, end.pz]);
    const D = way.map(c => c.map(v => round(v * 10))).filter((c, i, W) => !i || hypot(c[0] - W[i - 1][0], c[1] - W[i - 1][1]) > 3); if (D.length > 1) links.push([0, ...D.flatMap((c, i) => i ? [c[0] - D[i - 1][0], c[1] - D[i - 1][1]] : c)]);
  }
  if (!CHECK) console.log(`[park-passages] ${name}: ${n} m, ends ${R[0].g.toFixed(1)} and ${R[n].g.toFixed(1)}, floor ${min(...Y).toFixed(1)}, open ${best.open} m, slopes ${best.k}`);
}
if (place >= 0) items.splice(place, 0, ...items.splice(kept));
const head = Buffer.alloc(8), tag = items.flatMap((it, i) => { if (!it.nm) return []; const t = Buffer.from(it.nm), h = Buffer.alloc(3); h.writeUInt16LE(i, 0); h[2] = t.length; return [h, t]; }), count = Buffer.alloc(2);
b.copy(head, 0, 0, 4); head.writeUInt32LE(items.length, 4); count.writeUInt16LE(items.filter(i => i.nm).length, 0);
const out = [[BIN, Buffer.concat([head, ...items.map(i => i.raw), count, ...tag])], [LINKS, Buffer.from(`{"source":"scripts/add-park-passages.mjs, after OpenStreetMap contributors (ODbL)","ways":[\n${links.map(l => JSON.stringify(l)).join(',\n')}\n]}\n`)]];
const stale = out.filter(([f, d]) => !fs.existsSync(at(f)) || !d.equals(fs.readFileSync(at(f))));
if (failed) process.exitCode = 1;
if (CHECK) { if (stale.length) { console.error(`Run node scripts/add-park-passages.mjs (${stale.map(s => s[0])})`); process.exit(1); } } else for (const [f, d] of stale) fs.writeFileSync(at(f), d);
console.log(`[park-passages] ${passages.length - failed} passages, ${links.length} links, ${out[0][1].length} bytes`);
