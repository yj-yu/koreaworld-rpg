// Rules of the pedal boat rental, without a screen: opening hours and seasons, how the boat moves, the time trial, the tow home.
// tests/sights-pedalo.mjs runs all of it. Sources of prices and hours: public/data/sights/pedalo.json.
// ESTIMATES: speeds (a pedal boat goes 4 to 5 km/h, about 7 with hard pedalling), acceleration, turning circle, size of the rocking.
const { sin, cos, min, max, abs, hypot, exp, PI, atan2, sign } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const wrap = a => a - 2 * PI * Math.round(a / (2 * PI));
export const WATER = 3.55, RENT = 1800, WARN = 300;            // height of the river, seconds of one rental, seconds before the end
export const PRICE = { duck: 25000, kayak: 10000 };
/** top: m/s at an easy and at a hard pace. beat: cranks or strokes, rad/s. up, idle: how fast the speed is reached and lost. turn: rad/s at full lever, r: size for bumps */
export const CRAFT = {
  duck: { top: 1.35, fast: 2.05, back: .65, beat: 5.4, hard: 8.4, up: .5, idle: .2, turn: .42, spot: .10, r: .95, rock: 1 },
  kayak: { top: 1.7, fast: 2.6, back: .8, beat: 3.4, hard: 5.2, up: .75, idle: .24, turn: .75, spot: .5, r: .6, rock: 1.5 },
};

/** { open, why: '' | 'rest' | 'early' | 'late' | 'season', from, to, month: when it opens again } */
export function state(place, craft, month, hour) {
  if (craft === 'kayak') {
    const k = place.kayak; if (!k) return { open: false, why: 'none', from: 0, to: 0 };
    const [from, to] = k.hours; if (!k.months.includes(month)) return { open: false, why: 'season', from, to, month: k.months[0] };
    return { open: hour >= from && hour <= to - .5, why: hour < from ? 'early' : hour > to - .5 ? 'late' : '', from, to };
  }
  const [from, to] = month >= 3 && month <= 10 ? place.summer : place.winter;
  if (place.rest.includes(month)) { let m = month; while (place.rest.includes(m)) m = m % 12 + 1; return { open: false, why: 'rest', from, to, month: m }; }
  const last = to === 24 ? 22.5 : to - .5;                                        // last boat: 22:30 at Ttukseom in summer (listing), else half an hour before closing
  return { open: hour >= from && hour <= last, why: hour < from ? 'early' : hour > last ? 'late' : '', from, to };
}

// ---- the jetty's own frame: side is to the left of somebody who looks over the water
export function frame(p) {
  const [fx, fz] = p.to, l = hypot(fx, fz), f = [fx / l, fz / l], x = p.root[0] + f[0] * p.len, z = p.root[1] + f[1] * p.len, yaw = atan2(f[0], f[1]);
  return { x, z, fx: f[0], fz: f[1], yaw, out: (s, a, o = {}) => { o.x = x + a * f[0] + s * f[1]; o.z = z + a * f[1] - s * f[0]; return o; }, side: (X, Z) => (X - x) * f[1] - (Z - z) * f[0], ahead: (X, Z) => (X - x) * f[0] + (Z - z) * f[1] };
}
export const DECK = { hw: 9, deep: 3, top: .5, finger: [7.55, 9, 3, 7.6] };     // pontoon and the finger beside the first boat, metres; top: above the water
export const BERTH = { duck: [6.5, 5.3], kayak: [-9.62, 1.5] }, MOORED = [-7.4, -5.1, -2.8, -.5, 1.8, 4.1], MOOR_A = 4.75;
/** middle of the seat [side, height above the water, ahead] in the craft and where the feet stand on the jetty */
export const SEAT = { duck: [.36, .14, -.3], kayak: [0, .06, -.2] }, STEP = { duck: [8.1, 5.0], kayak: [-8.55, 1.3] };

