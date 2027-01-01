// A guided walk fills the side gallery before the play. Each aisle
// must be lit by a single pass. Direction signs govern departures,
// floor plates toggle the doors, and numbered stops follow the story.
const vectors = {
  N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0],
};
const signs = { '^': 'N', '>': 'E', v: 'S', '<': 'W' };
export const compass = Object.keys(vectors);
export const arrows = { N: '↑', E: '→', S: '↓', W: '←' };

export function galleryPlan(rows) {
  if (!Array.isArray(rows) || rows.length < 2 || rows.length > 8) return null;
  const width = rows[0]?.length;
  if (!Number.isInteger(width) || width < 2 || width > 8) return null;
  if (rows.some(row => typeof row !== 'string' || row.length !== width || /[^#.@!123456789abAB^>v<]/.test(row))) return null;
  const map = rows.join('');
  const start = map.indexOf('@'), exit = map.indexOf('!');
  if (start < 0 || exit < 0 || start !== map.lastIndexOf('@') || exit !== map.lastIndexOf('!')) return null;
  const order = [...map].filter(c => /[1-9]/.test(c)).sort();
  if (order.some((c, i) => Number(c) !== i + 1)) return null;
  for (const mark of ['A', 'B']) if (map.includes(mark) && !map.includes(mark.toLowerCase())) return null;
  const tiles = [];
  const links = Array.from({ length: map.length }, () => ({}));
  for (let cell = 0; cell < map.length; cell++) {
    if (map[cell] === '#') continue;
    tiles.push(cell);
    for (const [direction, [dx, dy]] of Object.entries(vectors)) {
      const x = cell % width + dx, y = Math.floor(cell / width) + dy;
      if (x < 0 || y < 0 || x >= width || y >= rows.length) continue;
      const next = y * width + x;
      if (map[next] !== '#') links[cell][direction] = next;
    }
  }
  return { start, exit, width, height: rows.length, map, links, tiles, stops: order.length };
}

export function enterGallery(plan) {
  return {
    at: plan.start, visited: new Set([plan.start]), path: '', turns: 0,
    next: 1, a: false, b: false, complete: false,
  };
}

export function barrier(plan, walk, direction) {
  if (walk.complete) return 'done';
  if (!compass.includes(direction)) return 'wall';
  const tile = plan.map[walk.at];
  if (signs[tile] && signs[tile] !== direction) return 'arrow';
  const to = plan.links[walk.at][direction];
  if (to === undefined) return 'wall';
  if (walk.visited.has(to)) return 'again';
  const mark = plan.map[to];
  if ((mark === 'A' && !walk.a) || (mark === 'B' && !walk.b)) return 'door';
  if (/[1-9]/.test(mark) && walk.next !== Number(mark)) return 'order';
  if (to === plan.exit && walk.visited.size !== plan.tiles.length - 1) return 'early';
  return null;
}

export function guide(plan, walk, direction) {
  if (barrier(plan, walk, direction)) return null;
  const at = plan.links[walk.at][direction];
  const tile = plan.map[at];
  const visited = new Set(walk.visited);
  visited.add(at);
  return {
    at, visited, path: walk.path + direction,
    turns: walk.turns + Number(walk.path.length > 0 && direction !== walk.path.at(-1)),
    next: walk.next + Number(/[1-9]/.test(tile)),
    a: tile === 'a' ? !walk.a : walk.a,
    b: tile === 'b' ? !walk.b : walk.b,
    complete: at === plan.exit,
  };
}

export function retrace(plan, path) {
  if (!plan || typeof path !== 'string' || path.length >= plan.tiles.length || /[^NESW]/.test(path)) return null;
  let current = enterGallery(plan);
  for (const direction of path) {
    current = guide(plan, current, direction);
    if (!current) return null;
  }
  return current;
}

// The unlit area must remain connected without the current tile.
// Every unlit square except the exit must still have two neighbours
// when the guide's position is included.
export function stranded(plan, walk) {
  if (walk.complete) return false;
  const seen = new Set([plan.exit]);
  for (const cell of seen) {
    let degree = 0;
    for (const neighbour of Object.values(plan.links[cell])) {
      if (!walk.visited.has(neighbour)) {
        degree++;
        seen.add(neighbour);
      } else if (neighbour === walk.at) degree++;
    }
    if (cell !== plan.exit && degree < 2) return true;
  }
  return seen.size + walk.visited.size !== plan.tiles.length;
}

export function findWalk(plan, start, budget = 2400, best = false) {
  if (!Number.isInteger(budget) || budget < 1) return null;
  const queue = [start];
  let nodes = 0, winner;
  while (queue.length && nodes < budget) {
    const state = queue.pop();
    nodes++;
    if (winner && state.turns >= winner.turns) continue;
    if (state.complete) {
      winner = state;
      if (!best) break;
      continue;
    }
    if (stranded(plan, state)) continue;
    const moves = compass.map(dir => guide(plan, state, dir)).filter(Boolean);
    moves.sort((a, b) => b.turns - a.turns);
    queue.push(...moves);
  }
  return { winner, nodes, exhausted: !queue.length };
}

export function galleryAdvice(plan, walk) {
  if (walk.complete) return { type: 'done' };
  const attempt = findWalk(plan, walk);
  if (attempt.winner) return { type: 'step', direction: attempt.winner.path[walk.path.length] };
  if (!attempt.exhausted) return { type: 'limit' };
  for (let i = walk.path.length - 1; i >= 0; i--) {
    const earlier = retrace(plan, walk.path.slice(0, i));
    const recovery = findWalk(plan, earlier, 350);
    if (recovery.winner) return { type: 'back', path: earlier.path };
    if (i + 8 <= walk.path.length) break;
  }
  return { type: 'back', path: '' };
}
