// A, B and C are different shipments. Lowercase letters are their docks.
// Never sort the boxes for a position key: a swapped pair changes the puzzle.
export const arrows = ['↑', '→', '↓', '←'];
export const alphabet = 'URDL';

export function floor(rows) {
  const width = rows[0]?.length;
  if (!width || width > 9 || rows.length > 9 || rows.some(row => row.length !== width)) return null;
  const map = rows.join('');
  if (/[^#.@ABCabc]/.test(map) || map.split('@').length !== 2) return null;
  const boxes = [], docks = [];
  for (const letter of 'ABC') {
    const lower = letter.toLowerCase();
    const index = map.indexOf(letter);
    const goal = map.indexOf(lower);
    if (index === -1 && goal === -1) continue;
    if (index < 0 || goal < 0 || index !== map.lastIndexOf(letter) ||
        goal !== map.lastIndexOf(lower) || boxes.length !== 'ABC'.indexOf(letter)) return null;
    boxes.push(index);
    docks.push(goal);
  }
  if (!boxes.length) return null;
  const links = Array.from(map, (ch, i) => {
    const x = i % width;
    return [i - width, x === width - 1 ? -1 : i + 1, i + width, x === 0 ? -1 : i - 1]
      .map(j => ch === '#' || !map[j] || map[j] === '#' ? -1 : j);
  });
  return {
    rows, width, map, links, docks,
    start: { porter: map.indexOf('@'), boxes, pushes: 0, moves: 0 },
  };
}

export function delivered(board, state) {
  return state.boxes.every((cell, i) => cell === board.docks[i]);
}

export function step(board, state, direction) {
  if (delivered(board, state) || !Number.isInteger(direction) || direction < 0 || direction > 3) return null;
  const porter = board.links[state.porter][direction];
  if (porter < 0) return null;
  const cargo = state.boxes.indexOf(porter);
  const next = { ...state, porter, moves: state.moves + 1 };
  if (cargo >= 0) {
    const end = board.links[porter][direction];
    if (end < 0 || state.boxes.includes(end)) return null;
    next.boxes = state.boxes.slice();
    next.boxes[cargo] = end;
    next.pushes++;
  }
  return next;
}

// Flood only through empty tiles. Paths provide both tap-to-walk and
// shortest walking segments between the pushes of a suggested route.
export function walks(board, state) {
  const paths = new Map([[state.porter, '']]);
  for (const [cell, path] of paths) {
    board.links[cell].forEach((next, direction) => {
      if (next >= 0 && !paths.has(next) && !state.boxes.includes(next)) {
        paths.set(next, path + alphabet[direction]);
      }
    });
  }
  return paths;
}

export function choices(board, state, paths = walks(board, state)) {
  const legal = [];
  if (delivered(board, state)) return legal;
  state.boxes.forEach((cell, box) => {
    board.links[cell].forEach((end, direction, sides) => {
      const from = sides[(direction + 2) % 4];
      if (!paths.has(from) || end < 0 || state.boxes.includes(end)) return;
      const path = paths.get(from) + alphabet[direction];
      const boxes = state.boxes.slice();
      boxes[box] = end;
      legal.push({
        box, direction, from, path,
        state: { porter: cell, boxes, moves: state.moves + path.length, pushes: state.pushes + 1 },
      });
    });
  });
  return legal;
}

export const limit = 1500;

export function replay(board, path, initial = board.start) {
  if (typeof path !== 'string' || path.length + initial.moves > limit) return null;
  let state = initial;
  for (const letter of path) {
    state = step(board, state, alphabet.indexOf(letter));
    if (!state) return null;
  }
  return state;
}

// One undo reverses exactly one gesture, including the walk behind a crate.
export function shift(board, path = '') {
  const restored = replay(board, path);
  if (!restored) return null;
  const log = [{ state: board.start, path: '' }];
  let prefix = '';
  let current = board.start;
  for (const letter of path) {
    prefix += letter;
    current = step(board, current, alphabet.indexOf(letter));
    if (current.pushes !== log.at(-1).state.pushes) log.push({ state: current, path: prefix });
  }
  if (prefix !== log.at(-1).path) log.push({ state: restored, path: prefix });
  let at = log.length - 1;
  function apply(segment) {
    const state = replay(board, segment, log[at].state);
    if (!state || !segment) return false;
    log.splice(at + 1);
    log.push({ state, path: log[at].path + segment });
    at++;
    return true;
  }
  return {
    get state() { return log[at].state; },
    get path() { return log[at].path; },
    get canUndo() { return at > 0; },
    get canRedo() { return at + 1 < log.length; },
    undo() { if (!at) return false; at--; return true; },
    redo() { if (at === log.length - 1) return false; at++; return true; },
    apply,
    walk(cell) { return apply(walks(board, log[at].state).get(cell)); },
  };
}
