import { challenge, dayNumber, koreaDay, nearby } from './calendar.js';
import { delivered, replay, shift, limit } from './floor.js';
import { compare } from './pacing.js';

const prefix = 'moonware.rally.v1';
const slots = 28;

export function ticket(game, path) {
  const state = replay(game.board, path);
  if (!state || !delivered(game.board, state)) return null;
  return ['KDR1', game.day, game.tier, path].join('/');
}

export function entrant(game, path) {
  const state = replay(game.board, path);
  if (!state || !delivered(game.board, state)) return null;
  return { path, pushes: state.pushes, moves: state.moves };
}

export function readTicket(code) {
  if (typeof code !== 'string' || code.length > limit + 20) return null;
  const fields = code.split('/');
  if (fields.length !== 4 || fields[0] !== 'KDR1' || !/^[012]$/.test(fields[2])) return null;
  const game = challenge(fields[1], Number(fields[2]));
  if (!game || ticket(game, fields[3]) !== code) return null;
  return { game, record: entrant(game, fields[3]) };
}

export function standings(runs, priority) {
  const rows = runs.map((run, seat) => ({ ...run, seat }));
  rows.sort((a, b) => compare(a, b, priority));
  rows.forEach((row, i) => {
    row.rank = i && !compare(row, rows[i - 1], priority) ? rows[i - 1].rank : i + 1;
  });
  return rows;
}

function read(storage) {
  try {
    const raw = storage?.getItem(prefix);
    if (raw && raw.length <= 500000) {
      const data = JSON.parse(raw);
      if (Array.isArray(data)) return data.filter(item => dayNumber(item?.day) !== null &&
        Number.isInteger(item.tier) && item.tier >= 0 && item.tier <= 2 &&
        [item.path, item.pushes, item.steps].every(path =>
          typeof path === 'string' && path.length <= limit && !/[^URDL]/.test(path))).slice(0, 3 * slots);
    }
  } catch { /* Play in memory if local history is unavailable. */ }
  return [];
}

function match(row, game) {
  return row.day === game.day && row.tier === game.tier;
}

export function rally(storage, today = koreaDay()) {
  let records = read(storage);
  let game, current, best, guests = [];
  let stored = false;
  function open(day, tier) {
    const next = challenge(day, tier);
    if (!next) return false;
    const last = records.find(row => match(row, next));
    const session = shift(next.board, last?.path) ?? shift(next.board);
    game = next;
    current = session;
    best = {
      pushes: entrant(next, last?.pushes),
      steps: entrant(next, last?.steps),
    };
    guests = [];
    return true;
  }
  if (!open(today, 0)) return null;
  function save() {
    const win = entrant(game, current.path);
    for (const key of ['pushes', 'steps']) {
      if (win && (!best[key] || compare(win, best[key], key) < 0)) best[key] = win;
    }
    const entry = {
      day: game.day, tier: game.tier, path: current.path,
      pushes: best.pushes?.path ?? '', steps: best.steps?.path ?? '',
    };
    records = [entry, ...records.filter(row => !match(row, game))];
    // A new day evicts whole dates, never one of the three runs of a day.
    const keep = new Set([...new Set(records.map(row => row.day))].slice(0, slots));
    records = records.filter(row => keep.has(row.day));
    try {
      if (storage) {
        storage.setItem(prefix, JSON.stringify(records));
        stored = true;
      }
    } catch { stored = false; }
  }
  function play(action, value) {
    if (!['apply', 'undo', 'redo', 'walk'].includes(action) || !current[action](value)) return false;
    save();
    return true;
  }
  function reset() {
    current = shift(game.board);
    save();
  }
  function invite(code) {
    const data = readTicket(code);
    if (!data) return 'invalid';
    if (!match(data.game, game)) return 'different';
    if (guests.some(row => row.path === data.record.path)) return 'duplicate';
    if (guests.length >= 3) return 'full';
    guests.push(data.record);
    return 'accepted';
  }
  // Compare trusted replays, never totals supplied by the sender.
  function ranking(priority) {
    const own = best[priority];
    const list = standings(own ? [own, ...guests] : guests, priority);
    return list.map(row => ({ ...row, place: own ? row.seat : row.seat + 1 }));
  }
  function week(end = today) {
    const days = [];
    for (let offset = -6; offset <= 0; offset++) {
      const day = nearby(end, offset);
      if (!day) continue;
      const entries = records.filter(row => row.day === day && row.pushes);
      const marks = [0, 1, 2].map(tier => {
        const row = entries.find(item => item.tier === tier);
        if (!row) return null;
        const plan = challenge(day, tier);
        if (!plan) return null;
        const record = entrant(plan, row.pushes);
        return record && { ...record, target: plan.target };
      });
      days.push({ day, marks });
    }
    return days;
  }
  return {
    get game() { return game; },
    get current() { return current; },
    get best() { return { ...best }; },
    get complete() { return delivered(game.board, current.state); },
    get stored() { return stored; },
    get guestCount() { return guests.length; },
    clearGuests() { guests = []; },
    open, reset, play, week, ranking, invite,
  };
}
