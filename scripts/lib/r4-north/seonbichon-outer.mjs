// Seonbichon, Yeongju: the houses round the middle part (scripts/lib/north11/seonbichon.mjs) and the market street by the car park.
// Which plot is tiled or thatched, and its name: the guide map and house pages of www.yeongju.go.kr/sunbichon (page.do?mnu_code=sc0304,
// sc0301, sc0302) and the barrier-free leaflet of the city, all for reference only. Plans of the village houses: map outlines.
// ESTIMATED: heights, bays, courts, wall lines, and the places of the market houses, read off the leaflet map (2 to 5 m).
// Metres of the place: x east, z south of 36.9275 N, 128.5822 E.
import { createLeveled, addPolyFrustum } from '../leveled-kit.mjs';
import { site, houses, box, solids as made, RED } from '../yeongju-houses.mjs';

export const S = site('sb', 5, 0);
const T = [-.2, .98], A = [.23, .97]; // the market street, the slope houses
const at = (x, z, a, b, u = T) => { const l = Math.hypot(...u); return { x, z, ux: u[0] / l, uz: u[1] / l, a, b }; };
/** Mapped outlines by their name on the guide map. */
export const PLOT = {
  jeongsa: [107.2, -97.7, 100.8, -86.3, 93.4, -90.4, 99.8, -101.8], jeongsaGate: [106.8, -111.3, 112.9, -108, 111, -104.5, 104.9, -107.8],
  kimMungi: [91.5, -66.9, 85.5, -53.8, 78.7, -56.9, 84.7, -70.2], kimMungiAnnex: [80.1, -80.3, 88.9, -78.9, 87.7, -71.5, 78.9, -72.9], kimMungiGate: [78.5, -67.3, 76.5, -58, 72.1, -59, 74.1, -68.3],
  manjukjae: [50.8, -84.9, 66, -81.8, 63, -67.5, 47.8, -70.8], manjukjaeBarn: [50.2, -68.3, 59.6, -66.7, 58.6, -61.3, 49.2, -62.8],
  washNorth: [36.7, -87.4, 27.8, -78, 22.7, -82.8, 31.6, -92.3], hutA: [51.8, -95.7, 51.4, -92.7, 47, -93.3, 47.4, -96.3], hutB: [62.5, -104.4, 67.4, -103.5, 66.5, -99, 61.6, -99.9],
  jangHwideok: [27.2, -65.5, 36.8, -63.3, 34.6, -53.5, 29.8, -54.3, 30.9, -59.3, 26.1, -60.7], kimNoejin: [35.9, -47, 32.4, -37.3, 26.3, -39.4, 29.8, -49.3], hutC: [11.5, -55, 10.1, -49.3, 5.3, -50.4, 6.7, -56.3],
  inGate: [61.3, -50.2, 61.4, -45.7, 51.9, -45.3, 51.8, -49.8], inShrine: [85.5, -43.7, 82.5, -37.3, 77.1, -40, 80.1, -46.3], duamShrine: [58.5, 25.2, 59.6, 32.7, 53.7, 33.5, 52.6, 26.1],
  lane: [-8.1, 12.8, -8.1, 25.3, -14.1, 25.3, -14.1, 12.8], laneHut: [-6.7, 30.6, -6.5, 37.6, -10.5, 37.7, -10.7, 30.7], entry: [-11.1, 48.7, -18.9, 59.2, -22.9, 56.2, -15.1, 45.7],
  seungunjeong: [15.6, 49.8, 23.1, 49.8, 23.1, 55.3, 15.6, 55.3], visitor: [46.7, 42, 48.4, 53.7, 41.5, 54.7, 39.8, 43], visitorGate: [44.7, 59.7, 37.7, 60.1, 37.5, 56.1, 44.5, 55.7], mill: [78.7, 48.1, 70.2, 51.2, 68.1, 45.7, 76.6, 42.5],
  sangjin: [5.7, 81.2, 1.6, 93.6, -7.9, 90.5, -3.8, 78.2], sangjinGate: [-5, 75.2, -10.4, 80.6, -14.2, 76.7, -8.8, 71.3], sangjinBarn: [-10.1, 80.8, -11.5, 86.7, -15.9, 85.7, -14.5, 79.8],
  haeudang: [43.2, 92.7, 37.2, 109.7, 19.8, 103.5, 25.8, 86.5], haeudangGate: [26.1, 79.3, 24.7, 84.2, 22, 83.5, 19.8, 90.5, 14.9, 89.2, 19, 77.2], haeudangHut: [29.8, 80.7, 34.1, 81.8, 33, 86.2, 28.7, 85.1],
  ganghak: [61.3, 76.2, 50.3, 89.2, 41.5, 81.8, 52.5, 68.8], washSouth: [-85.7, 13.6, -92.3, 23.4, -97.1, 20.1, -90.5, 10.3], tickets: [-53.1, 61, -51.2, 74.8, -56.9, 77.4, -58.6, 71.2, -68.7, 73.6, -70.6, 66.2],
};
/** Thatched on the guide map; every other house is tiled. */
export const STRAW = ['manjukjaeBarn', 'hutA', 'hutB', 'jangHwideok', 'kimNoejin', 'hutC', 'lane', 'laneHut', 'entry', 'mill'];
const FACE = { jeongsa: [-1, 0], kimMungi: [-1, 0], kimMungiAnnex: [0, 1], kimMungiGate: [-1, 0], manjukjaeBarn: [0, -1], jangHwideok: [-1, 0], kimNoejin: [-1, 0], lane: [-1, 0], laneHut: [1, 0], entry: [1, 0], visitor: [-1, 0], sangjinGate: [-1, 0], sangjinBarn: [1, 0], haeudangGate: [-1, 0], haeudangHut: [0, -1], washNorth: [1, 0], washSouth: [1, 0], mill: [0, 1] };
/** Market street, off the leaflet map: [box, kind, front, more]. The two large shops, three tiled roofs side by side and two straw roofs side by side,
 * have the floor area of the city's letting notices of 2024 (269 and 274 m2, www.yctf.or.kr); which notice belongs to which house is estimated. */
