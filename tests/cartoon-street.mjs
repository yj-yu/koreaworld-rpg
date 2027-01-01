// Cartoon street in Seongnae-dong: the plan is current, pictures hang on real walls that nothing covers, gates are solid, stars lie on the lane, one light mesh.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { shapes } from '../public/visit/cartoon-street.js';
import { CELLS, GATES, LANE, PICTURES, STARS, STRINGS } from '../public/visit/cartoon-street-line.js';

for (const f of ['scripts/cartoon-street/plan.mjs', 'scripts/street-signs/build.mjs']) execFileSync(process.execPath, [f, '--check'], { stdio: 'pipe' });
const rings = [];
const walls = ['26_6', '27_6', '26_7', '27_7'].flatMap(t => { const [tx, tz] = t.split('_').map(Number), b = decodeChunk(readFileSync(`public/chunks/c_${t}.bin`)).buildings; return b.flatMap(({ pts: p }) => rings.push(p) && Array.from({ length: p.length / 2 }, (_, i) => { const j = (i + 1) % (p.length / 2); return [p[i * 2], p[i * 2 + 1], p[j * 2], p[j * 2 + 1]]; })); });
const off = (x, z, [a, b, c, d]) => { const L = (c - a) ** 2 + (d - b) ** 2, t = L ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / L)) : 0; return Math.hypot(x - a - (c - a) * t, z - b - (d - b) * t); };
for (const p of PICTURES) assert.ok(Math.min(...walls.map(w => off(p.x, p.z, w))) < .3, p.id + ' hangs on a wall');
const lane = (x, z) => Math.min(...LANE.slice(1).map((q, i) => off(x, z, [...LANE[i], ...q])));
const inside = (x, z, p) => { let r = false; for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if (p[i + 1] > z !== p[j + 1] > z && x < (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) r = !r; return r; };
// The small alleys that leave the lane have stars too, never under a house.
for (const [x, z] of STARS) assert.ok(lane(x, z) < 25 && !rings.some(p => inside(x, z, p)), `star out of place at ${x}, ${z}`);
assert.ok(STRINGS.length && GATES.length);
for (const [n, [x, y, w, h]] of Object.entries(CELLS)) assert.ok(x + w <= 2048 && y + h <= 2048, n + ' leaves the sheet');
const s = shapes(heightAt), tris = s.P.length / 9;
assert.ok(s.P.every(Number.isFinite) && s.U.length / 2 === s.P.length / 3 && s.C.length === s.P.length && s.N.length === s.P.length);
assert.equal(s.solids.length, GATES.length, 'every gate stops people');
assert.ok(tris < 14000, 'light: ' + tris);
console.log(`cartoon street ok: ${PICTURES.length} pictures, ${STARS.length} stars, ${tris} triangles`);
