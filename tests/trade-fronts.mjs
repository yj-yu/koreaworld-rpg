// Hardware shops (public/props-ext/hardware-shops.js, laid out by garages.js) and laundries (laundries.js): only real shops of the trade, the way
//   in stays free, nothing hangs in the way of a head, goods are in at night, coin laundries never close.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { STRIDE } from '../public/props-ext/facade-relief.js';
import { bayKey } from '../public/props-ext/cafe-fronts.js';
import { shopFronts } from '../public/props-ext/shop-frames.js';
import { GARAGE, WORKS } from '../public/props-ext/workshop-fronts.js';
import { glassWords, WORKSHOP } from '../public/props-ext/glass-words.js';
import { bayOf, createGarages, garageFronts, garagePieces, garages, garageShape, goodsOf, headOf, HOUSING } from '../public/props-ext/garages.js';
import { DROP, HARDWARE, hardwareOf, SIZE, WAY } from '../public/props-ext/hardware-shops.js';
import { CODE, coins, LAUNDRY, LAUNDRY_KIT, laundryFronts, laundryOf, laundryPieces, OFF } from '../public/props-ext/laundries.js';

for (const [n, c, want] of [['가나철물', 1, 1], ['다라종합건재', 1, 1], ['마바페인트', 1, 1], ['사아공구', 4, 1], ['건재한약방', 1, 0], ['일공구카페', 1, 0], ['가나철물', 0, 0], ['가나약국', 1, 0]]) assert.equal(+hardwareOf(n, c), want, n);
for (const [n, c, want] of [['가나세탁소', 4, 0], ['다라크리닝', 4, 0], ['가나셀프빨래방', 4, 1], ['다라코인워시', 4, 1], ['가나카워시', 4, -1], ['세탁기청소', 4, -1], ['런드리피자', 0, -1], ['가나식당', 0, -1]]) assert.equal(laundryOf(n, c), want, n);
assert.deepEqual([bayOf('가나카센타', 4), bayOf('가나타이어', 4), bayOf('가나철물', 1), bayOf('가나약국', 1)], [0, 1, 2, -1]);
const n = [0, 0, 0];
for (const f of readdirSync(new URL('../public/chunks/', import.meta.url))) if (/^s_/.test(f)) for (const s of JSON.parse(readFileSync(new URL('../public/chunks/' + f, import.meta.url)))) { n[2] += hardwareOf(String(s[4]), s[3]); const l = laundryOf(String(s[4]), s[3]); if (l >= 0) n[l]++; }
assert.ok(n[2] > 600 && n[2] < 1100 && n[0] > 900 && n[0] < 1700 && n[1] > 600 && n[1] < 1400, 'shops of the trades on the map: ' + n);

for (const s of [HARDWARE, GARAGE, WORKS, LAUNDRY, LAUNDRY_KIT]) for (const [p, q] of ['{}', '()', '[]']) assert.equal(s.split(p).length, s.split(q).length, 'brackets ' + p + q);

// a wall of three bays of 4.5 m that looks toward +z: a cleaner, a hardware shop, a coin laundry
const W = 13.5, geometry = new THREE.BufferGeometry();
geometry.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, W, 0, 0, 0, 4.2, 0, W, 4.2, 0], 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 512 * 7, 3, 512 * 7, 0, 512 * 8, 3, 512 * 8], 2));
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; }, sign = (x, name, cat, floor = 1) => [x, .1, 3.22, name, cat, 0, 1, floor];
const signs = [sign(2.2, '가나세탁소', 4), sign(6.8, '다라철물', 1), sign(11.2, '마바셀프빨래방', 4), sign(2.2, '사아철물', 1, 2)], a = geometry.attributes, [front] = shopFronts(a.position.array, a.normal.array, a.uv.array, 0, 0, 99);
const bays = run(garageFronts(geometry, signs, 0, 0, () => 0)), wash = run(laundryFronts(geometry, signs, 0, 0, [], [bays]));
assert.deepEqual([...bays.keys()], [bayKey(front, 1)]); assert.deepEqual([...wash.keys()], [0, 2].map(i => bayKey(front, i)));
assert.deepEqual([...wash.values()].map(g => g.coin), [0, 1]);
assert.equal(run(laundryFronts(geometry, signs, 0, 0, [[2.2, 0, 1]], [])).size, 1, 'not in the entrance of the building');
assert.equal(run(laundryFronts(geometry, signs, 0, 0, [], [wash])).size, 0, 'not where another front is');
const [g] = bays.values(), pieces = [], put = (nx, nz, ...w) => pieces.push(w);
for (const x of [0, 32]) { garagePieces(bays, x, -16, 32, put); laundryPieces(wash, x, -16, 32, put); }
assert.equal(pieces.length, 3); assert.ok(pieces.every(p => p.length === STRIDE && p.every(Number.isFinite)));
assert.equal(Math.floor(pieces[0][19]) - 64, 7); assert.deepEqual(pieces.slice(1).map(p => Math.floor(p[19]) - CODE), [0, 1]);
assert.ok(pieces.slice(1).every(p => -p[6] === OFF && p[20] < 0 && p[21] < 0 && p[22] < 0), 'behind the door leaf, without the bars of a window');
for (const p of pieces) assert.ok(Math.abs((p[19] % 1) * 512 % 1 - .5) < 1e-3, 'a number the graphics card reads the same in every pixel');
coins.show(true); coins.set('0,0', wash); assert.ok(coins.at(11.2, .2) && !coins.at(2.2, .2) && !coins.at(6.8, .2));

