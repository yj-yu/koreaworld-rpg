// Former Baekje Hospital, Busan (1927): two buildings of the same year grown into one on a crooked plot. On the left three storeys of
// red brick with a roof terrace and a corner room, on the right a taller block, ochre plaster to the street and bare cement behind,
// with a corbelled bay, and a gap between them that holds the entrance.
import { addBox, addStrut, bar, shade } from '../../../lib/honam-kit.mjs';
import { flat, inset, parapet } from '../../../lib/modern-kit.mjs';
import { courses, wall } from '../modern-west/parts-walls.mjs';
import { row } from '../modern-west/parts-openings.mjs';
import { shrub } from '../modern-west/parts-yard.mjs';
import { slab } from '../civic-west/parts-front.mjs';
import { between } from '../schools-east/parts-modern.mjs';
import { corbelled, pointedBorder, timberCage } from './parts-heads.mjs';
import { anchor, publish, start } from './parts-site.mjs';

const k = start(27), b = k.b, BRICK = 0x754237, OCHRE = 0xac6434, RED = 0x7d352b, CEMENT = 0x8b8371, PALE = 0xc9c2b4, SHEET = 0x747a82, WOOD = 0x54616a;
// Corners of the mapped outline from the front left round to the back left, and the line between the two buildings.
const P = { a: [-13.6, 12.3], b: [-3.5, 12.3], c: [-3.4, 7.8], d: [5.4, 11.4], e: [10.8, -3.4], f: [0, -7.9], g: [-1.6, -7.5], h: [-5.1, -8.9], i: [-11.7, 1.6], j: [-13.7, 1.8] };
const LOW = 10.8, HIGH = 13.4, brick = { hex: BRICK, row: .4, run: 2.2, amount: .1 }, plaster = { hex: OCHRE, row: 1.3, run: 5, amount: .04, bond: 0 }, cement = { ...plaster, hex: CEMENT, amount: .09 };
const sash = { w: 1, h: 1.95, cols: 2, rows: 2, meet: .55, frame: PALE, depth: .18, lit: .12, sill: { h: .14, hex: PALE, out: .1 } };
const floors = [4.45, 7.75], upper = [...floors, 11.05];
const stack = (U, Y, o = sash) => Y.flatMap(y => row(U, { ...o, y }));

