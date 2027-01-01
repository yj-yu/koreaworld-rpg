import assert from 'node:assert/strict';
import test from 'node:test';
import { visit } from './helpers/east-world.mjs';
import { EAST } from '../public/visit/east/list.js';
import * as R from '../public/visit/east/surf/plan.js';
import { createJump, JUMPS } from '../public/visit/east/dive/plan.js';

async function start(t, name) {
  const [, lat, lon, , load] = EAST.find(e => e[0] === name);
  const previous = globalThis.__game;
  const w = await visit(name, load, lat, lon);
  t.after(() => { w.P.dispose(); globalThis.__game = previous; });
  w.set(2026, 10, 10, 13);
  return w;
}

test('Jukdo waits for coastal land cover and recovers in place', async t => {
  const w = await start(t, 'surf');
  const cover = w.G.coverAt;
  w.G.coverAt = () => 0;
  w.run(2);
  assert.equal(w.shown.size, 0);
  assert.equal(w.offers().length, 0);
  w.G.coverAt = cover;
  w.run(8);
  assert.ok(w.P.spot && w.P.sea);
  assert.equal(w.shown.size, 1);
});

test('Jukdo checks current swell before charging and keeps an active ride intact', async t => {
  const w = await start(t, 'surf');
  w.G.weather.liveData = { live: true, waveM: 1 };
  w.run(8);
  w.go(w.P.spot.x, w.P.spot.z);
  const money = w.won, mesh = w.mesh(), pay = w.K.pay;
  w.K.pay = async (price, valid) => {
    await Promise.resolve();
    return valid() && pay(price);
  };
  const pending = w.P.rent();
  w.G.weather.liveData.waveM = R.BIG + 1;
  await pending;
  assert.equal(w.won, money);
  w.run(1);
  assert.equal(w.P.sea.H, R.BIG + 1);
  w.G.weather.liveData.waveM = 1;
  w.run(1);
  await w.P.rent();
  assert.equal(w.won, money - R.RENT);
  w.go(...w.P.world(-3, 0));
  w.P.enter();
  assert.ok(w.P.me);
  const ridden = w.P.sea;
  w.G.weather.liveData.waveM = 1.7;
  w.run(1);
  assert.equal(w.P.sea, ridden);
  w.P.ride.stop();
  w.run(1);
  assert.equal(w.P.sea.H, 1.7);
  w.G.weather.liveData.live = false;
  w.set(2026, 10, 11, 13).run(1);
  assert.equal(w.P.sea.H, R.swell(10, w.P.day.n));
  assert.equal(w.mesh(), mesh);
});

test('Chungju checks current rain before takeoff without consuming the reservation', async t => {
  const w = await start(t, 'dive');
  w.run(8);
  const { board, plane } = w.P.spot;
  w.go(board.x, board.z);
  await w.P.pay(JUMPS[0]);
  const reservation = w.K.kept.paid;
  assert.ok(reservation);
  w.go(plane.x, plane.z);
  w.G.weather.mode = 'rain';
  w.P.boardPlane();
  assert.equal(w.K.kept.paid, reservation);
  assert.equal(w.P.jump, null);
  w.G.weather.mode = 'clear';
  w.P.boardPlane();
  assert.ok(w.P.jump);
  assert.equal(w.K.kept.paid, null);
});

test('both accelerated climbs sample the visible aircraft position once per frame', () => {
  for (const { alt } of JUMPS) {
    let calls = 0;
    const elevation = (x, z) => 200 + Math.sin(x / 150) * 4 + Math.cos(z / 80);
    const jump = createJump(0, 0, (x, z) => { calls++; return elevation(x, z); }, alt);
    for (let i = 0; i < 3000 && jump.phase === 'climb'; i++) {
      calls = 0;
      jump.step(.05, 0, 0, true);
      assert.equal(calls, 1);
      assert.equal(jump.agl, jump.y - elevation(jump.x, jump.z));
    }
    assert.equal(jump.phase, 'fall');
    assert.equal(jump.top, jump.y);
  }
});
