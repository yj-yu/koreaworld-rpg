import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { O } from '../scripts/lib/korea-cells.mjs';
import { journeySession } from '../public/journey/regional/session.js';
import { areas } from '../public/journey/trails/cycle-roads/areas.js';
import { decode } from '../public/journey/trails/cycle-roads/catalog.js';
import { check, select, mark, current, save, clear } from '../public/journey/trails/cycle-roads/visits.js';

const area = areas.find(([name]) => name === '강원 영월군');
const [road, next] = decode(JSON.parse(readFileSync(area[4])), area);

function fixture() {
  const st = { pos: { ...road.end }, mode: 'walk', onGround: true };
  const game = { st, manifest: { origin: O }, traffic: {} };
  const log = { actor: 'visitor', attempts: [], pins: [], closes: 0, writable: true };
  const session = journeySession({
    G: game, actor: () => log.actor, t: value => value,
    setNav: pin => log.pins.push(pin), close: () => { log.closes++; },
    record: (...args) => { log.attempts.push(args); return log.writable; },
  });
  return { st, game, log, session, ctx: session.context() };
}

test('pin an individual point, reopen the handset, and complete in reverse order exactly once', () => {
  const { ctx, st, session, log } = fixture();
  const state = select(ctx, road);
  assert.ok(check(ctx, state, 'end'));
  assert.ok(!check(ctx, state, 'end'));
  assert.ok(!save(ctx, state));
  assert.ok(!mark(ctx, road, 'middle'));
  assert.ok(mark(ctx, road, 'start'));
  assert.equal(log.closes, 1);
  const [pin] = log.pins;
  assert.ok(Math.hypot(pin.x - road.start.x, pin.z - road.start.z) < 1e-6);
  assert.match(pin.name, /기점$/);
  const reopened = session.context();
  assert.equal(current(reopened), state);
  st.bike = true;
  st.pos = pin;
  assert.ok(check(reopened, state, 'start'));
  assert.ok(state.saved);
  assert.ok(!save(ctx, state));
  assert.equal(log.attempts.length, 1);
  assert.deepEqual(log.attempts[0].slice(0, 3), ['visitor', 'trails', road.area + ' / ' + road.name + ' / 두 지점 방문']);
});

test('no distance credit from cars, buses, swimming, airborne characters or the other endpoint', () => {
  const { ctx, st, game } = fixture();
  const state = select(ctx, road);
  for (const patch of [{ mode: 'drive' }, { busRide: {} }, { metro: {} }, { swimP: { on: true } },
    { boatRide: true }, { airRide: true }, { onGround: false }, { pos: null }]) {
    game.st = { ...st, ...patch };
    assert.equal(check(ctx, state, 'end'), false);
  }
  game.st = st;
  game.traffic.busTrip = {};
  assert.equal(check(ctx, state, 'end'), false);
  game.traffic.busTrip = null;
  assert.equal(check(ctx, state, 'start'), false);
  assert.equal(check(ctx, state, 'saved'), false);
  st.pos.x += 80.01;
  assert.equal(check(ctx, state, 'end'), false);
  st.pos.x = road.end.x + 80;
  assert.equal(check(ctx, state, 'end'), true);
});

test('save retry preserves two confirmations until acknowledged', () => {
  const { ctx, st, log } = fixture();
  const state = select(ctx, road);
  log.writable = false;
  st.pos = road.start;
  assert.ok(check(ctx, state, 'start'));
  st.pos = road.end;
  assert.ok(check(ctx, state, 'end'));
  assert.equal(state.saved, false);
  log.writable = true;
  assert.ok(save(ctx, state));
  assert.equal(log.attempts.length, 2);
  assert.ok(!save(ctx, state));
  clear(ctx, state);
  assert.equal(current(ctx), null);
});

test('switching routes, characters or sessions invalidates stale actions', () => {
  const { ctx, log, session } = fixture();
  const first = select(ctx, road);
  const second = select(ctx, next);
  clear(ctx, first);
  assert.equal(current(ctx), second);
  assert.ok(!check(ctx, first, 'end'));
  log.actor = 'another';
  assert.equal(current(ctx), null);
  log.actor = 'visitor';
  assert.equal(current(ctx), null);
  const selected = select(ctx, road);
  session.reset();
  assert.ok(!mark(ctx, road, 'end'));
  assert.ok(!check(ctx, selected, 'end'));
  assert.equal(select(ctx, next), null);
  assert.deepEqual(log.pins, []);
  assert.deepEqual(log.attempts, []);
});
