// Solar parks: tiles read back, tables stay inside their outline, rows of different size never cross, the ground is cleared, cost
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { TILE, SEEN, MOST, PITCH, LONG, read, across, tables, shape, sizeAt, afloat } from '../public/nature/solar-parks.js';
import { write, box } from '../scripts/bake-solar-parks.mjs';

for (const s of ['bake-solar-parks', 'paint-solar-ground']) execFileSync(process.execPath, [`scripts/${s}.mjs`, '--check']);
const D = 'public/data/solar/', { tiles } = JSON.parse(readFileSync('public/data/nature/solar-parks.json', 'utf8')), load = (x, z) => { const b = readFileSync(`${D}p_${x}_${z}.bin`); return read(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
let parks = 0, jeju = 0, big = 0; const inside = (R, x, z) => { const X = across(R, z); for (let i = 0; i + 1 < X.length; i += 2) if (x >= X[i] - .01 && x <= X[i + 1] + .01) return true; return false; };
for (let i = 0; i < tiles.length; i += 3) for (const p of load(tiles[i], tiles[i + 1])) { // the reach in the index covers every park of the tile
  parks++; const [a, b, c, d] = box(p[0]), over = tiles[i + 2]; assert(a >= tiles[i] * TILE - over && c <= (tiles[i] + 1) * TILE + over && b >= tiles[i + 1] * TILE - over && d <= (tiles[i + 1] + 1) * TILE + over); assert(Math.hypot((a + c) / 2, (b + d) / 2) > 18000); if (b > 43e4) jeju++;
  assert(p[0].length >= 6 && across(p, (b + d) / 2 + .01).length % 2 === 0); }
assert(parks > 2700 && jeju > 150, `${parks} parks, ${jeju} on Jeju`); assert(Math.max(...readdirSync(D).map(f => statSync(D + f).size)) < 20000, 'a tile is small');

// a field with a pond: nothing over the edge, nothing over the hole, nothing twice
const R = [Int32Array.from([0, 0, 3000, 200, 2900, 2400, -200, 2300]), Int32Array.from([900, 900, 1300, 900, 1300, 1200, 900, 1200])], back = read(new Uint8Array(write([R.map(r => [...r])])).buffer); assert.deepEqual(back[0].map(r => [...r]), R.map(r => [...r]));
for (const [px, pz] of [[1400, 1100], [100, 100], [2900, 2300]]) {
  const T = [...tables(R, box(R[0]), px, pz)].filter(Boolean), taken = new Set(); assert(T.length > 300);
  for (const [x, z, l, s, d] of T) {
    assert(l > 4 && l <= LONG * s && [1, 2, 4, 8].includes(s)); assert(Math.abs(d - Math.hypot(x - px, z - pz)) < 1e-6); for (const e of [-l / 2, 0, l / 2]) assert(inside(R, x + e, z), `${x + e}, ${z}`);
    for (let u = Math.ceil((x - l / 2) / 4) * 4; u < x + l / 2; u += 4) for (let k = 0; k < s; k++) { const key = u + ',' + (Math.floor((z - s * PITCH / 2) / PITCH + .5) + k); assert(!taken.has(key), `two tables at ${key}`); taken.add(key); }
  }
  // the same place gives the same rows a step later, so nothing jumps while walking
  const far = t => t[3] === 1, A = T.filter(far).map(t => t.slice(0, 3).join()), B = new Set([...tables(R, box(R[0]), px + 6, pz)].filter(t => t && far(t)).map(t => t.slice(0, 3).join())); if (A.length > 40) assert(A.filter(k => B.has(k)).length > A.length * .9);
}
assert.deepEqual([0, 149, 151, 279, 281, 639, 641, SEEN].map(sizeAt), [1, 1, 2, 2, 4, 4, 8, 8]);

{ // from the middle of every park all tables within sight fit the mesh: the cap used to cut the 31 largest parks 350 to 450 m away
  const all = []; for (let i = 0; i < tiles.length; i += 3) for (const p of load(tiles[i], tiles[i + 1])) all.push({ p, b: box(p[0]) });
  let most = 0; for (const { b } of all) {
    const x = (b[0] + b[2]) / 2, z = (b[1] + b[3]) / 2; let n = 0;
    for (const q of all) if (x > q.b[0] - SEEN && x < q.b[2] + SEEN && z > q.b[1] - SEEN && z < q.b[3] + SEEN) for (const t of tables(q.p, q.b, x, z)) if (t && t[4] < SEEN) n++;
    most = Math.max(most, n); }
  assert(most <= MOST, `${most} tables at one park`); console.log(`[OK] at most ${most} of ${MOST} tables at a park`);
}
{ // a park on a lake floats level, one on land beside a pond does not
  const p = { rings: R, box: box(R[0]) }, bed = () => 40;
  assert.equal(afloat(p, () => 3, bed), 41); assert.equal(afloat(p, () => 0, bed), null); assert.equal(afloat(p, x => x < 900 ? 3 : 0, bed), null); assert.equal(afloat(p, x => x < 2000 ? 3 : 0, bed), 41);
}

// cost, and a table that looks south: front edge low, glass tilted towards +z
const s = shape(); assert.equal(s.I.length / 3, 14); assert(s.I.length / 3 * MOST < 20000); assert(s.N[2] > .3 && s.N[1] > .8); assert(s.P[2] > 0 && s.P[1] < s.P[7]);
{ const [a, b, c] = [0, 1, 2].map(i => s.P.slice(s.I[i] * 3, s.I[i] * 3 + 3)), u = b.map((v, j) => v - a[j]), w = c.map((v, j) => v - a[j]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = Math.hypot(...n); assert(n.every((v, i) => Math.abs(v / l - s.N[i]) < .02), 'normal of the glass'); }
console.log(`[OK] ${parks} solar parks, ${jeju} on Jeju, ${tiles.length / 3} tiles`);
