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
  const row = real?.hub?.(h.key, n, n * h.period, h.period);
  return departure(h, n, now, row);
}

function departure(h, n, now, row) {
  const at = n * h.period, i = (n * h.step % h.gates.length + h.gates.length) % h.gates.length, gate = h.gates[i];
  const dest = row?.dest || fallback(h, n), no = row?.no || 100 + (n % 180 + 180) % 180;
  return tick({
    hub: true, slot: n, start: at - 102, at, dest, number: 'KO' + no, time: row?.time || new Date((at + KST) * 1000).toISOString().slice(11, 16), real: !!row,
    gate: gate.gate, frame: gate, letter: letterOf(h.plan, no),
    left: 0, open: false, shut: 0, next: 0, elapsed: 0,
  }, now);
}

function tick(row, now) {
  const left = row.at - now;
  row.left = Math.ceil(left);
  row.open = left <= OPEN && left > SHUT;
  row.shut = Math.max(0, left - SHUT);
  row.next = Math.max(0, Math.ceil(left - OPEN));
  // The clock of the ordinary gate hall: 6 the bridge stands ready, 102 departure.
  row.elapsed = left > OPEN + 8 ? 1 : Math.max(6.01, 102 - left);
  return row;
}
const fallback = (h, n) => h.home[(n % h.home.length + h.home.length) % h.home.length];

// The apron needs just the departure instant for each parked aircraft.
// Keep the same one-minute turnaround as the staffed gate.
export function gateSlot(h, i, now) {
  const G = h.gates.length, first = Math.ceil((now - GONE) / h.period);
  return first + ((h.back[i] - first) % G + G) % G;
}

export function atGate(h, frame, now, real, display) {
  const n = gateSlot(h, h.gates.indexOf(frame), now);
  // Only the stand lends its own mutable row. Ticket callers omit it.
  if (display?.slot === n && display.frame === frame) return tick(display, now);
  return flight(h, n, now, real);
}

// Pilots and crew need only the first domestic departure in the window.
export function nextDomestic(h, now, real) {
  const first = Math.ceil((now + 190) / h.period);
  for (let i = 0; i < 60; i++) {
    // Do not format tickets or assign counters to rejected overseas
    // flights. Missing rows still use the domestic game schedule.
    const n = first + i, row = real?.hub?.(h.key, n, n * h.period, h.period);
    if (!row?.dest?.abroad) return departure(h, n, now, row);
  }
}
/** Departures from now on, soonest first. */
export function upcoming(h, now, real, count, from = 0) {
  const out = []; for (let n = Math.ceil((now + from) / h.period); out.length < count; n++) out.push(flight(h, n, now, real));
  return out;
}

// A board displays a rolling window, not the second-by-second clock on
// the passenger's pass. Track each boundary by slot so time corrections
// in either direction also invalidate the list. Keep no flight objects.
export function boardRows(state, h, now, real, version, english) {
  const period = h.period, first = Math.ceil((now + 4) / period);
  const open = Math.floor((now + OPEN) / period), shut = Math.floor((now + SHUT) / period);
  // ceil(at - now) < 200 for the gate note, > 180 for the counter.
  const soon = Math.floor((now + 199) / period), counter = Math.floor((now + 180) / period);
  if (state.first === first && state.open === open && state.shut === shut &&
      state.soon === soon && state.counter === counter &&
      state.version === version && state.english === english) return;
  const rows = upcoming(h, now, real, 26, 4);
  state.first = first; state.open = open; state.shut = shut;
  state.soon = soon; state.counter = counter;
  state.version = version; state.english = english;
  return rows;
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
