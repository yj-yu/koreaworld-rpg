// Shop rooms are made a little at a time (public/interact/room-kit.js advance, rooms-ahead.js): the result is the room that was made in one
// go, the street never waits for more than one small piece, and the room made ahead is the one the player walks into.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildInterior } from '../public/interact/interiors.js';
import { advance, createKit, SURF } from '../public/interact/room-kit.js';
import { orderShaders, roomStage, shadersReady } from '../public/interact/doorway.js';
import { createRoomsAhead, FORGET, HURRY, LINGER, SLICE, SPOT } from '../public/interact/rooms-ahead.js';

// Every canvas writes down what is painted on it, so that two pictures can be compared
globalThis.document = { createElement: () => {
  const log = [], x = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? () => ({ width: 30 }) : k === 'createLinearGradient' ? () => ({ addColorStop: (...a) => { log.push('stop' + a.join()); } }) : (...a) => { log.push(k + a.map(v => typeof v === 'number' ? v.toFixed(3) : typeof v).join()); },
    set: (o, k, v) => { o[k] = v; log.push(k + '=' + v); return true; } }), c = { log, getContext: () => x };
  return c;
} };
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));

// The clock of the page, so that a piece can be measured in shapes and corners and not in the speed of this machine
const clock = performance.now.bind(performance); let now = 0, looks = 0;
const ticking = f => { performance.now = () => { looks++; return now += .05; }; try { return f(); } finally { performance.now = clock; } };

const picture = m => m.material.map?.image?.log?.join('|') || '';
const parts = room => { const out = {}; room.group.traverse(m => { if (!m.isMesh) return; const a = m.geometry.attributes; let k = m.name || 'x'; while (out[k]) k += "'"; out[k] = [a.position.array, a.normal?.array, a.uv?.array, a.color?.array, m.geometry.index?.array, picture(m)]; }); return out; };
function alike(a, b, at) {
  const A = parts(a), B = parts(b); assert.deepEqual(Object.keys(B), Object.keys(A), at);
  for (const k in A) A[k].forEach((v, i) => {
    if (typeof v === 'string' || !v) return assert.equal(B[k][i], v, `${at} ${k} ${i}`);
    assert.equal(B[k][i].length, v.length, `${at} ${k} ${i}`); for (let j = 0; j < v.length; j++) if (!Object.is(v[j], B[k][i][j])) assert.fail(`${at} ${k} ${i} differs at ${j}`);
  });
  assert.deepEqual(b.solid, a.solid, at + ' what stands on the floor and how high'); assert.deepEqual(b.seats, a.seats); assert.deepEqual(b.spots, a.spots); assert.deepEqual(b.counter, a.counter); assert.deepEqual(b.shelves, a.shelves);
  assert.equal(!!b.openFront, !!a.openFront, at); assert.equal(b.light, a.light, at); assert.equal(b.group.getObjectByName('room-matte').parent.userData.triangles, a.group.getObjectByName('room-matte').parent.userData.triangles, at);
}

// Grain mirrored twice meets itself at both ends of a long shelf.
{
  const wall = ['paint', '#fbfbfb'];
  const kit = createKit(THREE, { W: 6, D: 8, H: 3, wall, floor: wall, ceil: wall });
  kit.box(0, .92, 0, 1.82, .05, .52, '#876654', 'wood');
  const room = kit.finish(1);
  const { index, attributes: { uv } } = room.group.getObjectByName('room-matte').geometry;
  assert.ok(index.count > 0);
  for (let i = 0; i < index.count; i += 3) {
    const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
    assert.ok(uv.getX(a) !== uv.getX(b) || uv.getX(a) !== uv.getX(c) ||
      uv.getY(a) !== uv.getY(b) || uv.getY(a) !== uv.getY(c), 'wood bevel at ' + i);
  }
  room.release();
}

