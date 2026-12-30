import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import * as THREE from 'three';
import { beginSite, siteJob } from '../../public/nature/index.js';
import * as retreat from '../../public/retreats/theme.js';
import { createPeople, sitters } from '../../public/retreats/live/people.js';
import { interruptVisitors } from '../../public/lib/visitor.js';
import { seatsOf } from '../../public/retreats/live/seats.js';
import { testEnv } from './countryside.mjs';

const clock = { dayMs: Date.parse('2026-10-14'), hour: 12 };
const env = await testEnv({ THREE, low: true, get dayMs() { return clock.dayMs; }, get hour() { return clock.hour; }, H: () => 5 });
const data = await retreat.load(env);
const visit = p => retreat.sites(data, p.x, p.z, retreat.R + 40, env);
const spring = data.places.all.find(p => p.name === '유성온천');
const bath = visit(spring).find(s => s.piece.role === 'bath');
const cabin = data.places.all.filter(p => p.kind === 'forest').flatMap(visit).find(s => s.piece.role === 'cabin');

function finish(site) {
  const job = siteJob(retreat, site, site.k);
  beginSite(job, env);
  for (const _ of job.gen) { /* finish the placement */ }
  job.out.far.done(site.x, site.z);
  job.out.near.done(site.x, site.z);
  return new WeakRef(job.out);
}

const results = [finish(bath), finish(cabin)];
await setImmediate();
global.gc();
await setImmediate();
global.gc();
for (const ref of results) assert.equal(ref.deref(), undefined, 'a live seat must not retain a finished build');
for (const { piece: { spot } } of [bath, cabin]) assert.deepEqual(spot.point(0, 0), [spot.x, spot.z]);

// At a streaming boundary a cached mesh can be reused without a new
// build. Keep its transform until the job and mesh are both out of range.
const nearby = visit(spring).find(s => s.piece.role === 'bath');
finish(nearby);
const edge = spring.x + spring.wide + retreat.R;
retreat.sites(data, edge + 70, spring.z, retreat.R + 40, env);
assert.equal(visit(spring).find(s => s.piece.role === 'bath').piece, nearby.piece);
retreat.sites(data, edge + 170, spring.z, retreat.R + 40, env);
assert.equal(spring.pieces, null);
for (const p of data.places.all) visit(p);
assert.ok(data.places.all.filter(p => p.pieces).length < 4, 'a national trip releases distant layouts');
retreat.sites(data, 0, 0, retreat.R, env);
assert.equal(data.places.all.filter(p => p.pieces).length, 0);

const providers = [];
const messages = [];
const scene = new THREE.Scene();
const st = { mode: 'walk', pos: new THREE.Vector3(), yaw: 0 };
globalThis.__game = {
  scene, st, toast: msg => messages.push(msg), interact: { register: p => providers.push(p) },
  weather: { liveData: { tempC: -5 } }, heightAt: env.H, surfaceAt: env.H,
};
globalThis.cancelAnimationFrame = () => {};

visit(spring);
const pending = data.pending;
assert.ok(pending);
retreat.away(data);
await pending;
assert.equal(data.live, null, 'no late attachment after exit');