/** Solid parts of the jetty for walkers and boats (traffic-ext/moving-solids.js), origin at the water, bank: height of the bank above the water */
export function solids(place, bank, ducks = MOORED) {
  const box = (x0, x1, z0, z1, low, top, o) => ({ low, top, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], see: true, ...o }), D = DECK, [f0, f1, g0, g1] = D.finger, L = place.len, rail = { in: true, guard: .6 };
  const P = [box(-D.hw, D.hw, 0, D.deep, -1, D.top), box(f0, f1, g0 - .02, g1, -1, D.top), { ...box(-1.1, 1.1, -L, .02, -.6, max(bank, D.top)), rise: [-L, bank, .02, D.top] }];
  for (const s of [-1, 1]) { const x = s * 1.1; P.push({ ...box(min(x, x - s * .08), max(x, x - s * .08), -L + .6, 0, -.6, bank + 1), rise: [-L, bank + 1, 0, D.top + 1], ...rail }); }
  P.push(box(-D.hw, -1.15, 0, .08, 0, D.top + 1, rail), box(1.15, D.hw, 0, .08, 0, D.top + 1, rail));                       // rail towards the bank
  P.push(box(D.hw - .08, D.hw, 0, g1, 0, D.top + 1, rail));
  P.push(box(3.2, 5.4, .3, 1.9, .4, 2.9, { in: true, see: false }), box(-5.6, -3.2, .25, .75, .4, 2, { in: true }));          // ticket hut, rack of life jackets
  for (const x of ducks) P.push(box(x - .78, x + .78, MOOR_A - 1.45, MOOR_A + 1.4, -1, .8, { guard: 1.4 }));
  return P;
}

/** the float line of the marked area: a buoy about every 12 m on three sides, [side, ahead] */
export function floats([s0, s1, a0, a1]) {
  const o = [], run = (p, q) => { const n = Math.round(hypot(q[0] - p[0], q[1] - p[1]) / 12); for (let i = 0; i < n; i++) o.push([p[0] + (q[0] - p[0]) * i / n, p[1] + (q[1] - p[1]) * i / n]); };
  run([s0, a0], [s0, a1]); run([s0, a1], [s1, a1]); run([s1, a1], [s1, a0]); o.push([s1, a0]); return o;
}

// ---- the boat
export const fresh = (x = 0, z = 0, yaw = 0) => ({ x, z, yaw, v: 0, w: 0, kx: 0, kz: 0, beat: 0, ph: 0, rud: 0, roll: 0, rv: 0, pitch: 0, pv: 0, y: 0, t: 0, bump: 0, wet: 1 });
/** One step. go -1..1, turn -1..1 (left positive), run: hard pace, flow [x, z] m/s, sea: height of the waves of passing boats, m */
export function step(b, dt, { go = 0, turn = 0, run = false, flow = [0, 0], sea = 0, craft = 'duck' } = {}) {
  const C = CRAFT[craft]; dt = clamp(dt, 0, .1); if (!dt) return b; b.t += dt; b.bump = 0;
  const beat = go > 0 ? (run ? C.hard : C.beat) * go : go < 0 ? C.beat * .7 * go : 0; b.beat += (beat - b.beat) * min(1, dt * 2.6); if (abs(b.beat) < .02 && !go) b.beat = 0;
  const was = b.ph; b.ph += b.beat * dt; b.creak = Math.floor(b.ph / PI) !== Math.floor(was / PI);  // half a turn of the cranks
  const want = b.beat > 0 ? (b.beat <= C.beat ? C.top * b.beat / C.beat : C.top + (C.fast - C.top) * (b.beat - C.beat) / (C.hard - C.beat)) : C.back * b.beat / (C.beat * .7);
  b.v += (want - b.v) * min(1, dt * (abs(b.beat) > .3 ? C.up : C.idle));
  b.rud += (turn - b.rud) * min(1, dt * 3.2);
  // the rudder needs water running past it; the paddle of a kayak also turns it on the spot
  const bite = clamp(b.v / C.top, -1, 1.15), rate = b.rud * (C.turn * bite + C.spot * (craft === 'kayak' ? abs(b.rud) : b.beat > 0 ? 1 : 0) * (1 - abs(bite) * .7));
  b.w += (rate - b.w) * min(1, dt * 1.7); b.yaw = wrap(b.yaw + b.w * dt);
  const fade = exp(-1.1 * dt); b.kx *= fade; b.kz *= fade;
  b.x += (sin(b.yaw) * b.v + flow[0] + b.kx) * dt; b.z += (cos(b.yaw) * b.v + flow[1] + b.kz) * dt;
  // rocking: a soft spring, pushed by small ripples, passing boats, the turn and the legs
  const k = C.rock, tr = k * ((.010 + sea * .55) * sin(b.t * 1.9 + b.x * .2) + .006 * sin(b.t * 3.1) - b.w * b.v * .05 + .010 * sin(b.ph) * min(1, abs(b.beat) / 5)), tp = k * ((.006 + sea * .35) * sin(b.t * 1.5 + 1 + b.z * .2) - .012 * b.v);
  b.rv += ((tr - b.roll) * 16 - b.rv * 2.6) * dt; b.roll = clamp(b.roll + b.rv * dt, -.13, .13); b.pv += ((tp - b.pitch) * 16 - b.pv * 3) * dt; b.pitch = clamp(b.pitch + b.pv * dt, -.1, .1);
  b.y = min(.10, .012 + sea * .5) * sin(b.t * 1.7); return b;
}
/** Pushes the boat out along (nx, nz), a soft thud: most of the way is lost, a little comes back. Returns how hard, m/s */
export function bump(b, nx, nz, depth) {
  const fx = sin(b.yaw), fz = cos(b.yaw), vx = fx * b.v + b.kx, vz = fz * b.v + b.kz, into = -(vx * nx + vz * nz); b.x += nx * depth; b.z += nz * depth; if (into <= 0) return 0;
  const q = 1.35 * into; b.v += (fx * nx + fz * nz) * q; b.kx += (nx - fx * (fx * nx + fz * nz)) * q; b.kz += (nz - fz * (fx * nx + fz * nz)) * q;
  b.w += clamp((fx * nz - fz * nx) * -into * .5, -.5, .5); b.rv += (into > .2 ? .35 : 0) * into * sign(fx * nz - fz * nx || 1); b.bump = max(b.bump, into); return into;
}
/** Buoys and the float line. F: frame(place). Returns the hardest bump */
export function fence(b, F, place, r) {
  const [s0, s1, a0, a1] = place.area, s = F.side(b.x, b.z), a = F.ahead(b.x, b.z); let hit = 0; const into = (ns, na, d) => { if (d > 0) hit = max(hit, bump(b, na * F.fx + ns * F.fz, na * F.fz - ns * F.fx, d)); };
  if (a > a0 - 1) { into(1, 0, s0 + r - s); into(-1, 0, s - s1 + r); into(0, -1, a - a1 + r); }
  for (const [bs, ba] of place.course) { const ds = s - bs, da = a - ba, d = hypot(ds, da), R = r + .42; if (d < R && d > 1e-4) into(ds / d, da / d, R - d); }
  return hit;
}

