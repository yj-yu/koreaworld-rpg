// Majang meat market: the plan follows the map, the lanes stay free to walk, nobody stands in a wall, a case or a post, every counter can be reached and has its
//   merchant, letters and pictures exist, and the pieces stay within what the drawing holds.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { decodeChunk } from '../src/chunk-format.js';
import { FRONTS } from '../public/markets/majang-plan.js';
import { laying, LINES, POSTS, CASE } from '../public/markets/majang-lay.js';
import { pile, PICS, M } from '../public/markets/majang-kit.js';
import { UP } from '../public/markets/majang-boards.js';
const { hypot, min, max } = Math, T0 = performance.now(), lap = n => process.env.TIMES && console.log(n, Math.round(performance.now() - T0)), read = f => fs.readFileSync(new URL('../' + f, import.meta.url));
execFileSync(process.execPath, ['scripts/markets/majang-plan.mjs', '--check'], { cwd: new URL('..', import.meta.url) });

lap("plan"); const sheet = JSON.parse(read('public/markets/majang/sheet.json')), signs = JSON.parse(read('public/markets/majang/signs.json')), ground = (x, z) => 20 + (x - 5470) * .004 + (z + 350) * .003;
const run = () => { const H = pile(), g = laying(H, ground, signs); let r; do r = g.next(); while (!r.done); return { ...r.value, H }; }, A = run(), B = run();
lap("laid twice"); assert.deepEqual([A.people, A.shops, A.H.solid, A.H.clear], [B.people, B.shops, B.H.solid, B.H.clear], 'the same market for every player');

// ---- drawing
for (const k of PICS.slice(1)) assert.equal(sheet.pictures[k]?.length, 4, k + ' has a picture');
for (const b of [...A.H.solid, ...A.H.clear]) assert.ok([...b.P, ...b.S, ...b.C, ...b.D, b.far].every(Number.isFinite), 'finite numbers');
const kinds = new Set(Object.values(M)); for (const b of A.H.solid) assert.ok(kinds.has(b.D[3] % 32), 'a known surface');
// ---- signs: every letter has its shape, no telephone number that could be somebody's, boards of one row do not lie over each other, letters stay on their board
const G = signs.glyphs, texts = signs.boards.flatMap(b => b[9].filter(q => q[0][0] !== '@')); assert.ok(signs.boards.length > 440 && texts.length > 900, 'the real boards'); assert.equal(signs.size[0], 1024); assert.ok(signs.size[1] <= 1280);
for (const [t, f] of texts) [...t].forEach((c, i) => assert.ok(c === ' ' || G[(f.length === [...t].length ? f[i] : f) + c], `${c} of ${t}`));
for (const [t] of texts) for (const n of t.match(/\d[\d.)-]{5,}\d/g) || []) assert.match(n, /^(010-0000-|000-)\d{4}$/, t);
for (const g of Object.values(G)) assert.ok(g[0] + g[2] <= signs.size[0] && g[1] + g[3] <= signs.size[1] && g[2] < 256 && g[3] < 256);
{ let over = 0; signs.boards.forEach((p, i) => signs.boards.slice(i + 1).forEach(q => { if (p[0] === q[0] && min(p[2], q[2]) - max(p[1], q[1]) > .12 && min(p[4], q[4]) - max(p[3], q[3]) > .3) over++; })); assert.equal(over, 0, 'boards over each other'); }
const boards = A.hung; assert.ok(boards.length > 420, `${boards.length} boards hang`); for (const [[, y], w, h] of boards) assert.ok(w > .2 && h > .15 && h < 3 && y > 0); assert.ok(UP > 2.7);
assert.ok(A.H.clear.filter(b => b.D[3] % 32 === 3).length > 6000, 'letters');
let most = 0; for (const [x, z] of FRONTS) most = Math.max(most, A.H.solid.filter(b => { const r = b.far > 8e3 ? 260 : b.far; return (b.P[0] - x) ** 2 + (b.P[2] - z) ** 2 < r * r; }).length); assert.ok(most <= 5200, `${most} pieces at once`);

{ let n = 0; for (const [x, z] of FRONTS) n = max(n, A.H.clear.filter(b => (b.P[0] - x) ** 2 + (b.P[2] - z) ** 2 < b.far ** 2).length); assert.ok(n <= 3200, `${n} letters and panes at once`); }
lap('drawn');
// ---- walking
const root = JSON.parse(read('public/chunks/manifest.json')), houses = ['10,-1', '11,-1'].flatMap(k => { const b = read('public/chunks/' + root.chunks[k].file); return decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)).buildings.map(q => q.pts); });
const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
const off = (x, z, P) => { let m = 1e9; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length, dx = P[j] - P[i], dz = P[j + 1] - P[i + 1], t = Math.max(0, Math.min(1, ((x - P[i]) * dx + (z - P[i + 1]) * dz) / (dx * dx + dz * dz || 1))); m = Math.min(m, hypot(P[i] + dx * t - x, P[i + 1] + dz * t - z)); } return m; };
const hit = (x, z, r) => A.solids.find(s => x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r && (inside(x, z, s.pts) || off(x, z, s.pts) < r));
for (const l of LINES) for (let k = 1; k < l.line.length; k++) { const [a, b] = [l.line[k - 1], l.line[k]], L = hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; for (let s = 0; s < L; s += .5) for (const o of [-1.2, 0, 1.2]) { const x = a[0] + (b[0] - a[0]) * s / L + n[0] * o, z = a[1] + (b[1] - a[1]) * s / L + n[1] * o; assert.ok(!hit(x, z, .35), `${l.id} is blocked at ${x.toFixed(1)}, ${z.toFixed(1)}`); } }
assert.equal(new Set(A.people.map(p => p.id)).size, A.people.length); assert.ok(A.people.length > 110, `${A.people.length} merchants`);
for (const p of A.people) { assert.ok(!houses.some(h => inside(p.x, p.z, h)), p.id + ' is not in a wall'); assert.ok(!hit(p.x, p.z, .12), p.id + ' does not stand in a case'); assert.ok(!POSTS.some(q => hypot(q.x - p.x, q.z - p.z) < .3), p.id + ' does not stand in a post'); }
for (const q of A.shops) { assert.ok(A.people.some(p => p.id === q.id), q.id + ' has a merchant'); assert.ok(!hit(q.x, q.z, .25), q.id + ' can be reached'); }
assert.ok(CASE.front >= 1.9 && A.shops.length > 60);

// ---- the meat sheet of the shared kit
const meat = (await import('../public/markets/sheets/meat.js')).default; for (const [k, q] of Object.entries(meat)) { assert.equal(Buffer.from(q.h, 'base64').length, 17 * 13, k); assert.ok(q.at < 20 && q.w > 0 && q.d > 0 && q.up > 0, k); }
console.log(`market-majang ok: ${FRONTS.length} fronts, ${A.H.solid.length} pieces (${most} at once at most), ${boards.length} boards, ${A.people.length} merchants, ${A.shops.length} counters`);
