import { delivered, choices, walks, replay, alphabet } from './floor.js';
import { navigator } from './routes.js';

// A shortest walk to the same exact push is always safe. The push deposits
// the porter in the old crate cell, independently of how they approached it.
export function sections(board, path) {
  const end = replay(board, path);
  if (!end) return null;
  const parts = [];
  let before = board.start, current = before;
  for (const letter of path) {
    const next = replay(board, letter, current);
    if (next.pushes !== current.pushes) {
      const index = current.boxes.indexOf(next.porter);
      const direct = walks(board, before).get(current.porter);
      parts.push({
        index, before, after: next, direction: alphabet.indexOf(letter),
        path: path.slice(before.moves, next.moves), short: direct + letter,
        saved: current.moves - before.moves - direct.length,
        from: next.porter, to: next.boxes[index],
      });
      before = next;
    }
    current = next;
  }
  const rest = path.slice(before.moves);
  const compact = parts.map(part => part.short).join('') + rest;
  return { end, parts, compact, saved: path.length - compact.length, rest };
}

function queue(compare) {
  const heap = [];
  function insert(value) {
    let i = heap.length;
    while (i) {
      const parent = (i - 1) >> 1;
      if (compare(value, heap[parent]) >= 0) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = value;
  }
  function take() {
    const first = heap[0];
    const tail = heap.pop();
    if (!heap.length) return first;
    let i = 0;
    for (;;) {
      let child = 2 * i + 1;
      if (child >= heap.length) break;
      if (child + 1 < heap.length && compare(heap[child + 1], heap[child]) < 0) child++;
      if (compare(heap[child], tail) >= 0) break;
      heap[i] = heap[child];
      i = child;
    }
    heap[i] = tail;
    return first;
  }
  return { insert, take, get length() { return heap.length; } };
}

export function compare(a, b, priority) {
  return priority === 'steps' ? a.moves - b.moves || a.pushes - b.pushes :
    a.pushes - b.pushes || a.moves - b.moves;
}

// Unlike minimum-push analysis, the position after each push must include
// the exact porter cell. Otherwise a path that saves walking may disappear.
export function* fastest(board, start, priority, budget = 12000) {
  if (!['steps', 'pushes'].includes(priority)) return { invalid: true };
  const { distances } = navigator(board);
  const found = new Map();
  const open = queue((a, b) => compare(a.bound, b.bound, priority) ||
    a.remaining - b.remaining || a.id - b.id);
  let id = 0, visited = 0;
  function add(state, previous, segment) {
    const key = state.porter + '/' + state.boxes.join('/');
    const best = found.get(key);
    if (best && compare(best.state, state, priority) <= 0) return;
    let remaining = 0;
    for (const [i, cell] of state.boxes.entries()) {
      const estimate = distances[i].get(cell);
      if (estimate === undefined) return;
      remaining += estimate;
    }
    // Every remaining push costs at least one step in both objectives.
    const bound = { pushes: state.pushes + remaining, moves: state.moves + remaining };
    const item = { key, state, bound, remaining, previous, segment, id: id++ };
    found.set(key, item);
    open.insert(item);
  }
  add(start, null, '');
  while (open.length) {
    const item = open.take();
    if (found.get(item.key) !== item) continue;
    if (delivered(board, item.state)) {
      const segments = [];
      for (let node = item; node; node = node.previous) segments.push(node.segment);
      return {
        path: segments.reverse().join(''), visited,
        pushes: item.state.pushes - start.pushes,
        moves: item.state.moves - start.moves,
      };
    }
    if (visited >= budget) return { exhausted: true, visited };
    for (const row of choices(board, item.state)) add(row.state, item, row.path);
    yield ++visited;
  }
  return { blocked: true, visited };
}