export const MARKET = [
  [at(-26.8, -54.4, 6, 3.2, [-.03, 1]), 'tile', [-1, 0]], [at(-47, -42.5, 6, 3.3), 'tile', [1, 0]], [at(-28.8, -36.5, 6, 3.2, [-.12, 1]), 'tile', [-1, 0]], [at(-32.2, -20, 6.2, 3.3), 'tile', [-1, 0]],
  [at(-49.6, -25.6, 6, 3), 'tile', [1, 0]], [at(-55.4, -20.4, 5, 2.9, [.98, .22]), 'tile', [0, 1]],
  [at(-52.8, 27.8, 8.8, 4.1), 'tile', [-1, 0]], [at(-46.7, 29, 8.8, 2.1), 'tile', [1, 0], { hip: true, h: 2.6 }], [at(-41.7, 30, 8.8, 3), 'tile', [1, 0]],
  [at(-51.6, 42.3, 7.2, 2.7, [.98, .2]), 'tile', [0, -1], { hip: true }], [at(-45.6, 47.6, 7.3, 3.4), 'tile', [1, 0]], [at(-55, 51, 4.5, 4.1), 'tile', [-1, 0]],
  [at(-73, 21.6, 6, 2.8), 'tile', [1, 0]], [at(-79, 26.2, 4.2, 2.7, [.98, .2]), 'tile', [0, 1]], [at(-93.2, 44.4, 9.2, 4.4, [-.52, .85]), 'straw', [-1, 0]], [at(-85.9, 48.9, 9.2, 4.4, [-.52, .85]), 'straw', [1, 0]], [at(-79.2, 60.2, 6, 2.8, [.94, .34]), 'tile', [0, -1]],
];
export const JUKGYERU = at(-35, 4.1, 7.6, 4.6);
/** Edge of the place, [x, z]: the map boxes and wild trees inside give way to the model. */
export const EDGE = [[15, -96], [60, -109], [114, -116], [117, -103], [96, -52], [89, -34], [64, 24], [82, 38], [82, 54], [62, 70], [64, 80], [41, 114], [16, 108], [-10, 97], [-24, 70], [-50, 82], [-84, 72], [-104, 52], [-101, 8], [-82, -4], [-58, -30], [-34, -64], [-18, -64], [0, -62]];

