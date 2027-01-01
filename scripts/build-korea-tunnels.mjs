#!/usr/bin/env node
// Road tunnels outside Seoul for public/structs/korea-tunnels.js.
// In: data/ngii/tunnels-n3a-a0110020.geojson.gz (NGII digital topographic map, tunnel layer, KOGL Type 1), public/korea/r_*.bin
// Out: public/data/korea-tunnels.bin
// Each surveyed outline gives the two mouths. The line between them is the road of the game that runs through the outline,
// one bore per carriageway, so a car stays on the road it came on. Tunnels with no such road, railway tunnels and those of
// the Seoul map (public/data/road-structures.bin) are left out and counted.
// Use: node scripts/build-korea-tunnels.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readPacks } from './lib/regional-packs.mjs';
import { boreAxis, project, lineLength, thin } from './lib/bore-axis.mjs';
import { encodeTunnels, decodeTunnels } from '../public/structs/korea-tunnels.js';

const { hypot, min, max, floor, ceil, abs, round } = Math;
const root = new URL('../', import.meta.url), read = p => readFileSync(new URL(p, root));
const OUT = new URL('public/data/korea-tunnels.bin', root);
const MIN_LENGTH = 25, G = 100, BEND = .8;
// The game's road may leave the surveyed outline by this much on the way (older address lines), but not beside a mouth.
const DRIFT = 45, MOUTH = 28;

const { origin: O, chunks: seoul } = JSON.parse(read('public/chunks/manifest.json'));
const atlas = JSON.parse(read('public/data/korea-atlas.json'));
const inSeoul = ([x, z]) => !!seoul[floor(x / 500) + ',' + floor(z / 500)];

// Road segments by 100 m cell, and by end point for walking from one record to the next.
const grid = new Map(), ends = new Map(), nk = (x, z) => round(x * 5) + ',' + round(z * 5);
const push = (m, k, v) => (m.get(k) || m.set(k, []).get(k)).push(v);
let segments = 0;
for (const { roads } of readPacks(new URL('public/korea', root).pathname, atlas.rTiles).values()) for (const r of roads) {
  if (r.c > 5 || r.w10 < 30) continue;
  for (let i = 2; i < r.pts.length; i += 2) {
    const s = { r, a: [r.pts[i - 2], r.pts[i - 1]], b: [r.pts[i], r.pts[i + 1]] }, l = hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    if (l < .05) continue;
    segments++;
    push(ends, nk(...s.a), s); push(ends, nk(...s.b), s);
    const seen = new Set();
    for (let k = 0, n = ceil(l / 40); k <= n; k++) seen.add(floor((s.a[0] + (s.b[0] - s.a[0]) * k / n) / G) + ',' + floor((s.a[1] + (s.b[1] - s.a[1]) * k / n) / G));
    for (const k of seen) push(grid, k, s);
  }
}
const nodesNear = ([x, z]) => { const out = new Set(), a = round(x * 5), b = round(z * 5); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) for (const s of ends.get(a + i + ',' + (b + j)) || []) out.add(s); return out; };

// The roads through one outline: start at the segments beside the middle and walk to both mouths.
function carriageways({ axis, width, length }, reach) {
  const mid = axis[axis.length >> 1], sm = project(axis, ...mid).s, found = [], used = new Set();
  const place = p => project(axis, ...p);
  const start = [];
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const s of grid.get(floor(mid[0] / G) + i + ',' + (floor(mid[1] / G) + j)) || []) {
    const a = place(s.a), b = place(s.b);
    if (min(a.s, b.s) > sm + .01 || max(a.s, b.s) < sm - .01 || abs(b.s - a.s) < BEND * hypot(s.b[0] - s.a[0], s.b[1] - s.a[1])) continue;
    const off = a.off + (b.off - a.off) * (sm - a.s) / (b.s - a.s || 1);
    if (abs(off) <= reach && !start.some(q => q.s === s)) start.push({ s, off, up: b.s > a.s });
  }
  for (const { s, off, up } of start.sort((p, q) => abs(p.off) - abs(q.off))) {
    if (used.has(s)) continue;
    const line = up ? [s.a, s.b] : [s.b, s.a]; used.add(s);
    let whole = true, w = s.r.w10 / 10, c = s.r.c;
    for (const dir of [1, -1]) {
      for (let guard = 0; guard < 4000; guard++) {
        const tip = dir > 0 ? line.at(-1) : line[0], back = dir > 0 ? line.at(-2) : line[1], t = place(tip);
        if (dir > 0 ? t.s >= length : t.s <= 0) break;
        const l0 = hypot(tip[0] - back[0], tip[1] - back[1]) || 1;
        let best = null, score = .5;
        for (const q of nodesNear(tip)) {
          if (used.has(q)) continue;
          const far = hypot(q.a[0] - tip[0], q.a[1] - tip[1]) < hypot(q.b[0] - tip[0], q.b[1] - tip[1]) ? q.b : q.a, l = hypot(far[0] - tip[0], far[1] - tip[1]) || 1;
          const turn = ((far[0] - tip[0]) * (tip[0] - back[0]) + (far[1] - tip[1]) * (tip[1] - back[1])) / l / l0, f = place(far);
          const inside = f.s > 0 && f.s < length;
          if (inside && abs(f.off) > max(reach + 4, DRIFT)) continue;
          const v = turn - .1 * abs(q.r.c - c) - .02 * abs(q.r.w10 / 10 - w);
          if (v > score) { score = v; best = [q, far]; }
        }
        if (!best) { whole = false; break; }
        used.add(best[0]); dir > 0 ? line.push(best[1]) : line.unshift(best[1]);
      }
      if (!whole) break;
    }
    if (!whole) continue;
    // Cut the walked road square to the axis at both mouths.
    const cut = [];
    for (let i = 1; i < line.length; i++) {
      const a = place(line[i - 1]).s, b = place(line[i]).s, at = v => { const u = (v - a) / (b - a || 1); return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * u, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * u]; };
      if (a <= 0 && b > 0) cut.push(at(0)); else if (a > 0 && a < length && !cut.length) cut.push(line[i - 1]);
      if (b >= length) { if (a < length) cut.push(at(length)); break; }
      if (b > 0) cut.push(line[i]);
    }
    if (cut.length > 1 && [cut[0], cut.at(-1)].every(p => abs(place(p).off) < MOUTH)) found.push({ P: cut, w, c, off });
  }
  return found;
}

