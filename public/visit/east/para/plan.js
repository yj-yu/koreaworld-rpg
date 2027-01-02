// Paragliding from a real launch: where it is, when it flies, what it costs, and how a wing glides, turns, climbs in rising air and
// comes down. Pure: no page, no clock of its own. index.js flies it in the world; tests/visit-east-para.mjs flies it on paper.
//   Real: Yangbangsan in Danyang is a launch for paragliders and hang gliders on a summit of 664 m over the town and the Namhan river
//   (Korea Tourism Organization). A first flight there is a tandem flight with a pilot. A paraglider flies at about 36 km/h and loses
//   about 1.1 m a second in still air (a glide of about 9 to 1); pulling both brakes slows it, the speed bar makes it faster and
//   steeper, a turn costs height; wind that meets a slope is pushed up along it, and the wing climbs there if the air rises faster than
//   the wing sinks. Nobody flies in rain, in a storm or at night.
//   ESTIMATES: the launch is put on the summit as the height tiles show it (655 m there), the landing field on the river bank below the
//   town; the price and the hours are those usual for a tandem flight in Danyang, not this operator's list; the wind is always the one
//   the launch faces, at one strength; the slope lift is a simple rule of wind and steepness that fades with height over the ground;
//   the passenger steers (in a real tandem the pilot does); take off is one step off the slope with the wing already overhead.
//   Okmasan in Boryeong: tandem flights take off near the summit and land at the foot on the west side (Korea Tourism Organization's
//   listing of the school there: basic flight 80,000 won on weekdays, 10:00 to 17:30 in winter and to 19:30 in summer, every day, not in
//   bad weather). ESTIMATES there: the launch is the highest point of the height tiles (591 m), the field is put at the school's address
//   at the west foot, 2.0 km away.
export const SITES = {
  yangbangsan: { name: '양방산 활공장', launch: [36.9674, 128.3838], land: [36.9787, 128.3704], high: 664, price: 110000, open: 9, close: () => 17 },
  okmasan: { name: '옥마산 활공장', launch: [36.318, 126.635], land: [36.3198, 126.6126], high: 591, price: 80000, open: 10, close: month => (month >= 4 && month <= 9 ? 19.5 : 17.5) },
};
export const HOME = 'yangbangsan', PRICE = SITES[HOME].price, OPEN = 9, CLOSE = 17, WIND = 3.5;
/** 17.5 as "17:30" */
export const hhmm = h => `${Math.floor(h)}:${String(Math.round(h % 1 * 60)).padStart(2, '0')}`;
export const WING = { trim: 10, slow: 7.2, fast: 13.5, sinkTrim: 1.1, sinkSlow: 1.25, sinkFast: 2.1, turn: 0.52, bankMax: 0.7, span: 12.5, lines: 7.4 };
export const LAND = { soft: 2.6, fast: 9.5, near: 45 }; // a landing is rough above this sink (m/s) or this speed over the ground; within `near` metres of the field's mark it is on the spot
const { sin, cos, hypot, min, max, exp, atan2, PI } = Math;

/** Metres toward the field. Prefer the steep launch near the summit on detailed terrain. */
export function launchEdge(id, height) {
  const near = 220;
  for (let d = 0; d < near; d += 5) if (height(d) - height(d + 40) > 12) return d;
  // The broad elevation grid places Yangbangsan's crest beyond 220 m. Within the same 400 m
  // approach, find a downhill run and room for the next glide, without counting on slope lift.
  if (id === 'yangbangsan') {
    const grade = WING.sinkTrim / (WING.trim - WIND);
    for (let d = near; d < 400; d += 5) {
      const h = height(d);
      if (h > height(d + 20) && h - height(d + 40) > 40 * grade && h - height(d + 80) > 80 * grade) return d;
    }
  }
  return near;
}