// A whole face sampling one texel flashed black stripes under anisotropic
// filtering. Keep a small footprint in the centre of the intended cell.
{
  const wall = ['paint', '#fbfbfb'];
  const kit = createKit(THREE, { W: 6, D: 8, H: 3, wall, floor: wall, ceil: wall });
  kit.box(2, 1, 0, .86, 1.92, .44, '#eeeeee', 'gloss', { ry: -Math.PI / 2 });
  kit.tube([[1.5, .8, 0], [1.48, .8, 0], [1.48, 1, 0]], .01, '#aaaaaa', 'metal');
  // The open vessel ends just above its base. The lip must neither
  // sample the next picture nor stretch a single row over the wall.
  kit.lathe(-1, 0, 0, [[.11, 0], [.12, .48], [.115, .48], [.105, .03]], '#876654', 'wood', { cap: false });
  const room = kit.finish(1);
  const wood = room.group.getObjectByName('room-matte').geometry.attributes.uv;
  const vs = Array.from({ length: wood.count }, (_, i) => wood.getY(i));
  assert.ok(vs.every(y => y > .875 && y < 1) && Math.max(...vs) - Math.min(...vs) > .1);
  for (const [name, cell] of [['gloss', SURF.plain], ['metal', SURF.metal]]) {
    const mesh = room.group.getObjectByName('room-' + name);
    assert.ok(mesh.material.map.anisotropy > 1);
    const { index, attributes: { uv } } = mesh.geometry;
    assert.ok(index.count > 0);
    const x = (cell[0] + .5) / 8, y = 1 - (cell[1] + .5) / 8;
    for (let i = 0; i < uv.count; i++)
      assert.ok(Math.abs(uv.getX(i) - x) < .003 && Math.abs(uv.getY(i) - y) < .003);
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2);
      assert.ok(uv.getX(a) !== uv.getX(b) || uv.getX(a) !== uv.getX(c) ||
        uv.getY(a) !== uv.getY(b) || uv.getY(a) !== uv.getY(c), name + ' at ' + i);
    }
  }
  room.release();
}

let rooms = 0, most = 0;
const named = { hair: ['바버샵', '동네미용실'], laundry: ['코인빨래방', '수선집', '구두수선'], hosp: ['참치과', '한마음한의원', '대학병원'], pharm: ['메디컬약국', '명동약국'], rest: ['이문설농탕'], cafe: ['은하수다방'], book: ['헌책방', '그림책방'], kara: ['코인노래방'], gym: ['필라테스'] };
for (const [sk, kind] of Object.entries(J.rooms)) {
  if (kind === 'ski' || sk !== kind && kind !== 'rest') continue;
  for (const [i, name] of ['우리 동네', '가나다', ...(sk === kind || sk === 'food' ? named[kind] || [] : [])].entries()) {
    const at = [kind, sk, name].join(' '), opt = { shop: { x: 100 + i * 37, z: -300 }, real: true, low: i % 2 === 1, hour: 13, board: kind === 'rest' ? [['김밥', 4500], ['라면', 5000]] : undefined };
    const whole = buildInterior(THREE, kind, name, J.menu[kind], sk, opt);
    const room = buildInterior(THREE, kind, name, J.menu[kind], sk, { ...opt, later: true }), bare = room.group.children.length;
    assert.ok(room.steps && !room.group.getObjectByName('room-matte'), at + ': nothing of the furniture is made yet');
    let steps = 0, done = false; looks = 0;
    while (!done) { done = ticking(() => advance(room.steps, 1)); assert.ok(++steps < 4000, at + ' never ends'); }   // twenty looks at the clock to a piece
    most = Math.max(most, steps);
    assert.ok(steps > 40, `${at}: only ${steps} pieces`);
    if (kind === 'guestroom') {
      // A guest room is a small, collision-bearing interior rather than a shop stock room.
      // Keep the room's measured reference size and its real furniture collision regions under test.
      assert.equal(room.W, 5, at + ': guest-room width');
      assert.equal(room.D, 6.6, at + ': guest-room depth');
      assert.ok(room.solid.length >= 8, at + ': missing bed, bath or storage collision regions');
    }
    assert.equal(room.group.children.length, bare);
    room.dress(); alike(whole, room, at); rooms++;
    if (sk === 'food' && i === 0) {
      // Order the real plate before the download replaces the simple bowls.
      const lib = globalThis.__koopLib;
      let trays;
      try {
        globalThis.__koopLib = { assetUrl: k => k, loadGlbGeometries: async () => null };
        trays = room.trays(2, '김밥');
      } finally { globalThis.__koopLib = lib; }
      const compiled = [], gl = { isWebGLRenderer: true, compile(o) { o.traverse(x => compiled.push(x)); } };
      const stage = roomStage(THREE, room, 5);
      for (const _ of orderShaders(gl, stage, new THREE.PerspectiveCamera(), 5)) {}
      const plates = compiled.filter(o => o.isInstancedMesh && o.material.isMeshLambertMaterial && !o.instanceColor);
      assert.equal(plates.length, 1, 'one program for all the plated meals');
      assert.ok(plates[0].material.vertexColors);
      assert.ok(plates[0].geometry.hasAttribute('position'));
      assert.ok(plates[0].geometry.hasAttribute('normal'));
      assert.equal(plates[0].parent, null, 'never draw a stand-in');
      trays.dispose();
      stage.scene.remove(room.group);
    }
    whole.dispose(); room.dispose(); room.dispose();
  }
}
assert.ok(rooms > 30, rooms + ' rooms');

