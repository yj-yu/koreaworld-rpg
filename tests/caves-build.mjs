// The caves as they are built and walked: trails that never cut into themselves, one tread for every step, pieces that join, stay clear of the trail and are given
// back, and a visit from the gate to the far end and out again with nothing left behind.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { createBuilder } from '../public/caves/builder.js';
import { openAt, placeEye } from '../public/caves/camera.js';
import { roosts } from '../public/caves/bats.js';
import { createCaves } from '../public/caves/index.js';
import { straws } from '../public/caves/forms.js';
import { lampsOf } from '../public/caves/lamps.js';
import { LONG, buildPiece, createPieces, piecesOf } from '../public/caves/pieces.js';
import { portalShape } from '../public/caves/portal.js';
import { DECK, bed, roof, buildRock } from '../public/caves/rock.js';
import { enterCave } from '../public/caves/room.js';
import { clearance, planRoute } from '../public/caves/route.js';
import { createWalker, walk } from '../public/caves/walk.js';
import { sculpt } from '../public/nature/kit.js';

// Cross both a vertex page and a triangle page. WebGL2 cannot draw index
// 65535 with a 16-bit element buffer (fixed primitive restart).
{
  const light = [0, 1, 4], B = createBuilder(() => light);
  assert.equal(B.done().i.length, 0);
  const normal = [-1, 0, 1], colour = [1, .5, 0];
  for (let j = 0; j < 65535; j++) {
    assert.equal(B.corner([j, -j, .25], normal, colour), j);
    if (j >= 2) B.tri(j - 2, j - 1, j);
  }
  const small = B.done();
  assert(small.i instanceof Uint16Array);
  assert.equal(small.i.length, B.triangles * 3);
  for (let j = 0; j < B.triangles; j++) {
    const offset = j * 3;
    assert.equal(small.i[offset], j);
    assert.equal(small.i[offset + 1], j + 1);
    assert.equal(small.i[offset + 2], j + 2);
  }
  B.as(5, [4, 0, 1]).corner([65535, 0, 1], normal, colour);
  B.tri(0, 65534, 65535);
  const large = B.done();
  assert(large.i instanceof Uint32Array);
  assert.deepEqual([...large.i.slice(-3)], [0, 65534, 65535]);
  assert.equal(small.i.at(-1), 65534);
  assert.deepEqual([...large.p.slice(6141, 6147)], [2047, -2047, .25, 2048, -2048, .25]);
  assert.deepEqual([...large.n.slice(-4)], [-127, 0, 127, 0]);
  assert.deepEqual([...large.c.slice(-4)], [255, 127, 0, 255]);
  assert.deepEqual([...large.l.slice(-8)], [0, 127, 255, 0, 255, 0, 127, 160]);
  for (const a of Object.values(small)) assert.equal(a.buffer.byteLength, a.byteLength);
}

const { abs, hypot, max, min } = Math;
const caves = JSON.parse(fs.readFileSync(new URL('../public/data/caves/caves.json', import.meta.url))), run = g => { let r; do r = g.next(); while (!r.done); return r.value; };
const plans = new Map(caves.map(c => [c.id, planRoute(c)]));
// The handrail at Hwanseongul blocks a walk, supports a jump on either
// side and lets the visitor step back down without crossing the barrier.
for (const dt of [.1, 1 / 60]) for (const side of [-1, 1]) {
  const R = plans.get('hwanseon'), c = createWalker(R);
  const move = (dir, jump) => {
    for (let i = 0; i < Math.round(.8 / dt); i++) walk(R, c, dt, 0, dir, R.yaw(c.s) + Math.PI, false, jump);
  };
  move(side, false);
  assert(abs(c.u) < DECK && c.grounded && c.y === R.y(c.s));
  move(side, true);
  assert.equal(abs(c.u), DECK);
  assert(c.grounded && abs(c.y - R.y(c.s) - 1.05) < .001);
  move(0, true);
  assert(c.grounded && !c.vy, 'holding jump cannot launch another jump');
  // A short tap toward the path stays on the rail. Releasing the stick
  // should bring the feet back over the pipe, without a sideways snap.
  const across = () => walk(R, c, dt, 0, -side, R.yaw(c.s) + Math.PI, false);
  for (let i = 0; i < Math.round(.1 / dt); i++) across();
  assert(c.grounded && abs(c.u) < DECK && c.y > R.y(c.s) + 1);
  for (let i = 0; i < Math.round(.3 / dt); i++) {
    const u = c.u;
    walk(R, c, dt, 0, 0, 0, false);
    assert(abs(c.u - u) <= 1.9 * dt + 1e-6);
  }
  assert.equal(abs(c.u), DECK, 'feet back on the pipe after releasing the stick');
  move(-side, false);
  assert(abs(c.u) < DECK && c.grounded && c.y === R.y(c.s));
}

