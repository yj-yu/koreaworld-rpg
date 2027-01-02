import { arrange, build, losses, planFor } from './arrange.js';
import { points, preview } from './rules.js';

export function practice(study) {
  let path = [], future = [];
  const base = build(study.pieces, study.cells);
  const original = points(base, study.exhibit);
  let best = null;
  function move(cell) {
    const board = build(study.pieces, path);
    if (!preview(board, study.exhibit, cell, study.pieces[path.length])) return false;
    path.push(cell);
    future = [];
    remember();
    return true;
  }
  function remember() {
    if (path.length !== 9) return;
    const total = points(build(study.pieces, path), study.exhibit).total;
    if (!best || total > best.total) best = { cells: path.slice(), total };
  }
  function undo() {
    if (!path.length) return false;
    future.push(path.pop());
    return true;
  }
  function redo() {
    if (!future.length) return false;
    path.push(future.pop());
    remember();
    return true;
  }
  function rewind(n) {
    if (!Number.isInteger(n) || n < 0 || n > 9) return false;
    path = study.cells.slice(0, n);
    future = [];
    return true;
  }
  function inspect() {
    const board = build(study.pieces, path);
    const reference = build(study.pieces, study.cells.slice(0, path.length));
    const score = points(board, study.exhibit);
    const fixed = points(reference, study.exhibit);
    const piece = study.pieces[path.length];
    const options = board.map((_, i) => preview(board, study.exhibit, i, piece));
    return {
      board, reference, score, fixed, piece, options, completed: path.length === 9,
      path: path.slice(), redoable: future.length > 0, original, best,
    };
  }
  return { inspect, move, undo, redo, rewind };
}

export function milestones(study, full) {
  const changes = losses(study, full);
  const costly = changes.filter(row => row.cost > 0).sort((a, b) => b.cost - a.cost || a.round - b.round);
  const lastWin = changes.find(row => row.before > study.leader && row.after <= study.leader);
  const lastTie = changes.find(row => row.before >= study.leader && row.after < study.leader);
  return { changes, costly, lastWin, lastTie };
}

export function recommendation(study, path, search) {
  if (path.length === 9) return null;
  return planFor(study, path, search.all.best)?.[path.length] ?? null;
}

// Keep the global result and just the latest prefix per player. Stop
// queued work immediately when the user rewinds or closes the study.
export function explorer(study, schedule = requestAnimationFrame, cancel = cancelAnimationFrame) {
  let full, last, pending;
  function stop() {
    if (pending) {
      cancel(pending.id);
      pending = null;
    }
  }
  function search(path, update, ready) {
    stop();
    const key = path.join('');
    const cached = !key ? full : last?.key === key ? last.result : null;
    if (cached) {
      ready(cached);
      return;
    }
    const worker = arrange(study, path.slice());
    const current = {};
    pending = current;
    function step() {
      if (pending !== current) return;
      const start = performance.now();
      let iteration;
      do {
        iteration = worker.next();
      } while (!iteration.done && performance.now() - start < 6);
      if (iteration.done) {
        pending = null;
        if (!key) full = iteration.value;
        else last = { key, result: iteration.value };
        ready(iteration.value);
      } else {
        current.id = schedule(step);
        update(iteration.value);
      }
    }
    current.id = schedule(step);
  }
  return { stop, search };
}
