import { handling, progress, replay, complete } from './dispatch-batch.js';
import { recommendations } from './dispatch-search.js';

export const instructions = state => state.track.map(e => e.id);

// Use one half-open interval per activity. At the exact handover minute
// a parcel is no longer in the bag. At departure its fare is committed.
export function timeline(db, job, ids) {
  const states = replay(db, job, ids);
  if (!states) return null;
  const last = states.at(-1);
  const sections = [];
  let at = job.from, minute = job.open, spent = 0, carried = [];
  const deadlines = progress(job, last);
  function section(kind, end, turn, details = {}) {
    if (end > minute) sections.push({ kind, at, start: minute, end, spent, carried, turn, ...details });
    minute = end;
  }
  for (const [turn, event] of last.track.entries()) {
    section('wait', event.start, turn);
    if (typeof event.id === 'number') {
      section('pick', event.time, turn, { item: event.id });
      carried = [...carried, event.id];
    } else {
      const leg = db.byId.get(event.id);
      spent += leg.fare;
      section('ride', leg.arrive, turn, { destination: leg.to, fare: leg.fare });
      at = leg.to;
      for (const drop of event.deliveries) {
        section('deliver', drop.time, turn, { item: drop.index });
        carried = carried.filter(i => i !== drop.index);
      }
    }
  }
  const final = { kind: complete(job, last) ? 'finish' : 'stop', at, start: minute, end: minute,
    spent, carried, turn: ids.length };
  const markers = [...sections.map(e => e.start), minute];
  return { sections, final, markers, deadlines, open: job.open, end: minute, states };
}

export function inspect(chart, minute) {
  if (!Number.isInteger(minute) || minute < chart.open || minute > chart.end) return null;
  const section = chart.sections.find(e => e.start <= minute && minute < e.end) ?? chart.final;
  const phases = chart.deadlines.map(({ received, arrival }) => {
    if (arrival != null && minute >= arrival) return 'done';
    if (received != null && minute >= received) return 'aboard';
    return 'waiting';
  });
  const fraction = section.end === section.start ? 1 : (minute - section.start) / (section.end - section.start);
  return { ...section, minute, fraction, phases };
}

export function handoffs(chart, i) {
  const item = chart.deadlines[i];
  if (!item) return null;
  return { pickup: item.received == null ? null : item.received - handling,
    drop: item.arrival == null ? null : item.arrival - handling };
}

// If a choice makes completion impossible, feasibility cannot return
// later along the same legal history. Binary search finds the latest
// recoverable prefix, including pickups at the current terminal.
export async function repair(db, job, state, signal, pause) {
  const book = replay(db, job, instructions(state));
  if (signal.aborted || !book || complete(job, book.at(-1))) return null;
  let lo = 0, hi = book.length - 1, answer = null;
  while (lo <= hi) {
    const index = answer === null && hi === book.length - 1 ? hi : Math.floor((lo + hi) / 2);
    const routes = await recommendations(db, job, book[index], signal, pause);
    if (signal.aborted || !routes) return null;
    if (routes.length) {
      answer = { index, prefix: book[index], routes, back: book.length - 1 - index };
      lo = index + 1;
    } else hi = index - 1;
  }
  return answer;
}

export function departureDiff(a, b, start) {
  const first = a.track[start], second = b.track[start];
  if (!first || !second) return null;
  return {
    oldId: first.id, newId: second.id,
    oldTime: first.start, newTime: second.start,
    difference: second.start - first.start,
  };
}
