// People in the playgrounds, gardens, dog parks, parks and at the viewpoints outside Seoul, on all rows of the map's data: everybody at the thing they came for, at the height of
// the seat or floor that the module builds there, inside the place, not in one another and not in what stands round them.
import assert from 'node:assert/strict';
import { clockOf } from '../public/countryside/people/calendar.js';
import { inDogParks } from '../public/countryside/people/crews/visitors/dogparks.js';
import { inGardens } from '../public/countryside/people/crews/visitors/gardens.js';
import { inParks } from '../public/countryside/people/crews/visitors/parks.js';
import { within } from '../public/countryside/people/crews/visitors/place.js';
import { inPlaygrounds } from '../public/countryside/people/crews/visitors/playgrounds.js';
import { atThings } from '../public/countryside/people/crews/visitors/standing.js';
import { parkHerds } from '../public/countryside/animals/dogparks.js';
import { SITS } from '../public/countryside/people/visitors/poses.js';
import * as playgrounds from '../public/grounds/playgrounds/theme.js';
import { store as playStore } from '../public/grounds/playgrounds/real.js';
import * as plots from '../public/grounds/plots/theme.js';
import { store as plotStore } from '../public/grounds/plots/real.js';
import * as points from '../public/grounds/points/theme.js';
import { store as pointStore } from '../public/grounds/points/real.js';
import * as standing from '../public/grounds/standing/theme.js';
import { store as standStore } from '../public/grounds/standing/real.js';
import * as training from '../public/grounds/training/theme.js';
import { clearWay, meetingAt } from '../public/grounds/training/meeting.js';
import { store as trainStore } from '../public/grounds/training/real.js';
import { world } from './lib/country-people.mjs';
import { apart, dayOut, everywhere, outside, rolling, settle, solidsOf, sunOf, tilesOf } from './lib/grounds-people.mjs';

const { abs, hypot, max } = Math;
const on = (plan, clock) => plan.state(clock, sunOf(clock));
const ON_PIECES = new Set(['swinger', 'pushing', 'seesawer', 'toddler', 'hanger', 'topkid', 'playkid', 'slider', 'digger']);
const count = {};
const tell = members => { for (const a of members) count[a.role] = (count[a.role] || 0) + 1; };
/** Every n-th crew is held against the shapes the module builds round it */
const samples = n => { let k = 0; return () => k++ % n === 0; };

