// Sailing a single-handed dinghy: the place and its day, the wind, the boat, and what the air on the sail and the water on the hull, the
// centreboard and the rudder do to it. No page and no drawing here: the test (tests/visit-east-sail.mjs) runs these rules alone.
// REAL: the place (Busan Yachting Center on Suyeong Bay, built for the sailing of the 1986 Asian Games and the 1988 Olympics); the curves of
//   lift and drag (foil.js, measured, from an Apache-2.0 work); the friction of the hull by the ITTC 1957 line; the wind, when the game
//   has the live weather of the place.
// ESTIMATES: that a dinghy can be hired there by the hour, the price and the hours, where the slip is, the boat (a dinghy of 4.2 m with one
//   sail of 7 m2, like the common single-handed classes, not one maker's), its masses and added masses, the wave drag near hull speed, the
//   damping of its turning, how far the crew can lean out, the gusts, and the wind of a month when there is no live weather.
import { SAIL, NACA0012, AIR, SEA, force, RAD, smooth } from './foil.js';
export const SITE = { name: '수영만 요트경기장', at: [35.15999, 129.13724] };
export const PRICE = 30000, OPEN = 9, CLOSE = 18, CALM = 1.5, STRONG = 11, REACH = 520;
/** sea breeze of the month at Suyeong Bay in m/s and the direction it comes from in degrees (0 north, 90 east), when no live weather is known */
export const BREEZE = [[5.5, 315], [5.5, 315], [5, 200], [5, 200], [4.5, 200], [4, 200], [4.5, 200], [4.5, 200], [4.5, 45], [4.5, 45], [5, 315], [5.5, 315]];
export const state = (hour, wind, storm) => (hour < OPEN || hour >= CLOSE ? 'closed' : storm || wind > STRONG ? 'strong' : wind < CALM ? 'calm' : 'on');
export const BOAT = { long: 4.2, lwl: 3.8, sail: 7, ce: 2.3, board: .32, rudder: .11, aft: 1.75, wet: 4.4, draft: .12, hull: 60, crew: 80, surge: 1.05, sway: 1.6, turn: 230,
  lean: 1.1, form: 900, sheet: [8, 90], helm: 35 };
const { sin, cos, atan2, hypot, abs, min, max, log10, asin, sign, PI } = Math, G = 9.81, NU = 1.19e-6, f = {}, k = {}, r = {};

/** the wind as a vector that it blows along, from its speed and the direction it comes from (degrees, 0 north; north is -z, east is +x) */
export function windOf(speed, fromDeg, out = {}) { const a = fromDeg * RAD; out.x = -sin(a) * speed; out.z = cos(a) * speed; out.speed = speed; return out; }
/** the wind with its gusts and shifts at a time t in seconds: about a fifth stronger or weaker, a few degrees either way */
export function gusty(speed, fromDeg, t, out = {}) { return windOf(speed * (1 + .14 * sin(t * .21) + .07 * sin(t * .53 + 1.3)), fromDeg + 6 * sin(t * .083) + 3 * sin(t * .31 + .7), out); }
/** newtons that the water holds the hull back with at u m/s ahead: skin friction by the ITTC 1957 line, and the waves it makes, which grow steeply towards hull speed */
export function drag(u, B = BOAT, mass = B.hull + B.crew) { const v = abs(u); if (v < 1e-3) return 0; const cf = .075 / (max(2.3, log10(v * B.lwl / NU)) - 2) ** 2, fr = v / Math.sqrt(G * B.lwl); return .5 * SEA * B.wet * v * v * cf + mass * G * .6 * min(fr, .9) ** 4; }
/** the point of sail by the angle of the true wind off the bow in degrees: 0 in irons, 1 close hauled, 2 beam reach, 3 broad reach, 4 running */
export const point = deg => (deg < 32 ? 0 : deg < 65 ? 1 : deg < 110 ? 2 : deg < 155 ? 3 : 4);

