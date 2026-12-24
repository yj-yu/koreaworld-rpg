// The way through a shop door: the steps up to it, the picture of the street behind the glass, the camera over the shoulder
// and the steps back out. Real rooms and real module code, a scripted frame loop instead of a GPU.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { createDoorway, doorOf, freeWay, tallThings, ZOOM } from '../public/interact/doorway.js';
import { blank, clearStreet, createStreetView, EYE, fold, shell, shotsFor } from '../public/interact/street-view.js';

let queue = [], flat = false;
const el = () => ({ style: {}, classList: { add() {}, remove() {}, contains: () => false }, getContext: () => new Proxy({ measureText: () => ({ width: 30 }), drawImage() { draws++; },
  getImageData: (x, y, w, h) => ({ data: Uint8ClampedArray.from({ length: w * h * 4 }, (_, i) => flat ? 0 : i % 4 === 3 ? 255 : (i * 7) % 200) }) }, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => (o[k] = v, true) }) });
let draws = 0;
const D = globalThis.document = { body: { prepend() {} }, hidden: false, createElement: el };
globalThis.requestAnimationFrame = f => queue.push(f); globalThis.cancelAnimationFrame = () => {};
const J = JSON.parse(fs.readFileSync('public/data/city-interact.json', 'utf8'));
const near = (a, b, e, say) => assert.ok(Math.abs(a - b) < e, `${say}: ${a} is not ${b}`);

// ---- where the door is
const at = doorOf({ x: 10, z: 20, nx: .94, nz: -.35 }, { x: 14, y: 5, z: 19 });
near(Math.hypot(at.x - 10, at.z - 20), .9, 1e-6, 'one step from the wall'); near(Math.sin(at.heading), .94, .01, 'the street lies along the wall normal');
assert.deepEqual([doorOf({ x: 0, z: 0 }, { x: 3, y: 0, z: 4 }).x, doorOf({ x: 0, z: 0 }, { x: 3, y: 0, z: 4 }).nz], [3, .8], 'no wall known: no walk, the street is behind the player');
assert.equal(doorOf({ x: 0, z: 0, nx: 0, nz: 1 }, { x: 0, y: 0, z: -4 }).z, -4, 'never through the building');

// ---- the picture outside the glass
for (const aspect of [1100 / 620, 1, 390 / 844]) {
  const plan = shotsFor(aspect), s = shell(10, plan), v = new THREE.Vector3();
  assert.equal(plan.turns.length, aspect > 1.05 ? 1 : 2);
  assert.ok(s.index.length / 3 < 3000 && s.uv.every(x => x >= 0 && x <= 1));
  // Every point must show exactly what the game camera saw in that direction.
  let seen = 0;
  for (let i = 0; i < s.pos.length / 3; i++) {
    const [x, y, z] = s.pos.slice(i * 3, i * 3 + 3), k = s.uv[i * 2] * plan.turns.length | 0;
    assert.ok(z > 5.05, 'outside the front wall');
    const cam = new THREE.PerspectiveCamera(plan.fov, aspect, .1, 100), a = plan.turns[k];
    cam.position.set(0, EYE, 5.35); cam.lookAt(-Math.sin(a) * Math.cos(.1), EYE - Math.sin(.1), 5.35 + Math.cos(a) * Math.cos(.1)); cam.updateMatrixWorld();
    v.set(x, y + .03, z).project(cam); if (Math.abs(v.x) > .97 || Math.abs(v.y) > .97 || v.z > 1) continue;
    const u = s.uv[i * 2] * plan.turns.length - k; seen++;
    near(u, .5 + .5 * v.x, .004, 'left and right'); near(s.uv[i * 2 + 1], .5 + .5 * v.y, .004, 'up and down');
  }
  assert.ok(seen > 200, 'most of the picture is used');
}
near(fold(1.2, 1), .8, 1e-9, 'mirrored past the edge'); near(fold(-1.2, 1), -.8, 1e-9, 'mirrored past the other edge'); near(fold(.4, 1), .4, 1e-9, 'inside');
assert.ok(blank(new Uint8ClampedArray(64)) && blank(new Uint8ClampedArray(64).fill(255)) && !blank(Uint8ClampedArray.from([9, 9, 9, 255, 90, 40, 30, 255])));

