#!/usr/bin/env node
// Seongbukcheon (성북천), the restored reach of 3.65 km from Hansung University station to the Cheonggyecheon: the second channel of
// src/cheonggyecheon.js, in the format of public/data/cheonggyecheon.json. The line and the paths are mapped, the level of the bed hangs
// under the surveyed streets that cross it (data/seongbukcheon-line.json). Width, bank shape, stairs and stepping stones are estimates.
//   sill -1: no plaza section. at: metres added to the distance in the shaders, so the murals of the Cheonggyecheon never match here.
//   wk: width of the level strip at the foot of the left and right wall, dm (3 m where the path runs, a footing of 0.7 m elsewhere)
//   gw, bw: width of the level grass beside it and of the bank down to the water, dm. The water keeps a few metres and winds, as in photographs.
// Run after build-cheonggyecheon.mjs. Usage: node scripts/build-seongbukcheon.mjs [--check]
import fs from 'node:fs';
import { decodeChunk, decodeTerrainTile, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';
import { parseStreetTrees } from '../src/street-trees.js';
import { places, RISE } from './lib/cheonggye-places.mjs';
import { BROOK_BRIDGES } from './lib/cheonggye-decks.mjs';
import { streetside } from './lib/cheonggye-street.mjs';

const at = f => new URL('../' + f, import.meta.url), json = f => JSON.parse(fs.readFileSync(at(f), 'utf8'));
const M = json('data/seongbukcheon-line.json'), OUT = at('public/data/seongbukcheon.json'), CHECK = process.argv.includes('--check');
const STEP = 5, DEPTH = 5, PATH = 3, FOOT = .7, PAVE = 2.2, HOUSE = 1.6, LEAST = 6, { hypot, min, max, abs, floor, round, sin, sqrt } = Math;
const lerp = (A, s) => { const i = max(1, A.findIndex(a => a[0] >= s)), [a, u] = A[i - 1], [b, v] = A[i]; return u + (v - u) * min(1, max(0, (s - a) / (b - a))); };
const mean = (a, r) => a.map((_, i) => { const w = a.slice(max(0, i - r), i + r + 1); return w.reduce((s, v) => s + v, 0) / w.length; });
const least = (a, r) => a.map((_, i) => min(...a.slice(max(0, i - r), i + r + 1)));

// samples along the mapped line, eased round its corners, down to the north wall of the Cheonggyecheon
const cg = json('public/data/cheonggyecheon.json').s;
const wall = cg.map((p, i) => { const a = cg[max(0, i - 1)], b = cg[min(cg.length - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [p[0] + (b[1] - a[1]) / l * p[3], p[1] - (b[0] - a[0]) / l * p[3], i]; });
let S = []; { let s = 0, n = 0; const L = M.line; for (let i = 1; i < L.length; i++) { const [a, b] = L[i - 1], [c, d] = L[i], l = hypot(c - a, d - b); for (; n <= s + l; n += STEP) S.push([a + (c - a) * (n - s) / l, b + (d - b) * (n - s) / l]); s += l; } }
{ const x = mean(S.map(p => p[0]), 3), z = mean(S.map(p => p[1]), 3); S = S.map((p, i) => i < 3 || i > S.length - 4 ? p : [x[i], z[i]]); }
// metres past the north wall of the Cheonggyecheon, negative before it. The two meet at a slant: the line runs in until both corners have passed
const inside = (x, z) => { let k = 1; for (let i = 1; i < wall.length; i++) if (hypot(wall[i][0] - x, wall[i][1] - z) < hypot(wall[k][0] - x, wall[k][1] - z)) k = i; const a = wall[k - 1], b = wall[min(wall.length - 1, k + 1)], l = hypot(b[0] - a[0], b[1] - a[1]); return ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / l; };
const past = S.findIndex(([x, z]) => x > 4200 && inside(x, z) > 1); if (past > 0) S.length = past + 1;
const N = S.length, dir = i => { const a = S[max(0, i - 1)], b = S[min(N - 1, i + 1)], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, nrm = i => { const [u, v] = dir(i); return [-v, u]; };

const roads = [], houses = [], seen = new Set();
for (const [x, z] of S) for (const a of [-60, 60]) for (const b of [-60, 60]) { const k = floor((x + a) / 500) + '_' + floor((z + b) / 500); if (seen.has(k)) continue; seen.add(k); const c = decodeChunk(Uint8Array.from(fs.readFileSync(at(`public/chunks/c_${k}.bin`))).buffer); roads.push(...c.roads); houses.push(...c.buildings.map(h => Array.from(h.pts).flat())); }
// room beside each sample: [left, right] metres to a street that runs along, or a house
const room = S.map(([x, z], i) => { const [u, v] = dir(i), out = [40, 40], put = (px, pz, less) => { const along = (px - x) * u + (pz - z) * v, o = (px - x) * -v + (pz - z) * u; if (abs(along) < 4) { const q = o > 0 ? 0 : 1; out[q] = min(out[q], abs(o) - less); } };
  for (const r of roads) if (r.c <= 5 && !(r.flags & RFLAG_BRIDGE)) for (let k = 0; k + 3 < r.pts.length; k += 2) { const [a, b, c, d] = r.pts.slice(k, k + 4), l = hypot(c - a, d - b); if (hypot((a + c) / 2 - x, (b + d) / 2 - z) > l / 2 + 50 || !l || abs(((c - a) * u + (d - b) * v) / l) < .8) continue; for (let t = 0; t <= l; t += 2) put(a + (c - a) * t / l, b + (d - b) * t / l, r.w / 2 + PAVE); }
  for (const h of houses) if (hypot(h[0] - x, h[1] - z) < 110) for (let k = 0, j = h.length - 2; k < h.length; j = k, k += 2) { const l = hypot(h[k] - h[j], h[k + 1] - h[j + 1]); for (let t = 0; t <= l; t += 1.5) put(h[j] + (h[k] - h[j]) * t / (l || 1), h[j + 1] + (h[k + 1] - h[j + 1]) * t / (l || 1), HOUSE); }
  return out; });
// where the mapped path runs: metres to the side, + left
const path = S.map(([x, z], i) => { const [u, v] = dir(i), o = []; for (const g of M.paths) for (let k = 1; k < g.length; k++) { const [a, b] = g[k - 1], [c, d] = g[k], A = (a - x) * u + (b - z) * v, B = (c - x) * u + (d - z) * v; if (A > 0 === B > 0) continue; const t = A / (A - B), q = (a + (c - a) * t - x) * -v + (b + (d - b) * t - z) * u; if (abs(q) < 15) o.push(q); } return [o.filter(q => q > 0), o.filter(q => q < 0).map(q => -q)].map(a => a.length ? max(...a) : 0); });
// the path changes sides near Seongbuk 3 Bridge. Where the map has it on neither side it runs on along both, with stepping stones between
const none = path.map(p => !p[0] && !p[1]), walks = [0, 1].map(q => { const on = path.map((p, i) => p[q] || none[i] ? 1 : 0), full = on.map((_, i) => { const w = on.slice(max(0, i - 5), i + 6); return w.reduce((s, v) => s + v, 0) * 2 >= w.length ? PATH : FOOT; }); return mean(full, 3); });
const side = q => { const want = S.map((_, i) => max(M.width.m / 2, path[i][q] ? path[i][q] + PATH / 2 + .1 : 0)); return want.map((w, i) => max(LEAST, min(w, 13.5, room[i][q]))); };
let W = [side(0), side(1)].map(a => mean(least(a, 2), 3));
// one wall gives way where the other stands far out, so the channel stays within the reported width
W = W.map((a, q) => a.map((v, i) => { const over = v + W[1 - q][i] - 26; return over > 0 && !path[i][q] ? v - over : v; }));

const tiles = new Map(), ground = (x, z) => { const k = floor(x / 1000) + '_' + floor(z / 1000); if (!tiles.has(k)) tiles.set(k, decodeTerrainTile(Uint8Array.from(fs.readFileSync(at(`public/chunks/height_${k}.bin`))).buffer, 1)); const t = tiles.get(k); return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover); };
const top = S.map((_, i) => lerp(M.base.at, i * STEP) + DEPTH);
const edge = [1, -1].flatMap((sg, q) => [.6, 4, 9, 15].map((d, k) => { const a = S.map(([x, z], i) => { const [nx, nz] = nrm(i), o = sg * (W[q][i] + d); return ground(x + nx * o, z + nz * o); }); return k ? a : mean(a, 2); }));

// bridges: streets and footbridges across the line
const cross = [];
for (const r of roads) { if (r.c > 4 && !(r.flags & RFLAG_BRIDGE)) continue; for (let k = 0; k + 3 < r.pts.length; k += 2) { const [a, b, c, d] = r.pts.slice(k, k + 4); for (let i = 0; i + 1 < N; i++) { const [p, q] = S[i], e = S[i + 1][0] - p, f = S[i + 1][1] - q, D = (c - a) * f - (d - b) * e; if (!D) continue; const t = ((p - a) * f - (q - b) * e) / D, w = ((p - a) * (d - b) - (q - b) * (c - a)) / D; if (t < 0 || t > 1 || w < 0 || w > 1) continue; const [u, v] = dir(i), l = hypot(c - a, d - b) || 1, sn = max(.35, abs(u * (d - b) - v * (c - a)) / l); if (r.c > 4 && sn < .6) continue; const h = min(30, r.w / 2 / sn + 1.5); cross.push([(i + w) * STEP - h, (i + w) * STEP + h]); } } }
cross.sort((a, b) => a[0] - b[0]); const masks = []; for (const c of cross) { const m = masks.at(-1); if (m && c[0] <= m[1] + 2) m[1] = max(m[1], c[1]); else masks.push([...c]); }

const r1 = v => round(v * 10) / 10, dm = v => round(v * 10), cm = v => round(v * 100);
// tiers of seats at Seongbuk-gu Office between Haneul Bridge and Barammadang Bridge (mediahub.seoul.go.kr/archives/2015670), the path in front
const stands = [[1072, 1152, 1]], SEATS = 6 * .8; for (const [a, b] of stands) for (let i = 0; i < N; i++) { const f = min(1, max(0, (i * STEP - a + 8) / 8), max(0, (b + 8 - i * STEP) / 8)); walks[0][i] = min(W[0][i] - 1, walks[0][i] + (PATH + SEATS - walks[0][i]) * f); }
// the round stone plaza over the water on the other bank, below Donam-dong church, with a paved slope behind it (the same photographs, sizes estimated)
const plaza = [[1082, 1148, -1, 2.8, 3, 1096, 1143]]; for (const [a, b] of plaza) for (let i = 0; i < N; i++) { const u = (i * STEP - (a + b) / 2) / ((b - a) / 2); if (abs(u) < 1) walks[1][i] = max(walks[1][i], (W[1][i] - .6) * sqrt(1 - u * u)); }
const paved = i => { const s = i * STEP, [a, b] = stands[0]; return min(1, max(0, (s - a + 12) / 12), max(0, (b + 12 - s) / 12)); }; // no grass here: water from wall to wall
// below CYCLE both banks have a path: the mapped one on the west bank (Sinseol-dong) is the red one that bicycles and walkers share, and across the
// water a green one for walkers begins (photographs, opinionnews.co.kr 142996, and of a walker, December 2026). Its start and width are estimates
const CYCLE = 2480; for (let i = CYCLE / STEP - 2; i < N; i++) walks[1][i] = max(walks[1][i], min(PATH, FOOT + (PATH - FOOT) * (i - CYCLE / STEP + 2) / 2));
// the water winds: 3 to 5.5 m of it show between two level strips of grass and reeds, the bank itself is SHORE wide. In the lower reach through
// Yongdu-dong and Sinseol-dong it lies broad and still, about 8.5 m, with narrow green edges (photograph, opinionnews.co.kr 142996), and under the last
// bridge it reaches from path to path, with a ford of stepping stones (JOIN) as in photographs of a walker, December 2026. The metres are estimates.
const JOIN = 3617.5, ramp = (s, a, b) => min(1, max(0, (s - a) / (b - a)));
const SHORE = 1.6, bank = [[], []], grass = [[], []];
S.forEach((_, i) => { const s = i * STEP, left = W[0][i] + W[1][i] - walks[0][i] - walks[1][i], low = ramp(s, 2850, 2960), bed = max(1.4, min(left * (.4 + .22 * low), 4.2 + 4.3 * low + .9 * sin(s / 37) + .5 * sin(s / 13)) - 1.14 * SHORE), rest = max(0, left - bed - 2 * SHORE), lean = .5 + .3 * sin(s / 71) + .12 * sin(s / 29 + 1), w = min(SHORE, (left - bed) / 2), k = 1 - paved(i), g = k * (1 - ramp(s, 3575, 3602)); bank[0].push(max(.3, w * (.2 + .8 * k))); bank[1].push(max(.3, w * (.2 + .8 * k))); grass[0].push(rest * lean * g); grass[1].push(rest * (1 - lean) * g); });
const out = { v: 1, source: M.source, flags: 'estimated width, depth and banks', step: STEP, depth: DEPTH, walk: PATH, sill: -1, rail: 0, at: 22770, // 495 riffles of the shader, so they fall where the rocks stand
  s: S.map(([x, z], i) => [r1(x), r1(z), r1(W[0][i]), r1(W[1][i]), r1(top[i]), r1(edge[3][i]), r1(edge[7][i])]),
  edge: S.map((_, i) => edge.map(a => cm(a[i] - r1(top[i])))), wk: walks.map(a => a.map(dm)), bw: bank.map(a => a.map(dm)), gw: grass.map(a => a.map(dm)), stands, plaza, cross: masks.map(c => c.map(r1)) };
// railings: open at every bridge, along both edges of its deck. The top of the wall follows the pavement as it is drawn
const street = await streetside({ rows: out.s, across: S.map(() => 0), surveyed: { south: [], north: [] }, kerbs: [[], []], depth: DEPTH, bridges: BROOK_BRIDGES, brook: true });
out.street = street.file; for (const d of out.street.deck) if (d[0] >= 3600) for (let i = 1, y0 = d[2], y1 = d.at(-2), x0 = d[1], x1 = d.at(-3); i < d.length; i += 3) d[i + 1] = round((y0 + (y1 - y0) * (d[i] - x0) / (x1 - x0)) * 100) / 100; // the last deck is level between its ends, the ground beside it is not
 for (const [q, k] of [[0, 0], [1, 4]]) out.edge.forEach((e, i) => { const y = street.pave[q][i]; if (y > -1e8) e[k] = max(e[k], cm(y - r1(top[i]))); });
Object.assign(out, places({ ...out, cross: [...out.cross, ...street.feet].sort((a, b) => a[0] - b[0]) })); // no stair under a footbridge
{ const [a, , sg] = plaza[0], i = a / STEP | 0, up = out.s[i][4] + out.edge[i][sg > 0 ? 0 : 4] / 100, n = round((up - out.s[i][4] + DEPTH - .4) / RISE); out.stairs = [...out.stairs.filter(([s, g]) => g !== sg || abs(s - a) > 40), [a, sg, n, cm(up) / 100]].sort((p, q) => p[0] - q[0]); } // down to the plaza
out.rows = [...out.rows.filter(r => abs(r - JOIN) > 25), JOIN];
out.ford = [3612.9, 3621.8, 3633, .27, .7]; // the ford under the last bridge as public/props-ext/stream-mouth.js draws it: slab from, slope from, slope to, height, half a stone
// its own walls end where they reach that wall: [from, to, side], and the two corners for build-cheonggyecheon.mjs
out.mouth = [1, -1].map((sg, q) => { const pt = s => { const i = min(N - 2, floor(s / STEP)), t = s / STEP - i, f = k => out.s[i][k] + (out.s[i + 1][k] - out.s[i][k]) * t, [nx, nz] = nrm(i); return [f(0) + nx * sg * f(2 + q), f(1) + nz * sg * f(2 + q)]; }; let s = (N - 30) * STEP; while (s < (N - 1) * STEP && inside(...pt(s)) < 0) s += .25; (out.join ||= []).push(pt(s).map(r1)); return [r1(s), (N - 1) * STEP + 1, sg]; });
// Trees between the coping and the street on both banks: the species of the Seoul street tree survey 2026 (50 m cells: cherry along the upper
// 1.7 km, ginkgo below). The survey gives no side and no spacing: 9 m, an estimate. Not at bridges, stairs, or where the pavement is too narrow.
const grid = parseStreetTrees(Uint8Array.from(fs.readFileSync(at('public/data/seoul-street-trees.bin'))).buffer), trees = [];
for (const [q, sg] of [[0, 1], [1, -1]]) for (let s = 12 + q * 4.5, k = 0; s < (N - 3) * STEP; s += 9, k++) {
  const i = floor(s / STEP), t = s / STEP - i, f = j => out.s[i][j] + (out.s[i + 1][j] - out.s[i][j]) * t, [nx, nz] = nrm(i), w = f(2 + q), o = sg * (w + 1.25), x = f(0) + nx * o, z = f(1) + nz * o, kind = grid.at(x, z);
  if (!kind || min(room[i][q], room[i + 1][q]) + PAVE < w + 1.9 || out.street.open[q].some(([a, b]) => s > a - 5 && s < b + 5) || out.stairs.some(([a, g]) => g === sg && s > a - 2 && s < a + 4) || out.mouth.some(([a, , g]) => g === sg && s > a - 4)) continue;
  if (sg > 0 && s > 1098 && s < 1132) continue; // the roofed rest place beside the office
  if (houses.some(h => { for (let k = 0, j = h.length - 2; k < h.length; j = k, k += 2) { const u = h[k] - h[j], v = h[k + 1] - h[j + 1], t = max(0, min(1, ((x - h[j]) * u + (z - h[j + 1]) * v) / (u * u + v * v || 1))); if (hypot(x - h[j] - u * t, z - h[j + 1] - v * t) < 2) return true; } return false; })) continue;
  trees.push(dm(x), dm(z), kind - 1);
}
const wood = JSON.stringify({ v: 1, source: '서울시 가로수 위치정보 2026 (서울 열린데이터광장, KOGL Type 1), species by 50 m cell. Side and spacing estimated', unit: 'x dm, z dm, kind (0 ginkgo, 1 broadleaf, 2 conifer, 3 plane, 4 cherry)', trees }) + '\n', TREES = at('public/data/seongbukcheon-trees.json');
const txt = JSON.stringify(out), wide = out.s.map(r => r[2] + r[3]).sort((a, b) => a - b), tall = out.edge.flatMap(e => [e[0], e[4]]).map(v => v / 100 + DEPTH - .4).sort((a, b) => a - b), q = (a, f) => a[floor((a.length - 1) * f)].toFixed(1);
console.log(`[seongbukcheon] ${N} samples (${((N - 1) * STEP / 1000).toFixed(2)} km), width ${q(wide, 0)} / ${q(wide, .5)} / ${q(wide, 1)} m, walls over the walk ${q(tall, 0)} / ${q(tall, .5)} / ${q(tall, 1)} m, ${out.cross.length} bridges, ${out.stairs.length} stairs, ${out.rows.length} rows of stones, ${trees.length / 3} trees (${trees.filter((v, i) => i % 3 === 2 && v === 4).length} cherries), ${txt.length} B`);
if (process.env.LIST) { S.forEach((_, i) => { if (i % 20 === 0) console.log(i * STEP, out.s[i].join(' '), 'room', room[i].map(r1).join('/'), 'path', path[i].map(r1).join('/'), 'wall', (out.edge[i][0] / 100 + 4.6).toFixed(1), (out.edge[i][4] / 100 + 4.6).toFixed(1)); }); console.log(JSON.stringify(out.cross)); const low = masks.map(([a, b]) => { const i = round((a + b) / 2 / STEP); return round((a + b) / 2) + ':' + (min(edge[0][min(N - 1, i)], edge[4][min(N - 1, i)]) - top[min(N - 1, i)] + DEPTH - .4 - .9).toFixed(1); }); console.log('headroom', low.join(' ')); }
if (CHECK) { if (fs.readFileSync(OUT, 'utf8') !== txt || fs.readFileSync(TREES, 'utf8') !== wood) { console.error('Run node scripts/build-seongbukcheon.mjs'); process.exit(1); } } else { fs.writeFileSync(OUT, txt); fs.writeFileSync(TREES, wood); }
