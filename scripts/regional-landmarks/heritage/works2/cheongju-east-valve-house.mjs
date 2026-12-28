// Valve house of the east service reservoir, Cheongju, 1923: six sided concrete turret on a hill top. Green arched door under a moulded
// hood, corner piers, two string courses, an eave of heavy slabs, a ribbed dome with a spike. Iron railings on both sides of the steps.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { lathe } from '../../../lib/modern-kit.mjs';
import { finish } from '../industry/parts-site.mjs';
import { weathered } from '../industry/parts-concrete.mjs';
import { fill, pierce, round_, surround, box } from '../churches-east/parts-walls.mjs';
import { arborvitae } from '../modern-east/parts-yard.mjs';
import { groundGrid, range } from '../works/parts-site.mjs';
import { rubble } from '../works/parts-masonry.mjs';
import { corners, drum, gooseneck, handWheel, hexagon, hood, rings } from './parts-domed.mjs';

const { PI, cos, sin, max, min } = Math, lat = 36.632851, lon = 127.49617, ry = 0, G = groundGrid(lat, lon, ry, [-14, 14, -20, 12], 4);
const base = new Kit({ seed: 355, rough: .9, emissive: [.8, .66, .4] }), F = .75, k = base.at(0, 0, 0, F), R = 2.42, H = 3.75;
const STONE = '#a49d8d', PALE = '#b8b1a1', DARK = '#4a463f', GREEN = '#2f7f66', IRON = '#3b2f2b';

// ---- drum: stained faces, front with the arched doorway ------------------------------------------------------------------------------------
rings(k, [[R + .12, -5], [R + .12, .16], [R, .16]], '#8f897b');
const F6 = drum(k, R, .16, H, i => (i ? { hex: STONE, dark: DARK, streak: .5, cell: [.7, .6], damp: .9 } : null)), front = F6[0], W = front.half, door = round_(0, .02, 1.12, 2.28, { rise: .34, n: 11 });
pierce(front, box(0, .02, W * 2, H - .02), [door], PALE, { t: .3, reveal: '#8d8677' }); surround(front, door, .13, .05, '#9b8878');
fill(front, door, -.3, GREEN); for (const s of [-1, 1]) {
  for (const [a, b] of [[.12, .78], [.92, 1.72]]) { front.box(s * .29 - .19, s * .29 + .19, a, b, -.3, -.275, '#276c57', { skip: 'n' }); front.box(s * .29 - .13, s * .29 + .13, a + .06, b - .06, -.3, -.255, '#368b70', { skip: 'n' }); }
  front.box(s * .29 - .19, s * .29 + .19, 1.8, 1.98, -.3, -.275, '#276c57', { skip: 'n' }); front.box(s * .06 - .02, s * .06 + .02, .95, 1.12, -.3, -.22, '#c9c4b2', { skip: 'n' });
}
front.box(-.012, .012, .02, 2.26, -.3, -.28, '#1c4d3e', { skip: 'nbt' });
hood(front, 0, 2.02, .74, .46, { hex: PALE, run: W - .74 - .3, d: .17, w: .14 });
corners(k, R, .16, H - .02, '#aaa292', { w: .27, d: .08 });
// String courses, frieze, eave of thick slabs that step at the corners, roof slabs and the dome.
rings(k, [[R + .02, 2.72], [R + .13, 2.78], [R + .13, 2.88], [R + .04, 2.93]], PALE); rings(k, [[R, 3.32], [R + .1, 3.38], [R + .1, H], [R, H]], '#a69e8d');
rings(k, [[R, H - .02], [R + .32, H + .1], [R + .62, H + .12], [R + .66, H + .34], [R + .24, H + .42]], ['#7d766a', '#6d675d', '#c3bcab', '#aca493']);
for (const [i, [x, z]] of hexagon(R + .5).entries()) { const c = k.at(x, z, PI / 6 + i * PI / 3, H + .1); c.box(-.3, .3, .03, .27, -.42, .16, i % 2 ? '#bdb6a5' : '#b3ab9a', { skip: '' }); }
rings(k, [[R + .3, H + .36], [R + .3, H + .58], [R - .1, H + .66]], ['#8b8476', '#c1baa9'], { cap: true });
const DOME = [[2.3, .62], [2.1, .8], [1.65, 1.02], [1.05, 1.2], [.45, 1.3], [.3, 1.34]]; lathe(base.b, 0, 0, DOME.map(([r, y]) => [r, F + H + y]), (b, i) => (i % 4 ? '#b1aa9a' : '#99917f'), { sides: 24 });
range(12, i => { const a = (i + .5) * PI / 6; for (let j = 0; j < 3; j++) { const [r, y] = DOME[j], [q, v] = DOME[j + 1]; k.beam([r * sin(a), H + y + .015, r * cos(a)], [q * sin(a), H + v + .015, q * cos(a)], .07, .05, '#8d8677', { ends: '', under: false }); } });
lathe(base.b, 0, 0, [[.34, 1.3], [.36, 1.42], [.27, 1.5], [.2, 1.72], [.1, 2], [.015, 2.32]].map(([r, y]) => [r, F + H + y]), ['#8a8375', '#8a8375', '#7c7568', '#756f63'], { sides: 10 });
// Slits on two side faces, name plate, lamp over the door, water stains below the string course.
for (const i of [2, 4]) { const f = F6[i]; f.box(-.24, .24, 1.35, 2.3, 0, .05, PALE, { skip: 'n' }); f.poly([[-.14, 1.44, .056], [.14, 1.44, .056], [.14, 2.2, .056], [-.14, 2.2, .056]], '#2b2f30', 1); }
front.box(W - .62, W - .32, 1.72, 1.88, .02, .1, '#a8854a', { skip: 'n' }); front.box(-.07, .07, 2.62, 2.7, .02, .2, '#efe2bd', { bucket: 2, skip: 'n' });