// ---- a game small enough to step by hand
const room = buildInterior(THREE, 'cafe', '동네커피', J.menu.cafe, 'cafe', { real: true, shop: { x: 0, z: 0 } });
const st = { mode: 'walk', pos: new THREE.Vector3(3.4, 0, .8), camYaw: 2.4, camPitch: .3, camDist: 7, yaw: 1, walkPhase: 0, vy: 0 };
const camera = new THREE.PerspectiveCamera(65, 1100 / 620, .3, 24e3), person = new THREE.Group(), keys = new Set(), scene = new THREE.Scene();
const renders = [], renderer = { domElement: { width: 1100, height: 620 }, render: (s, c) => renders.push([s === scene, c.position.toArray()]) };
const G = { worldFrames: 0, renderer, scene, camera }, wall = { push(p, r) { if (p.x < r) { p.x = r; return true; } } };
const g = { THREE, st, camera, keys, scene, velVec: new THREE.Vector3(), getPerson: () => person, heightAt: () => 0, coll: wall };
const door = createDoorway({ D, g, st, getGame: () => G }), frames = [];
function frame(dt = 1 / 60) {          // like loop() in src/main.js: the game first, then what was queued since
  const q = queue; queue = [];
  const own = door.step(dt); if (!own) frames.push('free');
  camera.position.set(st.pos.x + Math.sin(st.camYaw) * st.camDist, st.pos.y + 1.6, st.pos.z + Math.cos(st.camYaw) * st.camDist); camera.updateProjectionMatrix();
  door.afterCamera(); renderer.render(scene, camera); G.last = { fov: camera.fov, seen: person.visible, yaw: st.camYaw, eye: st.pos.toArray() }; G.worldFrames++;
  for (const f of q) f(performance.now()); return own;
}
const stop = doorOf({ x: 0, z: 0, nx: 1, nz: 0 }, st.pos); let there = false, n = 0;
door.approach(stop).then(() => { there = true; });
let last = st.pos.x, jump = 0;
while (!there && n++ < 200) { frame(); jump = Math.max(jump, Math.abs(st.pos.x - last)); last = st.pos.x; await null; }
assert.ok(n <= 40, 'at the door in ' + n + ' frames'); assert.ok(jump < .09, 'a walk, not a leap'); assert.ok(st.pos.x < 1.4);
assert.deepEqual(door.doing?.do, ['reach'], 'a hand on the door');
near(Math.cos(st.camYaw - Math.PI / 2), 1, .05, 'the camera came round behind the back');

// One frame looks out of the door, the next one is as before
const kept = [st.camYaw, st.camPitch, st.camDist, ...st.pos.toArray(), camera.fov];
const view = createStreetView({ THREE, LAYER, renderer, aim: door.aim, doc: D });
const shot = view.capture({ eye: st.pos.toArray(), yaw: stop.heading }, 12.5, 'clear');
frame(0); near(G.last.yaw, stop.heading + Math.PI, 1e-6, 'turned to the street'); assert.equal(G.last.seen, false, 'the player is not in the picture'); assert.ok(G.last.fov > 80);
assert.equal(await shot, true); assert.deepEqual([st.camYaw, st.camPitch, st.camDist, ...st.pos.toArray(), camera.fov], kept, 'nothing of it stays'); assert.equal(person.visible, true);
assert.equal(view.attach(room), true); const pane = room.group.getObjectByName('street-view');
assert.ok(pane.layers.isEnabled(LAYER) && !pane.layers.isEnabled(0) && pane.material.toneMapped === false && pane.material.map.colorSpace === THREE.SRGBColorSpace);
// A black or lost picture keeps the plain panes
flat = true; const dark = createStreetView({ THREE, LAYER, renderer, aim: door.aim, doc: D }), bad = dark.capture({ eye: st.pos.toArray(), yaw: 0 }, 12); frame(0);
assert.equal(await bad, false); assert.equal(dark.attach(room), false); flat = false;
// Rooms that open their own front are asked to, others without glass are left alone
const asked = []; const other = (openFront, kind = 'conv') => ({ kind, D: 11, group: new THREE.Group(), openFront });
const again = createStreetView({ THREE, LAYER, renderer, aim: door.aim, doc: D }), p2 = again.capture({ eye: st.pos.toArray(), yaw: 0 }, 12); frame(0); await p2;
assert.equal(again.attach(other()), false); assert.equal(again.attach(other(on => { asked.push(on); })), true); assert.deepEqual(asked, [true]);
// Much later in the day it is renewed indoors: the room is drawn over it in the same frame
view.keep({ eye: st.pos.toArray(), yaw: 0 }, 12.9, 'clear'); assert.ok(!door.busy || queue.length === 0, 'half an hour changes nothing');
const v0 = pane.material.map.version, renew = view.keep({ eye: st.pos.toArray(), yaw: 0 }, 20, 'clear', 1); await null; await null; renders.length = 0; frame(0);
assert.equal(await renew, true); assert.equal(renders.length, 2, 'street, then the room again'); assert.ok(pane.material.map.version > v0);

