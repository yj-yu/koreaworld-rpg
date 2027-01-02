// The outside of a car under the player's feet: how high bonnet, windscreen, roof and boot are, standing on them while the car moves,
// and the places where somebody on the ground can climb up. Heights come from the vehicle models (car-tops.js). Limits are estimates.
import { TOPS, STRIPS } from './car-tops.js';
const { abs, sin, cos, min, max, floor, hypot, atan2 } = Math;
const clamp = (x, a, b) => min(b, max(a, x));
export const LEAST = .35, MOST = 1.5, STEEP = .85, GRIP = 6;     // m, m, height per metre, m/s2 (shoes on painted metal)

// Height of the outside over the wheels' ground at a metres ahead of the middle and s metres to the side. NaN: no such model.
export function topAt(model, a, s, hl, hw) {
  const t = TOPS[model]; if (!t) return NaN;
  const n = t.length / STRIPS, r = clamp((a + hl) / (2 * hl) * n - .5, 0, n - 1), k = clamp(abs(s) / hw * STRIPS - .5, 0, STRIPS - 1);
  const r0 = floor(r), k0 = floor(k), r1 = min(n - 1, r0 + 1), k1 = min(STRIPS - 1, k0 + 1), fr = r - r0, fk = k - k0;
  return ((t[r0 * STRIPS + k0] * (1 - fk) + t[r0 * STRIPS + k1] * fk) * (1 - fr) + (t[r1 * STRIPS + k0] * (1 - fk) + t[r1 * STRIPS + k1] * fk) * fr) / 100;
}
// Which way it falls there and how fast: [ahead, side], metres of height per metre.
export function slopeAt(model, a, s, hl, hw) {
  if (!TOPS[model]) return [0, 0]; const e = .1, m = hw * (1 - 1 / STRIPS), h = (x, y) => topAt(model, x, y, hl, hw);
  s = clamp(s, -m, m);                                          // the narrow sill under the side windows is no place to stand
  return [(h(a - e, s) - h(a + e, s)) / (2 * e), (h(a, s - e) - h(a, s + e)) / (2 * e)];
}
// A car as this file sees it: where its middle is on the ground, which way it points, half length and width, pitch, model, flat height.
export const topOf = (c, a, s) => { const t = topAt(c.model, a, s, c.hl, c.hw); return c.y + (t === t ? t : c.h) - a * sin(c.pitch || 0); };
export const spot = (c, a, s, o = {}) => { const fx = sin(c.yaw), fz = cos(c.yaw); o.x = c.x + a * fx - s * fz; o.z = c.z + a * fz + s * fx; return o; };
export const local = (c, x, z, o = {}) => { const fx = sin(c.yaw), fz = cos(c.yaw), dx = x - c.x, dz = z - c.z; o.a = dx * fx + dz * fz; o.s = dx * -fz + dz * fx; return o; };

// Where somebody at P who looks along (dx, dz) can climb onto the car: { a, s: the place to stand on it, edge: metres to its side,
// rise } or null. The first place that is flat enough counts, so from the side it is the roof and not the window below it.
export function ledge(c, P, dx, dz, reach = .9) {
  const { a, s } = local(c, P.x, P.z), fx = sin(c.yaw), fz = cos(c.yaw), da = dx * fx + dz * fz, ds = dx * -fz + dz * fx;
  const inside = (d, m) => abs(a + da * d) < c.hl - m && abs(s + ds * d) < c.hw - m; let edge = -1;
  for (let d = 0; d <= reach + .36; d += .04) if (inside(d, 0)) { edge = d; break; } if (edge < 0) return null;
  for (let d = edge + min(.24, c.hw); d < edge + .95; d += .05) {
    if (!inside(d, min(.16, c.hw * .6))) continue; const A = a + da * d, S = s + ds * d, rise = topOf(c, A, S) - P.y; if (rise > (c.most ?? MOST) || rise < (c.least ?? LEAST)) continue;
    const [ga, gs] = slopeAt(c.model, A, S, c.hl, c.hw); if (hypot(ga, gs) < STEEP * .8) return { a: A, s: S, edge, rise };
  }
  return null;
}

