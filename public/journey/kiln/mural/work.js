import { examine, propagate } from './lines.js';

export function work(plan, initial = plan.start) {
  let cells = initial.slice();
  const past = [], future = [];
  let revision = 0;

  function change(next) {
    if (next.every((v, i) => v === cells[i])) return false;
    past.push(cells);
    if (past.length > 150) past.shift();
    future.length = 0;
    cells = next;
    revision++;
    return true;
  }
  function travel(source, dest) {
    if (!source.length) return false;
    dest.push(cells);
    cells = source.pop();
    revision++;
    return true;
  }

  function mark(ids, value) {
    if (![0, 1, -1].includes(value) ||
        !ids.every(id => Number.isInteger(id) && id >= 0 && id < cells.length)) return false;
    const next = cells.slice();
    for (const id of ids) if (!plan.start[id]) next[id] = value;
    return change(next);
  }

  function explain() {
    const result = examine(plan, cells);
    if (result.complete) return { type: 'done' };
    // A wrong mark may contradict only distant clues. Report it before
    // offering an inference based on a false premise.
    if (result.conflict || !propagate(plan.lines, cells)) {
      const proven = propagate(plan.lines, plan.start);
      const id = cells.findIndex((v, i) => v && v !== proven[i]);
      return { type: 'erase', id, revision };
    }
    const { line, forced, count } = result.best;
    return { type: 'line', line, forced, count, revision };
  }
  function apply(step) {
    if (step?.revision !== revision) return false;
    const current = explain();
    if (current.type === 'erase') return mark([current.id], 0);
    if (current.type !== 'line') return false;
    const next = cells.slice();
    for (const [id, v] of current.forced) next[id] = v;
    return change(next);
  }
  return {
    plan, mark, explain, apply,
    get cells() { return cells.slice(); },
    get undoable() { return past.length > 0; },
    get redoable() { return future.length > 0; },
    undo: () => travel(past, future),
    redo: () => travel(future, past),
    reset: () => change(plan.start.slice()),
  };
}
