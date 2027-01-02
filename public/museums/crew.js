// People in the halls of a museum or a literature house: citizens who go from piece to piece and stand before them, a guard in every hall, someone at the desk. ESTIMATED: how many there are.
import { free, route } from './walk.js';
const { atan2, floor, hypot, min } = Math;
const VEST = 0x2b3440;

export function createCrew(P, npc, zero, scene, low) {
  const rand = Math.random, pool = (npc.pool?.(zero.x, zero.z) || npc.citizens).filter(p => p?.uuid && p.uuid !== npc.life?.n?.uuid), used = new Set(), guests = [], walkers = [];
  const pick = age => { for (let k = 0; k < 40; k++) { const p = pool[floor(rand() * pool.length)]; if (p && !used.has(p.uuid) && (+p.age || 30) >= age) { used.add(p.uuid); return p; } } return null; };
  const add = (p, x, z, yaw, more) => { const q = { npc: p, guestScene: scene, inside: true, guestLow: low, id: p.uuid, x: zero.x + x, y: zero.y, z: zero.z + z, yaw, mode: 'stand', p: rand(), ...more }; guests.push(q); return q; };
  const staff = low ? P.posts.filter((_, i) => i % 2 === 0) : P.posts;
  for (const s of [...staff, { x: P.desk.x, z: P.desk.z - .85, yaw: 0 }]) { const p = pick(24); if (p) add(p, s.x, s.z, s.yaw, { duty: 'clerk', col: VEST }); }
  /** a place beside the best view of something, which stays free for the player */
  const beside = v => { const dx = v.look[0] - v.x, dz = v.look[1] - v.z, l = hypot(dx, dz), k = (rand() < .5 ? -1 : 1) * (.7 + rand() * .45), x = v.x + dz / l * k, z = v.z - dx / l * k; return free(P, x, z) ? [x, z] : [v.x, v.z]; };
  for (let i = 0; i < (P.guests?.[low ? 0 : 1] ?? (low ? 4 : 9)); i++) {
    const p = pick(8), v = P.views[floor(rand() * P.views.length)];
    if (!p) break;
    const [x, z] = beside(v);
    walkers.push({ q: add(p, x, z, atan2(v.look[0] - x, v.look[1] - z)), x, z, v, way: null, hold: 2 + rand() * 9, pace: .65 + .3 * rand() });
  }
  const put = w => { w.q.x = zero.x + w.x; w.q.z = zero.z + w.z; };
  return {
    guests, walkers,
    /** me: { x, z } of the player. -> whether somebody nearby takes steps */
    step(dt, me) {
      let steps = false;
      for (const w of walkers) {
        if (!w.way) {
          w.q.mode = 'stand';
          if ((w.hold -= dt) > 0) continue;
          w.v = P.views[floor(rand() * P.views.length)]; w.hold = 5 + rand() * 12;
          w.way = route(P, [w.x, w.z], beside(w.v))?.slice(1) || null;
          continue;
        }
        const [tx, tz] = w.way[0], d = hypot(tx - w.x, tz - w.z), k = min(1, w.pace * dt / (d || 1)), nx = w.x + (tx - w.x) * k, nz = w.z + (tz - w.z) * k;
        if (hypot(nx - me.x, nz - me.z) < .6 && hypot(w.x - me.x, w.z - me.z) > hypot(nx - me.x, nz - me.z)) { w.q.mode = 'stand'; continue; } // waits for the player to pass
        w.x = nx; w.z = nz; w.q.mode = 'walk'; w.q.yaw = atan2(tx - nx, tz - nz) || w.q.yaw;
        if (k >= 1) { w.way.shift(); if (!w.way.length) { w.way = null; w.q.yaw = atan2(w.v.look[0] - w.x, w.v.look[1] - w.z); } }
        steps ||= hypot(w.x - me.x, w.z - me.z) < 7;
        put(w);
      }
      return steps;
    },
  };
}
