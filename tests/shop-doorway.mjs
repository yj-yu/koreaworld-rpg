// The way through a shop door: the steps up to it, the picture of the street behind the glass, the camera over the shoulder
// and the steps back out. Real rooms and real module code, a scripted frame loop instead of a GPU.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { createDoorway, doorOf, freeWay, tallThings, ZOOM } from '../public/interact/doorway.js';
import { createShopDoor, FRAMELESS } from '../public/interact/shop-door.js';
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
for (const aspect of [1100 / 620, 1, 390 / 844]) for (const rise of [0, 4.2, 7]) {
  const plan = shotsFor(aspect), s = shell(10, { ...plan, rise }), v = new THREE.Vector3();
  near(s.pos[1], -rise - .03, 1e-6, 'pavement stays below the window');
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
const upstairs = createStreetView({ THREE, LAYER, renderer, aim: door.aim, doc: D });
const shot2 = upstairs.capture({ eye: [st.pos.x, 4.2, st.pos.z], yaw: stop.heading, rise: 4.2 }, 12.5, 'clear');
frame(0);
assert.ok(await shot2 && upstairs.attach(room));
near(upstairs.mesh.geometry.getAttribute('position').getY(0), -4.23, 1e-5, 'captured street below the window');
assert.deepEqual([st.camYaw, st.camPitch, st.camDist, ...st.pos.toArray(), camera.fov], kept);
upstairs.mesh.removeFromParent(); upstairs.drop();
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
// At a shared counter the employee's face needs to clear the player's head.
// Project the facing edges in both orientations at conversational distance.
{
  const room = { ...rooms[0], group: new THREE.Group(), W: 8, D: 8, H: 3.2 };
  const point = (x, z) => new THREE.Vector3(x, 1.6, z).project(camera).x;
  const aspect = camera.aspect, { camYaw, camPitch } = st, pos = st.pos.clone();
  st.pos.set(0, 0, 0);
  for (const [w,h] of [[390,664],[360,800],[768,1024],[960,540]]) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    for (const p of [0,.16]) {
      st.camPitch = p;
      door.view(room, .5, 1.6);
      camera.updateMatrixWorld();
      const edge = point(.2, 0), left = point(-.16, -1.6);
      assert.ok(edge < left, `the clerk's face is hidden at ${w}x${h}, pitch ${p}`);
      assert.ok(Math.abs(point(0, -1.6)) < .2 && Math.abs(point(0, 0)) < .55, 'both heads in frame');
      assert.equal(st.camYaw,camYaw);
      assert.equal(st.camPitch,p);
    }
  }
  // Far end of a pinch. Keep the same clearance at the counter.
  camera.aspect = 390 / 664;
  camera.updateProjectionMatrix();
  // One pinch changes the requested distance at once. Both faces
  // should move with the camera rather than jumping ahead of it.
  function pinch(k) {
    st.camDist = ZOOM * k;
    for (let i = 0; i < 24; i++) {
      const before = point(0, -1.6);
      door.view(room, 1 / 60, 1.6);
      camera.updateMatrixWorld();
      assert.ok(Math.abs(point(0, -1.6) - before) < .04, 'steady across the counter');
    }
  }
  door.view(room, .5, 1.6);
  camera.updateMatrixWorld();
  pinch(1.3); pinch(1.3);
  assert.ok(point(.2, 0) < point(-.16, -1.6), 'wide view');
  pinch(.75); pinch(8 / 9);
  // Right shoulder up against a wall. Look over the left without
  // pointing the walking controls away from the counter.
  st.pos.set(3.63, 0, 0);
  for (let i = 0; i < 40; i++) {
    door.view(room, 1 / 60, 1.6);
    assert.ok(camera.position.x <= 3.82);
  }
  camera.updateMatrixWorld();
  assert.ok(point(3.63 - .2, 0) > point(3.63 + .16, -1.6), 'left shoulder');
  // A wall close behind the camera cuts the boom. The picture keeps the
  // walking heading there, and what lies ahead stays on the screen.
  const off = () => { const e = camera.matrixWorld.elements, a = Math.atan2(e[8], e[10]) - st.camYaw; return Math.atan2(Math.sin(a), Math.cos(a)); };
  for (const [w,h] of [[390,844],[430,932]]) {
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    for (let back = .4; back < 2.45; back += .1) {
      st.pos.set(0, 0, 4 - back);
      for (let i = 0; i < 90; i++) door.view(room, 1 / 60, 1.6);
      camera.updateMatrixWorld();
      assert.ok(Math.abs(point(0, 1 - back)) < .8, `the way ahead is off the screen ${back} m from the wall at ${w}x${h}`);
      if (back < 1.15) assert.ok(Math.abs(off()) < .05, `the picture is turned ${off()} at ${back} m`);
    }
  }
  // Beside a wall the shoulder changes while the camera turns. The
  // picture may not leap in a single frame, nor the camera sideways.
  // A shelf can still cut the boom at once.
  const beside = () => (camera.position.x - st.pos.x) * Math.cos(st.camYaw) - (camera.position.z - st.pos.z) * Math.sin(st.camYaw);
  st.pos.set(-3.6, 0, 0);
  for (let i = 0; i < 60; i++) door.view(room, 1 / 60, 1.6);
  camera.updateMatrixWorld();
  for (let i = 0, was = off(), at = beside(); i < 723; i++) {
    st.camYaw += .0087;
    door.view(room, 1 / 60, 1.6);
    camera.updateMatrixWorld();
    const now = off();
    assert.ok(Math.abs(now - was) < .06, `the picture leaps ${now - was} at yaw ${st.camYaw}`);
    assert.ok(Math.abs(beside() - at) < .15, `the camera jumps ${beside() - at} m sideways at yaw ${st.camYaw}`);
    was = now; at = beside();
  }
  st.pos.copy(pos);
  Object.assign(st,{camYaw,camPitch});
  camera.aspect = aspect; camera.updateProjectionMatrix(); door.view(r,.5,1.6);
}
const reach = camera.position.distanceTo(st.pos); st.camDist = ZOOM * .89; for (let i = 0; i < 60; i++) door.view(r, 1 / 60, 1.6);
assert.ok(camera.position.distanceTo(st.pos) < reach - .05); assert.equal(st.camDist, ZOOM);
G.cj = { fp: true }; camera.position.set(1, 2, 3); door.view(r, 1 / 60, 1.6); assert.deepEqual(camera.position.toArray(), [1, 2, 3]); delete G.cj;
near(freeWay({ W: 8, D: 8, H: 3.2 }, [[-1, -2, 1, -1.5, 1.8]], 0, 1.6, 0, 0, 0, -1, 3), 1.32, .01, 'stops before a shelf'); near(freeWay({ W: 8, D: 8, H: 3.2 }, [[-1, -2, 1, -1.5, 1.4]], 0, 1.6, 0, 0, 0, -1, 3), 3, .01, 'looks over a low one');

