// Lake cable car, lower station on the Uiam lakeshore. The bent plan follows the map footprint, the lake front a photo.
// +Z faces the lake and the line: open boarding hall on a brick ground floor, terrace wing left, open frame wing right.
import { createKit } from './regional-landmarks/gangwon/chuncheon-kit.mjs';
import { finishStation } from './regional-landmarks/gangwon/samaksan-station.mjs';

const K = createKit({ seed: 361, emissive: [.74, .68, .54], rough: .48, metal: .12 });
const WHITE = '#e4e5e1', METAL = '#7e827c', DGREY = '#50555a', STEEL = '#b0b7ba', DARK = '#33393d', BRICK = '#92705f', WOOD = '#8a6350', GLASS = '#33424a';
const F = .4, B0 = 5.6, DECK = 7.3, W0 = 12.4, W1 = 13.9, HT = 18.2, X0 = -8, X1 = 12, ZE = 20.6;
// vertical ribbed metal cladding on a wall
const ribs = (a, c, y0, y1, hex = METAL, n = 1.1) => K.face(a, c, y0, w => { const m = Math.max(2, Math.round(w / n)); for (let i = 0; i < m; i++) K.q([w * i / m, 0, 0], [w * (i + 1) / m, 0, 0], [w * (i + 1) / m, y1 - y0, 0], [w * i / m, y1 - y0, 0], hex, i % 2 ? .93 : 1.05); });

