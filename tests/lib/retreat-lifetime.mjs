import assert from 'node:assert/strict';
import { setImmediate } from 'node:timers/promises';
import * as THREE from 'three';
import { beginSite, siteJob } from '../../public/nature/index.js';
import * as retreat from '../../public/retreats/theme.js';
import { seatsOf } from '../../public/retreats/live/seats.js';
import { testEnv } from './countryside.mjs';

const env = await testEnv({ THREE, low: true, hour: 12, H: () => 5 });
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

const providers = [];
const scene = new THREE.Scene();
const st = { mode: 'walk', pos: new THREE.Vector3(), yaw: 0 };
globalThis.__game = {
  scene, st, interact: { register: p => providers.push(p) },
  weather: { liveData: { tempC: -5 } }, heightAt: env.H, surfaceAt: env.H,
};
globalThis.cancelAnimationFrame = () => {};

visit(spring);
const pending = data.pending;
assert.ok(pending);
retreat.away(data);
await pending;
assert.equal(data.live, null, 'no late attachment after exit');

visit(spring);
await data.pending;
visit(spring);
assert.ok(data.live.state.rising > 0);
assert.ok(scene.getObjectByName('retreat-air'));
const seat = seatsOf(bath.piece)[0];
st.pos.set(seat.x, seat.y, seat.z);
const offers = [];
providers[0].near(seat.x, seat.z, offers);
offers.find(o => o.label === '발 담그기').run();
assert.ok(st.seat);
st.pos.set(0, 20, 0);
retreat.away(data);
assert.deepEqual(st.pos.toArray(), [0, 20, 0], 'the map destination survives seat cleanup');
assert.equal(st.seat, null);
assert.equal(data.live.state, null);
assert.equal(scene.getObjectByName('retreat-air'), undefined);
visit(spring);
assert.ok(data.live.state.rising > 0);
assert.equal(providers.length, 1);
retreat.away(data);
assert.equal(providers[0].active, null);
