// What can stand in a playground: the space each piece takes and the space that has to stay free round it, for the bake (layout.mjs) and the game.
//   Free space after the Korean safety standard for play equipment (어린이제품 안전 특별법, 안전인증기준 부속서 2 어린이놀이기구):
//     part 1, 4.2.8.2.4   1.5 m round a raised part, 2/3 h + 0.5 m where one can fall from more than 1.5 m
//     part 5, 4.3         2 m round a roundabout
//     part 6, 4.10        1 m round a seesaw or spring rider in its outermost position
//   ESTIMATED, not found in the text of the Korean standard: in front of and behind a swing .867 of its length and 1.75 m more, 2.25 m on sand (the rule
//   of EN 1176-2 as we know it), 2 m to run out at the foot of a slide, and everything round benches, signs, sand pits and exercise machines.
//   ESTIMATED too: which pieces a playground has. The map only gives its place and outline.
const SWING = 1.82; // metres from the beam to the seat, as nature/play-parks.js draws it
const FALL = 1.5;

const swingRoom = sand => .867 * SWING + (sand ? 2.25 : 1.75);
const round = (box, m) => box.map((v, i) => v + (i % 2 ? m : -m));

/** One deck of a play structure for structure() of nature/play-parks.js: decks [x, z, height, roof], parts [deck, side, part], open sides. Sides: 0 front, 1 right, 2 back, 3 left */
const deck = (x, h, parts, open = {}) => ({ d: [[x, 0, h, 1]], l: [], p: parts.map(([side, part]) => [0, side, part]), open: [open] });

/**
 * box, room: [u from, u to, v from, v to] in metres, u to the right, v to the front.
 * turns: the quarter turns that make a difference. towers: every deck is a site of its own.
 */
export const PIECES = {
  tower: { box: [-2.25, 3.05, -.85, 1.45], room: [-3.75, 5.05, -2.35, 2.95], towers: [deck(0, 1.2, [[1, 'slide'], [3, 'stairs'], [0, 'net']])] },
  castle: {
    box: [-3.1, 3.95, -1.8, 3.5], room: [-4.6, 5.95, -3.3, 5.5],
    towers: [deck(-.6, 1.5, [[0, 'slide'], [3, 'stairs']], { 1: 'deck' }), deck(.6, 1.5, [[1, 'tube'], [2, 'arch'], [0, 'wall']], { 3: 'deck' })],
  },
  fort: {
    box: [-3.7, 4.95, -1.8, 3.5], room: [-5.2, 6.95, -3.5, 5.5],
    towers: [
      deck(-1.2, 1.5, [[3, 'stairs'], [2, 'net'], [0, 'slide']], { 1: 'deck' }),
      deck(0, 1.5, [[0, 'wall'], [2, 'arch']], { 1: 'deck', 3: 'deck' }),
      deck(1.2, 1.8, [[1, 'tube'], [2, 'wall']], { 3: 'deck' }),
    ],
  },
  swings: { box: [-1.85, 1.85, -.95, .95], turns: [0, 1], room: sand => [-2.35, 2.35, -swingRoom(sand), swingRoom(sand)] },
  seesaw: { box: [-1.5, 1.5, -.6, .6], turns: [0, 1], margin: 1 },
  rider: { box: [-.6, .6, -.3, .3], margin: 1 },
  roundabout: { box: [-1, 1, -1, 1], turns: [0], margin: 2 },
  dome: { box: [-1.65, 1.65, -1.65, 1.65], turns: [0], margin: FALL },
  ladder: { box: [-1.75, 1.75, -.4, .4], turns: [0, 1], margin: FALL },
  bars: { box: [-1.95, 1.95, -.1, .1], turns: [0, 1], margin: FALL },
  logs: { box: [-2.4, 2.4, -.6, .6], turns: [0, 1], margin: FALL },
  sandpit: { box: [-1.9, 1.9, -1.5, 1.5], turns: [0, 1], margin: .5 },
  seat: { box: [-.85, .85, -.25, .25], turns: [0, 1], margin: .3 },
  pergola: { box: [-2.1, 2.1, -1.5, 1.5], turns: [0, 1], margin: .3 },
  notice: { box: [-.5, .5, -.1, .1], margin: .2 },
  machine: { box: [-1.25, 1.25, -.75, .75], margin: .4 },
};
export const NAMES = Object.keys(PIECES);

/** The free space of a piece, [u from, u to, v from, v to] */
export function roomOf(name, sand) {
  const { room, box, margin } = PIECES[name];
  if (margin) return round(box, margin);
  return typeof room === 'function' ? room(sand) : room;
}

/** [u, v] of a piece turned by q quarters, as sculpt() turns: u' = u cos + v sin, v' = v cos - u sin */
export const turned = (u, v, q) => [[u, v], [v, -u], [-u, -v], [-v, u]][q];

/** A space [u from, u to, v from, v to] turned by q quarters */
export function turnedBox([a, b, c, d], q) {
  const [p, r] = [turned(a, c, q), turned(b, d, q)];
  return [Math.min(p[0], r[0]), Math.max(p[0], r[0]), Math.min(p[1], r[1]), Math.max(p[1], r[1])];
}
