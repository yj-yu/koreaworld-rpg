// Where a dam lets the water of a flood go. An embankment has its spillway at one end, where the hill carries a chute round the body, a gravity dam in its middle.
//   Published: bank, gates or width of the sill for a few (figures.mjs). ESTIMATED otherwise: the end where the ground of the game stands least in the way of the chute,
//   and a width by the size of the lake.
import { BANKS } from '../../../../public/grounds/dams/format.js';
import { floorOf } from '../../../../public/grounds/dams/chute.js';
import { fitOf, slopeOf } from '../../../../public/grounds/dams/fit.js';

const LEAST = 12;  // metres of a chute
const LONGEST = 85;
const DIG = 1;     // metres of hill that may stand in the way of the first metres
const GATE = { wide: 8, high: 6 }; // ESTIMATED size of a gate of which none is published

const NO_GATES = { bays: 0, bay: 0, gate: 0 };
const NONE = { spill: 0, wide: 0, mouth: 0, run: 0, ...NO_GATES };

function widthOf({ surface, level, freeboard, floor }, { gates, open: sill }) {
  if (sill) return sill;
  if (gates) return gates[0] * (gates[1] || GATE.wide) * 1.2;
  return Math.min(40, Math.max(7, 5 + (level + freeboard - floor) * .4 + Math.sqrt(surface) / 50));
}

/** The fields of the spillway of a dam that has all others, on the land of the game */
export function spillOf(dam, env, figures) {
  const { line, kind } = dam;
  if (!BANKS.has(kind) && kind !== 'wall') return NONE;
  if (kind === 'dike' || line.last < 4) return NONE;
  const interval = line.long / line.last;
  const most = kind === 'wall' ? line.last - 2 : Math.max(1, Math.floor(line.last / 3));
  const wide = Math.min(most, Math.max(1, Math.round(widthOf(dam, figures) / interval)));
  const [n, w, h] = figures.gates || [];
  const room = wide * interval;
  // no more gates than there is room for
  const bays = n ? Math.min(n, Math.max(1, Math.floor(room / 5))) : 0;
  const gates = bays ? { bays, bay: Math.min(w || GATE.wide, room / bays * .84), gate: h || GATE.high } : NO_GATES;
  const fit = fitOf(dam, env);
  const clear = (i, n = wide) => Array.from({ length: n + 1 }, (_, k) => i + k).every(k => dam.valley[k] > 0 && fit.stands(k));
  if (kind === 'wall') {
    const spill = Math.round((line.last - wide) / 2);
    return dam.road || !clear(spill) ? NONE : { spill, wide, mouth: 0, run: Math.min(60, Math.min(...dam.valley.slice(spill, spill + wide + 1))), ...gates };
  }
  const shifts = Array.from({ length: 1 + Math.floor(line.last / 3) }, (_, k) => k);
  const starts = new Set([
    ...(figures.spill === 'left' ? [] : shifts),
    ...(figures.spill === 'right' ? [] : shifts.map(k => line.last - wide - k)),
  ]);
  let best = null;
  for (const spill of starts) {
    for (const place of [open, tunnel]) {
      // no culvert is as wide as an open sill
      const across = place === tunnel ? Math.min(2, wide) : wide;
      const first = spill && spill === line.last - wide ? line.last - across : spill;
      if (first < 0 || !clear(first, across)) continue;
      const toEnd = Math.min(first, line.last - across - first);
      const found = place(dam, fit, first, across);
      if (!found) continue;
      // near the end of the dam, short, and rather over the crest than under it
      // Published gates stand on the crest wherever a chute can begin there
      const cost = (figures.gates && found.mouth ? 50 : 0) + toEnd + (found.run - 20) * .1 + (found.mouth ? 2 + found.mouth * .1 : Math.max(0, found.dig) * 5);
      if (!best || cost < best.cost) best = { cost, spill: first, wide: across, mouth: found.mouth, run: found.run };
    }
  }
  if (!best) return NONE;
  const { cost, ...place } = best;
  return { ...place, ...(place.mouth ? NO_GATES : gates) };
}

/** Metres from the line to the foot of the body on the ground of the game, the farthest of the stations of a spillway */
const footAt = (dam, fit, spill, wide) => Math.max(...Array.from({ length: wide + 1 }, (_, k) => {
  const rows = slopeOf(dam, fit, spill + k, 1, { slope: dam.outward, limit: dam.valley[spill + k], rows: 2 });
  return rows.at(-1)[0];
}));
const roomOf = (dam, spill, wide) => Math.min(LONGEST, ...dam.valley.slice(spill, spill + wide + 1));
const digOf = (dam, fit, place) => floorOf({ ...dam, ...place }, { ...fit, floor: null }).dig;

/** A sill over the crest: { mouth: 0, run, dig }, or null where the hill stands in the way of its chute */
function open(dam, fit, spill, wide) {
  if (dam.road) return null;
  const run = Math.min(roomOf(dam, spill, wide), footAt(dam, fit, spill, wide) + 14);
  if (run - dam.crest / 2 - 2.5 < LEAST) return null;
  const dig = digOf(dam, fit, { spill, wide, mouth: 0, run });
  return dig > DIG ? null : { mouth: 0, run, dig };
}

/** A tunnel or culvert whose mouth lies below the body, where the hill has come down under the level of the lake */
function tunnel(dam, fit, spill, wide) {
  const room = roomOf(dam, spill, wide);
  for (let mouth = Math.ceil(footAt(dam, fit, spill, wide)) + 1; mouth + LEAST <= room; mouth += 2) {
    const run = Math.min(room, mouth + 34);
    const dig = digOf(dam, fit, { spill, wide, mouth, run });
    if (dig <= 0) return { mouth, run, dig };
  }
  return null;
}