{
  const { env, clock } = await dayOut('2027-05-08', 15.5);
  const look = samples(140);
  let [plans, out] = [0, 0];
  await everywhere('playgrounds', playStore, inPlaygrounds, list => {
    plans += list.length;
    for (const p of list) {
      if (!on(p, clock)) continue;
      out++;
      const members = settle(p, env, clock);
      tell(members);
      assert(members.length >= 1 && members.length <= 13, `${p.key}: ${members.length}`);
      const play = playStore.near(p.x, p.z, 0).find(q => q.x === p.x && q.z === p.z);
      const [c, s] = [Math.cos(play.yaw), Math.sin(play.yaw)];
      for (const a of members) {
        const [x, z] = [a.x - play.x, a.z - play.z];
        assert(within(play.local, c * x - s * z, s * x + c * z), `${a.role} is outside of ${p.key}`);
        const h = a.y - env.H(a.x, a.z);
        assert(h > -.3 && h < (a.role === 'playkid' ? 2.2 : 1.6), `${a.role} ${h.toFixed(2)} m up`);
      }
      // each swing that moves is taken out of the module's own, and comes back when they have gone
      const moving = Object.values(play.riding).reduce((n, m) => n + (m & 1) + (m >> 1), 0);
      assert.equal(moving, members.filter(a => a.role === 'swinger').length);
      if (moving) {
        const seats = playgrounds.sites(null, p.x, p.z, 60).filter(q => q.play === play && q.kind === 'swings');
        assert.equal(seats.reduce((n, q) => n + (q.version & 1) + (q.version >> 1), 0), moving);
      }
      apart(members.filter(a => a.role !== 'pushing' && a.role !== 'runner'), .5);
      if (look()) outside(members.filter(a => !ON_PIECES.has(a.role)), solidsOf(playgrounds, playgrounds.sites(null, p.x, p.z, 80).filter(q => q.play === play && q.kind !== 'surface'), env));
      p.left();
      assert(!play.riding);
    }
  });
  assert(plans > 7000 && out > .4 * plans && out < .65 * plans, `${out} of ${plans} playgrounds`);
}
{
  for (const [when, hour, wanted] of [['2027-05-22', 9.5, ['weeder', 'waterer', 'binder', 'plucker', 'seatedGranny']], ['2027-11-20', 10, ['puller']], ['2027-08-28', 8, ['picker', 'waterer', 'plucker']], ['2027-03-27', 10, ['hoer']]]) {
    const { env, clock } = await dayOut(when, hour);
    const look = samples(400);
    const seen = new Set();
    let [beds, out] = [0, 0];
    await everywhere('plots', plotStore, inGardens, list => {
      for (const p of list) {
        const site = p.key.startsWith('plot:beds');
        if (site) beds++;
        if (!on(p, clock)) continue;
        if (site) out++;
        const members = settle(p, env, clock);
        tell(members);
        for (const a of members) {
          seen.add(a.role);
          assert(hypot(a.x - p.x, a.z - p.z) < p.r + 1, `${a.role} beside ${p.key}`);
          const h = a.y - env.H(a.x, a.z);
          assert(a.role.startsWith('seated') ? abs(h) < .3 : h >= 0 && h < .1, `${a.role} ${h.toFixed(2)} m up`);
        }
        apart(members, .4);
        if (look()) outside(members, solidsOf(plots, plotStore.near(p.x, p.z, 8), env));
      }
    });
    for (const role of wanted) assert(seen.has(role), `${when}: no ${role}`);
    assert(out < .2 * beds, `${out} of ${beds} patches`);
  }
}
{
  const { env, clock } = await dayOut('2027-05-08', 17);
  let [groups, dogs, small] = [0, 0, 0];
  await everywhere('training', trainStore, inDogParks, (list, [x, z]) => {
    for (const p of list) {
      if (!on(p, clock)) continue;
      const members = settle(p, env, clock);
      tell(members);
      apart(members);
      const things = trainStore.near(p.x, p.z, 45);
      outside(members, solidsOf(training, things.filter(t => hypot(t.x - p.x, t.z - p.z) < 30 && t.kind !== 'fence'), env));
      if (!p.key.startsWith('dogpark')) continue;
      const lock = things.find(t => p.key.endsWith(t.k));
      if (!meetingAt(lock)) continue;
      groups++;
      assert(members.some(a => a.role === 'owner'));
      const [mx, mz] = ['x', 'z'].map(k => members.reduce((s, a) => s + a[k], 0) / members.length);
      // from the lock to the group there is a way without a fence
      assert(clearWay(things, [lock.x - 1.9 * Math.sin(lock.yaw), lock.z - 1.9 * Math.cos(lock.yaw)], [mx, mz]));
      const herd = parkHerds(lock.x, lock.z, 1).find(h => h.key.endsWith(lock.k));
      const state = herd.state(clock.day, clock.hour, sunOf(clock));
      assert(state, 'the dogs are there with their owners');
      const pack = [];
      for (const _ of herd.place(state, a => pack.push(a), env)) { /* small steps */ }
      dogs += pack.length;
      small += pack.filter(a => a.size < .7).length;
      for (const a of pack) assert(hypot(a.x - mx, a.z - mz) > 1.4 && hypot(a.x - mx, a.z - mz) < 10 && clearWay(things, [mx, mz], [a.x, a.z]), 'a dog runs off');
    }
  });
  assert(groups >= 25 && dogs > groups && small > .2 * dogs && small < .6 * dogs, `${groups} groups, ${dogs} dogs, ${small} small ones`);
}
{
  const { env, clock } = await dayOut('2027-05-08', 14.5);
  const look = samples(6);
  let [things, out] = [0, 0];
  await everywhere('points', pointStore, inParks, list => {
    things += list.length;
    for (const p of list) {
      if (!on(p, clock)) continue;
      out++;
      const site = pointStore.near(p.x, p.z, 0).find(s => p.key.endsWith(s.k));
      const members = settle(p, env, clock);
      tell(members);
      apart(members, .5);
      for (const a of members) {
        const [u, v] = [Math.cos(site.yaw) * (a.x - site.x) - Math.sin(site.yaw) * (a.z - site.z), Math.sin(site.yaw) * (a.x - site.x) + Math.cos(site.yaw) * (a.z - site.z)];
        if (a.role.startsWith('seated')) {
          const top = a.y + SITS.bench * a.size - env.H(a.x, a.z);
          assert(top > .38 && top < .75, `${a.role} on ${site.kind}: the seat is ${top.toFixed(2)} m up`);
          if (['bench', 'stool', 'block'].includes(site.kind)) assert(abs(u) < site.wide / 2 && abs(v) < max(.3, site.deep / 2) && Math.cos(a.yaw - site.yaw) > .9, `${a.role} sits beside ${p.key}`);
        } else {
          assert(v > .5 && Math.cos(a.yaw - site.yaw) < -.6, `${a.role} does not look at the ${site.kind}`);
        }
      }
      if (look()) outside(members, solidsOf(points, pointStore.near(p.x, p.z, 3).filter(s => s.kind !== 'lamp'), env));
    }
  });
  assert(out > .08 * things && out < .25 * things, `${out} of ${things}`);
}
for (const [hour, kinds] of [[14.5, ['leaningMan', 'leaningWoman', 'reader', 'snapper', 'sitter', 'filler', 'drinker']], [20, ['binner']]]) {
  const { env, clock } = await dayOut('2027-05-08', hour);
  const look = samples(4);
  const seen = new Set();
  await everywhere('standing', standStore, atThings, list => {
    for (const p of list) {
      if (!on(p, clock)) continue;
      const members = settle(p, env, clock);
      tell(members);
      members.forEach(a => seen.add(a.role));
      apart(members, .5);
      if (look()) outside(members, solidsOf(standing, standStore.near(p.x, p.z, 1), env));
    }
  });
  for (const role of kinds) assert(seen.has(role), `nobody is ${role} at ${hour} h`);
}
{
  // in the running theme: they come with the player, the swings go with the children, and all is as it was when the player has left or the clock is set to the night
  const w = await world('2027-05-08', 15.5, { over: rolling });
  const clock = clockOf(globalThis.__game);
  const swinging = p => {
    const plan = inPlaygrounds(p.x, p.z, 0).find(q => q.x === p.x && on(q, clock));
    const rides = !!plan && settle(plan, w.env, clock).some(a => a.role === 'swinger');
    plan?.left();
    return rides;
  };
  let play = null;
  for (const [x, z] of tilesOf('playgrounds')) {
    while (!playStore.ready(x, z)) await new Promise(r => setTimeout(r, 1));
    play = playStore.near(x, z, 9000).find(swinging);
    if (play) break;
  }
  const stats = await w.run(play.x, play.z, 12);
  assert(stats.drawn > 0 && stats.triangles <= 8736 && Object.keys(play.riding).length > 0, JSON.stringify(stats));
  assert(w.all().some(a => a.role === 'swinger' && a.stride < 0));
  globalThis.__game.hour = 23;
  await w.run(play.x, play.z, 6);
  assert(!play.riding && !w.all().some(a => a.role === 'swinger'), 'the seats hang still again at night');
  globalThis.__game.hour = 15.5;
  await w.run(play.x, play.z, 12);
  assert(play.riding);
  await w.run(play.x + 900, play.z, 6);
  assert(!play.riding, 'nobody is left behind');
  await w.run(play.x, play.z, 12);
  w.people.dispose();
  assert(!play.riding);
}
{
  // the check above does find somebody who stands in a thing
  const { env } = await dayOut('2027-05-08', 15.5);
  const play = [...playStore.tiles.values()].flatMap(t => [...t.of?.values() || []].flat()).find(p => p.pieces.some(q => q.name === 'tower'));
  const tower = playgrounds.sites(null, play.x, play.z, 60).find(s => s.play === play && s.kind === 'tower');
  assert.throws(() => outside([{ role: 'x', x: tower.x + .6 * Math.cos(tower.yaw) + .6 * Math.sin(tower.yaw), y: env.H(tower.x, tower.z), z: tower.z - .6 * Math.sin(tower.yaw) + .6 * Math.cos(tower.yaw) }], solidsOf(playgrounds, [tower], env)));
}
console.log('[OK] people in playgrounds, gardens and parks:', Object.entries(count).map(([k, n]) => `${n} ${k}`).join(', '));
