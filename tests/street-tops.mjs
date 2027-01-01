// Standing on benches, planters, tables and fountain rims: the table of tops matches the models, a person steps up on a jump, is held
// there, walks along a rim without a gap, does not walk through a back rest, and steps down again.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { THINGS, topsOf, boxTop, createStreetTops, footing } from '../public/carjack/street-tops.js';
import { createStanding, ledge, spot } from '../public/carjack/car-climb.js';
import { createStreetDecks, streetCovers } from '../public/carjack/street-decks.js';
import { createVault } from '../public/interact/vault.js';
import { ChunkCollider } from '../src/streamer.js';

const near = (a, b, e, why) => assert.ok(Math.abs(a - b) < e, `${why}: ${a} instead of ${b}`);
const V = (x = 0, y = 0, z = 0) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; }, copy(o) { this.set(o.x, o.y, o.z); } });
// a placed box as public/app-ext/rooftops.js put() makes it
function box(kind, x = 0, y = 0, z = 0, yaw = 0, sx = 1, sy = 1, sz = 1) {
  const [cx, cz, hx, hz, h] = THINGS[kind].box, c = Math.cos(yaw), s = Math.sin(yaw), pts = [];
  for (let k = 0; k < 4; k++) { const u = (cx + (k % 3 ? hx : -hx)) * sx, v = (cz + (k < 2 ? -hz : hz)) * sz; pts.push(x + c * u + s * v, z - s * u + c * v); }
  const X = pts.filter((_, i) => !(i & 1)), Z = pts.filter((_, i) => i & 1); return { pts, x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), top: y + h * sy, base: y, kind };
}
{ // the table against the models: boxes, and the surface at a few points of every top
  await MeshoptDecoder.ready; const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url)), meta = JSON.parse(read('data/rooftop-props-meta.json'));
  async function modelTop(kind) {
    const doc = await io.readBinary(new Uint8Array(read(`models/${kind}.glb`))), tri = [], e = [];
    for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(), M = n.getWorldMatrix(); if (m) for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION'), ix = p.getIndices(), at = k => { a.getElement(ix ? ix.getScalar(k) : k, e); return [0, 1, 2].map(r => M[r] * e[0] + M[4 + r] * e[1] + M[8 + r] * e[2] + M[12 + r]); }; for (let k = 0, c = ix ? ix.getCount() : a.getCount(); k < c; k += 3) tri.push([at(k), at(k + 1), at(k + 2)]); } }
    const high = (x, z) => { let y = 0; for (const [a, b, c] of tri) { const D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]); if (Math.abs(D) < 1e-12) continue; const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / D, v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / D; if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, u * a[1] + v * b[1] + (1 - u - v) * c[1]); } return y; };
    return high;
  }
  for (const [kind, profile] of streetCovers) {
    const high = await modelTop(kind);
    // Sample the sheet clear of the shop's sign lamps and pavilion ridges.
    const x = kind === 'commercial-awning' ? .61 : kind.startsWith('park-pavilion') ? 1.72 : kind === 'apt-gable-crown' ? 3.6 : 0;
    let checked = 0;
    for (const z of [-4, -1.22, -.5, .33, .62, .92, 1.17, 1.85, 2.3, 4]) {
      const y = profile(x, z, false);
      if (y == null) continue;
      near(high(x, z), y, .04, kind + ' at ' + z);
      assert.ok(profile(x, z, true) < y, 'underside of ' + kind);
      checked++;
    }
    assert.ok(checked >= 2, 'sample the surface of ' + kind);
  }
  // The water between the stones and the passage between cooling towers
  // stay open. Check each separate block against its drawn surface.
  for (const kind of ['stream-stepping-stones', 'roof-hvac-tower']) {
    const high = await modelTop(kind);
    for (const [x, z, , , h] of meta.obstacles[meta.files.indexOf(kind)])
      near(high(x, z), h, .02, kind + ' at ' + x + ', ' + z);
  }
  for (const [kind, t] of Object.entries(THINGS)) {
    const i = meta.files.indexOf(kind); assert.ok(i >= 0, `${kind} is still placed`); assert.deepEqual(meta.obstacles[i][0], t.box, kind);
    // Keep the broad rejection in footing() conservative for every new profile.
    const [cx, cz, hx, hz] = t.box;
    for (const [x, z, hl, hw] of t.tops)
      assert.ok(Math.abs(x - cx) + hl <= 2 * hx && Math.abs(z - cz) + hw <= 2 * hz, kind + ' exceeds the search span');
    const placed = box(kind, 42, 3, -36, .47, 1.7, .8, .56);
    for (const f of topsOf(placed)) {
      const q = spot(f, f.hl * .9, -f.hw * .9);
      near(footing(placed, q.x, q.z, f.y + f.h), f.y + f.h, 1e-6, kind + ' rotated and scaled');
    }
    const high = await modelTop(kind);
    for (const f of topsOf(box(kind))) {
      const seen = []; for (const a of [-.8, -.45, -.1, .1, .45, .8]) for (const s of [-.6, -.2, .2, .6]) { const q = spot(f, a * f.hl, s * f.hw); seen.push(high(q.x, q.z)); } seen.sort((a, b) => a - b);
      near(seen[Math.floor(seen.length / 2)], f.h, .03, `${kind} at ${f.x.toFixed(2)}, ${f.z.toFixed(2)}`);
    }
  }
}
{ // turned, moved and stretched: a fountain made wider is not taller
  const [f] = topsOf(box('plaza-fountain-rect', 10, 5, 20, .7, 3, 1, 3)); near(f.y + f.h, 5.5, 1e-6, 'rim'); near(f.hw, .45, 1e-6, 'width'); near(f.x, 10 + Math.sin(.7) * 5.55, 1e-6, 'x'); near(f.z, 20 + Math.cos(.7) * 5.55, 1e-6, 'z');
  assert.deepEqual(topsOf({ ...box('sedge-planter'), kind: '' }), []); assert.deepEqual(topsOf({ ...box('sedge-planter'), kind: 'seoul-bollard-fence' }), [], 'a plain fence needs no measured profile');
}
{ // A busy block must give the same answers as testing each tilted roof
  // separately, including just inside and outside the reused search area.
  const empty = () => createStreetDecks(() => null, []);
  const block = empty(), single = [];
  function add(x, y, z, i) {
    const a = new Float64Array(16), c = Math.cos(i), s = Math.sin(i);
    a[0] = c * 1.8; a[2] = -s * 1.8; a[5] = 1; a[8] = s * .7; a[10] = c * .7;
    a[12] = x; a[13] = y; a[14] = z;
    const one = empty(), sheet = streetCovers.get(i % 2 ? 'seoul-crosswalk-shade' : 'market-stall-awning');
    for (const d of [one, block]) d.cover(a, 0, false, null, sheet);
    single.push(one);
  }
  for (let i = 0; i < 25; i++) add(i % 5 * 4 - 8, i % 3, Math.floor(i / 5) * 3 - 6, i);
  for (const x of [-32, -7.9, -6, -5.9, 0, 1.99, 2, 2.01, 8, 33]) {
    for (const z of [3, 1.01, 1, .99, 0, -6]) {
      assert.equal(block.top(x, z, 6), Math.max(...single.map(d => d.top(x, z, 6))));
      assert.equal(block.ceil(x, z, 0, 6), Math.min(...single.map(d => d.ceil(x, z, 0, 6))));
      for (const drift of [.09, 1, 17]) {
        const p = V(x, 1.5, z), q = V(x, 1.5, z);
        block.slide(p, x - drift, z, 0);
        for (const d of single) d.slide(q, x - drift, z, 0);
        assert.deepEqual([p.x,p.z],[q.x,q.z]);
      }
    }
  }
  assert.equal(block.top(33,0,5), -Infinity);
  add(33,0,0,0);
  assert.ok(block.top(33,0,5)>2, 'new cover invalidates nearby candidates');
  const grip = block.lip({x:33,y:1,z:2.5},0,-1,2.5);
  assert.ok(grip && grip.edge > 1.8 && grip.now().y === block.top(33, grip.now().z, 5));
  block.clear();
  assert.equal(block.top(33,0,5), -Infinity, 'unloaded covers release their old support');
  assert.equal(block.ceil(33,0,0,5), Infinity);
}
const DT = 1 / 60;
function world(...boxes) {
  const st = { mode: 'walk', pos: V(), vy: 0, onGround: true, yaw: 0, camYaw: 0 }, P = st.pos, tops = createStanding({ P, st }), all = Object.assign(boxes, { _v: 1 });
  const things = createStreetTops({ P, st, tops, dt: () => DT, coll: () => ({ propObstacles: all, nearbyProps: () => all }) });
  // one frame as src/walking.js does it (walk, fall), then the things
  const step = (vx = 0, vz = 0, jump = false) => { P.x += vx * DT; P.z += vz * DT; if (jump && st.onGround) { st.vy = 7; st.onGround = false; } st.vy -= 20 * DT; P.y += st.vy * DT; if (P.y <= 0) { P.y = 0; st.vy = 0; st.onGround = true; } else if (st.onGround && P.y > .3) st.onGround = false; tops.begin(); things.step(); tops.end(DT); };
  return { st, P, tops, things, step, all };
}
{ // The same handhold for ordinary, rotated and secondary boxes. Raised signs have no low grip.
  const prop = { ...box('sedge-planter', 0, 0, 0, .4), kind: 'parcel-locker', top: 1.84 };
  const w = world(prop), [f] = w.things.look();
  near(f.h, prop.top, 1e-6, 'a locker within reach of both hands');
  const dx = Math.sin(.4), dz = Math.cos(.4), edge = ledge(f, V(dx, 0, dz), -dx, -dz, 1.2);
  assert.ok(edge && edge.rise === prop.top, 'climb the rotated side');
  w.all[0] = { ...prop, kind: '', top: .82 }; w.all._v++;
  near(w.things.look()[0].h, .82, 1e-6, 'a secondary box');
  w.all[0] = { ...prop, top: 2.5 }; w.all._v++;
  assert.deepEqual(w.things.look(), [], 'out of reach');
  assert.deepEqual(w.things.look(.54), [], 'just out of reach from a low step');
  const [next] = w.things.look(.56);
  near(ledge(next, V(dx, .56, dz), -dx, -dz, 1.2).rise, 1.94, 1e-6, 'climb from the next step');
  assert.deepEqual(w.things.look(0), [], 'back on the pavement');
  const rim = box('plaza-fountain-round');
  assert.equal(footing(rim, 0, 0, 1), -Infinity, 'no standing on the water');
  near(footing(rim, 0, 2.85, 1), .5, 1e-6, 'rim extends beyond the side box');
}
{ // from the ground it is a wall, from above it carries, and beyond the edge the person comes down
  const w = world(box('seoul-park-seat-block-illustrative-tapered-supports')); w.P.z = 1; for (let i = 0; i < 120; i++) w.step(0, -1.4); assert.ok(w.P.z > .45 && w.P.y === 0, `stopped (${w.P.z}, ${w.P.y})`);
  w.P.set(0, .9, 0); for (let i = 0; i < 40; i++) w.step(); near(w.P.y, .46, 1e-6, 'on it'); assert.ok(w.tops.on && w.st.onGround); for (let i = 0; i < 60; i++) w.step(0, 1.4); assert.equal(w.P.y, 0); assert.ok(!w.tops.on);
  const p = world(box('seoul-market-pallet-illustrative-foot-recesses')); p.P.z = 1; for (let i = 0; i < 40; i++) p.step(0, -1.4); near(p.P.y, .15, 1e-6, 'a pallet is an ordinary step');
}
{ // all the way round the rim of a fountain
  const w = world(box('plaza-fountain-round')); w.P.set(0, .7, 2.85); for (let i = 0; i < 30; i++) w.step();
  for (let i = 0; i < 1000; i++) { const t = Math.atan2(w.P.x, w.P.z), r = Math.hypot(w.P.x, w.P.z), k = (2.85 - r) * 3; w.step(Math.cos(t) * 1.4 + Math.sin(t) * k, -Math.sin(t) * 1.4 + Math.cos(t) * k); assert.ok(w.tops.on && Math.abs(w.P.y - .5) < 1e-6, `fell off at ${t.toFixed(2)}`); }
}
{ // a back rest holds whoever walks at it, and a new layout of the street does not drop anybody
  const w = world(box('park-bench-illustrative-front-stretcher-gussets-vc')); w.P.set(0, .6, .05); for (let i = 0; i < 90; i++) w.step(0, i > 20 ? -1.4 : 0); near(w.P.y, .47, 1e-6, 'still on the seat'); assert.ok(w.P.z > -.12);
  w.all[0] = box('park-bench-illustrative-front-stretcher-gussets-vc'); w.all._v++; w.step(); near(w.P.y, .47, .01, 'laid out anew');
}
{ // a jump from standing steps up onto a planter, on the run it is cleared
  for (const run of [false, true]) {
    const b = box('sedge-planter'), w = world(b), { st, P } = w, keys = new Set(['Space']), vel = V(0, 0, run ? -5 : 0); P.z = 1; st.yaw = Math.PI; w.step();
    const inside = q => Math.abs(q.x) < .67 && Math.abs(q.z) < .31 + .06, coll = { push(q, r, y) { if (y < b.top && Math.abs(q.x) < .67 + r && Math.abs(q.z) < .31 + r) q.z = Math.sign(q.z || 1) * (.32 + r); } };
    const cj = { ledgeAt(dx, dz, r, y) { const [c] = w.things.look(), l = ledge(c, { x: P.x, y, z: P.z }, dx, dz, r); return l && { ...l, now(o = {}) { spot(c, l.a, l.s, o); o.y = c.y + c.h; return o; }, stand() { w.tops.put(c, l.a, l.s); } }; } };
    const v = createVault({ st, keys, velVec: vel, coll, G: () => ({ surfaceAt: () => 0, cj }) }); v.step(); st.onGround = false; st.vy = 6.7; P.y = .11; assert.ok(v.step(), 'taken over'); assert.equal(st.seat.doing.do, run ? 'vault' : 'climb_on');
    if (!run) assert.equal(st.seat.doing.arg.low, 1, 'no hands for a planter'); for (let i = 0; i < 200 && v.busy; i++) st.seat(DT); if (run) assert.ok(P.z < -.6 && !inside(P)); else { near(P.y, .36, .001, 'on the soil'); w.step(); assert.ok(w.tops.on); }
  }
}
// a box of the collider as src/civic-props.js makes a piece of garden wall: 3 m along x, 1.5 m high
const wall = (x = 0, z = 0, more = {}) => ({ pts: [x - 1.5, z - .15, x + 1.5, z - .15, x + 1.5, z + .15, x - 1.5, z + .15], x0: x - 1.5, x1: x + 1.5, z0: z - .15, z1: z + .15, top: 1.5, bx: x, wall: 1, ...more });
{ // which boxes of the collider are a place to stand
  const f = boxTop(wall(), () => 0); near(f.h, 1.55, 1e-6, 'coping'); near(f.hl, 1.5, 1e-6, 'length'); assert.ok(f.thin && Math.abs(Math.sin(f.yaw)) > .999, 'lies along x');
  assert.equal(boxTop(wall(), () => 0, [[[.2, 0, .1, 0, 3]]]), null, 'pickets or a gate on it'); assert.ok(boxTop(wall(), () => 0, [[[3.2, 0, 0, 0, 3]]]), 'pickets on the next piece only');
  assert.equal(boxTop(wall(0, 0, { wall: 0 }), () => 0), null, 'any other box'); const deck = { wall: 0, walkableRoof: true, top: .5 };
  near(boxTop(wall(0, 0, deck), () => 0).h, .5, 1e-6, 'a low deck'); assert.equal(boxTop(wall(0, 0, { ...deck, top: 3 }), () => 0), null, 'a roof'); assert.equal(boxTop(wall(0, 0, { ...deck, low: 1 }), () => .1 - .6), null, 'a deck in the air');
  assert.ok(ledge(f, { x: 0, y: 0, z: .8 }, 0, -1, 1.2), 'within reach from the ground'); assert.equal(ledge({ ...f, h: 2.1 }, { x: 0, y: 0, z: .8 }, 0, -1, 1.2), null, 'too high');
}
{ // Tile owners may change without the walker moving. The collider reuses its outer array.
  const C = new ChunkCollider(), P = V(3, 0, 3.8), st = { pos: P, onGround: true };
  const things = createStreetTops({ P, st, coll: () => C });
  const grip = () => things.look(0).find(c => ledge(c, P, 0, -1, 1.2));
  assert.ok(!grip());
  C.setChunk('0,0', [wall(3, 3)]);
  assert.equal(grip()?.z, 3, 'wall streamed in under the same prompt');
  const cached = things.look(0);
  C.setChunk('3,0', [wall(1600, 3)]);
  assert.equal(things.look(0), cached, 'keep local candidates when a distant tile changes');
  C.setChunk('0,0', [wall(3, 3.2)]);
  near(grip()?.z, 3.2, 1e-6, 'wall replaced with the same list length');
  const taken = globalThis.__koopWallsTaken;
  try {
    globalThis.__koopWallsTaken = [[[3, 0, 3.2, 0, 3]], []];
    assert.ok(!grip(), 'a newly fitted fence blocks a saved handhold');
  } finally {
    if (taken === undefined) delete globalThis.__koopWallsTaken;
    else globalThis.__koopWallsTaken = taken;
  }
  assert.ok(grip(), 'the handhold returns when the fence leaves');
  C.setChunk('0,0', null);
  assert.ok(!grip(), 'no grip on an unloaded wall');

  // At 48 boxes the tile bounds are tested before its 32 m grid.
  C.setChunk('0,0', [wall(3, 3), ...Array.from({ length: 47 }, (_, i) => wall(20 + 3*i, 3))]);
  P.z = 6.1;
  assert.ok(!grip(), 'out of reach at first');
  P.z = 3.8;
  assert.ok(grip(), 'reachable within the same 3 m cache window');
}
{ // along two pieces of wall, not quite straight: kept on top; straight across: down
  const st = { mode: 'walk', pos: V(0, 1.6, 0), vy: 0, onGround: true, yaw: 0, camYaw: 0 }, P = st.pos, tops = createStanding({ P, st }), moving = { x: 0, z: 0 }, list = [wall(), wall(3)];
  const things = createStreetTops({ P, st, tops, dt: () => DT, moving, coll: () => ({ propObstacles: null, nearbyProps: () => [], extra: [], _buildingLists: () => [list], _bc: l => l }) });
  const step = (vx, vz) => { moving.x = vx; moving.z = vz; P.x += vx * DT; P.z += vz * DT; st.vy -= 20 * DT; P.y += st.vy * DT; if (P.y <= 0) { P.y = 0; st.vy = 0; st.onGround = true; } tops.begin(); things.step(); tops.end(); };
  for (let i = 0; i < 20; i++) step(0, 0); near(P.y, 1.55, 1e-6, 'on the coping'); for (let i = 0; i < 170; i++) { step(1.36, .35); assert.ok(tops.on && Math.abs(P.y - 1.55) < 1e-6, `fell off at ${P.x}, ${P.z}`); } assert.ok(P.x > 3.5, 'onto the next piece');
  for (let i = 0; i < 70; i++) step(0, 1.4); assert.equal(P.y, 0); assert.ok(!tops.on, 'down again');
}
console.log('street tops ok');
