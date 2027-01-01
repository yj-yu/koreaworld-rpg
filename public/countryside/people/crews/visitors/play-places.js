// Where a child can be on each piece of a playground: on the seat of a swing, at both ends of a seesaw, at the foot of the slide, on a deck. The numbers are those with
// which public/nature/play-parks.js and public/grounds/playgrounds/shapes.js draw the pieces.
import { hash } from '../../../../nature/kit.js';
import { PIECES } from '../../../../grounds/playgrounds/equipment.js';
import { GRIP, SITS, SWING } from '../../visitors/poses.js';

const { cos, PI, round, sin } = Math;
const TILT = .2;   // radians of a seesaw
const CHAIR = .064; // its seat over the plank
const SIDES = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // of a deck: front, right, back, left

/** The ends of the first plank of a seesaw, one up and one down */
function seesaw(seed) {
  const o = hash(seed, 51) < .5 ? 0 : -.42;
  const a = (hash(seed, round(o * 9), 52) < .5 ? -1 : 1) * TILT;
  return [-1, 1].map(s => ({
    role: 'seesawer', u: s * 1.2 * cos(a) - .05 * sin(a), v: o, turn: -s * PI / 2, top: .52 + s * 1.2 * sin(a) + CHAIR * cos(a), need: SITS.ride, pair: true,
  }));
}

/** The second seat of some swings is a bucket for the smallest */
const seatsOf = seed => [-1, 1].filter(s => s < 0 || hash(seed, 8) >= .4);

/** Foot of every open slide, and the decks */
const structure = name => PIECES[name].towers.flatMap(({ d: [[x, z, h]], p }) => [
  { role: 'playkid', u: x, v: z, turn: 0, top: h, need: 0 },
  ...p.filter(([, , part]) => part === 'slide').map(([, side]) => {
    const [a, b] = SIDES[side];
    const out = .6 + .22 + 1.5 * h + .22;
    return { role: 'slider', u: x + a * out, v: z + b * out, turn: side * PI / 2, top: .23, need: SITS.crouch };
  }),
]);

const PLACES = {
  tower: () => structure('tower'),
  castle: () => structure('castle'),
  fort: () => structure('fort'),
  swings: seed => seatsOf(seed).map(s => ({ role: 'swinger', u: s * .82, v: 0, turn: 0, top: 0, need: 0, side: s < 0 ? 1 : 2, more: { speed: SWING.pivot / SWING.size } })),
  seesaw,
  rider: () => [{ role: 'toddler', u: -.08, v: 0, turn: PI / 2, top: .64, need: SITS.ride }],
  dome: () => [{ role: 'topkid', u: 0, v: 0, turn: 0, top: 1.55, need: SITS.bench }],
  roundabout: () => [{ role: 'slider', u: .72, v: 0, turn: PI / 2, top: .16, need: SITS.crouch }],
  ladder: () => [{ role: 'hanger', u: 0, v: 0, turn: PI / 2, top: 2.13, need: GRIP }],
  logs: () => [{ role: 'playkid', u: -1.25, v: .025, turn: PI / 2, top: .41, need: 0 }],
  sandpit: () => [[-.75, .45, 2.2], [.6, -.5, -.6]].map(([u, v, turn]) => ({ role: 'digger', u, v, turn, top: .1, need: 0, onSand: true })),
};

/** [{ role, u, v, turn, top: metres over the ground at the middle of the piece, need: where the pose has its seat or grip, pair: only both together }] */
export const placesOn = (name, seed) => PLACES[name]?.(seed) || [];
/** Pieces with a bench: metres of the seat, its height, and the v of each bench */
export const BENCHES = { seat: { wide: 1.7, top: .43, rows: [0] }, pergola: { wide: 3.2, top: .45, rows: [-.83, .83] } };
