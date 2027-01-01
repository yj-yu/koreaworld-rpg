// Auditorium of Hongseong High School (1943): a rendered hall between two tall gable walls that end in block piers, with a blue
// sheet roof, big steel windows, three slits high in the gable and the green covered walk that comes from the class rooms.
import { addBox, addStrut, bar, jitter, panel, shade, wallFrame } from '../../../lib/honam-kit.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { downpipe, plaque } from '../modern-west/parts-yard.mjs';
import { gable } from '../schools-west/parts-roofs.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { banded, slab } from '../schools-west/parts-walls.mjs';
import { coveredWalk } from '../schools-west/parts-yard.mjs';
import { sills } from './parts-fronts.mjs';
import { copedGable } from './parts-gables.mjs';

const b = start(1943), k = kitOf(b), RENDER = 0xd6c8a6, BLOCK = 0xc9c5b9, BRICK = 0x7a5444, STEEL = 0x2f3534, GREEN = 0x4f8f78, BLUE = 0x3f8fc4;
const X = 10.75, Z = 8.5, FLOOR = .45, EAVE = 5.2, APEX = 9.8, base = .5;
const plaster = { hex: RENDER, row: 1.3, run: 3.4, amount: .022 }, win = { y: 1.35, w: 1.55, h: 2.85, cols: 3, rows: 4, frame: STEEL, lit: .45, depth: .2 };
const F = Object.fromEntries([['front', Z], ['back', Z], ['left', X], ['right', X]].map(([s, d]) => [s, wallFrame(s, d)]));

// ---- long sides: windows in deep reveals, one bay with a door, a canopy on struts and a low window above it ----
const DOOR = -.7, U = [-8.7, -6.1, -3.5, 2.1, 4.9];
const side = (f, dir) => {
  const O = U.map(u => ({ u: u * dir, ...win })), d = DOOR * dir, extra = [{ u: d, y: FLOOR, w: 1.5, h: 2.25, kind: 'door', leaves: 2, glass: .5, hex: 0x4d7a63, lit: .6 }, { u: d, y: 3.1, w: 1.5, h: 1.1, cols: 3, rows: 2, frame: STEEL, lit: .3 }];
  banded(b, f, -X, X, base, EAVE, [...O, ...extra], plaster); sills(b, f, O, shade(RENDER, .86), { h: .16, out: .14 });
  slab(b, f, -X, X, -3.2, base, .05, shade(RENDER, .66)); // damp stained foot, darker than the wall
  for (const o of O) slab(b, f, o.u - .95, o.u + .95, o.y + o.h, o.y + o.h + .16, .05, shade(RENDER, .93));
  // Wooden canopy, its struts and the steps.
  bar(b, f, d - 1.5, d + 1.5, 2.86, 3, 0, .95, 0x6a5a4a); bar(b, f, d - 1.55, d + 1.55, 3, 3.05, 0, 1, 0x4b4742); for (const s of [-1.35, 1.35]) addStrut(b, f(d + s, 2.3, .03), f(d + s, 2.88, .8), .045, 0x55483b);
  bar(b, f, d - 1.3, d + 1.3, -2, FLOOR - .02, 0, .8, 0xa39e93); bar(b, f, d - 1.3, d + 1.3, -2, FLOOR - .24, .8, 1.15, 0x99948a);
  // Dark boxed eave with its gutter.
  bar(b, f, -X + .86, X - .86, EAVE - .66, EAVE - .36, 0, .5, 0x4c3d34); addStrut(b, f(-X + .86, EAVE - .4, .62), f(X - .86, EAVE - .4, .62), .07, 0x6d6a64);
  for (const u of [-7.4, 6.6]) { downpipe(b, f, u * dir, .1, EAVE - .7, 0x5b4d42); addStrut(b, f(u * dir, EAVE - .62, .1), f(u * dir, EAVE - .42, .6), .05, 0x5b4d42); }
};
side(F.front, 1); side(F.back, -1);

