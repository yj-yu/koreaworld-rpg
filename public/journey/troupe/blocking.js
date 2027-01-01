// Stage directions are independent of real time. Each keypress advances one
// cue. A run across ice or through a draft is still a single cue.
export const columns = 7;
export const rows = 5;
export const directions = ['N', 'E', 'S', 'W'];
export const arrows = ['↑', '→', '↓', '←'];
const wind = '^>v<';
const tokens = '.#@1234*+|!:~=^>v<kK%';
export const cellName = at => 'ABCDEFG'[at % columns] + (1 + Math.floor(at / columns));
export function cellAt(x, y) {
  if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= columns || y < 0 || y >= rows) return -1;
  return x + columns * y;
}
export function neighbor(at, direction) {
  const x = at % columns, y = Math.floor(at / columns);
  switch (direction) {
    case 'N': return cellAt(x, y - 1);
    case 'S': return cellAt(x, y + 1);
    case 'E': return cellAt(x + 1, y);
    case 'W': return cellAt(x - 1, y);
    default: return -1;
  }
}

export function diagram(lines) {
  if (!Array.isArray(lines) || lines.length !== rows ||
      !lines.every(line => typeof line === 'string' && line.length === columns)) throw Error('Stage dimensions');
  const cells = lines.join('');
  if ([...cells].some(char => !tokens.includes(char))) throw Error('Unknown stage mark');
  for (const char of '@*1234') {
    const n = cells.split(char).length - 1;
    if (n > 1 || (n === 0 && '@*1'.includes(char))) throw Error('Unexpected mark count ' + char);
  }
  const stops = [...'1234'].map(char => cells.indexOf(char)).filter(i => i !== -1);
  if (stops.some((at, i) => Number(cells[at]) !== i + 1)) throw Error('Missing cue');
  const fragile = [];
  for (let i = 0; i < cells.length; i++) if (cells[i] === '%') fragile.push(i);
  if (fragile.length > 4) throw Error('Too many fragile tiles');
  if (cells.includes('K') !== cells.includes('k')) throw Error('Missing key or door');
  return { cells, stops, fragile, start: cells.indexOf('@'), request: cells.indexOf('*') };
}

export function opening(board) {
  return { at: board.start, next: 0, key: false, broken: 0, light: false, gift: false, phase: 0 };
}

function barrier(char, state) {
  return (char === 'K' && !state.key) || char === '#' || (char === '|' && !state.light) ||
    (char === '!' && state.light) || (char === ':' && state.phase === 0) ||
    (char === '=' && state.phase === 1);
}

export function blocked(board, state, at) {
  if (board.cells[at] === '%' && (state.broken & (1 << board.fragile.indexOf(at)))) return true;
  return at < 0 || at >= board.cells.length || barrier(board.cells[at], state);
}

export function cross(board, state, direction) {
  if (!directions.includes(direction) || state.next === board.stops.length) return null;
  const result = { ...state };
  if (board.cells[state.at] === '%') result.broken |= 1 << board.fragile.indexOf(state.at);
  const via = [];
  const visited = new Set();
  let heading = direction;
  for (;;) {
    const dest = neighbor(result.at, heading);
    if (blocked(board, result, dest)) {
      if (via.length && board.cells[result.at] === '~') break;
      return null;
    }
    const tag = dest + heading;
    if (visited.has(tag)) return null;
    visited.add(tag);
    result.at = dest;
    via.push(dest);
    const char = board.cells[dest];
    if (char === '~') continue;
    const index = wind.indexOf(char);
    if (index !== -1) {
      heading = directions[index];
      continue;
    }
    if (char === '+') result.light = !result.light;
    if (char === 'k') result.key = true;
    if (char === '*') result.gift = true;
    if (board.stops[result.next] === dest) result.next++;
    break;
  }
  result.phase = 1 - state.phase;
  return { state: result, via, direction };
}

function key(state) {
  return (((((state.broken * 2 + Number(state.key)) * 5 + state.next) * 35 + state.at) * 2 + Number(state.light)) * 2 + Number(state.gift)) * 2 + state.phase;
}

// Queue nodes point to their predecessor, not an entire copy of the walk.
// A revisit is useful after collecting a request or changing the lantern.
export function route(board, start, requireGift = false) {
  const queue = [{ state: start, parent: -1, step: '' }];
  const seen = new Set([key(start)]);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const { state } = queue[cursor];
    if (state.next === board.stops.length) {
      if (requireGift && !state.gift) continue;
      const moves = [];
      for (let i = cursor; i > 0; i = queue[i].parent) moves.push(queue[i].step);
      return moves.reverse().join('');
    }
    for (const step of directions) {
      const move = cross(board, state, step);
      if (!move || seen.has(key(move.state))) continue;
      seen.add(key(move.state));
      queue.push({ state: move.state, parent: cursor, step });
    }
  }
  return null;
}

const openingRoutes = new WeakMap();

export function choreography(board) {
  const start = opening(board);
  if (!openingRoutes.has(board)) {
    openingRoutes.set(board, { full: route(board, start, true), direct: route(board, start) });
  }
  const { full, direct } = openingRoutes.get(board);
  if (full === null) throw Error('Unreachable audience request');
  const frames = [{ state: start, via: [], direction: '' }];
  let cursor = 0;
  const current = () => frames[cursor].state;
  function move(direction) {
    if (cursor >= 120) return false;
    const result = cross(board, current(), direction);
    if (!result) return false;
    frames.splice(++cursor, Infinity, result);
    return true;
  }
  function seek(i) {
    if (!Number.isInteger(i) || !frames[i] || cursor === i) return false;
    cursor = i;
    return true;
  }
  function hint(wantGift = true) {
    const path = route(board, current(), wantGift);
    if (path === null || path.length + cursor > 120) return null;
    return path;
  }
  function status() {
    const state = current();
    const complete = state.next === board.stops.length;
    const budget = full.length + 2;
    const stars = !complete ? 0 : !state.gift ? 1 : cursor > budget ? 2 : 3;
    return { ...state, complete, budget, direct: direct.length, moves: cursor, stars };
  }
  return {
    board, move, seek, hint,
    get status() { return status(); },
    get code() { return frames.slice(1, cursor + 1).map(frame => frame.direction).join(''); },
    get path() { return [start.at, ...frames.slice(1, cursor + 1).flatMap(frame => frame.via)]; },
    get changes() {
      return frames.slice(0, cursor + 1).map(frame => ({
        direction: frame.direction, via: [...frame.via], state: { ...frame.state },
      }));
    },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor + 1 < frames.length; },
    undo: () => seek(cursor - 1), redo: () => seek(cursor + 1),
  };
}

export function rehearse(board, moves) {
  if (typeof moves !== 'string' || moves.length > 120 || /[^NESW]/.test(moves)) return null;
  const game = choreography(board);
  for (const direction of moves) if (!game.move(direction)) return null;
  return game;
}
