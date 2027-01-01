// The sky suit and the posts of the street (public/carjack/street-posts.js, carjack.js).
// It met walls only and flew through lamp posts, signal posts, utility poles, tree trunks and bus shelters at any speed. And nobody
// met a utility pole at all, on foot either: carjack.js told a pole by the box of its model, which no longer fits since the model
// carries the unfolded transformer and line fittings as morph targets.
// Run: node tests/suit-meets-posts.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { TOP, BODY, TALL, STEP, meetPosts } from '../public/carjack/street-posts.js';
import { POLE } from '../public/props/street-poles.js';
import { LED_Y } from '../src/props/streetlights.js';

const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// ---- the heights are those of the drawn models ----
assert.equal(TOP.pole, POLE.H, 'a utility pole is as tall as its model');
assert.ok(TOP.streetlights > LED_Y && TOP.streetlights - LED_Y < .3 && TOP['streetlights-tee'] === TOP.streetlights, 'a lamp post ends just over its lamp');
assert.match(read('src/traffic/index.js'), /makeIM\(buildTrafficPoleGeometry\(\), signalPoleMat, MAX_HEADS, 'traffic-light-poles'\)/, 'signal posts keep the name the list knows them by');
assert.ok(TOP['traffic-light-poles'] > 5.45 && TOP['traffic-light-poles'] < 7, 'a signal post ends over its lamps (5.45 m)');

// ---- one frame of flight against a list of posts ----
const CELL = 4, grid = new Map(), key = (x, z) => Math.floor(x / CELL) * 4096 + Math.floor(z / CELL);
const put = o => { for (let x = Math.floor((Math.min(o.ax, o.bx) - o.r) / CELL); x <= Math.floor((Math.max(o.ax, o.bx) + o.r) / CELL); x++) for (let z = Math.floor((Math.min(o.az, o.bz) - o.r) / CELL); z <= Math.floor((Math.max(o.az, o.bz) + o.r) / CELL); z++) { const k = x * 4096 + z; grid.set(k, [...(grid.get(k) || []), o]); } return o; };
const at = (x, z) => grid.get(key(x, z));
const lamp = put({ ax: 10, az: 10, bx: 10, bz: 10, r: .2, y0: -.5, t: 10 });
const edge = put({ ax: 4.1, az: 30, bx: 4.1, bz: 30, r: .2, y0: -.5, t: 10 });          // 10 cm inside its cell: the flyer comes along the next one
const wall = put({ ax: 20, az: 0, bx: 27, bz: 0, r: .1, y0: -.5, t: 2.6 });            // the back of a bus shelter
put({ ax: 40, az: 40, bx: 40, bz: 40, r: .9, y0: -.5, y1: 1.8, pk: 1 });                 // a parked car: the walker's business, not a post
const fly = (x0, z0, x1, z1, y, speed = 20) => { const d = Math.hypot(x1 - x0, z1 - z0), p = { x: x1, y, z: z1 }, v = { x: (x1 - x0) / d * speed, z: (z1 - z0) / d * speed }; return { met: meetPosts(at, x0, z0, p, v), p, v }; };
const off = (p, o) => Math.hypot(p.x - o.ax, p.z - o.az);

{ // straight at a lamp post, 2 m up, one ordinary frame
  const r = fly(10, 9, 10, 9.67, 2);
  assert.ok(r.met && Math.abs(off(r.p, lamp) - (lamp.r + BODY + .01)) < 1e-6, `stands beside the post: ${off(r.p, lamp)}`);
  assert.ok(Math.hypot(r.v.x, r.v.z) < 1e-6, 'head on, all the speed was into it: none is left (the wall rule of src/autofly.js throws back from that)');
}
{ // a glancing pass keeps the speed along the post
  const r = fly(10.4, 9, 10.4, 9.8, 2);
  assert.ok(r.met && off(r.p, lamp) >= lamp.r + BODY && r.v.z > 3 && r.v.x > 0, `pushed aside and still going: ${JSON.stringify(r.v)}`);
}
{ // a long frame: 6 m in one step does not jump the post
  const r = fly(10, 7, 10.05, 13, 2, 360);
  assert.ok(r.met && r.p.z < 10 && off(r.p, lamp) >= lamp.r + BODY, `stopped before it at 360 m/s: ${JSON.stringify(r.p)}`);
  assert.ok(STEP <= .2 + BODY, 'no step of the sweep is longer than the thinnest post is thick');
}
assert.ok(!fly(10, 7, 10, 13, 10.1).met && !fly(10, 7, 10, 13, -.6 - TALL).met, 'over its top and under its foot the way is free');
assert.ok(fly(10, 9, 10, 9.67, 10 - .1).met && fly(10, 9, 10, 9.67, -.5 - TALL + .1).met, 'feet under the top, head over the foot: met');
assert.ok(!fly(10.9, 7, 10.9, 13, 2).met, 'a body width beside it nothing happens');
{ // a post just inside the next cell
  const r = fly(3.8, 27, 3.8, 33, 2, 360);
  assert.ok(r.met && off(r.p, edge) >= edge.r + BODY, `found in the cell beside the path: ${JSON.stringify(r.p)}`);
}
{ // a shelter wall stops the flyer below its roof only
  const r = fly(23, -3, 23, 3, 1.2, 360);
  assert.ok(r.met && r.p.z < 0 && Math.abs(r.p.z + wall.r + BODY + .01) < 1e-6 && Math.abs(r.v.z) < 1e-6 && !fly(23, -3, 23, 3, 2.7, 360).met);
}
assert.ok(!fly(40, 37, 40, 43, 1, 360).met, 'what has no top is not a post');
{ // dead centre: back the way it came, with nothing undefined
  const p = { x: 10, y: 2, z: 10 }, v = { x: 0, z: 20 };
  assert.ok(meetPosts(at, 10, 9.9, p, v) && [p.x, p.z, v.x, v.z].every(Number.isFinite) && p.z < 10);
}