/** A dinghy at (x, z), heading yaw (ahead is (sin yaw, cos yaw), port is (cos yaw, -sin yaw)). */
export function createBoat(x, z, yaw, B = BOAT) {
  const mass = B.hull + B.crew, b = { x, z, yaw, u: 0, v: 0, r: 0, heel: 0, sheet: 45, boom: 0, helm: 0, awa: 0, aws: 0, twa: 0, alpha: 0, far: 0, top: 0, t: 0, down: 0, irons: 0, note: '',
    /** wind: { x, z } m/s; tiller: 1 to turn to port, -1 to starboard; trim: 1 sheet in, -1 ease; wet(x, z): is there water */
    step(dt, wind, tiller, trim, wet) {
      dt = min(dt, .05); b.note = ''; b.t += dt; const sy = sin(b.yaw), cy = cos(b.yaw);
      if (b.down > 0) { b.down -= dt; b.u *= .9; b.v *= .9; b.r *= .9; b.heel += ((b.down > 2 ? 1.45 : 0) * sign(b.heel || 1) - b.heel) * min(1, dt * 2.5); if (b.down <= 0) b.note = 'up'; return b; }
      b.sheet = max(B.sheet[0], min(B.sheet[1], b.sheet - trim * 28 * dt)); b.helm += (tiller * B.helm - b.helm) * min(1, dt * 6);
      // the air as the boat meets it: the wind less the boat's own way; awa is the side and angle it comes from (above 0: over the port side)
      const wa = wind.x * sy + wind.z * cy, wl = wind.x * cy - wind.z * sy, ax = wa - b.u, al = wl - b.v; b.aws = hypot(ax, al); b.awa = atan2(-al, -ax); b.twa = abs(atan2(-wl, -wa)) / RAD;
      // the boom swings to leeward as far as the sheet lets it; a sail the wind comes at from ahead of that flaps along the wind
      const a = abs(b.awa) / RAD, out = min(b.sheet, a), side = b.awa >= 0 ? 1 : -1; b.alpha = a - out; b.boom += (-side * out - b.boom) * min(1, dt * 5);
      force(SAIL, b.alpha, b.aws, B.sail, AIR, f);
      // a sail that flaps along the wind is not held flat against it: less drag than the curve of a set sail gives (ESTIMATE)
      const upright = cos(b.heel), L = f.lift * upright, D = f.drag * upright * (.45 + .55 * min(1, b.alpha / 6)), sa = sin(abs(b.awa)), ca = cos(abs(b.awa)), lee = L * ca + D * sa;
      let fx = L * sa - D * ca, fl = -side * lee, n = 0;
      // the drive works out on the boom, to leeward of the hull and further out the more the boat heels, and turns the bow to the wind; the side force a little behind the board
      n += side * (.55 * sin(out * RAD) + B.ce * sin(abs(b.heel))) * fx - .12 * fl;
      // the centreboard: lift across the flow against the leeway, drag along it
      const V = hypot(b.u, b.v);
      if (V > 1e-3) {
        force(NACA0012, atan2(b.v, b.u) / RAD, V, B.board, SEA, k); fx += (k.lift * b.v - k.drag * b.u) / V; fl += (-k.lift * b.u - k.drag * b.v) / V;
        // the rudder sits aft and meets the water as the stern swings
        const vr = b.v - b.r * B.aft, Vr = hypot(b.u, vr); force(NACA0012, atan2(vr, b.u) / RAD + b.helm * sign(b.u || 1), Vr, B.rudder, SEA, r); const rl = (-r.lift * b.u - r.drag * vr) / Vr; fx += (r.lift * vr - r.drag * b.u) / Vr; fl += rl; n += -B.aft * rl;
      }
      fx -= sign(b.u) * drag(b.u, B, mass); fl -= .5 * SEA * 1.1 * B.lwl * B.draft * b.v * abs(b.v); n -= (140 + 60 * abs(b.u)) * b.r + 320 * b.r * abs(b.r);
      b.u += (fx / (mass * B.surge) + b.r * b.v) * dt; b.v += (fl / (mass * B.sway) - b.r * b.u) * dt; b.r += n / B.turn * dt; b.yaw += b.r * dt;
      // heel: the side force high on the sail against the crew leaning out and the shape of the hull
      const turnOver = lee * (B.ce + .4), crew = B.crew * G * B.lean, over = (abs(turnOver) - crew) / B.form, want = side * sign(turnOver) * (over <= 0 ? .14 * abs(turnOver) / crew : .14 + asin(min(1, over)));
      b.heel += (want - b.heel) * min(1, dt * 2.2); if (over > .7) { b.down = 7; b.sheet = B.sheet[1]; b.note = 'capsize'; return b; }
      const nx = b.x + (sy * b.u + cy * b.v) * dt, nz = b.z + (cy * b.u - sy * b.v) * dt;
      if (!wet(nx + sy * 2.4 * sign(b.u || 1), nz + cy * 2.4 * sign(b.u || 1)) || !wet(nx, nz)) { b.u *= -.2; b.v = 0; b.r = 0; b.note = 'aground'; }
      else { b.far += hypot(nx - b.x, nz - b.z); b.x = nx; b.z = nz; b.top = max(b.top, b.u); }
      b.irons = b.twa < 30 && b.u < .6 ? b.irons + dt : 0; if (b.irons > 5) { b.irons = 0; b.note = 'irons'; }
      return b;
    } };
  return b;
}
/** Marks to sail round, in order. near: metres that count as rounding */
export function createCourse(marks, near = 14) {
  const c = { next: 0, laps: 0, t: 0, best: 0, step(dt, x, z) { c.t += dt; const m = marks[c.next]; if (!m || hypot(m[0] - x, m[1] - z) > near) return ''; c.next = (c.next + 1) % marks.length; if (c.next) return 'mark'; c.laps++; c.last = c.t; c.best = c.best ? min(c.best, c.t) : c.t; c.t = 0; return 'lap'; } };
  return c;
}
export { PI, RAD, smooth };
