// The builder lays the surveyed pavements: the real worker on a cell of Gwangju, with its buildings, before and after.
import assert from 'node:assert/strict';
import { walkLayer, CODE } from '../public/structs/footways/worker.js';
import { onTrack } from '../src/track-index.js';
import { workerFor, kr } from '../scripts/lib/regional-worker.mjs';
import { decodeChunk } from '../src/chunk-format.js';

const { abs, hypot } = Math;
// One straight road on flat ground, by itself.
{
  const P = Array.from({ length: 11 }, (_, i) => [i * 3, 0]), r = { w: 12 }, list = runs => [{ w: 12, P: [[0, 0], [30, 0]], sides: [runs, []] }];
  const lay = (runs, free = () => true, ground = () => 0) => { const L = walkLayer(list(runs), ground); return [L, i => L.band(r, P, i, 1, [4, 1.8], free)]; };
  let [L, at] = lay([[[0, 5.2, 3, 1.5], [30, 5.2, 3, 1.5]]]);
  assert.equal(at(3), 4); assert.equal(L.end(P, 1, 0), undefined);
  assert.equal(L.band(r, P, 3, -1, [4, 1.8], () => true), undefined, 'the other side was not measured');
  P.forEach((_, i) => at(i));
  assert.ok(abs(L.end(P, 1, 0) - 5.2) < 1e-9);
  const p = P.flatMap(([x]) => [x, .2, 10, x, .2, 6]); // outer, inner
  L.strip(0, P, 1, 4); L.place(p);
  assert.ok(abs(p[2] - 11.2) < 1e-9 && p[5] === 6, 'the outside moves, the kerb stays');
  const road = { pos: new Float32Array(p), uv: new Float32Array(44), col: new Float32Array(66) }, T = L.dress(road);
  assert.ok(abs(road.uv[0] - 5.2) < 1e-6 && road.col[1] === CODE + 3 && road.col[2] === 1.5 && T.length === 50);
  assert.ok(onTrack(T, 10, 9.75) && onTrack(T, 10, 10.4) && !onTrack(T, 10, 8.5) && onTrack(T, 10, 8.8, .3) && !onTrack(T, 40, 9.75));
  assert.equal(lay([[[0, 0, 0, 0], [30, 0, 0, 0]]])[1](3), 0, 'measured as missing');
  assert.equal(lay([[[0, 5, 0, 0], [30, 5, 0, 0]]], d => d < 2)[1](3), 1.8, 'something stands 2 m from the kerb');
  assert.equal(lay([[[0, 5, 0, 0], [30, 5, 0, 0]]], () => false)[1](3), 0);
  assert.equal(lay([[[0, 5, 0, 0], [30, 5, 0, 0]]], undefined, (x, z, c) => c ? z > 8 ? 3 : 0 : 0)[1](3), 1.8, 'water');
  [L, at] = lay([[[0, 8, 0, 0], [30, 8, 0, 0]]], undefined, (x, z, c) => c ? 0 : -abs(z) * .5); P.forEach((_, i) => at(i));
  assert.ok(L.end(P, 1, 0) <= 4.3, 'no wide pavement down a bank');
}

let rows = 0, tracked = 0, wide = 0, narrow = 0;
for (const [tx, tz] of [[-9, 540], [-17, 531]]) {
  const raw = (await kr.buildChunk(tx, tz)).raw, { roads, buildings } = decodeChunk(raw), walks = kr.walksOf(tx, tz);
  assert.ok(walks?.length > 4, 'the page hands the survey over');
  const build = async crossing => (await workerFor({ tx, tz, roads, buildings, crossing })).run(null, true), before = await build(), after = await build({ walks }), { pos, col, uv, detail, idx, tracks } = after.road;
  assert.equal(before.road.tracks, undefined);
  assert.ok(abs(idx.length - before.road.idx.length) < 6000, 'no more than 2,000 triangles either way');
  const inside = (P, x, z) => { let odd = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) odd = !odd; return odd; };
  const deep = (P, x, z) => { let m = Infinity; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const a = P[j], b = P[j + 1], u = P[i] - a, v = P[i + 1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))); m = Math.min(m, hypot(x - a - u * t, z - b - v * t)); } return m; };
  const lanes = roads.filter(r => r.c <= 4 && !(r.flags & 1) && r.flags >> 6 !== 1).flatMap(r => { const S = []; for (let i = 2; i < r.pts.length; i += 2) S.push([...r.pts.slice(i - 2, i + 2), r.w / 2]); return S; });
  const old = new Set(); for (let i = 0; i < before.road.detail.length; i++) if (before.road.detail[i] === 1) old.add(before.road.pos[3 * i].toFixed(1) + ',' + before.road.pos[3 * i + 2].toFixed(1));
  for (let i = 0; i < detail.length; i++) if (detail[i] === 1 && uv[2 * i] > .9) {
    const x = pos[3 * i], z = pos[3 * i + 2]; if (old.has(x.toFixed(1) + ',' + z.toFixed(1))) continue; // as it was
    rows++; if (uv[2 * i] > 4.3) wide++; if (uv[2 * i] < 2.5) narrow++; if (col[3 * i + 1] > 4) tracked++;
    assert.ok(!buildings.some(b => inside(b.pts, x, z) && deep(b.pts, x, z) > .05), `pavement in a building at ${x},${z}`); // a corner may touch it
    for (const [a, b, c, d, h] of lanes) { const l = hypot(c - a, d - b) || 1, t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l / l)); assert.ok(hypot(x - a - (c - a) * t, z - b - (d - b) * t) > h - .05, `pavement on a carriageway at ${x},${z}`); }
  }
  // Every drawn track lies on drawn pavement.
  const cells = new Map(); for (let i = 0; i < idx.length; i += 3) if (detail[idx[i]] === 1) { const t = [idx[i], idx[i + 1], idx[i + 2]].map(k => [pos[3 * k], pos[3 * k + 2]]), k = new Set(t.map(([x, z]) => Math.floor(x / 8) + ',' + Math.floor(z / 8))); for (const q of k) (cells.get(q) || cells.set(q, []).get(q)).push(t); }
  let off = 0; for (let i = 0; i < tracks.length; i += 5) { const x = (tracks[i] + tracks[i + 2]) / 2, z = (tracks[i + 1] + tracks[i + 3]) / 2; let on = false; for (let a = -1; a < 2 && !on; a++) for (let b = -1; b < 2 && !on; b++) on = (cells.get(Math.floor(x / 8) + a + ',' + (Math.floor(z / 8) + b)) || []).some(t => inside(t.flat(), x, z)); if (!on) off++; }
  assert.ok(off <= tracks.length / 5 * .01, off + ' track rows off the pavement');
}
assert.ok(rows > 500 && wide > 100 && narrow > 20 && tracked > 100, [rows, wide, narrow, tracked].join());
console.log('footway-layer', { rows, wide, narrow, tracked });
process.exit(0);