// On this bend the deck curves 7 cm away from the straight bar between posts.
for (const u of [-DECK, DECK]) {
  const R = plans.get('hwanseon'), c = createWalker(R);
  c.s = 1364; c.u = u; c.y = R.y(c.s) + 1.05;
  [c.x, c.z] = R.side(c.s, u);
  for (let i = 0; i < 90; i++) {
    walk(R, c, 1/60, 1, 0, R.yaw(c.s) + Math.PI, false);
    const a = Math.floor(c.s/2)*2, b = a + 2, t = (c.s-a)/2;
    const [x,z] = R.side(a, u), [xx,zz] = R.side(b, u);
    assert(c.grounded && abs(c.y - (R.y(a) + t*(R.y(b) - R.y(a)) + 1.05)) < .001);
    assert(hypot(c.x-x-t*(xx-x), c.z-z-t*(zz-z)) < .001, 'follow both ends of the same rail');
  }
  assert(c.s > 1366, 'walk past the next post');
}

// At the Cheongok entrance there is room for a jump beside the rail,
// but no headroom for standing on the pipe itself.
{
  const R = plans.get('cheongok'), c = createWalker(R);
  for (let i = 0; i < 60; i++) walk(R, c, 1/60, 0, 1, R.yaw(c.s) + Math.PI, false);
  for (let i = 0; i < 90; i++) {
    walk(R, c, 1/60, 0, i < 14 ? 1 : 0, R.yaw(c.s) + Math.PI, false, i < 14);
    assert(c.y + 1.7 <= R.y(c.s) + roof(R, c.s, c.u) + 1e-6);
  }
  assert(c.grounded && c.y === R.y(c.s), 'an overhang leaves no room to balance');
}

// A straw must cross its support, leave headroom and never float beyond the arch.
{
  const tips = [];
  const B = { as() {}, turned(x, z, rings) { tips.push(rings); } };
  const R = { y: () => 1, side: (s, u) => [s, u], ceiling: s => [undefined, 2.9, 3.1, 4][s] };
  for (let s = 0; s < 4; s++) straws(B, R, s, 0, .6, 1);
  assert.equal(tips.length, 2);
  assert.equal(tips[0][1][0], 3);
  for (const [i, rings] of tips.entries()) {
    const y = i ? 4 : 3.1;
    assert(rings[0][0] > y && rings[1][0] < y && rings[1][0] >= 3);
  }
}

// Compare the attachment points to the rendered triangles, including
// sloped passages and rays on a join between mesh sections.
for (const [id, from] of [['baengnyong', 96], ['manjang', 448], ['hwanseon', 384], ['gosu', 32]]) {
  const R = plans.get(id);
  for (const sides of [24, 36]) {
    const B = createBuilder(() => [0, 0, 0]);
    const ceiling = run(buildRock(B, R, from, from + LONG, sides));
    const { p, i } = B.done();
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(p, 3));
    geometry.setIndex(new THREE.BufferAttribute(i, 1));
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geometry, material);
    const ray = new THREE.Raycaster();
    ray.ray.direction.set(0, 1, 0);
    for (const d of [.25, 4.3, 12.7, 19.2, 24, 30.5, 31.95]) {
      const s = from + d;
      for (const fraction of [-.28, -.11, .04, .21]) {
        const [x, z] = R.side(s, R.w(s) * fraction);
        ray.ray.origin.set(x, R.y(s) + .5, z);
        const contact = ray.intersectObject(mesh)[0];
        assert(contact && abs(contact.point.y - ceiling(s, x, z)) < .002, id + ' ceiling at ' + s);
      }
    }
    geometry.dispose();
    material.dispose();
  }
}


