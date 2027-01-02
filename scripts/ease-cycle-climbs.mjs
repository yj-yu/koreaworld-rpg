#!/usr/bin/env node
/**
 * ease-cycle-climbs.mjs: no cycle path by the Han river climbs like a flight of stairs (terrain data only, runtime JS 0 B).
 *
 * Problem: grade-han-paths.mjs and lay-han-levee.mjs level most of the paths, but 2.6 of 99 km were left steeper than 15 %, some of them 50 %: where a path
 *   leaves the 10 m ground for a 1 m survey patch, at the foot of ramps and where a path was added later.
 *   1. The paths become a net of points every STEP metres. Each point moves as little as possible until no stretch climbs more than GRADE.
 *      Under streets, by buildings, in the water, at bridges and at the outer edge of a survey patch the ground stays, so a few short ramps stay steeper.
 *   2. The ground follows: level across the path in the 1 m patches and back to the old ground over FADE metres, or by the corners of the 10 m cells under the path.
 *   Corners that data/hangang/han-path-ground.json holds get their new height there as well, so grade-han-paths.mjs keeps it.
 *   The heights are ESTIMATES worked out from the ground beside them, no survey of the paths was used.
 * Order: after add-river-paths.mjs, grade-han-paths.mjs and lay-han-levee.mjs, before build-bank-heights.mjs and resnap-baked-ground.mjs.
 * The cells of the ground bend where a path crosses them, so the step runs five times and then reports what is left. --check: no more than LEFT metres are.
 * Usage: node scripts/ease-cycle-climbs.mjs [--check]
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { drawnGround, eachPatch, rimHeights } from './lib/survey-patches.mjs';
import { decodeChunk, decodeTerrainTile, quadFlip, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { inflateRawSync } from 'node:zlib';
import { decodeSlotRecords } from './patch-korea-buildings-overture.mjs';
import { readPacks } from './lib/regional-packs.mjs';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';
import { YARD, away } from './fit-ttukseom.mjs';
import { laneSpots } from './lib/lane-spots.mjs';
import { onYeouidoFloor } from './lib/yeouido-floor.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), CHECK = process.argv.includes('--check'), PASS = Number(process.argv.find(a => a.startsWith('--pass='))?.slice(7) ?? 5);
const LEFT = 1300, GRADE = .11, STEEP = .15, SPAN = 10, STEP = 2, REACH = 1400, MOST = 4, WIDE = 1, FADE = 5, WATER = 3, EDGE = 11, { floor, ceil, round, hypot, abs, min, max, sign } = Math;
const J = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')), man = J('public/chunks/manifest.json'), cycle = w => [3, 3.1, 2.1].some(q => abs(w - q) < .01);
const spine = J('public/data/hangang-water.json').spine.flatMap((p, i, A) => A[i + 1] ? Array.from({ length: 8 }, (_, k) => [p[0] + (A[i + 1][0] - p[0]) * k / 8, p[1] + (A[i + 1][1] - p[1]) * k / 8]) : [p]);
const { ground, wet, tileAt } = drawnGround(ROOT);
const grid = (S = 20) => { const m = new Map(); return { add(x0, z0, x1, z1, v) { for (let i = floor(x0 / S); i <= floor(x1 / S); i++) for (let j = floor(z0 / S); j <= floor(z1 / S); j++) { const k = i * 1e5 + j; (m.get(k) || m.set(k, []).get(k)).push(v); } }, at: (x, z) => m.get(floor(x / S) * 1e5 + floor(z / S)) || [] }; };
const far = (x, z, [a, b, c, d]) => { const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return hypot(a + u * t - x, b + v * t - z); };

const streets = grid(), homes = grid(), spans = grid(), paths = [];
const house = p => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = min(x0, p[i]); x1 = max(x1, p[i]); z0 = min(z0, p[i + 1]); z1 = max(z1, p[i + 1]); } homes.add(x0 - 3, z0 - 3, x1 + 3, z1 + 3, p); };
const street = (p, w) => { for (let i = 2; i < p.length; i += 2) { const R = w / 2 + 1.5, s = [p[i - 2], p[i - 1], p[i], p[i + 1], R]; streets.add(min(s[0], s[2]) - R - 15, min(s[1], s[3]) - R - 15, max(s[0], s[2]) + R + 15, max(s[1], s[3]) + R + 15, s); } };
for (const { file, tx, tz } of Object.values(man.chunks)) {
  if (!spine.some(p => hypot(p[0] - tx * 500 - 250, p[1] - tz * 500 - 250) < REACH + 700)) continue;
  const c = decodeChunk(Uint8Array.from(fs.readFileSync(path.join(DIR, file))).buffer), close = spine.some(p => hypot(p[0] - tx * 500 - 250, p[1] - tz * 500 - 250) < REACH);
  for (const r of c.roads) {
    const p = r.pts, bridge = r.flags & RFLAG_BRIDGE, last = p.length - 2;
    if (bridge) for (const i of [0, last]) spans.add(p[i] - 3, p[i + 1] - 3, p[i] + 3, p[i + 1] + 3, [p[i], p[i + 1]]);
    else if (r.c <= 5) street(p, r.w);
    else if (r.c === 7 && cycle(r.w) && close) paths.push([p, r.w]);
  }
  for (const b of c.buildings) house(b.pts);
}
// Guri, Goyang, Gimpo and Hanam: the nationwide roads and buildings beside the Seoul chunks
const packs = []; for (let a = -3; a <= 2; a++) for (let b = -2; b <= 1; b++) if (fs.existsSync(path.join(ROOT, `public/korea/r_${a}_${b}.bin`))) packs.push(a, b);
for (const [k, t] of readPacks(path.join(ROOT, 'public/korea'), packs)) { if (man.chunks[k]) continue; const [tx, tz] = k.split(',').map(Number), close = spine.some(p => hypot(p[0] - tx * 500 - 250, p[1] - tz * 500 - 250) < REACH);
  for (const r of t.roads) { const p = r.pts, last = p.length - 2; if (r.fl & RFLAG_BRIDGE) spans.add(p[0] - 3, p[1] - 3, p[0] + 3, p[1] + 3, [p[0], p[1]]), spans.add(p[last] - 3, p[last + 1] - 3, p[last] + 3, p[last + 1] + 3, [p[last], p[last + 1]]);
    else if (r.c <= 5) street(p, r.w10 / 10); else if (r.c === 7 && (r.w10 === 30 || r.w10 === 31 && close)) paths.push([p, r.w10 / 10]); } }
for (let i = 0; i < packs.length; i += 2) { const f = path.join(ROOT, `public/korea/m_${packs[i]}_${packs[i + 1]}.bin`); if (!fs.existsSync(f)) continue; const raw = inflateRawSync(fs.readFileSync(f));
  for (let k = 0; k < 1024; k++) { const from = raw.readUInt32LE(4 + k * 4), to = raw.readUInt32LE(8 + k * 4), tx = packs[i] * 32 + (k & 31), tz = packs[i + 1] * 32 + (k >> 5); if (to - from > 2 && spine.some(p => hypot(p[0] - tx * 500 - 250, p[1] - tz * 500 - 250) < REACH + 700)) for (const r of decodeSlotRecords(raw.subarray(from, to), 0, to - from, tx, tz).recs) house(r.pts); } }
const road = (x, z) => streets.at(x, z).reduce((m, s) => min(m, far(x, z, s) - s[4]), 99); // metres beyond the verge of the nearest street
const home = (x, z) => homes.at(x, z).reduce((m, p) => { let hit = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { m = min(m, far(x, z, [p[j], p[j + 1], p[i], p[i + 1]])); if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) hit = !hit; } return hit ? -1 : m; }, 99);
const fineAt = (x, z) => tileAt(x, z)?.fine?.get(floor(x / 50) * 2048 + floor(z / 50));
const yard = (x, z) => away(x, z, YARD) < 16; // the level pool yard of Ttukseom (fit-ttukseom.mjs)
// Spot heights of the 1:5,000 map that the survey patches were fitted to: measured, so they stay (tests/han-bank-survey.mjs). 0 up to 2 m from one, 1 from 7 m.
const spotHeights = [...J('tests/han-bank-anchors.json'), ...J('tests/han-bank-extension.json')].filter(([x, z]) => !laneSpots.some(s => hypot(s.x - x, s.z - z) < 1)), measured = grid(); for (const [x, z] of spotHeights) measured.add(x - 8, z - 8, x + 8, z + 8, [x, z]);
const unmeasured = (x, z) => measured.at(x, z).reduce((m, [a, b]) => min(m, max(0, (hypot(x - a, z - b) - 2) / 5)), 1);
// 0 up to 2 m from the outer edge of a survey patch, 1 from EDGE metres in
const inland = (x, z) => { const u = x - floor(x / 50) * 50, v = z - floor(z / 50) * 50; if (min(u, v) > EDGE && max(u, v) < 50 - EDGE) return 1; for (let d = 0; d < EDGE; d++) for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) if (!fineAt(x + a * (d + .5), z + b * (d + .5))) return max(0, d - 2) / (EDGE - 2); return 1; };
const props = new Set(propTerrainVertices(ROOT).reduce((o, v, i, A) => (i % 2 ? o.push(A[i - 1] + ',' + v) : 0, o), []));
const raw = new Map(), rawAt = (x, z) => { const k = floor(x / 1000) + '_' + floor(z / 1000); if (!raw.has(k)) { const f = path.join(DIR, `height_${k}.bin`); const b = fs.existsSync(f) && fs.readFileSync(f), t = b && decodeTerrainTile(b, 0, null, false); if (t) for (const [q, at] of rimHeights(b)) t.heights[q] = b.readInt16LE(at) / 100; raw.set(k, t || null); } const t = raw.get(k); return t ? t.heights[round((z - t.z0) / 10) * t.n + round((x - t.x0) / 10)] : NaN; };
// Corners that may move. The river bank is drawn lower than the tile has it: such a corner would not follow.
const free = new Map(), loose = (x, z) => { const k = x + ',' + z; if (!free.has(k)) { const t = tileAt(x, z), q = t && round((z - t.z0) / 10) * t.n + round((x - t.x0) / 10); free.set(k, !!t && ![0, -1].some(a => [0, -1].some(b => fineAt(x + a, z + b))) && t.cover[q] !== WATER && abs(t.heights[q] - rawAt(x, z)) < .06 && !props.has(k) && !yard(x, z) && road(x, z) > 1 && home(x, z) > 2); } return free.get(k); };
const tri = (x, z) => { const t = tileAt(x, z); if (!t) return []; const i = floor(x / 10) * 10, j = floor(z / 10) * 10, a = (x - i) / 10, b = (z - j) / 10, flip = quadFlip(t.heights, t.cover, round((j - t.z0) / 10) * t.n + round((i - t.x0) / 10), t.n); return flip ? a > b ? [[i, j, 1 - a], [i + 10, j, a - b], [i + 10, j + 10, b]] : [[i, j, 1 - b], [i, j + 10, b - a], [i + 10, j + 10, a]] : a + b <= 1 ? [[i, j, 1 - a - b], [i + 10, j, a], [i, j + 10, b]] : [[i + 10, j + 10, a + b - 1], [i, j + 10, 1 - a], [i + 10, j, 1 - b]]; };

// 1. the net
const N = [], pairs = [], spot = new Map(), lines = [];
for (const [p, w] of paths) { const line = []; let was = -1;
  for (let i = 2; i < p.length; i += 2) { const dx = p[i] - p[i - 2], dz = p[i + 1] - p[i - 1], L = hypot(dx, dz), n = max(1, round(L / STEP));
    for (let s = i > 2 ? 1 : 0; s <= n; s++) { const x = p[i - 2] + dx * s / n, z = p[i - 1] + dz * s / n, y = ground(x, z); if (!Number.isFinite(y)) { was = -1; line.push(-1); continue; }
      const q = N.push({ x, z, y, old: y, w, pin: false, near: [] }) - 1; line.push(q); if (was >= 0) { const d = hypot(x - N[was].x, z - N[was].z); pairs.push([was, q, d * GRADE]); N[was].near.push(q); N[q].near.push(was); } was = q;
      const k = floor(x / 3) + ',' + floor(z / 3); (spot.get(k) || spot.set(k, []).get(k)).push(q); } } lines.push(line); }
N.forEach((a, i) => { const u = floor(a.x / 3), v = floor(a.z / 3); for (let s = -1; s < 2; s++) for (let t = -1; t < 2; t++) for (const j of spot.get((u + s) + ',' + (v + t)) || []) { const d = hypot(a.x - N[j].x, a.z - N[j].z); if (j > i && d < 2.6 && !a.near.includes(j)) { pairs.push([i, j, d * GRADE + .05]); a.near.push(j); N[j].near.push(i); } } });
let climbs = 0; const steepAt = () => { climbs = 0; const out = new Set(), n = SPAN / STEP; for (const L of lines) for (let i = 0; i + n < L.length; i++) { const a = N[L[i]], b = N[L[i + n]]; if (a && b && abs(a.y - b.y) > STEEP * hypot(a.x - b.x, a.z - b.z)) { climbs += STEP; for (let k = i; k <= i + n; k++) if (L[k] >= 0) out.add(L[k]); } } return out; };
const steep = steepAt(), long = climbs, work = new Set(), todo = [...steep].map(i => [i, 0]); // the steep stretches and 60 m round them
for (const i of steep) work.add(i); for (let h = 0; h < todo.length; h++) { const [i, d] = todo[h]; if (d < 30) for (const j of N[i].near) if (!work.has(j)) { work.add(j); todo.push([j, d + 1]); } }
for (let i = 0; i < N.length; i++) { const q = N[i]; if (!work.has(i)) { q.pin = true; continue; }
  q.pin = wet(q.x, q.z) || road(q.x, q.z) < .5 || home(q.x, q.z) < 2 || onYeouidoFloor(q.x, q.z) || yard(q.x, q.z) || unmeasured(q.x, q.z) < .3 || spans.at(q.x, q.z).some(([x, z]) => hypot(x - q.x, z - q.z) < 3) || (fineAt(q.x, q.z) ? inland(q.x, q.z) < .5 : tri(q.x, q.z).filter(([x, z, a]) => a > .15 && !loose(x, z)).length > 1); }
const live = pairs.filter(([a, b]) => !(N[a].pin && N[b].pin));
for (let n = 0; n < 3000; n++) { let left = 0; for (let k = 0; k < live.length; k++) { const [i, j, m] = live[n & 1 ? live.length - 1 - k : k], a = N[i], b = N[j], d = a.y - b.y, o = abs(d) - m; if (o < .004) continue; left++; const e = sign(d) * o * (a.pin || b.pin ? 1 : .5); if (!a.pin) a.y -= e; if (!b.pin) b.y += e; } if (!left) break; }
for (const q of N) q.y = max(q.old - MOST, min(q.old + MOST, q.y));

// 2. the ground: corners of the 10 m cells, moved as little as the path asks for
const turn = [...work].filter(i => !N[i].pin), corners = new Map(), rows = [];
for (const i of turn) { const q = N[i]; if (fineAt(q.x, q.z)) continue; for (const s of [-1, 0, 1]) { const o = N[q.near[0]] || q, L = hypot(o.x - q.x, o.z - q.z) || 1, x = q.x - (o.z - q.z) / L * s * 1.4, z = q.z + (o.x - q.x) / L * s * 1.4; if (!fineAt(x, z)) rows.push([tri(x, z), q]); } }
for (const [T] of rows) for (const [x, z] of T) { const k = x + ',' + z; if (!corners.has(k)) { const t = tileAt(x, z), h = t.heights[round((z - t.z0) / 10) * t.n + round((x - t.x0) / 10)]; corners.set(k, { x, z, h, old: h, loose: loose(x, z) }); } }
for (const r of rows) r[0] = r[0].map(([x, z, a]) => [corners.get(x + ',' + z), a]);
// Each free corner takes the height of the path beside it, so the ground lies level across it. Where a street holds the corners on one side, the free ones make up for it by PLAY at most.
const PLAY = .8, about = new Map(); for (const i of work) { const q = N[i], k = floor(q.x / 12) + ',' + floor(q.z / 12); (about.get(k) || about.set(k, []).get(k)).push(q); }
for (const c of corners.values()) { let y = 0, all = 0, by = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of about.get((floor(c.x / 12) + a) + ',' + (floor(c.z / 12) + b)) || []) { const d = hypot(q.x - c.x, q.z - c.z); if (d > 11) continue; const w = 1 / (d * d + 2); y += w * q.y; all += w; by = max(by, abs(q.y - q.old)); } c.loose &&= by > .12; c.to = c.h = c.loose ? max(c.old - MOST, min(c.old + MOST, y / all)) : c.old; }
for (let n = 0; n < 200; n++) { for (const [T, q] of rows) { let y = 0, a2 = 0; for (const [c, a] of T) { y += c.h * a; if (c.loose) a2 += a * a; } if (a2 < .02) continue; const e = (q.y - y) * .5 / max(a2, .3); for (const [c, a] of T) if (c.loose) c.h = max(c.to - PLAY, min(c.to + PLAY, c.h + e * a)); } for (const c of corners.values()) c.h += (c.to - c.h) * .02; }
// No new wall at the edge of a survey patch: corners beside one stay within BANK of their neighbours, or as steep as they were.
const BANK = .4, rims = [...corners.values()].filter(c => c.loose && [-25, -15, -5, 5, 15, 25].some(a => [-25, -15, -5, 5, 15, 25].some(b => fineAt(c.x + a, c.z + b)))), hill = (x, z) => { const c = corners.get(x + ',' + z); if (c) return [c.h, c.old]; const t = tileAt(x, z); if (!t) return null; const h = t.heights[round((z - t.z0) / 10) * t.n + round((x - t.x0) / 10)]; return [h, h]; };
for (let n = 0; n < 60; n++) { let over = 0; for (const c of rims) for (const [a, b] of [[10, 0], [-10, 0], [0, 10], [0, -10]]) { const o = hill(c.x + a, c.z + b); if (!o) continue; const most = max(BANK * 10, abs(c.old - o[1])), d = c.h - o[0]; if (abs(d) > most + .02) { over++; c.h -= (d - sign(d) * most) * .6; } } if (!over) break; }
const plane = [...corners.values()].filter(c => c.loose && abs(c.h - c.old) > .05);
// 1 m patches: the nearest point of the path rules
const bed = new Map();
for (const i of turn) { const q = N[i]; if (!fineAt(q.x, q.z)) continue; const moved = q.near.concat(i).some(j => abs(N[j].y - N[j].old) > .04); if (!moved) continue; const o = N[q.near[0]] || q, n = STEP;
  for (const j of q.near) { const b = N[j]; for (let s = 0; s < n; s++) { const t = s / n, X = q.x + (b.x - q.x) * t, Z = q.z + (b.z - q.z) * t, y = q.y + (b.y - q.y) * t, r = q.w / 2 + WIDE; if (hypot(b.x - q.x, b.z - q.z) > 3) break;
    for (let x = ceil(X - r - FADE); x <= X + r + FADE; x++) for (let z = ceil(Z - r - FADE); z <= Z + r + FADE; z++) { const d = hypot(x - X, z - Z), k = x + ',' + z, was = bed.get(k); if (d < r + FADE && (!was || d < was[0])) bed.set(k, [d, y, r, x, z]); } } } }
const fine = [];
for (const [d, y, r, x, z] of bed.values()) { if (!fineAt(x, z) && !fineAt(x - 1, z) && !fineAt(x, z - 1)) continue; const old = ground(x, z), f = max(0, min(1, (r + FADE - d) / FADE)), g = f * f * (3 - 2 * f) * inland(x, z) * min(1, unmeasured(x, z)) * max(0, min(1, road(x, z) / 2)) * max(0, min(1, (home(x, z) - .5) / 2)) * (wet(x, z) || yard(x, z) ? 0 : 1), h = old + (y - old) * g; if (abs(h - old) > .03) fine.push([x, z, h]); }
// No wall between two paths that lie side by side on a slope: where the bank would turn steeper than WALL and was not, the ground round it moves less (tests/han-bank-survey.mjs).
const WALL = .95, NEAR = 4, bank = new Map(fine.map(p => [p[0] + ',' + p[1], { p, old: ground(p[0], p[1]), to: p[2], k: 1 }])), now = (x, z) => bank.get(x + ',' + z)?.p[2] ?? ground(x, z), slope = (h, x, z) => hypot(h(x + 1, z) - h(x - 1, z), h(x, z + 1) - h(x, z - 1)) / 2;
for (const c of bank.values()) c.was = slope(ground, c.p[0], c.p[1]);
for (let n = 0; n < 60; n++) {
  const less = new Set(); for (const c of bank.values()) { const [x, z] = c.p; if (!(slope(now, x, z) > max(WALL, c.was + .02))) continue; for (let a = -NEAR; a <= NEAR; a++) for (let b = -NEAR; b <= NEAR; b++) { const o = hypot(a, b) <= NEAR && bank.get(x + a + ',' + (z + b)); if (o) less.add(o); } }
  if (!less.size) break; for (const o of less) { o.k *= .9; o.p[2] = o.old + (o.to - o.old) * o.k; }
}
for (let i = fine.length - 1; i >= 0; i--) if (abs(fine[i][2] - ground(fine[i][0], fine[i][1])) <= .03) fine.splice(i, 1);
console.log(`[cycle-climbs] ${long} m of ${round(lines.reduce((s, l) => s + l.length, 0) * STEP / 1000)} km climb more than ${STEEP * 100} % over ${SPAN} m`);
if (CHECK) process.exit(long > LEFT ? 1 : 0);
if (!PASS || !plane.length && !fine.length) process.exit(0);
console.log(`[cycle-climbs] ${plane.length} corners of the 10 m ground and ${fine.length} points of the survey patches move`);

const store = J('data/hangang/han-path-ground.json'), held = new Map(); store.rows.forEach((r, i) => r.slice(2).forEach((h, k) => h !== null && held.set(r[0] + k * 10 + ',' + r[1], [i, k + 2])));
const edits = new Map(), open = k => { if (!edits.has(k)) { const f = path.join(DIR, `height_${k}.bin`); edits.set(k, fs.existsSync(f) ? { f, b: fs.readFileSync(f) } : null); } return edits.get(k); };
for (const { x, z, h } of plane) { const v = round(h * 10), at = held.get(x + ',' + z); if (at) store.rows[at[0]][at[1]] = v; else store.rows.push([x, z, v]);
  for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) { const e = open((floor(x / 1000) + a) + '_' + (floor(z / 1000) + b)); if (!e) continue; e.t ||= decodeTerrainTile(e.b); const { n, x0, z0 } = e.t, i = round((x - x0) / 10), j = round((z - z0) / 10); if (i >= 0 && j >= 0 && i < n && j < n) { const q = j * n + i, rim = (e.rim ||= rimHeights(e.b)).get(q); if (rim) e.b.writeInt16LE(v * 10, rim); e.b.writeInt16LE(v, 16 + q * 2); e.dirty = true; } } }
for (const { f, b, dirty } of [...edits.values()].filter(Boolean)) if (dirty) fs.writeFileSync(f, b);
store.rows.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
if (plane.length) fs.writeFileSync(path.join(ROOT, 'data/hangang/han-path-ground.json'), '{\n "note": ' + JSON.stringify(store.note) + ',\n "rows": [\n' + store.rows.map(r => '  ' + JSON.stringify(r)).join(',\n') + '\n ]\n}\n');
const moved = new Map(); let patched = 0;
for (const [x, z, h] of fine) for (const a of x % 50 ? [0] : [0, 1]) for (const b of z % 50 ? [0] : [0, 1]) { const k = (floor(x / 50) - a) + ',' + (floor(z / 50) - b); (moved.get(k) || moved.set(k, []).get(k)).push([(z - (floor(z / 50) - b) * 50) * 51 + x - (floor(x / 50) - a) * 50, round(h * 100)]); } // patches share their edges
for (const k of new Set([...moved.keys()].map(k => { const [i, j] = k.split(',').map(Number); return floor(i / 20) + '_' + floor(j / 20); }))) {
  const f = path.join(DIR, `height_${k}.bin`); if (!fs.existsSync(f)) continue; const b = fs.readFileSync(f);
  eachPatch(b, (i, j, h) => { for (const [q, v] of moved.get(i + ',' + j) || []) h[q] = v; return moved.has(i + ',' + j); }); fs.writeFileSync(f, b); patched++;
}
console.log(`[cycle-climbs] ${[...edits.values()].filter(e => e?.dirty).length} tiles of 10 m ground and ${patched} with survey patches written`);
spawnSync(process.execPath, [process.argv[1], `--pass=${PASS - 1}`], { stdio: 'inherit' });
