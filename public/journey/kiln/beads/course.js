// The tray has 8 columns, one per rod, and two mirrored sets of three
// bands. A tilt ends at the first rail, not at a hole passed on the way.
export const width = 8, height = 6, count = width * height;
export const deltas = [-width, 1, width, -1];
export const arrows = ['↑', '→', '↓', '←'];
export const limit = 96;
export const x = id => id % width;
export const y = id => Math.floor(id / width);
const valid = (n, size) => Number.isInteger(n) && n >= 0 && n < size;

function lattice(pick, bands, phase) {
  const walls = new Uint8Array(count);
  function close(cell, direction) {
    walls[cell] |= 1 << direction;
    walls[cell + deltas[direction]] |= 1 << (direction ^ 2);
  }
  for (let i = 0; i < count; i++) {
    const tint = Number(bands[(y(i) + phase) % 3][x(i)]);
    if (x(i) === 0) walls[i] |= 8;
    if (y(i) === 0) walls[i] |= 1;
    if (x(i) === width - 1) walls[i] |= 2;
    else if (pick(100) < 13 + tint * 5) close(i, 1);
    if (y(i) === height - 1) walls[i] |= 4;
    else if (pick(100) < 28 - tint * 4) close(i, 2);
  }
  return walls;
}

function graph(walls) {
  const reverse = Array.from(walls, () => []);
  const stops = Array.from(walls, (_, id) => deltas.map((delta, dir) => {
    let end = id;
    while (!(walls[end] & (1 << dir))) end += delta;
    if (end !== id) reverse[end].push(id);
    return end;
  }));
  return { stops, reverse };
}

function distances(edges, start) {
  const d = new Int16Array(count).fill(-1);
  d[start] = 0;
  const queue = [start];
  for (const i of queue) {
    for (const j of edges[i]) {
      if (d[j] !== -1) continue;
      d[j] = d[i] + 1;
      queue.push(j);
    }
  }
  return d;
}

// A guaranteed route for any two cells. Stop in the destination column,
// then at the destination row. The extra rail lies beyond the stopping cell.
function spare(start, target) {
  const walls = lattice(() => 100, Array(3).fill('00000000'), 0);
  function brake(cell, direction) {
    if (walls[cell] & (1 << direction)) return;
    walls[cell] |= 1 << direction;
    walls[cell + deltas[direction]] |= 1 << (direction ^ 2);
  }
  if (x(start) !== x(target)) brake(y(start) * width + x(target), x(start) < x(target) ? 1 : 3);
  if (y(start) !== y(target)) brake(target, y(start) < y(target) ? 2 : 0);
  return walls;
}

function leg(pick, bands, visited, home) {
  const start = visited.at(-1);
  for (let attempt = 0; attempt <= 64; attempt++) {
    const fallback = attempt === 64;
    let target = home ? visited[0] : null;
    if (fallback && !home) target = Array.from({ length: count }, (_, i) => i).find(i => !visited.includes(i));
    const walls = fallback ? spare(start, target) : lattice(pick, bands, visited.length);
    const { stops, reverse } = graph(walls);
    const forward = distances(stops, start);
    if (!home && !fallback) {
      const pool = [];
      forward.forEach((d, i) => {
        if (d >= 3 && d <= 6 && !visited.includes(i)) pool.push(i);
      });
      if (!pool.length) continue;
      target = pool[pick(pool.length)];
    }
    if (forward[target] < (fallback ? 1 : 3) || forward[target] > 9) continue;
    const remaining = distances(reverse, target);
    return { start, target, walls, stops, remaining, par: remaining[start] };
  }
  throw Error('No bead route');
}

export function course(bands, mode) {
  if (!valid(mode, 3) || !Array.isArray(bands) || bands.length !== 3 ||
      ![0, 1, 2].every(i => typeof bands[i] === 'string' && /^[0-3]{8}$/.test(bands[i]))) return null;
  let seed = 127 + mode;
  for (const c of bands.join('')) seed = (Math.imul(seed, 53) + Number(c)) >>> 0;
  const pick = max => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed * max / 4294967296);
  };
  const visited = [pick(count)], legs = [];
  for (let phase = 0; phase <= mode + 1; phase++) {
    const part = leg(pick, bands, visited, phase === mode + 1);
    legs.push(part);
    visited.push(part.target);
  }
  return route(bands, legs);
}

// Compile player-made walls with the same movement rules as generated
// gardens. Check every edge before tracing rays to avoid unbounded walks.
export function inspectLeg(walls, start, target) {
  if (!(walls instanceof Uint8Array) || walls.length !== count ||
      !valid(start, count) || !valid(target, count) || start === target) return null;
  for (let cell = 0; cell < count; cell++) {
    if (walls[cell] > 15) return null;
    for (let dir = 0; dir < 4; dir++) {
      const neighbour = cell + deltas[dir];
      const wall = !!(walls[cell] & (1 << dir));
      if (!valid(neighbour, count) || Math.abs(x(neighbour) - x(cell)) > 1) {
        if (!wall) return null;
      } else if (wall !== !!(walls[neighbour] & (1 << (dir ^ 2)))) return null;
    }
  }
  const { stops, reverse } = graph(walls);
  const remaining = distances(reverse, target);
  const reach = distances(stops, start);
  return { walls, start, target, stops, remaining, reach, par: remaining[start] };
}

export function route(bands, legs) {
  const mode = legs.length - 2;
  const visited = [legs[0].start, ...legs.map(leg => leg.target)];
  const par = legs.reduce((n, part) => n + part.par, 0);
  function trace(moves) {
    if (!Array.isArray(moves) || moves.length > limit) return null;
    let phase = 0, cell = visited[0];
    const frames = [{ cell, phase }];
    for (const dir of moves) {
      if (!valid(dir, 4) || phase === legs.length) return null;
      const active = legs[phase];
      const next = active.stops[cell][dir];
      if (next === cell) return null;
      cell = next;
      if (cell === active.target) phase++;
      frames.push({ cell, phase });
    }
    return { phase, cell, frames, done: phase === legs.length };
  }
  function hint(moves) {
    const state = trace(moves);
    if (!state || state.done) return null;
    // A rail can make a hole unreachable. Keep as much of the player's
    // route as possible, leaving space for all the later legs.
    for (let i = moves.length; i >= 0; i--) {
      const { phase, cell } = state.frames[i];
      const part = legs[phase];
      const d = part.remaining[cell];
      if (d < 1) continue;
      const left = legs.slice(phase + 1).reduce((n, leg) => n + leg.par, d);
      if (i + left > limit) continue;
      const direction = part.stops[cell].findIndex(end => part.remaining[end] === d - 1);
      return { direction, undo: moves.length - i, left };
    }
  }
  return { legs, visited, par, trace, hint, bands: bands.slice(), mode };
}
