import { fieldPuzzle, firstCourse } from './fields.js';
// Direction bits are north, east, south, west. The board is a game, not
// a surveyed pipe network. A connected spanning tree guarantees a solution.
export const side = 4;
export const size = side * side;
export const turn = mask => ((mask << 1) & 15) | (mask >>> 3);

export function neighbor(cell,d) {
  if (d === 0) return cell >= side ? cell-side : -1;
  if (d === 1) return cell % side === side-1 ? -1 : cell+1;
  if (d === 2) return cell+side < size ? cell+side : -1;
  return cell % side ? cell-1 : -1;
}

export function flow(board) {
  const wet = new Set().add(0);
  for (const cell of wet) {
    for (let d=0; d<4; d++) {
      if (!(board[cell] & (1 << d))) continue;
      const next = neighbor(cell,d);
      if (next >= 0 && board[next] & (1 << (d ^ 2))) wet.add(next);
    }
  }
  return wet;
}

export function puzzle(district, row, stage = 0) {
  // Stable even if the directory order or language changes.
  let state = 7;
  for (const char of district + '/' + row.join('/')) state = (Math.imul(state,31)+char.codePointAt(0)) >>> 0;
  const pick = n => {
    state = (Math.imul(state,1664525)+1013904223) >>> 0;
    return Math.floor(state / 4294967296 * n);
  };
  if (stage) return fieldPuzzle(stage,pick,turn);
  const target = Array(size).fill(0);
  // Each undirected edge enters the frontier at most once. Store the
  // source and two direction bits together; the destination is implicit.
  const candidates = [];
  function add(cell) {
    for (let d=0; d<4; d++) {
      const next = neighbor(cell,d);
      if (next > 0 && !target[next]) candidates.push((cell << 2) | d);
    }
  }
  add(0);
  while (candidates.length) {
    const index = pick(candidates.length);
    const edge = candidates[index];
    // Preserve index order for the next seeded pick, including stale edges.
    for (let i=index+1; i<candidates.length; i++) candidates[i-1] = candidates[i];
    candidates.pop();
    const cell = edge >>> 2, d = edge & 3;
    const next = neighbor(cell,d);
    if (target[next]) continue;
    target[cell] |= 1 << d;
    target[next] = 1 << (d ^ 2);
    add(next);
  }
  const start = target.slice();
  for (let i=1; i<size; i++) {
    for (let n=pick(4); n>0; n--) start[i] = turn(start[i]);
  }
  if (flow(start).size === size) {
    const leaf = start.findIndex((mask,i) => i > 0 && turn(mask) !== mask);
    start[leaf] = turn(start[leaf]);
  }
  return { target, start };
}

// In the advanced fields follow the solved supply line, instead of
// fixing a dry corner first. Choose the gate that brings the largest
// already aligned branch online. An incorrect but wet tile is not a
// reliable upstream connection, so only traverse matching orientations.
function supplyGate(board,target) {
  const connected = new Set([0]);
  const gates = [];
  function expand(set) {
    for (const i of set) {
      const mask = target[i];
      for (let d=0; d<4; d++) {
        if (!(mask & (1<<d))) continue;
        const next = neighbor(i,d);
        if (set.has(next) || connected.has(next)) continue;
        if (board[next]===target[next]) set.add(next);
        else if (set===connected) gates.push(next);
      }
    }
  }
  expand(connected);
  let best = -1, gain = 0;
  for (const gate of gates) {
    const branch = new Set([gate]);
    expand(branch);
    if (branch.size>gain) {
      best = gate;
      gain = branch.size;
    }
  }
  return best;
}

// Hints restore one canonical tile. Any connected orientation wins.
// There are exactly 15 pairs of ends, so connecting all 16 cells leaves no leak.
export function createRound(district,row,stage = 0) {
  const { target,start } = puzzle(district,row,stage);
  const board = start.slice();
  let moves = 0, hints = 0, wet = flow(board);
  function rotate(cell, hint = false) {
    if (wet.size === size || !Number.isInteger(cell) || cell < 1 || cell >= size ||
        board[cell] === 15) return false;
    if (hint) {
      if (target[cell] === board[cell]) return false;
      board[cell] = target[cell];
      hints++;
    } else {
      board[cell] = turn(board[cell]);
      moves++;
    }
    wet = flow(board);
    return true;
  }
  return {
    rotate:cell => rotate(cell),
    help() {
      if (wet.size===size) return false;
      if (stage>=firstCourse) return rotate(supplyGate(board,target),true);
      for (let i=1; i<size; i++) if (board[i] !== target[i]) return rotate(i,true);
      return false;
    },
    reset() {
      moves = hints = 0;
      for (let i=0; i<size; i++) board[i] = start[i];
      wet = flow(board);
    },
    get wet() { return wet; },
    get moves() { return moves; },
    get hints() { return hints; },
    get board() { return board; },
  };
}