// general words of the trade, never the name
geometry.userData.garage = bays; garages.show(true); garages.set('0,0', bays);
const words = []; run(glassWords(geometry, signs.slice(1, 2), 6, 6, (x, z, nx, nz, d, word) => words.push(word)));
assert.ok(words.length === 3 && words.every(w => WORKSHOP[2].flat().includes(w)));

// Goods: a way in at every width, nothing over the neighbour's front
let most = 0;
for (let w = 2.7; w < 7; w += .1) for (let q = .01; q < .97; q += .07) {
  const list = goodsOf({ w, q, tyres: 2 }), low = list.filter(i => i[0] !== 8), e = low.map(([k, x]) => [x - SIZE[k - 4][0], x + SIZE[k - 4][0]]).sort((p, r) => p[0] - r[0]);
  assert.ok(e.every(([p, r], i) => p > .05 && r < w - .05 && (!i || p > e[i - 1][1])));
  assert.ok(Math.max(...[[0, 0], ...e].map((p, i) => (e[i]?.[0] ?? w) - p[1])) >= WAY - .01, `a way in at ${w} m`);
  assert.ok(list.filter(i => i[0] === 8).every(([, x]) => x > .6 && x < w - .6));
  if (w < 4.6) most = Math.max(most, list.reduce((s, i) => s + garageShape(i[0], 1).tris, 0));
}
assert.ok(most < 3000, `${most} triangles before one shop`);
assert.ok(headOf(g) - HOUSING - .03 - DROP > 1.95, 'over the heads');
for (let k = 4; k < 9; k++) {
  const t = [0, 1, 2].map(l => garageShape(k, l)), [w, d, h] = SIZE[k - 4];
  assert.ok(t[0].tris < t[1].tris && t[1].tris <= t[2].tris && t[0].tris < 300 && t[2].tris < 1600, `${k}: ${t.map(s => s.tris)}`);
  for (const s of t) for (const v of s.v) assert.ok(v.every(Number.isFinite) && Math.abs(v[0]) < w + .07 && v[2] > .01 && v[2] < d + .03 && (k === 8 ? v[1] > -DROP && v[1] < .05 : v[1] > -.03 && v[1] < 2.45), `shape ${k} in its place: ${v.slice(0, 3)} ${h}`);
}

// The layer: by day everything out, on a road or at night nothing
let road = 5, extra = [], step;
const coll = { byChunk: new Map(), kindAt: (x, z) => z > road ? 1 : 2, sidewalkAt: () => .1, roofAt: () => -1, nearbyProps: () => [], addExtra: l => { extra = extra.concat(l); }, removeExtra: l => { extra = extra.filter(b => !l.includes(b)); } };
const every = globalThis.setInterval; globalThis.setInterval = f => { step = f; return 0; };
const scene = new THREE.Scene(), night = { value: 0 };
globalThis.__game = { camera: { position: new THREE.Vector3(6, 1.6, 9) }, heightAt: () => 0, streamer: { collider: coll, relief: { night }, boulevardTrees: [] }, streetPoles: { items: [] } };
const layer = createGarages({ THREE }, scene); globalThis.setInterval = every;
// The layer works in short slices, so a slow machine needs longer: wait for its end, not for a fixed time
const idle = async () => { for (let i = 0; globalThis.__garages.busy; i++) { assert.ok(i < 1000, 'the layer finishes'); await new Promise(r => setTimeout(r, 20)); } };
const again = async () => { await idle(); garages.rev++; step(); await idle(); return scene.children.filter(o => o.name === 'garage-goods').reduce((s, m) => s + m.count, 0); };
g.q = .1;
const all = goodsOf(g).length;
assert.equal(await again(), all); assert.equal(extra.length, goodsOf(g).filter(i => i[0] !== 8).length, 'what hangs is not in the way');
assert.equal(new Set(scene.children.filter(o => o.name === 'garage-goods').map(m => m.material)).size, 1, 'one paint, one call');
road = 1.7; assert.equal(await again(), goodsOf(g).filter(i => i[0] === 8).length, 'only what hangs where the pavement is narrow');
road = .3; assert.equal(await again(), 0, 'nothing over a road');
road = 5; night.value = 1; assert.equal(await again(), 0, 'all taken in for the night');
layer.dispose();
console.log(`trade fronts: ${n[2]} hardware shops, ${n[0]} cleaners, ${n[1]} coin laundries on the map; at most ${most} triangles before a shop of 4.5 m`);
