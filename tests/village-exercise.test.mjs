import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import * as THREE from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { beginSite, siteJob } from '../public/nature/index.js';
import { appendSite, naturePool } from '../public/nature/kit.js';
import { decodeVillages } from '../public/countryside/village-format.js';
import { customsOf } from '../public/countryside/village/customs.js';
import { guess, findPlace, layCommon } from '../public/countryside/village/plan.js';
import { bindGyms, exercise } from '../public/countryside/village/leisure.js';
import { createHands, GYM, spotOf } from '../public/interact/hands.js';
import { GESTURES } from '../public/people/gestures.js';
import '../public/people/contact-moves.js';

const land = { H: () => 12, free: () => true, cover: () => 11, road: () => ({ way: { pts: [[-1, 0], [1, 0]] } }) };
const point = (m, side, depth) => new THREE.Vector3(m.x + side * m.c + depth * m.s, m.y, m.z - side * m.s + depth * m.c);
const finish = it => { let r; do r = it.next(); while (!r.done); return r.value; };

// Use the regular generator and colliders. Capture the actual rails, so
// these tests also catch a future change to the shape or orientation.
function build(p, env = land, bars) {
  const job = siteJob({ build: (s, env, out) => exercise(env, out, s) }, p, 'village:c0');
  beginSite(job, env);
  const { near, far, coll } = job.out;
  if (bars) {
    const { bar, at } = near;
    let current;
    near.at = (...args) => { current = []; bars.set(args[0], current); return at(...args); };
    near.bar = (a, b, ...rest) => { current.push([a, b]); return bar(a, b, ...rest); };
  }
  finish(job.gen);
  return { near: near.done(p.x, p.z), far: far.done(p.x, p.z), coll, R: 240, F: 45 };
}

function fixture(t) {
  const old = globalThis.__game;
  const st = { mode: 'walk', pos: new THREE.Vector3(), onGround: true, walkPhase: 0, yaw: 0 };
  const providers = [], interact = { register: p => providers.push(p) };
  globalThis.__game = { st, interact };
  t.after(() => { globalThis.__game = old; });
  function approach(m, side = 0, depth = 1, y = m.y) {
    st.pos.copy(point(m, side, depth));
    st.pos.y = y;
    const out = [];
    for (const p of providers) p.near(st.pos.x, st.pos.z, out);
    return out;
  }
  return { st, interact, providers, approach };
}

function equipment(yaw, bars) {
  for (let x = 0; x < 20; x++) {
    const p = { x, z: 1000, yaw };
    const b = build(p, land, bars);
    if (b.near.gym) return { p, b, m: b.near.gym };
  }
  assert.fail('missing twister fixture');
}

test('no action before placement, after removal or when the phone drops the detail mesh', t => {
  const { interact, approach, providers, st } = fixture(t);
  const pool = naturePool(THREE, new THREE.Scene());
  const { p, b, m } = equipment(.72);
  const parts = [];
  appendSite(parts, [], 'village:c0', b, 0, true);
  pool.show(parts, b.far.n);
  bindGyms(pool.gyms, interact);
  assert.equal(providers.length, 0);
  pool.show(parts);
  bindGyms(pool.gyms);
  assert.equal(providers.length, 0);
  bindGyms(pool.gyms, interact);
  bindGyms(pool.gyms, interact);
  assert.equal(providers.length, 1);
  assert.equal(approach(m).length, 1);
  for (const args of [[0, -1], [.8, .9], [0, 1.61], [0, .9, m.y + 2]]) assert.equal(approach(m, ...args).length, 0);
  st.bike = true;
  assert.equal(approach(m).length, 0);
  st.bike = false;
  pool.show([]);
  assert.equal(approach(m).length, 0);
  pool.show(parts);
  pool.dispose();
  assert.equal(approach(m).length, 0);
  const slope = build(p, { H: (x, z) => z * .3 });
  assert.equal(slope.near.gym, undefined);
});