// ---- brick building ----
{
  const F = between(P.a, P.b), side = between(P.j, P.a), gap = between(P.b, P.c), back = between(P.h, P.i), nick = between(P.i, P.j), u1 = 7.6;
  const arch = { kind: 'arch', u: u1, y: .15, w: 1.7, h: 2.9, cols: 2, rows: 2, trim: RED };
  wall(b, F.f, 0, F.L, 0, LOW, [...stack([1.9, 4.75, 7.6], floors), { ...sash, u: 1.9, y: 1, w: .95, h: 2 }, { kind: 'door', u: 4.75, y: .25, w: 1.3, h: 2.55, leaves: 2, glass: .55, hex: 0x3c4a48, lit: 1 }, arch], brick);
  slab(b, F.f, [[3.85, 2.95], [5.65, 2.95], [5.8, 3.2], [3.7, 3.2]], 0, .75, PALE); bar(b, F.f, 3.6, 5.9, 3.2, 3.32, 0, .85, shade(PALE, .8));
  for (const s of [3.95, 5.4]) slab(b, F.f, [[s, 2.4], [s + .16, 2.4], [s + .16, 2.95], [s, 2.95]], 0, .5, PALE);
  bar(b, F.f, 4.05, 5.45, -.2, .25, 0, .5, 0x9a968c);
  wall(b, side.f, 0, side.L, 0, LOW, [...stack([5, 7, 9], floors, { ...sash, w: .8 }), ...row([7, 9], { ...sash, w: .8, y: 1.1 })], brick);
  wall(b, gap.f, 0, gap.L, 0, LOW, stack([3.2], floors, { ...sash, w: .8 }), brick);
  wall(b, back.f, 0, back.L, 0, LOW, [...stack([2.4], [7.75]), ...stack([5.8], [7.75]), ...stack([1.4, 4.6], [4.45], { ...sash, w: .9 })], brick); courses(b, nick.f, 0, nick.L, 0, LOW, brick);
  // Plaster strip along the foot, flat piers with white capitals at both ends of the corner room, corbelled cornice.
  for (const [s, a] of [[F, 0], [side, 5.5]]) bar(b, s.f, a, s.L, -3, .32, 0, .07, 0x7c756a);
  for (const s of [side, gap, back, nick]) bar(b, s.f, 0, s.L, -3, .1, 0, .04, 0x7c756a);
  for (const u of [.3, 5.9]) {
    bar(b, F.f, u - .24, u + .24, .32, LOW - .5, 0, .08, shade(BRICK, .92));
    slab(b, F.f, [[u - .16, 9.35], [u + .16, 9.35], [u + .34, 10.2], [u - .34, 10.2]], .08, .24, PALE); bar(b, F.f, u - .38, u + .38, 10.2, 10.32, 0, .3, PALE);
  }
  for (const [s, y] of [[F, 7.45], [F, 4.15]]) bar(b, s.f, 0, s.L, y - .22, y - .1, 0, .05, shade(BRICK, 1.12));
  for (const s of [F, side, gap, back, nick]) corbelled(b, s.f, 0, s.L, LOW, BRICK, { steps: 3, lap: s === F || s === side ? 1 : 0 });
  const plan = [P.a, P.b, P.c, P.h, P.i, P.j]; flat(b, plan, LOW + .1, 0x8f8b82); parapet(b, plan, LOW + .3, .5, BRICK, { t: .3, copeHex: 0x9d9486 });
  // Corner room on the terrace: cement walls between brick piers, wide flat roof with a green edge.
  const room = [[-13.5, 12.2], [-8.2, 12.2], [-8.2, 6.4], [-13.6, 6.4]], top = LOW + 3.15;
  room.forEach((p, i) => {
    const f = between(p, room[(i + 1) % 4]), win = i === 2 ? [] : [{ ...sash, u: f.L / 2, y: LOW + 1.05, w: 1.35, h: 1.45, cols: 3 }];
    wall(b, f.f, 0, f.L, LOW, top, win, cement); for (const u of [.24, f.L - .24]) bar(b, f.f, u - .26, u + .26, LOW, top, -.02, .07, BRICK);
    bar(b, f.f, -.35, f.L + .35, top, top + .28, -.1, .45, i === 1 || i === 2 ? PALE : 0x2f7a68);
  });
  flat(b, inset(room, .45), top + .28, 0xd6cfb8); flat(b, inset(room, .45), top, 0x9a917f, { up: false });
  for (const [x, z, r] of [[-7, 10.9, .55], [-5.4, 11.2, .7], [-4.4, 9.8, .5], [-6.2, 6, .6]]) { addBox(b, x - .4, x + .4, LOW + .1, LOW + .6, z - .4, z + .4, 0x8b6a50); shrub(b, x, z, r, LOW + .55, 0x587a3d, Math.round(x * 9 + 90)); }
}

