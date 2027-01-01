// Visitors on the trail. Group size limits come from the cave data.
// ESTIMATED: visible sample, pace, spacing and time spent at each stop.
import { sideOf } from './lamps.js';

const { abs, cos, floor, max, min, sin, PI } = Math;

function crossed(sights, from, to) {
  for (let i = 0; i < sights.length; i++) {
    const f = sights[i];
    if (to > from ? from < f.at && f.at <= to : from > f.at && f.at >= to) return f;
  }
}

export function createCrew(R, npc, zero, scene, low, rand = Math.random) {
  const walkers = [];
  const pool = (npc.pool?.(zero.x, zero.z) || npc.citizens).filter(p => p?.uuid && p.uuid !== npc.life?.n?.uuid && (+p.age || 30) > 8);
  const { party, sights } = R.cave;
  const seen = new Set();
  for (let i = 0; i < (low ? 3 : 6) && pool.length; i++) {
    const p = pool[floor(rand() * pool.length)];
    if (seen.has(p.uuid)) continue;
    seen.add(p.uuid);
    const s = min(R.L - 3, 9 + rand() * 26);
    walkers.push({ s, u: (i % 2 ? 1 : -1) * .42, v: .6 + .4 * rand(), way: 1, hold: rand() * 5, q: { npc: p, guestScene: scene, inside: true, guestLow: low, id: p.uuid, x: 0, y: 0, z: 0, yaw: 0, mode: 'stand', p: rand() } });
  }

  // Keep local positions while resting. The room origin can shift even then.
  function put(w, s, heading, moving) {
    if (s !== w.s || w.x === undefined) {
      w.s = s;
      w.a = R.yaw(s);
      w.x = R.x(s) + cos(w.a) * w.u;
      w.z = R.z(s) - sin(w.a) * w.u;
      w.y = R.y(s);
    }
    const q = w.q;
    q.x = zero.x + w.x;
    q.y = zero.y + w.y;
    q.z = zero.z + w.z;
    q.yaw = w.a + heading;
    q.mode = moving ? 'walk' : 'stand';
  }

  // Keep the same order on the way back. The last walker becomes the leader.
  const half = (walkers.length - 1) * .6, edge = 2 + half;
  let centre = 9 + half, way = 1, wait = 0, facing = 0;
  function line(moving) {
    for (let i = 0; i < walkers.length; i++) {
      put(walkers[i], centre - half + i * 1.2, facing || (way < 0 ? PI : 0), moving);
    }
  }

  function together(dt, me) {
    if (!walkers.length) return;
    if (abs(centre - me) > 48) {
      way = me + 24 <= R.L - edge ? 1 : -1;
      centre = me + way * 24;
      wait = facing = 0;
    }
    if (wait > 0) {
      wait = max(0, wait - dt);
      return line(false);
    }
    facing = 0;
    if ((centre - me) * way > 14) return line(false);

    const slow = R.h(centre) < 1.8 || abs(R.y(centre + .5) - R.y(centre - .5)) > .2;
    const next = max(edge, min(R.L - edge, centre + way * (slow ? .55 : .95) * dt));
    const sight = crossed(sights, centre, next);
    centre = sight ? sight.at : next;
    if (sight) {
      wait = 6;
      facing = sideOf(sight) * PI / 2;
    } else if (centre === edge || centre === R.L - edge) {
      way = -way;
      wait = 2;
    }
    line(wait === 0);
  }

  function apart(dt, me) {
    for (const w of walkers) {
      let s = w.s;
      if (abs(s - me) > 48) {
        s = max(2, min(R.L - 2, me + (rand() < .7 ? 1 : -1) * (26 + rand() * 14)));
        w.way = s > me ? (rand() < .6 ? 1 : -1) : 1;
        w.hold = 0;
      }
      const moving = w.hold <= 0 && abs(s + w.way * .8 - me) >= .8;
      if (moving) {
        const next = max(2, min(R.L - 2, s + w.way * w.v * dt));
        if (crossed(sights, s, next)) w.hold = 3 + rand() * 6;
        if (next === 2 || next === R.L - 2) w.way = -w.way;
        s = next;
      } else w.hold -= dt;
      put(w, s, w.way < 0 ? PI : 0, moving);
    }
  }

  if (party) line(false);
  else for (const w of walkers) put(w, w.s, 0, false);
  return { guests: walkers.map(w => w.q), step: party ? together : apart };
}
