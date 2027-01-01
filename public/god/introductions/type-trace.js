import { fingerprint } from './city-chain.js';
import { investigation } from './hangul.js';

// Keep playing even after a very long attempt, but never silently send
// a truncated solution. Only accepted moves belong to a recording.
export const traceLimit = 512;
const verbs = { step: 's', rewind: 'r', flag: 'f', tip: 'h', submit: 'v' };
const names = new Map(Object.entries(verbs).map(([key, value]) => [value, key]));

export function tracedBook(puzzle) {
  const book = investigation(puzzle);
  const moves = [];
  let advice = null, exceeded = false;
  function perform(verb, arg) {
    const before = book.view();
    if (verb === 'tip' && (advice || (!before.choices.length && !puzzle.damaged && !before.result))) return null;
    if (!['submit', 'tip'].includes(verb) && !Number.isSafeInteger(arg)) return false;
    const accepted = book[verb](arg);
    if (!accepted) return accepted;
    advice = verb === 'tip' ? accepted : null;
    if (moves.length >= traceLimit) exceeded = true;
    else moves.push(verbs[verb] + (arg === undefined ? '' : arg.toString(36)));
    return accepted;
  }
  return {
    view: book.view, step: id => perform('step', id), rewind: i => perform('rewind', i),
    flag: i => perform('flag', i), submit: () => perform('submit'), tip: () => perform('tip'),
    advice: () => advice && { ...advice }, trace: () => exceeded ? null : moves.slice(),
  };
}

function packet(source, stamp, moves) {
  const payload = [source, stamp.toString(36), moves.join('.')].join('/');
  return 'TRACE1/' + payload + '/' + fingerprint(payload).toString(36);
}

export function recordCase(file) {
  const moves = file.book.trace();
  if (!moves?.length) return null;
  return packet(file.source, fingerprint(file.puzzle), moves);
}

export function traceSource(text) {
  if (typeof text !== 'string' || text.length > 3100) return null;
  const parts = text.split('/');
  if (parts.length !== 5 || parts[0] !== 'TRACE1' || parts[1].length > 360) return null;
  if (fingerprint(parts.slice(1, 4).join('/')).toString(36) !== parts[4]) return null;
  return parts[1];
}

function capture(book, verb, arg, steps, returns) {
  const { path, flagged, attempts, hints, result, count } = book.view();
  return { verb, arg, steps, returns, path, flagged, attempts, hints, result, count, advice: book.advice() };
}

export function replayTrace(puzzle, source, text, stop = null) {
  if (!source || traceSource(text) !== source) return null;
  const [, , stamp, raw] = text.split('/');
  const moves = raw.split('.');
  if (moves.length > traceLimit || stamp !== fingerprint(puzzle).toString(36)) return null;
  if (stop !== null && (!Number.isInteger(stop) || stop < 0 || stop > moves.length)) return null;
  const book = tracedBook(puzzle);
  const frames = [capture(book, 'start', null, 0, 0)];
  let steps = 0, returns = 0;
  for (const token of moves) {
    const verb = names.get(token[0]);
    if (!verb) return null;
    const bare = verb === 'submit' || verb === 'tip';
    const arg = bare ? undefined : parseInt(token.slice(1), 36);
    if (token !== verbs[verb] + (bare ? '' : arg.toString(36)) || !book[verb](arg)) return null;
    if (verb === 'step') steps++;
    if (verb === 'rewind') returns++;
    frames.push(capture(book, verb, arg, steps, returns));
  }
  // Validate the entire transfer before accepting a practice fork.
  if (stop === 0) return { book: tracedBook(puzzle), frames: frames.slice(0, 1) };
  if (stop !== null && stop < moves.length) {
    return replayTrace(puzzle, source, packet(source, parseInt(stamp, 36), moves.slice(0, stop)));
  }
  return { book, frames };
}

export function compareTraces(left, right) {
  const a = left.at(-1), b = right.at(-1);
  if (a.result !== 'solved' || b.result !== 'solved') return null;
  const difference = {};
  for (const key of ['hints', 'attempts', 'steps', 'returns']) difference[key] = a[key] - b[key];
  const index = left.findIndex((f, i) => f.verb !== right[i]?.verb || f.arg !== right[i]?.arg);
  return { difference, index };
}

// Only show evidence seen at this point in time. A branch is ruled out
// when no complete path below it accounts for the printed testimony.
export function traceNotes(puzzle, frame) {
  const matching = puzzle.rows.filter(row => frame.path.every((id, i) => row.ids[i] === id));
  if (!matching.length) return null;
  const marks = matching[0].marks;
  const conflicts = [], unseen = [];
  puzzle.clues.forEach(({ step, field, value }, index) => {
    if (step >= frame.path.length - 1) unseen.push(index);
    else if (marks[step][field] !== value) conflicts.push(index);
  });
  const possible = matching.filter(row => {
    let count = 0;
    for (const { step, field, value } of puzzle.clues) if (row.marks[step][field] !== value) count++;
    return count === Number(puzzle.damaged);
  }).length;
  return { conflicts, unseen, possible, marks: marks.slice(0, frame.path.length - 1) };
}

export function turningPoints(puzzle, frames) {
  const indices = [];
  let viable = true;
  for (const [i, f] of frames.entries()) {
    const now = traceNotes(puzzle, f).possible > 0;
    if (now !== viable || f.verb === 'tip' || f.verb === 'submit') indices.push(i);
    viable = now;
  }
  return indices;
}
