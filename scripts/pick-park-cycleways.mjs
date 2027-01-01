#!/usr/bin/env node
/**
 * pick-park-cycleways.mjs: cycle paths of the Hangang parks that data/roads/river-paths.json leaves out.
 *
 * fetch-river-paths.mjs keeps paths within 80 m of the water, and its map tiles call some cycle paths a plain path. This takes the cycleways of the
 * Overture transportation segments (OpenStreetMap, ODbL) in and beside the parks, without their bridges and tunnels, where no cycle path of the two
 * files runs within APART metres. Output: data/roads/park-cycleways.json, in the form of river-paths.json. Read by scripts/add-river-paths.mjs, grade-han-paths.mjs and mark-korea-river-paths.mjs.
 * Usage: node scripts/pick-park-cycleways.mjs SEGMENTS.json   ([{ class, road_flags, p: [[lon, lat], ...] }], the area 126.76..127.19, 37.47..37.62)
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), J = f => JSON.parse(fs.readFileSync(f, 'utf8')), at = f => path.join(ROOT, f);
const { origin: O } = J(at('public/chunks/manifest.json')), APART = 2.6, SHORT = 14, STEP = 2, PAD = 60, { hypot, min, max, floor, ceil, round } = Math;
const xz = ([lon, lat]) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
const segD = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], u = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return hypot(a[0] + dx * u - x, a[1] + dz * u - z); };
const inP = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if ((b > z) !== (e > z) && x < (d - a) * (z - b) / (e - b) + a) c = !c; } return c; };
const ring = o => { const P = []; for (let i = 0; i < o.length; i += 2) P.push(xz([o[i + 1], o[i]])); return P; }, area = P => Math.abs(P.reduce((s, p, i) => { const q = P[(i + 1) % P.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
const list = J(at('public/data/han-parks.json')).parks, parks = list.flatMap(p => p.o.map(ring)), towns = list.flatMap(p => p.h.map(ring)).filter(P => area(P) > 4e4);
const edge = (P, x, z) => P.some((p, k) => segD(x, z, p, P[(k + 1) % P.length]) < PAD);
const park = (x, z) => !(x > 4300 && x < 7000 && z < 3400) && parks.some(P => inP(P, x, z) || edge(P, x, z)) && !towns.some(P => inP(P, x, z) && !edge(P, x, z)); // the mouth of Jungnangcheon is worked on elsewhere
const cells = new Map(), put = (a, b) => { for (let i = floor((min(a[0], b[0]) - 3) / 20); i <= floor((max(a[0], b[0]) + 3) / 20); i++) for (let j = floor((min(a[1], b[1]) - 3) / 20); j <= floor((max(a[1], b[1]) + 3) / 20); j++) { const k = i + ',' + j; (cells.get(k) || cells.set(k, []).get(k)).push([a, b]); } };
const known = (x, z) => (cells.get(floor(x / 20) + ',' + floor(z / 20)) || []).some(([a, b]) => segD(x, z, a, b) < APART);
for (const f of ['river-paths', 'river-paths-more']) for (const [kind, ...v] of J(at(`data/roads/${f}.json`)).ways) if (kind) { for (let i = 2; i < v.length; i++) v[i] += v[i - 2]; for (let i = 2; i + 1 < v.length; i += 2) put([v[i - 2] / 10, v[i - 1] / 10], [v[i] / 10, v[i + 1] / 10]); }

const ways = []; let length = 0;
for (const s of J(process.argv[2])) {
  if (s.class !== 'cycleway' || s.t && s.t !== 'LineString' || (s.road_flags || []).some(f => f.values?.includes('is_under_construction'))) continue;
  const P = s.p.map(xz), off = (s.road_flags || []).filter(f => f.values?.some(v => v === 'is_bridge' || v === 'is_tunnel')).map(f => f.between || [0, 1]), L = P.reduce((a, p, i) => i ? a + hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) : 0, 0);
  if (!P.some(p => park(...p))) continue; let d = 0, run = [];
  const flush = () => { let l = 0; for (let i = 1; i < run.length; i++) l += hypot(run[i][0] - run[i - 1][0], run[i][1] - run[i - 1][1]); if (l >= SHORT) { const Q = run.filter((p, i) => !i || i === run.length - 1 || p[2]).map(p => [round(p[0] * 10), round(p[1] * 10)]); ways.push([1, ...Q[0], ...Q.slice(1).flatMap((p, i) => [p[0] - Q[i][0], p[1] - Q[i][1]])]); length += l; for (let i = 1; i < run.length; i++) put(run[i - 1], run[i]); } run = []; };
  for (let i = 1; i < P.length; i++) { const l = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]), n = max(1, ceil(l / STEP)); for (let k = i > 1 ? 1 : 0; k <= n; k++) { const x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k / n, z = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k / n, t = (d + l * k / n) / L; if (park(x, z) && !known(x, z) && !off.some(([a, b]) => t > a && t < b)) run.push([x, z, k === n || !k]); else flush(); } d += l; }
  flush();
}
fs.writeFileSync(at('data/roads/park-cycleways.json'), '{"source":"Overture Maps Foundation transportation/segment, OpenStreetMap contributors (ODbL): cycleways in and beside the Hangang parks that the other two files leave out (scripts/pick-park-cycleways.mjs)","ways":[\n' + ways.map(w => JSON.stringify(w)).join(',\n') + '\n]}\n');
console.log(`[park-cycleways] ${ways.length} ways, ${(length / 1e3).toFixed(1)} km`);