// The player on top of cars. step() is called once a frame for every car near the player, after the walk of that frame.
//   { at: 'on' | 'over' | 'beside', ... }  on: stands there. over: in the air above it or rising past it. beside: keep the body out.
export function createStanding({ P, st, slip = () => {} }) {
  let fromY, speed, on = null, last = null, vx = 0, vz = 0; const q = {}, w = {};
  const carry = (x, z) => { const o = st.carried ||= { x: 0, z: 0 }; o.x += x; o.z += z; };       // moved without a step: people/player.js keeps the legs still
  return {
    get on() { return on; }, get was() { return last?.who; }, get vx() { return vx; }, get vz() { return vz; },
    // before the cars of this frame
    // Only ordinary walks supply a fall. A swim, ride or relocation
    // must never inherit the height of a previous step.
    begin(y, fall) { last = on; on = null; fromY = y; speed = fall; },
    step(c, dt) {
      const mine = last?.who === c.who, rising = st.vy > .01;
      if (mine && !rising) {                                                            // the car has moved on under the feet
        local(last, P.x, P.z, q); spot(c, q.a, q.s, w); const mx = w.x - P.x, mz = w.z - P.z, far = hypot(mx, mz);
        if (far > 3) last = null; else if (dt > 0) {
          // The place on the car counts, not the way it went in this frame: some cars are moved only every other frame, twice as far.
          // The body's own speed follows the car's as fast as shoes can hold; what is left over by more than .4 m/s is a slide.
          const gx = (c.vx || 0) - vx, gz = (c.vz || 0) - vz, g = hypot(gx, gz), most = GRIP * dt, k = g > most && hypot(vx, vz) > .5 ? most / g : 1; vx += gx * k; vz += gz * k;
          const free = g * (1 - k) > .4 ? dt * (1 - k) : 0, sx = mx - gx * free, sz = mz - gz * free; P.x += sx; P.z += sz; carry(sx, sz);
          // Traffic headings wrap at +/- pi. Keep a small turn across
          // that boundary and still ignore an abrupt change of heading.
          const delta = c.yaw - last.yaw, turn = abs(delta) > Math.PI ? atan2(sin(delta), cos(delta)) : delta;
          if (abs(turn) < .5) { st.yaw += turn; st.camYaw += turn; }
        }
      }
      const { a, s } = local(c, P.x, P.z, q), here = mine && last;
      if (c.hw < .55 && !c.flat && !TOPS[c.model]) return P.y > c.y + 1.1 ? 'over' : 'beside';                    // nobody stands on a scooter
      if (abs(a) > c.hl + .05 || abs(s) > c.hw + .05) return P.y + 1.7 < c.y || P.y > topOf(c, a, s) - (st.onGround && !here ? 0 : .02) ? 'over' : 'beside';
      const top = topOf(c, a, s), up = here ? .5 : .25;
      if (P.y > top + (here && !rising ? .35 : 0)) return 'over';
      // For a fast descent test the whole vertical step at these feet.
      // Keep the usual step height for an approach from the side.
      const crossed = !here && speed > 0 && fromY >= top && P.y <= top;
      if (!crossed && P.y < top - up) {
        if (!here) return P.y + 1.7 < c.y ? 'over' : 'beside';
        spot(c, last.a, last.s, w); P.x = w.x; P.z = w.z; q.a = last.a; q.s = last.s;                // the wall of a van body, seen from its cab
      } else if (rising) return 'over';
      const y = topOf(c, q.a, q.s), [ga, gs] = slopeAt(c.model, q.a, q.s, c.hl, c.hw), g = hypot(ga, gs), fall = here ? 0 : crossed ? speed : -st.vy;
      if (g > STEEP) { const d = min(2.2, .9 * g) * dt / g; spot(c, q.a + ga * d, q.s + gs * d, w); P.x = w.x; P.z = w.z; slip(c, g); }   // too steep for shoes
      local(c, P.x, P.z, q); P.y = min(y, abs(q.a) > c.hl || abs(q.s) > c.hw ? y : topOf(c, q.a, q.s)); st.vy = 0; st.onGround = true;
      on = { who: c.who, a: q.a, s: q.s, x: c.x, z: c.z, yaw: c.yaw, model: c.model, hl: c.hl, fall, fresh: !here }; return 'on';
    },
    // after them. Whoever leaves a moving car keeps its speed until the ground stops it: returns the speed at that moment.
    end(dt) {
      if (on) return 0; const v = hypot(vx, vz); if (!v) return 0;
      if (!st.onGround && v > .3) { P.x += vx * dt; P.z += vz * dt; carry(vx * dt, vz * dt); return 0; } return v;
    },
    land() { vx = vz = 0; },
    // a climb has just ended here
    put(c, a, s) { on = { who: c.who, a, s, x: c.x, z: c.z, yaw: c.yaw, model: c.model, hl: c.hl, fall: 0, fresh: false }; vx = c.vx || 0; vz = c.vz || 0; },
  };
}
