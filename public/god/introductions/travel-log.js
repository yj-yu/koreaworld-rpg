import { relays } from './relay-stages.js';
import { relayBoard } from './relay-board.js';
import { bulletins } from './bulletins.js';
import { dispatch } from './contingency.js';
import { notebook, replay, status } from './encounter.js';
import { requests } from './neighbours.js';
import { shows, crew } from './crews.js';
import { assignmentBoard, inspect } from './allocation.js';
import { duets } from './duets.js';
import { duetBook } from './rendezvous.js';
import { files } from './casebook.js';
import { caseIndex, investigation } from './deduction.js';
import { readCard, criteria } from './postcards.js';

export const catalog = { solo: requests, crew: shows, pair: duets, cases: files, alerts: bulletins, relay: relays };
export const modes = Object.keys(catalog);
export const maxEntries = modes.reduce((n, mode) => n + catalog[mode].length, 0);

function requireEntry(ok) {
  if (!ok) throw new RangeError('Invalid notebook entry');
}
const inRange = (n, limit) => Number.isInteger(n) && n >= 0 && n < limit;
const tuple = (a, size) => Array.isArray(a) && a.length === size;

function recoverSolo(index, data) {
  requireEntry(tuple(data, 3));
  const [trail, cursor, records] = data;
  const stage = requests[index];
  requireEntry(Array.isArray(records) && records.length <= 256 &&
    Array.isArray(trail) && trail.length <= 6 && inRange(cursor, trail.length + 1));
  const book = notebook(stage);
  for (const path of records) {
    const result = replay(stage, path);
    requireEntry(result && status(stage, result) === 'done');
    for (const key of path) requireEntry(book.move(key));
    book.reset();
  }
  for (const key of trail) requireEntry(book.move(key));
  requireEntry(book.seek(cursor));
  const snap = book.snapshot();
  return { book, done: snap.records.length > 0, steps: cursor };
}

function recoverCrew(index, data) {
  requireEntry(tuple(data, 2) && tuple(data[0], 2));
  const [resume, confirmation] = data;
  const stage = crew(shows[index]);
  const board = assignmentBoard(stage, undefined, resume);
  if (confirmation !== null) requireEntry(inspect(stage, confirmation)?.ok);
  const steps = board.snapshot().picks.filter(n => n !== 0).length;
  return { stage, board, proof: confirmation?.slice() ?? null, done: !!confirmation, steps };
}

function recoverPair(index, data) {
  requireEntry(tuple(data, 4));
  const [resume, side, clock, time] = data;
  requireEntry(tuple(resume, 3) && inRange(side, 2) && typeof clock === 'boolean' && inRange(time, 180));
  const book = duetBook(duets[index], resume);
  const snap = book.snapshot();
  const steps = snap.states.reduce((n, s) => n + s.path.length, 0);
  return { book, side, clock, time, done: snap.medals.includes('meet'), steps };
}

export function recoverInvestigation(file, data) {
  requireEntry(tuple(data, 4) && tuple(data[0], 3));
  const [resume, page, compare, submitted] = data;
  const table = caseIndex(file);
  const journal = investigation(resume, table);
  const board = journal.attach(table).snapshot();
  requireEntry(inRange(page, Math.max(1, board.candidates.length)) &&
    (compare === null || inRange(compare, table.rows.length)) && typeof submitted === 'boolean');
  if (submitted) requireEntry(journal.completed() && table.judge(board) === 'solved');
  const steps = board.marks.filter(Boolean).length + board.legs.filter(Boolean).length;
  return { journal, page, compare, submitted, done: journal.completed(), steps };
}

function recoverBulletin(index, data) {
  requireEntry(tuple(data, 2) && tuple(data[0], 3) && inRange(data[1], 2));
  const desk = dispatch(bulletins[index], data[0]);
  requireEntry(desk.save() !== null);
  const { start, branches, high } = desk.snapshot();
  const steps = branches.reduce((n, b) => n + b.state.path.length - start.path.length, start.path.length);
  return { desk, side: data[1], steps, done: high != null };
}

function recoverRelay(index, data) {
  requireEntry(tuple(data, 4));
  const board = relayBoard(relays[index], data);
  requireEntry(board.save() !== null);
  const view = board.snapshot();
  return { board, done: !!view.best, steps: view.state.round };
}

const recover = { relay: recoverRelay, alerts: recoverBulletin, solo: recoverSolo, pair: recoverPair, crew: recoverCrew, cases: (i, data) => recoverInvestigation(files[i], data) };

function stamp(mode, index) {
  return mode + '/' + index;
}

function checkHeader(entry) {
  requireEntry(tuple(entry, 4));
  const [mode, index, , records] = entry;
  requireEntry(modes.includes(mode) && inRange(index, catalog[mode].length));
  requireEntry(Array.isArray(records) && records.length <= (mode === 'cases' || mode === 'relay' ? 0 : criteria(mode).length));
  return stamp(mode, index);
}

// Each high score is an ordinary public replay of this exact mission.
// It cannot mark a mission complete or replace an unrelated record.
export function restoreEntry(entry) {
  const key = checkHeader(entry);
  const [mode, index, data, records] = entry;
  const restored = recover[mode](index, data);
  const seen = new Set();
  const best = records.map(code => {
    const card = readCard(code);
    requireEntry(restored.done && card && card.mode === mode && card.index === index &&
      !seen.has(card.goal) && card.code === code);
    if (mode === 'alerts') requireEntry(card.metrics.reserve <= restored.desk.snapshot().high);
    seen.add(card.goal);
    return code;
  });
  return { key, mode, index, restored, best };
}

export function collect(ports, personal = []) {
  const result = [];
  const records = new Map();
  for (const card of personal) {
    const key = stamp(card.mode, card.index);
    if (!records.has(key)) records.set(key, []);
    records.get(key).push(card.code);
  }
  for (const mode of modes) {
    for (let index = 0; index < catalog[mode].length; index++) {
      const data = ports[mode].read(index);
      if (data != null) result.push([mode, index, data, records.get(stamp(mode, index)) || []]);
    }
  }
  return result;
}

function cancelled(signal) {
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
}

// Prepare all boards off-screen. A malformed final entry or a late
// cancellation leaves every live session and its records untouched.
export async function prepare(entries, ports, { signal, progress, pause } = {}) {
  requireEntry(Array.isArray(entries) && entries.length > 0 && entries.length <= maxEntries);
  const keys = new Set();
  for (const entry of entries) {
    const key = checkHeader(entry);
    requireEntry(!keys.has(key));
    keys.add(key);
  }
  const pending = [];
  for (const entry of entries) {
    cancelled(signal);
    pending.push(restoreEntry(entry));
    progress?.(pending.length, entries.length);
    if (pause) await pause();
  }
  cancelled(signal);
  const occupied = item => ports[item.mode].read(item.index) != null;
  const preview = pending.map(item => ({
    key: item.key, mode: item.mode, index: item.index, occupied: occupied(item),
    done: item.restored.done, steps: item.restored.steps, records: item.best.length,
  }));
  let used = false;
  function apply(selected, record) {
    cancelled(signal);
    if (used || !Array.isArray(selected) || selected.length === 0 ||
        selected.some(key => !keys.has(key))) return null;
    const insert = pending.filter(item => selected.includes(item.key));
    // Recheck the complete selection before making the first write.
    if (insert.some(occupied) || insert.length !== selected.length) return null;
    used = true;
    for (const item of insert) ports[item.mode].install(item.index, item.restored);
    for (const item of insert) for (const code of item.best) record(code);
    return insert.map(({ mode, index }) => ({ mode, index }));
  }
  return { preview, apply };
}
