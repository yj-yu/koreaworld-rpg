// Distance levels of the realistic people: the shared stores, the rewritten shaders and, where the built packs are at hand
// (public/people-packs, or PEOPLE_PACKS=<folder>), the triangle count of every level and the size of the closest one.
import { keepsColour } from '../public/people/wardrobe.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { Store, chipBuffer, createBatches, inShadow, layoutOf, dataTexture, rowUploads } from '../public/people/batch.js';
import { createMaterials } from '../public/people/materials.js';
import { SHARE } from '../public/people/parts.js';
import { QUALITY, createCastQueue, createDoorQueue, createGuestQueue, placeRange } from '../public/people/levels.js';
import { patternPoints } from '../public/people/props.js';
import { panelsOf } from '../public/people/shape.js';
import { SLOTS } from '../public/people/parts-layout.js';
import { createFlock } from '../public/people/flock.js';
import { arrival, canMeet, castLooks } from '../public/people/walkers.js';

// A mesh becoming ready must not dither a nearby pedestrian or defer the
// switch to a full body. The simulation still owns its separate opacity.
{
  const near = { born: -1, ready: 0 }, far = { ...near }, mid = { ...near };
  assert.equal(arrival(near, 0, 8), 1);
  assert.equal(arrival(near, .1, 40), 1);
  assert.equal(arrival(far, 0, 40), 0);
  assert.equal(arrival(far, .6, 40), .5);
  assert.equal(arrival(far, 1.2, 40), 1);
  assert.equal(arrival(mid, 0, 24), .5);
  assert.equal(arrival(mid, .1, 35), .5);
  assert.equal(arrival(mid, .2, 14), 1);
}

// The first shapes can arrive while we still see the street, before
// there is a room frame to rank them in. Leave one regular slot free.
{
  const guest = () => ({ roomGuest: true, shape: { asking: -1, failed: 0 } });
  const [out, walking, inFlight, made, failed, a, b, c, d] = Array.from({ length: 9 }, guest);
  out.dead = true; walking.roomGuest = false; inFlight.shape.asking = 3; made.shape.mesh = {}; failed.shape.failed = 30;
  let busy = 2, finish, atDoor = true;
  const log = [], queue = createDoorQueue(() => busy < 2, (s, n) => {
    assert.equal(n, 3); assert.ok(++busy <= 2);
    log.push(s); s.asking = 3;
    return new Promise(ok => { finish = () => { s.mesh = {}; s.asking = -1; busy--; ok(); }; });
  });
  const line = [out, walking, inFlight, made, failed, a, a, b, c];
  queue.open(() => atDoor && line.shift());
  assert.equal(line.length, 9);
  busy = 0; queue.resume(); queue.resume();
  assert.deepEqual(log, [a.shape]);
  finish(); await Promise.resolve();
  assert.deepEqual(log, [a.shape, b.shape]);
  atDoor = false;
  finish(); await Promise.resolve();
  assert.equal(log.length, 2);
  queue.open(() => line.shift());
  queue.open(() => log.includes(d.shape) ? null : d);
  assert.equal(log.length, 3);
  finish(); await Promise.resolve();
  assert.deepEqual(log, [a.shape, b.shape, c.shape, d.shape]);
  queue.open(null); finish(); await Promise.resolve();
  assert.equal(busy, 0);
}

// A room can already have its full cast before a slow frame is over.
// The first spare slot helps a pair of guests, never the whole room.
{
  const body = () => ({ visible: true, seen: true, shape: { asking: -1, failed: 0 } });
  const [a,b,c,d,e,f,g,h] = Array.from({ length: 8 }, body);
  const starts = [];
  let busy = 2, finish;
  const guests = createGuestQueue(() => busy < 2, (s, l) => {
    assert.equal(l, 3); assert.ok(++busy <= 2);
    starts.push(s); s.asking = l;
    return new Promise(ok => { finish = () => { s.asking = -1; busy--; ok(); }; });
  });
  guests.begin(1);
  for (const p of [a,b,c,d,e,f,g,h]) guests.add(p);
  guests.start(); assert.equal(starts.length, 0);
  busy--; a.shape.asking = 3; // already picked by the normal scheduler
  guests.start(); guests.start(); assert.deepEqual(starts, [b.shape]);
  c.seen = false; d.shape.failed = 6; e.shape.dead = true; f.shape.mesh = {};
  finish(); await Promise.resolve();
  assert.deepEqual(starts, [b.shape, g.shape]);
  finish(); await Promise.resolve(); guests.start();
  assert.equal(starts.length, 2);
  guests.begin(6); guests.add(d); guests.add(h); guests.start();
  assert.equal(starts[2], d.shape);
  guests.begin(7); // left the room while the worker was answering
  finish(); await Promise.resolve(); assert.equal(starts.length, 3);
}

// Even with a steady queue of personal clothing, people coming down
// the pavement get their first body. A model is shared by many walkers.
{
  const queue = createCastQueue(), shape = () => ({ asking: -1, failed: 0 });
  const back = shape(), across = shape(), beside = shape(), gone = shape();
  for (const s of [back, across, beside, gone]) queue.add(s);
  const starts = [];
  let finish;
  const load = (s, level) => {
    assert.equal(level, 3);
    starts.push(s);
    return new Promise(resolve => { finish = resolve; });
  };
  queue.notice(back, 16 ** 2, 0);
  assert.equal(queue.start(0, 1, true, load), false, 'leave distant walkers for idle time');
  queue.notice(beside, 2, 0);
  assert.equal(queue.start(0, 2, true, load), false, 'no third regular job');
  assert.equal(queue.start(0, 1, true, load), false, 'discard stale view');
  queue.notice(across, 100, 1); queue.notice(beside, 9, 1); queue.notice(across, 25, 1);
  assert.ok(queue.start(1, 1, true, load));
  assert.equal(starts[0], beside);
  queue.notice(across, 2, 1);
  assert.equal(queue.start(1, 1, true, load), false, 'a personal body gets the next turn');
  queue.notice(across, 2, 1);
  assert.equal(queue.start(1, 1, false, load), false, 'only one shared shape at a time');
  beside.failed = 8; finish(); await Promise.resolve();
  queue.notice(beside, 1, 2); queue.notice(across, 12, 2);
  assert.ok(queue.start(2, 1, true, load)); assert.equal(starts[1], across);
  across.mesh = {}; finish(); await Promise.resolve();
  queue.notice(gone, 1, 3); queue.remove(gone); gone.dead = true;
  assert.equal(queue.start(3, 1, true, load), false);
  assert.ok(queue.start(3, 0, false, load)); assert.equal(starts[2], back);
  back.mesh = {}; finish(); await Promise.resolve();
  assert.equal(queue.start(4, 0, false, load), false);
  queue.notice(beside, 9, 8);
  assert.ok(queue.start(8, 1, false, load)); assert.equal(starts[3], beside);
  beside.dead = true; finish(); await Promise.resolve();
  assert.equal(queue.start(9, 0, false, load), false);
}
{
  const shape = {}, w = { m: { shape }, born: -1, ready: 0, show: 1 };
  assert.equal(canMeet(w), false);
  shape.mesh = {};
  assert.equal(canMeet(w), false, 'not placed yet');
  arrival(w, 0, 3);
  assert.ok(canMeet(w));
  w.body = { seen: true, shown: false };
  assert.equal(canMeet(w), false, 'still waiting for the first close pose');
  w.body.shown = true; assert.ok(canMeet(w));
  w.body.seen = w.body.shown = false; assert.ok(canMeet(w), 'turning around');
  shape.mesh = null; assert.equal(canMeet(w), false, 'graphics context recovery');
}

// Somebody in a leaning seat, drawn from the baked walks: the stored rotation is the turn of the body times the lean, as people with joints of their own have it
{
  const { lean } = await import('../public/people/levels.js'), T = await import('three');
  for (const [yaw, ax, ay, az, a] of [[0, 1, 0, 0, .9], [2.2, .3, .2, -1, 1.2], [-3, -.4, 1, .5, 2.4], [5.9, 0, 0, 1, -1.05]]) {
    const tip = new T.Quaternion().setFromAxisAngle(new T.Vector3(ax, ay, az).normalize(), a), place = new Float32Array(32); lean(place, 16, yaw, tip.toArray());
    const x = place[24] - 4, y = place[25], z = place[23], q = new T.Quaternion(x, y, z, Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z))), want = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw).multiply(tip);
    assert(place[24] > 2 && Math.abs(q.dot(want)) > .99999, 'yaw ' + yaw);
  }
}