// ---- gable walls: they rise above the roof and end in piers of concrete blocks with a brick cap ----
for (const s of [1, -1]) {
  const f = F[s > 0 ? 'right' : 'left'], slits = [-.8, 0, .8].map(u => ({ u, y: 6.15 - Math.abs(u) * .2, w: .42, h: 2 - Math.abs(u) * .15, cols: 1, rows: 5, frame: STEEL, lit: .4, depth: .22 }));
  const big = [-5.4, 5.4].map(u => ({ u, ...win })), door = s > 0 ? [{ u: .2, y: FLOOR, w: 1.7, h: 2.35, kind: 'door', leaves: 2, glass: .55, hex: 0x3f7f7a, lit: 1 }] : [];
  copedGable(b, f, Z, base, EAVE + .1, APEX, [...big, ...slits, ...door], { wallOpt: plaster, cope: shade(RENDER, .78), lift: .5, foot: .5, back: -.45, thick: .12, out: .08 });
  sills(b, f, [...big, ...slits], shade(RENDER, .86), { h: .14 }); slab(b, f, -Z, Z, -3.2, base, .05, shade(RENDER, .66));
  // The rear of the raised wall was never rendered: bare brick towards the roof.
  for (const v of [-1, 1]) { const P = (z, y) => [s * (X - .47), y, z], h = z => EAVE + .1 + (APEX - EAVE - .1) * (1 - Math.abs(z) / (Z - .5)), q = [P(v * (Z - .5), h(Z - .5) - .2), P(0, h(0) - .2), P(0, h(0) + .5), P(v * (Z - .5), h(Z - .5) + .5)]; b.pushQuad(0, ...(s * v < 0 ? [...q].reverse() : q), BRICK); }
  for (const v of [-1, 1]) {
    const [x0, x1] = s > 0 ? [X - .85, X + .07] : [-X - .07, -X + .85], [z0, z1] = v > 0 ? [Z - .3, Z + .62] : [-Z - .62, -Z + .3], n = 12;
    addBox(b, x0, x1, -3.2, .12, z0, z1, shade(BLOCK, .8)); for (let i = 0; i < n; i++) addBox(b, x0, x1, .12 + i * .49, .12 + (i + 1) * .49 - .018, z0, z1, jitter(b, BLOCK, .05));
    addBox(b, x0 - .05, x1 + .05, 6, 6.2, z0 - .05, z1 + .05, BRICK, 0, { bottom: true }); addBox(b, x0 + .1, x1 - .1, 6.2, 6.34, z0 + .1, z1 - .1, shade(BRICK, .85));
  }
}
addBox(b, -X, X, -3.4, base, -Z, Z, shade(RENDER, .6));
gable(b, -X + .45, X - .45, 0, Z, EAVE, APEX, { hex: BLUE, step: .75, rib: .05, amount: .04, over: .55, end: 0, thick: .1, edge: 0x3a7dad, under: 0x5d5148 });
for (const x of [-4.5, 4.5]) { addBox(b, x - .5, x + .5, APEX - .05, APEX + .5, -.35, .35, 0x9fb0b8); addBox(b, x - .65, x + .65, APEX + .5, APEX + .58, -.5, .5, BLUE, 0, { bottom: true }); }

// ---- covered walk along the gable: green sheets on steel hoops, with a sheet wall where it meets the door ----
{
  const x = X + 1.75, z0 = 1.9, z1 = -15.5; coveredWalk(b, [x, z0], [x, z1], { w: 3, h: 2.75, rise: .8, hex: GREEN, post: 0x9aa39c, step: 3.5, seg: 6, floor: 0x8d8b84 });
  // Sheet at the closed end and on the outer side of the first hoop bay.
  const f = wallFrame('front', z0 + .02, x), g = wallFrame('right', x + 1.52);
  for (const [q, a, c, y1] of [[f, -1.5, 1.5, 2.75], [g, -z0, -z0 + 1.6, 2.75]]) { panel(b, q, a, c, .05, y1, 0, 0x5f9c86, 1); panel(b, (u, y, d) => q(a + c - u, y, -d), a, c, .05, y1, .01, 0x4f8a75, 1); for (const y of [.05, 1.4]) bar(b, q, a, c, y, y + .06, 0, .05, 0x9aa39c); }
  for (let i = 0; i < 6; i++) { const A = j => { const t = Math.PI * j / 6; return f(-Math.cos(t) * 1.5, 2.75 + Math.sin(t) * .8, 0); }; b.pushTri(1, f(0, 2.75, 0), A(i + 1), A(i), 0x5f9c86); }
}
for (const [a, c] of [[-7.6, -3.6], [2.8, 6.6]]) { const g = wallFrame('right', X + .9); for (const u of [a, c]) addStrut(b, g(u, -.5, 0), g(u, .7, 0), .05, 0xd8b83a); addStrut(b, g(a, .68, 0), g(c, .68, 0), .045, 0xd8b83a); addStrut(b, g(a, .38, 0), g(c, .38, 0), .04, 0xd8b83a); }

// Bed of clipped shrubs in front of the long side, fan unit at its far end.
addBox(b, -X, X - 1, -2.8, -.5, Z + 5, Z + 7.6, 0x8c8558); for (const [i, x] of [-9.6, -7.6, -5.4, -3.6, -1.2, 1.4, 3.6, 5.8, 8.4].entries()) shrub(k, x, Z + 5.9 + (i % 2) * .9, .62 + (i % 3) * .14, { y: -.5, h: .5, seed: i + 5, sub: i % 3 ? 0 : 1, hex: i % 3 === 1 ? '#8a7a4c' : '#5b6d3a' });
for (const z of [6.6, -6.2]) shrub(k, X + 1, z, .6, { h: .5, seed: Math.round(z) + 9, sub: 0 });
addBox(b, -10, -9, 0, .85, Z + .25, Z + .65, 0xd3d2ca); plaque(b, 8.6, Z + 3, -.5);

await publish(b, {
  id: 'hongseong-high-school-auditorium', record: '79-0002720000000-34', name: '홍성고등학교 강당', en: 'Hongseong High School Auditorium', gu: '홍성', enGu: 'Hongseong',
  ...placeAt([36.607693, 126.668485], 0, [.85, -.2]), ry: 0,
  footprint: [[-X - .6, -Z - .8], [X + .4, -Z - .8], [X + .4, -15.8], [X + 3.5, -15.8], [X + 3.5, 2.4], [X + .4, 2.4], [X + .4, Z + .8], [-X - .6, Z + .8]], coll: [[-X, X, -Z, Z, 7]],
  documented: 'Built in 1943 as the auditorium of the Hongseong public middle school, one storey, 357.02 m2. (The rare niche above the stage that the record praises is indoors and not part of the model.)',
  estimated: 'heights, the north side and the west gable, both made like the photographed ones, length of the covered walk and the materials below the render. The photographs show the hall with its blue sheet roof; the sides are matched to the compass by the light and by the class rooms to the north.',
});
