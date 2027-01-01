import { replayTrip, maxTurns, startTrip } from './south-road.js';
import { preferences, rankTrips, tally } from './south-guide.js';
import { maxActions } from './south-docks.js';

// Codes contain commands only. No city save, names, wallet or computed
// results. Resuming keeps redo history. A race never carries a redo branch.
const maxToken = 5 + maxActions;
export const maxTicket = (maxTurns * (maxToken + 1) + 32) * 2;

function commands(s) {
  const ids = s.log.map(a => a.id);
  if (s.end === 'jump' || s.end === 'fly') ids.push(s.end);
  return ids;
}

export function raceCode(s, priority) {
  if (!s || s.at !== 'cape' || !preferences.includes(priority)) return null;
  return ['RACE1', priority, ...commands(s)].join('.');
}

export function tripCode({ book, cursor, opponent }) {
  const result = ['TRIP1', cursor, ...commands(book.at(-1))].join('.');
  return opponent ? result + '~' + raceCode(opponent.finish, opponent.priority) : result;
}

function parseMoves(parts) {
  if (parts.length > maxTurns || parts.some(id => !id || id.length > maxToken)) return null;
  return replayTrip(parts);
}

function parseRace(raw) {
  const [kind, priority, ...ids] = raw.split('.');
  if (kind !== 'RACE1' || !preferences.includes(priority)) return null;
  const timeline = parseMoves(ids);
  const finish = timeline?.at(-1);
  if (finish?.at !== 'cape') return null;
  return { priority, finish, timeline };
}

export function readTicket(raw) {
  if (typeof raw !== 'string' || !raw || raw.length > maxTicket || /[^a-zA-Z0-9.~\-]/.test(raw)) return null;
  const parts = raw.split('~');
  if (parts.length > 2) return null;
  if (raw.startsWith('RACE1.')) {
    if (parts.length !== 1) return null;
    const opponent = parseRace(raw);
    return opponent ? { race: true, opponent, book: [startTrip()], cursor: 0 } : null;
  }
  const [kind, index, ...ids] = parts[0].split('.');
  if (kind !== 'TRIP1' || !/^(0|[1-9][0-9]?)$/.test(index) || Number(index) > ids.length) return null;
  const book = parseMoves(ids);
  if (!book) return null;
  const opponent = parts.length === 2 ? parseRace(parts[1]) : null;
  if (parts.length === 2 && !opponent) return null;
  return { race: false, opponent, book, cursor: Number(index) };
}

// First arrival is comparable even if the two travellers work different
// shifts at a stop. A later detour never rewrites an earlier split.
export function arrivals(book, cursor = book.length - 1) {
  const stops = new Map();
  for (let i = 0; i <= cursor; i++) {
    const s = book[i];
    if (!stops.has(s.at)) stops.set(s.at, s);
  }
  return stops;
}

export function splits({ book, cursor, opponent }) {
  if (!opponent) return [];
  const other = arrivals(opponent.timeline);
  const results = [];
  for (const [at, s] of arrivals(book, cursor)) {
    if (at === 'seoul' || !other.has(at)) continue;
    const a = tally(s), b = tally(other.get(at));
    results.push({ at, minutes: a.time - b.time, money: a.money - b.money,
      work: a.work - b.work, friends: a.friends - b.friends });
  }
  return results;
}

export function verdict(state, opponent) {
  if (!opponent || state.at !== 'cape') return null;
  const diff = rankTrips(tally(state), tally(opponent.finish), opponent.priority);
  return diff < 0 ? 'won' : diff > 0 ? 'lost' : 'tie';
}

// Position of the reference run at the player's game minute. Show the
// actual gap before boarding rather than counting waits as travel.
export function pacer(opponent, minute) {
  const { timeline } = opponent;
  const index = timeline.findIndex(s => s.time > minute);
  if (index < 0) return { at: 'cape', kind: 'finished', until: opponent.finish.time };
  if (!index) return { at: 'seoul', kind: 'wait', until: timeline[0].time };
  const next = timeline[index].log.at(-1);
  if (minute < next.depart) return { at: next.from, kind: 'wait', until: next.depart };
  return { at: next.from, kind: next.kind, to: next.to, until: next.time };
}

export function raceRecords() {
  const best = new Map();
  return {
    record(s) {
      if (s.at !== 'cape') return [];
      const improved = [];
      for (const key of preferences) {
        const old = best.get(key);
        if (old && rankTrips(tally(s), tally(old), key) >= 0) continue;
        best.set(key, s);
        improved.push(key);
      }
      return improved;
    },
    get(key) { return best.get(key) || null; },
  };
}
