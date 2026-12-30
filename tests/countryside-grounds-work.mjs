// Anglers on piers and breakwaters, hands on building sites and in quarries, guests of amusement parks and pools, on all rows of the map's data: on the crown and at its edge, on the slab
// at its height, clear of hoardings, stacks and machines, in the water of the pool; and what the people of the grounds cost in the one mesh.
import assert from 'node:assert/strict';
import { onSites } from '../public/countryside/people/crews/visitors/building.js';
import { onGrounds } from '../public/countryside/people/crews/visitors/index.js';
import { inPits } from '../public/countryside/people/crews/visitors/pits.js';
import { within } from '../public/countryside/people/crews/visitors/place.js';
import { atRides } from '../public/countryside/people/crews/visitors/rides.js';
import { atShore, edgesOf } from '../public/countryside/people/crews/visitors/shore.js';
import { CORNERS, FAR } from '../public/countryside/people/shapes.js';
import { MOST, SEEN, choose, fill } from '../public/countryside/people/slots.js';
import { seat } from '../public/grounds/construction/parts.js';
import { store as siteStore } from '../public/grounds/construction/real.js';
import { STOREY } from '../public/grounds/construction/rules.js';
import * as construction from '../public/grounds/construction/theme.js';
import * as skyline from '../public/grounds/construction/skyline.js';
import * as pits from '../public/grounds/pits/theme.js';
import { store as pitStore } from '../public/grounds/pits/real.js';
import { store as playStore } from '../public/grounds/playgrounds/real.js';
import { parkCloses } from '../public/grounds/rides/season.js';
import { listed, store as rideStore } from '../public/grounds/rides/real.js';
import * as rides from '../public/grounds/rides/theme.js';
import { OVER, levelOf } from '../public/grounds/rides/water/pool.js';
import { NOTE } from '../public/grounds/shore/format.js';
import { store as shoreStore } from '../public/grounds/shore/real.js';
import * as shore from '../public/grounds/shore/theme.js';
import { apart, clockAt, dayOut, everywhere, outside, settle, solidsOf, sunOf, tilesOf } from './lib/grounds-people.mjs';

const { abs, cos, hypot, sin } = Math;
const on = (plan, clock) => plan.state(clock, sunOf(clock));
const count = {};
const tell = members => { for (const a of members) count[a.role] = (count[a.role] || 0) + 1; };
const samples = n => { let k = 0; return () => k++ % n === 0; };
let held = 0; // solids that were looked at

// ---- the shore ----
for (const [hour, role] of [[10, 'caster'], [22, 'nightCaster']]) {
  const { env, clock } = await dayOut('2027-05-09', hour, { H: () => -4, cover: () => 3 });
  const look = samples(12);
  let [plans, out] = [0, 0];
  await everywhere('shore', shoreStore, atShore({ near: () => [] }), list => {
    plans += list.length;
    for (const p of list) {
      if (!on(p, clock)) continue;
      const members = settle(p, env, clock);
      if (!members.length) continue;
      out++;
      tell(members);
      apart(members, 2);
      const near = shore.sites(null, p.x, p.z, 1).filter(s => s.stations);
      const piece = near.find(s => p.key.endsWith(s.k));
      assert(!(piece.notes & NOTE.bare));
      for (const a of members) {
        assert(a.y > piece.water + .39 && a.y < piece.water + 12, `${a.role} ${(a.y - piece.water).toFixed(1)} m over the water`);
        const gaps = edgesOf(piece).map(({ p: [x, , z], out: [ox, oz], long, q }) => {
          const [dx, dz] = [a.x - piece.x - x, a.z - piece.z - z];
          const along = (dx * (q[0] - x) + dz * (q[2] - z)) / long;
          return along > -.1 && along < long + .1 ? { d: -(dx * ox + dz * oz), sees: sin(a.yaw) * ox + cos(a.yaw) * oz } : { d: 1e9 };
        }).filter(g => abs(g.d) < 2.5);
        assert(gaps.some(g => (a.role === 'mender' ? g.d > 2 : g.d > .4 && g.d < .7 && g.sees > .95)), `${a.role} on ${piece.kind} ${p.key} is at no edge: ${JSON.stringify(gaps)}`);
      }
      if (look()) {
        const solids = solidsOf(shore, near.filter(s => s.kind !== 'boat'), env);
        held += solids.length;
        outside(members, solids);
      }
    }
  });
  assert(count[role] > 1000 && out < .06 * plans, `${count[role]} ${role}, ${out} of ${plans}`);
}

