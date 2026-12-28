// The pieces of power stations as the drawing of public/industry takes them: builder, height, plan, moving parts, what hangs in the air over them.
//   install() adds them to its tables the first time a player comes near a station. Kinds that are already there (stacker, pile, dome, shed, gallery, tank, ship) are used as they are.
import { KINDS, OPEN, LIGHT, AFLOAT } from '../industry/shapes.js';
import { MOVES, MOVERS, shuttle } from '../industry/motion.js';
import { AIR, STEAM, RED } from '../industry/air.js';
import { boiler, cover, hall, filter } from './boiler.js';
import { flue, pair, mouth, pipes } from './flue.js';
import { hrsg, cells, BLOCK } from './gas.js';
import { jetty, outfall, tidewall, silo, DECK } from './coast.js';
import { dome, lowroof } from './skyline.js';
const { max, min } = Math;
const TABLE = {
  boiler: [boiler, a => a[0], a => [a[1] + 8, a[2] + 24]],
  cover: [cover, a => a[0], a => [a[1], a[2]]],
  hall: [hall, a => a[2] * 1.1, a => [a[1], a[0]]],
  filter: [filter, () => 31, a => [a[0], a[1]]],
  flue: [flue, a => a[0] + 4, a => { const r = mouth(a[1], a[2]) * (a[4] ? 1.8 : 1.4); return [r * 2, r * 2]; }],
  pair: [pair, a => a[0] + 3, a => [a[1] + 14, 14]],
  hrsg: [hrsg, a => a[0], () => BLOCK],
  cells: [cells, () => 14, a => [15, a[0] * 13]],
  jetty: [jetty, () => 48, a => [a[1], a[0]]],
  outfall: [outfall, () => 3.6, a => [a[1] * 2, a[0]]],
  tidewall: [tidewall, () => DECK + 17, a => [a[0] * a[1], a[2]]],
  silo: [silo, a => a[2] + 9, a => [a[1] + 11, a[0] * (a[1] + 2)]],
  reactor: [dome, a => a[0], a => [a[1], a[1]]],
  lowroof: [lowroof, a => a[2], a => [a[1], a[0]]],
};
/** Load of n units from number i (1 is the first), as a mean; a station without a state yet stands still */
const mean = (s, i, n = 1) => { let q = 0; for (let k = 0; k < n; k++) q += s.load?.[i - 1 + k] || 0; return q / n; };
/** The plume of one pipe: bigger with the load, longer in cold and damp air */
const wet = (out, x, y, z, size, load, s, count, puffs) => { if (load > 0.02) puffs(out, x, y, z, size * (0.9 + 0.8 * load), (0.35 + 0.65 * load) * s.plume, count(6 + 8 * load), 20 + 10 * load); };
const HANG = {
  flue(out, [h, pipe, n, first, form], s, { d, lamps, puffs, count }) {
    if (h >= 60) lamps(h, mouth(pipe, n), h >= 150);
    const L = pipes(pipe, n);
    if (d > 2500) { wet(out, 0, h + 4, 0, pipe * (n > 1 ? 0.9 : 0.5), mean(s, first, n), s, count, puffs); return; }
    L.forEach(([x, z], i) => wet(out, x, h + 4, z, pipe * 0.5, mean(s, first + i), s, count, puffs));
    if (form) out.push([RED, 0, h * 0.5, 0, 1.2, 1, 0, 0]);
  },
  pair(out, [h, gap, first], s, { lamps, puffs, count }) {
    lamps(h, gap / 2 + 5, false);
    for (const i of [0, 1]) wet(out, (i - 0.5) * gap, h + 3, 0, 3.4, mean(s, first + i), s, count, puffs);
  },
  hrsg(out, [h, unit], s, { puffs, count }) {
    const load = mean(s, unit);
    if (h >= 60) out.push([RED, 0, h, 22.6, 1.1, 1, 0, 0]);
    if (load) puffs(out, 0, h, 22.6, 2.6, 0.4 * load * max(0, s.plume - 0.25), count(5), 13); // gas burns to little vapour: only seen on cold days
  },
  cells(out, [n, first, units], s, { puffs, count }) {
    const load = mean(s, first, units);
    if (load) puffs(out, 0, 13, 0, 5, 0.55 * load * s.plume, count(4 + n), 15);
  },
  boiler(out, [h, w, d], s, { d: away, lit }) {
    lit([[w / 2 + 4.5, h * 0.86, -d / 4]]);
    if (away < 2600) lit([[0, h * 0.24, d / 2 + 1], [-w / 2 - 0.5, h * 0.66, d / 3], [w / 2 + 0.5, h * 0.4, d / 3]]);
  },
  cover(out, [h, w, d], s, { lit }) {
    lit([[w / 2 + 0.6, h * 0.8, 0], [-w / 2 - 0.6, h * 0.45, 0]]);
  },
  hall(out, [l, w, h], s, { d, lit }) {
    if (d < 2600) lit([-0.35, 0, 0.35].map(k => [w / 2 + 0.6, h * 0.34, k * l]));
  },
  jetty(out, [l, head], s, { d, lit }) {
    out.push([RED, 0, 49, l / 2 - 9, 0.9, 1, 0.3, 0]);
    if (d < 4000) lit([[head * 0.45, 10, l / 2 - 11], [-head * 0.45, 10, l / 2 - 11], [3, 10, 0]]);
  },
  /** White water at the mouth, as much as the units send. Over a freezing sea it smokes: the colder the air, the more */
  outfall(out, [l, w, first, units], s, { d, count }) {
    const load = mean(s, first, units),
      cold = min(1, max(0, (4 - s.tempC) / 12));
    if (load && d < 2500) for (let i = 0, n = count(16); i < n; i++) out.push([STEAM, (((i * 0.61) % 1) - 0.5) * w * (0.7 + i / n), 0.1, (i / n) * l * 0.3, 2 + (2 * i) / n, 0.75 * load * (1 - (0.7 * i) / n), (i * 0.31) % 1, 2.4]);
    if (load && cold && d < 2500) for (let i = 0, n = count(8); i < n; i++) out.push([STEAM, (((i * 0.37) % 1) - 0.5) * w, 0.6, ((i + 0.5) / n) * l * 0.5, 2.6, 0.3 * load * cold, i / n, 9]);
  },
  /** White water where the turbines (rising tide, into the lake) or the sluices (falling tide, out to the sea) let it go */
  tidewall(out, [n, pitch, w, gate], s, { d, count }) {
    const flow = gate ? s.ebb || 0 : s.flood || 0,
      way = gate ? -1 : 1;
    if (flow > 0.02 && d < 3000)
      for (let i = 0; i < n; i++) for (let k = 0, m = count(4); k < m; k++)
        out.push([STEAM, (i - (n - 1) / 2) * pitch + (k % 2 ? 2 : -2), 0.3, way * (w / 2 + 4 + k * 7), 2.4 + k * 0.7, 0.75 * flow, ((i * 0.31 + k / m) % 1), 3.2]);
  },
};
const RUN = {
  /** The grab goes from the hold to the hopper and back */
  jetty: ([l], t, k, out) => { out[2] = shuttle(t, 9, 1.4, 14) - 3; return out; },
};
let there = false;
export function install() {
  if (there) return;
  there = true;
  Object.assign(KINDS, TABLE);
  Object.assign(AIR, HANG);
  Object.assign(MOVES, RUN);
  Object.assign(MOVERS, { jetty: 1 });
  for (const k of ['jetty', 'outfall', 'tidewall']) OPEN.add(k), AFLOAT.add(k);
  for (const k of ['silo', 'hrsg', 'cells', 'filter']) LIGHT.add(k);
}
export { TABLE };
