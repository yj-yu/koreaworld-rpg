// Shop boards, crates, parcels, bags, scooters on the pavement (public/interact/knock.js): the boxes match the models, a touch only
// rocks a thing, a run throws it over, bags slide, a wall holds it, it stays down through a new layout and is stood up again.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { THINGS, createKnock, keyOf, roll, turn, shove } from '../public/interact/knock.js';
import { clutterParts, PART } from '../public/props-ext/street-clutter.js';
import { goodsParts } from '../public/props-ext/house-goods.js';

const near = (a, b, e, why) => assert.ok(Math.abs(a - b) < e, `${why}: ${a} instead of ${b}`), Q = Math.PI / 2, DT = 1 / 60;
{ // the boxes against the models
  const parts = [...clutterParts(THREE)]; goodsParts(THREE).forEach((g, i) => { parts[9 + i] = g.std; });
  for (const [part, T] of Object.entries(THINGS)) {
    const g = parts[part]; if (+part === PART.moto) continue; g.computeBoundingBox(); const { min, max } = g.boundingBox;
    [min.x, max.x, min.z, max.z, max.y].forEach((v, i) => near(T[i], v, .03, `part ${part}, number ${i}`));
  }
}
{ // a box rolls over its edges without a jump
  let p = roll(.5, .2, -4).go; for (let t = -4; t < 4; t += .01) { const r = roll(.5, .2, t); assert.ok(r.go >= p - 1e-9 && r.go - p < .02 && r.up > .19 && r.up < .54); p = r.go; }
  near(roll(.5, .2, Q).go, .7, 1e-6, 'a quarter turn'); near(roll(.5, .2, Q).up, .2, 1e-6, 'lying');
}
{ // what a push does
  const go = (part, v) => { const T = THINGS[part], o = { a: T[4] / 2, b: (T[3] - T[2]) / 2, kg: T[5], soft: T[6], t: 0, w: 0, most: 9 }; o.w = shove(o, v); for (let i = 0; i < 900 && (o.w || !i); i++) turn(o, DT); assert.equal(o.w, 0, 'comes to rest'); return Math.round(o.t / Q); };
  assert.equal(go(PART.board, .7), 0, 'a touch rocks a board'); assert.equal(go(PART.board, 3), 1, 'a run throws it over'); assert.equal(go(PART.xbanner, .8), 1, 'a banner falls easily'); assert.equal(go(PART.moto, 5), 0, 'nobody runs a motorbike over'); assert.equal(go(PART.bags, 5), 0, 'bags do not tip');
}
// a street with one thing at the origin
function world(part, { wall = null, yaw = 0, tipped = false, x = 0 } = {}) {
  const mesh = (n = 1) => ({ count: n, instanceMatrix: { array: new Float32Array(16 * n) } }), M = new THREE.Matrix4(), o3 = new THREE.Object3D(), meshes = {}, moved = new Map();
  o3.position.set(x, -.005 + (tipped ? .08 : 0), 0); o3.rotation.order = 'YXZ'; o3.rotation.set(tipped ? Q - .12 : 0, yaw, 0); o3.updateMatrix(); meshes[part] = mesh(); o3.matrix.toArray(meshes[part].instanceMatrix.array);
  const clutter = { kinds: [], version: 1, moved, mesh: p => meshes[p] }, st = { mode: 'walk', pos: { x: 0, y: 0, z: 2 }, seat: null }, velVec = { x: 0, z: 0 }, hands = { busy: false, react() {}, do: (n, p, o) => (assert.ok(Number.isFinite(p().y)), o.touch(), Promise.resolve(true)) };
  const coll = { push(p, r) { if (wall != null && p.z - r < wall) p.z = wall + r; } }, g = { velVec, scene: { userData: { clutter } }, surfaceAt: () => 0 }, k = createKnock({ st, g, coll, hands, G: () => g });
  const step = (n = 1, vx = 0, vz = 0) => { for (let i = 0; i < n; i++) { velVec.x = vx; velVec.z = vz; st.pos.x += vx * DT; st.pos.z += vz * DT; k.step(DT); } };
  const layout = () => { const o = moved.get(keyOf(part, x, 0)); const a = new Float32Array(16); if (o?.m) { a.set(o.m); o.i = 0; o.v = clutter.version + 1; } else o3.matrix.toArray(a); meshes[part].instanceMatrix = { array: a }; clutter.version++; };
  return { k, st, step, layout, moved, clutter, up: () => meshes[part].instanceMatrix.array[5], m: () => meshes[part].instanceMatrix.array };
}
{ // walked at slowly it holds, on the run it goes over, and lies there after the street has been laid out anew
  const w = world(PART.board); w.step(150, 0, -.4); assert.ok(w.up() > .99 && w.st.pos.z > .45, 'a slow body stops'); w.st.pos.z = 2; w.step(24, 0, -5); w.step(150); near(w.up(), 0, .02, 'down'); assert.equal(w.moved.size, 1);
  const z = w.m()[14]; w.layout(); w.step(5); near(w.up(), 0, .02, 'still down'); near(w.m()[14], z, .01, 'where it fell'); const lift = Math.min(...[-.33, .33].flatMap(X => [0, 1.08].flatMap(Y => [-.24, .24].map(Z => { const e = w.m(); return e[1] * X + e[5] * Y + e[9] * Z + e[13]; })))); near(lift, 0, .02, 'it lies on the ground');
  w.st.pos.x = 0; w.st.pos.z = z + .6; const out = []; w.step(1); w.k.near(w.st.pos.x, w.st.pos.z, out); assert.equal(out.length, 1, 'offered'); await w.k.stand(out[0].thing); w.step(120); near(w.up(), 1, 1e-3, 'up again'); out.length = 0; w.k.near(w.st.pos.x, w.st.pos.z, out); assert.equal(out.length, 0);
}
{ // a wall half a metre behind it: it leans or comes back, and nobody gets through
  const w = world(PART.crates, { wall: -.4 }); for (let i = 0; i < 400; i++) w.step(1, 0, -4); assert.ok(w.st.pos.z > 0, `held at ${w.st.pos.z}`); assert.ok(w.up() > .5);
}
{ // bags are shoved, a motorbike holds, a scooter that was laid out lying can be raised, a car throws things
  const b = world(PART.bags); b.step(60, 0, -3); b.step(60); assert.ok(b.up() > .99 && b.m()[14] < -.2 && b.m()[14] > -4, 'bags ' + b.m()[14]); const m = world(PART.moto); m.step(60, 0, -5); assert.ok(m.st.pos.z > .5 && m.up() === 1, 'motorbike');
  const s = world(PART.scooter, { tipped: true }), out = []; s.st.pos.z = .9; s.step(1); s.k.near(0, .9, out); assert.equal(out[0]?.label, '킥보드 세우기'); await s.k.stand(out[0].thing); s.step(120); near(s.up(), 1, 1e-3, 'scooter up');
  const c = world(PART.board); c.st.mode = 'drive'; c.st.car = { pos: { x: 0, y: 0, z: 6 }, yaw: 0, speed: 10 }; for (let i = 0; i < 240; i++) { c.st.car.pos.z -= c.st.car.speed * DT; if (i > 60) c.st.car.speed = 0; c.step(1); } assert.ok(c.m()[14] < -3 && c.m()[13] < 1, 'thrown ' + c.m()[14]); assert.ok(c.st.car.speed < 10);
}
{ // run into from behind, a scooter still falls to its side, and its wheels stay on the ground while it is stood up again
  const s = world(PART.scooter, { yaw: Math.PI / 2 }); s.step(60, 0, -5); s.step(200); near(s.up(), 0, .05, 'scooter down'); near(s.m()[1], 0, .02, 'not on its nose');
  const o = s.k.all.find(o => o.part === PART.scooter); assert.ok(s.k.lies(o)); s.k.raise(o); const around = () => { let n = 0; s.k.bodies(20, () => n++); return n; }; assert.equal(around(), 0, 'whoever raises it can step in'); for (let i = 0; i < 60; i++) { s.step(1); const y = s.m()[13]; assert.ok(s.up() < .3 || y > -.08 && y < .08, `wheels at ${y.toFixed(3)} m`); const g = s.k.grip(o); assert.ok(g.y > 0 && g.y < 1.2); } near(s.up(), 1, 1e-3, 'upright'); s.step(60); assert.equal(around(), 1, 'an obstacle again');
}
{ // citizens get a body to walk around, and it costs next to nothing
  const w = world(PART.crates, { yaw: .7 }), list = []; w.k.bodies(20, o => list.push(o)); assert.equal(list.length, 1); near((list[0].ax + list[0].bx) / 2, .235 * Math.cos(.7), .01, 'middle'); assert.equal(list[0].pk, 2);
  const near2 = d => { const m = world(PART.crates), first = m.clutter.mesh(PART.crates).instanceMatrix.array, two = new Float32Array(32), n = []; two.set(first); two.set(first, 16); two[16 + 14] = d; const real = m.clutter.mesh; m.clutter.mesh = p => (p === PART.crates ? { count: 2, instanceMatrix: { array: two } } : real(p)); m.k.bodies(20, o => n.push(o)); return n.length; };
  assert.equal(near2(1), 6, 'too narrow for a body: closed all round'); assert.equal(near2(3), 2, 'room to pass');
  w.step(1); const t = performance.now(); w.step(20000); assert.ok((performance.now() - t) / 20000 < .02);
}
console.log('knock ok');