const count = { surveyed: 0, rail: 0, seoul: 0, short: 0, noRoad: 0, shared: 0 }, bores = [], waiting = [];
const { features } = JSON.parse(gunzipSync(read('data/ngii/tunnels-n3a-a0110020.geojson.gz')));
for (const { properties: p, geometry } of features) {
  if (p.SCLS !== 'A0110020') { count.rail++; continue; }
  count.surveyed++;
  const shape = boreAxis(geometry.coordinates[0].map(([lon, lat]) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz]));
  if (!shape || shape.length < MIN_LENGTH) { count.short++; continue; }
  if ([shape.axis[0], shape.axis.at(-1), shape.axis[shape.axis.length >> 1]].some(inSeoul)) { count.seoul++; continue; }
  waiting.push({ shape, nm: p.NAME?.trim() || '' });
}
// First each outline takes the roads inside it. A dual road drawn as one line runs between its two outlines: the second
// and third pass let an outline without a road reach for it, and the two outlines then share one bore.
const taken = [], same = (a, b) => { const m = a.P[a.P.length >> 1], q = project(b.P, ...m); return q.d < 1.2 && q.s > 0 && q.s < lineLength(b.P); };
for (const reach of [1.5, 9, 24]) for (const t of waiting) {
  if (t.done) continue;
  const got = carriageways(t.shape, t.shape.width / 2 + reach);
  if (!got.length) continue;
  t.done = 1;
  let fresh = 0;
  for (const b of got) { if (taken.some(o => o.x === undefined && same(b, o) || same(o, b))) continue; fresh++; taken.push(b); bores.push({ P: b.P, w: b.w, nm: t.nm }); }
  if (!fresh) count.shared++;
}
count.noRoad = waiting.filter(t => !t.done).length;

// Map sheets cut some tunnels in two. Join bores that meet end to end in a straight run.
let joined = 0;
const near = (p, q) => hypot(p[0] - q[0], p[1] - q[1]);
for (let i = 0; i < bores.length; i++) for (let j = 0; j < bores.length; j++) {
  const a = bores[i], b = bores[j];
  if (i === j || !a || !b || abs(a.w - b.w) > 1) continue;
  for (const Q of [b.P, b.P.slice().reverse()]) {
    const e = a.P.at(-1), f = Q[0], g = near(e, f);
    if (g > 14) continue;
    const u = [e[0] - a.P.at(-2)[0], e[1] - a.P.at(-2)[1]], v = [Q[1][0] - f[0], Q[1][1] - f[1]];
    if ((u[0] * v[0] + u[1] * v[1]) / (hypot(...u) * hypot(...v) || 1) < .9) continue;
    a.P = [...a.P, ...(g < .3 ? Q.slice(1) : Q)]; a.nm ||= b.nm; bores[j] = null; joined++; j = -1; break;
  }
}
const list = bores.filter(Boolean).map(b => {
  const P = thin(b.P.map(p => p.map(v => round(v * 10) / 10)), .25).filter((p, i, a) => !i || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
  return { P, w: max(3.5, min(24, b.w)), nm: b.nm };
}).filter(b => lineLength(b.P) >= MIN_LENGTH);
// Neighbours in the file are neighbours on the map: short steps, few bytes, the same order on every run.
const cell = t => [floor(t.P[0][0] / 16000), floor(t.P[0][1] / 16000)];
list.sort((a, b) => { const p = cell(a), q = cell(b); return p[0] - q[0] || p[1] - q[1] || a.P[0][0] - b.P[0][0] || a.P[0][1] - b.P[0][1]; });

const bytes = encodeTunnels(list), again = decodeTunnels(bytes);
if (again.length !== list.length) throw Error('Tunnel table does not read back');
const km = list.reduce((s, t) => s + lineLength(t.P), 0) / 1000;
console.log(JSON.stringify({ ...count, joined, bores: list.length, named: list.filter(t => t.nm).length, km: +km.toFixed(1), bytes: bytes.length, segments }));
if (process.argv.includes('--check')) {
  if (Buffer.compare(Buffer.from(bytes), read('public/data/korea-tunnels.bin'))) { console.error('korea-tunnels.bin is out of date: node scripts/build-korea-tunnels.mjs'); process.exit(1); }
} else writeFileSync(OUT, bytes);