// ---- building sites ----
{
  const LAID = new Set(['raft', 'frame', 'hall']); // they stand on these
  const both = { ...construction, build: (s, env, out) => (skyline.sites(null, s.x, s.z, 1, env).includes(s) ? skyline : construction).build(s, env, out) };
  const { env, clock } = await dayOut('2027-05-12', 10);
  const look = samples(90);
  await everywhere('construction', siteStore, onSites, list => {
    for (const p of list) {
      if (!on(p, clock)) continue;
      const members = settle(p, env, clock);
      if (!members.length) continue;
      tell(members);
      apart(members, .4);
      const [, k] = p.key.split('site:');
      const site = siteStore.near(p.x, p.z, 0).find(s => s.k === k);
      const up = members.map(a => a.y - env.H(a.x, a.z));
      if (LAID.has(site.kind)) {
        const f = { ground: (u, v) => env.H(site.x + cos(site.yaw) * u + sin(site.yaw) * v, site.z - sin(site.yaw) * u + cos(site.yaw) * v) };
        const floor = seat(site, f, env, site.long, site.wide, 6).y + { raft: .82, hall: .12, frame: site.built * STOREY.frame }[site.kind];
        for (const a of members) {
          assert(abs(a.y - floor) < 1e-6);
          const [dx, dz] = [a.x - site.x, a.z - site.z];
          assert(abs(cos(site.yaw) * dx - sin(site.yaw) * dz) < site.long / 2 - .2 && abs(sin(site.yaw) * dx + cos(site.yaw) * dz) < site.wide / 2 - .2, `${a.role} beside the ${site.kind}`);
        }
      } else assert(up.every(h => abs(h) < .1), `${p.key}: ${up.map(h => h.toFixed(2))}`);
      if (!look()) continue;
      const solids = solidsOf(both, siteStore.near(p.x, p.z, 6).filter(s => s !== site || !LAID.has(s.kind)), env);
      held += solids.length;
      outside(members, solids);
    }
  });
  assert(count.guide > 1000 && count.rigger > 1000 && count.steelman > 2000 && count.bearer > 500 && count.welder > 60 && count.surveyor > 300, JSON.stringify(count));
  for (const [when, hour] of [['2027-05-09', 10], ['2027-05-12', 19]]) {
    const later = clockAt(when, hour);
    const [x, z] = tilesOf('construction')[0];
    while (!siteStore.ready(x, z)) await new Promise(r => setTimeout(r, 1));
    assert(!onSites(x, z, 9000).some(p => on(p, later)), `work on ${when} at ${hour} h`);
  }
}
{
  const { env, clock } = await dayOut('2027-05-12', 12.5);
  await everywhere('construction', siteStore, onSites, list => {
    for (const p of list) if (on(p, clock)) {
      assert(p.key.startsWith('break:'), 'somebody works through the break');
      const members = settle(p, env, clock);
      tell(members);
      apart(members, .6);
    }
  });
}
{
  const { env, clock } = await dayOut('2027-05-12', 10);
  const look = samples(3);
  await everywhere('pits', pitStore, inPits, list => {
    for (const p of list) {
      if (!on(p, clock)) continue;
      const members = settle(p, env, clock);
      tell(members);
      assert(members.every(a => abs(a.y - env.H(a.x, a.z)) < .1));
      if (!look()) continue;
      const solids = solidsOf(pits, pitStore.near(p.x, p.z, 2).filter(s => s.kind !== 'weeds'), env);
      held += solids.length;
      outside(members, solids);
    }
  });
}

