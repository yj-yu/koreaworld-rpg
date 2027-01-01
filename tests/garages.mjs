// Car repair and tyre shops (public/props-ext/garages.js): only real shops of that trade get an open bay, the bay lies on its own shop front, the
//   other layers leave it alone, and what stands before it keeps off roads, out of the opening and out of the way.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { STRIDE } from '../public/props-ext/facade-relief.js';
import { bayKey } from '../public/props-ext/cafe-fronts.js';
import { shopFronts } from '../public/props-ext/shop-frames.js';
import { GARAGE, WORKS } from '../public/props-ext/workshop-fronts.js';
import { glassWords, WORKSHOP } from '../public/props-ext/glass-words.js';
import { createGarages, garageFronts, garageOf, garagePieces, garages, garageShape, goodsOf, headOf, MIDDLE, shut, WALK } from '../public/props-ext/garages.js';

assert.equal(garageOf('기수카센타', 4), 0); assert.equal(garageOf('시온타이어', 4), 1); assert.equal(garageOf('타이어마트', 1), 1);
for (const [n, c] of [['경기오토바이', 4], ['선일도시정비', 4], ['누리모터스', 1], ['연신내약국', 1], ['정비소식당', 0], ['출장타이어', 4], ['최고부동산', 4]]) assert.equal(garageOf(n, c), -1, n);
let shops = 0, found = 0;
for (const f of readdirSync(new URL('../public/chunks/', import.meta.url))) if (/^s_/.test(f)) for (const s of JSON.parse(readFileSync(new URL('../public/chunks/' + f, import.meta.url)))) { shops++; found += garageOf(String(s[4]), s[3]) >= 0; }
assert.ok(found > 1200 && found < 3000, `${found} of ${shops} shops`);

// a wall of three bays of 4.5 m that looks toward +z, a repair shop over the middle one, a pharmacy over the left
const W = 13.5, geometry = new THREE.BufferGeometry(), a = [0, 0, 0, W, 0, 0, 0, 4.2, 0, W, 4.2, 0];
geometry.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); geometry.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 512 * 7, 3, 512 * 7, 0, 512 * 8, 3, 512 * 8], 2));
const run = g => { let r; do r = g.next(); while (!r.done); return r.value; }, sign = (x, name, cat = 4, floor = 1) => [x, .1, 3.22, name, cat, 0, 1, floor];
const signs = [sign(2.2, '하나약국', 1), sign(6.8, '가나카센타'), sign(11.2, '다라타이어', 4, 2)], [front] = shopFronts(geometry.attributes.position.array, geometry.attributes.normal.array, geometry.attributes.uv.array, 0, 0, 99);
const fronts = (ground, s = signs, porches = []) => run(garageFronts(geometry, s, 0, 0, ground, porches));
const bays = fronts(() => 0), [g] = bays.values();
assert.deepEqual([...bays.keys()], [bayKey(front, 1)], 'only the ground floor sign of the trade makes a bay');
assert.ok(Math.abs(g.cx - 6.75) < 1e-6 && Math.abs(g.w - 4.5) < 1e-6 && g.top < 3.22 && g.lo < 0 && headOf(g) > 2.6, 'under the sign, down to the pavement, high enough for a van');
assert.equal(fronts((x) => x * .3).size, 0, 'none on a steep street');
assert.equal(fronts(() => 0, signs, [[6.8, 0, 1]]).size, 0, 'none in the entrance of the building');
assert.ok(fronts(x => x * .05).get(bayKey(front, 1)).floor > .45, 'on a slope the floor is level with the higher end');

const pieces = []; for (const x of [0, 32]) garagePieces(bays, x, -16, 32, (nx, nz, ...w) => pieces.push([nx, nz, w]));
assert.equal(pieces.length, 1); assert.equal(pieces[0][2].length, STRIDE); assert.ok(pieces[0][2].every(Number.isFinite));
assert.equal(Math.floor(pieces[0][2][19]) - 64, 6, 'the kind the pane material draws as a garage');
for (const s of [WORKS, GARAGE]) for (const [p, q] of ['{}', '()', '[]']) assert.equal(s.split(p).length, s.split(q).length, 'brackets ' + p + q);
const relief = readFileSync(new URL('../public/props-ext/facade-relief.js', import.meta.url), 'utf8');
assert.ok(relief.includes('m => GARAGE + LAUNDRY_KIT + m') && WORKS.includes('garBox(') && WORKS.includes('step(.14,fract(sd*13.))'));
let down = 0; for (let i = 0; i < 1000; i++) { down += shut({ q: i / 1000 }, 1); assert.ok(!shut({ q: i / 1000 }, 0)); }
assert.ok(down > 800 && down < 920, 'most have the shutter down after dark');

// Words of the trade on the housing, never the name
geometry.userData.garage = bays; garages.show(true); garages.set('0,0', bays);
const words = []; run(glassWords(geometry, signs.slice(1, 2), 6, 6, (x, z, nx, nz, d, word, w, y) => words.push([word, x, y])));
assert.ok(words.length >= 2 && words.every(([w, x, y]) => WORKSHOP.flat(2).includes(w) && x > 4.5 && x < 9 && y > headOf(g) - .4 && y < g.top), JSON.stringify(words));
assert.ok(garages.at(6.7, .3) && !garages.at(3, .3) && !garages.at(6.7, 5));
garages.show(false); assert.ok(!garages.at(6.7, .3), 'the old front comes back where the parts are not drawn'); garages.show(true);