{ // A room given back half made ends there, and another one is not disturbed by it
  const make = later => buildInterior(THREE, 'conv', '가게', J.menu.conv, 'conv', { real: true, later }), half = make(true), whole = make(false);
  for (let i = 0; i < 30; i++) ticking(() => advance(half.steps, 1)); half.dispose(); assert.equal(half.steps.next().done, true);
  const next = make(true); while (!ticking(() => advance(next.steps, 1))); next.dress(); alike(whole, next, 'after one that was given back'); whole.dispose(); next.dispose();
  // Two rooms in the making share their materials. The one that is dressed last is the one that is seen
  const a = make(true), b = buildInterior(THREE, 'bank', '은행', [], 'bank', { real: true, later: true }), floor = r => r.group.getObjectByName('room-matte').material.map;
  advance(a.steps); advance(b.steps); a.dress(); const first = floor(a); b.dress(); assert.notEqual(floor(b), first); a.dress(); assert.equal(floor(a), first); a.dispose(); b.dispose();
}

// ---- which room is made when
const made = [], pos = { x: 0, z: 0 }, A = { sk: 'cafe', name: '가', x: 3, z: 0 }, B = { sk: 'conv', name: '나', x: 9, z: 0 }, hour = { h: 12 };
const wish = (shop, more) => ({ shop, kind: J.rooms[shop.sk], menu: J.menu[shop.sk], hour: hour.h, low: false, real: true, board: undefined, ...more });
const fake = (w, n = 5) => { const room = { w, left: n, dressed: 0, gone: 0, dress() { room.dressed++; }, dispose() { room.gone++; }, steps: (function* () { while (--room.left > 0) yield; })() }; made.push(room); return room; };
const frames = []; let R = createRoomsAhead({ make: fake, frame: async () => { frames.push(1); } });
const stand = (s, shop, dt = .1) => { for (let t = 0; t < s - 1e-9; t += dt) R.step(dt, shop && { ...shop }, pos, wish); };
stand(LINGER - .15, A); assert.equal(made.length, 0, 'whoever walks past costs nothing');
stand(.3, A); assert.equal(made.length, 1); assert.ok(made[0].left < 5, 'and is worked on from the next frame');
stand(1, A); assert.equal(made.length, 1, 'found anew by the street, but the same shop'); assert.ok(R.held.done); assert.equal(made[0].dressed, 0, 'the shared materials stay as they are until the door opens');
{ const room = await R.take(wish({ ...A })); assert.equal(room, made[0]); assert.equal(room.dressed, 1); assert.equal(room.gone, 0); assert.equal(R.held, null); assert.equal(frames.length, 0, 'ready: no wait at the door'); }

