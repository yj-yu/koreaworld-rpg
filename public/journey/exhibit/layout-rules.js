// Fictional exhibition spaces. Dots are aisles. Sockets are walkable until
// a case is installed. Only the direction of departure from an arrow matters.
export const arrows = {'>':'→','<':'←','^':'↑',v:'↓'};
export const sockets = {o:'○',s:'☀',m:'☾'};

export function hall(lines, needs, limit) {
  const width = lines[0].length;
  const tiles = lines.join('');
  const entry = tiles.indexOf('I'), exit = tiles.indexOf('E');
  const pads = [];
  const edges = [], adjacent = [];
  for (let p = 0; p < tiles.length; p++) {
    if (sockets[tiles[p]]) pads.push(p);
    const moves = { '^':p-width, v:p+width, '<':p%width ? p-1 : -1, '>':(p+1)%width ? p+1 : -1 };
    const open = Object.values(moves).filter(q => tiles[q] && tiles[q] !== '#');
    adjacent.push(open);
    edges.push(arrows[tiles[p]] ? open.filter(q => q === moves[tiles[p]]) : open);
  }
  return {tiles, width, pads, edges, adjacent, entry, exit, needs, limit};
}

export function fits(room, piece, p) {
  return room.pads.includes(p) && (room.needs[piece] === '*' || room.needs[piece] === room.tiles[p]);
}

// A step onto a viewing square can show several consecutive exhibits.
// Advancing immediately is safe: seeing more never removes a legal move.
export function walk(room, cases) {
  const {needs, entry, exit, adjacent, edges} = room;
  if (!Array.isArray(cases) || cases.length !== needs.length ||
      new Set(cases).size !== cases.length) return null;
  for (let i = 0; i < cases.length; i++) if (!fits(room, i, cases[i])) return null;
  const size = room.tiles.length;
  const previous = new Int16Array(size * (needs.length + 1)).fill(-1);
  const queue = [];
  function enter(p, seen, parent) {
    if (p === exit && seen < cases.length) return;
    if (p !== entry) {
      while (seen < cases.length && adjacent[p].includes(cases[seen])) seen++;
    }
    const state = seen * size + p;
    if (previous[state] !== -1) return;
    previous[state] = parent;
    queue.push(state);
  }
  enter(entry, 0, -2);
  for (let i = 0; i < queue.length; i++) {
    const state = queue[i], p = state % size;
    if (p === exit) {
      const path = [];
      for (let s = state; s >= 0; s = previous[s]) {
        path.push({p: s % size, seen: Math.floor(s / size)});
      }
      return path.reverse();
    }
    for (const q of edges[p]) {
      if (q !== entry && !cases.includes(q)) enter(q, Math.floor(state / size), state);
    }
  }
  return null;
}

export function inspect(room, cases) {
  const path = walk(room, cases);
  if (!path) return {path:null, solved:false};
  const moves = path.length - 1;
  return {path, moves, solved:moves <= room.limit};
}

// Enumerate only on request. Prefer keeping the player's work, even if
// that leaves a longer walk than the shortest solution for the whole hall.
export function hint(room, cases) {
  let best = null;
  const trial = [];
  function search(kept) {
    const i = trial.length;
    if (best && kept + cases.length - i < best.kept) return;
    if (i === room.needs.length) {
      const {solved, moves} = inspect(room, trial);
      if (solved && (!best || kept > best.kept || (kept === best.kept && moves < best.moves))) {
        best = {kept, moves, cases:trial.slice()};
      }
      return;
    }
    for (const p of room.pads) {
      if (!fits(room, i, p) || trial.includes(p)) continue;
      trial.push(p);
      search(kept + Number(cases[i] === p));
      trial.pop();
    }
  }
  search(0);
  if (!best) return null;
  const piece = best.cases.findIndex((p, i) => p !== cases[i]);
  return piece < 0 ? null : {piece, p:best.cases[piece]};
}

export function install(room, cases, piece, p) {
  if (!fits(room, piece, p)) return cases;
  const next = cases.slice();
  const occupant = cases.indexOf(p);
  if (occupant >= 0) next[occupant] = -1;
  if (piece !== occupant) next[piece] = p;
  return next;
}