// ---- a painted street of a baked front goes, the front stays
const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 5, 1, 0, 5, 0, 1, 5.1, 0, 0, 7, 1, 0, 7, 0, 1, 8], 3)); geo.setIndex([0, 1, 2, 3, 4, 5]);
assert.equal(clearStreet(geo, 5.3), 1); assert.deepEqual([...geo.index.array], [0, 1, 2]);

// ---- indoors: over the shoulder, never behind a wall or inside a shelf, whatever the player does
door.release(); st.camDist = ZOOM;
const rooms = [['cafe', 'cafe'], ['conv', 'conv'], ['rest', 'food'], ['book', 'book'], ['bakery', 'bakery']].map(([k, sk]) => buildInterior(THREE, k, '동네가게', J.menu[k], sk, { real: true }));
for (const r of rooms) {
  const tall = tallThings(THREE, r), o = r.group.position.set(100, 3, -50); let wide = 0, all = 0;
  if (r.kind === 'conv' || r.kind === 'book') assert.ok(tall.length > 1, r.kind + ' has shelves');
  for (let x = -r.W / 2 + .4; x < r.W / 2 - .35; x += .9) for (let z = -r.D / 2 + .4; z < r.D / 2 - .35; z += .9) {
    if (r.solid.some(([a, b, c, d]) => x > a - .3 && x < c + .3 && z > b - .3 && z < d + .3)) continue;
    for (let yaw = 0; yaw < 6.2; yaw += .7) for (const pitch of [-.5, .16, 1.2]) {
      Object.assign(st, { camYaw: yaw, camPitch: pitch, camDist: ZOOM }); st.pos.set(o.x + x, o.y, o.z + z); door.view(r, .5, 1.6);
      const c = camera.position, u = c.x - o.x, v = c.z - o.z, y = c.y - o.y; all++;
      assert.ok(Math.abs(u) <= r.W / 2 - .17 && Math.abs(v) <= r.D / 2 - .17 && y > .2 && y < r.H - .1, `${r.kind}: camera at ${u} ${y} ${v}`);
      for (const s of tall) assert.ok(!(u > s[0] && u < s[2] && v > s[1] && v < s[3] && y < s[4]), r.kind + ': camera in a shelf');
      if (Math.hypot(u - x, v - z) > .5) wide++;
    }
  }
  assert.ok(wide / all > .8, `${r.kind}: room for the picture ${wide}/${all}`);
}
// In the open the body stands clear of the middle; the wheel still brings the camera closer; first person keeps its own eyes
const r = rooms[0]; Object.assign(st, { camYaw: 0, camPitch: .16, camDist: ZOOM }); st.pos.set(100, 3, -50.3);
for (let i = 0; i < 60; i++) door.view(r, 1 / 60, 1.6);
camera.updateMatrixWorld(); const body = new THREE.Vector3(100, 4.2, -50.3).project(camera); assert.ok(Math.abs(body.x) > .25 && Math.abs(body.x) < .75, 'body at ' + body.x);
const reach = camera.position.distanceTo(st.pos); st.camDist = ZOOM * .89; for (let i = 0; i < 60; i++) door.view(r, 1 / 60, 1.6);
assert.ok(camera.position.distanceTo(st.pos) < reach - .05); assert.equal(st.camDist, ZOOM);
G.cj = { fp: true }; camera.position.set(1, 2, 3); door.view(r, 1 / 60, 1.6); assert.deepEqual(camera.position.toArray(), [1, 2, 3]); delete G.cj;
near(freeWay({ W: 8, D: 8, H: 3.2 }, [[-1, -2, 1, -1.5, 1.8]], 0, 1.6, 0, 0, 0, -1, 3), 1.32, .01, 'stops before a shelf'); near(freeWay({ W: 8, D: 8, H: 3.2 }, [[-1, -2, 1, -1.5, 1.4]], 0, 1.6, 0, 0, 0, -1, 3), 3, .01, 'looks over a low one');

// ---- out again: two steps, and a key hands over at once
st.pos.set(.9, 0, 0); frames.length = 0; let out = false; door.stepOut(stop).then(() => { out = true; });
for (n = 0; !out && n++ < 200;) { frame(); await null; } assert.ok(st.pos.x > 2.2 && st.pos.x < 2.8, 'on the pavement at ' + st.pos.x); assert.ok(n < 75); assert.equal(door.busy, false);
door.stepOut(stop); frame(); keys.add('KeyA'); assert.equal(frame(), false, 'the player takes over'); assert.equal(door.doing, null);
for (const x of [room, ...rooms]) x.dispose();
console.log('[PASS] shop doorway: walk, street picture, camera indoors, way out');
process.exit(0);
