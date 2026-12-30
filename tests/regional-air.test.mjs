import assert from 'node:assert/strict';
import test from 'node:test';
import { visit } from './helpers/east-world.mjs';
import { interruptVisitors } from '../public/lib/visitor.js';
import * as para from '../public/visit/east/para/index.js';
import { HOME, SITES } from '../public/visit/east/para/plan.js';
import { createLine, createRide } from '../public/visit/east/zip/plan.js';

async function paid(t) {
  const previous = globalThis.__game;
  const w = await visit('para', async () => para, ...SITES[HOME].launch);
  t.after(() => { w.P.dispose(); globalThis.__game = previous; });
  w.set(2026, 10, 12, 12).run(2);
  const { board, go } = w.P.spot;
  w.go(board.x, board.z);
  await w.P.pay();
  w.go(go.x, go.z);
  return w;
}

test('a saved takeoff cannot spend a pass away from the launch', async t => {
  const w = await paid(t), pass = w.K.kept.paid;
  assert.ok(pass);
  w.pos.x += 9;
  w.P.takeOff();
  assert.equal(w.P.flight, null);
  assert.equal(w.K.kept.paid, pass);
  w.pos.x -= 9;
  w.P.takeOff();
  assert.ok(w.P.flight);
});

test('a subway round trip interrupts the wing even at the same position', async t => {
  const w = await paid(t);
  w.P.takeOff();
  const st = w.G.st;
  st.seat(.05);
  const saved = st.pos.clone();
  interruptVisitors(st);
  st.seat(.05);
  assert.equal(st.seat, null);
  assert.equal(w.P.flight, null);
  assert.deepEqual(st.pos, saved);
  assert.equal(w.K.kept.flights, undefined);
});

test('flight time follows slow frames and stops at the actual touchdown', async t => {
  const w = await paid(t);
  w.P.takeOff();
  const f = w.P.flight, st = w.G.st;
  st.seat(.1);
  assert.equal(f.t, .1);
  for (let i = 0; st.seat && i < 3000; i++) st.seat(.1);
  assert.ok(f.landed);
  assert.equal(st.seat, null);
  assert.equal(st.pos.x, f.x);
  assert.equal(st.pos.z, f.z);
  assert.equal(w.K.kept.flights, 1);
});

test('pulley distance matches the arc length throughout braking and at either end', () => {
  for (const sag of [0, 2, 27.6, 77]) {
    const line = createLine(0, 606, 0, 985, 298, 0, sag);
    assert.equal(line.left(0), line.L);
    assert.equal(line.left(1), 0);
    for (const t of [0, .3, .75, .97, .999999999]) {
      const dt = (1 - t) / 8192;
      let distance = 0;
      for (let i = 0; i < 8192; i++) distance += dt * line.ds(t + (i + .5) * dt);
      assert.ok(Math.abs(line.left(t) - distance) < 1e-6);
    }
    const ride = createRide(() => line);
    for (let i = 0; !ride.done && i < 6000; i++) ride.step(.05);
    assert.ok(ride.done);
    assert.ok(Math.abs(ride.gone - line.L) < 1);
  }
});