// Goods: the middle stays free at every width
for (const tyres of [0, 1]) for (let w = 3.4; w < 7; w += .1) for (const q of [.1, .3, .7]) {
  const list = goodsOf({ w, q, tyres }), half = [.34, .78, .42, .42], e = list.map(([k, x]) => [x - half[k], x + half[k]]).sort((p, r) => p[0] - r[0]);
  assert.ok(list.length && e.every(([p, r]) => p > .05 && r < w - .05));
  assert.ok((e[1] ? e[1][0] - e[0][1] : Math.max(e[0][0], w - e[0][1])) >= MIDDLE - .01, `a way in at ${w} m`);
}
for (let k = 0; k < 4; k++) {
  const t = [0, 1, 2].map(l => garageShape(k, l));
  assert.ok(t[0].tris < t[1].tris && t[1].tris < t[2].tris && t[1].tris < 1300 && t[0].tris < 500, 'three levels of detail');
  for (const s of t) for (const v of s.v) assert.ok(v.every(Number.isFinite) && v[2] > .03 && v[2] < .78 && v[1] > -.01 && v[1] < 2.1, 'off the wall, near it, on the ground');
}

// The layer on a pavement, then with a road, a pole or another wall in the way
const boxes = [], coll = { byChunk: new Map(), kindAt: (x, z) => z > road ? 1 : 2, sidewalkAt: () => .1, roofAt: () => -1, nearbyProps: () => boxes, addExtra: l => { extra = extra.concat(l); }, removeExtra: l => { extra = extra.filter(b => !l.includes(b)); } };
let road = 5, extra = [], step;
const every = globalThis.setInterval; globalThis.setInterval = f => { step = f; return 0; };
const scene = new THREE.Scene(), night = { value: 0 }, game = globalThis.__game = { camera: { position: new THREE.Vector3(6, 1.6, 9) }, heightAt: () => 0, streamer: { collider: coll, relief: { night }, boulevardTrees: [] }, streetPoles: { items: [] } };
const layer = createGarages({ THREE }, scene); globalThis.setInterval = every;
// The layer works in short slices, so a slow machine needs longer: wait for its end, not for a fixed time
const idle = async () => { for (let i = 0; globalThis.__garages.busy; i++) { assert.ok(i < 1000, 'the layer finishes'); await new Promise(r => setTimeout(r, 20)); } };
const again = async () => { await idle(); garages.rev++; step(); await idle(); return extra.length; };
assert.equal(await again(), 2, 'one thing on either side');
for (const b of extra) for (let i = 0; i < 8; i += 2) assert.ok(b.pts[i] > 4.5 && b.pts[i] < 9 && b.pts[i + 1] > .05 && b.pts[i + 1] < .8);
assert.equal(scene.children.filter(o => o.name === 'garage-goods').reduce((n, m) => n + m.count, 0), 2);
assert.equal(new Set(scene.children.filter(o => o.name === 'garage-goods').map(m => m.material)).size, 1, 'one paint, one call');
// Street and camera revisions must still check for new obstructions,
// but an unchanged bay should not rewrite its buffers or collision list.
const uploads = () => scene.children.filter(o => o.name === 'garage-goods')
  .map(m => [m.instanceMatrix.version, m.instanceColor.version]);
const versions = uploads(), initial = extra;
for (let i = 0; i < 3; i++) {
  assert.equal(await again(), 2);
  assert.equal(extra === initial, true, 'kept the same registered collision boxes');
  assert.deepEqual(uploads(), versions);
}
coll.sidewalkAt = () => .33;
await again();
assert.notEqual(extra, initial);
assert.ok(extra.every((b, i) => Math.abs(b.top - initial[i].top - .23) < 1e-6));
assert.notDeepEqual(uploads(), versions);
coll.sidewalkAt = () => .1;
await again();
// The new owner needs its own registration even with the same street key.
let others = [];
game.streamer.collider = { ...coll, addExtra: l => { others.push(...l); },
  removeExtra: l => { others = others.filter(b => !l.includes(b)); } };
step(); await idle();
assert.equal(extra.length, 0);
assert.equal(others.length, 2);
game.streamer.collider = coll;
step(); await idle();
assert.equal(others.length, 0);
assert.deepEqual(extra, initial);
road = .74 + WALK - .05; assert.equal(await again(), 0, 'no goods where less than the way past is left');
road = 5; const [thing] = goodsOf(g); game.streetPoles.items.push({ x: g.x + thing[1], z: .6 }); assert.equal(await again(), 1, 'a pole stands there'); game.streetPoles.items = [];
boxes.push({ x0: 0, x1: 20, z0: .5, z1: 1 }); assert.equal(await again(), 0, 'something solid stands there'); boxes.length = 0;
night.value = 1; await again(); assert.equal(extra.length, shut(g, 1) ? 1 : 2, 'tyres are taken in for the night');
layer.dispose(); assert.equal(extra.length, 0);
console.log(`garages: ${found} real shops of the trade on the map, bay ${g.w} m, goods ${[0, 1, 2, 3].map(k => garageShape(k, 1).tris)} triangles`);
