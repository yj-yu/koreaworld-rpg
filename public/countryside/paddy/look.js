// What a paddy looks like on a day: the colour of its ground as the terrain shader paints it, and the plants that stand on it near the player.
// ESTIMATED: all colours (linear, by eye from photographs of the plains), how fast rice closes over the water (about six weeks after transplanting).
//   Heights: rice some .95 m at heading, seedlings from the machine about .14 m, barley and ryegrass .9 to 1 m, stubble .1 m.
import { BARLEY, DRAWS, RICE, stageOf } from './calendar.js';

const clamp = v => Math.max(0, Math.min(1, v));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const STUBBLE_NEW = [.42, .33, .165];
const STUBBLE_OLD = [.285, .222, .128];
const REGROWTH = [.17, .235, .07];
const SOIL_WET = [.082, .061, .041];
const SOIL_DRY = [.155, .117, .077];
const MUD = [.072, .058, .041];
const SEEDLING = [.19, .31, .065];
const LEAF = [.1, .19, .043];
const EARS = [.215, .27, .075];
const GOLD = [.45, .315, .075];
const BARLEY_WINTER = [.115, .165, .05];
const BARLEY_SPRING = [.085, .2, .042];
const BARLEY_EARS = [.2, .275, .1];
const BARLEY_RIPE = [.49, .35, .125];
const GRASS_WINTER = [.1, .16, .045];
const GRASS_SPRING = [.08, .185, .032];
const GRASS_CUT = [.25, .26, .095];

/** Rice between setting out and harvest */
function rice(age, y) {
  const day = y.plant + age;
  const toEars = y.heading - y.plant;
  const cover = .04 + .96 * step(8, 46, age);
  const ears = step(y.heading - 2, y.heading + 10, day);
  const ripe = step(y.heading + 14, y.harvest - 9, day);
  const leaf = mix(mix(SEEDLING, LEAF, step(12, 42, age)), EARS, .7 * ears);
  const colour = mix(leaf, GOLD, ripe);
  const flooded = 1 - step(toEars - 41, toEars - 37, age);
  return {
    plant: colour, cover, height: .14 + .81 * step(2, toEars, age), droop: ears * (.35 + .65 * ripe),
    ground: MUD, water: .97 * flooded, rows: .9 * (1 - .8 * step(25, 60, age)), swath: 0, clods: 0,
  };
}

/** Barley or ryegrass between sowing and cutting: up before the frost, at rest until late February, then it shoots */
function winterCrop(crop, day, age, y) {
  const up = step(6, 34, age);
  const spring = day < y.cut ? step(48, 98, day) : 0;
  const barley = crop === BARLEY;
  const shoot = day < y.cut ? step(68, y.cut - (barley ? 34 : 8), day) : 0;
  let plant = mix(barley ? BARLEY_WINTER : GRASS_WINTER, barley ? BARLEY_SPRING : GRASS_SPRING, spring);
  let droop = 0;
  if (barley && day < y.cut) {
    const ears = step(104, 116, day);
    plant = mix(mix(plant, BARLEY_EARS, ears), BARLEY_RIPE, step(131, y.cut - 4, day));
    droop = .3 * ears;
  }
  return { plant, cover: up * (.45 + .55 * spring), height: .02 + .07 * up + (barley ? .8 : .88) * shoot, droop, ground: SOIL_DRY, water: 0, rows: .55 * (1 - spring), swath: 0, clods: .4 * (1 - up) };
}

function stubble(age) {
  const again = .3 * step(8, 26, age) * (1 - step(42, 70, age)); // cut rice sprouts again until the frost
  const plant = mix(mix(STUBBLE_NEW, STUBBLE_OLD, step(12, 75, age)), REGROWTH, again);
  return { plant, cover: 1, height: .1, droop: 0, ground: SOIL_DRY, water: 0, rows: .5, swath: 1 - .8 * step(14, 45, age), clods: 0 };
}

const bare = (ground, water, clods) => ({ plant: ground, cover: 0, height: 0, droop: 0, ground, water, rows: 0, swath: 0, clods });

/** Plants and ground of a paddy. crop, draw: as in calendar.js */
export function standOf(crop, lat, draw, day) {
  const { stage, age, y } = stageOf(crop, lat, draw, day);
  switch (stage) {
    case 'rice': return rice(age, y);
    case 'water': return bare(MUD, .97 * step(-1, 3, age), .35 * (1 - step(4, 9, age)));
    case 'soil': return bare(mix(SOIL_WET, SOIL_DRY, step(2, 16, age)), 0, 1);
    case 'cut': return { ...stubble(age), plant: crop === BARLEY ? STUBBLE_NEW : GRASS_CUT };
    case 'winter': return winterCrop(crop, day, age, y);
    default: return stubble(age);
  }
}

/** The paddy as the ground shader paints it: colour, visible water, contrast of planted rows, straw left by the combine, height of the plants, clods. All 0 to 1 */
export function groundOf(stand) {
  const { plant, cover, ground, water, rows, swath, height, clods } = stand;
  return { colour: mix(ground, plant, cover), water: water * (1 - cover), rows: rows * Math.min(1, cover * 4), swath, tall: Math.min(1, height), clods };
}

/** Everything of a day at a latitude: [crop - RICE][draw] -> stand */
export const standsOf = (lat, day) => [0, 1, 2].map(c => Array.from({ length: DRAWS }, (_, draw) => standOf(RICE + c, lat, draw, day)));
