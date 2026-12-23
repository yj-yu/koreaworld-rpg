// Ski base at Yongpyong: long ski plaza at the foot of the runs, the two tall condominium slabs behind it, the hotel
// and a chairlift. Evidence and estimates: contributions/assets/resort-ski-yongpyong.json.
import { terrain } from './gen-taebaek-kit.mjs';
import { inside, offset, range, Resort, wind } from './regional-landmarks/gangwon/ski-kit.mjs';

const ground = terrain(-300, -200, 50, 13, [796, 618, 421, 333, 265, 147, -1, -5, -29, -61, -82, -82, -61, 606, 509, 348, 169, 111, 25, -16, -15, -40, -74, -62, -14, 52, 314, 237, 133, 18, -9, -27, -51, -43, -57, -66, -40, 104, 183, 112, 46, -26, -35, -16, 3, -8, -47, -37, -51, 16, 182, 279, 10, 1, -30, -7, 24, 23, 0, -19, -9, -18, 37, 178, 225, 63, 64, 49, 33, 56, 41, 18, 31, 14, 24, 67, 167, 216, 277, 181, 88, 40, 83, 50, 31, 85, 76, 74, 110, 166, 222, 414, 294, 116, 80, 121, 92, 130, 174, 147, 105, 127, 187, 234, 498, 356, 162, 119, 159, 162, 221, 275, 220, 141, 157, 226, 267, 608, 382, 185, 189, 236, 231, 276, 277, 263, 209, 203, 262, 289, 567, 319, 179, 230, 304, 324, 334, 352, 326, 283, 273, 318, 365]);
const s = new Resort('resort-ski-yongpyong', { seed: 7441, emissive: [.9, .66, .36] }), P = l => l.map(([x, z]) => [x + 60, z + 5]);
const roof = '#5f4a40', cream = '#e6dfd0', stone = '#8a8072';
// Ski plaza.
const plaza = P([[-122, -84], [-91, -92.5], [-58.8, -80.7], [-51.5, -54.8], [-60.7, -40.9], [-69.4, -41.4], [-88.2, -9.9], [-123.2, 11.2], [-132.5, 41.9], [-150.4, 65.4], [-171.5, 61.3], [-145.2, 1.6], [-150.6, -20.5], [-142.7, -35.6], [-121.4, -65.8]]), y0 = 1.2;
s.block(plaza, { y: y0, skirt: 7, h: 13.4, ground: 5, floor: 4.2, wall: cream, base: stone, style: 'band', bay: 7, lit: .22, short: 9 });
s.mansard(plaza, y0 + 13.4, { out: 2.2, run: 5, rise: 2.4, color: roof, pitch: 6 });
// Broad low gables with long ridges over the plaza, each with a row of raked skylight boxes.
for (const [x, z, dx, dz, hx, hz, rise, m] of [[-34, -48, 42, 40, 24, 16, 7.5, 3], [-66, -22, 30, -42, 21, 14, 6.6, 3], [-85, 22, 20, -44, 24, 12, 6, 3]]) s.at(x, y0 + 15, z, Math.atan2(-dz, dx), () => {
  s.gable(hx, hz, 0, rise, { color: roof, trim: '#6b4a34', wall: cream, timber: '#6b4a34', pitch: 7, over: 1.8 });
  for (const k of [0, Math.PI]) s.at(0, 0, 0, k, () => range(m, i => s.at(-hx + (i + .5) * 2 * hx / m, rise * .3, hz * .62, 0, () => s.dormer(0, 2.6, 1.3, hz * .3, { color: roof, wall: cream }))));
});
// Glazed cross gables over the slope side, one above each entrance.
for (const [x, z, a, w] of [[-18.8, -20.6, 1.03, 9.5], [-45, 6, .55, 8], [-68, 31, 1.27, 7]]) {
  s.at(x, y0, z, a, () => {
    s.box(0, -6, -3, w * 2, .1, 9, stone, { skip: 'b', lo: .6 }); s.glazing(-w + .5, w - .5, .2, 12.6, 8, 4, { z: 1.6, lit: .35, bar: .2, frame: '#6b4a34' });
    for (const k of [-1, 1]) { s.box(k * (w - .1), 0, .4, 1, 12.8, 2.8, stone, { vary: .05 }); s.box(k * w * .34, 0, 1.9, .5, 12.6, .5, '#6b4a34', { skip: 'b' }); }
    s.at(0, 0, -4, Math.PI / 2, () => s.gable(5.8, w, 12.8, 6.4, { color: roof, trim: '#6b4a34', wall: cream, timber: '#6b4a34', pitch: 3, over: 1.6 }));
    s.box(0, 3.5, 3.2, w * 1.5, 3.9, 3.6, '#6b4a34', { bottom: true }); for (const k of [-1, 1]) s.box(k * w * .68, -.1, 4.6, .4, 3.5, .4, '#6b4a34', { top: false });
  });
}
s.at(-9.5, y0 + .1, -14, 1.03, () => s.terrace(44, 13, { racks: 1, tables: 2 }));
// Gondola hall at the south end: open portal with cabins waiting on the rail.
s.at(-101, y0 + 3.4, 73, .05, () => {
  s.box(0, -9, -3, 19, .1, 16, '#8f8c86', { lo: .6 }); for (const x of [-9, 9]) for (const z of [-9, -2, 4]) s.box(x, .1, z, .8, 7, .8, '#cfd2cf', { top: false });
  s.box(0, 7, -3, 20.5, 8.1, 17.5, '#e9e9e6', { bottom: true }); s.box(0, 7.25, 5.8, 20.6, 7.85, .1, roof, { skip: 'b' }); s.box(0, 6.1, -2, .5, 6.5, 14, '#3c4143', { bottom: true }); s.box(-7.6, .1, -6, 3, 3, 5, cream);
  for (const [x, z] of [[-3.2, 3], [-3.2, -1], [3.2, 2], [3.2, -3]]) { s.box(x, .5, z, 2, 1.7, 2.2, '#b9402f', { bottom: true, top: false }); s.box(x, 1.7, z, 1.92, 2.7, 2.1, '#2d3d47', { top: false }); s.box(x, 2.7, z, 2, 3, 2.2, '#e8e6df', { bottom: true }); s.box(x, 3, z, .12, 6.1, .12, '#8b9294', { top: false }); }
});
// Two tall condominium slabs behind the plaza.
const A = P([[-307, 62], [-289, 65], [-300.5, 162], [-300.5, 182], [-318, 182], [-318, 134], [-324.5, 134], [-324.5, 108], [-314, 108]]), B = P([[-298, 189], [-286.5, 189], [-287, 232.5], [-296, 232], [-297, 260], [-316, 258.5], [-313.5, 232.5], [-305.5, 232.5], [-304.8, 198]]);
for (const [plan, h, y] of [[A, 66, 8.5], [B, 59, 12]]) {
  s.block(plan, { y, skirt: 16, h, ground: 6, floor: 3.2, bay: 14, wall: '#e9e7e0', base: '#8f7f70', trim: '#f4f2ec', accent: '#e3dfd5', lit: .13, short: 12, shop: false });
  s.mansard(plan, y + h, { out: 1.6, run: 3.6, rise: 5.6, color: '#5c463d', pitch: 7 });
}
for (const [x, z, y] of [[-245, 95, 80.1], [-250, 160, 80.1], [-237, 209, 76.6], [-248, 250, 76.6]]) { s.box(x, y - 3, z, 10, y + 4.4, 12, '#e9e7e0'); s.at(x, 0, z, Math.PI / 2, () => s.gable(6, 5, y + 4.4, 5.4, { color: '#5c463d', wall: cream, window: false, pitch: 4, over: .8 })); }
// Hotel.
const hotel = P([[203.2, -130.6], [162.9, -99.6], [152.7, -77.5], [141, -43.9], [114.3, -54.1], [128.6, -96.2], [112.3, -111.1], [113.2, -126.8], [143.6, -152.9], [177.5, -149.4]]);
s.block(hotel, { y: 0, skirt: 9, h: 28, ground: 5, floor: 3.3, bay: 8, wall: cream, base: stone, trim: '#f3ecdc', style: 'window', short: 9, lit: .16 });
s.mansard(hotel, 28, { out: 1.6, run: 7, rise: 8.5, color: '#8a4b38', pitch: 3.4 });
s.walls(offset(wind(hotel), -1.2), 28.2, L => { if (L > 18) for (const x of range(Math.floor(L / 9), i => (i + .5) * L / Math.floor(L / 9) - L / 2)) s.at(x, 0, 0, 0, () => s.dormer(0, 3, 2.2, 4.4, { color: '#8a4b38', wall: cream })); });
// Chairlift up the beginner run.
s.lift([22, 62], [6, 272], ground, { pylons: 4, seats: 9, stripe: '#8a4b38' });
await s.save(); console.log(JSON.stringify(s.colliders()));
