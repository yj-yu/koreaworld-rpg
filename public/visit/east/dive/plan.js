// Tandem skydiving at a real drop zone: where it is, what it costs, how the plane climbs, how a body falls and how the parachute flies
// down. Pure: no page, no clock of its own. index.js jumps in the world; tests/visit-east-dive.mjs jumps on paper.
//   Real: Skydive Korea in Angseong, Chungju, the first drop zone in Korea certified by the United States Parachute Association, with
//   its own aircraft (Korea Tourism Organization). Its tandem jumps leave at 2,300 m or 3,300 m, the parachute opens at about 1 km,
//   prices are 440,000 and 550,000 won, hours 9 to 18 (its public listing, read 2026-12-27). A tandem pair with its small drogue chute
//   falls at about 190 km/h; a tandem parachute flies forward at about 40 km/h and sinks 4 to 5 m a second, slower with the brakes down.
//   ESTIMATES: the aircraft climbs in a circle over the field at one speed and rate (no runway is modelled: it lifts off after a short
//   roll where it stands); how long the roll is; the fall is one drag number; the passenger steers the fall and the parachute (the
//   instructor does); the landing mark is put at the listed point of the drop zone; wind is left out; jumps stop in rain and storm.
import { createFlight } from '../para/plan.js';
export const SITE = { name: '스카이다이브코리아', at: [37.193484, 127.743667] };
export const JUMPS = [{ id: 'low', alt: 2300, won: 440000 }, { id: 'high', alt: 3300, won: 550000 }];
export const OPEN = 9, CLOSE = 18, PULL = 1000, G = 9.81, TERMINAL = 53, TRACK = 12, HURRY = 8;
export const PLANE = { v: 50, climb: 5.5, roll: 9, wide: 1100, tight: 350 };
export const CHUTE = { trim: 11.5, slow: 6, fast: 13.5, sinkTrim: 4.6, sinkSlow: 3.1, sinkFast: 6.2, turn: 0.9, bankMax: 0.75, span: 7.6, lines: 4.6 };
const { sin, cos, hypot, min, max, PI } = Math;

export const jumping = (hour, wet, storm) => !wet && !storm && hour >= OPEN && hour < CLOSE;
/** a jump from the ground up and down again. (cx, cz): the field; ground(x, z); alt: metres over the field at the exit.
    o.step(dt, steer -1..1 (1 turns left), pedal -1..1, hurry) until o.phase === 'landed'. phases: climb, fall, canopy, landed */
export function createJump(cx, cz, ground, alt) {
  const g0 = ground(cx, cz), calm = { x: 0, z: 0 }; let wing = null;
  const o = {
    phase: 'climb', x: cx, y: g0, z: cz, yaw: 0, bank: 0, pitch: 0, t: 0, tc: 0, vs: 0, speed: 0, agl: 0, fell: 0, fallT: 0, top: 0, rough: false, flare: 0, vx: 0, vz: 0,
    step(dt, steer = 0, pedal = 0, hurry = false) {
      if (o.phase === 'landed') return o; dt = min(dt, 0.05); o.t += dt;
      if (o.phase === 'climb') {
        // the aircraft: a short roll, then a climbing circle over the field that tightens for the jump run
        const k = hurry ? HURRY : 1; for (let i = 0; i < k; i++) {
          o.tc += dt; const up = max(0, o.tc - PLANE.roll), h = min(alt, up * PLANE.climb), r = h >= alt ? PLANE.tight : PLANE.wide, v = PLANE.v * min(1, o.tc / PLANE.roll);
          o.rad = (o.rad ?? 0) + ((o.tc < PLANE.roll ? 0 : r) - (o.rad ?? 0)) * min(1, dt * 0.08); o.along = (o.along || 0) + v * dt;
          // rolling straight first, then round the field: the angle goes on by the way made
          if (o.tc < PLANE.roll) { o.x = cx; o.z = cz + o.along; o.yaw = 0; o.z0 = o.z; }
          else {
            o.ang = (o.ang || 0) + v * dt / max(400, o.rad + 400);
            o.x = cx + sin(o.ang) * o.rad;
            o.z = o.z0 + (cz - o.z0) * min(1, up / 60) + (1 - cos(o.ang)) * o.rad;
            o.yaw = Math.atan2(cos(o.ang), sin(o.ang));
            o.bank = -min(.35, v * v / (G * max(400, o.rad)));
          }
          // Only horizontal progress feeds the next substep. Sample terrain
          // at the visible position, including a jump before the last substep.
          const exit = h >= alt && Math.abs(o.rad - PLANE.tight) < 60;
          if (!exit && i + 1 < k) continue;
          const base = ground(o.x, o.z);
          o.y = o.tc < PLANE.roll ? base : max(base, g0 + h);
          o.agl = o.y - base;
          o.pitch = h < alt && up > 0 ? 0.11 : 0; o.speed = v; o.vs = up > 0 && h < alt ? PLANE.climb : 0;
          if (exit) { o.phase = 'fall'; o.top = o.y; o.vx = sin(o.yaw) * PLANE.v; o.vz = cos(o.yaw) * PLANE.v; o.vs = 0; o.bank = o.pitch = 0; break; }
        }
        return o;
      }
      if (o.phase === 'fall') {
        // gravity against the air: the fall settles at the terminal speed; the throw of the aircraft dies away; leaning forward tracks across the sky
        o.fallT += dt; o.vs -= G * (1 - (o.vs / TERMINAL) ** 2) * dt; o.yaw += max(-1, min(1, steer)) * 1.1 * dt;
        const want = max(0, pedal) * TRACK, tx = sin(o.yaw) * want, tz = cos(o.yaw) * want, q = min(1, dt * 0.6); o.vx += (tx - o.vx) * q; o.vz += (tz - o.vz) * q;
        o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vs * dt; o.speed = hypot(o.vx, o.vz); o.fell = o.top - o.y; o.agl = o.y - ground(o.x, o.z);
        if (o.agl <= PULL) { o.phase = 'canopy'; wing = createFlight(o.x, o.y, o.z, o.yaw, ground, calm, 0, CHUTE, o.vs); }
        return o;
      }
      wing.step(dt, steer, pedal); o.x = wing.x; o.y = wing.y; o.z = wing.z; o.yaw = wing.yaw; o.bank = wing.bank; o.vs = wing.vs; o.speed = wing.speed; o.agl = wing.agl; o.flare = wing.flare;
      if (wing.landed) { o.phase = 'landed'; o.rough = wing.rough; }
      return o;
    },
  };
  return o;
}
