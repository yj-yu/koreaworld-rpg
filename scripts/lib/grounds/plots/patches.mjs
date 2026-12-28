// Rows laid into a plot along its long side: slabs side by side, in each of them runs of rows that are free. A row that finds no room in the whole slab is
// tried in its halves, so that slanting edges are filled too.
const GAP = .6;     // metres of path between two slabs
const SHORT = 2.4;  // metres: no row is shorter

/** room: createRoom(), size: { long, wide } of the plot, pitch: metres between rows, target: length of a slab, most: rows of a patch, least: of a run */
export function patches(room, size, { pitch, target, most, least = 1, short = SHORT, gap = .3 }) {
  const out = [];
  const count = Math.floor(size.wide / pitch + 1e-6);
  const v = j => (j - (count - 1) / 2) * pitch;

  function fill(u0, u1, rows) {
    const long = Math.floor((u1 - u0) * 10) / 10;
    if (long < short || !rows.length) return;
    const u = (u0 + u1) / 2;
    const good = rows.filter(j => room.free({ u, v: v(j), long, wide: pitch - .02 }, gap, 0, .1));
    const runs = [];
    for (const j of good) {
      const run = runs.at(-1);
      if (run && run.at(-1) === j - 1) run.push(j);
      else runs.push([j]);
    }
    const kept = new Set();
    for (const run of runs) {
      if (run.length < least) continue;
      const parts = Math.ceil(run.length / most);
      for (let k = 0; k < parts; k++) {
        const part = run.slice(Math.floor(run.length * k / parts), Math.floor(run.length * (k + 1) / parts));
        part.forEach(j => kept.add(j));
        out.push({ u, v: (v(part[0]) + v(part.at(-1))) / 2, long, rows: part.length, wide: part.length * pitch });
      }
    }
    const rest = rows.filter(j => !kept.has(j));
    const middle = (u0 + u1) / 2;
    fill(u0, middle - GAP / 2, rest);
    fill(middle + GAP / 2, u1, rest);
  }

  const n = Math.max(1, Math.ceil(size.long / (target + GAP) - .15)); // up to a seventh longer rather than one more
  const slab = size.long / n;
  for (let i = 0; i < n; i++) fill(-size.long / 2 + i * slab + GAP / 2, -size.long / 2 + (i + 1) * slab - GAP / 2, Array.from({ length: count }, (_, j) => j));
  for (const p of out) room.take(p);
  return out;
}
