// Ski base of the Phoenix resort at Bongpyeong: ski house and plaza at the foot of the runs, the stepped hotel, and the
// 107.8 m condominium tower. Evidence and estimates: contributions/assets/resort-ski-phoenix.json.
import { terrain } from './gen-taebaek-kit.mjs';
import { range, Resort, wind } from './regional-landmarks/gangwon/ski-kit.mjs';

const ground = terrain(-300, -200, 50, 13, [61, 55, -62, -75, -98, -91, -88, -28, 68, 245, 426, 472, 497, 68, 65, -14, -93, -112, -90, -111, -113, -72, 150, 334, 414, 375, 86, 29, 1, -32, -39, -81, -110, -133, -136, 68, 269, 412, 373, 135, 59, 41, 21, 22, -27, -34, -101, -166, -58, 78, 250, 269, 240, 216, 161, 2, 27, -9, 0, 28, -47, -139, -85, 9, 133, 473, 492, 439, 139, 67, -39, 10, 192, 108, -113, -176, -157, -45, 600, 530, 402, 267, 122, -18, 8, 155, 153, -47, -130, -237, -214, 589, 435, 330, 229, 116, 72, 25, 166, 359, 110, -14, -101, -225, 523, 440, 341, 283, 261, 237, 133, 289, 502, 297, 11, -8, -71, 471, 463, 486, 421, 340, 234, 180, 183, 363, 229, 38, 14, -14, 674, 649, 596, 469, 357, 315, 267, 161, 160, 238, 167, 50, 3]);
const s = new Resort('resort-ski-phoenix', { seed: 5846, emissive: [.92, .7, .4] }), P = l => l.map(([x, z]) => [x - 60, z - 170]);
const white = '#e2dcc8', cream = '#d9cfae', stone = '#8c8579', blue = '#2f7fc4', grey = '#8d9290', metal = '#a3b098', wood = '#5b5f62';
// Ski house: long two storey hall with a sawtooth of glazed gables toward the runs on the south side.
const house = P([[7.6, 115.2], [10.9, 105.4], [52.1, 116.9], [54, 113.1], [108.3, 130.1], [99.6, 162.8], [83.1, 167.9], [-11.9, 136], [-3.6, 111.5]]), y0 = 1.6;
s.block(house, { y: y0, skirt: 8, h: 10, ground: 5, floor: 4.6, wall: white, base: stone, style: 'band', bay: 6, lit: .28, short: 8 });
s.flat(house, y0 + 10, { deck: '#77797a', trim: '#dcdad2' });
const a0 = -Math.atan2(31.9, 95), mid = P([[35.6, 151.95]])[0];
s.at(mid[0], y0, mid[1], a0, () => {
  // Banded glass front with a dark fascia, blue framed entrances and a paved apron.
  range(6, i => { const x = -40 + i * 16; s.glazing(x - 7, x + 7, 5.4, 9.2, 5, 1, { z: 1.4, lit: .3, frame: white, bar: .2 }); s.box(x + 8, -7, .8, 1.3, 10, 2.2, white, { lo: .7 }); });
  s.box(0, 9.3, 1.2, 97, 10.9, 2.6, '#383448', { bottom: true }); s.box(0, 4.3, 1.2, 97, 5.3, 2.4, white, { bottom: true });
  for (const [x, w] of [[-26, 34], [22, 22]]) { const m = Math.round(w / 6); s.box(x, 3.5, 5, w, 4.1, 8, blue, { bottom: true }); s.glazing(x - w / 2 + .4, x + w / 2 - .4, .1, 3.5, Math.round(w / 2.6), 1, { z: 6.6, lit: .5, frame: blue, bar: .3 }); range(m + 1, i => s.box(x - w / 2 + i * w / m, -.1, 8.7, .4, 4, .4, blue, { top: false })); }
  for (const x of [-9, -3]) s.box(x, 0, 9, 1, 8, 1.2, blue); s.box(-6, 7, 9, 7, 8, 1.2, blue, { bottom: true });
  s.box(0, -8, 10, 98, .04, 12, '#a9a49a', { lo: .6 });
  // Cream drum rising through the roof, with one tall window.
  s.turn(-18.9, -13.7, [[6, 15], [18.4, 15]], cream, { sides: 32, cap: false, shade: [.85, 1] }); s.turn(-18.9, -13.7, [[18.4, 15.3], [19.1, 15.3]], '#cfcabb', { sides: 32 }); s.at(-13.4, 0, .4, .38, () => s.glazing(-2, 2, 9.6, 16.4, 3, 5, { z: .3, lit: .1, frame: '#5b6266' }));
  // Shallow vaulted hall in pale sheet.
  s.at(23.4, 9.5, -18.6, 0, () => { const n = 8, hx = 26, hz = 17.5, y = z => 1.6 + 4.6 * (1 - (z / hz) ** 2); range(n, i => { const a = -hz + 2 * hz * i / n, b = a + 2 * hz / n; range(4, k => { const p = -hx + k * hx / 2, q = p + hx / 2; s.face([[p, y(b), b], [q, y(b), b], [q, y(a), a], [p, y(a), a]], '#c9cfbf', { vary: .05 }); }); for (const k of [-1, 1]) { const f = [[k * hx, 0, b], [k * hx, 0, a], [k * hx, y(a), a], [k * hx, y(b), b]]; s.face(k > 0 ? f : f.reverse(), white); } }); for (const k of [-1, 1]) s.box(0, 0, k * hz, 2 * hx, 1.7, .4, white); });
  s.box(-3, 10, -30, 6, 12.6, 8, grey); s.box(45, 10, -8, 5, 12.4, 6, grey);
});
// Plaza hall and the slab beyond it.
const hall = P([[2.8, 104.2], [-31.3, 133.5], [-48, 114.2], [-13.9, 84.9]]), wing = P([[-83.7, 14.5], [-31.4, 78], [-29.8, 87.5], [-66.8, 121.1], [-70.9, 116.9], [-61.4, 104.2], [-85.9, 74.7], [-73.3, 64.2], [-98.4, 30.8]]);
s.block(hall, { y: -1, skirt: 7, h: 17, ground: 5.5, floor: 3.9, wall: white, base: stone, style: 'band', bay: 6, lit: .25 });
s.cap(wind(hall), 16, '#d8d6cc'); s.at(-82.5, 16, -60.5, Math.atan2(29.3, 34.1), () => s.gable(22.4, 12.8, 0, 4.6, { color: '#e9e8e1', trim: '#d5d3c8', wall: white, pitch: 5, over: 1 }));
s.block(wing, { y: -4, skirt: 8, h: 24, ground: 5, floor: 3.4, wall: '#d8d1b9', base: stone, style: 'window', bay: 10, lit: .14, short: 10 });
s.mansard(wing, 20, { out: 1.4, run: 4, rise: 2.6, color: metal, pitch: 9, crown: '#9aa691' });
// Hotel: stepped plan in beige with a grid of windows and a corner lantern.
const hotel = P([[148, 184.6], [154.2, 213.4], [173.2, 229.1], [164.6, 239.5], [183.2, 254.9], [178.1, 261], [191.2, 271.8], [162.2, 280.6], [119, 245.9], [115.8, 197.6], [131.6, 187.4]]), hy = 1;
s.block(hotel, { y: hy, skirt: 13, h: 41, ground: 6.5, floor: 3.45, wall: '#d8cdaf', base: stone, trim: '#e6dcc0', style: 'window', bay: 8.2, lit: .16, short: 9 });
s.flat(hotel, hy + 41, { rim: 1.6, trim: '#e6dcc0' });
const crown = P([[138, 204], [150, 226], [168, 250], [165, 262], [150, 258], [130, 240], [127, 206]]); s.block(crown, { y: hy + 41, skirt: 0, h: 6, ground: .4, floor: 5, wall: '#d3c8aa', style: 'band', bay: 6, lit: .3, shop: false, piers: false }); s.flat(crown, hy + 47, { trim: '#e6dcc0' }); s.at(69, hy + 47, 34, .3, () => { s.box(0, 0, 0, 8, 8, 8, '#cfc5a8'); for (const k of range(4, i => i)) s.at(0, 0, 0, k * Math.PI / 2, () => s.glazing(-3, 3, 3.4, 7.6, 3, 2, { z: 4.1, lit: .3, frame: '#b7bdb9' })); s.turn(0, 0, [[8, 5.9], [12, .1]], '#c3cbc8', { sides: 4, flat: true, phase: Math.PI / 4 }); });
for (const [p, q] of [[[115.8, 197.6], [119, 245.9]], [[119, 245.9], [162.2, 280.6]]]) { const [[ax, az], [bx, bz]] = P([p, q]), L = Math.hypot(bx - ax, bz - az); s.at((ax + bx) / 2, hy, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax), () => { s.box(0, 6, 3.4, L * .5, 6.5, 5.4, white, { bottom: true, skip: 'b' }); for (const k of [-1, 1]) s.box(k * L * .2, -4, 5, .7, 6, .7, stone, { top: false }); s.box(0, 36.4, .5, L * .96, 37.2, .9, '#b9ae90', { bottom: true, skip: 'b' }); }); }
// Condominium tower: beige slab with pale glazed corner strips and a stepped crown.
const tower = P([[162.4, 334.9], [186.6, 321.3], [211.1, 416.4], [191.9, 424.1]]), ty = 7, th = 100;
s.block(tower, { y: ty, skirt: 20, h: th, ground: 7, floor: 3.32, wall: '#d6cbad', base: '#8f897b', trim: '#e6ddc4', accent: '#cabd9b', quiet: [0, 2], style: 'balcony', bay: 15, lit: .13, shop: false });
s.flat(tower, ty + th, { rim: 1.2, trim: '#e6ddc4' });
s.walls(wind(tower), ty, (L, i) => { if (L < 40) return; for (const x of [-L * .5 + 7.5, 0, L * .5 - 7.5]) { s.box(x, 7, .9, 3.4, th + 1, 1.6, '#a9bcc2', { skip: 'b', vary: .03 }); } });
s.at(...(([x, z]) => [x, ty + th, z])(P([[188, 374]])[0]), -Math.atan2(95, 24), () => { for (const [x, w, h] of [[0, 24, 6.6], [-31, 15, 4.4], [31, 15, 4.4]]) { s.box(x, 0, 0, w, h, 14, '#d6cbad', { lo: .8 }); s.box(x, h - 1.2, 0, w + .6, h, 14.6, '#b9ae90', { bottom: true }); } });
const annex = P([[193.9, 334.3], [200.4, 333.1], [201.6, 340.4], [217.1, 343.8], [219.2, 351], [203.6, 353.8], [194, 346]]); s.block(annex, { y: 1, skirt: 12, h: 11, ground: 5, floor: 5, wall: white, style: 'band', bay: 6, lit: .2, short: 6 }); s.flat(annex, 12);
s.lift([-37, 40], [-190, 170], ground, { pylons: 4, seats: 12, stripe: blue });
await s.save(); console.log(JSON.stringify(s.colliders()));
