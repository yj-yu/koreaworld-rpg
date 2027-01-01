// What stands on the training grounds of driving schools and in dog parks: the kinds of a row of public/data/grounds/training_*.bin (../pits/rows.js), and the
// sizes both the bake and the game need.
//   READ from 도로교통법 시행규칙 별표 23 (as amended 2026-02-24), 1의2, the course for the ordinary licences of class 1 and 2: every number of ROAD, HILL, SPEED, BAY and
//   JUNCTION that is not marked ESTIMATED.
import { codec } from '../pits/rows.js';

export const ROAD = {
  half: 3.5,     // the road is 7 m wide or more, two lanes of 3 m
  edge: 3,       // from the middle line to the line along the edge
  line: .12,     // lines are 10 to 15 cm wide
  kerb: .15,     // width, 10 cm or more
  high: .12,     // height, 10 cm or more
  turn: 8,       // radius of the middle line in a bend. ESTIMATED
};
export const HILL = { high: 1, up: .12, top: 4, down: .08, wall: .5 }; // 1 m or more; up 10 to 12.5 %, 4 m on top, down 6.5 to 9 %; a wall of 50 cm or more on both sides
HILL.long = HILL.high / HILL.up + HILL.top + HILL.high / HILL.down;
export const SPEED = 40;  // metres of the straight on which the car has to go faster than 20 km/h
export const BAY = { lane: 3.5, bay: 3, deep: 4.8, side: 4.8, corner: 1, check: 1 }; // right-angled parking: the lane, the bay beside it, the lane before and behind it
BAY.long = 2 * BAY.side + BAY.bay;
export const JUNCTION = { corner: 4, walk: 2, before: 2, stop: .3 }; // radius, crossing, metres from it to the stop line, width of that
export const CORE = ROAD.half + JUNCTION.corner; // metres from the middle of a junction to where its roads begin
export const START = .5;  // width of the lines of start and finish

const fixed = (w, d) => () => [w, d];
const along = d => ({ long }) => [long, d];
const WIDE = 2 * (ROAD.half + ROAD.kerb);

export const KINDS = {
  // course. u runs along the road
  road: { sizes: ['long'], notes: ['kerbs'], box: along(WIDE) },          // kerbs: 1 on the side of -v, 2 on that of +v
  bend: { box: fixed(ROAD.turn + WIDE / 2, ROAD.turn + WIDE / 2) },       // a quarter turn from the left side of its box to the side of +v
  core: { notes: ['arms'], box: fixed(2 * CORE, 2 * CORE) },              // arms: 1 to +u, 2 to +v, 4 to -u, 8 to -v
  arm: { box: fixed(4.6, 2 * ROAD.half) },                                // crossing and stop line, the junction on the side of -u
  bar: { sizes: ['size'], box: ({ size }) => [size, ROAD.edge] },         // white line over the lane of those who drive along +u
  hill: { box: fixed(HILL.long, WIDE + .5) },
  bay: { notes: ['side'], box: fixed(BAY.long, BAY.lane + 2 * BAY.deep) }, // side: -1 or 1, on which side of v the bay lies. The way in is at -u
  signal: { box: fixed(1.8, .6) },                                        // looks along +v, as do signs
  sign: { box: fixed(.7, .3) },                                           // look: which of SIGNS
  car: { box: fixed(1.9, 5.1) },                                          // look & 1: the lorry of class 1, else the car of class 2
  booth: { box: fixed(8, 4.6) },
  yard: { sizes: ['long', 'wide'], box: ({ long, wide }) => [long, wide] }, // asphalt with marked places
  rail: { sizes: ['long'], box: along(.4) },                              // steel beam before the place where they wait
  // dog park
  fence: { sizes: ['long'], box: along(.2) },
  lock: { box: fixed(2.6, 2.4) },                                         // two gates one behind the other, the way in along -v
  aframe: { box: fixed(1.2, 4.6) },
  walk: { box: fixed(.8, 11) },
  seesaw: { box: fixed(.8, 3.8) },
  jump: { box: fixed(2.4, .6) },
  tunnel: { sizes: ['long'], box: ({ long }) => [1, long] },
  weave: { box: fixed(.6, 7) },
  tyre: { box: fixed(1.8, .6) },
  bench: { box: fixed(1.9, .8) },
  shade: { box: fixed(4.2, 3.2) },
  board: { box: fixed(1.2, .3) },
  post: { box: fixed(.8, .5) },                                           // bags and a bin
};

/** Signs beside the course, by their numbers in 시행규칙 별표 6 */
export const SIGNS = ['224', '225', '319', '101', '102', '116', '117', '226'];

export const { names: NAMES, boxOf, pack, unpack } = codec(KINDS);
