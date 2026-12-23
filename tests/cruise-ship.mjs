// The large cruise ship (public/traffic-ext/cruise-*.js).
// 1) model: real length and beam, finite numbers, unit normals, triangle budgets, the far model keeps the outline
// 2) walk: from the boarding doors with the walking rules of src/walking.js every public room, every cabin deck, the bridge and the open decks
//    are reached on foot; nobody is lifted through a deck; the only ways overboard are the boarding doors
// 3) headroom everywhere, and a jump cannot reach the deck above
// Run: node tests/cruise-ship.mjs
import assert from 'node:assert/strict';
import * as P from '../public/traffic-ext/cruise-plan.js';
import { cruiseHull, deckGear, doorPlugs, capsuleArm } from '../public/traffic-ext/cruise-hull.js';
import { cruiseFine } from '../public/traffic-ext/cruise-details.js';
import { cruiseRooms, cruiseParts, WAY } from '../public/traffic-ext/cruise-rooms.js';
import { SHAPES, createSolids } from '../public/traffic-ext/moving-solids.js';

const box = V => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let i = 0; i < V.length; i++) { a[i % 3] = Math.min(a[i % 3], V[i]); b[i % 3] = Math.max(b[i % 3], V[i]); } return [a, b]; };
const fine = cruiseFine(), near = cruiseHull(0).G, far = cruiseHull(1).G, gear = deckGear(), R = cruiseRooms(), arm = capsuleArm(), tri = {};
for (const [k, G] of Object.entries({ near, far, fine: fine.G, side0: fine.sides[0], side1: fine.sides[1], gear: gear.G, plugs: doorPlugs(), arm: arm.A, capsule: arm.C, ...Object.fromEntries(Object.entries(R).filter(e => e[1].G).map(([n, r]) => [n, r.G])) })) {
  const n = G.p.length / 3; assert.ok(G.p.every(Number.isFinite) && G.c.every(v => v >= 0 && v <= 1.3) && G.i.every(i => i >= 0 && i < n) && G.n.length === n * 3 && G.s.length === n * 2, k + ': arrays');
  for (let i = 0; i < n; i++) assert.ok(Math.abs(Math.hypot(G.n[3 * i], G.n[3 * i + 1], G.n[3 * i + 2]) - 1) < 1e-3, `${k}: normal ${i} at ${G.p.slice(3 * i, 3 * i + 3)}`);
  tri[k] = G.i.length / 3;
}
const [a, b] = box(near.p), [c, d] = box(far.p), [e0, e1] = box(fine.G.p);
assert.ok(Math.abs(b[2] - a[2] - 347.1) < 0.3, `length ${b[2] - a[2]}`); assert.ok(Math.abs(b[0] - 24.7) < 0.4 && Math.abs(a[0] + b[0]) < 0.01, 'over the bridge wings'); assert.ok(Math.abs(P.halfAt(5, 0) - 20.7) < 1e-6 && Math.abs(a[1] + 8.8) < 0.01, 'beam and draught'); assert.ok(b[1] > 55 && b[1] < 63.5, `height ${b[1]}`);
for (const k of [0, 2]) assert.ok(Math.abs(a[k] - c[k]) < 0.7 && Math.abs(b[k] - d[k]) < 0.7, 'far outline'); for (const k of [0, 1, 2]) assert.ok(Math.abs(a[k] - e0[k]) < 0.7 && Math.abs(b[k] - e1[k]) < 0.7, 'detailed outline');
// the small things stay on their own side and inside the hull
for (const [i, s] of [[0, 1], [1, -1]]) { const [p, q] = box(fine.sides[i].p); assert.ok(s > 0 ? p[0] > 15 && q[0] < 21.2 : q[0] < -15 && p[0] > -21.2, 'side ' + p + ' ' + q); }
assert.ok(tri.near < 78000 && tri.far < 4000 && tri.gear < 18000 && tri.fine < 155000 && tri.side0 < 150000 && tri.fine > 1.7 * tri.near, 'outside ' + JSON.stringify(tri)); for (const k of ['d3', 'd45', 'theatre', 'stern', 'd6', 'cabins', 'bridge', 'top']) assert.ok(tri[k] < 45000, k + ' ' + tri[k]);
assert.equal(SHAPES.cruiseShip.doors.length, 2);

