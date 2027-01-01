// Seoul Jungang market (public/markets/jungang*.js): hours, stalls that stand in no house and leave the side streets and the aisle free, seats and tables one can
// reach, one payment per dish, an arcade below the street whose shops and stairs can be walked to, and pictures that exist for every sign and tray.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as P from '../public/markets/jungang-plan.js';
import * as B from '../public/markets/jungang-build.js';
import * as A from '../public/markets/jungang-arcade.js';
import { eating, FOOD, TAKE } from '../public/markets/jungang-eat.js';
import { maker } from '../public/markets/kit/build.js';
import { loadTable } from '../public/markets/kit/sheets.js';
import { shapes } from '../public/visit/kit.js';
import goods from '../public/markets/sheets/jungang.js';
import signs from '../public/markets/sheets/jungang-signs.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { buildingQuery } from './helpers/prop-spatial.mjs';
const SHEETS = ['jungang', 'jungang-signs', 'raw', 'shop', 'jungang-front1', 'jungang-front2', 'jungang-front3', 'jungang-inside'], { abs, hypot } = Math;

await Promise.all(SHEETS.map(loadTable));
{ // hours: day 8 to 21, tables on the street 18 to 23, the passage below 7:30 to 24
  assert.deepEqual([7.9, 8, 20.9, 21].map(P.isOpen), [false, true, true, false]); assert.deepEqual([17.9, 18, 22.9, 23].map(P.isNight), [false, true, true, false]); assert.deepEqual(A.OPEN, [7.5, 24]);
}
for (const [kind, end] of [['fish', 23], ['clay', 19]]) {
  const stall = { kind, x: 1, z: 3, r: 1.2 };
  assert(A.availableAt(stall, stall, end - .01));
  assert(!A.availableAt(stall, stall, end));
  assert(!A.availableAt(stall, { x: 3, z: 3 }, end - .01));
}
{ // where things stand
  const read = await createRealChunkReader(), at = {}, inB = (x, z) => { const k = Math.floor(x / 500) + '_' + Math.floor(z / 500); at[k] ||= buildingQuery(read(...k.split('_').map(Number))?.coll || [], .02); return at[k](x, z); };
  assert(P.STALLS.length > 80); assert.equal(new Set(P.STALLS.map(s => s.id)).size, P.STALLS.length); const kinds = new Set(P.STALLS.map(s => s.kind)); for (const k of Object.keys(P.TRADE)) if (k !== 'corn') assert(kinds.has(k), k);
  for (const s of P.STALLS) { for (const r of [-1.55, 0, 1.55]) for (const f of [-.45, .45]) { const x = s.x + Math.cos(s.yaw) * r + Math.sin(s.yaw) * f, z = s.z - Math.sin(s.yaw) * r + Math.cos(s.yaw) * f; assert(!inB(x, z), `${s.id} ${s.kind} in a house at ${x.toFixed(1)},${z.toFixed(1)}`); } assert(P.free(s.side, s.z - P.LONG / 2, s.z + P.LONG / 2), s.id + ' in a side street'); }
  for (const side of [-1, 1]) { const l = P.STALLS.filter(s => s.side === side).sort((a, b) => a.z - b.z); for (let i = 1; i < l.length; i++) assert(l[i].z - l[i - 1].z >= P.LONG, l[i].id + ' overlaps'); }
  // three metres of the aisle stay free beside whatever stands in the middle, for people and hand carts
  const mid = [...P.BENCHES.map(b => [b.x - P.midX(b.z), b.z, 1.1]), ...P.CARTS.map(c => [c.o, c.z, .55]), [P.CORN.x - P.midX(P.CORN.z), P.CORN.z, 1]];
  for (const [o, z, r] of mid) { const w = o - r + P.AT[-1] - .6, e = P.AT[1] - .6 - (o + r); assert(Math.max(w, e) >= 2.3, `aisle at z ${z}: ${w.toFixed(2)} and ${e.toFixed(2)}`); assert(!P.STAIRS.some(s => abs(s.z - z) < 1), 'free before the stairs'); }
  for (const t of P.TABLES) { assert(!inB(t.x, t.z)); const o = t.x - P.midX(t.z); for (const [a, b] of t.seats) { assert(abs(o + a) < 4.5, t.id); for (const [c, z, r] of mid) assert(hypot(o + a - c, t.z + b - z) > r + .3, `${t.id} seat in the bench at ${z}`); } }
}
{ // shapes of every stall, near and far, and what they weigh; every name on the pictures is there (maker throws on a missing one)
  const ground = () => 10, m = maker({ x: 3677, y: 10, z: 0 }, SHEETS), T = B.tools(m); B.frame(m, ground); assert(m.triangles < 60000, 'frame ' + m.triangles);
  let most = 0; for (let z = -190; z <= 80; z += 30) { const q = maker({ x: 3677, y: 10, z }, SHEETS), U = B.tools(q); for (const s of P.STALLS) { const d = hypot(s.x - P.midX(z), s.z - z); if (d < 62) B.stall(U, s, 10, () => {}, { far: d > 26 }); } B.nightTables(U, ground); most = Math.max(most, q.triangles); } assert(most < 75000, 'stalls ' + most); void T;
  for (const s of [goods, signs]) for (const k in s) assert(s[k].at >= 0 && s[k].w > 0 && s[k].d > 0, k);
  const g = m.geometry(THREE), a = g.attributes.position.array; for (let i = 0; i < a.length; i++) assert(Number.isFinite(a[i])); g.dispose();
}
{ // one payment per dish, however often it is pressed
  let purse = 12000, paid = 0; const said = [], K = { THREE, G: () => globalThis.__game, shapes: () => shapes(THREE), L: (s, o) => o ? s.replace(/{(\w+)}/g, (_, k) => o[k]) : s, say: s => said.push(s), place: { id: 't' }, scene: new THREE.Scene(), kept: {}, save() {}, reward() {}, signal: new AbortController().signal, pay: async n => { await new Promise(r => setTimeout(r, 2)); if (purse < n) return false; purse -= n; paid++; return true; } };
  globalThis.__game = { st: { pos: { x: 0, y: 0, z: 0 }, tpFrom: null, mode: 'walk' } }; const e = eating(K, () => {});
  await Promise.all([e.take('corn', () => null), e.take('corn', () => null), e.take('corn', () => null)]); assert.equal(paid, 1); assert.equal(purse, 12000 - TAKE.corn.won); assert.equal(K.kept.bought.corn, 1); purse = 100; await e.take('hen', () => null); assert.equal(paid, 1); assert(said.at(-1).includes('모자라요')); e.clear(); delete globalThis.__game;
  for (const f of Object.values(FOOD)) assert(f.won >= 3000 && f.won <= 20000 && f.bites > 0);
}
{ // the arcade below: walk from the stairs over a grid of 20 cm to every place where something is offered and to both ends
  const step = .2, seen = new Set(), queue = [[0, 5]], key = (i, j) => i + ',' + j; seen.add(key(0, 5)); assert(!A.hit(0, 1)); while (queue.length) { const [i, j] = queue.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(i + a, j + b); if (seen.has(k) || A.hit((i + a) * step, (j + b) * step)) continue; seen.add(k); queue.push([i + a, j + b]); } }
  const near = (x, z, r) => [...seen].some(k => { const [i, j] = k.split(',').map(Number); return hypot(i * step - x, j * step - z) < r; }); assert(near(A.FAR - .8, A.LEN - A.W, .5)); assert(near(0, 1, .4)); for (const s of A.SHOPS) if (s.open) assert(near(s.x - 1, s.z, .5), 'into shop ' + s.n); assert(seen.size < 6000, 'closed all round'); for (const s of A.SHOPS) assert(A.ORDER.includes(s.kind));
}
console.log(`market-jungang: ${P.STALLS.length} stalls, ${P.TABLES.length} night tables, ${A.SHOPS.length} shops below: ok`);