// Running along the shops: each is in front for a while, but nobody stands there
for (let t = 0; t < 6; t += .1) { pos.x += .4; R.step(.1, t % 2 < 1 ? { ...A } : { ...B }, pos, wish); } assert.equal(made.length, 1);
for (let t = 0; t < 3; t += .1) { pos.x += .3; R.step(.1, { ...A }, pos, wish); } assert.equal(made.length, 1, 'along one long front'); assert.ok(SPOT < 2);

// At the door before anything was made: in pieces there too
{ const p = R.take(wish(B)); assert.equal(made.length, 2); const room = await p; assert.equal(room, made[1]); assert.equal(room.left, 0); assert.equal(frames.length, 4, 'a frame between the pieces'); assert.equal(room.dressed, 1); }

// Another door, another hour, another price list: the old room goes back
stand(2, A); assert.equal(made.length, 3); { const room = await R.take(wish(B)); assert.equal(room, made[3]); assert.equal(made[2].gone, 1); }
stand(2, A); hour.h = 12.2; assert.equal(await R.take(wish(A)), made[4], 'a few game minutes later the light is the same');
stand(2, A); hour.h = 18; assert.equal(await R.take(wish(A)), made[6]); assert.equal(made[5].gone, 1);
for (const more of [{ real: false }, { low: true }, { board: [['국밥', 9000]] }, { menu: [] }, { pick: 0 }]) { stand(2, A); const n = made.length; assert.equal(await R.take(wish(A, more)), made[n]); assert.equal(made[n - 1].gone, 1, JSON.stringify(more)); }

// Off again: kept for a moment, then given back; a new shop to stand at takes its place at once
stand(2, A); let last = made.at(-1); stand(FORGET - 1, null); assert.equal(last.gone, 0); stand(.3, A); assert.equal(made.at(-1), last, 'back at the door it is still there'); stand(FORGET + 1, null); assert.equal(last.gone, 1); assert.equal(R.held, null);
stand(2, A); last = made.at(-1); stand(LINGER + .2, B); assert.equal(last.gone, 1); assert.equal(R.held.shop.name, '나'); R.drop(); R.drop(); assert.equal(made.at(-1).gone, 1);

// The shop is shut or its people are not known yet: asked again later, nothing made
{ const n = made.length; let asked = 0; for (let t = 0; t < 4; t += .1) R.step(.1, { ...A }, pos, () => { asked++; return null; }); assert.equal(made.length, n); assert.ok(asked > 2 && asked < 8, 'asked ' + asked); }

// Called off on the way in
{ let n = 0; const room = await R.take(wish(A), () => ++n > 2); assert.equal(room, null); assert.equal(made.at(-1).gone, 1); assert.equal(R.held, null); }
{ stand(2, A); const mine = made.at(-1), room = await R.take(wish(A), () => true); assert.equal(room, null); assert.equal(mine.gone, 1); }
{ const p = R.take(wish(A)); const mine = made.at(-1); R.drop(); assert.equal(await p, null); assert.equal(mine.gone, 1); }

// A room that cannot be made: the street goes on, the door tells
{ R = createRoomsAhead({ make: w => { const room = fake(w); room.steps = (function* () { yield; throw Error('broken'); })(); return room; }, frame: async () => {} });
  assert.throws(() => stand(2, A), /broken/); assert.equal(made.at(-1).gone, 1); assert.equal(R.held, null); await assert.rejects(R.take(wish(A)), /broken/); assert.equal(made.at(-1).gone, 1); }

