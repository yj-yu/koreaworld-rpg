// Heads, tools and things of the visitors and workers of the grounds, rows for the tables of ../figures.js: near in at most 336 triangles with the body, from
// afar in at most 84. A tool hangs down from the right palm, a thing stands on the ground with its person.
//   Sizes: the swing is that of nature/play-parks.js. ESTIMATED: all others; a hand rod of 3.6 m, a level on its tripod with the eyepiece at 1.45 m.
import { GEAR, HAIR, HAT, IRON, LOAD, STRAW } from '../dress.js';
import { B, G, H, T, face, ring, stick } from '../forms.js';
import { SWING } from './poses.js';

const hair = (y, w, h, z = 0, c = HAIR) => ({ ...ring(y, w, h, H, c), z });

/** Safety helmet with its peak, over the hair */
function helmet(m, near) {
  face(m, near, HAIR, HAT);
  if (near) {
    m.tube(6, [hair(1.535, .096, .118, 0, HAT), hair(1.6, .086, .105, 0, HAT), hair(1.655, .045, .06, 0, HAT)], [false, true]);
    m.flat([[-.075, 1.54, .1], [.075, 1.54, .1], [.055, 1.525, .165], [-.055, 1.525, .165]], H, HAT);
  } else m.tube(4, [hair(1.53, .085, .11, 0, HAT), hair(1.64, .05, .065, 0, HAT)], [false, true]);
}

export const VISITOR_HEADS = {
  /** A child without its school bag */
  kid(m, near) {
    face(m, near, HAIR, HAIR, 1.16);
    if (near) m.tube(6, [hair(1.53, .09, .1, -.016), hair(1.63, .072, .09, -.01)], [false, true]);
  },
  crop(m, near) {
    face(m, near, HAIR);
    if (near) m.tube(6, [hair(1.535, .083, .098, -.012), hair(1.615, .066, .082, -.01)], [false, true]);
  },
  /** Hair down to the neck */
  bob(m, near) {
    face(m, near, HAIR);
    if (near) m.tube(6, [hair(1.4, .078, .05, -.05), hair(1.53, .092, .098, -.018), hair(1.625, .066, .08, -.012)], [false, true]);
    else m.tube(3, [hair(1.4, .07, .05, -.04), hair(1.62, .07, .08, -.02)], [false, false]);
  },
  helmet,
  /** The dark shield of a welder, down before the face */
  shield(m, near) {
    helmet(m, near);
    m.flat([[-.095, 1.56, .09], [0, 1.56, .15], [.095, 1.56, .09], [.075, 1.36, .1], [0, 1.34, .15], [-.075, 1.36, .1]], H, GEAR, [0, .2, 1]);
  },
};

export const VISITOR_TOOLS = {
  /** Light baton of those who guide lorries, lit red */
  baton(m) { stick(m, .05, -.45, .022, LOAD); },
  torch(m) { stick(m, .03, -.16, .014, IRON); },
  /** A panel of formwork across the front, between both hands */
  panel(m) { m.box([-.3, -.42, -.03], [.9, .16, .03], STRAW, T); },
  /** Rod with its reel. The light stick at the tip shines at night (../dress.js) */
  rod(m, near) {
    stick(m, .4, -3.6, .009);
    if (near) m.box([-.03, -.02, .02], [.03, .06, .1], IRON, T);
    m.flat([[-.012, -3.5, 0], [.012, -3.5, 0], [.012, -3.66, 0], [-.012, -3.66, 0]], T, LOAD, [0, .3, 1]);
  },
  /** Watering can: the handle is in the hand, the spout looks ahead */
  can(m, near) {
    m.box([-.08, -.3, -.13], [.08, -.08, .1], LOAD, T);
    m.flat([[0, -.24, .1], [0, -.18, .1], [0, 0, .36], [0, -.04, .37]], T, LOAD, [1, .3, 0]);
    if (near) m.flat([[-.012, -.08, -.1], [.012, -.08, -.1], [.012, .02, 0], [-.012, .02, 0]], T, GEAR);
  },
  /** Something small in the hand: a cup, a telephone, a bottle */
  cup(m) { m.box([-.035, -.05, -.02], [.035, .09, .03], LOAD, T); },
  /** A full bag */
  sack(m, near) { m.tube(near ? 4 : 3, [.0, -.14, -.36].map((y, i) => ring(y, [.03, .13, .14][i], [.02, .09, .1][i], T, LOAD)), [false, near]); },
  /** A leash taken up in a loop, for the dog runs free */
  leash(m) { for (const s of [-1, 1]) m.flat([[0, 0, s * .01], [0, -.18, s * .05], [0, -.36, s * .012], [0, -.36, s * -.004], [0, -.18, s * .03], [0, 0, 0]], T, LOAD, [1, .2, 0]); },
};