// ---- plastered block: the front leans towards the street, the roof rises to the back behind a skirt of sheet metal ----
{
  const F = between(P.c, P.d), east = between(P.d, P.e), rear = between(P.e, P.f), cut = between(P.f, P.g), chamfer = between(P.g, P.h), n = [F.f(0, 0, 1)[0] - P.c[0], F.f(0, 0, 1)[2] - P.c[1]];
  const roofY = ([x, z]) => HIGH + .1 + .125 * Math.max(0, -((x - P.c[0]) * n[0] + (z - P.c[1]) * n[1]));
  const red = { ...sash, w: .95, sill: null }, tall = { ...red, h: 2.15 };
  const front = [...row([7.75], { ...tall, y: 4.4 }), ...row([7.75], { ...tall, y: 7.7 }), ...row([3.6, 7.75], { ...red, y: 11, h: 1.7 }), ...row([1.2], { ...red, w: .7, y: 11, h: 1.6 }), ...row([1.2], { ...red, w: .7, y: 7.8 }), { ...red, u: 3.6, y: 7.75, w: 1.1, h: 2.2, cols: 1, rows: 3 }];
  wall(b, F.f, 0, F.L, 2.95, HIGH, front, plaster);
  wall(b, F.f, 0, F.L, 0, 2.95, [{ kind: 'door', u: 7.55, y: .2, w: 1, h: 2.3, leaves: 1, glass: .4, hex: 0x5f7f96, lit: 1 }], { ...cement, hex: 0xa49d8e, run: 1.4, row: .7 });
  for (const o of front) if (o.u > 2 && o.y !== 7.75) pointedBorder(b, F.f, o, RED, { peak: o.y > 10 ? 0 : .62 });
  bar(b, F.f, F.L - .42, F.L, 0, HIGH, 0, .08, RED); bar(b, F.f, 6.75, 8.35, 2.75, 2.95, 0, .3, PALE);
  // Bay of one storey and a half beside the entrance, red corners, brick tray with the balcony.
  const [u0, u1, D, TOP] = [2.2, 5.05, 1.35, 6.95], B = between([F.f(u0, 0, D)[0], F.f(u0, 0, D)[2]], [F.f(u1, 0, D)[0], F.f(u1, 0, D)[2]]);
  const at = u => [F.f(u, 0, 0)[0], F.f(u, 0, 0)[2]], out = u => [F.f(u, 0, D)[0], F.f(u, 0, D)[2]], L = between(at(u0), out(u0)), R = between(out(u1), at(u1));
  const window = { ...red, w: 1.05, y: 3.85, h: 1.95, rows: 3, cols: 2, meet: .5 };
  for (const [s, U, w] of [[B, [B.L / 2], 1.05], [L, [D / 2], .5], [R, [D / 2], .5]]) {
    const O = row(U, { ...window, w }); wall(b, s.f, 0, s.L, 2.4, TOP, O, plaster); courses(b, s.f, 0, s.L, -3, 2.4, { ...cement, hex: 0xa49d8e, run: 1.4 });
    for (const o of O) pointedBorder(b, s.f, o, RED, { peak: .5, t: w > 1 ? .16 : .09 });
    corbelled(b, s.f, 0, s.L, TOP, 0x6d3c30, { steps: 5, h: .15, out: .08, step: .34, lap: s === B ? 1 : 0 }); for (const u of [.11, s.L - .11]) bar(b, s.f, u - .11, u + .11, 0, TOP, 0, .04, RED);
  }
  flat(b, [out(u0), out(u1), at(u1), at(u0)], TOP + .7, 0x8f8b82);
  timberCage(b, [at(u0), out(u0), out(u1), at(u1)], TOP + .75, 2.1);
  // Entrance in the gap: brick piers, plank door, a small roof of red tiles.
  const G = between([-3.45, 9.35], out(u0)); wall(b, G.f, 0, G.L, 0, 3.1, [{ kind: 'door', u: G.L / 2, y: .1, w: .95, h: 2.25, leaves: 1, glass: .25, hex: 0x3f5f5c, lit: 1 }], { ...brick, hex: RED, run: .8 });
  for (let i = 0, m = 7, w = (G.L + .5) / m; i < m; i++) { const a = -.25 + i * w; b.pushQuad(0, G.f(a, 3.05, .75), G.f(a + w, 3.05, .75), G.f(a + w, 3.65, -.3), G.f(a, 3.65, -.3), shade(0xa64a32, i % 2 ? .82 : 1.05)); }
  bar(b, G.f, -.25, G.L + .25, 2.93, 3.05, -.1, .74, shade(RED, .8), 0); b.pushQuad(0, G.f(-.25, 2.93, -.1), G.f(G.L + .25, 2.93, -.1), G.f(G.L + .25, 2.93, .74), G.f(-.25, 2.93, .74), 0x4a2b24);
  const g0 = G.f(0, 0, 0), g1 = G.f(G.L, 0, 0); flat(b, [[g0[0], g0[2]], [g1[0], g1[2]], at(u0), P.c], 3.6, 0x8c857a);

  // East wall, rear with the flue, cut corner.
  wall(b, east.f, 0, east.L, 0, HIGH, stack([4, 11], upper, red), cement);
  wall(b, rear.f, 0, rear.L, 0, HIGH, [...stack([2.1, 5, 8.4], upper, { ...red, h: 1.75 }), ...row([.6, 1.2], { ...red, w: .34, h: .5, y: 8.8, cols: 1, rows: 1, meet: 0 })], cement);
  wall(b, cut.f, 0, cut.L, 0, HIGH, [], cement); wall(b, chamfer.f, 0, chamfer.L, 0, HIGH, stack([chamfer.L / 2], upper, { ...red, h: 1.75 }), cement);
  for (const [s, U, W] of [[rear, [2.1, 5, 8.4], .95], [chamfer, [chamfer.L / 2], .95]]) for (const u of U) for (const y of upper) pointedBorder(b, s.f, { u, y, w: W, h: 1.75 }, RED, { peak: 0, t: .1, out: .04 });
  bar(b, rear.f, 3.1, 3.75, 1.4, HIGH + 2.4, 0, .38, shade(CEMENT, .92));
  courses(b, between(P.h, P.c).f, 0, between(P.h, P.c).L, LOW, HIGH, cement); // party wall above the terrace
  for (const s of [F, east, rear, cut, chamfer]) bar(b, s.f, 0, s.L, -3, .1, 0, .05, 0x7c756a);
  const plan = [P.c, P.d, P.e, P.f, P.g, P.h], sheet = [];
  plan.forEach((p, i) => {
    const q = plan[(i + 1) % 6], s = between(p, q), m = Math.max(1, Math.round(s.L / 1.2));
    for (let j = 0; j < m; j++) { const [u, v] = [s.L * j / m, s.L * (j + 1) / m], T = t => roofY([p[0] + (q[0] - p[0]) * t / s.L, p[1] + (q[1] - p[1]) * t / s.L]); b.pushQuad(0, s.f(u, HIGH, .06), s.f(v, HIGH, .06), s.f(v, T(v), .06), s.f(u, T(u), .06), shade(SHEET, j % 2 ? .93 : 1.04)); }
    sheet.push([p[0], roofY(p), p[1]]);
  });
  // Dark roof in one plane with seams running up to the back.
  for (let i = 1; i < 5; i++) b.pushTri(0, sheet[0], sheet[i], sheet[i + 1], 0x4d4543);
  for (let u = .4; u < F.L; u += .8) { const f = F.f(u, 0, -.1), g = F.f(u, 0, -13.4 + Math.abs(u - 5) * .25), y = p => roofY([p[0], p[2]]) + .03; addStrut(b, [f[0], y(f), f[2]], [g[0], y(g), g[2]], .035, 0x5f5653); }
  bar(b, F.f, -.05, F.L + .1, HIGH - .06, HIGH + .16, -.05, .16, 0x5b504b);
}
// Service pipes in the inner corner of the back, planted bed at the foot of the plastered front.
{ const r = between(P.h, P.i); addStrut(b, r.f(.25, .2, .12), r.f(.25, LOW, .12), .07, 0xc8c8c2); addStrut(b, r.f(.5, .2, .12), r.f(.5, LOW, .12), .05, 0xb5b5ae); }
{ const f = between(P.c, P.d).f; for (const [u, r] of [[5.8, .5], [6.4, .4], [8.8, .55]]) { const [x, , z] = f(u, 0, .75); shrub(b, x, z, r, 0, 0x55703a, Math.round(u * 10)); } }

