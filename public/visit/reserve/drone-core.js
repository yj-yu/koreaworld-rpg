// The drone part of the reserve training centre: a short flight through three gates and back, then a laser at drones that carry a detector. No page, no THREE.
// From published reports: drones with a detector as targets of a laser rifle, and flying practice with the left hand for height and the right hand for the
// way. The course, the sizes, speeds, times and marks are made for the game (추정). Places are [ahead, right, up] in metres from where the trainee stands.
export const PAD = [4, 0], GATES = [[11, -4, 2.5], [19.5, 0, 3.3], [11, 4.5, 2.7]], HOLE = 1.25, FLY = 100, TARGETS = 10, ROUNDS = 30, PASS = 60, REACH = .62, FIELD = { ahead: [-3, 30], right: 13, up: 14 };
const { sin, cos, hypot, min, max, abs, PI, exp, atan2, round } = Math, clamp = (v, a, b) => max(a, min(b, v));

/** The way each gate looks: along the flight, halfway between the leg to it and the leg from it. Angle from ahead towards the right */
export const turns = GATES.map((q, i) => { const a = i ? GATES[i - 1] : PAD, b = GATES[i + 1] || PAD, l = hypot(q[0] - a[0], q[1] - a[1]), m = hypot(b[0] - q[0], b[1] - q[1]); return atan2((q[1] - a[1]) / l + (b[1] - q[1]) / m, (q[0] - a[0]) / l + (b[0] - q[0]) / m); });
export function createFlight() { return { a: PAD[0], r: PAD[1], y: 0, va: 0, vr: 0, vy: 0, yaw: 0, spin: 0, lean: 0, roll: 0, gate: 0, t: 0, up: false, over: false, landed: null, rough: false, said: [] }; }
/** stick: { up, turn, ahead, side }, each -1 to 1 */
export function fly(s, stick, dt) {
  s.said.length = 0; if (s.over) return s; s.t += dt; const air = s.y > .02, k = 1 - exp(-dt * 2.4), c = cos(s.yaw), n = sin(s.yaw), f = air ? stick.ahead * 5.2 : 0, w = air ? stick.side * 4 : 0, was = [s.a, s.r, s.y];
  s.va += (f * c - w * n + (air ? .12 * sin(s.t * .7) : 0) - s.va) * k; s.vr += (f * n + w * c + (air ? .12 * sin(s.t * .53 + 1) : 0) - s.vr) * k; s.vy += (stick.up * 2.3 - s.vy) * (1 - exp(-dt * 4)); if (air) s.yaw += stick.turn * 1.5 * dt;
  s.lean += ((air ? stick.ahead * .2 : 0) - s.lean) * k; s.roll += ((air ? stick.side * .2 : 0) - s.roll) * k; s.a = clamp(s.a + s.va * dt, ...FIELD.ahead); s.r = clamp(s.r + s.vr * dt, -FIELD.right, FIELD.right); s.y = min(FIELD.up, s.y + s.vy * dt);
  if (s.y > .8 && !s.up) { s.up = true; s.said.push('up'); }
  if (s.y <= 0) { s.y = 0; if (air && s.vy < -1.9) s.rough = true; s.vy = max(0, s.vy); s.va = s.vr = 0; if (s.up && s.gate >= GATES.length) { s.landed = hypot(s.a - PAD[0], s.r - PAD[1]); s.over = true; s.said.push('land'); } }
  const g = GATES[s.gate]; if (g) { const t = turns[s.gate], d = (a, r) => (a - g[0]) * cos(t) + (r - g[1]) * sin(t), p = d(was[0], was[1]), q = d(s.a, s.r); if (p < 0 && q >= 0) { const m = p / (p - q), a = was[0] + (s.a - was[0]) * m, r = was[1] + (s.r - was[1]) * m, y = was[2] + (s.y - was[2]) * m, side = (r - g[1]) * cos(t) - (a - g[0]) * sin(t); if (abs(side) < HOLE && abs(y - g[2]) < HOLE) { s.gate++; s.said.push('gate'); } else if (abs(side) < 4) s.said.push('missed'); } }
  if (s.t >= FLY) { s.over = true; s.said.push('late'); } return s;
}
/** 25 for each gate, 25 for coming down on the pad (10 beside it), 5 off for a hard landing */
export const flightScore = s => 25 * s.gate + (s.landed == null ? 0 : s.landed < 1.1 ? 25 : s.landed < 3 ? 10 : 0) - (s.rough && s.landed != null ? 5 : 0);

export const dice = seed => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export function createWatch(seed) {
  const r = dice(seed), list = Array.from({ length: TARGETS }, (_, i) => ({ id: i, at: 2 + i * 4.6 + (i % 3 === 2 ? -1.6 : 0), way: r() < .5 ? -1 : 1, far: 19 + r() * 17 + i * .5, high: 14 + r() * 7, speed: 5 + r() * 2 + i * .18, wave: r() * 6, state: 'wait', a: 0, r: 0, y: 0, yaw: 0, vy: 0, out: 0 }));
  const S = { t: 0, list, rounds: ROUNDS, down: 0, over: false };
  S.step = dt => {
    if (S.over) return; S.t += dt; let live = 0;
    for (const q of list) {
      if (q.state === 'wait' && S.t >= q.at) q.state = 'on'; if (q.state === 'gone' || q.state === 'wait') { live += q.state === 'wait'; continue; } live++;
      if (q.state === 'hit') { q.out += dt; q.vy = max(-3.2, q.vy - 3 * dt); q.y = max(0, q.y + q.vy * dt); q.yaw += dt * .6; if (q.y <= 0 && q.out > 3) q.state = 'gone'; continue; } // told that it is out it lands by itself
      const t = S.t - q.at, half = q.far * .62 + 5; q.r = q.way * (t * q.speed - half); q.a = q.far + 3 * sin(t * .5 + q.wave); q.y = q.high + 1.3 * sin(t * .9 + q.wave); q.yaw = q.way * PI / 2 + .3 * cos(t * .5 + q.wave); if (t * q.speed > 2 * half) q.state = 'gone';
    }
    if (!live || !S.rounds && !list.some(q => q.state === 'hit')) S.over = true;
  };
  /** o, d: [ahead, right, up] of the eye and the unit vector of the barrel. null without a round, else the drone or false */
  S.shoot = (o, d) => { if (S.over || !S.rounds) return null; S.rounds--; let best = null, near = 1e9; for (const q of list) if (q.state === 'on') { const v = [q.a - o[0], q.r - o[1], q.y - o[2]], t = v[0] * d[0] + v[1] * d[1] + v[2] * d[2]; if (t > 0 && t < near && hypot(v[0] - d[0] * t, v[1] - d[1] * t, v[2] - d[2] * t) < REACH) { near = t; best = q; } } if (!best) return false; best.state = 'hit'; best.vy = 0; S.down++; return best; };
  return S;
}
export function judge(flight, watch) { const f = max(0, flightScore(flight)), s = round(100 * watch.down / TARGETS), score = round((f + s) / 2); return { score, pass: score >= PASS, flight: f, gates: flight.gate, down: watch.down, targets: TARGETS }; }
