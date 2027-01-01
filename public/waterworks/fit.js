// How a work sits in its valley: levels read from the ground and the water of the running map.
//   The elevation data of the game holds the dams of the year 2000 as soft ridges some 10 m lower than their crest, and every water has the level of the survey.
//   So the crest takes its documented elevation where the measured reservoir agrees with the documented levels. Anywhere else (a dam younger than the survey,
//   the coarse map before the fine tiles are in) it stands above the reservoir by the documented freeboard. Where the survey shows neither dam nor lake, only the
//   valley of before, it gets its documented height, but no more than the slopes at its ends can hold: the lake behind it then stays as low as the survey has it.
const WATER = 3;
const { max, min, abs } = Math;
const median = a => a.sort((x, y) => x - y)[a.length >> 1];
const SPAN = [.2, .35, .5, .65, .8];

/** Highest regular water of a work, 0 where no level is known */
const regular = ({ full, limit, flood }) => full ?? limit ?? (flood ? flood - 2 : 0);
/** Metres between the highest regular water and the crest. ESTIMATED 5 m where no pair of levels is known */
export const freeboard = work => (work.crest && regular(work) ? work.crest - regular(work) : 5);

/** Level of the water on one side, or null. near, far: metres from the axis */
export function waterLevel(axis, H, cover, side, near, far, step = 15) {
  const found = [];
  for (const q of SPAN) {
    for (let d = near; d <= far; d += step) {
      const p = axis.world(q * axis.L, side * d);
      if (cover(...p) === WATER) { found.push(H(...p)); break; }
    }
  }
  return found.length ? median(found) : null;
}

export function fitWork(work, axis, { H, cover, deck }) {
  const ground = (s, d) => H(...axis.world(s, d));
  const ridge = median(SPAN.map(q => max(ground(q * axis.L, 0), ground(q * axis.L, 8), ground(q * axis.L, -8))));
  const floor = min(...SPAN.map(q => min(ground(q * axis.L, 120), ground(q * axis.L, 220))));
  const up = waterLevel(axis, H, cover, -1, 10, 260) ?? ridge - 6;
  const down = waterLevel(axis, H, cover, 1, 20, 420) ?? floor;
  const low = work.low ?? (work.full ?? work.flood ?? 0) - 45;
  const surveyed = !!work.crest && up > low && up < (work.flood ?? work.crest) + 3 && abs(ridge - work.crest) < 25;
  const empty = !work.body && work.type !== 'weir' && work.type !== 'barrage' && up < floor + work.high * .4;
  const slopes = min(ground(0, 0), ground(axis.L, 0)) + 4;
  // ESTIMATED: without a documented crest, 8 % of the height (measured from the foundation) lies under the river bed
  const valley = empty ? min(work.crest ?? floor + work.high * .92, slopes) : -Infinity;
  const road = deck?.(axis) ?? null; // height of a mapped road along the crest
  const crest = road ?? (surveyed ? work.crest : max(up + freeboard(work), ridge + .5, valley));
  /** game height of a documented elevation */
  const level = el => crest + el - (work.crest ?? regular(work) + freeboard(work));
  const water = crest - freeboard(work); // the highest regular water, up to which the gates close
  return { ground, up, down: min(down, up), crest, road, surveyed, level, water };
}

/** Whether the ground under the work has changed since it was measured: finer tiles have come in */
export function moved(before, fit, axis) {
  return before.some((h, i) => abs(h - fit.ground(SPAN[i % 5] * axis.L, i < 5 ? 0 : 90)) > .6);
}
export const footprint = (fit, axis) => [0, 90].flatMap(d => SPAN.map(q => fit.ground(q * axis.L, d)));