const small = v => v / SWING.size; // to the shape of a child of that size

export const VISITOR_THINGS = {
  /** Seat and chains of a swing. They turn with the child, so the still ones of the playground are left out (public/grounds/playgrounds/theme.js) */
  swing(m, near) {
    const [half, y, top] = [small(SWING.wide / 2), small(SWING.seat), small(SWING.pivot)];
    for (const s of [-1, 1]) m.flat([[s * half - .012, y, 0], [s * half + .012, y, 0], [s * half + .012, top, 0], [s * half - .012, top, 0]], G, IRON, [s, .2, .6]);
    if (near) m.box([-half - .02, y - .035, -.12], [half + .02, y, .12], GEAR, G);
    else m.flat([[-half, y, -.12], [half, y, -.12], [half, y, .12], [-half, y, .12]], G, GEAR);
  },
  /** Pram: seat with a hood on four wheels, its bar in the hands */
  pram(m, near) {
    for (const s of [-1, 1]) {
      m.flat([[s * .19, .97, .36], [s * .19, .93, .4], [s * .22, .1, .98], [s * .22, .1, .9]], G, GEAR, [s, .3, .3]);
      if (near) for (const z of [.5, .94]) m.flat([[s * .24, 0, z], [s * .24, .09, z + .09], [s * .24, .18, z], [s * .24, .09, z - .09]], G, HAIR, [s, 0, .2]);
    }
    m.box([-.17, .4, .52], [.17, .62, .98], LOAD, G);
    m.flat([[-.18, .6, .54], [.18, .6, .54], [.18, .98, .62], [-.18, .98, .62]], G, LOAD, [0, .5, -1]);
    m.flat([[-.18, .98, .62], [.18, .98, .62], [.18, .86, .86], [-.18, .86, .86]], G, LOAD, [0, 1, .4]);
  },
  pack(m, near) {
    m.box([-.13, .98, -.29], [.13, 1.3, -.09], LOAD, B);
    if (near) for (const s of [-1, 1]) m.flat([[s * .1, 1.33, -.1], [s * .06, 1.33, -.1], [s * .06, 1.33, .06], [s * .1, 1.33, .06]], B, LOAD);
  },
  /** Bands of a warning vest that throw back the light */
  bands(m, near) {
    if (near) for (const [y, w] of [[.985, .15], [1.1, .16]]) m.tube(6, [{ ...ring(y, w, .108, B, GEAR), z: .004 }, { ...ring(y + .045, w + .004, .11, B, GEAR), z: .006 }], [false, false]);
  },
  /** A level on three legs */
  level(m, near) {
    for (let i = 0; i < 3; i++) {
      const [x, z] = [Math.sin(i * 2.094 + Math.PI / 3), Math.cos(i * 2.094 + Math.PI / 3)];
      m.flat([[x * .04 - .015, 1.32, .52 + z * .04], [x * .04 + .015, 1.32, .52 + z * .04], [x * .4 + .015, 0, .52 + z * .34], [x * .4 - .015, 0, .52 + z * .34]], G, STRAW, [x, .3, z]);
    }
    if (near) m.tube(6, [{ x: 0, y: 1.42, z: .4, w: .045, h: .045, part: G, c: IRON }, { x: 0, y: 1.42, z: .66, w: .055, h: .055, part: G, c: IRON }], [true, true]);
    else m.box([-.05, 1.34, .42], [.05, 1.48, .64], IRON, G);
  },
  coolbox(m) { m.box([.42, 0, -.2], [.82, .32, .08], HAT, G); },
};

/** Rows of FIGURES. vest: the forearm's colour goes up to the shoulder */
export const VISITOR_FIGURES = {
  kid: { head: 'kid' },
  swinger: { head: 'kid', thing: 'swing' },
  lady: { head: 'bob' },
  gent: { head: 'crop' },
  pusher: { head: 'bob', thing: 'pram' },
  hiker: { head: 'cap', thing: 'pack' },
  builder: { head: 'helmet', vest: true, thing: 'bands' },
  guide: { head: 'helmet', vest: true, tool: 'baton', thing: 'bands' },
  welder: { head: 'shield', tool: 'torch' },
  bearer: { head: 'helmet', vest: true, tool: 'panel' },
  surveyor: { head: 'helmet', vest: true, thing: 'level' },
  caster: { head: 'cap', tool: 'rod', thing: 'coolbox' },
  waterer: { head: 'sunhat', loose: true, tool: 'can' },
  holder: { head: 'crop', tool: 'cup' },
  bagger: { head: 'bob', tool: 'sack' },
  owner: { head: 'crop', tool: 'leash' },
};
