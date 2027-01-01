import { situation } from '../people/session.js';
import { journey } from '../people/journey.js';
import { cases } from './cases.js';

export const eventNames = {
  departure: ['첫 버스 출발', 'First bus'],
  alight: ['첫 하차', 'First stop'],
  ready: ['환승 준비 끝', 'Ready to transfer'],
  leave: ['환승편 출발', 'Connection leaves'],
  arrival: ['목적지 도착', 'Arrival'],
  contact: ['뒷이야기 시작', 'Final scene starts'],
  ending: ['뒷이야기 끝', 'Final scene ends']
};

export const partNames = {
  firstRide: ['교차로까지', 'To crossing'],
  signal: ['신호 대기', 'Red light'],
  ride: ['정류장까지', 'To stop'],
  change: ['환승 도보', 'Transfer walk'],
  platform: ['승차 준비', 'Boarding'],
  wait: ['정류장 대기', 'Bus wait'],
  transfer: ['환승 버스', 'Second bus'],
  walk: ['마지막 도보', 'Final walk'],
  early: ['약속 대기', 'Early wait'],
  meeting: ['만남', 'Meeting'],
  instead: ['달라진 약속', 'Change of plans']
};

function stamp(trip, type) {
  if (type === 'ready' || type === 'leave') return trip.connection?.[type];
  return trip[type];
}

function fragments(trip, lo, hi) {
  const spans = trip.legs.filter(leg => leg.start >= lo && leg.end <= hi);
  if (!spans.length || spans[0].start !== lo || spans.at(-1).end !== hi) {
    throw new RangeError('Clue crosses a partial leg');
  }
  return spans.map(({ kind, start, end, meters }) => ({ kind, length: end - start, meters }));
}

export function archive(level, hold) {
  const scene = situation(level);
  const { rows, intro, note } = cases[level];
  const cards = [], trips = [];
  // Build the same evidence against both runs so that the comparison
  // diagram can attribute a change to the correct rider and milestone.
  rows.forEach((row, who) => {
    const trip = journey(scene, who, hold);
    const alternative = journey(scene, who, !hold);
    trips.push(trip);
    const offset = cards.length;
    const entries = row.split(' ');
    entries.forEach((entry, j) => {
      const kind = entry.slice(1);
      const sign = entry[0] === '+' ? 1 : -1;
      const link = j - sign;
      const anchor = entries[link] === undefined;
      const baseKind = anchor ? sign > 0 ? 'departure' : 'ending' : entries[link].slice(1);
      const time = stamp(trip, kind);
      const base = stamp(trip, baseKind);
      const distance = (time - base) * sign;
      if (!Number.isInteger(distance) || distance <= 0) throw new RangeError('Invalid clue direction');
      cards.push({
        id: offset + j, who, kind, sign,
        depends: anchor ? null : offset + link,
        baseKind, anchor: anchor ? base : null,
        time, opposite: stamp(alternative, kind), distance,
        pieces: fragments(trip, Math.min(base, time), Math.max(base, time))
      });
    });
  });
  const stamps = cards.map(card => card.time).sort((a, b) => a - b);
  if (new Set(stamps).size !== cards.length) throw new Error('Duplicate stamp');
  // Deal round-robin from alternating ends of each traveler's packet.
  const packets = trips.map((_, i) => cards.filter(card => card.who === i).map(card => card.id));
  const order = [];
  while (order.length < cards.length) {
    for (const i of [1, 2, 0]) {
      if (!packets[i].length) continue;
      order.push(order.length % 2 ? packets[i].shift() : packets[i].pop());
    }
  }
  return { level, hold, scene, trips, cards, stamps, order, intro, note };
}

export function place(board, card, slot) {
  if (!Number.isInteger(card) || !Number.isInteger(slot) ||
      card < 0 || slot < 0 || card >= board.length || slot >= board.length) return null;
  const next = board.slice();
  const old = board.indexOf(card);
  if (old === slot) next[slot] = null;
  else {
    if (old >= 0) next[old] = board[slot];
    next[slot] = card;
  }
  return next;
}

export function check(file, board) {
  const differences = board.map((id, i) => id === null ? null : file.stamps[i] - file.cards[id].time);
  const full = differences.every(n => n !== null);
  const exact = differences.filter(n => n === 0).length;
  return {
    full, exact, differences, perfect: exact === file.cards.length,
    seconds: full ? differences.reduce((sum, n) => sum + Math.abs(n), 0) : null
  };
}

// A forward or backward chain always reaches a stamped root. No guess,
// appearance order or lookup of a hidden answer is needed for a hint.
export function deduce(file, id) {
  const steps = [];
  const seen = new Set();
  let current = id;
  while (current !== null) {
    if (!file.cards[current] || seen.has(current)) throw new Error('Broken chain');
    seen.add(current);
    steps.push(file.cards[current]);
    current = file.cards[current].depends;
  }
  steps.reverse();
  let time = steps[0].anchor;
  const work = steps.map(card => {
    const start = time;
    time += card.sign * card.pieces.reduce((sum, piece) => sum + piece.length, 0);
    return { card, start, end: time };
  });
  return { work, target: file.stamps.indexOf(time) };
}

export function nextClue(file, board, id) {
  // Follow prerequisites first so a guided move never dislodges a correct
  // placement and at least one additional stamp matches on each step.
  for (const start of [id, ...file.order]) {
    const { work } = deduce(file, start);
    for (const step of work) {
      const slot = file.stamps.indexOf(step.end);
      if (board[slot] !== step.card.id) {
        return { id: step.card.id, slot, start: step.start };
      }
    }
  }
  return null;
}
