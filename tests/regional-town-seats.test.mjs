import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ChunkCollider } from '../src/streamer.js';
import * as town from '../public/countryside/town/index.js';
import { createPlaces } from '../public/countryside/town/places.js';
import { beginSite, publishSite, siteJob, unpublishSite } from '../public/nature/index.js';

const rows = JSON.parse(readFileSync(new URL('../public/data/country/towns.json', import.meta.url))).towns;
const rests = createPlaces(rows).near(0, 0, 9e5).filter(p => p.role === 'rest');
const opening = { day: 43, hour: 12, weekday: 3, H: () => 21, free: () => true };
const local = (b, a, v) => ({ x: b.x + a * b.c + v * b.s, z: b.z - a * b.s + v * b.c });
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' vs ' + b);

function world(t) {
  const old = globalThis.__game;
  const game = globalThis.__game = { st: { pos: { y: 21 } } };
  t.after(() => { globalThis.__game = old; });
  const providers = [];
  const interact = { register: p => providers.push(p) };
  function scan({ x, z }) {
    const out = [];
    for (const p of providers) p.near(x, z, out);
    return out;
  }
  return { game, providers, interact, scan };
}

function visit(base, place, overrides = {}) {
  // The country loader inherits the live nature environment.
  const env = Object.assign(Object.create(base), opening, overrides);
  const copy = { ...place, stamp: null, grid: null };
  const places = { near: () => [copy] };
  const tick = () => town.sites(places, copy.x, copy.z, 210, env);
  const [site] = tick();
  const job = siteJob(town, site, 'town:' + site.k);
  beginSite(job, env);
  function finish() {
    while (!job.gen.next().done) {}
    publishSite(base, job.k, job.out);
    tick();
  }
  return { job, tick, finish, drop: () => unpublishSite(base, job.k) };
}

test('late service, repeated scans, replacement scene and mountain marker lifetime', t => {
  const { game, providers, interact, scan } = world(t);
  const base = {};
  const place = rests[0];
  const marker = { stone: 'peak', x: place.x, z: place.z };
  publishSite(base, 'peak', { marker });
  const v = visit(base, place);
  v.finish();
  assert.equal(providers.length, 0);
  game.interact = interact;
  v.tick();
  v.tick();
  assert.equal(providers.length, 1);
  assert.equal(scan(place).length, 1);
  // A shelter can also publish a rest marker for nearby town boards.
  // It shares the site lifetime with its bench, never the mountain's.
  const expected = new Map([['peak', marker]]);
  if (v.job.out.marker) {
    assert.equal(v.job.out.marker.kind, 'rest');
    expected.set(v.job.k, v.job.out.marker);
  }
  assert.deepEqual(base.markers, expected);
  v.drop();
  assert.deepEqual(scan(place), []);
  assert.deepEqual([...base.markers.keys()], ['peak']);
  assert.equal(base.markers.get('peak'), marker);
  unpublishSite(base, 'peak');
  assert.equal(base.markers.size, 0);
  const next = visit({}, rests.at(-1));
  next.finish();
  assert.equal(providers.length, 1);
  assert.equal(scan(rests.at(-1)).length, 1);
  assert.deepEqual(scan(place), []);
  next.drop();
  assert.deepEqual(scan(rests.at(-1)), []);
});

test('a seat belongs to one finished shelter and one visitor', t => {
  const { game, interact, scan } = world(t);
  game.interact = interact;
  const place = rests[0], base = {};
  const first = visit(base, place);
  first.finish();
  const [old] = scan(place);
  assert(old.seatReady(false));
  assert(old.seatReady(true));
  first.drop();
  assert(!old.seatReady(true), 'a removed bench cannot hold a seated visitor');

  const rebuilt = visit(base, place);
  rebuilt.finish();
  assert.equal(rebuilt.job.k, first.job.k);
  assert(!old.seatReady(false), 'a prompt must not follow a replacement at the same coordinates');
  const [beforeTrip] = scan(place);
  game.st.tpFrom = {};
  assert(!beforeTrip.seatReady(false));
  const [beforeScene] = scan(place);
  assert(beforeScene.seatReady(true));

  const replacement = visit({}, place);
  replacement.finish();
  assert(!beforeScene.seatReady(true), 'the interaction service now belongs to the next scene');
  rebuilt.drop();
  assert(scan(place)[0].seatReady(false), 'late cleanup of the old world must not clear the current seat');
  replacement.drop();
});

test('blocked, steep or unfinished shelters never offer a seat', t => {
  const { game, providers, interact } = world(t);
  game.interact = interact;
  const base = {};
  visit(base, rests[0], { free: () => false }).finish();
  visit(base, rests[0], { H: x => x }).finish();
  const pending = visit(base, rests[0]);
  while (!pending.job.gen.next().done && !pending.job.out.bench) {}
  assert.ok(pending.job.out.bench);
  pending.tick();
  assert.equal(base.townBenches, undefined);
  assert.equal(providers.length, 0);
  pending.finish();
  assert.equal(providers.length, 1);
});

test('approach from the front and on the same level, between the two posts', t => {
  const { game, interact, scan } = world(t);
  game.interact = interact;
  const v = visit({}, rests.find(p => p.yaw === 0));
  v.finish();
  const b = v.job.out.bench;
  assert.deepEqual(scan(local(b, 0, -.9)), []);
  assert.deepEqual(scan(local(b, .9, .7)), []);
  assert.deepEqual(scan(local(b, .55, 1.52)), []);
  assert.equal(scan(local(b, .55, 1.50)).length, 1);
  game.st.pos.y += 2;
  assert.deepEqual(scan(local(b, .55, .8)), []);
});

test('real town placements on level ground face the road and stand clear of solid geometry', t => {
  const { game, interact, scan } = world(t);
  game.interact = interact;
  const towns = new Set(), collider = new ChunkCollider(), base = {};
  for (const place of rests) {
    const v = visit(base, place);
    v.finish();
    const b = v.job.out.bench;
    assert.ok(b);
    assert.equal(b.yaw, place.yaw);
    towns.add([place.sido, place.county, place.town].join('|'));
    collider.extra = v.job.out.coll;
    for (const side of [-.55, .55]) {
      const approach = local(b, side, .9);
      const choices = scan(approach);
      assert.equal(choices.length, 1);
      const [seat] = choices;
      assert.equal(seat.kind, 'seat');
      assert.equal(seat.seatHeight, .46);
      assert.equal(seat.yaw, place.yaw);
      assert.equal(seat.y, 21);
      close(seat.d, Math.hypot(approach.x - seat.x, approach.z - seat.z));
      close(seat.x, local(b, side, -.14).x);
      close(seat.z, local(b, side, -.14).z);
      // city-interact.lower and walking.js, including national Float32 precision.
      const stand = { x: seat.x + Math.sin(seat.yaw) * .34, z: seat.z + Math.cos(seat.yaw) * .34 };
      assert.equal(collider.push(stand, .35, seat.y + .5), null);
      assert.ok(collider.push(local(b, side, -.56), .35, seat.y + .5), 'windbreak still blocks foot traffic');
    }
    v.drop();
    assert.equal(base.townBenches.size, 0);
  }
  assert.ok(towns.size > 1000 && rests.length > 2000);
  t.diagnostic(towns.size + ' towns, ' + rests.length + ' level-ground shelters');
});
