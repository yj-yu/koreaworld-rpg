// Seoseokdae and Ipseokdae on Mudeungsan: the ground steps up under the columns, and the columns fill the mapped line inside the budget of the shared mesh
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SITES, cliff, ground, paint, near } from '../public/nature/mudeung-ground.js';
import { build, columns, sites } from '../public/nature/mudeung-columns.js';
import { sculpt, CAP } from '../public/nature/kit.js';

const O = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url))).origin;
for (const [i, lat, lon] of [[0, 35.12096, 127.00189], [1, 35.11764, 127.00227]]) assert(Math.hypot((lon - O.lon) * O.kx - SITES[i].x, (O.lat - lat) * O.kz - SITES[i].z) < 2, `${SITES[i].k} lies on its mapped rock`);

let all = 0, most = 0;
for (const s of SITES) {
  assert(s.edge.every((e, i) => !i || e[0] >= s.edge[i - 1][0]), 'the line runs one way');
  for (let a = s.edge[0][0]; a <= s.edge.at(-1)[0]; a += 2) {
    const e = cliff(s, a, 0), at = (d, h) => ground(s, ...s.at(a, d - e.d), h); assert(e.rim - e.foot > 9 && e.rim - e.foot < 22, `height at ${a}`);
    assert(Math.abs(at(-5, 990) - e.foot) < .01 && Math.abs(at(14, 990) - e.rim) < 6, 'low under the front columns, level with the edge behind'); assert.equal(at(60, 990), 990); assert.equal(at(-60, 990), 990);
  }
  const { list, P } = columns(s); let sides = 0;
  for (const p of list) {
    sides += p.L.length; const { rim, foot } = cliff(s, p.a, 0); assert(p.top > foot - 1 && p.top < rim + 1.5);
    let area = 0; p.L.forEach((v, k) => { const w = p.L[(k + 1) % p.L.length]; area += v[0] * w[1] - w[0] * v[1]; assert(Math.hypot(v[0] - p.x, v[1] - p.z) < 2.7, 'no stretched column'); }); assert(area > 0, 'one winding');
  }
  assert(sides / list.length > 5 && sides / list.length < 7, 'columns of 5 to 8 sides');
  const out = { far: sculpt(), near: sculpt(), n: 0, solid(x, z, r, top) { out.n++; assert(top > cliff(s, ...s.to(x - s.x, z - s.z)).rim); } }; for (const _ of build(s, { H: () => s.foot[0][1] }, out));
  const { far, fine } = { far: out.far.tris, fine: out.near.tris };
  assert(far + fine < 7500); assert(out.n > 20); all += far; most = Math.max(most, fine);
  for (const o of [out.far.done(), out.near.done()]) assert(o.p.every(Number.isFinite));
  console.log(`[PASS] ${s.k}: ${list.length} columns, ${far} + ${fine} triangles`);
}
assert((all + most) * 3 <= CAP, 'both cliffs, one with its small parts, fit one mesh');
assert.equal(sites(null, SITES[0].x, SITES[0].z, 700).length, 2); assert.equal(sites(null, 0, 0, 700).length, 0);

const n = 105, T = {}; for (const tx of [1, 2]) { assert(near(tx, 271)); const h = new Float32Array(n * n).fill(1000), c = new Uint8Array(n * n).fill(1); paint(tx * 1000 - 20, 270980, n, 10, h, c); T[tx] = { h, c }; }
for (let j = 0; j < n; j++) for (let i = 0; i < 5; i++) { assert.equal(T[2].h[j * n + i], T[1].h[j * n + 100 + i], 'seam of two tiles'); assert.equal(T[2].c[j * n + i], T[1].c[j * n + 100 + i]); }
assert(T[2].c.includes(12) && T[2].h.some(v => v !== 1000)); { const c = new Uint8Array(n * n).fill(3); paint(1980, 270980, n, 10, new Float32Array(n * n), c); assert(!c.includes(12), 'water stays'); }
const trees = JSON.parse(readFileSync(new URL('../public/data/landmark-tree-clear.json', import.meta.url))).circles; for (const s of SITES) assert(trees.some(t => Math.hypot((t[1] - O.lon) * O.kx - s.x, (O.lat - t[0]) * O.kz - s.z) < 30), 'no wood before the columns');