// ---- out again: two steps, and a key hands over at once
st.pos.set(.9, 0, 0); frames.length = 0; let out = false; door.stepOut(stop).then(() => { out = true; });
for (n = 0; !out && n++ < 200;) { frame(); await null; } assert.ok(st.pos.x > 2.2 && st.pos.x < 2.8, 'on the pavement at ' + st.pos.x); assert.ok(n < 75); assert.equal(door.busy, false);
door.stepOut(stop); frame(); keys.add('KeyA'); assert.equal(frame(), false, 'the player takes over'); assert.equal(door.doing, null);
// ---- a front with a glass door: the hand takes its bar, the door comes along, and it falls shut behind the player on the way out
{
  keys.clear(); const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial(), 1); m.name = FRAMELESS; m.setMatrixAt(0, new THREE.Matrix4().makeRotationY(Math.PI / 2).setPosition(0, 0, 1.5)); scene.add(m);
  const base = [...m.instanceMatrix.array], make = () => createShopDoor({ THREE, G: () => ({ scene }) }), leaf = make(), d2 = createDoorway({ D, g, st, leaf, getGame: () => G }), c = { x: 0, z: 0, nx: 1, nz: 0 }, tick = () => { const q = queue; queue = []; d2.step(1 / 60) || d2.tick(1 / 60); for (const f of q) f(performance.now()); };
  st.pos.set(3.4, 0, .8); const to = d2.front(doorOf(c, st.pos), c); assert.ok(to.leaf); near(to.x, .74, 1e-3, 'close enough for the hand'); let ok = false, n = 0, open = 0; d2.approach(to).then(() => { ok = true; });
  while (!ok && n++ < 200) { tick(); await null; } assert.ok(n < 130, n + ' frames'); assert.ok(leaf.open === 0, 'not before the hand is there'); ok = false; d2.pull().then(() => { ok = true; });
  for (n = 0; !ok && n++ < 200;) { tick(); await null; if (leaf.open > .05) { const h = d2.doing?.at.point; assert.deepEqual(d2.doing?.do, ['use_at']); assert.ok(Math.hypot(h.x - st.pos.x, h.z - st.pos.z) < .95, 'the hand stays on it'); } } assert.ok(leaf.open > 1.1 && n < 75, `open ${leaf.open.toFixed(2)} after ${n} frames`); assert.ok(st.pos.x > .95, 'a step back');
  d2.release(); d2.shut(); assert.deepEqual([...m.instanceMatrix.array], base); assert.equal(d2.doing, null);
  ok = false; d2.stepOut(to).then(() => { ok = true; }); for (n = 0; !ok && n++ < 200;) { tick(); await null; open = Math.max(open, leaf.open); } assert.ok(open > 1.1 && st.pos.x > 2); for (n = 0; n < 600; n++) tick(); assert.deepEqual([...m.instanceMatrix.array], base, 'it fell shut'); assert.equal(scene.userData.doorsInUse.size, 0);
  // Narrow pavement like the one in front of 코코호도 in Bongcheon.
  // Exercise the road classifier and the compressed walking camera together.
  const coll = new ChunkCollider();
  coll.setChunk('0,0', [{ pts: [-4,-4,0,-4,0,5,-4,5], x0: -4, x1: 0, z0: -4, z1: 5, top: 8 }]);
  const road = (x, y, detail) => coll.setRoad('0,0', {
    pos: [x,y,0, x,y,4, 8,y,4, 8,y,0], norm: [0,1,0, 0,1,0, 0,1,0, 0,1,0],
    idx: [0,1,2, 0,2,3], detail: Array(4).fill(detail),
  });
  const trip = { riding: false }, guided = createDoorway({ D, g: { ...g, coll, traffic: () => trip }, st, leaf, getGame: () => G });
  const P = st.pos;
  for (const fps of [15, 60, 120]) for (const [edge, level, detail] of [[1.16, 0, 1024], [1.9, 0, 1024], [1.9, 5, 1024], [1.9, 0, 0]]) {
    const dt = 1 / fps, lane = !level && detail >= 10;
    road(edge, level, detail);
    P.set(.76, 0, 1.72);
    Object.assign(st, { yaw: to.heading, camYaw: to.heading + Math.PI, camPitch: .16, camDist: 7 });
    const done = guided.stepOut(to);
    assert.ok(!coll.inTrafficLane(P.x, P.z, P.y), 'safe first step below the fade');
    for (let i = 0; i < 2 * fps && guided.busy; i++) {
      guided.step(dt);
      assert.ok(!coll.inTrafficLane(P.x, P.z, P.y), 'stays off the traffic lane at ' + fps);
    }
    assert.equal(guided.busy, false);
    assert.equal(await done, true);
    if (lane) assert.ok(P.x <= edge - .349 && P.x >= .75, 'space before the kerb');
    else assert.ok(P.x > 2, 'pass a shared alley or a road on another level');
    const focus = P.clone(); focus.y += 1.6;
    const eye = focus.clone().add(new THREE.Vector3(-7 * Math.cos(st.camPitch), 7 * Math.sin(st.camPitch), 0));
    createWalkCamera(coll)(eye, focus, dt);
    assert.ok(eye.x > .1 && eye.x < P.x, 'camera clear of the wall');
    const frame = new THREE.Matrix4(); m.getMatrixAt(0, frame);
    const local = eye.applyMatrix4(frame.invert());
    assert.ok(Math.abs(local.x) > .475 || Math.abs(local.z) > .1, 'camera clear of the glass');
    for (let i = 0; i < fps * 5; i++) guided.tick(dt);
    assert.equal(scene.userData.doorsInUse.size, 0, 'the door closes behind the player');
  }
  // Pulling a door makes the player take a step back, also on narrow paving.
  road(1.01, 0, 1024); P.set(.76, 0, 1.72);
  const handle = guided.front(doorOf(c, P), c);
  const approached = guided.approach(handle);
  guided.step(1 / 60); assert.equal(await approached, true);
  const pulled = guided.pull();
  for (let i = 0; i < 24; i++) { guided.step(1 / 15); assert.ok(P.x < 1.01); }
  await pulled; assert.ok(leaf.open > 1.1); guided.release(); guided.shut();
  // The first placement at a corner can itself be in the lane.
  road(.4, 0, 1024); P.set(.9, 0, 4.4);
  guided.stepOut(to);
  assert.deepEqual(P.toArray(), [.9, 0, 4.4]);
  assert.equal(scene.userData.doorsInUse.size, 0); guided.release();
  // Boarding before the hand has pulled the door must also release it.
  P.set(.76, 0, 1.72);
  const cancelled = guided.approach(guided.front(doorOf(c, P), c));
  assert.equal(scene.userData.doorsInUse.size, 1);
  trip.riding = true;
  assert.equal(guided.step(1 / 60), false);
  assert.equal(await cancelled, false);
  assert.equal(scene.userData.doorsInUse.size, 0);
  trip.riding = false;
  guided.approach(guided.front(doorOf(c, P), c));
  guided.release(); // A cancelled load before the next animation frame.
  assert.equal(scene.userData.doorsInUse.size, 0);
  // A trip accepted during the dip must not pull the player back to the door.
  for (const mode of ['drive', 'walk']) {
    st.mode = mode; trip.riding = mode === 'walk'; P.set(120, 30, 40);
    assert.equal(await guided.stepOut(to), false);
    assert.deepEqual(P.toArray(), [120, 30, 40]);
    assert.equal(guided.busy, false);
    assert.equal(scene.userData.doorsInUse.size, 0);
  }
  trip.riding = false; P.set(2, 0, 1.5);

  const other = make(); other.take(0, 1.5, 1, 0); assert.ok(!d2.front(doorOf(c, st.pos), c).leaf, 'somebody else has it in hand: in as before'); other.shut(); m.removeFromParent(); assert.ok(!d2.front(doorOf(c, st.pos), c).leaf, 'no door drawn: in as before');
}
for (const x of [room, ...rooms]) x.dispose();
console.log('[PASS] shop doorway: walk, street picture, camera indoors, way out');
process.exit(0);