export function build() {
  const L = createLeveled({ flat: 'all', seed: 7, matte: { rough: .85, metal: 0 } }), H = houses(L, S);
  for (const [k, p] of Object.entries(PLOT)) {
    if (k === 'manjukjae') { H.court(p, [-1, 0]); continue; }
    if (k === 'haeudang') { H.court(p, [-1, 0]); continue; }
    if (k === 'sangjin') { H.court(p, [-1, 0]); continue; }
    if (k === 'seungunjeong') { H.pavilion(box(p), [0, 1], { bays: [3, 2], floor: .8 }); continue; }
    // the lecture hall of the village is painted: red posts, green doors
    if (k === 'ganghak') { H.house(p, 'tile', [-1, 0], { hip: true, h: 3.2, over: 1.5, floor: .7, fine: 1, colours: RED, front: 'ggggg', back: 'ggggg', rise: 3.1, roof: { gable: 0x8a3a2c } }); continue; }
    if (k === 'tickets') { H.house(at(-61.4, 69.4, 8.8, 3.6, [.97, -.24]), 'tile', [0, -1]); H.house(at(-54.8, 68.6, 7.4, 2.9, [-.23, .97]), 'tile', [1, 0]); continue; }
    if (k === 'jangHwideok') { H.house([27.2, -65.5, 36.8, -63.3, 35.7, -58.2, 26.1, -60.7], 'straw', [0, 1]); H.house([36.8, -63.3, 34.6, -53.5, 29.8, -54.3, 32, -64.4], 'straw', [-1, 0]); continue; }
    if (k === 'haeudangGate') { H.house([26.1, 79.3, 24.7, 84.2, 17.6, 82.1, 19, 77.2], 'tile', [0, -1]); H.house([22.6, 81.6, 19.8, 90.5, 14.9, 89.2, 17.6, 80.2], 'tile', [-1, 0]); continue; }
    H.house(p, STRAW.includes(k) ? 'straw' : 'tile', FACE[k] ?? [0, 1]);
  }
  for (const [b, kind, face, more] of MARKET) H.house(b, kind, face, { fine: 0, floor: .15, ...(kind === 'straw' ? { h: 2.6 } : { h: 2.75 }), ...more });
  H.pavilion(JUKGYERU, [-1, 0], { bays: [5, 3], floor: 1, h: 3.4, cols: 0x7d3a2d, wood: 0x7d3a2d, over: 1.5, under: 0x4a6f60, rise: 3 });
  // Visitor desk with eight sides.
  { const [x, z] = [-77.9 - S.ox, 6.9 - S.oz], y = S.y(-77.9, 6.9); addPolyFrustum(L.b, { cx: x, cz: z, y0: y - 1, y1: y + 3, r0: 3.7, r1: 3.7, sides: 8, hex: 0xcaa470, capTop: false }); addPolyFrustum(L.b, { cx: x, cz: z, y0: y + 2.9, y1: y + 5.6, r0: 4.9, r1: .5, sides: 8, hex: 0x4b5057 }); L.solid.push([[0, 1, 2, 3, 4, 5, 6, 7].map(k => [x + 3.7 * Math.cos(k * Math.PI / 4), y, z + 3.7 * Math.sin(k * Math.PI / 4)]), 3]); }
  // Yards behind earth walls.
  H.yard(box(PLOT.manjukjae), [4, 8, 2], [-1, 0]); H.yard(box(PLOT.haeudang), [3, 5, 2], [-1, 0]); H.yard(box(PLOT.sangjin), [4, 9, 2], [-1, 0]); H.yard(box(PLOT.jeongsa), [5, 8, 2], [-1, 0]);
  H.wall([[71, -72], [68, -56], [88, -48], [96, -68], [92, -82], [76, -84]]);
  H.wall([[21, -67], [20, -52], [24, -36], [38, -32]], { h: 1.1 }); H.wall([[39, -64], [40, -48]], { h: 1.1 });
  L.fineMargin = 60; // plain from the academy, 200 m away
  return L;
}
export const solids = () => made(build());
