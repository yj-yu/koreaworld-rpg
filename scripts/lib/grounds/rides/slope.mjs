// Sledge slopes: the outline of the map as a rectangle down the hill, cut into pieces, with a conveyor beside it. Lanes ESTIMATED as 3 m, at most 12.
import { inside, placer, smallestRect } from '../shapes.mjs';
import { thing } from './park.mjs';

const PIECE = 26;   // metres of a piece
const LANE = 3;
const TURN = 2 * Math.PI;

/** The largest rectangle along the long side whose ground is free: { x, z, yaw, long, wide }. yaw: +u runs down the hill */
function rectangle(plot) {
  const r = smallestRect(plot.ring);
  const at = placer(r);
  const cell = 3;
  const [n, m] = [Math.floor(r.long / cell), Math.floor(r.wide / cell)];
  // rows across that are free, and for each of them how far to both sides
  const open = Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => {
    const place = (a, b) => at(((i + a) / n - .5) * r.long, ((j + b) / m - .5) * r.wide);
    return inside(...place(.5, .5), plot.ring) && [[.5, .5], [0, 0], [1, 0], [1, 1], [0, 1]].every(q => plot.bare(...place(...q)));
  }));
  let best = null;
  for (let j0 = 0; j0 < m; j0++) {
    for (let j1 = j0; j1 < m; j1++) {
      let run = 0;
      for (let i = 0; i < n; i++) {
        run = open[i].slice(j0, j1 + 1).every(Boolean) ? run + 1 : 0;
        const size = run * (j1 - j0 + 1);
        if (run > 5 && (!best || size > best.size)) best = { size, i0: i - run + 1, i1: i + 1, j0, j1: j1 + 1 };
      }
    }
  }
  if (!best) return null;
  const [u, v] = [((best.i0 + best.i1) / 2 / n - .5) * r.long, ((best.j0 + best.j1) / 2 / m - .5) * r.wide];
  const [x, z] = at(u, v);
  const [long, wide] = [(best.i1 - best.i0) * r.long / n, (best.j1 - best.j0) * r.wide / m];
  const end = e => plot.relief.at(...placer({ x, z, yaw: r.yaw })(e * long / 2, 0));
  return { x, z, long, wide, yaw: end(1) <= end(-1) ? r.yaw : (r.yaw + TURN / 2) % TURN };
}

export function sledges({ plot, mat, seed }) {
  const r = rectangle(plot);
  if (!r || r.long < 18 || r.wide < 5) return [];
  const belt = r.wide > 12 ? 3 : 0; // the conveyor runs within the outline
  const wide = Math.min(r.wide - belt, 12 * LANE + 1);
  const at = placer(r);
  const n = Math.max(1, Math.round(r.long / PIECE));
  const lanes = Math.max(1, Math.round((wide - 1) / LANE));
  const out = Array.from({ length: n }, (_, i) => {
    const [x, z] = at(((i + .5) / n - .5) * r.long, -belt / 2);
    return thing('slope', Math.round(x * 10) / 10, Math.round(z * 10) / 10, r.yaw, { long: r.long / n, wide, mat: mat ? 1 : 0, lanes, part: (i ? 0 : 1) + (i === n - 1 ? 2 : 0), look: seed % 16 });
  });
  if (belt) {
    const long = Math.min(r.long - 4, 90);
    const m = Math.ceil(long / 45);
    for (let i = 0; i < m; i++) {
      const [x, z] = at(((i + .5) / m - .5) * long, -belt / 2 + wide / 2 + 1.4);
      out.push(thing('carpet', Math.round(x * 10) / 10, Math.round(z * 10) / 10, r.yaw, { long: long / m, look: seed % 16 }));
    }
  }
  plot.take(...out);
  return out;
}