// ---- parks and pools ----
{
  const { env, clock } = await dayOut('2027-07-31', 14);
  await everywhere('rides', rideStore, atRides, list => {
    for (const p of list) {
      if (!on(p, clock)) continue;
      const members = settle(p, env, clock);
      tell(members);
      apart(members, .4);
      const site = rideStore.near(p.x, p.z, 0).find(s => p.key.endsWith(s.k));
      if (site.kind === 'pool') {
        const P = site.points.map(q => [q.x - site.x, q.z - site.z]);
        const rim = levelOf(P, (u, v) => env.H(site.x + u, site.z + v)) + OVER;
        for (const a of members) {
          const wet = within(P, a.x - site.x, a.z - site.z, .7);
          if (a.role.startsWith('bather')) assert(wet && a.y < rim - .3 && a.y + 1.6 * a.size > rim + .25, `${a.role} ${(a.y - rim).toFixed(2)} m at the rim`);
          else {
            const [x, z] = [a.x - site.x, a.z - site.z];
            assert(!within(P, x, z) && within(P, x + .5 * sin(a.yaw), z + .5 * cos(a.yaw)), 'who sits on the rim has the feet in the water');
          }
        }
      }
      const solids = solidsOf(rides, listed(p.x, p.z, 4, env, false).filter(s => s.points === undefined), env);
      held += solids.length;
      outside(members.filter(a => a.role !== 'lounger'), solids);
    }
    const rain = clockAt('2027-07-31', 14, { mode: 'rain' });
    const winter = clockAt('2027-01-16', 14);
    const night = clockAt('2027-07-31', parkCloses(211) + .2);
    for (const p of list) {
      assert(!on(p, rain) && !on(p, night), p.key);
      if (p.key.startsWith('pool')) assert(!on(p, winter), 'nobody bathes in January');
    }
  });
  for (const role of ['bather', 'batherKid', 'rimsitter', 'rimkid', 'lounger', 'drinker', 'playkid']) assert(count[role] > 5, `${count[role]} ${role}`);
}
assert(held > 2000, `only ${held} solids were looked at`);

// ---- what it costs ----
{
  // the fullest places: never more than the mesh has room for, and a look over all grounds is short
  const { env, clock } = await dayOut('2027-05-08', 15.5);
  let [fullest, slowest, looks] = [0, 0, 0];
  const near = onGrounds(env, null);
  for (const [x, z] of tilesOf('playgrounds').slice(0, 60)) {
    for (let i = 0; i < 400 && !playStore.ready(x, z); i++) await new Promise(r => setTimeout(r, 1));
    for (const play of playStore.near(x, z, 9000).slice(0, 12)) {
      near(play.x, play.z, SEEN, clock); // tiles are asked for
      await new Promise(r => setTimeout(r, 0));
      const from = process.hrtime.bigint();
      const plans = near(play.x, play.z, SEEN, clock).filter(p => on(p, clock));
      slowest += Number(process.hrtime.bigint() - from) / 1e6;
      looks++;
      const members = plans.flatMap(p => settle(p, env, clock));
      fullest = Math.max(fullest, members.length);
      for (const most of [MOST, MOST / 2]) {
        const { slots } = fill(choose(members, play.x, play.z, most));
        assert(slots.length <= most && slots.length * CORNERS / 3 <= 8736 && slots.every(([, n]) => n === 1 || n === FAR));
      }
    }
  }
  assert(slowest / looks < 3, `a look takes ${(slowest / looks).toFixed(2)} ms`);
  console.log(`[OK] people at the water and at work: ${Object.entries(count).map(([k, n]) => `${n} ${k}`).join(', ')}; ${held} solids; at most ${fullest} in sight, ${(slowest / looks).toFixed(2)} ms a look`);
}
