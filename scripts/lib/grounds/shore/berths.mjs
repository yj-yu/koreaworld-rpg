// What belongs to a pontoon: the gangway from the land or from a solid pier, and boats that lie along it. ESTIMATED: the map has neither
import { hash } from '../../../../public/nature/kit.js';
import { headings, middleOf, widthOf } from './axis.mjs';

const GANGWAY = { most: 16, on: 1.2, wide: 1.4, steep: 3.5 }; // metres to the land, metres it lies on the pontoon and on the land, width, metres for each metre down
const BOATS = { kinds: 3, gap: 1.4, off: .35, share: .5, alone: .3 }; // open boat, motor boat, yacht
const LONG = [[4.6, 6.4], [6.5, 11], [7.5, 11.5]];
const LEAST = 7; // metres of a pontoon with boats

export function gangwaysOf(runs, { terrain, placed, others }) {
  const out = [];
  runs.forEach((run, own) => {
    if (run.form !== 'float') return;
    const line = run.stations.map(middleOf);
    const D = headings(line, 2);
    for (const end of [0, 1]) {
      const i = end ? line.length - 1 : 0;
      const e = end ? 1 : -1;
      const [ux, uz] = [D[i][0] * e, D[i][1] * e];
      const at = d => [line[i][0] + ux * d, line[i][1] + uz * d];
      const meets = placed.at(...at(.8), own);
      if (meets !== null && runs[meets].form === 'float') continue; // joined to another pontoon
      let land = null;
      for (let d = .8; land === null && d <= GANGWAY.most; d += .4) {
        const p = at(d);
        const o = placed.at(...p, own);
        if (o !== null) {
          if (runs[o].form === 'float') break;
          land = { d, top: runs[o].stations.reduce((best, s) => (Math.hypot(...middleOf(s).map((v, k) => v - p[k])) < best[0] ? [Math.hypot(...middleOf(s).map((v, k) => v - p[k])), s[4]] : best), [Infinity, 0])[1] };
        } else if (!terrain.wet(...p)) land = { d, top: terrain.height(...at(d + GANGWAY.on)) + .05 };
      }
      // land that is too high or not there leaves the pontoon to boats
      if (!land || land.top - run.water > 5 || others.taken(...at(land.d))) continue;
      // it lies as far over the pontoon as it takes to come down gently
      const down = Math.max(GANGWAY.on, Math.min(run.long * .6, GANGWAY.steep * (land.top - run.water - .55) - land.d - GANGWAY.on));
      const [a, b] = [at(-down), at(land.d + GANGWAY.on)];
      out.push({ kind: 'gangway', x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, yaw: Math.atan2(a[1] - b[1], b[0] - a[0]), long: Math.hypot(b[0] - a[0], b[1] - a[1]), wide: Math.min(GANGWAY.wide, run.wide), top: Math.max(land.top, run.water + .6), water: run.water, look: run.look });
      break; // one is enough
    }
  });
  return out;
}

/** moored: near(x, z, r) of the boats that the game has already */
export function boatsOf(runs, { terrain, placed, moored }) {
  const out = [];
  for (const run of runs) {
    if (run.form !== 'float' || run.long < LEAST) continue;
    const line = run.stations.map(middleOf);
    const D = headings(line, 2);
    const total = run.long;
    const seed = q => hash(Math.round(line[0][0]), Math.round(line[0][1]), q);
    if (!run.berths && seed(1) > BOATS.alone) continue;
    for (const side of [-1, 1]) {
      let t = .8;
      for (let n = 0; t < total; n++) {
        const draw = q => seed(10 + 40 * n + 10 * (side + 1) + q);
        const kind = run.river && draw(1) < .5 ? 0 : Math.floor(draw(1) * BOATS.kinds);
        const long = LONG[kind][0] + (LONG[kind][1] - LONG[kind][0]) * draw(2);
        const wide = long * (kind ? .31 : .36);
        if (t + long > total + 2) break;
        const m = (t + long / 2) / total * (line.length - 1);
        const i = Math.min(line.length - 1, Math.floor(m));
        t += long + BOATS.gap;
        if (draw(3) > BOATS.share) continue;
        const [ux, uz] = D[i];
        const next = line[Math.min(line.length - 1, i + 1)];
        const off = side * (widthOf(run.stations[i]) / 2 + BOATS.off + wide / 2);
        const [x, z] = [0, 1].map(k => line[i][k] + (next[k] - line[i][k]) * (m - i) + [-uz, ux][k] * off);
        const turn = draw(4) < .5 ? 1 : -1;
        const hull = [-.5, -.25, 0, .25, .5].flatMap(a => [-.5, 0, .5].map(b => [x + ux * a * (long + 1) - uz * b * wide, z + uz * a * (long + 1) + ux * b * wide]));
        if (hull.some(p => !terrain.wet(...p) || placed.at(...p, null) !== null) || moored(x, z, long / 2 + 6)) continue;
        if (out.some(o => Math.abs(o.x - x) < 14 && Math.hypot(o.x - x, o.z - z) < (o.long + long) / 2 && Math.abs((o.x - x) * -uz + (o.z - z) * ux) < (o.wide + wide) / 2 + .3)) continue;
        out.push({ kind: 'boat', x, z, yaw: Math.atan2(-uz * turn, ux * turn), long, wide, top: run.water, water: run.water, look: kind + 3 * Math.floor(draw(5) * 80) });
      }
    }
  }
  return out;
}
