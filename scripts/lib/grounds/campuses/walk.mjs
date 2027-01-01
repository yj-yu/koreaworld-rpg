// The way from the gate to the door of the main building, on the squares of the campus. ESTIMATED: which building is the main one, where its door is, and the way.
import { area, centroid } from '../shapes.mjs';
import { edgesOf } from './gate.mjs';
import { BUILT, FREE, KEEP, ROAD, SPORT } from './raster.mjs';

const LONGEST = 320; // metres of a way that is looked for
const COST = { [FREE]: 1, [KEEP]: 1, [ROAD]: .8, [SPORT]: 5 }; // rather round a pitch than across it

/** The building that looks most like the main one: the largest on the ground, classrooms before halls */
export function mainOf({ buildings }) {
  let best = null;
  for (const b of buildings) {
    const size = Math.abs(area(b.P)) * (b.type === 4 ? 1.3 : 1) * (b.high > 6 ? 1.2 : .8);
    if (!best || size > best.size) best = { ...b, size, at: centroid(b.P) };
  }
  return best;
}

/** The front of a building towards a place: { x, z, nx, nz (away from the wall), ux, uz, long } in the middle of a wall with open ground before it */
export function doorOf(building, raster, from) {
  let best = null;
  for (const e of edgesOf(building.P)) {
    if (e.long < 5) continue;
    const [x, z] = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2];
    const [nx, nz] = [-e.nx, -e.nz];
    const open = [4.5, 6, 8].filter(d => ![0, BUILT].includes(raster.at(x + nx * d, z + nz * d))).length;
    if (!open) continue;
    const cost = Math.hypot(from[0] - x, from[1] - z) - e.long * .7 - open * 4;
    if (!best || cost < best.cost) best = { x, z, nx, nz, ux: e.ux, uz: e.uz, long: e.long, cost };
  }
  return best;
}

/** Least first */
function heap() {
  const list = [];
  const less = (a, b) => list[a][0] < list[b][0];
  const swap = (a, b) => { [list[a], list[b]] = [list[b], list[a]]; };
  return {
    get size() { return list.length; },
    push(e) {
      let i = list.push(e) - 1;
      for (let up; i && less(i, up = i - 1 >> 1); i = up) swap(i, up);
    },
    pop() {
      const top = list[0];
      const last = list.pop();
      if (list.length) {
        list[0] = last;
        for (let i = 0; ;) {
          let k = 2 * i + 1;
          if (k + 1 < list.length && less(k + 1, k)) k++;
          if (k >= list.length || !less(k, i)) break;
          swap(i, k);
          i = k;
        }
      }
      return top;
    },
  };
}

/** Points [[x, z] ...] from a to b over open squares, corners only where they are needed, or null */
export function wayBetween(raster, a, b) {
  const { w, h, of, size } = raster;
  const [start, end] = [a, b].map(p => {
    const [i, j] = raster.cell(...p);
    return i < 0 || j < 0 || i >= w || j >= h ? -1 : j * w + i;
  });
  if (start < 0 || end < 0 || !COST[of[start]] || !COST[of[end]]) return null;
  const [cost, back] = [new Map([[start, 0]]), new Map()];
  const queue = heap();
  const rest = k => Math.hypot(k % w - end % w, Math.floor(k / w) - Math.floor(end / w));
  // squares beside something solid cost more, so that the way keeps its distance
  const tight = k => [k - 2, k + 2, k - 2 * w, k + 2 * w].some(q => !COST[of[q]]);
  queue.push([rest(start) * .8, start]);
  const done = new Set();
  while (queue.size) {
    const [, k] = queue.pop();
    if (k === end) break;
    if (done.has(k)) continue;
    done.add(k);
    const own = cost.get(k);
    if (own * size > LONGEST * 1.5) return null;
    const i = k % w;
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      if (i + dx < 0 || i + dx >= w) continue;
      const q = k + dx + dz * w;
      if (q < 0 || q >= of.length || !COST[of[q]]) continue;
      const next = own + (dx && dz ? Math.SQRT2 : 1) * COST[of[q]] * (tight(q) ? 1.8 : 1);
      if (next >= (cost.get(q) ?? Infinity)) continue;
      cost.set(q, next);
      back.set(q, k);
      queue.push([next + rest(q) * .8, q]);
    }
  }
  if (!cost.has(end)) return null;
  const cells = [];
  for (let k = end; k !== undefined; k = back.get(k)) cells.push(raster.middle(k % w, Math.floor(k / w)));
  cells.reverse();
  return straighten(raster, [a, ...cells.slice(1, -1), b]);
}

function straighten(raster, P) {
  const clear = (p, q) => {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.ceil(l / raster.size);
    const [ux, uz] = [(q[0] - p[0]) / (l || 1), (q[1] - p[1]) / (l || 1)];
    let sport = 0;
    for (let i = 0; i <= n; i++) {
      for (const s of [-1.2, 0, 1.2]) {
        const c = raster.at(p[0] + ux * l * i / n - uz * s, p[1] + uz * l * i / n + ux * s);
        if (!COST[c] && i && i < n) return false;
        sport += c === SPORT;
      }
    }
    return !sport;
  };
  const out = [P[0]];
  for (let i = 0; i < P.length - 1;) {
    let k = Math.min(P.length - 1, i + 120);
    while (k > i + 1 && !clear(P[i], P[k])) k = k > i + 12 ? k - 6 : k - 1;
    out.push(P[k]);
    i = k;
  }
  return out;
}
