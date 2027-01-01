// One line of paint, one line in the pack. Streets surveyed in two years come with both sets of lines, a few decimetres apart, and
// a no lane change line can repeat a lane line that the game already has. Lines are offered in order of preference; of each,
// only the stretches that no earlier line covers are kept.
import { existsSync, readFileSync } from 'node:fs';
const { ceil, floor, hypot, max, min } = Math;
const SIZE = 20, SHORT = 2;
const key = (i, j) => i * 4194304 + j;

export function coverage(reach) {
  const cells = new Map();
  function add(a, b) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz);
    if (!(l > .1)) return;
    const row = [a[0], a[1], dx / l, dz / l, l];
    for (let i = floor((min(a[0], b[0]) - reach) / SIZE); i <= floor((max(a[0], b[0]) + reach) / SIZE); i++)
      for (let j = floor((min(a[1], b[1]) - reach) / SIZE); j <= floor((max(a[1], b[1]) + reach) / SIZE); j++) {
        const k = key(i, j);
        cells.has(k) ? cells.get(k).push(row) : cells.set(k, [row]);
      }
  }
  // Beside an earlier line, not just past its end: a line that carries on where another stops is a new one.
  function covered(x, z, u, v) {
    for (const [a, b, U, V, l] of cells.get(key(floor(x / SIZE), floor(z / SIZE))) || []) {
      const t = (x - a) * U + (z - b) * V;
      if (t > .05 && t < l - .05 && Math.abs((x - a) * V - (z - b) * U) < reach && Math.abs(u * U + v * V) > .97) return true;
    }
    return false;
  }
  // The parts of P that are new. They count as laid from here on.
  function fresh(P) {
    const out = [];
    let run = null;
    const end = () => { if (run && run.length > 1 && run.reduce((s, p, i) => i ? s + hypot(p[0] - run[i - 1][0], p[1] - run[i - 1][1]) : 0, 0) >= SHORT) out.push(run); run = null; };
    let whole = true;
    for (let i = 1; i < P.length; i++) {
      const [x, z] = P[i - 1], dx = P[i][0] - x, dz = P[i][1] - z, l = hypot(dx, dz), n = max(1, ceil(l));
      if (!l) continue;
      for (let k = 0; k < n; k++) {
        const at = t => [x + dx * t / n, z + dz * t / n];
        if (covered(...at(k + .5), dx / l, dz / l)) { end(); whole = false; continue; }
        run ??= [at(k)];
        run.push(at(k + 1));
      }
    }
    end();
    const parts = whole ? [P] : out;
    for (const Q of parts) for (let i = 1; i < Q.length; i++) add(Q[i - 1], Q[i]);
    return parts;
  }
  return { add, fresh };
}

// Lane and centre lines (B2 503 and 501) that the game has already, for the 2 km tiles that hold one of the points.
export function drawnLanes(cover, lines) {
  const dir = new URL('../../../public/data/hd/', import.meta.url), widths = [4, 3, 5, 5, 6], wanted = new Set();
  for (const { P } of lines) for (const [x, z] of P) wanted.add(floor(x / 2000) + '_' + floor(z / 2000));
  let count = 0;
  for (const id of wanted) {
    const file = new URL(id + '.bin', dir);
    if (!existsSync(file)) continue;
    const b = readFileSync(file), [i, j] = id.split('_').map(v => 2000 * v), at = o => [i + b.readInt16LE(o) / 10, j + b.readInt16LE(o + 2) / 10];
    let o = 28 + widths.reduce((s, w, k) => s + 2 * w * b.readUInt32LE(4 + 4 * k), 0);
    for (let n = b.readUInt32LE(24); n--; o += 12, count++) cover.add(at(o), at(o + 4));
  }
  return count;
}