const MAP = -.44;
await publish(k, {
  id: 'busan-baekje-hospital', town: 'busan', record: '79-0006470000000-21', name: '부산 구 백제병원', en: 'Former Baekje Hospital, Busan',
  ...anchor([35.116353, 129.039152], MAP, [0, 0], MAP),
  footprint: [[-13.8, 12.5], [-3.3, 12.5], [-2.2, 10.6], [3, 11.6], [5.5, 11.6], [11, -3.5], [0, -8.1], [-5.2, -9.1], [-11.9, 1.4], [-13.9, 1.6]],
  coll: [{ pts: [P.a, P.b, P.c, P.h, P.i, P.j], h: 11.6 }, { pts: [P.c, P.d, P.e, P.f, P.h], h: 14 }, { pts: [[-3.45, 9.4], [-1.9, 9.95], [.75, 11], [1.3, 9.7], [-3.4, 7.8]], h: 7 }],
  documented: 'First modern private general hospital of Busan: two buildings finished in February and December 1927 and joined into one. The crooked plan follows the mapped outline, the brick building with corner room and terrace, the ochre block with its bay, pointed window heads and cement rear follow the photographs.',
  estimated: 'heights, the wall towards the eastern neighbour, the exact place of the windows at the back. The low shops built against the western side, signs and the interior with its timber stairs are left out.',
});