// Hidden seats may still be read by shadow and contact draws. Replace
// even a pending upload if the next draw uses a different set of seats.
{
  const t = new THREE.DataTexture(new Float32Array(16 * 20), 80, 1);
  const check = (end, ...lists) => {
    placeRange(t, 4, ...lists);
    assert.deepEqual(t.updateRanges, end === 20 ? [] : [{ start: 0, count: 16 * end }]);
  };
  check(4, [], [], []);
  check(17, [null, 6, 11, null, 4, 2], [], []);
  check(13, [null, 4, 2], [null, 9, 4], []);
  check(19, [], [], [null, 16, 3]);
  check(20, [], [null, 18, 2], []);
  check(4, [], [], []);
  const narrow = new THREE.DataTexture(t.image.data, 4, 20);
  placeRange(narrow, 4, [], [], []);
  assert.deepEqual(narrow.updateRanges, []);
}

// The far crowd: walkers of one shape stand in one unbroken run of rows, and every list covers exactly those it is for
{
  const room = 600, members = 7, first = 20, place = new Float32Array((first + room) * 16), flock = createFlock({ place, first, room, members }), shapes = Array.from({ length: members }, (_, i) => ({ look: { scale: i ? 1 : .8 }, info: { rig: i % 5, scale: 1 + i / 100 }, mesh: { ni: 1500, solid: 1200, soft: { ni: 300 }, i } }));
  let seed = 3; const R = n => (seed = seed * 16807 % 2147483647) % n, square = {}, c = { origin: { x: 5, y: 0, z: 0 }, eye: { x: 0, y: 1.7, z: 0 }, focal: 850, tiny: 9, shadowRange: 110, ground: 70, square, farMany: [], shadowMany: [], underMany: [], count: { far: 0, shown: [0, 0, 0, 0], triangles: 0 } }, put = [];
  flock.begin(c); for (let i = 0; i < room; i++) { const w = { m: R(members), x: R(400) - 200, z: R(400) - 200, seen: R(3) > 0 }, d = Math.hypot(w.x, .5, w.z), taken = flock.put(w.m, w.x, 0, w.z, 1, 0, 0, 1, 1, [i + 1, 0, 0], w.seen); assert.equal(taken, w.seen || d < 110); if (taken) put[i + 1] = { ...w, d }; }
  const all = put.filter(Boolean); assert.equal(flock.used, all.length); flock.end(shapes);
  const rows = list => { const out = []; for (let i = 0; i < list.length; i += 3) for (let k = 0; k < list[i + 2]; k++) out.push([list[i], list[i + 1] + k]); return out; }, who = r => put[place[r * 16 + 12]], check = (list, want) => { const got = rows(list); assert.equal(new Set(got.map(g => g[1])).size, got.length, 'nobody twice'); assert.equal(got.length, all.filter(want).length); for (const [mesh, r] of got) { const w = who(r); assert(want(w)); assert(Math.abs(place[r * 16 + 4] - w.x + 5) < 1e-4); if (mesh !== square) assert.equal(mesh, list === c.shadowMany /* a shadow never needs more */ || !w.seen || 850 / w.d < 9 ? shapes[w.m].mesh.soft : shapes[w.m].mesh); const s = shapes[w.m]; assert(Math.abs(place[r * 16 + 10] - s.info.scale * s.look.scale) < 1e-6); } };
  check(c.farMany, w => w.seen); check(c.shadowMany, w => w.d < 110); check(c.underMany, w => w.seen && w.d < 70); assert(c.farMany.length / 3 <= members * 4, 'at most two runs a shape and size'); assert.equal(c.count.far, all.filter(w => w.seen).length);
  // the cast: every body type is there early, everybody can be dyed, and it is the same cast every time
  const ids = ['kr-office-m', 'kr-office-f', 'kr-youth-m', 'kr-youth-f', 'kr-worker', 'kr-senior-m', 'kr-senior-f', 'kr-child-boy', 'kr-child-girl'].map(id => ({ id })), cast = castLooks(ids, 1, { season: 'w' });
  assert.equal(new Set(cast.slice(0, ids.length).map(m => m.arch)).size, ids.length); assert.deepEqual(castLooks(ids, 1, { season: 'w' }), cast); assert(castLooks(ids, .6, { season: 's' }).length < cast.length); for (const { look } of cast) { const worn = [...look.wear.map(w => w.name), look.shoes.name]; for (const k of ['top', 'bottom', 'shoes']) assert(worn.includes(look.dye[k]) || k === 'shoes' && keepsColour(look.shoes.name), k); }
}

// Store: random comings and goings never overlap, and everything given back joins up again
{
  const s = new Store(THREE, { position: [Float32Array, 3] }, 1000, 3000, 8, new THREE.MeshBasicMaterial()), held = []; let seed = 7; const R = n => (seed = seed * 16807 % 2147483647) % n;
  for (let k = 0; k < 4000; k++) {
    if (held.length && R(5) < 2) { s.drop(held.splice(R(held.length), 1)[0]); continue; }
    const nv = 3 + R(120), r = s.put({ position: new Float32Array(nv * 3).fill(k), index: Uint32Array.from({ length: 3 * (1 + R(90)) }, () => R(nv)) }); if (!r) { if (held.length) s.drop(held.shift()); continue; } r.mark = k; held.push(r);
    if (k % 97 === 0) for (const h of held) { for (let v = h.v; v < h.v + h.nv; v++) assert.equal(s.geometry.attributes.position.array[v * 3], h.mark); for (let i = h.i; i < h.i + h.ni; i++) { const v = s.geometry.index.array[i]; assert(v >= h.v && v < h.v + h.nv); } }
  }
  held.forEach(h => s.drop(h)); assert.deepEqual(s.free, { v: [[0, 1000]], i: [[0, 3000]] });
  assert.equal(s.put({ position: new Float32Array(3003), index: new Uint32Array(3) }), null, 'a full store answers null');
}

// The same store on the graphics chip alone: same points and indices as with a copy, nothing left in script memory, empty after a lost context
{
  const mem = new Map(); let bound = null, source = null, grown = 0, made = 0, array = 'theirs'; const gl = { createBuffer: () => ({ n: ++made }), getParameter: () => 'theirs', bindVertexArray: a => { array = a; }, bindBuffer: (t, b) => { if (b && !b.kind) b.kind = t; if (t === 0x8893) { assert.equal(array, null, 'the index of no other mesh is touched'); return; } if (t === 0x8F36) { source = b; return; } assert.equal(t, 0x8F37, 'only the binding that disturbs nobody'); bound = b; }, copyBufferSubData: (from, to, a, b, bytes) => { assert.deepEqual([from, to, a, b], [0x8F36, 0x8F37, 0, 0]); assert.equal(source.kind === 0x8893, bound.kind === 0x8893, 'a browser copies an index buffer only into another'); mem.get(bound).set(mem.get(source).subarray(0, bytes)); grown++; }, bufferData: (t, bytes) => mem.set(bound, new Uint8Array(bytes)), bufferSubData: (t, at, a) => { const m = mem.get(bound); assert(at + a.byteLength <= m.length, 'written past the end'); m.set(new Uint8Array(a.buffer, a.byteOffset, a.byteLength), at); }, deleteBuffer: b => mem.delete(b) };
  const format = { position: [Float32Array, 3], normal: [Int8Array, 4, 1], uv: [Uint16Array, 2, 1], skinIndex: [Uint8Array, 4] }, make = o => new Store(THREE, format, 500, 1500, 8, new THREE.MeshBasicMaterial(), o), plain = make(), chip = make({ make: (...a) => chipBuffer(gl, ...a), warm: true }), held = [], first = chip.geometry.index; assert.deepEqual(chip.room, { v: 63, i: 188 }, 'starts small'); let seed = 11; const R = n => (seed = seed * 16807 % 2147483647) % n;
  for (let k = 0; k < 600; k++) {
    if (held.length && R(5) < 2) { const r = held.splice(R(held.length), 1)[0]; plain.drop(r); chip.drop(r); continue; }
    const n = 3 + R(60), of = (T, w) => T.from({ length: n * w }, () => R(120)), a = { position: of(Float32Array, 3), normal: of(Int8Array, 4), uv: of(Uint16Array, 2), joints: of(k % 2 ? Uint8Array : Uint16Array, 4), index: Uint32Array.from({ length: 3 * (1 + R(50)) }, () => R(n)) }, r = plain.put(a); assert.deepEqual(chip.put(a), r); if (r) held.push(r); else held.splice(0).forEach(h => { plain.drop(h); chip.drop(h); });
  }
  const same = () => { for (const k of [...Object.keys(format), 'index']) { const p = k === 'index' ? plain.geometry.index : plain.geometry.attributes[k], c = k === 'index' ? chip.geometry.index : chip.geometry.attributes[k]; assert.equal(c.array, undefined, 'no copy'); assert(c.count <= p.count && mem.get(c.buffer).length === c.count * c.itemSize * c.elementSize, k); assert.equal(c.itemSize, p.itemSize); assert.equal(!!c.normalized, !!p.normalized); assert.deepEqual(mem.get(c.buffer), new Uint8Array(p.array.buffer).subarray(0, mem.get(c.buffer).length), k); } }; same(); assert(grown > 5 && chip.geometry.index !== first && !mem.has(first.buffer), 'it grew, and the small buffers are gone'); assert.equal(mem.size, 5, 'nothing is there twice'); assert.equal(array, 'theirs'); assert.equal(chip.geometry.index.buffer.kind, 0x8893, 'a browser takes an index buffer only if that was its first use');
  chip.show([]); assert.deepEqual([chip.mesh._multiDrawCount, chip.mesh._multiDrawCounts[0]], [1, 0], 'one draw of nothing readies the shader'); chip.mesh.onAfterRender(); chip.show([]); assert.equal(chip.mesh._multiDrawCount, 0);
  const v = chip.geometry.index.version; assert(chip.empty() && !plain.empty()); assert.deepEqual(chip.free, { v: [[0, chip.room.v]], i: [[0, chip.room.i]] }); assert.equal(chip.geometry.index.version, v + 1); chip.dispose(); assert(!mem.has(chip.geometry.index.buffer));
}

