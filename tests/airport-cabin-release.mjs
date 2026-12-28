import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import * as T from '../src/three-ns.js';
import { decode } from '../public/app-ext/craft-pack.js';
import { parkedJets } from '../public/airports/stands.js';
import { airports, point } from '../public/airports/layout.js';
import { buildAirport } from '../public/airports/render.js';
import { schedule } from '../public/airports/service.js';
import { hubPlan } from '../public/airports/hubs.js';
import { elbow, sill } from '../public/airports/boarding.js';

const saved = globalThis.document;
const shade = () => ({ addColorStop() {} });
globalThis.document = { createElement: () => ({ getContext: () => new Proxy({
  measureText: text => ({ width: text.length * 30 }),
  createLinearGradient: shade, createRadialGradient: shade,
}, { get: (o, k) => k in o ? o[k] : noop }) }) };
const craft = decode(Uint8Array.from(gunzipSync(readFileSync('public/craft/airliner.bin'))));
const noop = () => {};
let ms = Date.UTC(2026, 11, 28, 4, 10);
const clock = { now: () => ms };

function depart(field, t) {
  const scene = new T.Scene();
  const collider = { push: noop, addExtra: noop, removeExtra: noop };
  const model = buildAirport(T, scene, collider, field, clock);
  model.fill(T, craft, parkedJets);
  const stand = model.standsAt.find(s => s.t === t), gate = model.boarding;
  const [x, z] = point(t, stand.d, elbow);
  const pos = new T.Vector3(x, field.y + sill, z);
  const st = { mode: 'walk', pos, camYaw: 0 };
  const step = () => gate.walk(pos, pos.x, pos.z, st, noop, .1);
  const run = schedule(field, t, ms);
  ms = (run.at - 30) * 1000;
  // Start at the cabin door. Leaving the parked aircraft and returning
  // must install working controls on a fresh seat plan.
  gate.board(stand, st);
  step();
  const previous = st.airCabin;
  assert.equal(typeof previous.act, 'function');
  gate.clear();
  gate.board(stand, st);
  step();
  const seats = st.airCabin;
  assert.notEqual(seats, previous);
  assert.equal(typeof seats.act, 'function');
  assert.equal(typeof seats.offer, 'function');
  ms = (run.at + .01) * 1000;
  step();
  assert.equal(st.airRide.seats, seats);
  assert.ok(seats.mine);
  assert.equal(st.airCabin, null);
  const refs = [model.root, stand, gate].map(obj => new WeakRef(obj));
  model.dispose();
  assert.equal(scene.children.length, 0);
  return { refs, st, previous };
}

const active = [];
try {
  for (const field of airports) for (const t of field.terminals) {
    if (!hubPlan(field.code, t.label)) active.push(depart(field, t));
  }
} finally {
  globalThis.document = saved;
}
assert.equal(active.length, 14);

// Optional diagnostic, never rely on GC timing for a pass/fail decision.
// Keep the flights alive while checking reachability of disposed scenes.
if (globalThis.gc) {
  for (let i = 0; i < 4; i++) {
    await new Promise(setImmediate);
    globalThis.gc();
    globalThis.gc();
  }
  const { heapUsed, arrayBuffers } = process.memoryUsage();
  console.log({ heapUsed, arrayBuffers, retained: [0, 1, 2].map(i =>
    active.filter(({ refs }) => refs[i].deref()).length) });
}
for (const { st, previous } of active) {
  for (const plan of [st.airRide.seats, previous]) {
    assert.equal(plan.act, undefined, 'retired boarding action');
    assert.equal(plan.offer, undefined, 'retired seat prompt');
  }
  const plan = st.airRide.seats, selected = plan.mine;
  plan.release();
  assert.ok(plan.choose(selected), 'in-flight seat selection still works');
}
console.log('Released boarding controls across all 14 regional terminals');