/** can one fly now? hour 0..24; wet: rain or snow; storm; site: one of SITES; month 1..12 (a launch may close later in summer) */
export const flying = (hour, wet, storm, site = SITES[HOME], month = 1) => !wet && !storm && hour >= site.open && hour < site.close(month);
/** speed through the air and sink in still air for a hand on the controls: pedal -1 (both brakes) .. 0 (hands up) .. 1 (speed bar) */
export function polar(pedal, W = WING) {
  const p = max(-1, min(1, pedal));
  return p < 0 ? { v: W.trim + (W.trim - W.slow) * p, sink: W.sinkTrim + (W.sinkSlow - W.sinkTrim) * -p } : { v: W.trim + (W.fast - W.trim) * p, sink: W.sinkTrim + (W.sinkFast - W.sinkTrim) * p };
}
/** the air at a place: wind along the ground (wx, wz) and how fast it rises (up). wind: { x, z } m/s; ground(x, z) height; y of the wing */
export function air(wind, ground, x, y, z, out = {}) {
  const E = 40, gx = (ground(x + E, z) - ground(x - E, z)) / (2 * E), gz = (ground(x, z + E) - ground(x, z - E)) / (2 * E), agl = max(0, y - ground(x, z));
  out.wx = wind.x; out.wz = wind.z; out.up = max(-2, min(3, (wind.x * gx + wind.z * gz) * 1.15)) * exp(-agl / 130); return out;
}
/** a wing in the air. ground(x, z); wind { x, z }; run: seconds of the running take off, in which the feet stay just over the slope; W: another wing (a parachute); vs0: how fast it falls at the start. o.step(dt, steer -1..1 (1 turns left), pedal -1..1) until o.landed */
export function createFlight(x, y, z, yaw, ground, wind, run = 0, W = WING, vs0 = -W.sinkTrim) {
  const a = {}, o = {
    x, y, z, yaw, bank: 0, v: W.trim, vs: vs0, lift: 0, t: 0, far: 0, top: y, y0: y, gain: 0, agl: 0, speed: W.trim, landed: false, rough: false, flare: 0,
    step(dt, steer = 0, pedal = 0) {
      if (o.landed) return o; dt = min(dt, 0.05); o.t += dt;
      const P = polar(pedal, W); o.v += (P.v - o.v) * min(1, dt * 1.6);
      o.bank += (max(-1, min(1, steer)) * W.bankMax - o.bank) * min(1, dt * 2.2); o.yaw += o.bank / W.bankMax * W.turn * dt;
      // both brakes pulled hard close to the ground: the flare trades speed for a moment of less sink
      o.flare = pedal < -0.6 && o.agl < 6 ? min(1, o.flare + dt * 1.4) : max(0, o.flare - dt);
      air(wind, ground, o.x, o.y, o.z, a); o.lift = a.up;
      const sink = P.sink / max(0.5, cos(o.bank)) * (1 - 0.55 * o.flare), vx = sin(o.yaw) * o.v * (1 - 0.3 * o.flare) + a.wx, vz = cos(o.yaw) * o.v * (1 - 0.3 * o.flare) + a.wz;
      o.vs += (a.up - sink - o.vs) * min(1, dt * 3); o.x += vx * dt; o.z += vz * dt; o.y += o.vs * dt; o.speed = hypot(vx, vz); o.far += o.speed * dt;
      if (o.y > o.top) o.top = o.y; o.gain = o.top - o.y0;
      const g = ground(o.x, o.z); o.agl = o.y - g;
      if (o.t < run && o.agl < 0.4) { o.y = g + 0.4; o.agl = 0.4; o.vs = max(o.vs, 0); }
      if (o.agl <= 0) { o.y = g; o.agl = 0; o.landed = true; o.rough = -o.vs > LAND.soft || o.speed > LAND.fast; }
      return o;
    },
  };
  o.agl = y - ground(x, z); return o;
}
/** the wind a launch faces: it blows from the landing field toward the launch (so the take off runs into it), in map metres */
export function windOf(launch, land) { const dx = launch[0] - land[0], dz = launch[1] - land[1], d = hypot(dx, dz) || 1; return { x: dx / d * WIND, z: dz / d * WIND }; }
/** which way to face on the launch: into the wind */
export const facing = wind => atan2(-wind.x, -wind.z);
/** minutes and seconds of a flight, for the words after landing */
export const clock = t => [Math.floor(t / 60), Math.round(t % 60)];
export { PI };

// A tandem ticket buys one launch. Keep the single receipt shape until
// two different people are waiting. The old unowned ticket works once.
export function flightTicket(paid, n, rider) {
  if (Array.isArray(paid)) return paid.find(t => t?.n === n && t.rider === rider);
  if (paid?.n === n && (paid.rider == null || paid.rider === rider)) return paid;
}

export function addFlightTicket(paid, ticket) {
  if (!paid) return ticket;
  const waiting = (Array.isArray(paid) ? paid : [paid]).filter(t => t?.n === ticket.n && t.rider !== ticket.rider);
  if (!waiting.length) return ticket;
  // A frequent visitor can have the oldest unspent ticket. Retire
  // expired days and consumed launches, never somebody else's purchase.
  waiting.push(ticket);
  return waiting;
}

export function useFlightTicket(paid, ticket) {
  if (paid === ticket) return null;
  const left = paid.filter(t => t !== ticket);
  return left.length > 1 ? left : left[0] ?? null;
}
