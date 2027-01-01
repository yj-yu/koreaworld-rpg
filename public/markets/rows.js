// The shop rows of the covered market streets (props-ext/market-lanes.js), as rows for kit/row.js: what is sold, the boards, what stands over them up to the roof.
//   Read by eye from road view inside the markets (Gyeongdong 2025-11, Jungbu and Jungang 2013) and photos of the city magazine; which shop sells what is an estimate (추정).
//   A market with a module of its own leaves out what it draws itself: keepers(K, 'gyeongdong', { rows: [...] }).
import { GYEONGDONG_EW } from './gyeongdong-signs.js';
const RAINBOW = ['#e3b32c', '#c0342b', '#2c8a4a', '#2a5db0'], BROWN = { col: '#54301c', wood: 1, kind: 'letters' }, BLUE = '#26406b';
const print = (list, o) => ({ looks: list.map(([bg, ink, strip, face]) => ({ kind: 'flex', bg, ink, strip, face, w: .97, full: 1 })), col: '#5c5a55', ...o });
export const ROWS = {
  'gyeongdong-ew': { fronts: GYEONGDONG_EW, trades: { veg: 1 }, upper: { cell: 'jalousie', col: '#d2d5d6' }, fascia: { ...BROWN, y: 2.76, h: .96 } }, // every sign read one by one
  'gyeongdong-e2': { trades: { veg: 2, fruit: 2, dried: 2 }, upper: { cell: 'louvre', col: '#9a9a96' }, fascia: { kind: 'lit', bg: ['#e9f3e6', '#e4f1ee'], ink: '#1d3f8a', face: [9, 4], h: .9, full: 1, col: '#3a3d3c' } },
  'gyeongdong-ns': { trades: { veg: 4, fruit: 1, dried: 2 }, upper: { col: '#b9bab4', cell: 'louvre' }, awning: .6, stripe: .2, fascia: print([['#efebdc', '#22201c', '', 4], ['#efebdc', '#22201c', '#2c7a45', 4], ['#efebdc', '#22201c', '#b5342a', 4], ['#e6b93a', '#22201c', '', 9]], { h: .62, blade: { kind: 'round', bg: '#1f9e8c', ink: '#f6f3b8', share: .35, y: 4 } }) },
  'gyeongdong-n': { trades: { veg: 2, dried: 4 }, upper: { cell: 'louvre', col: '#9a9a96', stripes: RAINBOW }, fascia: { ...BROWN, ink: '#e8c02a', strip: BLUE, face: [9, 12] } },
  'gyeongdong-sq': { trades: { veg: 3, fruit: 2, fish: 1, dried: 2 }, upper: { cell: 'louvre', col: '#a3a39e', stripes: RAINBOW }, shut: .2, fascia: { ...BROWN, ink: '#e8c02a', strip: BLUE, face: [9, 8] } },
  'gyeongdong-s': { trades: { veg: 2, fruit: 2, fish: 3, dried: 1 }, upper: { cell: 'louvre', col: '#9a9a96', stripes: ['#8a4fc0', '#d0568a', '#4a74c8'] }, shut: .2, fascia: { ...BROWN, ink: '#f4f2ea', face: [9, 2] } },
  'gyeongdong-wide': { trades: { fruit: 6, veg: 1, dried: 1 }, upper: { col: '#8a8c88' }, fascia: { kind: 'lit', bg: ['#dff0ea', '#e6f2f4'], ink: '#1b3a86', face: [9, 4], h: .95, full: 1, col: '#3d3f3e' } },
  'gyeongdong-m1': { trades: { veg: 2, fruit: 4, fish: 1, dried: 1 }, awning: .7, stripe: .1, fascia: { ...BROWN, ink: '#e8c02a', strip: BLUE, face: [9, 12] } },
  'gyeongdong-m2': { trades: { veg: 2, fruit: 4, fish: 1, dried: 1 }, awning: .5, stripe: .1, fascia: { ...BROWN, ink: '#e8c02a', strip: BLUE, face: [9, 12] } },
  jungang: { trades: { veg: 3, fruit: 1, fish: 3, dried: 1 }, upper: { col: '#4c463b' }, fascia: { looks: [{ kind: 'flex', bg: '#a9b83a', ink: '#1d3a24', w: 1, full: 1, face: 9 }, { kind: 'flex', bg: '#a9b83a', ink: '#7a1d1a', w: 1, full: 1, face: 9 }], col: '#8f9c33', y: 2.7, h: .8 } },
  jungbu: { trades: { dried: 6, fish: .5 }, awning: .5, upper: { cell: 'louvre', col: '#8f928f' }, fascia: print([['#1f2f57', '#f2efe2', '', 9], ['#e9e4d0', '#2b2620', '', 8], ['#2a2622', '#ecd9a0', '', 9], ['#d9a32c', '#8a1d1a', '', 12], ['#ece8da', '#1f3f7a', '#a83228', 9]]) },
  'jungbu-side': { trades: { dried: 5, veg: 1 }, awning: .7, stripe: .8, fascia: print([['#dda42c', '#a02420', '', 12], ['#ece8da', '#1f3f7a', '', 9], ['#2a6a44', '#f2efe2', '', 9]]) },
  'jungbu-curve': { trades: { dried: 6 }, awning: .7, stripe: .5, fascia: print([['#ece8da', '#2b2620', '', 9], ['#26407a', '#f2efe2', '', 9], ['#dda42c', '#7a1d1a', '', 9]]) },
  yeongcheon: { trades: { veg: 4, fruit: 2, fish: 1.5, dried: 2 }, fascia: print([['#efece2', '#2c5f38', '#2c7a45', 9], ['#e9e2c8', '#3a2418', '', 4], ['#efece2', '#a02a22', '#a02a22', 9]]) },
  mangwon: { trades: { veg: 3, fruit: 2, fish: 1.5, dried: 1.5 }, fascia: print([['#f1efe8', '#1f5c33', '#2f7a3d', 9], ['#f1efe8', '#2a2f3a', '#c9542c', 2], ['#33524a', '#f4f0df', '', 9]]) },
  'mangwon-worldcup': { trades: { veg: 3, fruit: 2, fish: 1, dried: 2 }, fascia: print([['#f1efe8', '#1f3f7a', '#26558f', 9], ['#f1efe8', '#a02a22', '#c23a2c', 9]]) },
  gwanaksinsa: { trades: { veg: 3, fruit: 4, fish: 1, dried: 1 }, upper: { cell: 'louvre', col: '#8f9294' }, fascia: print([['#8fb84a', '#f6f6ee', '', 9], ['#c2343c', '#f6f2ee', '', 9], ['#eddde4', '#a8406c', '', 9], ['#c2343c', '#f6f2ee', '', 4], ['#e6ead8', '#4c7a2c', '', 9]]) },
  tongin: { trades: { veg: 3, fruit: 2, fish: 1, dried: 2 }, fascia: print([['#e9dcae', '#4a2c1a', '', 4], ['#3c2a1e', '#efe3bf', '', 13]], { h: .55, y: 2.5 }) },
  yeongdeungpo: { trades: { veg: 3, fruit: 2, fish: 2, dried: 2 }, fascia: print([['#f0eee6', '#1f3f7a', '#26558f', 9], ['#e4b83a', '#2a221c', '', 9], ['#f0eee6', '#2c5f38', '', 9]]) },
  'yeongdeungpo-w': { trades: { dried: 3, veg: 2, fruit: 1 }, shut: .25, fascia: print([['#f0eee6', '#1f3f7a', '', 9], ['#efece2', '#8a2420', '#8a2420', 9]]) },
};
for (const id of ['yeongdeungpo-x', 'yeongdeungpo-xe', 'yeongdeungpo-g1', 'yeongdeungpo-g2', 'yeongdeungpo-d']) ROWS[id] = ROWS['yeongdeungpo-w'];