// boarding hall: brick ground floor with narrow windows and thin wooden louvres, white band, open mouth under a flat roof
K.box(X0, X1, -4.5, F, -8, ZE, '#8a8378', 'sew');
K.face([X0, ZE], [X1, ZE], F, w => {
  K.windows(w, B0 - F, { cols: 9, rows: 1, hex: BRICK, winW: .42, sill: .2, head: .3, depth: .2, glass: GLASS, frame: DARK, lit: .35, mull: 0, bar: false, skip: (r, i) => i % 5 === 3 || i === 4 });
  for (let i = 0; i < 9; i++) K.q([0, .35 + i * .56, .07], [w, .35 + i * .56, .07], [w, .45 + i * .56, .07], [0, .45 + i * .56, .07], '#6d463b');
});
for (const [a, c] of [[[X0, 6], [X0, ZE]], [[X1, ZE], [X1, 2]]]) K.face(a, c, F, w => { K.q([0, 0, 0], [w, 0, 0], [w, B0 - F, 0], [0, B0 - F, 0], BRICK); for (let i = 0; i < 9; i++) K.q([0, .35 + i * .56, .05], [w, .35 + i * .56, .05], [w, .45 + i * .56, .05], [0, .45 + i * .56, .05], '#6d463b'); });
// Carry the 34 cm floor recess right through the lip. A cabin leaving
// on the gentler offline profile passes close to this outside edge.
K.box(X0 - .2, X1 + .2, B0, DECK, -9, ZE + .3, WHITE, 'newb');
for (const [a,b,h,sides] of [[X0-.2,-6.58,DECK,'est'],[-6.58,3.65,DECK-.34,'st'],[3.65,X1+.2,DECK,'wst']]) {
  K.box(a,b,B0,h,ZE,ZE+.3,WHITE,sides);
}
for (const x of [X0 + .1, X1 - .9]) { K.box(x, x + .8, DECK, HT, ZE - .8, ZE, WHITE); K.box(x + .15, x + .65, DECK, HT, 12, 12.6, WHITE, 'nsew'); K.box(x + .15, x + .65, DECK, HT, 5, 5.6, WHITE, 'nsew'); }
for (const [a, c] of [[[X0, -8], [X0, 12]], [[X1, 12], [X1, -8]]]) { ribs(a, c, DECK, HT, DGREY, 1.6); ribs([c[0] - Math.sign(c[0]) * .1, c[1]], [a[0] - Math.sign(a[0]) * .1, a[1]], DECK, HT, '#3d4246', 3); }
ribs([X1, -8], [X0, -8], W1, HT, METAL, 1.3); K.face([X0, -7.6], [X1, -7.6], DECK, w => K.q([0, 0, 0], [w, 0, 0], [w, HT - DECK, 0], [0, HT - DECK, 0], '#2c3134'));
{ // roof slab: deep grey fascia with a low fold in the middle, sheltering the mouth
  const e = 1.7, zf = ZE + 3, r = '#8b8d86', y = HT, L = X0 - e, R = X1 + e, C = (L + R) / 2;
  K.box(L, R, y, y + .3, -9, zf - .8, '#4a4e50', 'nsewb');
  for (const [a, c] of [[L, C], [C, R]]) { const ya = a === C ? y + 1.65 : y + 1.35, yc = c === C ? y + 1.65 : y + 1.35; K.q([a, y + .3, zf], [c, y + .3, zf], [c, yc, zf], [a, ya, zf], r, 1.1); K.q([c, y + .3, -9], [a, y + .3, -9], [a, ya, -9], [c, yc, -9], r); K.q([a, ya, zf], [c, yc, zf], [c, yc, -9], [a, ya, -9], '#a3a6a2'); K.q([a, y + .3, -9], [c, y + .3, -9], [c, y + .3, zf], [a, y + .3, zf], '#6b6e6b', .7); }
  K.q([R, y + .3, zf], [R, y + .3, -9], [R, y + 1.35, -9], [R, y + 1.35, zf], r); K.q([L, y + .3, -9], [L, y + .3, zf], [L, y + 1.35, zf], [L, y + 1.35, -9], r);
  for (let i = 0; i < 5; i++) K.glow([-5 + i * 3.4, y - .03, 13], [-3.4 + i * 3.4, y - .03, 13], [-3.4 + i * 3.4, y - .03, 13.35], [-5 + i * 3.4, y - .03, 13.35], '#fff1d0');
}
// right wing: white frame standing before a ribbed metal box, with the stair, the escalator and a slatted wooden screen
{
  const a = X1, c = 32, z0 = -11, z1 = 7.6, zb = 1.5;
  K.box(a, c + 3.4, -4, .1, z0, z1, '#8f8c84', 'nsewt'); ribs([a, zb], [c, zb], .1, W1 - .3); ribs([c + 3.4, z0], [a, z0], DECK, W1 - .3, METAL, 1.6); ribs([c, z1 - 2.5], [c + 3.4, z1 - 2.5], .1, W1 - .3, DGREY); ribs([c + 3.4, z1 - 2.5], [c + 3.4, z0], .1, W1 - .3, DGREY, 1.6); K.face([c, zb], [c, z1 - 2.5], .1, w => K.q([0, 0, 0], [w, 0, 0], [w, W1 - .4, 0], [0, W1 - .4, 0], DGREY));
  K.box(a, c + 3.5, W1 - .3, W1, z0 - .1, zb + .6, '#a3a6a2', 'nsewt'); K.box(a, c, W0 - .1, W1 - .05, z1 - .5, z1, WHITE, 'nsewtb'); K.box(a, c, B0 + .4, DECK, zb, z1, WHITE, 'sewtb');
  for (const x of [21.4, c - .6]) K.box(x, x + .6, .1, W0, z1 - .6, z1, WHITE, 'nsew'); K.box(c - .6, c, W0 - .1, W1 - .05, zb, z1, WHITE, 'ewtb');
  K.rail([[a, DECK, z1 - .15], [c, DECK, z1 - .15]], 1.1, STEEL, { step: 2, bars: 3, r: .025 });
  for (const [y0, y1, zc, x0, x1] of [[.1, B0 + .5, 5.2, 26, 13.5], [DECK, W0 - .4, 3.6, 21, 12.6]]) { K.beam([x0, y0 + .2, zc], [x1, y1 + .1, zc], 1.5, .4, '#5c4a42', 1, true); for (const d of [-.72, .72]) { K.beam([x0, y0 + 1.15, zc + d], [x1, y1 + 1.05, zc + d], .06, .1, '#b34a3a'); K.beam([x0, y0 + .7, zc + d], [x1, y1 + .6, zc + d], .04, .5, '#3a4044'); } }
  for (let i = 0; i < 9; i++) K.box(22.2, c - .6, .35 + i * .42, .57 + i * .42, z1 - .42, z1 - .34, WOOD, 'ns', i % 2 ? .9 : 1.08); for (const x of [24.6, 28]) K.box(x - .06, x + .06, .1, 4.1, z1 - .5, z1 - .42, '#4b362c', 'nsew');
}
// left wing, turned to follow the shore road: glazed ground floor in the shade, white terrace band, cafe terrace, grey fascia
K.in(-18, 0, -5.5, .505, () => {
  const a = -13.5, c = 11.5, z0 = -12, z1 = 11, zt = 4.8;
  K.box(a, c, -4, F, z0, z1 + .4, '#8a8378', 'nsewt');
  K.face([a, zt + 1.4], [c, zt + 1.4], F, w => K.curtain(w, B0 - F, { cols: 13, rows: 2, glass: GLASS, frame: DARK, lit: .3 })); K.box(a, a + 8, F, B0, zt + 1.6, z1 - .4, '#a09a90', 'nsewt');
  ribs([a, z0], [a, zt + 1.4], F, W1 - .4); ribs([c, zt + 1.4], [c, z0], F, W1 - .4);
  ribs([c, z0], [a, z0], DECK, W1 - .4, METAL, 1.4);
  for (const x of [-9, -3.5, 2, 7.5]) K.box(x - .25, x + .25, F, B0, z1 - 1.2, z1 - .7, WHITE, 'nsew');
  K.box(a - .3, c + .6, B0 + .3, DECK, z0 + 16, z1 + .5, WHITE, 'nsewb'); K.box(a - .3, c + .6, DECK - .02, DECK, zt, z1 + .5, '#a69a8a', 't');
  K.face([a, zt], [c, zt], DECK, w => K.curtain(w, W0 - DECK - .3, { cols: 13, rows: 1, glass: GLASS, frame: DARK, lit: .4 }));
  K.box(a - .3, c + .3, W0 - .3, W1 - .2, z0 - .2, zt + 3, METAL, 'nsewb', .95); K.box(a - .3, c + .3, W1 - .22, W1 - .2, z0 - .2, zt + 3, '#a3a6a2', 't');
  K.box(-8, 5, W1 - .2, W1 + 1.1, -9, -2, DGREY, 'nsewt'); for (let i = 0; i < 12; i++) K.q([a + .3 + i * 2.05, W0 - .25, zt + 3.02], [a + .36 + i * 2.05, W0 - .25, zt + 3.02], [a + .36 + i * 2.05, W1 - .25, zt + 3.02], [a + .3 + i * 2.05, W1 - .25, zt + 3.02], DGREY);
  K.rail([[a, DECK, z1 + .3], [c, DECK, z1 + .3]], 1.15, STEEL, { step: 2, bars: 3, r: .025 });
  for (let i = 0; i < 5; i++) { const x = -10.4 + i * 4, z = 9.3; K.cyl(x, z, DECK, DECK + 2.3, .04, .04, 4, STEEL, { cap: false }); K.cyl(x, z, DECK + 2.1, DECK + 2.65, 1.45, .05, 6, '#dfc77e', { cap: false, under: true }); K.box(x - .5, x + .5, DECK + .7, DECK + .76, z - .5, z + .5, WOOD); }
});

// The standing name is against the stair stringer on the land side, not
// across the cafe. Keep the original Hangul without the operator emblem.
K.in(23.06,0,-15.64,Math.PI,()=> {
  const words='춘천 삼악산 호수케이블카'.split(' ');
  words.forEach((word,i)=>K.sign(word,[-5,-2.18,3][i],1.02,.88,.32,'#f4f5f2',{glow:true,gap:.205,weight:.052}));
});

// The two western trunks previously fell inside the mapped 5.2 m road.
// Keep them on the station side and root them below both terrain levels.
for (const [x,z,h] of [[-33,8,6.5],[-27,12.7,5.4],[17,13,4.2]]) {
  K.cyl(x,z,-2.83,-.18,h*.03+.055,h*.03+.05,6,'#5d4a3a',{cap:false});
  K.tree(x,.22,z,h,h*.3,{hex:'#6d7a3c'});
}

// The dynamic rig in public/cableways already draws both running ropes
// and all cabins. Only the fixed terminal machinery belongs in this GLB.
await finishStation(K.b);
