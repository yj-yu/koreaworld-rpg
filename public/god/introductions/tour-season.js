import { encodeBook, decodeBook, maxLetters } from './book-code.js';
import { dates } from './tour-dates.js';
import { booking, compareShow } from './tour-booking.js';
import { assess } from './tour-coach.js';
import { contracts } from './tour-cover.js';
import { rehearsal } from './tour-standby.js';
import { compareDrill, readReport } from './tour-incident.js';

function requireValue(valid) {
  if (!valid) throw new RangeError('Invalid concert tour');
}
const tuple = (value, n) => Array.isArray(value) && value.length === n;
const bounded = (n, limit) => Number.isInteger(n) && n >= 0 && n < limit;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Number the services within a specific timetable so a complete editing
// history for twelve venues fits in a single notebook envelope.
function tickets(picks, job, convert) {
  requireValue(tuple(picks, job.crew.length));
  function route(ids) {
    requireValue(tuple(ids, 1) || tuple(ids, 2));
    return ids.map(convert);
  }
  return picks.map(p => {
    if (p === null) return null;
    requireValue(tuple(p, 3) && Number.isInteger(p[0]));
    return [p[0], route(p[1]), route(p[2])];
  });
}

export function seasonData(db, saved) {
  const lookup = new Map([...db.byId.keys()].sort().map((id, i) => [id, i]));
  const rows = [];
  dates.forEach((job, i) => {
    const game = saved.games.get(i);
    if (!game) return;
    const pack = picks => tickets(picks, job, id => lookup.get(id));
    const { priority, delay, cursor, states, high, recent } = game.snapshot();
    const proof = saved.drills.get(i)?.proof;
    rows.push([i, priority, delay, cursor, states.map(pack), high, recent,
      proof ? [proof[0], pack(proof[1]), proof[2], proof[3]] : null]);
  });
  return [['tour', db.sample, db.hash, saved.index], rows, saved.rescues.map(r => r.code)];
}

export async function saveSeason(db, saved, signal) {
  return (await encodeBook(seasonData(db, saved), signal)).replace(/^BOOK1-/, 'TOUR1-');
}

function replay(db, job, proof, unpack) {
  requireValue(tuple(proof, 4));
  const [cushion, packed, masks, moves] = proof;
  requireValue(bounded(cushion, 361) && tuple(masks, job.crew.length) &&
    Array.isArray(moves) && moves.length <= 120);
  const picks = unpack(packed);
  requireValue(assess(db, job, picks)?.complete);
  const cache = new Map();
  const members = picks.map((pin, i) =>
    contracts(db, job, i, cushion, pin, cache).find(c => c.mask === masks[i]));
  requireValue(members.every(Boolean) && members.reduce((sum, m) => sum + m.need, 0) <= job.budget);
  const run = rehearsal(db, job, { members }, cushion);
  let streak = 0, current = 0;
  for (const move of moves) {
    const result = run.pick(move);
    requireValue(result);
    current = result === 'ok' ? current + 1 : 0;
    streak = Math.max(current, streak);
  }
  requireValue(run.total && !run.current());
  return { first: run.firstTry, total: run.total, streak, proof: [cushion, picks, masks, moves] };
}

export async function readSeason(db, input, signal) {
  signal?.throwIfAborted();
  requireValue(typeof input === 'string' && input.length <= maxLetters && input.trim().startsWith('TOUR1-'));
  const data = await decodeBook(input.trim().replace(/^TOUR1-/, 'BOOK1-'), signal);
  requireValue(tuple(data, 3));
  const [header, rows, reports] = data;
  requireValue(tuple(header, 4) && header[0] === 'tour' && header[1] === db.sample &&
    header[2] === db.hash && bounded(header[3], dates.length));
  requireValue(Array.isArray(rows) && rows.length <= dates.length &&
    Array.isArray(reports) && reports.length <= 12);
  const ids = [...db.byId.keys()].sort();
  const games = new Map(), drills = new Map(), rescues = [];
  let previous = -1;
  for (const row of rows) {
    requireValue(tuple(row, 8));
    const [i, priority, delay, cursor, packed, high, recent, proof] = row;
    requireValue(bounded(i, dates.length) && i > previous && Array.isArray(packed) && packed.length <= 41);
    previous = i;
    const unpack = picks => tickets(picks, dates[i], n => {
      requireValue(bounded(n, ids.length));
      return ids[n];
    });
    games.set(i, booking(db, i, { priority, delay, cursor, states: packed.map(unpack), high, recent }));
    if (proof !== null) drills.set(i, replay(db, dates[i], proof, unpack));
  }
  requireValue(games.has(header[3]));
  for (const code of reports) {
    const result = readReport(db, code);
    requireValue(result && !rescues.some(r => r.key === result.key));
    rescues.push(result);
  }
  const saved = { games, drills, rescues, index: header[3] };
  requireValue(same(seasonData(db, saved), data));
  return saved;
}

function draft(game) {
  const { priority, delay, cursor, states } = game.snapshot();
  return [priority, delay, cursor, states];
}
function started(game) {
  return game && (game.canRedo || game.canUndo || game.picks.some(Boolean) ||
    game.delay || game.priority !== 'cost' || game.last);
}

export function previewSeason(db, local, incoming) {
  const conflicts = [], selected = new Set();
  const before = seasonData(db, local);
  const original = { ...local };
  for (const [i, game] of incoming.games) {
    const old = local.games.get(i);
    if (!started(old)) selected.add(i);
    else if (started(game) && (!same(draft(old), draft(game)) ||
      (game.last && old.last && game.last.code !== old.last.code))) conflicts.push(i);
  }
  const reports = new Map(local.rescues.map(r => [r.key, r]));
  for (const r of incoming.rescues) {
    const prior = reports.get(r.key);
    if (!prior || compareDrill(r, prior) < 0) reports.set(r.key, r);
  }
  const overflow = Math.max(0, reports.size - 12);
  let after;
  function apply(preferIncoming = false) {
    requireValue(!after && same(before, seasonData(db, local)));
    const games = new Map(local.games), drills = new Map(local.drills);
    for (const [i, next] of incoming.games) {
      const old = games.get(i);
      const preferred = !old || selected.has(i) ? next : old;
      const state = preferred.snapshot();
      const best = [old?.best, next.best].filter(Boolean).sort(compareShow)[0];
      state.high = best?.code ?? null;
      state.recent ??= old?.last?.code ?? next.last?.code ?? null;
      games.set(i, booking(db, i, state));
      const a = drills.get(i), b = incoming.drills.get(i);
      if (b && (!a || a.streak < b.streak || (a.streak === b.streak && a.first < b.first))) drills.set(i, b);
    }
    const order = preferIncoming ? [...incoming.rescues, ...local.rescues] : [...local.rescues, ...incoming.rescues];
    const rescues = [...new Set(order.map(r => r.key))].slice(0, 12).map(k => reports.get(k));
    const merged = { index: incoming.index, games, drills, rescues };
    after = seasonData(db, merged);
    Object.assign(local, merged);
  }
  function undo() {
    requireValue(after && same(after, seasonData(db, local)));
    Object.assign(local, original);
    after = null;
  }
  return { conflicts, selected, overflow, apply, undo };
}