// growing: only when asked for room that is not there, by as much as it takes, never past the full size
{
  const make = (T, count, itemSize) => ({ count, itemSize, write() {}, take(from) { assert(from.count < count); }, free() {} }), s = new Store(THREE, { position: [Float32Array, 3] }, 1000, 3000, 8, new THREE.MeshBasicMaterial(), { make }), a = (v, i) => ({ position: new Float32Array(v * 3), index: new Uint32Array(i) });
  assert.equal(s.put(a(126, 3), false), null); assert.deepEqual(s.room, { v: 125, i: 375 }); const r = s.put(a(100, 300)); assert.deepEqual(s.room, { v: 125, i: 375 }); assert.equal(s.put(a(700, 300)).v, 100); assert(s.room.v === 800 && s.room.i >= 600 && s.room.i <= 1000);
  assert.equal(s.put(a(201, 3)), null, 'more than the full size'); assert.equal(s.room.v, 800, 'and nothing grew for it'); assert.equal(s.put(a(200, 3)).v, 800); assert.equal(s.room.v, 1000); s.drop(r); assert.equal(s.put(a(100, 3), false).v, 0);
}

// A pose can be retained across several pictures, or have its row
// reassigned while nobody is drawing. Only the uploaded copy may be reused.
{
  const w = 282, h = 21, data = new Float32Array(w * h * 4), copy = data.slice();
  const tex = dataTexture(THREE, data, w, h), changes = rowUploads(tex);
  const write = (row, v) => {
    data.fill(v, row * w * 4, (row + 1) * w * 4);
    changes.mark(row);
  };
  const send = n => {
    assert.equal(tex.updateRanges.length, n);
    if (!n) copy.set(data);
    for (const { start, count } of tex.updateRanges) {
      assert.equal(start % (w * 4), 0);
      assert.equal(count, w * 4);
      copy.set(data.subarray(start, start + count), start);
    }
    tex.clearUpdateRanges(); tex.onUpdate(tex);
    assert.deepEqual(copy, data);
  };
  write(2, 3); send(0);
  write(20, 7); write(0, 1); write(20, 8); send(2);
  for (let i = 0; i < h; i++) write(i, i);
  send(0);
  write(5, 17); changes.reset(); copy.fill(0); write(8, 3); send(0);
  write(3, 1); send(1);
  tex.dispose();
}

// Shaders: every anchor in three's shaders and in materials.js is still there, and no per person uniform is left behind
for (const limit of [0, 31, 32]) {
  const renderer = limit ? { isWebGLRenderer: true, capabilities: { maxTextureSize: limit } } : {};
  const tex = () => ({ value: new THREE.Texture() }), pair = () => ({ c: { name: 'c' + pair.n, at: 'at_big', texture: tex() }, n: { name: 'n' + pair.n++, at: 'at_big', texture: tex() } }); pair.n = 0;
  const art = { plain: () => new THREE.Texture(), skin: { name: 'aSkin', at: 'at_skin', texture: tex() }, old: { name: 'aOld', at: 'at_old', texture: tex() }, weave: { name: 'aWeave', at: 'at_weave', texture: tex() }, big: pair(), small: pair() };
  const size = [30, 30], B = createBatches({ THREE, renderer, live: 4, people: 8, art, sizes: { skin: size, eyes: size, teeth: size, lash: size, cloth: size, hair: size, prop: size, far: size } }); let seen = 0;
  assert.deepEqual([B.place.image.width, B.place.image.height], limit === 32 ? [32, 1] : [4, 8]);
  // Off the face, an entire neck or hand triangle can fall beyond both edges. Keep its gradients up to the texture lookup.
  const skinUV = (fs, batch) => {
    assert.match(fs, /texture2D\(\s*uClose,\s*fu\s*\)/, 'the close face map receives continuous UVs');
    assert.match(fs, batch ? /of_uOld\(\s*hu\s*\)/ : /texture2D\(\s*uOld,\s*hu\s*\)/, 'the older face map receives continuous UVs');
  };
  const solo = createMaterials(THREE).skin({ map: tex().value, old: tex().value, close: tex().value, hair: [0, 0, 0], face: {} });
  const shader = { ...THREE.ShaderLib.physical, uniforms: {} }; solo.onBeforeCompile(shader, {}); skinUV(shader.fragmentShader, false);
  for (const [kind, s] of Object.entries(B.stores)) {
    const m = s.mesh.material, lib = THREE.ShaderLib[m.isMeshBasicMaterial ? 'basic' : 'physical'], sh = { uniforms: THREE.UniformsUtils.clone(lib.uniforms), vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader };
    m.onBeforeCompile(sh, {}); assert.match(sh.vertexShader, /getIndirectIndex\(gl_DrawID\)/, kind); seen++;
    if (kind === 'far' || kind === 'ground') {
      assert.ok(sh.vertexShader.includes(limit === 32 ? 'ivec2(who * 4 + 2, 0)' : 'ivec2(2, who)'));
    }
    if (kind === 'skin') skinUV(sh.fragmentShader, true);
    if (kind === 'ground') assert.match(sh.fragmentShader, /sole\(vSpot, vBall\[0\], vBall\[1\]\).*sole\(vSpot, vBall\[4\], vBall\[5\]\)/);
    if (kind === 'far' || kind === 'ground') continue; for (const name of Object.keys(B.layouts[kind])) assert.doesNotMatch(sh.vertexShader + sh.fragmentShader, new RegExp(`uniform\\s+\\w+\\s+${name}\\s*;`), `${kind}: ${name} is still one value for everybody`);
  }
  assert.equal(seen, 10, 'ten draws hold everybody'); assert(SLOTS >= 8); assert.throws(() => layoutOf(Object.fromEntries(Array.from({ length: 9 }, (_, i) => ['u' + i, { value: [0, 0, 0, 0] }]))));
}

for (const l of [2, 3]) assert(Object.values(SHARE[l]).reduce((a, x) => a + x, 0) <= [0, 0, 6500, 1700][l], `level ${l} is too heavy`);

// Patterns follow the cloth: a deeply folded front keeps its lines as far apart as they were woven, and straight along the grain
{
  const J = { Neck: { p: [0, 1.5, 0] } }; for (const [S, x] of [['L', 1], ['R', -1]]) Object.assign(J, { [`UpperArm.${S}`]: { p: [.2 * x, 1.4, 0] }, [`Wrist.${S}`]: { p: [.5 * x, 1, 0] } });
  const W = 21, H = 31, pos = [], uv = [], index = []; let x = -.12, z = .15; for (let i = 0; i < W; i++) { const a = i % 6 < 3 ? .9 : -.9; if (i) { x += .012 * Math.cos(a); z += .012 * Math.sin(a); } for (let j = 0; j < H; j++) { pos.push(x, 1.35 - j * .015, z); uv.push(.9 - i * .012 / 2, .1 + j * .015 / 2); if (i && j) { const q = i * H + j; index.push(q, q - 1, q - H, q - 1, q - H - 1, q - H); } } } // a sheet two metres wide, cut out mirrored
  const n = pos.length / 3, panels = panelsOf(n + 1, index), { at, on } = patternPoints({ J, k: 1 }, new Float32Array(pos), new Float32Array(uv), panels, index); assert.equal(new Set(panels).size, 2); assert(on.every(q => q < 0));
  for (let i = 1; i < W; i++) for (let j = 0; j < H; j++) { const q = (i * H + j) * 4, gap = at[q] - at[q - H * 4]; assert(Math.abs(gap - .012) < .0012, `lines ${gap} apart`); assert(Math.abs(at[q] - at[i * H * 4]) < 1e-5, 'a line leaves the grain'); }
}