// ---- time trial: from buoy 1 round 2 and 3 and back to 1. A buoy counts within NEAR metres
export const NEAR = 5, RESET_DISTANCE = NEAR + 3;
export const trial = () => ({ next: 0, t: 0, on: false, done: 0 });
/** ev: 'go' at buoy 1, 'mark' at 2 and 3, 'end' back at 1 (time in q.done), '' otherwise */
export function lap(q, dt, s, a, course) {
  if (q.on) q.t += dt; const [bs, ba] = course[q.next % 3]; if (hypot(s - bs, a - ba) > NEAR) return '';
  if (!q.on) { q.on = true; q.t = 0; q.next = 1; return 'go'; }
  if (q.next === 3) { q.done = q.t; q.on = false; q.next = 0; q.wait = true; return 'end'; }
  q.next++; return 'mark';
}
/** after a lap the boat has to leave buoy 1 before a new one can begin */
export function rearm(q, s, a, course) { if (q.wait && hypot(s - course[0][0], a - course[0][1]) > RESET_DISTANCE) q.wait = false; return !q.wait; }

// ---- the safety boat pulls the boat to a spot in front of the berth
export const TOW = 2.6;
/** true when it has arrived. goal { x, z } */
export function tow(b, dt, goal) {
  const dx = goal.x - b.x, dz = goal.z - b.z, d = hypot(dx, dz); if (d < 1.2) return true;
  const off = wrap(atan2(dx, dz) - b.yaw); b.w += (clamp(off * 1.4, -.7, .7) - b.w) * min(1, dt * 3); b.yaw = wrap(b.yaw + b.w * dt); const want = min(TOW, .6 + d * .4) * max(.15, cos(clamp(off, -1.5, 1.5)));
  b.v += (want - b.v) * min(1, dt * .9); b.x += sin(b.yaw) * b.v * dt; b.z += cos(b.yaw) * b.v * dt; b.kx = b.kz = 0; return false;
}
/** waves of a passing boat of speed v at d metres, m high */
export const waves = (v, d) => (v < 1.5 || d > 220 ? 0 : min(.16, .032 * v) * exp(-d / 85));