// ---- in the module: the list, the pole layer, and the collider's answer ----
const el = () => ({ style: {}, classList: { contains: () => false }, append() {}, appendChild() {}, blur() {}, set textContent(v) {}, get textContent() { return ''; } });
globalThis.document = { createElement: tag => tag === 'canvas' ? { ...el(), getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) } : el(), body: el(), activeElement: null, baseURI: 'http://x/', head: el() };
globalThis.addEventListener = () => {};
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.fetch = () => Promise.reject(new Error('offline'));
const scene = new THREE.Scene(), M = (x, z) => new THREE.Matrix4().makeTranslation(x, 0, z);
const lamps = new THREE.InstancedMesh(new THREE.CylinderGeometry(.1, .1, 10).translate(0, 5, 0), new THREE.MeshBasicMaterial(), 1);
lamps.name = 'streetlights'; lamps.setMatrixAt(0, M(6, 0)); scene.add(lamps);
// the pole layer as it is now: a nameless mesh at the root whose box takes in the morph targets (3 m deep), so its shape no longer says "pole"
const poles = new THREE.InstancedMesh(new THREE.BoxGeometry(5.9, 19.3, 2.9).translate(0, 9.2, 0), new THREE.MeshLambertMaterial(), 1);
poles.setMatrixAt(0, M(-6, 0)); scene.add(poles);
// and a flat mesh of the kind the old shape rule took for poles (the numbers on apartment walls): never a post for the flyer
const flat = new THREE.InstancedMesh(new THREE.PlaneGeometry(18.7, 28.6), new THREE.MeshLambertMaterial(), 1);
flat.setMatrixAt(0, M(0, 12)); scene.add(flat);
let walls = 0;
const coll = { push: () => null, slideFlight(q, target, v, dt) { walls++; return this.answer; }, answer: false };
globalThis.window = { __game: { traffic: { agents: [], parked: [] }, fleet: { currentSpec: { kind: 'car' }, currentId: 'x', specs: {}, root: new THREE.Group() }, scene, streetPoles: { mesh: poles }, manifest: { origin: { lat: 37.5, lon: 127, kx: 88000, kz: 111000 } } } };
const st = { mode: 'walk', pos: new THREE.Vector3(0, 0, 0), vy: 0, yaw: 0, onGround: true, camYaw: 0, camPitch: .3, car: { pos: new THREE.Vector3(30, 0, 30), yaw: 0, speed: 0 }, flyVel: new THREE.Vector3() };
const { createCarjack } = await import('../public/carjack/carjack.js');
const cj = createCarjack({ THREE, st, keys: new Set(), camera: new THREE.PerspectiveCamera(65, 16 / 9, .3, 24000), velVec: new THREE.Vector3(), toast() {}, getPerson: () => new THREE.Group(), setMode: m => { st.mode = m; }, surfaceAt: () => 0, coll });
cj.update(.5);
const near = (x, z) => cj.obstacles.filter(o => Math.hypot(o.ax - x, o.az - z) < .3);
assert.equal(near(-6, 0).length, 1, 'the utility pole is in the list, told by its layer');
assert.equal(near(-6, 0)[0].t, TOP.pole); assert.equal(near(6, 0)[0].t, TOP.streetlights);
assert.ok(cj.pushProps({ x: -6.05, z: .05 }, .36, .2), 'on foot nobody walks through a utility pole any more');
assert.ok(cj.obstacles.every(o => o.t == null || o.t - o.y0 > 2), 'every post has a top above its foot');
assert.ok(!near(0, 12).some(o => o.t != null), 'the flat mesh is no post for the flyer');
// the collider's own answer is kept, and the posts are added to it
const slide = (x0, x1, z, y, answer = false) => { coll.answer = answer; const q = new THREE.Vector3(x0, y, z), target = new THREE.Vector3(x1, y, z), v = new THREE.Vector3((x1 - x0) * 60, 0, 0); return { hit: coll.slideFlight(q, target, v, 1 / 60), target, v }; };
{ const n = walls, a = slide(3, 9, 0, 2), b = slide(-3, -9, 0, 2);
  assert.ok(a.hit && a.target.x < 6 - .2 - BODY + .02 && Math.abs(a.v.x) < 1e-6, `lamp post: ${a.target.x}`);
  assert.ok(b.hit && b.target.x > -6 + .2 + BODY - .02 && Math.abs(b.v.x) < 1e-6, `utility pole: ${b.target.x}`);
  assert.equal(walls, n + 2, 'the walls are asked first, once a frame'); }
assert.ok(!slide(3, 9, 0, 10.2).hit && slide(-3, -9, 0, 10.2).hit && !slide(-3, -9, 0, 11.7).hit, 'over the lamp post at 10.2 m, not yet over the pole; over the pole at 11.7 m');
assert.ok(slide(3, 9, 5, 2, true).hit && !slide(3, 9, 5, 2).hit, 'beside the posts the answer is the walls alone');
assert.match(read('src/autofly.js'), /if \(nearSkyline && coll\.slideFlight\?\.\(_fD, P, v, dt\)\) \{\s*frame\.hit = Mh\(vx - v\.x, vz - v\.z\);\s*if \(manual && frame\.hit > \.01\) strike\(/, 'the flight still asks the collider and strikes on its answer');
console.log(`suit-meets-posts: OK (lamp posts ${TOP.streetlights} m, signal posts ${TOP['traffic-light-poles']} m, utility poles ${TOP.pole} m; body ${BODY} m wide to each side, ${TALL} m tall)`);
process.exit(0);