for (const [id, R] of plans) {
  assert(clearance(R) > 1, `${id}: the trail cuts into itself (${clearance(R).toFixed(1)} m)`);
  // the length of the trail, up and down included, is the published one
  let long = 0;
  for (let s = 1; s <= R.L; s++) long += hypot(R.X[s] - R.X[s - 1], R.Y[s] - R.Y[s - 1], R.Z[s] - R.Z[s - 1]);
  assert(abs(long / R.L - 1) < .03, `${id}: ${long | 0} m for ${R.L}`);
  // a flight leads from one height to the next without a jump
  for (let s = .25; s <= R.L; s += .25) assert(abs(R.y(s) - R.y(s - .25)) < .25, `${id}: a jump at ${s}`);
  const flights = R.flights.flat();
  assert(flights.every(f => abs(f.rise) > .1 && abs(f.rise) < .26), `${id}: steps of ${flights.map(f => f.rise.toFixed(2))}`);
  R.parts.forEach((p, i) => assert(abs(R.y(min(R.L, R.starts[i] + p.len)) - R.y(R.starts[i]) - (p.dy || 0)) < .6, `${id}: part ${i} climbs ${(R.y(R.starts[i] + p.len) - R.y(R.starts[i])).toFixed(1)} for ${p.dy}`));
  // head room over the whole trail
  for (let s = 1; s < R.L; s += 2.5) for (const u of [-DECK * .7, 0, DECK * .7]) assert(roof(R, s, u) > (R.h(s) < 2 ? 1 : 1.55), `${id}: roof ${roof(R, s, u).toFixed(2)} m over the trail at ${s}`);
}
{ // the shaft of Hwaam goes 90 m down, Gosu climbs 35 m
  const y = id => [...plans.get(id).Y];
  assert(abs(min(...y('hwaam')) + 90) < .1);
  assert(abs(max(...y('gosu')) - 35) < 1.5);
  const R = plans.get('yongyeon');
  assert(hypot(R.X[R.L] - R.X[0], R.Z[R.L] - R.Z[0]) < 20, 'the round trail comes back to the mouth');
}

// ---- pieces
let most = 0;
for (const [id, R] of plans) {
  const lamps = lampsOf(R), sizes = [];
  for (let k = 0; k < piecesOf(R); k++) {
    const o = run(buildPiece(R, lamps, k, { asleep: true })), n = o.p.length / 3;
    assert(o.p.every(Number.isFinite), `${id} ${k}: not a number`);
    assert(o.i.every(i => i < n), `${id} ${k}: corner out of range`);
    sizes.push(o.i.length / 3);
    if (k % 4) continue;
    // nothing solid stands in the way of a walker: corners between knee and head over the middle of the trail
    for (let i = 0; i < n; i += 3) {
      const [s, u] = R.find(o.p[i * 3], o.p[i * 3 + 2], k * LONG + LONG / 2, LONG), h = o.p[i * 3 + 1] - R.y(s);
      if (s > k * LONG + 1 && s < (k + 1) * LONG - 1 && s < R.L - 1 && abs(u) < .55 && h > .45 && h < 1.5 && R.h(s) > 2.2) assert.fail(`${id}: something ${h.toFixed(1)} m over the trail at ${s.toFixed(1)}, ${u.toFixed(2)}`);
    }
  }
  most = max(most, ...sizes.map((_, i) => sizes.slice(i, i + 5).reduce((a, b) => a + b, 0)));
}
assert(most < 125000, `${most} triangles round a visitor`);
for (const c of caves) assert.equal(roosts(c).length > 0, !!c.bats, `${c.id}: bats only where a source has them`);
assert(lampsOf(plans.get('baengnyong')).every(l => plans.get('baengnyong').P[Math.floor(l.s)] === 5), 'Baengnyong has lamps in its last hall only');

// ---- the drawn bed and the water leave the deck dry
for (const [id, R] of plans) for (let s = 3; s < R.L; s += 5) assert(bed(R, s, 0) < 0, `${id}: rock over the trail at ${s}`);

// ---- walking and the camera
for (const [id, R] of plans) {
  const c = createWalker(R), eye = {}, target = {};
  for (let i = 0; c.s < R.L - 1 && i < 60000; i++) walk(R, c, .1, 1, .2 * Math.sin(i), R.yaw(c.s) + Math.PI, true);
  assert(c.s >= R.L - 1, `${id}: stuck at ${c.s.toFixed(1)}`);
  assert(abs(c.u) <= DECK && abs(c.y - R.y(c.s)) < 1e-9);
  for (let s = 5; s < R.L - 5; s += 37) {
    Object.assign(c, { s, u: 0, y: R.y(s), back: 0 }); [c.x, c.z] = R.side(s, 0);
    for (const yaw of [0, 2, 4]) { placeEye(R, c, { yaw, pitch: .3, dist: 4, own: false }, eye, target); assert(R.h(s) < 2.1 || c.back <= .36 || openAt(R, eye.x, eye.y, eye.z, s), `${id}: the eye is in the rock at ${s}`); }
  }
}

