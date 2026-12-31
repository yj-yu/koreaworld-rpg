// The truck is viewed from the side. y = 0 is the floor. All masses and
// ratings are puzzle units and have no connection to vehicle specifications.
export const WIDTH = 6;
export const HEIGHT = 4;
export const LETTERS = 'ABCDEFGHIJ';

export function dimensions(box, turn) {
  return turn ? [box.h, box.w] : [box.w, box.h];
}

export function cells({ x, y, w, h }) {
  const out = [];
  for (let row = y; row < y + h; row++) {
    for (let col = x; col < x + w; col++) out.push(row * WIDTH + col);
  }
  return out;
}

export function emptyTruck() {
  return {
    grid: Array(WIDTH * HEIGHT).fill(null),
    stack: [],
    loads: [],
    mass: 0,
    moment: 0,
  };
}

// Distribute the load from top to bottom. An item bridging two crates
// transmits a share proportional to the number of columns on each crate.
// Include the weight of everything above it, not only its own weight.
function weigh(stack, grid) {
  const loads = stack.map(() => 0);
  for (let i = stack.length - 1; i >= 0; i--) {
    const box = stack[i];
    if (loads[i] > box.limit + 1e-8) return { error: 'crush', blocked: box.id };
    if (!box.y) continue;
    const share = (loads[i] + box.mass) / box.w;
    for (let j = 0; j < box.w; j++) {
      const lower = grid[(box.y - 1) * WIDTH + box.x + j];
      if (lower === null || lower >= i) return { error: 'gap' };
      loads[lower] += share;
    }
  }
  return { loads };
}

export function pack(plan, truck, id, x, turn = false) {
  if (!Number.isInteger(id) || !plan.boxes[id]) return { error: 'pick' };
  if (truck.stack.some(b => b.id === id)) return { error: 'aboard' };
  const box = plan.boxes[id];
  if (typeof turn !== 'boolean' || (turn && !box.rotate)) return { error: 'upright' };
  const [w, h] = dimensions(box, turn);
  if (!Number.isInteger(x) || x < 0 || x + w > WIDTH) return { error: 'side' };
  // Dropping vertically is the only entrance. A hidden cavity cannot be
  // filled later from the side, so reject uneven support immediately.
  let y;
  for (let col = x; col < x + w; col++) {
    let top = HEIGHT;
    while (top > 0 && truck.grid[(top - 1) * WIDTH + col] === null) top--;
    if (y !== undefined && top !== y) return { error: 'gap' };
    y = top;
  }
  if (y + h > HEIGHT) return { error: 'roof' };
  const placed = { id, x, y, w, h, turn, mass: box.mass, limit: box.limit };
  const grid = truck.grid.slice();
  for (const cell of cells(placed)) grid[cell] = truck.stack.length;
  const stack = truck.stack.concat(placed);
  const result = weigh(stack, grid);
  if (result.error) return result;
  // The moment uses twice the displacement from the middle of the bed,
  // so odd-width pieces also have an exact integer representation.
  const mass = truck.mass + box.mass;
  const moment = truck.moment + box.mass * (2 * x + w - WIDTH);
  return { truck: { stack, grid, loads: result.loads, mass, moment }, placed };
}

export function ready(plan, truck) {
  if (truck.stack.length !== plan.boxes.length) return 'incomplete';
  if (Math.abs(truck.moment) > plan.maxMoment) return 'tilt';
  return null;
}

// The lifting arm can reach any exposed crate. Weight checks need not be
// repeated during unloading because no remaining item gains new load.
export function accessible(truck, removed, id) {
  const box = truck.stack.find(b => b.id === id);
  if (!box || removed.has(id)) return false;
  for (let y = box.y + box.h; y < HEIGHT; y++) {
    for (let x = box.x; x < box.x + box.w; x++) {
      const above = truck.grid[y * WIDTH + x];
      if (above !== null && !removed.has(truck.stack[above].id)) return false;
    }
  }
  return true;
}

export function unpackOrder(truck, ids) {
  const removed = new Set();
  for (const id of ids) {
    if (!accessible(truck, removed, id)) return null;
    removed.add(id);
  }
  return removed;
}

export function replayTruck(plan, moves) {
  let truck = emptyTruck();
  for (const move of moves) {
    if (!Array.isArray(move) || move.length !== 3 || typeof move[2] !== 'boolean') return null;
    const result = pack(plan, truck, ...move);
    if (result.error) return null;
    truck = result.truck;
  }
  return truck;
}
