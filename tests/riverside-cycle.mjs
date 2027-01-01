// The cycle path from Gosanja Bridge to Ttukseom: the riverside terrace keeps it level, the paved strip stays off the
// carriageways, and riders have a way along it. Run: node tests/riverside-cycle.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { unpack, pieces, pave } from '../public/props-ext/riverside-cycle.js';
import { decodeChunk } from '../src/chunk-format.js';

for (const s of ['grade-cheonggye-lower', 'build-riverside-cycle']) { const r = spawnSync(process.execPath, [`scripts/${s}.mjs`, '--check'], { encoding: 'utf8' }); assert.equal(r.status, 0, s + ' ' + r.stdout + r.stderr); }
const d = JSON.parse(fs.readFileSync('public/data/riverside-cycle.json')), strips = unpack(d), len = S => (S.length - 1) * d.step;
const total = strips.reduce((t, S) => t + len(S), 0); assert.ok(total > 6500, `${total} m paved`);
// the strip climbs no steeper than a ramp: it used to rise 8 m in 70 m along the bank
let steep = 0, worst = 0; for (const S of strips) for (let i = 5; i < S.length; i++) { const g = Math.abs(S[i][4] - S[i - 5][4]) / 20; worst = Math.max(worst, g); if (g > .08) steep += d.step; }
assert.ok(steep < 200 && worst < .14, `steeper than 8% for ${steep} m, at most ${(worst * 100).toFixed(1)}%`);
const lower = strips.flat().filter(p => p[1] > -420 && p[1] < 1100 && p[0] < 6500); let climb = 0; for (let i = 1; i < lower.length; i++) climb += Math.abs(lower[i][4] - lower[i - 1][4]);
assert.ok(lower.length > 350 && climb < 12, `up and down by ${climb.toFixed(1)} m beside the lower Cheonggyecheon`);
// off the carriageways
const roads = new Map(), near = (x, z) => { const k = Math.floor(x / 500) + '_' + Math.floor(z / 500); if (!roads.has(k)) roads.set(k, decodeChunk(Uint8Array.from(fs.readFileSync(`public/chunks/c_${k}.bin`)).buffer).roads.filter(r => r.c <= 5 && !(r.flags & 1))); return roads.get(k); };
for (const [x, z] of strips.flat()) for (const r of near(x, z)) for (let i = 0; i + 3 < r.pts.length; i += 2) { const [a, b, c, e] = r.pts.slice(i, i + 4), u = c - a, v = e - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); assert.ok(Math.hypot(x - a - u * t, z - b - v * t) > r.w / 2 + .6, `on a carriageway at ${x},${z}`); }
// drawn face up and within a small budget near any viewer
const list = pieces(strips); let most = 0;
for (const v of list) { const g = pave(strips, list.filter(c => Math.hypot(c.x - v.x, c.z - v.z) < 420), d.step); most = Math.max(most, g.idx.length / 3); }
const g = pave(strips, list, d.step), P = i => g.pos.slice(i * 3, i * 3 + 3);
let folded = 0; for (let i = 0; i < g.idx.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => P(g.idx[i + k])); if (!((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]) > 0)) folded++; }
assert.ok(folded < 5, folded + ' triangles face down'); // the inner edge folds at the hairpin under Seongdong Bridge
assert.ok(most < 6000, most + ' triangles');
const way = JSON.parse(fs.readFileSync('public/traffic-ext/bike-paths-seoul.json')).rivers.find(r => r.id === 'cheonggye-ttukseom');
assert.ok(way.decks.length <= 6 && way.decks.every(q => q.p.length === q.y.length * 2));
console.log(`riverside-cycle: PASS (${total} m, at most ${most} triangles, worst grade ${(worst * 100).toFixed(1)}%, riders on ${way.decks.length} runs)`);