const packs = process.env.PEOPLE_PACKS || (fs.existsSync('public/people-packs/skirt-plaid-f.kpl') ? 'public/people-packs' : '');
if (packs) {
  const [{ createParts }, { createStore, createShelf }, { openMotion }, { MeshoptSimplifier }, { faceFor }] = await Promise.all([import('../public/people/parts.js'), import('../public/people/pack.js'), import('../public/avatar/motion-clips.js'), import('../public/lib/meshopt_simplifier.js'), import('../public/people/faces.js')]);
  await MeshoptSimplifier.ready; const read = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
  const shelf = await createShelf(packs + '/', async f => JSON.parse(fs.readFileSync(f))).ready;
  const pack = createStore(packs + '/', async f => read(f.replace(/\?.*/, '')), { shelf }), flat = { data: new Uint8ClampedArray(4).fill(200), width: 1, height: 1 };
  const P = createParts({ base: packs + '/', pack, simplifier: MeshoptSimplifier, pixels: async () => flat, bank: openMotion(read('public/avatar-assets/motion.bin')) }); await P.start();
  const look = { sex: 'f', ...faceFor(3, { sex: 'f', age: 30 }), hair: { style: 'long', colour: 0x120d0b }, wear: [{ name: 'jeans', tint: 0x445566 }, { name: 'hoodie', tint: 0x998877 }], shoes: { name: 'sneakers', tint: 0xeeeeee } };
  const total = o => Object.values(o.kinds).reduce((a, k) => a + k.index.length / 3, 0), most = [130e3, 26e3, 6500]; let last = Infinity;
  for (const l of [0, 1, 2]) { const o = await P.build(look, l), n = total(o); assert(n <= most[l] && n < last, `level ${l}: ${n}`); last = n; assert.equal(!!o.kinds.teeth, l < 2, 'teeth for the two closest levels'); for (const k of Object.values(o.kinds)) { const c = k.position.length / 3; assert(k.index.every(i => i < c)); assert(k.position.every(Number.isFinite)); } }
  // a seated person in a skirt gets the shape draped on somebody sitting, and only while they sit
  if (fs.existsSync(`${packs}/skirt-long-f.kpl`) && (await pack('skirt-long-f')).poses) {
    const { createBody } = await import('../public/people/pose.js'), bank = openMotion(read('public/avatar-assets/motion.bin')), dressed = { ...look, wear: [{ name: 'skirt-long' }, { name: 'sweater' }] }, info = await P.build(dressed, 3), body = createBody(THREE, bank, info);
    body.play(bank.clips.get('stand'), 0); assert.equal(body.settle(), ''); body.play(bank.clips.get('sit'), .2); assert.equal(body.settle(), 'sit'); body.play(bank.clips.get('sitBack'), .2); assert.equal(body.settle(), 'crossL');
    for (const c of openMotion(read('public/avatar-assets/motion-more.bin')).clips.values()) if (c.kind === 'sit') for (const at of [0, .3, .7]) { body.play(c, at); assert.equal(body.settle(), 'sit', `${c.name}: both feet are down, so a coat must not lie as over crossed legs`); }
    const [up, down] = [await P.build(dressed, 0), await P.build(dressed, 0, 'sit')].map(o => o.kinds.cloth.position); assert.equal(up.length, down.length); assert(up.some((x, i) => Math.abs(x - down[i]) > .05), 'the skirt lies differently on a seated person');
  }
  // what people wear is part of every shape, beards included
  { const dressed = { ...look, sex: 'm', props: [{ name: 'cap', colour: '#224466' }, { name: 'sunglasses' }, { name: 'backpack', colour: '#553322' }, { name: 'beard-full' }], hair: { style: 'crop', colour: 0x120d0b }, wear: [{ name: 'jeans' }, { name: 'hoodie' }] }, bare = { ...dressed, props: [] };
    for (const l of [0, 1, 2]) { const o = await P.build(dressed, l), n = total(o), k = o.kinds.prop; assert(n <= most[l] + [32e3, 7e3, 1500][l], `level ${l} with props: ${n}`); assert(k.index.length / 3 <= [1e4, 5e3, 900][l] && k.index.length && k.finish.length === k.position.length / 3 * 4, `props at level ${l}: ${k.index.length / 3}`); assert(k.index.every(i => i < k.position.length / 3) && k.position.every(Number.isFinite)); const lash = total({ kinds: { l: o.kinds.lash } }) - total({ kinds: { l: (await P.build(bare, l)).kinds.lash } }); assert(lash > 20 && lash < [24e3, 5200, 1500][l], `beard at level ${l}: ${lash}`); }
    const f = (await P.build(dressed, 3)).mesh, g = (await P.build(bare, 3)).mesh, reach = m => { let z = 0; for (let i = 2; i < m.position.length; i += 3) z = Math.min(z, m.position[i]); return z; }; assert(f.solid / 3 <= 2300); assert(reach(f) < reach(g) - .05, 'a backpack is seen from afar'); }
  // the stores hold everybody who may be close at once, dressed for winter with everything on
  { const heavy = Math.max, sizes = [0, 1, 2].map(() => ({})); for (const [i, sex] of ['f', 'm'].entries()) { const q = { ...look, sex, ...faceFor(5 + i, { sex, age: 40 }), wear: [{ name: 'slacks-wide' }, { name: 'sweater' }, { name: 'puffer-long' }] }; for (const l of [0, 1, 2]) for (const [k, a] of Object.entries((await P.build(q, l)).kinds)) { const z = sizes[l][k] ||= [0, 0]; z[0] = heavy(z[0], a.position.length / 3); z[1] = heavy(z[1], a.index.length); } }
    for (const [name, q] of Object.entries(QUALITY)) for (const k of ['skin', 'eyes', 'teeth', 'cloth', 'lash', 'hair']) for (const v of [0, 1]) { const need = q.near.reduce((s, n, l) => s + n * (sizes[l][k]?.[v] || 0), 0); assert(need <= q.stores[k][v], `${name}: ${k} needs ${need} ${v ? 'indices' : 'points'}, the store has ${q.stores[k][v]}`); } }
  // trousers: no skin is left inside their seat where a top ends over them, and the front of the hem lies on the shoe and rises with it
  for (const sex of ['f', 'm']) for (const l of [1, 2]) for (const name of ['slacks', 'jeans']) {
    const { kinds: { skin, cloth }, bones, slots } = await P.harvest({ ...look, sex, ...faceFor(5, { sex, age: 40 }), wear: [{ name }, { name: 'sweater' }, { name: 'puffer-short' }], shoes: { name: 'sneakers' } }, '', l > 1), hip = bones.find(b => b.name === 'Hips').bindP[1], knee = bones.find(b => b.name === 'LowerLeg.L').bindP[1];
    let left = 0; const top = hip + .05, low = knee + .1; for (const i of skin.index) { const y = skin.position[i * 3 + 1], x = Math.abs(skin.position[i * 3]); if (y < top && y > low && x < .16) left++; } assert.equal(left, 0, `${name}-${sex}: skin inside the trousers`);
    const foot = bones.findIndex(b => b.name === 'Foot.L'), a = bones[foot].bindP, s = slots.findIndex(u => u.uMap === `${name}-${sex}-c` || u.map === `${name}-${sex}-c`); assert(s > 0, 'the trousers'); let front = 0, most = 0;
    for (let i = 0; i < cloth.slot.length; i++) if (cloth.slot[i] === s && cloth.position[i * 3] > 0 && cloth.position[i * 3 + 1] < a[1] && cloth.position[i * 3 + 2] > a[2] + .05) { let w = 0, sum = 0; for (let k = i * 4; k < i * 4 + 4; k++) { sum += cloth.weights[k]; if (cloth.joints[k] === foot) w += cloth.weights[k]; } assert.equal(sum, 255); front++; if (w > 200) most++; }
    assert(front > 1 && most > front * .8, `${name}-${sex}: ${most} of ${front} points of the hem follow the foot`);
  }
  // From a side street we can see the gap between an eye and the cheek.
  // Cast towards the actual triangles of the shared walk, including the
  // lower skin budget when gloves are worn. Distances here are in metres.
  function faceContact({ mesh: { position, index }, spans, scale }) {
    const range = kind => spans.find(([k]) => k === kind);
    const [, start, end] = range('skin'), [, from, to] = range('marks');
    const point = i => new THREE.Vector3().fromArray(position, 3 * index[i]);
    const skin = [];
    for (let i = start; i < end; i += 3) skin.push([point(i), point(i + 1), point(i + 2)]);
    const ray = new THREE.Ray(), hit = new THREE.Vector3();
    let top = -Infinity, bottom = Infinity;
    function contact(p) {
      ray.origin.copy(p); ray.origin.z++;
      let z = -Infinity;
      for (const [a, b, c] of skin) if (ray.intersectTriangle(a, b, c, true, hit)) z = Math.max(z, hit.z);
      const gap = (p.z - z) * scale;
      assert(gap > 0 && gap < .008, `face detail is ${gap * 1000} mm from the skin`);
      top = Math.max(top, p.y); bottom = Math.min(bottom, p.y);
    }
    for (let i = from; i < to; i += 3) {
      const a = point(i), b = point(i + 1), c = point(i + 2);
      contact(a); contact(b); contact(c); contact(a.add(b).add(c).multiplyScalar(1 / 3));
    }
    assert((top - bottom) * scale > .045, 'the mouth and brows both survive at street distance');
  }
  {
    const winter = await P.build({ ...look, shape: { child: .95 }, props: ['gloves', 'backpack', 'glasses-square'] }, 3);
    faceContact(winter);
    const { mesh: { position, index }, spans } = winter;
    const [, a, b] = spans.find(([k]) => k === 'marks'), [, l, r] = spans.find(([k]) => k === 'prop');
    let brow = -Infinity;
    for (let i = a; i < b; i++) brow = Math.max(brow, position[index[i] * 3 + 1]);
    for (const side of [-1, 1]) {
      const rim = new Set();
      for (let i = l; i < r; i++) {
        const k = index[i] * 3;
        if (position[k + 1] > brow - .07 && position[k] * side > .02) rim.add(k);
      }
      assert(rim.size >= 12, 'both spectacle rims survive alongside a backpack and gloves');
    }
  }

  // a long coat stays outside the knee that swings ahead: how far trousers that show stand off it
  { const { createBody } = await import('../public/people/pose.js'), bank = openMotion(read('public/avatar-assets/motion.bin'));
    for (const sex of ['f', 'm']) { // the full pack: the light one has too few points for this measure
      const dressed = { ...look, sex, ...faceFor(5, { sex, age: 40 }), shape: { heavy: .24, tall: .05 }, wear: [{ name: 'slacks' }, { name: 'sweater' }, { name: 'coat-mac' }], shoes: { name: 'derby' } }, h = await P.harvest(dressed), info = await P.build(dressed, 3), body = createBody(THREE, bank, info), m = h.kinds.cloth, n = m.slot.length, M = new Float32Array(200 * 12), at = new Float32Array(n * 3), up = new Float32Array(n * 3);
      faceContact(info);
      const of = name => h.slots.findIndex(u => (u.uMap || u.map) === `${name}-${sex}-c`), coat = of('coat-mac'), legs = of('slacks'); assert(coat > 0 && legs > 0); let most = 0; const outer = m.index.filter(v => m.slot[v] === coat);
      for (const phase of [.1, .2, .6, .65, .7, .75]) {
        body.play(bank.clips.get('callR'), phase); body.settle(); body.world(); body.write(M, 0);
        for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) { let p = 0, q = 0; for (let k = i * 4; k < i * 4 + 4; k++) { const w = m.weights[k] / 255, o = m.joints[k] * 12 + r * 4; if (w) { p += w * (M[o] * m.position[i * 3] + M[o + 1] * m.position[i * 3 + 1] + M[o + 2] * m.position[i * 3 + 2] + M[o + 3]); q += w * (M[o] * m.normal[i * 3] + M[o + 1] * m.normal[i * 3 + 1] + M[o + 2] * m.normal[i * 3 + 2]); } } at[i * 3 + r] = p; up[i * 3 + r] = q; }
        // a point of the trousers is covered when somebody looking straight at it sees the coat first
        const covered = i => { const l = Math.hypot(up[i * 3], up[i * 3 + 2]) || 1, dx = up[i * 3] / l, dz = up[i * 3 + 2] / l, px = at[i * 3], py = at[i * 3 + 1], pz = at[i * 3 + 2];
          for (let k = 0; k < outer.length; k += 3) { const a = outer[k], b = outer[k + 1], c = outer[k + 2], ya = at[a * 3 + 1], yb = at[b * 3 + 1], yc = at[c * 3 + 1]; if (ya > py && yb > py && yc > py || ya < py && yb < py && yc < py) continue; const y = [a, b, c].map(v => at[v * 3 + 1] - py);
            const s = [a, b, c].map(v => (at[v * 3] - px) * dz - (at[v * 3 + 2] - pz) * dx), f = [a, b, c].map(v => (at[v * 3] - px) * dx + (at[v * 3 + 2] - pz) * dz), w = [0, 1, 2].map(v => s[(v + 1) % 3] * y[(v + 2) % 3] - s[(v + 2) % 3] * y[(v + 1) % 3]), sum = w[0] + w[1] + w[2]; if (sum && w.every(v => v / sum >= 0) && (w[0] * f[0] + w[1] * f[1] + w[2] * f[2]) / sum > 0) return true; } return false; };
        let hem = 9; for (let i = 0; i < n; i++) if (m.slot[i] === coat) hem = Math.min(hem, at[i * 3 + 1]);
        for (let i = 0; i < n; i++) { if (m.slot[i] !== legs || at[i * 3 + 1] < hem + .08 || at[i * 3 + 1] > hem + .3) continue; if (covered(i)) continue; let near = .01; for (let j = 0; j < n; j++) if (m.slot[j] === coat) near = Math.min(near, (at[i * 3] - at[j * 3]) ** 2 + (at[i * 3 + 1] - at[j * 3 + 1]) ** 2 + (at[i * 3 + 2] - at[j * 3 + 2]) ** 2); const out = Math.sqrt(near); most = Math.max(most, out); }
      }
      assert(most < .01, `${sex}: the knee is ${(most * 100).toFixed(1)} cm outside the coat`);
    }
  }
  // free hands swing beside a wide coat and a bag hangs next to it: no cloth of the coat's body lies outside the knuckles
  { const { createBody } = await import('../public/people/pose.js'), { createDriver } = await import('../public/people/actor.js'), bank = openMotion(read('public/avatar-assets/motion.bin'));
    for (const [sex, coat] of [['f', 'coat-long'], ['m', 'puffer-long'], ['f', 'coat-mac']]) {
      const dressed = { ...look, sex, ...faceFor(5, { sex, age: 40 }), wear: [{ name: 'slacks' }, { name: 'sweater' }, { name: coat }], shoes: { name: 'derby' } }, h = await P.harvest(dressed), info = await P.build(dressed, 3), m = h.kinds.cloth, slot = h.slots.findIndex(u => (u.uMap || u.map) === `${coat}-${sex}-c`), M = new Float32Array(200 * 12), n = m.slot.length, at = new Float32Array(n * 3), names = info.bones.map(b => b.name); assert(slot > 0);
      const lead = i => { let b = 0; for (let k = 1; k < 4; k++) if (m.weights[i * 4 + k] > m.weights[i * 4 + b]) b = k; return names[m.joints[i * 4 + b]]; }, outer = []; for (let k = 0; k < m.index.length; k += 3) { const t = [...m.index.subarray(k, k + 3)]; if (m.slot[t[0]] === slot && !t.some(i => /Arm|Wrist|Shoulder/.test(lead(i)))) outer.push(t); }
      for (const bag of [false, true]) { let hid = 0, seen = 0, far = 0, close = 9; const body = createBody(THREE, bank, info), { bones } = body, driver = createDriver(bank, dressed, 7); if (bag) for (const side of 'LR') driver.acts.start('bag', { key: side, side, need: 'shopping-bag' });
        for (let phase = 0; phase < 1; phase += .1) {
          body.play(bank.clips.get('plain'), phase); driver.acts.advance(1); driver.pose({ bones, list: info.bones, leg: info.leg, bodyY: info.bodyY, look: dressed, lap: info.lap }, .01, true); body.settle(); body.world(); body.write(M, 0);
          for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) { let p = 0; for (let k = i * 4; k < i * 4 + 4; k++) { const w = m.weights[k] / 255, o = m.joints[k] * 12 + r * 4; if (w) p += w * (M[o] * m.position[i * 3] + M[o + 1] * m.position[i * 3 + 1] + M[o + 2] * m.position[i * 3 + 2] + M[o + 3]); } at[i * 3 + r] = p; }
          for (const [side, q] of [['L', 1], ['R', -1]]) { const b = info.bones.find(x => x.name === `Middle2.${side}`).bindP, o = names.indexOf(`Middle2.${side}`) * 12, [x, y, z] = [0, 1, 2].map(r => M[o + r * 4] * b[0] + M[o + r * 4 + 1] * b[1] + M[o + r * 4 + 2] * b[2] + M[o + r * 4 + 3]); seen++; far = Math.max(far, x * q); close = Math.min(close, x * q);
            if (outer.some(t => { const Y = t.map(i => at[i * 3 + 1] - y), Z = t.map(i => at[i * 3 + 2] - z), w = [0, 1, 2].map(v => Y[(v + 1) % 3] * Z[(v + 2) % 3] - Y[(v + 2) % 3] * Z[(v + 1) % 3]), sum = w[0] + w[1] + w[2]; return sum && w.every(v => v / sum >= 0) && w.reduce((a, v, i) => a + v / sum * (at[t[i] * 3] - x) * q, 0) > .004; })) hid++; }
        }
        assert(hid <= 1, `${coat}${bag ? ' with bags' : ''}: ${hid} of ${seen} hands are inside the coat`); assert(far < .46, `arms held ${(far * 100).toFixed()} cm out`); if (bag) assert(close > .25, `${coat}: a bag hangs ${(close * 100).toFixed()} cm from the middle, inside the coat`); } } }
  // no garment is lost on the way to the coarse shapes: a skirt of tiers or woven pleats once took the top, the tights and the shoes with it
  { const area = (m, T = m.index) => { const o = new Map(), p = m.position; for (let t = 0; t < T.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => T[t + k] * 3), [ux, uy, uz, vx, vy, vz] = [b, c].flatMap(q => [0, 1, 2].map(k => p[q + k] - p[a + k])), s = m.slot[T[t]]; o.set(s, (o.get(s) || 0) + Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx)); } return o; };
    const sewn = fs.readdirSync(packs).map(f => f.match(/^([a-z][\w-]*)-f\.kpl$/)?.[1]).filter(n => /^(skirt|dress|chima|coat|puffer|cardigan|jacket|blazer|jeans|slacks|trousers|leggings)/.test(n || '')); assert(sewn.length > 12, 'clothes to check');
    for (const name of sewn) { const low = /^(skirt|chima|jeans|slacks|trousers|leggings)/.test(name), full = /^dress/.test(name), wear = low ? ['leggings', name, 'knit-fit'] : full ? [name] : ['slacks', 'shirt', name];
      for (const l of [1, 2, 3]) { const h = await P.harvest({ ...look, wear: [...new Set(wear)].map(name => ({ name })) }, '', l > 1), all = h.kinds.cloth, whole = area(all), left = l < 3 ? area(P.reduce(h, l).cloth) : area(all, P.garments(all, 1000, [.15, .02, .1, ['Prune']]));
        for (const [s, a] of whole) assert((left.get(s) || 0) > a * .5, `${wear.join(', ')}: piece ${s} keeps ${((left.get(s) || 0) / a * 100).toFixed()}% of its cloth at level ${l}`); } } }
  // worn over a skirt of woven pleats, a coat or jacket keeps its whole front and shoulders: every point of the full cloth has cloth of the coarse shape close by
  { const { holes } = await import('./helpers/cloth-holes.mjs');
    for (const over of ['coat', 'coat-mac', 'jacket-denim', 'jacket-fur']) for (const l of [1, 2]) { const h = await P.harvest({ ...look, wear: ['leggings', 'skirt-plaid', 'top-crop', over].map(name => ({ name })) }, '', l > 1), cloth = P.reduce(h, l).cloth;
      for (let s = 1; s < h.slots.length; s++) if (h.slots[s].kind === 'cloth') { const f = holes(h.kinds.cloth, cloth, s, .015); assert(f < .02, `${over} over a pleated skirt: piece ${s} has holes in ${(f * 100).toFixed(1)}% at level ${l}`); } } }
  // from afar a leg in tights is a leg from the shoe to the hem: no stick, no slit and no gap at the ankle
  { const width = (parts, y, side) => { let lo = 9, hi = -9; for (const [p, t, k] of parts) for (let i = 0; i < t.length; i += 3) for (let e = 0; e < 3; e++) { const a = t[i + e] * 3, b = t[i + (e + 1) % 3] * 3, u = p[a + 1] * k, v = p[b + 1] * k; if ((u < y) === (v < y)) continue; const x = side * k * (p[a] + (p[b] - p[a]) * (y - u) / (v - u)); if (x > 0) { lo = Math.min(lo, x); hi = Math.max(hi, x); } } return Math.max(0, hi - lo); };
    const tint = [.02, .021, .027], sock = tint, thin = [];
    for (const [skirt, shoes] of [['skirt-slim', 'ankle-boots'], ['skirt-slim', 'loafers'], ['skirt-long', 'ankle-boots'], ['skirt-school', 'loafers'], ['skirt-short', 'loafers']]) for (const old of [0, .21]) for (const light of [.1, .77]) {
      const l = { ...look, shape: { ...look.shape, old, light }, wear: [{ name: 'leggings', tint }, { name: skirt }, { name: 'sweater' }, { name: 'coat-mac' }], shoes: { name: shoes, sock } }, { skin, cloth } = (await P.harvest(l, '', true)).kinds, far = await P.build(l, 3), m = far.mesh;
      const near = [skin, cloth].map(k => [k.position, k.index, 1]), afar = far.spans.filter(q => q[0] === 'skin' || q[0] === 'cloth').map(([, a, b]) => [m.position, m.index.subarray(a, b), far.scale]);
      for (const side of [1, -1]) for (let y = .04; y < .3; y += .01) { const a = width(near, y, side), b = width(afar, y, side); if (a > .14) break; /* the skirt begins */ if (b < a * .7) thin.push(`${skirt}, ${shoes}: ${(b * 100).toFixed(1)} of ${(a * 100).toFixed(1)} cm at ${y.toFixed(2)} m`); } }
    assert.equal(thin.length, 0, `legs from afar: ${thin.slice(0, 4).join('; ')}`); }
  // from afar nothing light shows through the front of a closed dark coat
  for (const light of [.1, .77]) { const l = { ...look, shape: { ...look.shape, light }, wear: [{ name: 'leggings' }, { name: 'skirt-school', tint: [.1, .1, .1] }, { name: 'blouse-ribbon', tint: [1.4, 1.4, 1.4] }, { name: 'vest-knit', tint: [.9, .9, .9] }, { name: 'coat-mac', tint: [.02, .02, .02] }] }, { mesh: m, scale, spans } = await P.build(l, 3), [, a, b] = spans.find(q => q[0] === 'cloth'); let dark = 0, pale = 0;
    for (let t = a; t < b; t += 3) { const v = [0, 1, 2].map(e => m.index[t + e]); if (!v.every(i => { const y = m.position[i * 3 + 1] * scale / 1.65; return y > .62 && y < .8 && m.position[i * 3 + 2] > .05; })) continue; if (Math.min(...v.map(i => m.color[i * 4])) > 120) pale++; else dark++; }
    assert(dark > 10 && pale === 0, `${pale} pale triangles on the chest of a dark coat, ${dark} dark ones`); }
  // somebody who sits down in a long coat has the bag on the lap, not under the seat, and the strap stays round the trunk: the
  // front of the draped coat is laid out up to 70 cm ahead of the body, and a strap drawn round it stood up past the head
  for (const light of [false, true]) {
    const seen = async (pose, props) => { const h = await P.harvest({ ...look, wear: ['jeans', 'sweater', 'coat-long'].map(name => ({ name })), props }, pose, light), m = h.kinds.prop, names = h.bones.map(b => b.name), n = m.position.length / 3, led = i => { let b = 0; for (let c = 1; c < 4; c++) if (m.weights[i * 4 + c] > m.weights[i * 4 + b]) b = c; return names[m.joints[i * 4 + b]]; }; return { faces: m.index.length / 3, all: Array.from({ length: n }, (_, i) => ({ p: m.position.slice(i * 3, i * 3 + 3), on: led(i) })) }; };
    const up = await seen('', ['crossbody']), sat = await seen('sit', ['crossbody']), strap = o => o.all.filter(v => !/Leg/.test(v.on)), top = o => Math.max(...strap(o).map(v => v.p[1])), ahead = o => Math.max(...strap(o).map(v => v.p[2]));
    for (const o of [up, sat]) assert(o.all.filter(v => /UpperLeg/.test(v.on)).length > 60, 'the bag goes with the thigh'); assert(top(sat) < top(up) + .02, `strap ${((top(sat) - top(up)) * 100).toFixed()} cm higher on a seated person`); assert(ahead(sat) < .36, `strap ${(ahead(sat) * 100).toFixed()} cm ahead of the body`);
    assert(sat.faces === up.faces && up.faces < 1400, `${up.faces} triangles for a bag`);
  }
  // what is worn at the neck and over the chest stays on the body: a tie over a long coat does not follow the coat's front on to
  // the lap, a scarf lies round the neck and not as a ring on the shoulders, the straps of a pack stay below a high collar
  for (const light of [false, true]) {
    const points = async (prop, top, pose = '') => { const h = await P.harvest({ ...look, wear: ['jeans', 'sweater', top].map(name => ({ name })), props: [prop] }, pose, light), m = h.kinds.prop, neck = h.bones.find(b => b.name === 'Neck').bindP; return { neck, p: Array.from({ length: m.position.length / 3 }, (_, i) => m.position.slice(i * 3, i * 3 + 3)) }; };
    const tie = await points('tie', 'coat-long', 'sit'), out = Math.max(...tie.p.map(p => p[2])); assert(out < .32, `a tie ${(out * 100).toFixed()} cm ahead of a seated body`);
    for (const top of ['coat', 'puffer']) {
      const { p, neck } = await points('scarf', top), high = p.filter(q => q[1] > neck[1] + .035), wide = Math.max(...high.map(q => Math.abs(q[0] - neck[0]))); assert(high.length > 40 && wide < .092, `${top}: the top of a scarf is ${(wide * 200).toFixed()} cm wide`);
      const pack = await points('backpack', top), up = Math.max(...pack.p.filter(q => q[2] > pack.neck[2] - .02).map(q => q[1])) - pack.neck[1]; assert(up < .020, `${top}: a strap stands ${(up * 100).toFixed(1)} cm over the root of the neck`);
    }
  }
  // long hair falls over a hood that hangs down the back: behind the neck no strand lies deeper than the cloth
  for (const light of [false, true]) for (const [hair, top] of [['long', 'hoodie'], ['wave', 'windbreaker']]) {
    const h = await P.harvest({ ...look, hair: { ...look.hair, style: hair }, wear: ['jeans', 'sweater', top].map(name => ({ name })) }, '', light), neck = h.bones.find(b => b.name === 'Neck').bindP, c = h.kinds.cloth, own = h.slots.findIndex(u => u.map?.startsWith?.(top)), back = new Map(), cell = (x, y) => `${Math.round((x - neck[0]) / .02)},${Math.round(y / .02)}`; let in_ = 0, all = 0;
    for (let i = 0; i < c.slot.length; i++) if (c.slot[i] === own) { const [x, y, z] = c.position.slice(i * 3, i * 3 + 3); if (Math.abs(x - neck[0]) < .07 && y > neck[1] - .08 && z < neck[2]) back.set(cell(x, y), Math.min(back.get(cell(x, y)) ?? 0, z)); }
    const p = h.kinds.hair.position; for (let i = 0; i < p.length; i += 3) { const z = back.get(cell(p[i], p[i + 1])); if (z === undefined || p[i + 2] > neck[2]) continue; all++; if (p[i + 2] > z + .012) in_++; }
    assert(all > 30 && in_ < all * .04, `${hair} over a ${top}: ${in_} of ${all} points of hair inside the hood`); }
  // the short cuts of older men have real hair down to the ears and the nape: with a painted side the top looked like a cap
  for (const hair of ['crop', 'thin-top', 'thin', 'side-part']) for (const level of [0, 1, 2]) {
    const { position: p, index: t } = (await P.build({ ...look, hair: { ...look.hair, style: hair } }, level)).kinds.hair; let top = -9, area = 0; for (let i = 1; i < p.length; i += 3) top = Math.max(top, p[i]);
    for (let i = 0; i < t.length; i += 3) { const [a, b, c] = [0, 1, 2].map(k => [0, 1, 2].map(q => p[t[i + k] * 3 + q])); if ((a[1] + b[1] + c[1]) / 3 > top - .10) continue; const u = b.map((v, q) => v - a[q]), w = c.map((v, q) => v - a[q]); area += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; }
    assert(area > .013, `${hair}, level ${level}: ${(area * 1e4).toFixed()} square cm of hair below the crown`); }
  // the closed sheet of hair for distance has no hole at the whorl: its columns once ended at the first spot with few strands,
  // so a quarter of a perm and more than a third of `leaf` were missing on the crown
  for (const style of ['perm', 'leaf', 'shag', 'short', 'part-perm']) {
    const m = (await P.harvest({ ...look, hair: { ...look.hair, style } }, '', true)).kinds.hair, g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(m.position), 3)); g.setIndex([...m.shells[0]]);
    const sheet = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), used = [...new Set(m.shells[0])], y = Math.max(...used.map(i => m.position[i * 3 + 1])), high = used.filter(i => m.position[i * 3 + 1] > y - .13), mean = c => high.reduce((k, i) => k + m.position[i * 3 + c], 0) / high.length, from = new THREE.Vector3(mean(0), y - .105, mean(2)); let gone = 0, all = 0;
    for (let up = 41; up < 90; up += 8) for (let a = 0; a < 360; a += 10 / Math.cos(up / 57.3)) { all++; const e = up / 57.3, d = new THREE.Vector3(Math.sin(a / 57.3) * Math.cos(e), Math.sin(e), Math.cos(a / 57.3) * Math.cos(e)); if (!new THREE.Raycaster(from, d).intersectObject(sheet).length) gone++; }
    assert(gone < all * .12, `${style} from afar: ${(gone / all * 100).toFixed()} % of the crown is open`); }
  // a curtain fringe covers the forehead from afar as it does close up; its sheet used to end at the hairline and left single strands afloat on the skin
  for (const style of ['leaf', 'part-perm']) {
    const m = (await P.harvest({ ...look, hair: { ...look.hair, style } }, '', true)).kinds.hair, used = [...new Set(m.shells[0])], top = Math.max(...used.map(i => m.position[i * 3 + 1])), z = Math.max(...used.map(i => m.position[i * 3 + 2]));
    const low = used.filter(i => m.position[i * 3 + 2] > z - .06 && Math.abs(m.position[i * 3]) < .06).map(i => top - m.position[i * 3 + 1]); assert(Math.max(...low) > .1, `${style} from afar: the fringe ends ${(Math.max(...low) * 100).toFixed(1)} cm below the top`); }
  // tied hair: the sheet stays on the head and spans no web from it to the tail, which its own strands draw
  for (const style of ['pigtails', 'pony']) {
    const m = (await P.harvest({ ...look, hair: { ...look.hair, style } }, '', true)).kinds.hair, t = m.shells[0], used = [...new Set(t)], at = (i, c) => m.position[i * 3 + c], top = Math.max(...used.map(i => at(i, 1))), high = used.filter(i => at(i, 1) > top - .13), mean = c => high.reduce((k, i) => k + at(i, c), 0) / high.length, x = mean(0), z = mean(2), out = i => Math.hypot(at(i, 0) - x, at(i, 2) - z); let web = 0;
    for (let i = 0; i < t.length; i += 3) { const v = [t[i], t[i + 1], t[i + 2]]; if (v.every(i => at(i, 1) < top - .12)) web = Math.max(web, Math.max(...v.map(out)) - Math.min(...v.map(out))); }
    assert(web < .06, `${style} from afar: the sheet reaches ${(web * 100).toFixed()} cm away from the head`); }
  // the ends of hanging hair thin out from afar: the lowest points of its sheet carry the ends in the picture of the strands. A hem of full hair looked cut with a knife
  for (const style of ['bob', 'long', 'mid', 'wolf', 's-wave', 'perm']) {
    const m = (await P.harvest({ ...look, hair: { ...look.hair, style } }, '', true)).kinds.hair, used = [...new Set(m.shells[0])], end = used.filter(i => m.uv[i * 2 + 1] > .85), y = i => m.position[i * 3 + 1], low = used.sort((a, b) => y(a) - y(b)).slice(0, 3);
    assert(end.length >= 10 && low.every(i => end.includes(i)), `${style} from afar: only ${end.length} thinning ends`); }
  // a wide skirt is gathered under a long coat, but on the lap it lies as wide as without one (the knees came through), and past the thighs it is folded in
  for (const skirt of ['skirt-pleats', 'skirt-long']) for (const light of [true, false]) {
    const seated = async over => { const h = await P.harvest({ ...look, wear: ['leggings', skirt, 'sweater', over].map(name => ({ name })) }, 'sit', light), c = h.kinds.cloth, s = h.slots.findIndex(u => u.map?.startsWith?.(skirt)), x = []; for (let i = 0; i < c.slot.length; i++) if (c.slot[i] === s) x.push(c.position.slice(i * 3, i * 3 + 3)); assert(x.length > 100, `${skirt}: ${x.length} points found`); return x; };
    const under = await seated('puffer-long'), free = await seated('puffer-short'), wide = Math.max(...free.map(p => Math.abs(p[0]))); assert.equal(under.length, free.length);
    // positions are those before the legs bend: the front below y .62 covers the knees. Measured 1.5 cm for 95 of 100 points, 12 to 14 before the fix; the crease at the hip, under the coat, may differ more
    const off = under.map((p, i) => (free[i][1] < .62 && free[i][2] > 0 ? Math.hypot(...p.map((v, k) => v - free[i][k])) : -1)).filter(d => d >= 0).sort((m, n) => m - n), most = off[Math.floor((off.length - 1) * .95)];
    assert(off.length > 100 && most < .025, `${skirt} over the knees under a long coat: ${(most * 100).toFixed(1)} cm off the skirt without a coat`); assert(wide < .3, `a seated ${skirt} reaches ${(wide * 100).toFixed()} cm to the side`); }
  // stripes and sleeves of another colour reach every shape
  { const plain = { ...look, wear: [{ name: 'jeans' }, { name: 'hoodie', tint: 0x115533 }] }, dyed = { ...plain, wear: [plain.wear[0], { ...plain.wear[1], pattern: 'varsity' }] };
    for (const l of [0, 1, 2]) { const k = (await P.build(dyed, l)).kinds.cloth, n = k.position.length / 3; let sleeve = 0; assert.equal(k.pat.length, n * 4); for (let i = 0; i < n; i++) if (k.color[i * 4 + 3] >= 128 && k.pat[i * 4 + 3]) sleeve++; assert(sleeve > n * .05 && sleeve < n * .6, `level ${l}: ${sleeve} of ${n} points on sleeves`); assert((await P.build(plain, l)).kinds.cloth.pat.every(x => !x)); }
    const mean = m => m.color.reduce((a, x) => a + x, 0) / m.color.length, a = await P.build(plain, 3), b = await P.build(dyed, 3); assert.equal(b.slots.filter(s => s.uPattern).length, 1); assert(mean(b.mesh) > mean(a.mesh) + 3, 'light sleeves are seen from afar'); }
  // the lines on a jacket run along the grain on every shape: no panel falls back to the round of the body, where one line would cross many
  { const o = await P.build({ ...look, wear: [{ name: 'slacks' }, { name: 'shirt' }, { name: 'blazer', pattern: 'pin' }] }, 0), k = o.kinds.cloth, tilt = []; for (let i = 0; i < k.index.length; i += 3) { const [a, b, c] = [0, 1, 2].map(q => k.index[i + q]), s = k.color[a * 4 + 3] >= 128 ? 2 : 0, f = (v, q) => k.pat[v * 4 + s + q] / 16383, u = (v, q) => k.uv[v * 2 + q]; if (!k.pat[a * 4 + 1]) continue;
      const D = (u(b, 0) - u(a, 0)) * (u(c, 1) - u(a, 1)) - (u(c, 0) - u(a, 0)) * (u(b, 1) - u(a, 1)); if (Math.abs(D) < 1e-6) continue; tilt.push(Math.abs(((f(c, 0) - f(a, 0)) * (u(b, 0) - u(a, 0)) - (f(b, 0) - f(a, 0)) * (u(c, 0) - u(a, 0))) / D) / Math.abs(((f(b, 0) - f(a, 0)) * (u(c, 1) - u(a, 1)) - (f(c, 0) - f(a, 0)) * (u(b, 1) - u(a, 1))) / D || 1e-9)); }
    assert(tilt.length > 3000); const straight = tilt.filter(x => x < .1).length / tilt.length; assert(straight > .9, `${straight} of a pinstripe jacket is straight`); }
  // the hands of a crowd person are those of people.make(): a pose can be set, and the next clip lets go of it
  const { createBody } = await import('../public/people/pose.js'), info = await P.build(look, 3), bank = openMotion(read('public/avatar-assets/motion.bin')), body = createBody(THREE, bank, info), finger = () => body.bones['Middle2.R'].quaternion.toArray();
  body.play(bank.clips.get('stand'), 0); const calm = finger(); body.hands.set('fist', 'R'); assert.notDeepEqual(finger(), calm); body.play(bank.clips.get('stand'), .1); assert.notDeepEqual(finger(), calm, 'a gesture lasts while the clip lasts'); body.play(bank.clips.get('sit'), 0); body.play(bank.clips.get('stand'), 0); assert.deepEqual(finger(), calm);
  const far = (await P.build(look, 3)).mesh, c = far.position.length / 3; assert(far.solid / 3 <= 2100); { const small = (far.index.length - far.solid) / 3; assert(small >= 150 && small <= 400, `the smallest shape has ${small} triangles`); let low = 9, high = -9; for (const i of far.index.subarray(far.solid)) { low = Math.min(low, far.position[i * 3 + 1]); high = Math.max(high, far.position[i * 3 + 1]); } let top = -9; for (let i = 1; i < far.position.length; i += 3) top = Math.max(top, far.position[i]); assert(low < .1 && high > top - .03, 'the smallest shape has a head and feet'); }; assert(far.index.every(i => i < c) && far.position.every(Number.isFinite)); assert(far.joints.every((j, i) => i % 4 > 1 || j < 27));

  // seated far away: a skirt gets the shape it was draped in, and gives it back on standing up
  const { createWalks } = await import('../public/people/crowd.js'), rigs = await P.start(), seated = { ...look, wear: [{ name: 'skirt-long', tint: 0x445566 }, { name: 'sweater', tint: 0x998877 }] }, info2 = await P.build(seated, 3);
  if (Object.keys(info2.seats || {}).length) {
    const walks = createWalks({ THREE, bank, rigs }); assert.equal(walks.fold(info2, 'sit'), 'sit'); assert.equal(walks.fold(info2, 'stand'), ''); assert.equal(walks.fold(info2, 'plain'), ''); assert.equal(walks.fold({ ...info2, seats: {} }, 'sit'), '');
    assert.notEqual(walks.bake(0, 'sit', .1), walks.bake(0, 'sit'), 'a skirt keeps the knees together'); assert.equal(walks.bake(0, 'stand', .1), walks.bake(0, 'stand'));
    // A new walk is baked a few rows a frame, with others in between, and comes out the same as one baked in one go. Until then
    // people move plainly. The graphics card gets the new rows alone, or everything when it has no table of this size yet.
    const once = createWalks({ THREE, bank, rigs }), slowly = createWalks({ THREE, bank, rigs }), rowsOf = (w, e) => w.texture.image.data.slice(e.row * 27 * 12, (e.row + e.n + 1) * 27 * 12), sentAll = () => { slowly.texture.onUpdate(); slowly.texture.clearUpdateRanges(); };
    const plain = slowly.bake(0, 'plain'); slowly.bake(0, 'stand'); assert.equal(slowly.texture.updateRanges.length, 0, 'a table the card has not seen goes there whole'); sentAll();
    assert.equal(slowly.soon(0, 'brisk'), plain); assert.equal(slowly.soon(0, 'proud', null, false), null); assert.equal(slowly.waiting, 2); slowly.work(8); assert.equal(slowly.texture.updateRanges.length, 8); assert.ok(!slowly.has(0, 'brisk')); slowly.bake(0, 'tired');
    let frames = 1; while (slowly.waiting && frames < 40) { slowly.work(8); frames++; } assert.ok(frames >= 6 && frames < 10, `${frames} frames for two walks`);
    for (const n of ['brisk', 'proud', 'tired']) assert.deepEqual(rowsOf(slowly, slowly.soon(0, n)), rowsOf(once, once.bake(0, n)), n);
    const tall = slowly.texture.image.height; sentAll(); for (const c of bank.clips.keys()) { slowly.bake(0, c); if (slowly.texture.image.height > tall) break; } assert.ok(slowly.texture.image.height > tall); assert.equal(slowly.texture.updateRanges.length, 0, 'nor does one that has just grown');
    const lap = (await P.build(seated, 3, 'sit')).mesh; assert(lap.solid / 3 <= 1900); const box = m => { let lo = 9, hi = -9; for (let i = 2; i < m.position.length; i += 3) { lo = Math.min(lo, m.position[i]); hi = Math.max(hi, m.position[i]); } return hi - lo; }; assert.notEqual(box(lap), box(info2.mesh));
  }
}
// a shadow map takes only those whose shadow falls into it, runs of walkers are cut where somebody is left out, the widest map takes nobody
{
  const light = (half, at) => { const c = new THREE.OrthographicCamera(-half, half, half, -half, 1, 900); c.position.set(at + 60, 200, 90); c.lookAt(at, 0, 0); c.updateMatrixWorld(); return c; };
  const place = new Float32Array(16 * 12), group = new THREE.Matrix4().makeTranslation(1000, 0, 0), a = {}, b = {}; for (let i = 0; i < 12; i++) place[i * 16 + 4] = i * 10; // one every ten metres
  const lists = { shadow: [a, 0, a, 11], shadowMany: [b, 1, 9] }, near = light(22, 1050); // 50 m along
  assert.deepEqual(inShadow(lists, place, near, group.elements), [[], [b, 3, 5]]); assert.deepEqual(inShadow(lists, place, light(110, 1050), group.elements), [lists.shadow, lists.shadowMany]);
  near.left = 22; near.right = -22; assert.deepEqual(inShadow(lists, place, near, group.elements)[1], [b, 3, 5], 'a mirrored map'); place[5 * 16 + 6] = 80; assert.deepEqual(inShadow(lists, place, near, group.elements)[1], [b, 3, 2, b, 6, 2]);
  assert.deepEqual(inShadow(lists, place, light(520, 1050), group.elements), [[], []]); assert.equal(inShadow(lists, place, new THREE.PerspectiveCamera(), group.elements)[0], lists.shadow);
}
console.log(`people-levels: ok${packs ? '' : ' (packs not given, shapes not checked)'}`);
