// Former store of the Sangju farm cooperative, 1931: a long rendered hall for grain in transit. Cream walls stained from the foot, rows
// of air slots above the ground, red iron doors under ragged sheet canopies, red down pipes, brackets under the eaves, turrets on the ridge.
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { rect } from '../../../lib/modern-kit.mjs';
import { finish, onEdge } from '../industry/parts-site.mjs';
import { gableWall, line } from '../industry/parts-gables.mjs';
import { weathered } from '../industry/parts-concrete.mjs';
import { COVER, gable } from '../modern-east/parts-roofs.mjs';
import { range } from '../works/parts-site.mjs';
import { strut } from '../works/parts-steel.mjs';
import { hungCanopy, slats, turret } from './parts-sheds.mjs';

const { PI } = Math, D = 12.7, at = onEdge(36.408684, 128.16298, [-33.6, 6.6], [6, 21.9], D / 2 + .65);
const k = new Kit({ seed: 284, rough: .88 }), X = at.w / 2 - .6, Z = D / 2, TOP = 5.35, BAYS = 7, BAY = 2 * X / BAYS;
const CREAM = '#cfc5a8', STAIN = '#5d574c', RED = '#8e2d26', DARK = '#6d6758', ROOF = { ...COVER.cement, step: .36, rows: 4, round: .55, lo: '#4c4b49', hi: '#6b6965', ridge: '#403f3e', under: '#4d4438', edge: '#3b362f' };
const front = k.at(0, Z), back = k.at(0, -Z, PI), right = k.at(X, 0, PI / 2), left = k.at(-X, 0, -PI / 2);
const doors = [-BAY * 2, BAY * 2], DW = 2.35, DH = 2.75, hole = x => [x - DW / 2, x + DW / 2, 0, DH];

// ---- walls: stains run down from the eave band and rise from the wet foot ------------------------------------------------------------------
const wall = { hex: CREAM, dark: STAIN, cell: [1.5, .9], streak: .5, damp: 1.1 };
weathered(front, -X, X, -.2, TOP, { ...wall, holes: doors.map(hole).map(([a, b, , d]) => [a, b, -.2, d]) }); weathered(back, -X, X, -.2, TOP, { ...wall, holes: [] });
k.box(-X, X, -3, -.2, -Z, Z, DARK, { skip: 'bt' });
const roof = gable(k, { X, Z, top: TOP, pitch: .53, over: .95, end: .5, cover: ROOF, board: RED });
for (const g of [right, left]) {
  weathered(g, -Z, Z, -.2, TOP, wall); gableWall(g, -Z, Z, TOP, line([-Z, TOP], [0, roof.y], [Z, TOP]), 0, CREAM);
  g.box(-Z, Z, TOP - .1, TOP + .12, 0, .1, '#b9ae92', { skip: 'n' }); slats(g, 0, TOP + 1.2, 1.5, .9, { hex: RED });
}
// Hair cracks in the render, one crooked line in every second bay.
range(BAYS, i => { let x = -X + (i + .3 + .4 * k.rng()) * BAY, y = 4.2; if (doors.some(d => Math.abs(d - x) < 2.4)) return; for (let j = 0; j < 7; j++) { const u = x + (k.rng() - .4) * .45, v = y - .35 - .3 * k.rng(); front.poly([[x, y, .007], [u, v, .007], [u + .03, v, .007], [x + .03, y, .007]], '#8b806a'); x = u; y = v; } });

// ---- band under the eaves: shadowed frieze, rail, curved brackets at every half metre and a half --------------------------------------------
for (const f of [front, back]) {
  f.box(-X, X, TOP - .85, TOP - .78, 0, .07, '#9c917a', { skip: 'n' }); f.poly([[-X, TOP - .78, .012], [X, TOP - .78, .012], [X, TOP, .012], [-X, TOP, .012]], '#a59a80');
  const n = BAYS * 5; range(n + 1, i => { const x = -X + .1 + (2 * X - .2) * i / n; strut(f, [x, TOP - .8, .05], [x, TOP - .5, .32], .06, '#4c4138'); strut(f, [x, TOP - .5, .32], [x, TOP - .32, .85], .06, '#4c4138'); });
  f.box(-X - .3, X + .3, TOP - .32, TOP - .22, .72, .86, '#5a4d41', { skip: 't' });
  // Zinc gutter, hopper heads and red pipes with collars between the bays.
  f.beam([-X - .45, roof.eave - .1, 1.02], [X + .45, roof.eave - .1, 1.02], .16, .13, '#8f979a', { ends: 'both' });
  range(BAYS + 1, i => {
    const x = Math.max(-X + .25, Math.min(X - .25, -X + i * BAY)); f.beam([x, roof.eave - .2, 1], [x, TOP - .75, .16], .13, .13, '#8f979a', { ends: '' });
    f.box(x - .16, x + .16, TOP - 1.15, TOP - .68, .03, .3, '#9aa2a4', { skip: 'n' }); f.box(x - .055, x + .055, .25, TOP - 1.15, .06, .17, RED, { skip: 'nbt' });
    for (const y of [1, 2.4, 3.7]) f.box(x - .1, x + .1, y, y + .07, 0, .2, '#5f211c', { skip: 'n' }); f.beam([x, .3, .12], [x, .12, .42], .11, .11, RED);
  });
}

