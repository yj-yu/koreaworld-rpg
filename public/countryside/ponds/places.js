// The farms of public/data/country/ponds.json: how they are written down and what stands on each kind, in metres of the frame of the farm (u right, v front, the
// side of the road). Pure: read by the bake, the game and the test.
// Sizes
//   Shrimp: a pond of the fisheries test station in Taean had 1,616 to 1,848 m2 (koreascience.kr JAKO200707341593391); most farms use 1 to 3 ha
//   (JAKO201031559289439), more than the open ground of the game has in one piece, so the smaller pond is the one built here.
// ESTIMATED: every other size, the number of ponds, and the layout.
import { unpackTurn } from '../compact.js';

export const KINDS = ['trout', 'eel', 'shrimp', 'catfish', 'lotus', 'parsley', 'tunnels', 'snail'];
const { PI } = Math;

const truck = (u, v, load = 'tanks') => ({ shape: 'truck', u, v, w: 2.2, d: 5.6, turn: PI / 2, load });
const sign = (u, v, words) => ({ shape: 'sign', u, v, w: 3.2, d: .7, words });

/** A field of two by two plots; order: the plot that is dug or cut first has 0 */
const plots = (shape, w, d, v) => [0, 1, 2, 3].map(n => ({ shape, u: (n % 2 ? 1 : -1) * (w / 2 + .5), v: v + (n < 2 ? 1 : -1) * (d / 2 + .5), w, d, order: n }));

/** size: ground of the farm. fall: metres of height one piece may lie across. pieces: the first ones are what the farm is about */
export const FARMS = {
  trout: {
    size: [30, 42], fall: 1.6,
    pieces: [
      { shape: 'raceway', u: -6, v: -10.6, w: 13.4, d: 13 }, { shape: 'raceway', u: -6, v: 3.6, w: 13.4, d: 13 },
      { shape: 'intake', u: -6, v: -19.3, w: 4, d: 2.6 }, { shape: 'hatchery', u: 8.2, v: -9, w: 10, d: 13 },
      { shape: 'feedshed', u: 8.6, v: 2.6, w: 6, d: 4.4 }, { shape: 'weigh', u: 2.6, v: 14, w: 4.4, d: 2.6 }, truck(9, 9.4), sign(-9, 17.5, '송어 양식장'),
    ],
  },
  eel: {
    size: [36, 44], fall: 1,
    pieces: [
      { shape: 'eelhouse', u: -11.5, v: -4, w: 10, d: 32 }, { shape: 'eelhouse', u: 0, v: -4, w: 10, d: 32 },
      { shape: 'boiler', u: 12, v: -16, w: 6, d: 5 }, { shape: 'oxygen', u: 12, v: -8.4, w: 4.6, d: 4.6 }, { shape: 'reservoir', u: 12, v: -1.6, w: 6, d: 3 },
      { shape: 'generator', u: 12, v: 3.6, w: 3.4, d: 3 }, { shape: 'weigh', u: 3, v: 16.4, w: 4.4, d: 2.6 }, truck(12, 9.6), sign(-11, 17.5, '뱀장어 양식장'),
    ],
  },
  shrimp: {
    size: [50, 54], fall: 1.1,
    pieces: [
      { shape: 'shrimp', u: 0, v: -6, w: 48, d: 42 }, { shape: 'generator', u: -18, v: 19, w: 3.4, d: 3 }, { shape: 'feedshed', u: -10, v: 19, w: 6, d: 4.4 },
      { shape: 'weigh', u: 0, v: 19.4, w: 4.4, d: 2.6 }, truck(8, 19.6), sign(18, 22, '새우 양식장'),
    ],
  },
  catfish: {
    size: [56, 46], fall: 1.1,
    pieces: [
      { shape: 'catfish', u: -13.7, v: -5, w: 26, d: 34 }, { shape: 'catfish', u: 13.7, v: -5, w: 26, d: 34 }, { shape: 'feedshed', u: -16, v: 16.6, w: 6, d: 4.4 },
      { shape: 'generator', u: -8, v: 16.2, w: 3.4, d: 3 }, { shape: 'weigh', u: 0, v: 17, w: 4.4, d: 2.6 }, truck(8, 17), sign(18, 19, '메기 양식장'),
    ],
  },
  lotus: {
    size: [44, 40], fall: .9,
    pieces: [...plots('lotus', 20, 15, -3), { shape: 'hosepump', u: -12, v: 15.4, w: 2.6, d: 2 }, { shape: 'crates', u: 12, v: 15.4, w: 4.4, d: 2.4, goods: 'roots' }, truck(2, 15.6, 'roots')],
  },
  parsley: {
    size: [42, 36], fall: .7,
    pieces: [...plots('parsley', 18, 13, -3), { shape: 'washhut', u: 12, v: 14, w: 7, d: 4.6 }, { shape: 'crates', u: 4, v: 13.8, w: 4.4, d: 2.4, goods: 'greens' }],
  },
  tunnels: {
    size: [32, 46], fall: 1,
    pieces: [
      ...[-9, 0, 9].map((u, order) => ({ shape: 'tunnel', u, v: -5, w: 7.4, d: 34, order })), { shape: 'washhut', u: 9, v: 17.4, w: 7, d: 4.6 },
      { shape: 'crates', u: 2, v: 17, w: 4.4, d: 2.4, goods: 'greens' }, sign(-9, 18.5, '미나리'),
    ],
  },
  snail: {
    size: [28, 24], fall: .7,
    pieces: [{ shape: 'snail', u: -6.4, v: -3, w: 12, d: 16 }, { shape: 'snail', u: 6.4, v: -3, w: 12, d: 16 }, { shape: 'feedshed', u: 7, v: 8.8, w: 6, d: 4.4 }, sign(-7, 9.5, '우렁이 농장')],
  },
};

/** areas: { 'sido|county': [[kind, x, z, direction in 256 steps, 1 if a bus stop names the farm], ...] } */
export function decodeFarms(areas) {
  return Object.entries(areas).flatMap(([area, rows]) => rows.map(([kind, x, z, turn, named]) => {
    const [sido, county] = area.split('|');
    const type = KINDS[kind];
    return { kind: type, x, z, yaw: unpackTurn(turn), named: !!named, sido, county, r: Math.hypot(...FARMS[type].size) / 2, seed: Math.abs(x * 31 + z * 7) % 1e6 };
  }));
}

/** A place in the frame of a farm */
export function toWorld({ x, z, yaw }, u, v) {
  const s = Math.sin(yaw);
  const c = Math.cos(yaw);
  return [x + c * u + s * v, z - s * u + c * v];
}
