// Ski base at Dunnae, Hoengseong: three linked condominium towers on one podium with the ski house at their west end.
// Evidence and estimates: contributions/assets/resort-ski-wellihilli.json.
import { terrain } from './gen-taebaek-kit.mjs';
import { offset, range, Resort, wind } from './regional-landmarks/gangwon/ski-kit.mjs';

const ground = terrain(-250, -150, 50, 10, [-76, -147, -183, -210, -180, -201, -189, -176, -197, -161, -73, -120, -137, -182, -177, -142, -140, -114, -145, -158, -34, -114, -149, -102, -69, -40, -110, -89, -84, -57, -50, -160, -198, -149, -82, 0, -78, -52, -44, -21, 11, -71, -132, -187, -172, -129, -70, 20, 70, 38, 132, 120, -28, -126, -168, -146, -77, 31, 104, 60, 250, 218, 56, -81, -104, -105, -59, 3, 37, 68, 306, 325, 169, 54, -10, -41, 28, 76, 70, 125, 336, 408, 332, 170, 97, 84, 102, 107, 159, 225, 431, 444, 402, 261, 154, 159, 140, 134, 210, 265, 503, 503, 486, 343, 178, 177, 154, 223, 289, 309]);
const s = new Resort('resort-ski-wellihilli', { seed: 4864, emissive: [.92, .7, .4] }), P = l => l.map(([x, z]) => [x - 180, z + 450]);
const white = '#e3d3a4', band = '#c07a48', stone = '#8d877d', roof = '#3f7a58', slate = '#565b5a', wood = '#7b5238', pod = 7;
const podium = P([[181.3, -515], [205.5, -485.4], [248.7, -465.5], [238.4, -457.6], [241.2, -439.5], [336.4, -407], [333.9, -385.4], [243, -404.7], [218.9, -409.7], [193.8, -450.8], [129.9, -459.2], [93, -464.4], [92.1, -500.8]]);
s.block(podium, { y: -5, skirt: 14, h: 10 + pod - 3.6, ground: 6, floor: 4, wall: white, base: stone, style: 'band', bay: 8, lit: .28, short: 9 }); s.flat(podium, 8.4, { deck: '#84827c', trim: '#e6d9b4' });
// Green glass over an ochre base along the paved court, and the curved corner drum.
for (const [[ax, az], [bx, bz]] of [P([[193.8, -450.8], [218.9, -409.7]]), P([[243, -404.7], [333.9, -385.4]])]) { const L = Math.hypot(bx - ax, bz - az); s.at((ax + bx) / 2, 0, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax), () => { s.glazing(-L * .46, L * .46, 1.6, 7.6, Math.round(L / 4), 3, { z: 1.2, lit: .2, frame: '#3f7a62', bar: .3 }); s.box(0, 7.6, .7, L * .94, 8.8, 1.5, white, { skip: 'b', bottom: true }); s.box(0, .9, .7, L * .94, 1.6, 1.5, band, { skip: 'b', bottom: true }); }); }
s.at(12, -5, 1, 0, () => { s.turn(0, 0, [[-8, 8], [6.6, 8]], stone, { sides: 14, cap: false, shade: [.6, 1] }); s.turn(0, 0, [[6.6, 8.1], [12.6, 8.1]], '#5c9a86', { sides: 14, flat: true, cap: false, vary: .1 }); s.turn(0, 0, [[12.6, 8.5], [14, 8.5]], white, { sides: 14 }); });
for (const [plan, h] of [[P([[95, -497], [179, -510], [187, -490], [98, -474]]), 47], [P([[187, -500], [203, -481], [225, -471], [236, -445], [221, -416], [203, -450]]), 52], [P([[227, -427], [238, -436], [332, -404], [330, -389]]), 47]]) {
  s.block(plan, { y: 8.4, skirt: 0, h, ground: .5, floor: 3, wall: white, trim: '#efe6cc', accent: band, bay: 12, lit: .14, short: 17, shop: false });
  s.mansard(plan, 8.4 + h, { out: 1.7, run: 1.6, rise: 1.8, color: roof, pitch: 9, crown: roof }); s.mansard(offset(wind(plan), -2.4), 8.4 + h + 1.8, { out: 0, run: 5, rise: 4.6, color: slate, trim: slate, pitch: 6, crown: slate });
  // Coloured end stripes and stair bays carried above the eaves.
  s.walls(wind(plan), 8.4, L => { if (L < 40) return; for (const t of L > 80 ? [-.32, .32] : [0]) { s.box(t * L, .5, 1, 5.4, h + 2.6, 3, band, { skip: 'b', top: false }); range(Math.floor(h / 6), k => s.pane(t * L - 1.5, t * L + 1.5, 2 + k * 6, 6 + k * 6, 2.6, .25)); s.at(t * L, 0, -1, Math.PI / 2, () => s.gable(3.6, 2.7, h + 2.6, 3, { color: roof, wall: white, trim: '#f3efe5', window: false, pitch: 4, over: .7 })); } });
}
// Ski house with two timber gables toward the runs.
const house = P([[104.1, -494.6], [98, -462], [119, -447], [101, -437], [85.7, -450.3], [66.8, -458.1], [85.1, -502.5]]), hy = -10.6;
s.block(house, { y: hy, skirt: 9, h: 10, ground: 5, floor: 4.4, wall: white, base: stone, style: 'band', bay: 6, lit: .3, short: 7 }); s.flat(house, hy + 10, { deck: '#8a6a58', trim: '#d9cfb4' }); s.at(-95, hy + 10.4, -20, Math.atan2(-78, -28), () => s.gable(25, 9.5, 0, 5.4, { color: slate, trim: '#efe6cc', wall: white, pitch: 5 }));
s.at(-93, hy, 6, -.44, () => {
  range(2, i => { const x = -9 + i * 18; s.at(x, 0, 0, 0, () => { s.glazing(-5.6, 5.6, .3, 9.4, 6, 3, { z: 4.2, lit: .4, frame: wood, bar: .18 }); for (const k of [-1, 1]) { s.box(k * 6, -7, 1, .9, 10, 7, stone, { lo: .7, vary: .06 }); } s.at(0, 0, -2, Math.PI / 2, () => s.gable(6.4, 6.4, 9.8, 5.4, { color: slate, wall: white, trim: wood, timber: wood, pitch: 3 })); }); });
  s.box(0, 3.9, 6, 46, 4.25, 3.6, wood, { bottom: true, skip: 'b' }); range(7, i => s.box(-22 + i * 7.33, 0, 7.5, .36, 3.9, .36, wood, { top: false })); s.at(0, .1, 11, 0, () => s.terrace(50, 14, { racks: 3, tables: 6, foot: 7 }));
});
s.lift([-60, 55], [-125, 235], ground, { hall: true, pylons: 4, seats: 8, hood: '#c9422c', stripe: '#2f5a48', cabin: '#c65a3c' });
await s.save(); console.log(JSON.stringify(s.colliders()));