// ---- terrace edge of field stones with steps, granite cheeks and geometric railings ------------------------------------------------------------
const edge = 4.1, E = base.at(0, edge), TW = 5.6, foot = min(G(0, edge + 1.6), F - .5);
base.box(-TW, TW, -5, F - .04, -3.4, edge, '#8b8468', { skip: 'bs' }); rubble(E.at(0, .01), -TW, -.95, -1.6, F - .02, { size: .34 }); rubble(E.at(0, .01), .95, TW, -1.6, F - .02, { size: .34 });
const n = max(3, Math.round((F - foot) / .17)); range(n, i => base.box(-.95, .95, foot - 1.2, F - (F - foot) * i / n, edge - .3 + i * .32, edge + .02 + i * .32, '#a39c8e', { skip: 'nb' }));
for (const s of [-1, 1]) {
  E.box(s * 1.1 - .15, s * 1.1 + .15, foot - 1.2, F + .16, -.35, .4, '#c6c4bf', { skip: 'b' }); const a = [s * 1.1 - .15, s * 1.1 + .15], z1 = .4 + n * .32;
  E.poly([[a[0], foot + .05, z1], [a[1], foot + .05, z1], [a[1], F + .16, .4], [a[0], F + .16, .4]], '#cfcdc7'); E.poly([[a[0], foot - 1, z1], [a[1], foot - 1, z1], [a[1], foot + .05, z1], [a[0], foot + .05, z1]], '#b9b6b0');
  for (const [i, x] of a.entries()) { const q = [[x, foot - 1, .4], [x, foot - 1, z1], [x, foot + .05, z1], [x, F + .16, .4]]; E.poly(i ? q.reverse() : q, '#b4b1aa'); }
  // Railing panels: a frame, middle rail, and the broken key pattern of short bars.
  const post = x => { E.box(x - .07, x + .07, F - .1, F + 1.32, -.27, -.13, IRON, { skip: 'b' }); E.box(x - .1, x + .1, F + 1.32, F + 1.38, -.3, -.1, '#5a4a42'); };
  const x0 = 1.18, L = (TW - x0 - .1) / 2; range(3, i => post(s * (x0 + i * L))); if (s > 0) range(2, i => rail(x0 + i * L, L)); else range(2, i => rail(-x0 - (i + 1) * L, L));
}
function rail(x, L) {
  const bar = (u0, u1, v0, v1) => E.box(x + L * u0, x + L * u1, F + v0, F + v1, -.22, -.18, IRON, { skip: 'n' }), t = .035 / L, h = (u0, u1, v) => bar(u0, u1, v - .018, v + .018), v = (u, a, b) => bar(u - t / 2, u + t / 2, a, b);
  for (const y of [.12, .62, 1.2]) h(.03, .97, y);
  for (const u of [.18, .34, .66, .82]) v(u, .62, 1.2); h(.18, .34, .8); h(.34, .66, 1.02); h(.66, .82, .8); v(.5, 1.02, 1.2); for (const u of [.12, .26, .5, .74, .88]) v(u, .12, .62); h(.12, .26, .45); h(.26, .5, .28); h(.5, .74, .28); h(.74, .88, .45);
}
E.at(-.55, .1).cyl(0, -.62, F, F + .42, .3, .36, 10, '#5c625c', { cap: true }); arborvitae(base, -.55, edge - .52, 1.15, { y: F + .35, r: .11, clear: .1, seed: 3 }); // clipped shrub in a pot beside the steps