const parts = cruiseParts(R, gear.parts); assert.ok(parts.every(p => p.top > p.low && p.pts.length > 2), 'parts');
// only the solids round a place are asked: buckets of 12 m along the ship and 3 m of height
const cell = new Map(), out = {}, solidsAt = (z, y) => { const i = Math.floor(z / 12), j = Math.floor(y / 3), k = i + ',' + j; let S = cell.get(k); if (!S) { S = createSolids(); const L = parts.filter(p => p.top > j * 3 - 2 && p.low < j * 3 + 8 && p.pts.some(q => q[1] > i * 12 - 2) && p.pts.some(q => q[1] < i * 12 + 14)); S.move(S.add(L), 0, 0, 0, 0, 1); cell.set(k, S); } return S; };
const CELL = 0.7, HOP = 0.2, pops = [], falls = [];
const stride = (p, x, z) => { const q = { x: p.x + x, y: p.y, z: p.z + z }, S = solidsAt(p.z, p.y); for (let i = 0; i < 3 && S.push(q, .35, q.y + .5, q.y + .5, out); i++); q.y = S.top(q.x, q.z, p.y + 1.2); return q; };
const key = p => Math.round(p.x / CELL) + ',' + Math.round(p.y / .5) + ',' + Math.round(p.z / CELL), D = P.DOORS[0], start = { x: D.x - 1, y: D.y, z: D.z }, seen = new Map([[key(start), start]]), todo = [start];
while (todo.length) {
  const p = todo.pop();
  for (let k = 0; k < 8; k++) {
    let q = p, ok = true; const t = k * Math.PI / 4;
    for (let j = 0; ok && j < 4; j++) { const o = q; q = stride(q, Math.sin(t) * HOP, Math.cos(t) * HOP); if (q.y === -Infinity || q.y < o.y - 2.4) { falls.push([o, q]); ok = false; } else if (q.y > o.y + .6) { pops.push([o, q]); ok = false; } }
    if (ok && !seen.has(key(q))) { seen.set(key(q), q); todo.push(q); }
  }
}
const V = [...seen.values()], Y = P.Y, at = (y, x0, x1, z0, z1) => V.filter(p => Math.abs(p.y - y) < .45 && Math.abs(p.x) >= x0 && Math.abs(p.x) <= x1 && p.z >= z0 && p.z <= z1).length;
const rooms = { 'boarding lobby': at(Y[3], 12, 20, 45, 55), 'aft lobby': at(Y[3], 12, 20, -85, -75), dining: at(Y[3], 0, 18, -160, -95), arcade: at(Y[3], 0, 19, -66, -15), 'guest services': at(Y[3], 0, 19, -12, 38), street: at(Y[4], 0, 6, -60, 36), shops: at(Y[4], 8, 14, -60, 36), 'music hall': at(Y[4], 0, 18, -160, -95), gallery: at(Y[5], 6, 16, -60, 36), 'glass lounge': at(Y[5], 0, 16, -168, -95), promenade: at(Y[5], 16.5, 20.5, -150, 80), 'bow deck': at(Y[5], 0, 18, 122, 165), theatre: V.filter(p => Math.abs(p.x) < 15.2 && p.z > 64 && p.z < 103 && p.y < 9.9).length, stage: at(Y[3] + .95, 0, 14, 103, 112),
  'deck 6': at(Y[6], 10.5, 12, -88, 85), ...Object.fromEntries(P.CABINS.map(d => ['deck ' + d, at(Y[d], 10.5, 12, -158, 102)])), cabins: P.CABINS.map(d => at(Y[d], 14.5, 18.6, -65, 36)).reduce((m, n) => Math.min(m, n)), balconies: P.CABINS.map(d => at(Y[d], 19.1, 20.4, -65, 36)).reduce((m, n) => Math.min(m, n)), bridge: at(Y[12], 0, 14, 103.5, 112), 'bridge wings': at(Y[12], 18, 24.4, 105.5, 109.5), 'pool deck': at(Y[14], 0, 20, -60, 4), 'indoor pool': at(Y[14], 0, 17, 8, 36), garden: at(Y[14], 0, 17, 68, 98), buffet: at(Y[14], 0, 17, -154, -94), 'sun deck': at(Y[15], 12.5, 20.4, -60, 36), 'sports hall': at(Y[15], 0, 13, -132, -96), 'aft sport deck': at(Y[15], 0, 20, -155, -136) };
const w = o => o.map(p => [p.x, p.y, p.z].map(v => v.toFixed(2)).join(' ')).join(' > ');
const miss = Object.entries(rooms).filter(e => e[1] < (e[0] === 'balconies' ? 6 : 15));
const over = falls.filter(([p]) => !(Math.abs(p.y - Y[3]) < .3 && Math.abs(p.x) > 19.5 && P.DOORS.some(q => Math.abs(p.z - q.z) < q.w / 2 + .4)));
let low = 0, first = ''; const bump = [];
for (const p of V) { const S = solidsAt(p.z, p.y), ce = S.ceil(p.x, p.z, p.y + .7, p.y + 4) - p.y; if (ce < 1.75) { low++; first ||= `${w([p])} ${ce.toFixed(2)}`; } else if (ce < 2.9 && !(S.top(p.x, p.z, p.y + Math.min(1.2, ce - 1.7) + 1.2) < p.y + ce)) bump.push(p); }
if (process.env.SHOW) console.log(rooms, 'pops', pops.length, pops.slice(0, 12).map(w), 'falls', over.length, over.filter((e,i)=>i%Math.ceil(over.length/16)===0).map(w), 'low', low, first, 'bump', bump.length, w(bump.slice(0, 3)));
assert.deepEqual(miss, [], 'every room is reached on foot'); assert.deepEqual(pops.slice(0, 3).map(w), [], 'nobody is lifted through a deck'); assert.deepEqual(over.slice(0, 3).map(w), [], 'rails hold everywhere but at the boarding doors'); assert.ok(falls.length, 'the boarding doors are open'); assert.equal(low, 0, 'headroom ' + first); assert.equal(bump.length, 0, 'a jump stays below the ceiling ' + w(bump.slice(0, 2)));
// the pier may be on either side: straight along the green line on the floor from one side door to the other, in both lobbies
for (const q of P.DOORS) { const L = [[q.x - 1, 0], ...WAY, [1 - q.x, 0]].map(([x, d]) => [x, q.z + d]); let p = { x: L[0][0], y: Y[3], z: L[0][1] }; for (const [x, z] of L.slice(1)) { const n = Math.ceil(Math.hypot(x - p.x, z - p.z) / HOP), dx = (x - p.x) / n, dz = (z - p.z) / n; for (let i = 0; i < n; i++) p = stride(p, dx, dz); assert.ok(Math.hypot(p.x - x, p.z - z) < .3 && Math.abs(p.y - Y[3]) < .1, `way out blocked near ${w([p])}`); } }
console.log(`[PASS] cruise ship 347.1 m: ${JSON.stringify(tri)} triangles, ${parts.length} solid parts, ${R.theatre.seats} theatre seats, ${V.length} places on foot, ${Object.keys(rooms).length} rooms and decks`);
