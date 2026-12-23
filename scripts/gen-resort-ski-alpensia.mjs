// Alpine village at the foot of the Alpensia runs: steep roofed lodges on their mapped plans round a paved square.
// Evidence and estimates: contributions/assets/resort-ski-alpensia.json.
import { terrain } from './gen-taebaek-kit.mjs';
import { range, Resort } from './regional-landmarks/gangwon/ski-kit.mjs';

const ground = terrain(-250, -150, 50, 12, [-133, -130, -159, -147, -125, -109, -119, -122, -99, -78, -75, -108, -94, -112, -135, -136, -100, -78, -82, -109, -86, -22, -46, -85, -66, -73, -97, -113, -56, -32, -41, -125, -45, 3, -14, -39, 24, -33, -87, -67, -10, 0, -19, -42, -21, -6, 1, 0, 82, -34, -46, -12, 40, 44, 24, -2, -28, -6, 29, 45, 124, 10, 30, 43, 102, 121, 68, 10, 4, 42, 92, 130, 188, 92, 70, 110, 153, 178, 100, 66, 78, 100, 132, 158, 231, 143, 123, 170, 229, 225, 178, 126, 161, 184, 208, 234, 270, 198, 219, 240, 292, 280, 254, 194, 261, 298, 295, 364, 285, 274, 281, 310, 376, 380, 350, 327, 362, 389, 393, 422]);
const s = new Resort('resort-ski-alpensia', { seed: 6562, emissive: [.95, .68, .34] });
const ochre = '#c8934a', cream = '#dcc891', rose = '#aa9f8f', wood = '#5c3f30', stone = '#7d7770', roof = '#48515b';
const g = (x, z) => ground(x, z + 90), L = (x, z, dx, dz, hx, hz, o = {}) => {
  const y = Math.max(g(x + dx * .3, z + dz * .3), g(x - dx * .3, z - dz * .3)) + .4; s.lodge(x, z + 90, dx, dz, hx, hz, { y, bay: 9.6, spread: 9.5, shop: 1, stone, wood, roof, ...o });
  // Capped chimneys beside the ridge.
  s.at(x, y + o.eave + o.rise, z + 90, Math.atan2(-dz, dx), () => { for (const k of hx > 25 ? [-.55, .3] : [.35]) { s.box(k * hx, -4, 1.8, 1.7, 1.6, 1.7, o.wall, { lo: .8 }); s.box(k * hx, 1.6, 1.8, 2.3, 2, 2.3, '#3a3f45', { bottom: true }); } });
};
// Lodge names follow their side of the square.
L(30, -180, 57, 21, 30, 10.5, { wall: cream, eave: 15.4, rise: 9, skirt: 7, ends: [0, 0] }); L(60, -195, 19.9, -59.7, 31, 13.5, { wall: ochre, eave: 15.4, rise: 10, skirt: 7 }); L(-8, -204, 28, 24, 19, 10, { wall: rose, eave: 12.3, rise: 8.5, skirt: 7, ends: [0, 1] });
L(-54, -158, 33, -18, 21, 10, { wall: ochre, eave: 10, rise: 8.5, ends: [0, 1] }); L(-11, -163, 38, 10, 21, 11.5, { wall: cream, eave: 10, rise: 9, ends: [1, 0] });
L(32, -127, 12, 32, 22, 13.5, { wall: rose, eave: 12.3, rise: 9.5, ends: [0, 1] }); L(69, -107, 60, 8, 32, 11.5, { wall: ochre, eave: 12.3, rise: 9, ends: [1, 0] });
L(-125.4, -51.4, 6, 73.7, 37, 12.4, { wall: cream, eave: 12.3, rise: 9.5 }); L(-119, 17, 22, 30, 21, 10, { wall: ochre, eave: 12.3, rise: 8.5, ends: [0, 1] }); L(-133, 57, 30, 1, 30, 11, { wall: rose, eave: 12.3, rise: 9 });
// Corner turret, sheltered walk and terrace on the side toward the runs.
s.at(27, .6, -8, .1, () => {
  s.turn(0, 0, [[-6, 4.4], [4, 4.4], [4, 4.1], [18, 4.1]], cream, { sides: 8, flat: true, cap: false, shade: [.6, .9, .85, 1.05] }); s.turn(0, 0, [[17.6, 5.2], [18.1, 5.3], [28, .12]], roof, { sides: 8, flat: true }); s.turn(0, 0, [[4, 4.6], [4.4, 4.6]], wood, { sides: 8, flat: true });
  for (let i = 0; i < 8; i++) s.at(0, 0, 0, i * Math.PI / 4 + Math.PI / 8, () => { for (const y of [6, 10, 14]) s.pane(-.8, .8, y, y + 2.2, 3.9, .35); });
});
s.at(66, .7, -3.4, -.13, () => { s.at(0, 0, 6, 0, () => s.terrace(56, 12, { racks: 1, tables: 2 })); s.glazing(-24, 24, .2, 3.6, 7, 1, { z: 1.2, lit: .55, frame: wood }); s.box(0, 3.7, 2.4, 52, 4, 3.6, wood, { bottom: true, skip: 'b' }); range(6, i => s.box(-25 + i * 10, 0, 4, .34, 3.7, .34, wood, { top: false })); });
s.lift([-20, 60], [-5, 270], ground, { pylons: 3, seats: 5, stripe: '#a5583a' });
await s.save(); console.log(JSON.stringify(s.colliders()));
