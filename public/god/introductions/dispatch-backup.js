import { cases } from './dispatch-jobs.js';
import { manifests } from './dispatch-manifests.js';
import { emptyLog, dispatchSession } from './dispatch-session.js';
import { delivered, follow, reroute } from './dispatch-route.js';
import { complete, replay } from './dispatch-batch.js';
import { newShelf, categories } from './dispatch-shelf.js';
import { receive } from './dispatch-race.js';
import { blueprint, parseDesign } from './dispatch-design.js';
import { encodeBook, decodeBook, maxLetters } from './book-code.js';

const prefix = 'DESK1-';
const medals = ['finish', 'early', 'thrifty', 'safe', 'rescue'];
const pause = () => new Promise(resolve => setTimeout(resolve, 0));
const bounded = (i, limit) => Number.isInteger(i) && i >= 0 && i < limit;
const list = (value, limit) => Array.isArray(value) && value.length <= limit;
const tuple = (value, n) => list(value, n) && value.length === n;
function requireValid(condition) {
  if (!condition) throw new RangeError('Invalid desk record');
}

function writeSingle([index, slot]) {
  const { primary, drill, wins } = slot;
  return [index, primary.ids, primary.index, drill ? [drill.at, drill.moves.ids, drill.moves.index] : null,
    Array.from(wins, ([key, p]) => [key, p.ids, p.at ?? null, p.backup ?? null])];
}
function writeShelf(memory) {
  if (!memory) return null;
  return [memory.index, Array.from(memory.slots, ([index, slot]) =>
    [index, slot.ids, slot.cursor, slot.pinned ?? null, Array.from(slot.best)])];
}

export function deskData(db, log) {
  const draft = log.design && blueprint(log.design.job);
  const rival = log.rival ? [log.rival.code, writeShelf(log.rival.memory)] : null;
  return [['desk', db.sample, db.hash, log.current, !!log.bag, !!log.racing],
    Array.from(log.cases, writeSingle), writeShelf(log.multi), rival,
    draft && parseDesign(draft).job ? draft : null];
}

export async function exportDesk(db, log, signal) {
  // Reuse the bounded portable notebook compression, with a distinct
  // envelope so a player cannot import this as a regular mission book.
  const code = await encodeBook(deskData(db, log), signal);
  requireValid(code.startsWith('BOOK1-'));
  return prefix + code.slice(prefix.length);
}

function readSingle(db, row) {
  requireValid(tuple(row, 5));
  const [index, ids, cursor, drill, awards] = row;
  const job = cases[index];
  requireValid(bounded(index, cases.length) && list(ids, job.max) && bounded(cursor, ids.length + 1));
  requireValid(follow(db, job, ids));
  const slot = { primary: { ids, index: cursor }, drill: null, wins: new Map() };
  if (drill !== null) {
    requireValid(tuple(drill, 3));
    const [at, moves, position] = drill;
    const current = follow(db, job, ids.slice(0, cursor));
    requireValid(delivered(job, current) && list(moves, job.max) && bounded(position, moves.length + 1));
    const miss = reroute(db, job, current, at);
    requireValid(miss?.choices.length && follow(db, job, moves, miss.stranded));
    slot.drill = { at, moves: { ids: moves, index: position } };
  }
  // Re-earn every claimed stamp using the same transitions as the desk.
  // Records can come from different attempts, including a discarded branch.
  requireValid(list(awards, medals.length));
  for (const item of awards) {
    requireValid(tuple(item, 4));
    const [key, route, at, backup] = item;
    requireValid(medals.includes(key) && !slot.wins.has(key) && list(route, job.max));
    const scratch = emptyLog();
    scratch.current = index;
    const session = dispatchSession(db, scratch);
    for (const id of route) requireValid(session.take(id));
    if (key === 'rescue') {
      requireValid(list(backup, job.max) && session.drill(at));
      for (const id of backup) requireValid(session.take(id));
    } else requireValid(at === null && backup === null);
    const proof = scratch.cases.get(index).wins.get(key);
    requireValid(proof);
    slot.wins.set(key, proof);
  }
  return slot;
}

function readShelf(db, data, jobs) {
  requireValid(tuple(data, 2));
  const [index, slots] = data;
  requireValid(bounded(index, jobs.length) && list(slots, jobs.length));
  const shelf = newShelf();
  shelf.index = index;
  for (const row of slots) {
    requireValid(tuple(row, 5));
    const [id, ids, cursor, pinned, wins] = row;
    requireValid(bounded(id, jobs.length) && !shelf.slots.has(id));
    const job = jobs[id];
    const end = route => replay(db, job, route)?.at(-1);
    const verified = route => {
      const last = end(route);
      return last && complete(job, last);
    };
    requireValid(end(ids) && bounded(cursor, ids.length + 1));
    // The cursor may be inside an older redo branch. Keep a different
    // pinned route available if the player undoes the detour again.
    if (pinned !== null) requireValid(verified(pinned));
    requireValid(list(wins, categories.length));
    const best = new Map();
    for (const win of wins) {
      requireValid(tuple(win, 2) && categories.includes(win[0]) && !best.has(win[0]) && verified(win[1]));
      best.set(win[0], win[1]);
    }
    shelf.slots.set(id, { ids, cursor, pinned, best });
  }
  requireValid(!slots.length || shelf.slots.has(index));
  return shelf;
}

export async function restoreDesk(db, data, signal, yieldUI = pause) {
  signal.throwIfAborted();
  requireValid(tuple(data, 5) && tuple(data[0], 6));
  const [[tag, sample, hash, current, bag, racing], singles, multi, rival, draft] = data;
  requireValid(tag === 'desk' && sample === db.sample && hash === db.hash);
  requireValid(typeof bag === 'boolean' && typeof racing === 'boolean' && bounded(current, cases.length));
  requireValid(list(singles, cases.length));
  const log = emptyLog();
  Object.assign(log, { current, bag, racing });
  for (const row of singles) {
    requireValid(tuple(row, 5) && bounded(row[0], cases.length) && !log.cases.has(row[0]));
    log.cases.set(row[0], readSingle(db, row));
    await yieldUI();
    signal.throwIfAborted();
  }
  requireValid(log.cases.has(current));
  if (multi !== null) log.multi = readShelf(db, multi, manifests);
  if (rival !== null) {
    requireValid(tuple(rival, 2));
    const race = receive(db, rival[0]);
    requireValid(race);
    log.rival = { code: race.code, memory: readShelf(db, rival[1], [race.job]) };
  }
  requireValid((!racing || log.rival) && (!bag || log.multi));
  if (draft !== null) {
    const { job } = parseDesign(draft);
    requireValid(job);
    log.design = { job, past: [], future: [] };
  }
  return log;
}

export async function importDesk(db, input, signal) {
  requireValid(typeof input === 'string' && input.length <= maxLetters);
  const code = input.trim();
  requireValid(code.startsWith(prefix));
  const rows = await decodeBook('BOOK1-' + code.slice(prefix.length), signal);
  return restoreDesk(db, rows, signal);
}
