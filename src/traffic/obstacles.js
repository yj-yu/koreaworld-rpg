// Local traffic occupies a small part of the road network. Keep only cells used
// this tick, recycling their lists in insertion order when the player moves.
export const CELL_SIZE = 10;

export function createObstacleGrid() {
  const heads = new Array(128 * 128), cells = [], pool = [];
  const seen = new WeakMap(), blank = () => ({ x: 0, y: 0, z: 0, r: 0, kind: 0, ref: null, vx: 0, vz: 0 });
  let used = 0, count = 0;
  const bucket = (x, z) => ((x & 127) << 7) | (z & 127);

  // A car looks at up to seven consecutive cells per row. One bit per z
  // modulo 32 lets it skip empty cells. Aliases still go through at().
  const rows = new Uint32Array(128);
  function occupied(x, z, width) {
    const bits = rows[x & 127];
    return ((bits >>> z) | (bits << -z)) & ((1 << width) - 1);
  }

  function at(x, z) {
    // Unrelated cells 1,280 m apart can share a bucket. Compare both coordinates.
    for (let cell = heads[bucket(x, z)]; cell; cell = cell.next) {
      if (cell.x === x && cell.z === z) return cell.items;
    }
  }

  function cellAt(i, j) {
    let items = at(i, j);
    if (!items) {
      const key = bucket(i, j);
      const cell = cells[used++] ??= { items: [] };
      cell.x = i; cell.z = j; cell.next = heads[key];
      heads[key] = cell;
      rows[i & 127] |= 1 << j;
      items = cell.items;
    }
    return items;
  }

  function add(x, y, z, r, kind, ref, vx = 0, vz = 0) {
    const items = cellAt(Math.floor(x / CELL_SIZE), Math.floor(z / CELL_SIZE));
    const o = pool[count++] ??= blank();
    o.x = x; o.y = y; o.z = z; o.r = r; o.kind = kind; o.ref = ref; o.vx = vx; o.vz = vz;
    items.push(o);
  }

  // Everybody on foot within 450 m, with the speed they had since the last call. One loop here instead of a call of add() for each:
  // every coordinate handed over was an object of its own, 60 KB a frame in a Gangnam crowd. Whether somebody stands on the
  // pavement (kind 4) or not (1) is asked again after a quarter of a metre, or two seconds.
  function walkers(list, px, py, pz, now, dt, coll) {
    for (let n = 0; n < list.length; n++) {
      const a = list[n];
      if (!a || a.ab) continue;
      const x = a.x, z = a.z;
      if (!(Math.abs(x - px) < 450 && Math.abs(z - pz) < 450)) continue;
      let w = seen.get(a);
      if (!w) seen.set(a, w = { t: NaN, x: NaN, z: NaN, kx: NaN, kz: NaN, kt: NaN, kind: 1 });
      if (!(Math.abs(x - w.kx) + Math.abs(z - w.kz) < 0.25) || !(now - w.kt < 2)) { w.kx = x; w.kz = z; w.kt = now; w.kind = coll?.sidewalkAt?.(x, z) > -1e8 ? 4 : 1; }
      const items = cellAt(Math.floor(x / CELL_SIZE), Math.floor(z / CELL_SIZE)), o = pool[count++] ??= blank(), fresh = now - w.t < 0.25 && dt > 0;
      o.x = x; o.y = a.y ?? py; o.z = z; o.r = 0.45; o.kind = w.kind; o.ref = a;
      o.vx = fresh ? (x - w.x) / dt : 0; o.vz = fresh ? (z - w.z) / dt : 0;
      w.t = now; w.x = x; w.z = z;
      items.push(o);
    }
  }

  // Broad phase only. Callers keep their own distance and vehicle filters.
  function visit(x, z, r, fn) {
    const x1 = Math.floor((x + r) / CELL_SIZE);
    const z0 = Math.floor((z - r) / CELL_SIZE), z1 = Math.floor((z + r) / CELL_SIZE);
    for (let i = Math.floor((x - r) / CELL_SIZE); i <= x1; i++) {
      for (let j = z0; j <= z1; j++) {
        const items = at(i, j);
        if (items) for (const o of items) fn(o);
      }
    }
  }

  // A driver reports the exact walker until the end of the tick. Cars and
  // level crossings can still be needed for the next right-of-way decision.
  const yielding = [];
  function waitFor(car, obstacle) {
    car._wr = obstacle.ref;
    if (obstacle.kind === 1 && obstacle.ref && !obstacle.ref.rl) yielding.push(car, obstacle);
  }

  function clear() {
    for (let i = 0; i < yielding.length; i += 2) {
      const car = yielding[i];
      if (car._wr === yielding[i + 1].ref) car._wr = null;
    }
    yielding.length = 0;
    // The next street may need fewer entries, or none inside a room.
    // Reuse the records without holding on to officers, cars or walkers.
    for (let i = 0; i < count; i++) pool[i].ref = null;
    rows.fill(0);
    for (let i = 0; i < used; i++) {
      const cell = cells[i];
      heads[bucket(cell.x, cell.z)] = undefined;
      // Most occupied cells hold just one or two obstacles. Pop them so V8 can reuse
      // the small backing array on the next tick. Release unusually dense lists.
      const items = cell.items;
      if (items.length > 8) items.length = 0;
      else while (items.length) items.pop();
    }
    used = count = 0;
  }

  return { add, at, clear, visit, walkers, occupied, waitFor };
}