// ---- shaders: ordered in the street, one a frame, and waited for at the door
{ const steps = []; R = createRoomsAhead({ make: fake, frame: async () => {}, order: function* (room) { assert.equal(room.dressed, 1, 'the pictures decide about the shader'); for (let i = 0; i < 3; i++) { steps.push(room); yield; } } });
  const only = shop => R.step(.1, { ...shop }, pos, wish); stand(LINGER + .1, A); const mine = made.at(-1); while (!R.held.done) only(A); assert.equal(steps.length, 0, 'the room first');
  only(A); assert.equal(steps.length, 1); only(A); assert.equal(steps.length, 2, 'one a frame'); stand(2, A); assert.equal(steps.length, 3);
  assert.equal(await R.take(wish(A)), mine); assert.equal(mine.dressed, 1, 'dressed once'); }
{ const mat = new THREE.MeshBasicMaterial(), geo = new THREE.BoxGeometry(), group = new THREE.Group(), box = new THREE.Mesh(geo, mat), twin = new THREE.Mesh(geo, mat), many = new THREE.InstancedMesh(geo, mat, 2), hidden = new THREE.Mesh(geo, new THREE.MeshLambertMaterial()), me = new THREE.Mesh(geo, new THREE.MeshStandardMaterial());
  hidden.visible = false; group.add(box, twin, many, hidden); for (const o of [box, twin, many]) o.layers.set(5);
  const stage = roomStage(THREE, { group, light: 2 }, 5), asked = [], cam = new THREE.PerspectiveCamera(), lamps = []; stage.scene.traverse(o => { if (o.isLight) lamps.push(o); });
  assert.equal(group.parent, stage.scene); assert.equal(lamps.length, 2); assert.ok(lamps.every(l => l.layers.mask === 1 << 5), 'lamps of the room alone'); assert.equal(stage.sun.intensity, 2.2);
  const gl = { isWebGLRenderer: true, compile(o, eye, scene) { const got = []; o.traverse(x => got.push(x)); asked.push([got, eye.layers.mask, scene]); } }, it = orderShaders(gl, stage, cam, 5, [me, undefined]);
  let n = 0; while (!it.next().done) assert.equal(asked.length, ++n, 'one order a step');
  assert.deepEqual(asked.map(a => a[0]), [[box], [many], [me]], 'a plain and an instanced mesh need two programs, twins one, hidden things none'); assert.ok(asked.every(a => a[1] === 1 << 5 && a[2] === stage.scene)); assert.equal(cam.layers.mask, 1);
  assert.ok(orderShaders({ compile() { assert.fail(); } }, stage, cam, 5).next().done, 'WebGPU builds its own way'); }
{ let polls = 0; const prog = after => ({ n: 0, isReady() { polls++; return ++this.n > after; } }), a = prog(2), b = prog(0), c = prog(1), table = new Map([['x', { currentProgram: a, programs: new Map([[1, a], [2, c]]) }], ['y', { currentProgram: b }], ['z', {}]]), gl = { properties: { get: m => table.get(m) } };
  await shadersReady(gl, ['x', 'y', 'z'], 9999); assert.ok(a.n === 3 && b.n === 1 && c.n === 2, 'both programs of one material, each asked no more than needed'); assert.equal(polls, 6);
  const never = prog(1e9); table.set('n', { currentProgram: never }); let t = clock(); await shadersReady(gl, ['n'], 60); assert.ok(clock() - t < 400, 'a driver that never answers');
  let k = 0; t = clock(); await shadersReady(gl, ['n'], 9999, () => ++k > 2); assert.ok(clock() - t < 900, 'called off'); }
assert.ok(SLICE <= 4 && HURRY <= 10, 'a frame of 60 pictures a second is 16.7 ms');
console.log(`rooms-ahead ok: ${rooms} rooms are the same in up to ${most} pieces`);
