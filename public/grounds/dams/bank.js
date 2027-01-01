// The body of an embankment: crest, a slope of stone into the lake, a slope of grass or rock into the valley with a level step in the middle, and the ground a walker has
// on them. Agricultural reservoirs of Korea are nearly all earth dams: 17,000 of them, most under 10 m high (koreascience.kr JAKO201621650494323).
//   fill: riprap up to a metre below the crest, grass above and on the valley side, a drain of stone at the toe    rock: stone on both sides
//   faced: a slab of concrete in strips of 12 m on the lake side    dike: stone on both sides
// ESTIMATED: colours, the step, the height of the stone.
import { sheet } from '../../countryside/hill/frame.js';
import { tint } from '../../nature/kit.js';
import { ASPHALT, TRACK, WET, grass, poured, stone } from './colours.js';
import { fitOf, slopeOf } from './fit.js';
import { closeEnd, walkable } from './solid.js';
import { partFrame } from './line.js';

const LAKE = 3;   // strips of the slope on the lake side
const VALLEY = 5; // and on the valley side
const STEP = 3;   // metres of the level step

/** Both slopes at station i, from the foot in the lake to the toe in the valley */
export function section(dam, fit, i) {
  const lake = slopeOf(dam, fit, i, -1, { slope: dam.inward, limit: Math.min(dam.lake[i], 40), rows: LAKE });
  const valley = slopeOf(dam, fit, i, 1, { slope: dam.outward, limit: dam.valley[i], rows: VALLEY, berm: STEP });
  return [...lake.reverse(), ...valley];
}

/** (row across, interval) => colour of a strip of the slopes. y: its middle above the water */
function paint(dam, day, from) {
  const { kind, look, town } = dam;
  return (row, i, y) => {
    const at = from + i;
    if (row < LAKE) {
      if (kind === 'faced') return y < .3 ? tint(WET, .96 + .06 * (at % 2)) : tint(poured(look, at, 0), 1.05 - .05 * (at % 2));
      if (kind === 'fill' && row === LAKE - 1) return grass(day, look, at, row);
      return tint(stone(look, at, row), y < .3 ? .74 : 1);
    }
    if (row === LAKE) return dam.road ? grass(day, look, at, row) : kind === 'fill' && !town ? TRACK : tint(ASPHALT, 1.25);
    if (kind !== 'fill') return row === LAKE + 3 ? tint(TRACK, .95) : stone(look, at, row);
    return row === LAKE + VALLEY ? tint(stone(look, at, row), .95) : tint(grass(day, look, at, row), row === LAKE + 3 ? 1.08 : 1);
  };
}

export function* bank(part, env, out) {
  const { dam, from, to } = part;
  const fit = fitOf(dam, env);
  const f = partFrame(part, env);
  const stations = Array.from({ length: to - from + 1 }, (_, k) => from + k);
  const rows = [];
  for (const i of stations) {
    rows.push(fit.stands(i) ? section(dam, fit, i) : null);
    yield;
  }
  const colour = paint(dam, env.day, from);
  const S = f.zero(out.far);
  for (let k = 0; k + 1 < rows.length; k++) {
    if (!rows[k] || !rows[k + 1]) continue;
    const place = (e, j) => {
      const [d, y] = rows[k + e][j];
      const [u, v] = f.uv(stations[k + e], d);
      return [u, y, v];
    };
    const strip = (a, b, ground) => {
      const cells = [];
      for (let j = a; j <= b; j++) cells.push([place(0, j), place(1, j)]);
      S.mark(ground);
      sheet(S, cells, row => colour(a + row, k, (cells[row][0][1] + cells[row + 1][0][1]) / 2 - fit.water));
    };
    // a road that the game has laid lower than the lake has no slope of its own towards it, only the shore
    const sunk = dam.road && fit.top(stations[k]) < fit.water;
    if (!sunk) strip(0, LAKE, 1);
    if (!dam.road) strip(LAKE, LAKE + 1, 1); // the road of the game is the top
    strip(LAKE + 1, LAKE + 1 + VALLEY, 1);
    S.mark();
    walkable(fit, out, stations[k], sunk ? rows[k].slice(LAKE + 1) : rows[k], sunk ? rows[k + 1].slice(LAKE + 1) : rows[k + 1], dam.road && !sunk ? [LAKE, LAKE + 1] : null);
    yield;
  }
  // a wing wall where the body ends in the open: beside a spillway, a road, a house
  for (const [k, side] of [[0, -1], [rows.length - 1, 1]]) {
    const i = stations[k];
    const beyond = i + side;
    const goesOn = beyond >= 0 && beyond <= dam.line.last && dam.valley[beyond] > 0 && !atSpill(dam, i, side) && fit.stands(beyond);
    if (rows[k] && !goesOn) closeEnd(S, f, fit, i, side, rows[k], poured(dam.look, i, 3));
  }
}

const atSpill = ({ wide, spill, mouth }, i, side) => wide > 0 && !mouth && (side > 0 ? i === spill : i === spill + wide);