for (const c of caves.filter(q => q.gate.mouth)) {
  const S = sculpt().at(0, 0, 0, 0);
  run(portalShape(S, { mouth: c.gate.mouth, mine: c.rock === 'mine' }));
  assert(S.tris < 1500, `${c.id}: ${S.tris} triangles at the gate`);
}

// ---- pieces come and go with the visitor
{
  const R = plans.get('manjang'), root = new THREE.Group(), material = new THREE.MeshBasicMaterial(), pieces = createPieces(THREE, R, root, material, { low: true });
  let gone = 0;
  const all = s => { while (!pieces.step(s, 50)); for (const m of pieces.live.values()) if (!m.seen) { m.seen = 1; m.geometry.addEventListener('dispose', () => gone++); } };
  all(2); const first = pieces.live.size;
  for (let s = 20; s < R.L; s += 20) { all(s); assert(pieces.live.size <= 8, `${pieces.live.size} pieces`); }
  assert(gone > 20 && first >= 2);
  pieces.dispose();
  assert.equal(root.children.length, 0);
}

// ---- a whole visit, with the page, the clock and the renderer played
const timers = new Set(), later = globalThis.setTimeout, elements = new Set(), classes = new Set();
const element = () => ({ style: {}, dataset: {}, append(...a) { a.forEach(e => elements.add(e)); }, appendChild(e) { elements.add(e); }, remove() { elements.delete(this); }, addEventListener() {}, setAttribute() {}, getBoundingClientRect() {}, prepend() {}, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, get ownerDocument() { return document; } });
globalThis.document = { createElement: element, getElementById: () => null, body: element(), head: element(), baseURI: 'http://game/', defaultView: globalThis };
document.body.classList = { add: (...a) => a.forEach(k => classes.add(k)), remove: (...a) => a.forEach(k => classes.delete(k)), contains: k => classes.has(k) };
globalThis.addEventListener ||= () => {};
globalThis.ResizeObserver ||= class { observe() {} disconnect() {} };
globalThis.setTimeout = (f, ms) => { const t = later(f, min(ms, 1)); timers.add(t); return t; };
const cave = caves.find(c => c.id === 'seongnyu'), { gate } = cave, scene = new THREE.Scene(), drawn = [], render = sc => drawn.push(sc), renderer = { render };
const st = { pos: new THREE.Vector3(gate.x, 20, gate.z), mode: 'walk', camDist: 9, camYaw: 1, camPitch: .2 }, person = new THREE.Group(), citizens = Array.from({ length: 9 }, (_, i) => ({ uuid: i + 5, age: 30 })), npc = { life: { n: { uuid: 1 } }, citizens };
scene.add(person);
const wallet = { won: 9000, stats() { return this; }, addWon(n) { this.won += n; }, addXp() {} }, said = [];
globalThis.__god = { s: {}, sv() {} };
const g = globalThis.__game = { st, scene, npc, renderer, camera: new THREE.PerspectiveCamera(), keys: new Set(), velVec: new THREE.Vector3(), getPerson: () => person, heightAt: () => 20, clockH: () => 12, weather: { mode: 'clear', liveData: { tempC: -4 } }, mobile: { lowSpecActive: true }, manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88237, kz: 110950 } }, ensureQuests: async () => wallet, toast: t => said.push(t) };
globalThis.fetch = async () => ({ ok: true, json: async () => caves });
const wait = async f => { for (let i = 0; i < 4000 && !f(); i++) await new Promise(r => later(r, 1)); assert(f(), 'waited in vain'); };
const today = Date.now;
Date.now = () => Date.UTC(2026, 11, 29, 3);

