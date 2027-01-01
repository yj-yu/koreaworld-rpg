import { encodeBook, decodeBook, maxLetters } from './book-code.js';
import { assignment, editions, next } from './report-route.js';
import { blank, history, stronger } from './report-run.js';
import { resumeInterview } from './report-quiz.js';

const prefix = 'PRESS1-';
const tuple = (row, n) => Array.isArray(row) && row.length === n;
const indexOK = i => Number.isInteger(i) && i >= 0 && i < editions.length;
function check(ok) {
  if (!ok) throw new RangeError('Invalid press notebook');
}

export function fresh() {
  return { current: 0, slots: editions.map(blank) };
}

// Answers are seat numbers. Check the bilingual source identity and
// option order before interpreting them, even on a different language.
function revision(job) {
  const rows = job.stories.map(variants => variants.map(story => [
    story.reference, story.minutes, story.cards.map(card => card.answer),
  ]));
  let value = 0;
  for (const char of JSON.stringify(rows)) value = (Math.imul(value, 31) + char.codePointAt(0)) >>> 0;
  return value;
}

export function saveRows(db, sources, en, memory) {
  const rows = [['press', db.sample, db.hash, memory.current]];
  for (const [i, slot] of memory.slots.entries()) {
    if (!slot.rows.length && !slot.pending && !slot.best && memory.current !== i) continue;
    const pending = slot.pending ? [slot.pending.action, slot.pending.quiz.save()] : null;
    const job = assignment(sources, i, en);
    check(job);
    rows.push([i, revision(job), slot.rows, slot.cursor, slot.best, pending]);
  }
  return rows;
}

export async function savePress(db, sources, en, memory, signal) {
  const code = await encodeBook(saveRows(db, sources, en, memory), signal);
  check(code.startsWith('BOOK1-'));
  const result = prefix + code.slice(6);
  check(result.length <= maxLetters);
  return result;
}

export function readSlot(db, job, row) {
  check(tuple(row, 6));
  const [index, version, rows, cursor, best, pending] = row;
  check(job && index === job.index && version === revision(job));
  check(Array.isArray(rows) && Number.isInteger(cursor) && cursor >= 0 && cursor <= rows.length);
  const full = history(db, job, rows);
  check(full);
  const previous = best === null ? null : history(db, job, best);
  check(best === null || previous?.complete);
  check(!full.complete || (previous && !stronger(full, previous)));
  const slot = { rows: structuredClone(rows), cursor, best: structuredClone(best), pending: null };
  if (pending !== null) {
    check(tuple(pending, 2));
    const [action, data] = pending;
    check(tuple(action, 2) && next(db, job, full.states[cursor], action));
    const story = job.stories[action[0]][action[1]];
    const quiz = resumeInterview(story, data);
    check(quiz);
    slot.pending = { story, action: action.slice(), quiz };
  }
  return slot;
}

export async function loadPress(db, sources, en, input, signal, pause = () => new Promise(resolve => setTimeout(resolve, 0))) {
  check(typeof input === 'string' && input.length <= maxLetters && input.trim().startsWith(prefix));
  const rows = await decodeBook('BOOK1-' + input.trim().slice(prefix.length), signal);
  check(rows.length > 1 && rows.length <= editions.length + 1 && tuple(rows[0], 4));
  const [tag, sample, hash, current] = rows[0];
  check(tag === 'press' && db.sample === sample && db.hash === hash && indexOK(current));
  const slots = new Map();
  for (const row of rows.slice(1)) {
    signal.throwIfAborted();
    check(tuple(row, 6) && indexOK(row[0]) && !slots.has(row[0]));
    const job = assignment(sources, row[0], en);
    slots.set(row[0], readSlot(db, job, row));
    await pause();
  }
  signal.throwIfAborted();
  check(slots.has(current));
  return { slots, current };
}

function routeData(slot) {
  const active = slot.pending;
  return [slot.rows, slot.cursor, active && [active.action, active.quiz.save()]];
}

export function preview(db, sources, en, memory, incoming) {
  const entries = [];
  for (const [i, slot] of incoming.slots) {
    const job = assignment(sources, i, en);
    const old = memory.slots[i];
    const run = history(db, job, slot.rows.slice(0, slot.cursor));
    const best = slot.best && history(db, job, slot.best);
    const localBest = old.best && history(db, job, old.best);
    const conflict = !!(old.pending || old.rows.length) &&
      JSON.stringify(routeData(old)) !== JSON.stringify(routeData(slot));
    entries.push({ i, job, run, best, conflict, improved: !!best && stronger(best, localBest),
      before: old.cursor, after: slot.cursor, draft: slot.pending?.story.name });
  }
  return entries;
}

// Sessions contain closures, so do not clone a running quiz by copying
// its object. Re-open accepted entries through the original readers.
export function mergePress(db, sources, en, memory, incoming, choices) {
  const slots = memory.slots.slice();
  let current = memory.current;
  for (const { i, job, improved } of preview(db, sources, en, memory, incoming)) {
    const mode = choices.get(i);
    if (mode !== 'best' && mode !== 'resume') continue;
    const old = memory.slots[i], slot = incoming.slots.get(i);
    const selected = mode === 'resume' ? slot : old;
    const best = improved ? slot.best : old.best;
    const [rows, cursor, pending] = routeData(selected);
    slots[i] = readSlot(db, job, [i, revision(job), rows, cursor, best, pending]);
    if (mode === 'resume' && incoming.current === i) current = i;
  }
  return { current, slots };
}
