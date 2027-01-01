#!/usr/bin/env node
/**
 * fit-han-levee.mjs: the crest of the Han levee at the surveyed height of Gangbyeonbuk-ro and Olympic-daero (terrain data, runtime JS 0 B).
 *
 * raise-han-levee.mjs --rebuild guessed the crest from the streets and the park beside it. Against the lane heights of the NGII HD road
 * map (A2, KOGL Type 1) it stood 2 to 5.5 m too high, and its slopes carried that into the riverside parks. This step
 *   1. writes the surveyed heights into data/hangang/han-levee.json, every 10 m of each crest line. Where roads lie above one another
 *      the level that runs on along the line counts. The few points without a survey are filled in between their neighbours;
 *   2. lowers the ground the old crest had raised to what lay there before (--before) or to the new crest and its slopes, whichever
 *      is higher, and cuts ground that stands above the road back at 1:1, from 10 m beside it. The new crest itself is raised by raise-han-levee.mjs afterwards.
 *   3. lays the ground roads within 45 m of a crest line (the carriageways, their links and side roads) on the surveyed lanes themselves
 *      and leads those that go on into the city back to the ground there over 120 m:
 *      data/hangang/han-levee-beds.json holds those vertices, and raise-han-levee.mjs leaves them alone. Where two cross, the crest counts.
 * Buildings, streets of their own, ground under decks and separately fitted beds stay, as in raise-han-levee.mjs.
 * Usage: node scripts/fit-han-levee.mjs --survey=<hdmap dir with index.json and tiles/> --before=<dir with the height tiles of 44e329d3b>
 *        then node scripts/raise-han-levee.mjs, node scripts/fit-han-levee.mjs --ease and the bakes that read terrain. Both inputs live outside
 *        the repository. --ease only needs the repository: where two ground roads cross at different heights it eases the steps along them.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { decodeChunk, decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';

import { approachCeiling, approachFloor } from './lib/viaduct-ends.mjs';
import { banpoGrade } from './lib/banpo-grade.mjs';
import { laneCap } from './fit-cheongdam-south.mjs';
import { seongsuCeiling } from './lib/seongsu-grade.mjs';
import { hannamCeiling } from './lib/hannam-grade.mjs';
import { hannamDaeroCeiling } from './lib/hannam-daero-grade.mjs';
import { hannamRampsCeiling, hannamRampsFloor } from './lib/hannam-ramps-grade.mjs';
import { sites, siteOffset } from './lib/approach-grade.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/chunks'), CACHE = path.join(ROOT, 'data/hangang/han-levee.json'), BEDS = path.join(ROOT, 'data/hangang/han-levee-beds.json');
const opt = n => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3), SURVEY = opt('survey'), BEFORE = opt('before');
const EASE = process.argv.includes('--ease'); if (!EASE && (!SURVEY || !BEFORE)) throw Error('--survey=<dir> --before=<dir>');
const { floor, hypot, max, min, round, ceil } = Math, FLAT = 14, EDGE = 10, CUT = 24, STEEP = .08, NEAR = 45, BLEND = 120, BED = 12, CUTS = [[-6250, -5880, 3560, 3930], [-7430, -7070, 910, 1370]];
const limits = (x, z, y) => max(min(y, seongsuCeiling(x, z), hannamCeiling(x, z), hannamDaeroCeiling(x, z), hannamRampsCeiling(x, z), approachCeiling(x, z), laneCap(x, z)), approachFloor(x, z), hannamRampsFloor(x, z)); // room below decks, and the ground their ends stand on
// Ground fitted to an underpass: Mangwon, Jamsu, Ichon, Gayang and Seongsu.
const KEPT = [[-7480, -7020, 860, 1420], [1740, 1940, 6100, 6440], [-1140, -850, 5120, 5260], [-10670, -10530, 10, 80], [5450, 5640, 2980, 3180]];
// Where a ramp needs the ground higher than the deck beside it allows, the ground stays as those fits settled it.
const settled = (x, z) => approachFloor(x, z) > approachCeiling(x, z);
if (EASE) { ease(); process.exit(0); }

// Steps along a road: every pair of points 10 m apart on the middle and the edges of a ground road, and across it, may differ by at most
// LIMIT. A pair that differs more pulls the four terrain points round each end together, those of a crest carriageway least.
function ease() {
  const LIMIT = .1, H = new Map(), T = new Map(), first = new Map(), stiff = new Set(), pairs = [], J = JSON.parse(fs.readFileSync(CACHE, 'utf8')), B = JSON.parse(fs.readFileSync(BEDS, 'utf8')), near = new Set();
  const key = (i, j) => (i + 5000) * 20000 + j + 5000, tile = k => { if (!T.has(k)) { const f = path.join(DIR, `height_${k}.bin`); T.set(k, fs.existsSync(f) ? decodeTerrainTile(new Uint8Array(fs.readFileSync(f)).buffer) : null); } return T.get(k); };
  const at = (i, j) => { const k = key(i, j); if (!H.has(k)) { const t = tile(floor(i / 100) + '_' + floor(j / 100)), g = t && (j * 10 - t.z0) / 10 * t.n + (i * 10 - t.x0) / 10; H.set(k, t ? t.heights[g] : NaN); first.set(k, H.get(k)); if (!t || t.cover[g] === 3 || settled(i * 10, j * 10) || KEPT.some(([a, b, c, d]) => i * 10 >= a && i * 10 <= b && j * 10 >= c && j * 10 <= d)) stiff.add(k); } return k; };
  for (const l of J.lines) for (let i = 1; i < l.length; i += 3) for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) near.add((floor(l[i] / 50) + a) + ',' + (floor(l[i + 1] / 50) + b));
  const crest = new Set(); for (const l of J.lines) for (let i = 1; i < l.length; i += 3) for (let x = ceil((l[i] - l[0]) / 10); x <= (l[i] + l[0]) / 10; x++) for (let z = ceil((l[i + 1] - l[0]) / 10); z <= (l[i + 1] + l[0]) / 10; z++) if (hypot(x * 10 - l[i], z * 10 - l[i + 1]) < l[0] + 3) crest.add(key(x, z));
  const spot = (x, z) => { const i = floor(x / 10), j = floor(z / 10), u = x / 10 - i, v = z / 10 - j; return [[at(i, j), (1 - u) * (1 - v)], [at(i + 1, j), u * (1 - v)], [at(i, j + 1), (1 - u) * v], [at(i + 1, j + 1), u * v]].filter(c => c[1] > .001); };
  for (const k of new Set([...near].map(k => k.split(',').map(v => floor(v / 10)).join('_')))) { const f = path.join(DIR, `c_${k}.bin`); if (!fs.existsSync(f)) continue;
    for (const o of decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer).roads) if (o.c <= 5 && !(o.flags & 1)) { let last = null; for (let i = 2; i < o.pts.length; i += 2) { const [a, b, c, d] = o.pts.slice(i - 2, i + 2), L = hypot(c - a, d - b); if (L < 1) continue; const n = max(1, round(L / 10)), ux = (c - a) / L, uz = (d - b) / L, e = o.w * .4;
      for (let q = last ? 1 : 0; q <= n; q++) { const x = a + (c - a) * q / n, z = b + (d - b) * q / n; if (!near.has(floor(x / 50) + ',' + floor(z / 50))) { last = null; continue; }
        const p = [-e, 0, e].map(s => [spot(x - uz * s, z + ux * s), x, z]); if (last) for (let s = 0; s < 3; s++) pairs.push([last[s][0], p[s][0], max(4, hypot(x - last[s][1], z - last[s][2])) * LIMIT]); pairs.push([p[0][0], p[2][0], max(4, 2 * e) * LIMIT]); last = p; } } } }
  const h = s => { let y = 0; for (const [k, w] of s) y += H.get(k) * w; return y; }, ease = k => stiff.has(k) ? 0 : crest.has(k) ? .08 : 1;
  const hold = (k, y) => { const a = first.get(k); return max(a - 6, min(a + 6, y)); }; // never far from the survey
  let left = 0; for (let n = 0; n < 400; n++) { left = 0; for (const [p, q, m] of pairs) { const d = h(p) - h(q), over = Math.abs(d) - m; if (!(over > .02)) continue; left++; let g = 0; for (const [k, w] of p) g += w * w * ease(k); for (const [k, w] of q) g += w * w * ease(k); if (!g) continue; const f = Math.sign(d) * over / max(g, .3) * .7; for (const [k, w] of p) H.set(k, hold(k, H.get(k) - f * w * ease(k))); for (const [k, w] of q) H.set(k, hold(k, H.get(k) + f * w * ease(k))); } if (!left) break; }
  const moved = new Map(); let most = 0; for (const [k, y] of H) { const i = floor(k / 20000) - 5000, j = k % 20000 - 5000, x = i * 10, z = j * 10; const v = round(limits(x, z, y) * 10) / 10; if (Math.abs(v - first.get(k)) > .15 && !stiff.has(k) && Math.abs(y - first.get(k)) > .1) { moved.set(x + ',' + z, v); most = max(most, Math.abs(v - first.get(k))); } }
  let files = 0; for (const f of fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f))) { const [tx, tz] = f.match(/-?\d+/g).map(Number); if (tx < -18 || tx > 20 || tz < -7 || tz > 9) continue; const t = decodeTerrainTile(new Uint8Array(fs.readFileSync(path.join(DIR, f))).buffer); let n = 0; for (let g = 0; g < t.heights.length; g++) { const v = moved.get((t.x0 + g % t.n * 10) + ',' + (t.z0 + floor(g / t.n) * 10)); if (v !== undefined && Math.abs(t.heights[g] - v) > .05) { t.heights[g] = v; n++; } } if (n) { fs.writeFileSync(path.join(DIR, f), Buffer.from(encodeTerrainTile(t))); files++; } }
  const beds = new Map(B.rows.flatMap(([x, z, ...h]) => h.map((v, i) => [(x + i * 10) + ',' + z, v]))); for (const [k, v] of moved) beds.set(k, round(v * 10)); store(beds, B.note);
  console.log(`[fit-han-levee] eased ${moved.size} terrain points in ${files} tiles, by at most ${most.toFixed(1)} m; ${left} of ${pairs.length} pairs still over ${LIMIT * 100}%`);
}
function store(beds, note) {
  const rows = []; for (const [k, h] of [...beds].map(([k, h]) => [k.split(',').map(Number), h]).sort((a, b) => a[0][1] - b[0][1] || a[0][0] - b[0][0])) { const l = rows.at(-1); if (l && l[1] === k[1] && l[0] + (l.length - 2) * 10 === k[0]) l.push(h); else rows.push([...k, h]); }
  fs.writeFileSync(BEDS, JSON.stringify({ note, rows }) + '\n');
}
const profile = () => { // [x, z, dm] of every vertex a levee or ramp profile may raise
  const f = path.join(os.tmpdir(), `levee-${process.pid}.json`); execFileSync(process.execPath, [path.join(ROOT, 'scripts/raise-han-levee.mjs'), '--protect-out=' + f, '--protect-h'], { stdio: 'ignore' });
  const a = JSON.parse(fs.readFileSync(f, 'utf8')), m = new Map(); fs.unlinkSync(f); for (let i = 0; i < a.length; i += 3) m.set(a[i] + ',' + a[i + 1], a[i + 2] / 10); return m;
};
fs.writeFileSync(BEDS, '{"rows":[]}\n');
const was = profile();

// 1. surveyed crest
const J = JSON.parse(fs.readFileSync(CACHE, 'utf8')), lines = J.lines.map(l => {
  const p = [{ x: l[1], z: l[2], y: l[3], h: [] }];
  for (let i = 4; i < l.length; i += 3) { const a = p.at(-1), n = max(1, ceil(hypot(l[i] - a.x, l[i + 1] - a.z) / 10.5)); for (let k = 1; k <= n; k++) p.push({ x: a.x + (l[i] - a.x) * k / n, z: a.z + (l[i + 1] - a.z) * k / n, y: a.y + (l[i + 2] - a.y) * k / n, h: [] }); }
  return { hw: l[0], p };
});
const lanes = new Map(), grid = new Map(), cell = (x, z) => floor(x / 20) + ',' + floor(z / 20);
const ground = new Map(), before = (x, z) => { const k = floor(x / 1000) + '_' + floor(z / 1000); if (!ground.has(k)) { const f = path.join(BEFORE, `height_${k}.bin`); ground.set(k, fs.existsSync(f) ? decodeTerrainTile(new Uint8Array(fs.readFileSync(f)).buffer) : null); } const t = ground.get(k); return t ? t.heights[round((z - t.z0) / t.cell) * t.n + round((x - t.x0) / t.cell)] : null; };
for (const l of lines) for (const q of l.p) { q.hw = l.hw; q.l = l; const k = cell(q.x, q.z); (grid.get(k) || grid.set(k, []).get(k)).push(q); }
for (const t of Object.keys(JSON.parse(fs.readFileSync(path.join(SURVEY, 'index.json'), 'utf8')).tiles)) {
  const f = path.join(SURVEY, 'tiles', t + '.jsonl.gz'); if (!fs.existsSync(f)) continue;
  for (const row of zlib.gunzipSync(fs.readFileSync(f)).toString().split('\n')) if (row.startsWith('["A2')) for (const s of JSON.parse(row)[5]) {
    let X = 0, Z = 0, H = 0; for (let k = 0; k < s.length; k += 3) { X += s[k]; Z += s[k + 1]; H += s[k + 2]; const x = X / 100, z = Z / 100, c = cell(x, z); (lanes.get(c) || lanes.set(c, []).get(c)).push([x, z, H / 100]);
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const q of grid.get((floor(x / 20) + i) + ',' + (floor(z / 20) + j)) || []) if (hypot(q.x - x, q.z - z) < q.hw + 2) q.h.push(H / 100); }
  }
}
const mid = a => a[a.length >> 1], all = lines.flatMap(l => l.p);
function settle(lines, spare) { // one level for every point: the one that runs on along its own line
  const all = lines.flatMap(l => l.p); let filled = 0, several = 0, kept = 0; const later = [];
  for (const { p } of lines) { const q = p.filter(q => q.s !== undefined); for (let i = 0; i < q.length; i++) { const w = q.slice(max(0, i - 6), i + 7).map(o => o.s).sort((a, b) => a - b); if (w.length > 4 && Math.abs(q[i].s - mid(w)) > 2.5) q[i].odd = true; } for (const o of q) if (o.odd) o.s = undefined; }
  const weigh = (list, q, reach) => { let s = 0, w = 0; for (const o of list) { const d = hypot(o.x - q.x, o.z - q.z); if (d < reach) { const k = 1 / (d + 5) ** 2; s += o.s * k; w += k; } } return w ? s / w : null; };
  const sure = spare ? all.filter(q => q.s !== undefined) : [];
  for (const q of all) if (q.s === undefined) {
    const own = weigh(q.l.p.filter(o => o.s !== undefined), q, 250), a = own ?? weigh(sure, q, 120), near = q.c.length && a !== null ? q.c.reduce((b, c) => Math.abs(c - a) < Math.abs(b - a) ? c : b) : null;
    if (near !== null && Math.abs(near - a) < 2.5) { later.push([q, near]); several++; } else if (own !== null) { later.push([q, own]); filled++; } else if (q.c.length) { later.push([q, near ?? q.c[0]]); several++; } else { later.push([q, spare ? spare(q) : null]); kept++; }
  }
  for (const [q, s] of later) q.s = s;
  for (const { p } of lines) { if (p.some(q => q.s === null)) continue;
    const y = p.map((_, i) => { const a = p.slice(max(0, i - 1), i + 2).map(q => q.s).sort((a, b) => a - b); return a.length === 3 ? a[1] : p[i].s; });
    for (const [a, b, e] of [[1, p.length, -1], [p.length - 2, -1, 1]]) for (let i = a; i !== b && i >= 0; i -= e) y[i] = min(y[i], y[i + e] + STEEP * hypot(p[i].x - p[i + e].x, p[i].z - p[i + e].z));
    p.forEach((q, i) => { q.was = q.y; q.y = (y[max(0, i - 1)] + 2 * y[i] + y[min(p.length - 1, i + 1)]) / 4; }); }
  return [several, filled, kept];
}
const levels = q => { const c = []; for (const h of q.h.sort((a, b) => a - b)) if (c.length && h - c.at(-1).at(-1) < 1) c.at(-1).push(h); else c.push([h]); q.c = (c.length > 1 ? c.filter(k => k.length > 1) : c).map(mid); if (q.c.length === 1) q.s = q.c[0]; };
all.forEach(levels);
const [several, filled, kept] = settle(lines, q => min(q.y, before(q.x, q.z) ?? q.y));
const drop = all.map(q => q.was - q.y).sort((a, b) => a - b), r1 = v => round(v * 10) / 10;
J.lines = lines.map(({ hw, p }) => { const o = [hw]; for (const q of p) { q.y = r1(q.y); o.push(r1(q.x), r1(q.z), q.y); } return o; });
J.note = 'Han levee crest lines. Heights: lane heights of the NGII HD road map (KOGL Type 1), fitted by scripts/fit-han-levee.mjs; the lines were found by scripts/raise-han-levee.mjs --rebuild. Each line: [half width, x, z, crest y, x, z, crest y ...] world metres.';
fs.writeFileSync(CACHE, JSON.stringify(J) + '\n');
console.log(`[fit-han-levee] ${all.length} crest points, ${several} chosen among levels, ${filled} filled in, ${kept} on lines without a survey (ground before the levee); lowered by ${mid(drop).toFixed(1)} m in the middle, ${drop[floor(drop.length * .05)].toFixed(1)} to ${drop[floor(drop.length * .95)].toFixed(1)} m for nine in ten`);

// 3. beds of the ground roads beside the crest lines
const seg = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = max(0, min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); return hypot(x - a - u * t, z - b - v * t); };
const houses = new Map(), put = (m, x, z, o) => { const k = floor(x / 50) + ',' + floor(z / 50); (m.get(k) || m.set(k, new Set()).get(k)).add(o); }, get = (m, x, z) => { const o = new Set(); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const e of m.get((floor(x / 50) + i) + ',' + (floor(z / 50) + j)) || []) o.add(e); return o; };
const chunks = new Set(all.flatMap(q => [-200, 0, 200].flatMap(a => [-200, 0, 200].map(b => floor((q.x + a) / 500) + '_' + floor((q.z + b) / 500)))));
const away = (() => { const g = new Map(); for (const q of all) put(g, q.x, q.z, q); const near = (x, z) => { let d = Infinity; for (let i = -4; i < 5; i++) for (let j = -4; j < 5; j++) for (const q of g.get((floor(x / 50) + i) + ',' + (floor(z / 50) + j)) || []) d = min(d, hypot(q.x - x, q.z - z)); return d; }; return near; })();
const height = (() => { const g = new Map(); return (x, z) => { const k = floor(x / 1000) + '_' + floor(z / 1000); if (!g.has(k)) { const f = path.join(DIR, `height_${k}.bin`); g.set(k, fs.existsSync(f) ? decodeTerrainTile(new Uint8Array(fs.readFileSync(f)).buffer) : null); } const t = g.get(k); return t.heights[round((z - t.z0) / t.cell) * t.n + round((x - t.x0) / t.cell)]; }; })();
const bare = (x, z) => { const h = height(x, z), w = was.get(round(x / 10) * 10 + ',' + round(z / 10) * 10), o = before(x, z); return w !== undefined && o !== null && h < w + 1 ? min(h, o) : h; }; // the ground without the old levee
const side = [], pieces = new Map();
for (const k of chunks) { const f = path.join(DIR, `c_${k}.bin`); if (!fs.existsSync(f)) continue; const c = decodeChunk(new Uint8Array(fs.readFileSync(f)).buffer);
  for (const o of c.roads) if (o.c <= 5 && !(o.flags & 1)) { const p = []; for (let i = 0; i < o.pts.length; i += 2) { const a = p.at(-1), n = a ? max(1, ceil(hypot(o.pts[i] - a.x, o.pts[i + 1] - a.z) / 10.5)) : 1; for (let k = 1; k <= n; k++) p.push({ x: a ? a.x + (o.pts[i] - a.x) * k / n : o.pts[0], z: a ? a.z + (o.pts[i + 1] - a.z) * k / n : o.pts[1], h: [] }); }
    for (const q of p) q.far = away(q.x, q.z); if (p.some(q => q.far < NEAR + BLEND)) side.push({ hw: o.w / 2, p }); }
  for (const b of c.buildings) { const p = Array.from(b.pts); for (let i = 0; i < p.length; i += 2) put(houses, p[i], p[i + 1], p); }
}
for (const l of side) { for (const q of l.p) { q.l = l; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const s of lanes.get((floor(q.x / 20) + i) + ',' + (floor(q.z / 20) + j)) || []) if (hypot(s[0] - q.x, s[1] - q.z) < l.hw + 1.5) { if (s[2] < max(height(q.x, q.z), before(q.x, q.z) ?? -99) + 2.5) q.h.push(s[2]); } levels(q); } } // higher lanes are those of a deck
settle(side, null);
for (const l of side) for (const q of l.p) { const t = min(1, max(0, (q.far - NEAR) / BLEND)); if (q.s !== null && t > 0) q.y += (bare(q.x, q.z) - q.y) * t; }
// A side road that crosses a crest line lies on it there, and a narrow road on a wide one. Its real passage below would need a structure, so it climbs to the crest and
// down again at no more than STEEP, over every road it runs on into.
{
  const crests = new Map(); for (const l of lines) for (let i = 1; i < l.p.length; i++) put(crests, (l.p[i].x + l.p[i - 1].x) / 2, (l.p[i].z + l.p[i - 1].z) / 2, [l.p[i - 1], l.p[i], l.hw]);
  const major = new Map(); for (const l of side) if (l.hw >= 5) for (let i = 1; i < l.p.length; i++) if (l.p[i].s !== null && l.p[i - 1].s !== null) put(major, (l.p[i].x + l.p[i - 1].x) / 2, (l.p[i].z + l.p[i - 1].z) / 2, [l.p[i - 1], l.p[i], l.hw]);
  const banpo = new Set(banpoGrade.flatMap(([x, z, ...h]) => h.map((_, i) => (x + i * 10) + ',' + z)));
  const net = new Map(), key = q => round(q.x * 2) + ',' + round(q.z * 2), node = q => { const k = key(q); return net.get(k) || net.set(k, { x: q.x, z: q.z, y: q.y, e: [], q: [], hw: 0 }).get(k); };
  for (const l of side) l.p.forEach((q, i) => { if (q.s === null) return; const n = node(q); n.hw = max(n.hw, l.hw); n.q.push(q); const a = l.p[i - 1]; if (a && a.s !== null) { const m = node(a); if (m !== n) { const d = hypot(q.x - a.x, q.z - a.z); n.e.push([m, d]); m.e.push([n, d]); } } });
  for (const n of net.values()) { n.lo = -Infinity; n.hi = Infinity; if (banpo.has(round(n.x / 10) * 10 + ',' + round(n.z / 10) * 10) || CUTS.some(([a, b, c, d]) => n.x >= a - 10 && n.x <= b + 10 && n.z >= c - 10 && n.z <= d + 10)) continue;
    let best = 0; for (const [a, b, hw] of get(crests, n.x, n.z)) { const u = b.x - a.x, v = b.z - a.z, t = max(0, min(1, ((n.x - a.x) * u + (n.z - a.z) * v) / (u * u + v * v || 1))), e = hypot(n.x - a.x - u * t, n.z - a.z - v * t) - hw; if (e < best) { best = e; n.lo = n.hi = a.y + (b.y - a.y) * t; } }
    if (!best) for (const [a, b, hw] of get(major, n.x, n.z)) { if (hw < n.hw + 1) continue; const u = b.x - a.x, v = b.z - a.z, t = max(0, min(1, ((n.x - a.x) * u + (n.z - a.z) * v) / (u * u + v * v || 1))), e = hypot(n.x - a.x - u * t, n.z - a.z - v * t) - hw; if (e < best) { best = e; n.lo = n.hi = a.y + (b.y - a.y) * t; } } }
  for (const [f, s] of [['lo', -1], ['hi', 1]]) { let wave = [...net.values()].filter(n => Number.isFinite(n[f])); while (wave.length) { const next = new Set(); for (const n of wave) for (const [m, d] of n.e) { const v = n[f] + s * STEEP * d; if (s * (m[f] - v) > .01) { m[f] = v; next.add(m); } } wave = [...next]; } }
  for (const n of net.values()) for (const q of n.q) q.y = max(n.lo, min(n.hi, q.y));
}
for (const [list, crest] of [[lines, 1], [side, 0]]) for (const l of list) for (let i = 1; i < l.p.length; i++) { const a = l.p[i - 1], b = l.p[i]; if (a.s === null || b.s === null) continue; if (!crest && min(a.far, b.far) > NEAR + BLEND) continue; put(pieces, (a.x + b.x) / 2, (a.z + b.z) / 2, [a, b, l.hw, crest]); }
const banpo = new Set(banpoGrade.flatMap(([x, z, ...h]) => h.map((_, i) => (x + i * 10) + ',' + z)));
const under = (x, z) => banpo.has(x + ',' + z) || CUTS.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d); // fitted underpasses: the lower road owns the ground
const own = (x, z) => sites.some(q => Math.abs(x - q.x) < 220 && Math.abs(z - q.z) < 220 && q.weight(...siteOffset(q, x, z)) > 0);
const inside = (x, z, p) => { let s = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) { if (seg(x, z, p[j], p[j + 1], p[i], p[i + 1]) < 3) return true; if ((p[i + 1] > z) !== (p[j + 1] > z) && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) s = !s; } return s; };
const beds = new Map(), seen = new Set();
for (const set of pieces.values()) for (const [a, b, hw] of set) for (let x = ceil((min(a.x, b.x) - hw - BED) / 10) * 10; x <= max(a.x, b.x) + hw + BED; x += 10) for (let z = ceil((min(a.z, b.z) - hw - BED) / 10) * 10; z <= max(a.z, b.z) + hw + BED; z += 10) {
  const k = x + ',' + z; if (seen.has(k)) continue; seen.add(k); if (own(x, z)) continue;
  const near = [...get(pieces, x, z)].map(([a, b, hw, crest]) => { const u = b.x - a.x, v = b.z - a.z, t = max(0, min(1, ((x - a.x) * u + (z - a.z) * v) / (u * u + v * v || 1))), e = hypot(x - a.x - u * t, z - a.z - v * t) - hw; return [under(x, z) ? max(0, e) * 10 + a.y : (e < 0 ? -hw * .3 : e) - 3 * crest, a.y + (b.y - a.y) * t, e]; }).filter(r => r[2] < BED).sort((a, b) => a[0] - b[0]); if (!near.length) continue;
  let y = 0, w = 0; for (const r of near) if (Math.abs(r[1] - near[0][1]) < 1.5) { const e = 1 / (r[0] + 4) ** 2; y += e * r[1]; w += e; } y /= w;
  if ([...get(houses, x, z)].some(h => inside(x, z, h))) continue;
  y = limits(x, z, y);
  if (Number.isFinite(y)) beds.set(k, round(y * 10));
}
// 4. the ground beside those roads. The terrain model stands some metres too high in the streets behind the levee as well. Yards, alleys
// without a survey and the ground of buildings go down with the road beside them, less and less up to 120 m away, never below the road.
const X0 = -18000, Z0 = -6000, NX = 3900, NZ = 1500, field = new Float32Array(NX * NZ).fill(NaN), level = new Float32Array(NX * NZ);
for (const [k, h] of beds) { const [x, z] = k.split(',').map(Number), g = (z - Z0) / 10 * NX + (x - X0) / 10; field[g] = h / 10 - bare(x, z); level[g] = h / 10; }
const beside = new Map(), disc = []; for (let i = -12; i <= 12; i++) for (let j = -12; j <= 12; j++) if (hypot(i, j) <= 12) disc.push([j * NX + i, hypot(i, j)]); disc.sort((a, b) => a[1] - b[1]);
const about = new Set(); for (const k of beds.keys()) { const [x, z] = k.split(',').map(Number); for (let i = -12; i <= 12; i += 2) for (let j = -12; j <= 12; j += 2) about.add(floor(x / 20) * 2 + i + ',' + (floor(z / 20) * 2 + j)); }
for (const k of about) { const [ci, cj] = k.split(',').map(Number); for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
  const x = (ci + a) * 10, z = (cj + b) * 10, g = (z - Z0) / 10 * NX + (x - X0) / 10; if (!Number.isNaN(field[g]) || own(x, z)) continue;
  let first = 0, d = 0, y = 0, w = 0; for (const [o, r] of disc) { if (first && r > first + 5) break; const f = field[g + o]; if (Number.isNaN(f)) continue; first ||= r; const e = 1 / r ** 2; d += f * e; y += level[g + o] * e; w += e; }
  if (!w) continue; d = d / w * min(1, max(0, (12 - first) / 9)); y /= w; const h = bare(x, z); if (d < -.1 && h > y) beside.set(x + ',' + z, max(y, h + d));
} }
console.log(`[fit-han-levee] ${beside.size} vertices beside them go down with the road`);
store(beds, 'Ground under the roads on the Han levee at the surveyed lane heights (NGII HD road map, KOGL Type 1), by scripts/fit-han-levee.mjs. Rows: [x, z, then heights in 0.1 m every 10 m eastwards].');
console.log(`[fit-han-levee] ${beds.size} vertices on surveyed ground roads`);

// 2. ground
const now = profile(), cap = new Map();
for (const { hw, p } of lines) for (let i = 1; i < p.length; i++) {
  const a = p[i - 1], b = p[i], dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1, R = hw + FLAT + CUT;
  for (let x = ceil((min(a.x, b.x) - R) / 10) * 10; x <= max(a.x, b.x) + R; x += 10) for (let z = ceil((min(a.z, b.z) - R) / 10) * 10; z <= max(a.z, b.z) + R; z += 10) {
    const t = max(0, min(1, ((x - a.x) * dx + (z - a.z) * dz) / L)), d = hypot(x - a.x - t * dx, z - a.z - t * dz) - hw; if (d > FLAT + CUT) continue;
    const k = x + ',' + z, y = a.y + (b.y - a.y) * t, o = cap.get(k); // the nearest carriageway counts on its band
    if (!o || d < o[0]) cap.set(k, [d, y + max(0, d - EDGE)]);
  }
}
let n = 0, deep = 0, cut = 0, files = 0; const over = new Map();
for (const f of fs.readdirSync(DIR).filter(f => /^height_-?\d+_-?\d+\.bin$/.test(f))) {
  const b = path.join(BEFORE, f); if (!fs.existsSync(b)) continue;
  const t = decodeTerrainTile(new Uint8Array(fs.readFileSync(path.join(DIR, f))).buffer), o = decodeTerrainTile(new Uint8Array(fs.readFileSync(b)).buffer); let dirty = 0;
  if (o.n !== t.n || o.x0 !== t.x0 || o.z0 !== t.z0) throw Error('grid of ' + f);
  for (let i = 0; i < t.heights.length; i++) {
    const x = t.x0 + i % t.n * t.cell, z = t.z0 + floor(i / t.n) * t.cell, k = x + ',' + z, w = was.get(k), y = now.get(k), c = cap.get(k); const bed = beds.get(k); if (w === undefined && y === undefined && bed === undefined && !beside.has(k) || t.cover[i] === 3) continue;
    let h = t.heights[i]; const h0 = h; if (h > o.heights[i] && w !== undefined && h < w + 1) h = min(h, max(o.heights[i], y ?? -99)); if (beside.has(k)) h = min(h, beside.get(k)); if (c && h > c[1]) { h = c[1]; cut++; }
    if (bed === undefined && h < h0) h = min(h0, max(h, approachFloor(x, z), hannamRampsFloor(x, z)));
    h = bed === undefined ? round(h * 10) / 10 : bed / 10; if (bed === undefined ? h > h0 - .05 : Math.abs(h - h0) < .05) continue;
    t.heights[i] = h; dirty++; n++; deep = max(deep, h0 - h); over.set(k, [round(h0 * 10), round(h * 10)]);
  }
  if (dirty) { fs.writeFileSync(path.join(DIR, f), Buffer.from(encodeTerrainTile(t))); files++; }
}
const of = path.join(DIR, 'terrain_overview.bin'), ov = fs.readFileSync(of), step = ov.readUInt16LE(6), ox = ov.readFloatLE(8), oz = ov.readFloatLE(12), nx = ov.readUInt16LE(16), nz = ov.readUInt16LE(18); let coarse = 0;
for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const e = over.get((ox + i * step) + ',' + (oz + j * step)), at = 20 + 2 * (j * nx + i); if (e && ov.readInt16LE(at) === e[0]) { ov.writeInt16LE(e[1], at); coarse++; } }
if (coarse) fs.writeFileSync(of, ov);
console.log(`[fit-han-levee] ${n} vertices lowered in ${files} tiles, by up to ${deep.toFixed(1)} m, ${cut} at the cut beside the road, ${coarse} in the overview`);