const returned = visit(spring);
const fresh = returned.find(s => s.piece.role === 'bath');
assert.notEqual(fresh.piece, bath.piece, 'the old spring layout was released');
finish(fresh);
const board = returned.find(s => s.piece.role === 'board');
finish(board);
await data.pending;
visit(spring);
assert.ok(data.live.state.rising > 0);
assert.ok(scene.getObjectByName('retreat-air'));
const sign = board.piece.spot;
const read = () => {
  const actions = [];
  providers[0].near(sign.x, sign.z, actions);
  return actions.find(a => a.label === '안내판 읽기').run;
};
st.pos.set(sign.x, sign.y, sign.z);
const stale = read();
interruptVisitors(st);
stale();
assert.equal(messages.length, 0);
const moved = read();
st.pos.x += 5;
moved();
assert.equal(messages.length, 0);
st.pos.x = sign.x;
const other = read();
globalThis.__game.st = { ...st };
other();
assert.equal(messages.length, 0);
globalThis.__game.st = st;
read()();
assert.match(messages.at(-1), /유성온천.*족욕장이 열려/);
const tomorrow = read();
clock.dayMs += 864e5;
tomorrow();
assert.equal(messages.length, 1);
visit(spring);
const seat = seatsOf(fresh.piece)[0];
st.pos.set(seat.x, seat.y, seat.z);
const offers = [];
providers[0].near(seat.x, seat.z, offers);
const soak = offers.find(o => o.label === '발 담그기');
st.pos.x += 3;
soak.run();
assert.ok(!st.seat, 'stepping away invalidates a seat');
st.pos.x = seat.x;
clock.hour = 22;
soak.run();
assert.ok(!st.seat, 'a click after closing time cannot start a ride before the next tick');
clock.hour = 12;
soak.run();
assert.ok(st.seat);
clock.hour = 22;
visit(spring);
st.pos.set(sign.x, sign.y, sign.z);
read()();
assert.match(messages.at(-1), /족욕장이 닫혀/);
assert.equal(st.seat, null, 'the player gets up when the bath closes');
clock.hour = 12;
visit(spring);
st.pos.set(seat.x, seat.y, seat.z);
const next = [];
providers[0].near(seat.x, seat.z, next);
next.find(o => o.label === '발 담그기').run();
assert.ok(st.seat);
st.pos.set(0, 20, 0);
retreat.away(data);
assert.deepEqual(st.pos.toArray(), [0, 20, 0], 'the map destination survives seat cleanup');
assert.equal(st.seat, null);
assert.equal(data.live.state, null);
assert.equal(scene.getObjectByName('retreat-air'), undefined);
assert.equal(data.active.size, 0);
assert.equal(spring.pieces, null);
const again = visit(spring).find(s => s.piece.role === 'bath');
finish(again);
visit(spring);
assert.ok(data.live.state.rising > 0);
assert.equal(providers.length, 1);
st.pos.set(seat.x, seat.y, seat.z);
soak.run();
assert.equal(st.seat, null, 'an offer from a prior visit cannot reactivate');
// Both kinds of invalidation can reuse the exact same state and position.
// Cross the reward threshold with a mismatched identity on the next frame,
// then repeat with the regular area refresh running first.
let effects = 0;
const originalDispatch = globalThis.dispatchEvent;
globalThis.dispatchEvent = e => { if (e.type === 'koop:act') effects++; };
const identity = globalThis.__game.npc = { life: { n: { uuid: 'a' } } };
for (const refresh of [false, true]) {
  for (const interrupt of [() => { identity.life.n.uuid += 'b'; }, () => interruptVisitors(st)]) {
    st.pos.set(seat.x, seat.y, seat.z);
    const actions = [];
    providers[0].near(seat.x, seat.z, actions);
    actions.find(o => o.label === '발 담그기').run();
    assert.equal(st.seat(11), true);
    interrupt();
    const start = st.pos.toArray();
    if (refresh) visit(spring);
    else assert.equal(st.seat(2), false);
    assert.equal(st.seat, null);
    assert.deepEqual(st.pos.toArray(), start, 'no return step for a new character');
    assert.equal(effects, 0, 'no reward for a new character');
  }
}
const normal = [];
providers[0].near(seat.x, seat.z, normal);
normal.find(o => o.label === '발 담그기').run();
assert.equal(st.seat(11), true);
assert.equal(effects, 0);
assert.equal(st.seat(1), true);
assert.equal(st.seat(1), true);
assert.equal(effects, 1, 'a valid stay pays once after twelve seconds');
globalThis.__game.keys = new Set(['KeyW']);
assert.equal(st.seat(.1), false);
assert.equal(st.seat, null);
if (originalDispatch === undefined) delete globalThis.dispatchEvent;
else globalThis.dispatchEvent = originalDispatch;
retreat.away(data);
assert.equal(providers[0].active, null);

// Closing time may arrive while a visitor model is loading.
let release, left = 0;
const guests = createPeople({ person: () => new Promise(resolve => { release = resolve; }) });
const now = { hour: 12, day: 3 };
const piece = again.piece;
const [guest] = sitters([piece], now.hour, now.day);
guests.tick([piece], piece.x, piece.z, now, false, () => true);
assert.equal(release, undefined, 'do not load a visitor on an occupied seat');
guests.tick([piece], piece.x, piece.z, now, false);
assert.ok(guests.taken(guest.seat), 'a pending visitor reserves the seat');
piece.state = 'dark';
guests.tick([piece], piece.x, piece.z, now, false);
release({ pose: {}, leave() { left++; } });
await setImmediate();
assert.equal(guests.here.size, 0);
assert.equal(left, 1);
assert.equal(guests.taken(guest.seat), false);
guests.dispose();