// ---- foot: air slots in pairs, small red hatches, patched render ----------------------------------------------------------------------------
const nearDoor = x => doors.some(d => Math.abs(d - x) < DW / 2 + .5), slot = (f, x, y = .52) => { f.poly([[x - .17, y, .01], [x + .17, y, .01], [x + .17, y + .13, .01], [x - .17, y + .13, .01]], '#26221e'); f.box(x - .21, x + .21, y - .05, y, 0, .03, '#a89d86', { skip: 'nb' }); };
range(BAYS * 6, i => { const x = -X + (i + .5) * 2 * X / (BAYS * 6), jog = i % 6 === 2 ? .45 : 0; if (!nearDoor(x)) slot(front, x, .52 + jog); slot(back, x); });
for (const g of [right, left]) range(9, i => slot(g, -Z + .9 + i * (D - 1.8) / 8));
const hatch = (f, x) => { f.box(x - .42, x + .42, .42, 1.02, 0, .05, '#7a736a', { skip: 'n' }); f.poly([[x - .35, .48, .056], [x + .35, .48, .056], [x + .35, .96, .056], [x - .35, .96, .056]], RED); f.box(x - .04, x + .04, .68, .76, .05, .1, '#3d2a24', { skip: 'n' }); };
for (const i of [-1.2, .22, 1.2]) hatch(front, i * BAY); for (const i of [-2.2, .2, 2.2]) hatch(back, i * BAY);

// ---- doors: iron leaves with rivets in a rough concrete frame, pale ring where the emblem hangs, sheet canopy on rods --------------------------
for (const x of doors) {
  const f = front.at(x, 0), h = DW / 2; f.box(-h - .3, -h, -.1, DH + .1, -.12, .09, '#8c8576', { skip: 'nb' }); f.box(h, h + .3, -.1, DH + .1, -.12, .09, '#8c8576', { skip: 'nb' }); f.box(-h - .3, h + .3, DH, DH + .34, -.12, .12, '#8c8576', { skip: 'n' });
  for (const s of [-1, 1]) {
    const a = s < 0 ? -h : .015, b = s < 0 ? -.015 : h; f.poly([[a, .02, -.06], [b, .02, -.06], [b, DH, -.06], [a, DH, -.06]], RED);
    for (const y of [.12, .95, 1.8, DH - .12]) f.box(a, b, y - .05, y + .05, -.06, -.03, '#7b251f', { skip: 'n' }); f.box(s * (h - .06) - .05, s * (h - .06) + .05, .02, DH, -.06, -.03, '#7b251f', { skip: 'n' });
    f.box(s * .16 - .03, s * .16 + .03, 1.05, 1.35, -.05, .03, '#2b2421', { skip: 'n' }); f.box(s * (h + 1.05) - .1, s * (h + 1.05) + .1, 1.45, 2.65, 0, .16, '#4f4a43', { skip: 'n' }); // lamp and switch boxes
  }
  range(16, i => { const [p, q] = [i, i + 1].map(j => j * PI / 8), P = (r, a) => [r * Math.sin(a), 1.5 + r * Math.cos(a), -.025]; f.poly([P(.4, q), P(.4, p), P(.34, p), P(.34, q)].reverse(), '#a5a88f'); });
  hungCanopy(f, -2.9, 2.9, 3.62, 3.2, 1.55, { wood: RED }); f.box(-1.7, 1.7, -1, .05, .02, 1.3, '#a7a195', { skip: 'nb' });
  f.box(-.12, .12, 3.02, 3.12, .55, .8, '#e6dcc0', { bucket: 2 });
}
// Timber pallets against the wall and a stack of chairs' worth of boxes, as kept in the yard.
for (const [x, m] of [[doors[0] - 4.1, 2], [doors[0] - 5.6, 1], [doors[1] - 3.9, 4]]) range(m, j => { const y = .02 + j * .15; range(5, i => front.box(x - .55 + i * .24, x - .4 + i * .24, y + .09, y + .13, .25, 1.35, '#8b7352', { amt: .15 })); for (const z of [.3, .8, 1.25]) front.box(x - .55, x + .56, y, y + .09, z - .04, z + .04, '#6e5a41', { skip: 'bt' }); });

// ---- pairs of turrets along the ridge ----------------------------------------------------------------------------------------------------
range(4, i => { const x = -X + (i + .5) * X / 2; for (const s of [-1, 1]) turret(k, x + s * .42, roof.y + .05, 0, { h: 1.75, r: .19, hex: RED }); });

await finish(k, { id: 'sangju-farm-store', name: '상주농협 구 창고', en: 'Former Farm Cooperative Store, Sangju', gu: '상주', enGu: 'Sangju', lat: at.lat, lon: at.lon, ry: at.ry, code: '79-284, Sangju', near: 1600,
  footprint: rect(-X - .8, X + .8, -Z - 1, Z + 1.7), coll: [[-X, X, -Z, Z, TOP], ...doors.map(x => [x - 1.7, x + 1.7, Z, Z + 1.3, .05])],
  known: 'store built in 1931 to hold grain before it left Sangju, one storey of 495.87 m2. Cream render with air slots near the ground, red iron doors under sheet canopies on rods, red pipes with zinc hopper heads, bracketed eaves and pairs of red turrets on the ridge follow the photographs.',
  guess: 'plan from the mapped outline (595 m2 with eaves). Heights, the rear and end walls, the number of bays and turrets and the exact door places are estimates. The emblem and letters on the doors are left out (plain ring), the boarded timber room inside is not modelled.' });
