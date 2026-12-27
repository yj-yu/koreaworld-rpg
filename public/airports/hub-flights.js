// Which flight leaves from which gate of the big terminals, and when. Pure: every player at a terminal gets the same answer.
// A terminal sends a flight every `period` seconds, far more often than the real one, and goes round its gates in a fixed order.
// Each departure carries a real flight of the current hour from the published timetable (timetable.js). Gates are assigned here:
// the timetable names none.
import { gateFrame, hubPlan, letterOf } from './hubs.js';
import { point, airports } from './layout.js';
export const OPEN = 150, SHUT = 12, GONE = 60;
const KST = 9 * 3600, frames = new WeakMap(), gcd = (a, b) => b ? gcd(b, a % b) : a;

/** Gates of a terminal of layout.js as frames for boarding.js, or null for a terminal with the ordinary gate hall. */
export function hubOf(field, t) {
  let h = frames.get(t);
  if (h === undefined) {
    const plan = hubPlan(field.code, t.label);
    if (plan) {
      const gates = plan.gates.map(g => gateFrame(t, g)), G = gates.length;
      let step = Math.max(1, Math.round(G * .38)); while (gcd(step, G) > 1) step++;
      const back = []; for (let i = 0; i < G; i++) back[i * step % G] = i;
      h = { field, t, plan, gates, step, back, key: field.code + t.label, period: plan.period, world: (d, k) => point(t, d, k), home: airports.filter(a => ['CJU', 'PUS', 'KWJ', 'USN', 'RSU', 'GMP'].includes(a.code) && a !== field) };
    } else h = null;
    frames.set(t, h);
  }
  return h;
}

export function flight(h, n, now, real) {
  const at = n * h.period, i = (n * h.step % h.gates.length + h.gates.length) % h.gates.length, gate = h.gates[i], left = at - now;
  const row = real?.hub?.(h.key, n, at, h.period) || null;
  const dest = row?.dest || fallback(h, n), no = row?.no || 100 + (n % 180 + 180) % 180;
  return {
    hub: true, slot: n, start: at - 102, at, dest, number: 'KO' + no, time: row?.time || new Date((at + KST) * 1000).toISOString().slice(11, 16), real: !!row,
    gate: gate.gate, frame: gate, letter: letterOf(h.plan, no), left: Math.ceil(left), open: left <= OPEN && left > SHUT, shut: Math.max(0, left - SHUT), next: Math.max(0, Math.ceil(left - OPEN)),
    // The clock of the ordinary gate hall: 6 the bridge stands ready, 102 departure.
    elapsed: left > OPEN + 8 ? 1 : Math.max(6.01, 102 - left),
  };
}
const fallback = (h, n) => h.home[(n % h.home.length + h.home.length) % h.home.length];

/** The flight a gate is dealing with now: the one that has just left, for a minute, then its next one. */
export function atGate(h, frame, now, real) {
  const G = h.gates.length, first = Math.ceil((now - GONE) / h.period), r = h.back[h.gates.indexOf(frame)];
  return flight(h, first + ((r - first) % G + G) % G, now, real);
}
/** Departures from now on, soonest first. */
export function upcoming(h, now, real, count, from = 0) {
  const out = []; for (let n = Math.ceil((now + from) / h.period); out.length < count; n++) out.push(flight(h, n, now, real));
  return out;
}
/** A gate where an arriving aircraft disturbs no departure: nothing leaves there from the time it lands until it has emptied. */
export function freeGate(h, seed, from, to) {
  const G = h.gates.length;
  for (let j = 0; j < G; j++) {
    const i = ((seed + j) % G + G) % G, r = h.back[i], first = Math.ceil(from / h.period), n = first + ((r - first) % G + G) % G;
    if (n * h.period > to) return h.gates[i];
  }
  return h.gates[((seed % G) + G) % G];
}