test('hands meet both model rails, hips turn over the disc and a movement key releases the player', async t => {
  const { interact, approach, st } = fixture(t);
  const keys = new Set(), hands = createHands({ st, keys, velVec: new THREE.Vector3() });
  for (const yaw of [0, .85, Math.PI, 5.5]) {
    const bars = new Map(), { m } = equipment(yaw, bars);
    bindGyms([m], interact);
    const [c] = approach(m, .25, 1.2);
    assert.equal(c.kind, 'gym');
    const profile = GYM[c.model], shapes = bars.get(m.x);
    const rail = shapes.filter(([a, b]) => a[1] === 1.2 && b[1] === 1.2 && Math.hypot(a[0], a[2]) > .2);
    const disc = shapes.find(([a]) => a[2] === .5 && a[1] === .1);
    assert.deepEqual(disc[1], [profile.stand[0], profile.lift, profile.stand[1]]);
    const points = {};
    for (const side of ['L', 'R']) {
      assert.ok(rail.some(([a, b]) => a.every((v, i) => Math.abs((v + b[i]) / 2 - profile[side][i]) < 1e-9)));
      points[side] = spotOf(c, profile[side]);
    }
    const stand = spotOf(c, [0, 0, .5]);
    const done = hands.do(profile.do, points.L, { stand, points, facing: yaw + profile.turn, own: true,
      arg: { lift: profile.lift, k: 1 }, reach: .5, back: .3, hold: profile.seconds });
    for (let frame = 0; frame < 150; frame++) st.seat(1 / 60);
    const pose = st.seat.doing;
    assert.equal(pose.do, 'waist');
    assert.ok(st.pos.distanceTo(point(m, 0, .5)) < .051);
    assert.ok(Math.cos(st.yaw - yaw) < -.999);
    const swings = [];
    const actor = { arg: { ...pose.arg, ...pose.at }, spine() {}, knee() {},
      tilt(_, rotation, z, lift) { swings.push(rotation); assert.equal(lift, .16); },
      hand(side, target) { assert.deepEqual(target.point, points[side]); } };
    for (const t of [.5, 1.5]) GESTURES.waist.run(actor, t);
    assert.ok(swings[0] > .6 && swings[1] < -.6);
    if (yaw) keys.add('KeyW');
    for (let frame = 0; frame < 500 && st.seat; frame++) st.seat(1 / 60);
    assert.equal(st.seat, null);
    assert.equal(await done, true);
    keys.clear();
  }
});

test('published village layouts on level land leave room to reach and step off the front disc', t => {
  const dir = new URL('../public/data/country/', import.meta.url);
  const { towns } = JSON.parse(readFileSync(new URL('index.json', dir)));
  const { interact, approach } = fixture(t);
  const collider = new ChunkCollider(), names = new Set(), provinces = new Set();
  let pairs = 0, machines = 0;
  for (const file of readdirSync(dir)) {
    const match = /^v_(-?\d+)_(-?\d+)\.bin$/.exec(file);
    if (!match) continue;
    for (const v of decodeVillages(+match[1], +match[2], readFileSync(new URL(file, dir)))) {
      const name = towns[v.town], [sido, county, town] = name.split('|');
      const customs = customsOf(v, { sido, county, town });
      if (!customs.hall.includes('exercise')) continue;
      const place = finish(findPlace(v, guess(v, customs), land));
      const p = place && layCommon(place, v, customs).find(p => p.kind === 'exercise');
      if (!p) continue;
      pairs++;
      const b = build(p), m = b.near.gym;
      if (!m) continue;
      machines++;
      names.add(name);
      provinces.add(sido);
      bindGyms([m], interact);
      assert.equal(approach(m).length, 1);
      collider.extra = b.coll;
      for (const z of [.5, .7, 1, 1.5]) assert.equal(collider.push(point(m, 0, z), .35, m.y + .5), null, name);
      assert.ok(collider.push(point(m, 0, .16), .35, m.y + .5), name);
    }
  }
  t.diagnostic(JSON.stringify({ pairs, machines, names: names.size, provinces: provinces.size }));
  assert.ok(names.size >= 1000 && provinces.size === 16);
});