const layer = createCaves({ THREE }, scene), step = () => scene.userData.nearby.step(.1, st.pos);
step(); await wait(() => layer.live.get('seongnyu')?.it);
const site = layer.live.get('seongnyu').it, offers = () => { const out = []; site.near(st.pos.x, st.pos.z, out); return out; };
assert.equal(site.state, 'open');
assert.match(offers()[0].label, /입장권/);
await offers()[0].run();
assert.equal(wallet.won, 4000);
// Keep the same body and the same local position through the fade. The
// admission can still belong to a different save or a gate we just left.
const saved = globalThis.__god.s, fastTimer = globalThis.setTimeout;
for (const change of ['save', 'walk', 'closed']) {
  st.pos.x = gate.x + 4;
  const before = elements.size;
  let faded = false;
  globalThis.setTimeout = (done, ms) => {
    if (ms === 320) {
      faded = true;
      if (change === 'save') globalThis.__god.s = {};
      else if (change === 'walk') st.pos.x += 2;
      else g.clockH = () => 17.001;
    }
    return fastTimer(done, ms);
  };
  try { await offers()[0].run(); } finally { globalThis.setTimeout = fastTimer; }
  assert(faded);
  assert.equal(!!site.room, false, change + ' during admission');
  assert(!st.seat && !st.home && renderer.render === render && elements.size === before);
  assert.equal(wallet.won, 4000);
  globalThis.__god.s = saved;
  g.clockH = () => 12;
  st.pos.x = gate.x;
}
// The 16:00 cutoff is for new arrivals. The 17:00 closing applies to everyone.
g.clockH = () => 15.999;
site.step(.6);
assert.equal(site.state, 'open');
globalThis.setTimeout = (done, ms) => {
  if (ms === 320) g.clockH = () => 16.001;
  return fastTimer(done, ms);
};
try { await offers()[0].run(); } finally { globalThis.setTimeout = fastTimer; }
assert.equal(g.clockH(), 16.001);
assert(site.room, 'admission started before last entry');
g.clockH = () => 12;
const { room } = site;
assert(st.home.active && st.seat && renderer.render !== render && classes.has('hm-in'));
assert(said.some(t => t.includes('15~17')), 'told how warm the cave is');
renderer.render(scene, g.camera);
assert.equal(drawn.at(-1), room.scene, 'the cave is drawn in place of the city');
assert.equal(person.parent, scene, 'and the visitor given back to the city after it');
await wait(() => room.crew);
assert(npc.guests.length && npc.guestOnly);
g.keys.add('Space'); st.seat(.1); g.keys.delete('Space');
assert(st.onGround && !st.vy, 'Seongnyu Cave starts in a 1.3 m crawl');
let jumped = false;
g.keys.add('KeyW'); g.keys.add('ShiftLeft');
for (let i = 0; i < 4000 && room.walker.s < cave.open - 5; i++) {
  st.camYaw = room.route.yaw(room.walker.s) + Math.PI;
  if (!jumped && room.route.h(room.walker.s) > 4) {
    g.keys.add('Space'); st.seat(.1); g.keys.delete('Space');
    assert(!st.onGround && st.vy > 0);
    jumped = true;
  }
  assert(st.seat(.1));
  assert(hypot(st.pos.x - gate.x, st.pos.z - gate.z) < 80, 'the body stays near the gate');
  if (i % 40 === 0) renderer.render(scene, g.camera);
}
assert(jumped && room.walker.s > cave.open - 5.1);
const out = []; st.home.near(out);
assert(out.some(o => /밖으로/.test(o.label)));
const { pieces } = room;
out.find(o => /밖으로/.test(o.label)).run();
assert.deepEqual([st.home, st.seat, renderer.render, pieces.live.size, npc.guests.length, npc.guestOnly, room.scene.children.length], [null, null, render, 0, 0, false, 0]);
assert.deepEqual(st.pos.toArray(), [gate.x, 20, gate.z]);
assert(!classes.has('hm-in') && !classes.has('cv-in'));
assert(said.some(t => t.includes('끝까지')));

// closing time puts everybody out, and whoever is taken elsewhere is not brought back
await site.enter(); g.clockH = () => 18.2;
for (let i = 0; i < 12 && site.room; i++) st.seat?.(.1);
assert.equal(site.room, null); assert(said.at(-1).includes('관람 시간이 끝나'));
g.clockH = () => 12;
for (let i = 0; i < 8; i++) step();
await site.enter();
assert(site.room); st.pos.set(0, 3, 0); st.tpFrom = {};
assert.equal(st.seat(.1), false);
assert.deepEqual(st.pos.toArray(), [0, 3, 0]);
assert.equal(site.room, null);
// leaving while the first pieces are still being built
st.pos.set(gate.x, 20, gate.z); step(); await wait(() => layer.live.get('seongnyu')?.it);
const K = layer.live.get('seongnyu').it.K, late = enterCave({ K, cave, low: true, onStep() {}, near() {}, onLeave() {} });
st.pos.set(0, 3, 0);
assert.equal(await late, null); assert.equal(st.home, null); assert.equal(renderer.render, render);
layer.dispose();
assert.equal(scene.children.length, 1);
Date.now = today;
globalThis.setTimeout = later;
console.log(`caves-build: ${plans.size} caves, at most ${most} triangles round a visitor`);
process.exit(0);