// ---- grass roof of the buried tank behind: sloping hatch houses, vents and a valve -------------------------------------------------------------
for (const [x, z, s] of [[-7.4, -11, 1], [7.2, -13.5, -1]]) {
  const f = base.at(x, z, s > 0 ? PI / 2 : -PI / 2, G(x, z)), a = .95, h = 1.75, L = 2.7, WHITE = '#d6d4ca'; weathered(f, -a, a, -.4, h, { hex: WHITE, dark: '#77746a', streak: .3, cell: [.6, .6] });
  f.poly([[-.42, .02, .02], [.42, .02, .02], [.42, 1.35, .02], [-.42, 1.35, .02]], '#6f7d74'); f.box(-a - .08, a + .08, h, h + .1, -.5, .12, WHITE, { skip: '' });
  for (const [u, t] of [[a, 1], [-a, -1]]) { const q = [[u, -.8, 0], [u, -.8, -L], [u, 0, -L], [u, h, -.5], [u, h, 0]]; f.poly(t > 0 ? q : q.reverse(), '#c3c0b4'); } f.poly([[a, 0, -L], [-a, 0, -L], [-a, h, -.5], [a, h, -.5]], '#cbc8bc');
}
for (const [x, z] of [[-3.5, -9], [.8, -15.5], [4.2, -9.8]]) gooseneck(base, x, z, G(x, z)); handWheel(base, -1.2, -11.5, G(-1.2, -11.5)); base.box(-1.75, -.65, G(-1.2, -11.5) - 1, G(-1.2, -11.5) + .08, -12.05, -10.95, '#9b978c');
arborvitae(base, 6.9, 1.4, 6.5, { seed: 6, y: G(6.9, 1.4), r: 1.2 });

await finish(base, { id: 'cheongju-east-valve-house', name: '청주 동부배수지 제수변실', en: 'Valve House of the East Reservoir, Cheongju', gu: '청주', enGu: 'Cheongju', lat, lon, ry, town: false, code: '79-355, Cheongju', near: 1200,
  footprint: [[-10.3, -16.5], [10.3, -16.5], [8.6, 2.6], [5.8, 6], [-5.8, 6], [-8.6, 2.6]],
  coll: [{ pts: hexagon(R + .12), h: F + H }, [-TW, TW, -3.4, edge, F], ...range(n, i => [-.95, .95, edge - .3 + i * .32, edge + .02 + i * .32, F - (F - foot) * i / n]), [-10.1, -7.4, -11.95, -10.05, 1.8 + G(-7.4, -11)], [7.2, 9.9, -14.45, -12.55, 1.8 + G(7.2, -13.5)]],
  known: 'concrete turret built in 1923 to check the water of the reservoir, 20.9 m2, six sided with angular piers on the corners, moulded bands below the eaves, an arched entrance with an iron door and stone ornament above it, and a dome with a pointed finial. Green door, moulded hood, heavy eave slabs, granite cheeks, railings and the grass tank roof with white hatches and green vents follow the photographs.',
  guess: 'no mapped outline. The official point and a front to the south, down the slope, are assumed, plan size from the listed area. Heights, side slits, the places of the hatches, vents and valve, and the terrace are estimates.' });
