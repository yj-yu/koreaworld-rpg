// A second, optional deduction: find a feasible path through two recorded
// sightings. Work in ten-second ticks, with a pedestrian crossing cycle of
// four ticks. Waiting is automatic and depends on when the walker arrives.
const exits = ['^', '>', 'v', '<'];
const symbols = new Set('SE12#~.+:!^>v<');
export const WIDTH = 7;
const area = WIDTH * WIDTH;
export const directions = ['north', 'east', 'south', 'west'];

export function readMap(lines) {
  if (lines?.length !== WIDTH || !Array.isArray(lines) ||
      lines.some(row => typeof row !== 'string' || row.length !== WIDTH)) throw Error('bad map dimensions');
  const tiles = [...lines.join('')];
  if (tiles.some(t => !symbols.has(t))) throw Error('unknown street');
  for (const key of 'SE12') {
    if (tiles.filter(t => t === key).length !== 1) throw Error('invalid marker count');
  }
  const at = key => tiles.indexOf(key);
  return { tiles, start: at('S'), end: at('E'), sightings: [at('1'), at('2')] };
}

export function adjacent(index, dir) {
  if (!Number.isInteger(index) || index < 0 || index >= area) return -1;
  const x = index % WIDTH;
  switch (dir) {
    case 0: return index < WIDTH ? -1 : index - WIDTH;
    case 1: return x === WIDTH - 1 ? -1 : index + 1;
    case 2: return index + WIDTH < area ? index + WIDTH : -1;
    case 3: return x === 0 ? -1 : index - 1;
    default: return -1;
  }
}

export function roadCost(tile, elapsed, phase) {
  if (tile === ':') return { walk: 3, wait: 0 };
  if (tile !== '+') return { walk: 1, wait: 0 };
  const cycle = (elapsed + phase) % 4;
  return { walk: 1, wait: cycle < 2 ? 0 : 4 - cycle };
}

export function transition(map, state, dir, options) {
  const to = adjacent(state.index, dir);
  if (to < 0) return { error: 'edge' };
  const forced = exits.indexOf(map.tiles[state.index]);
  if (forced >= 0 && dir !== forced) return { error: 'oneWay' };
  const tile = map.tiles[to];
  if (tile === '~') return { error: 'water' };
  if (tile === '#') return { error: 'wall' };
  if (tile === '!') return { error: 'repair' };
  if (tile === ':' && options.noStairs) return { error: 'noStairs' };
  if (tile === '2' && !state.seen) return { error: 'outOfOrder' };
  if (tile === 'E' && state.seen !== 2) return { error: 'tooEarly' };
  const { wait, walk } = roadCost(tile, state.elapsed, options.phase);
  return {
    index: to,
    seen: state.seen + Number(map.sightings[state.seen] === to),
    elapsed: state.elapsed + wait + walk,
    wait, walk, dir,
  };
}

function startAt(map) {
  return { index: map.start, seen: 0, elapsed: 0, wait: 0, walk: 0 };
}

// Here an earlier arrival can never lead to a later arrival at a neighbour:
// at a red signal it can always wait for the same green. Keep only the
// earliest arrival per location and checkpoint count, not per time tick.
export function shortest(map, from, options) {
  const distance = new Float64Array(area * 3).fill(Infinity);
  const visited = new Uint8Array(distance.length);
  const parent = new Int16Array(distance.length).fill(-1);
  const move = new Int8Array(distance.length).fill(-1);
  const code = state => state.index + area * state.seen;
  distance[code(from)] = from.elapsed;
  while (true) {
    let here = -1;
    for (let i = 0; i < distance.length; i++) {
      if (!visited[i] && distance[i] < (here === -1 ? Infinity : distance[here])) here = i;
    }
    if (here < 0) return null;
    if (here === map.end + 2 * area) {
      const steps = [];
      for (let k = here; k !== code(from); k = parent[k]) steps.push(move[k]);
      return { elapsed: distance[here], steps: steps.reverse() };
    }
    visited[here] = 1;
    const state = {
      index: here % area,
      seen: Math.floor(here / area),
      elapsed: distance[here],
    };
    for (let dir = 0; dir < 4; dir++) {
      const next = transition(map, state, dir, options);
      if (next.error) continue;
      const id = code(next);
      if (distance[id] <= next.elapsed) continue;
      distance[id] = next.elapsed;
      parent[id] = here;
      move[id] = dir;
    }
  }
}

export function trace(lines, phase = 0, noStairs = false, priorAssists = 0) {
  if (!Number.isInteger(phase) || phase < 0 || phase > 3) throw RangeError('invalid signal phase');
  const map = readMap(lines);
  const options = { phase, noStairs };
  const first = startAt(map);
  const best = shortest(map, first, options);
  if (!best) return null;
  const trail = [first];
  const current = () => trail[trail.length - 1];
  const complete = () => current().index === map.end;
  let assists = priorAssists;
  function step(dir) {
    if (complete()) return { error: 'arrived' };
    if (trail.length >= area * 3) return { error: 'tooLong' };
    const next = transition(map, current(), dir, options);
    if (!next.error) trail.push(next);
    return next;
  }
  function undo() {
    if (trail.length === 1) return false;
    trail.pop();
    return true;
  }
  function hint() {
    if (complete()) return null;
    const remaining = shortest(map, current(), options);
    if (!remaining) return { error: 'trapped' };
    assists++;
    return { dir: remaining.steps[0], elapsed: remaining.elapsed };
  }
  function reset() {
    trail.length = 1;
    assists = 0;
  }
  return {
    map, options, trail, current, step, undo, complete, hint, reset,
    best: best.elapsed,
    assists: () => assists,
    wait: () => trail.reduce((sum, p) => sum + p.wait, 0),
  };
}
