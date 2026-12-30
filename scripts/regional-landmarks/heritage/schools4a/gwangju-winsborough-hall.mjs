// Winsborough Hall of the former Speer Girls' School, Gwangju (1927): two storeys of red brick under a cluster of blue hipped roofs with
// small dormers, wide white windows above and brown ones below, and a gabled porch on two Tuscan columns.
import { addBox, addPolyFrustum, addStrut, bar, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { letters } from '../../../lib/modern-kit.mjs';
import { rockEdge } from '../civic-west/parts-yard.mjs';
import { cloudPine, shrub } from '../modern-east/parts-yard.mjs';
import { raking } from '../modern-west/parts-walls.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { gable, hip } from '../schools-west/parts-roofs.mjs';
import { kitOf, placeAt, publish, start } from '../schools-west/parts-site.mjs';
import { banded, slab, spread } from '../schools-west/parts-walls.mjs';
import { casings } from '../schools3/parts-fieldstone.mjs';
import { trims } from '../schools3/parts-masonry.mjs';
import { cheek } from './parts-bays.mjs';
import { tuscan } from './parts-classic.mjs';
import { dormer } from './parts-dormers.mjs';

const b = start(1927), k = kitOf(b), BRICK = 0x96453a, RED = 0xa03a35, STONE = 0xb3aca0, WHITE = 0xe9e8e2, BLUE = 0x6fa6da, BROWN = 0x4b3a33, GREY = 0x59605f, DEEP = -5;
const X = 20.4, C = 11.45, Z = 9.9, FRONT = 10.4, BACK = -7.5, F1 = 1.2, EAVE = 8.7, WING = 7.6, REAR = -16.7, LOW = 5;
const brick = { hex: BRICK, row: .7, run: 7, amount: .07 }, white = { frame: WHITE, rows: 2, lit: .2, depth: .16 }, brown = { frame: BROWN, rows: 1, meet: .52, lit: .15, depth: .2 };
const high = (u, w, cols) => ({ u, y: 5.75, w, h: 2.15, cols, ...white }), ground = (u, w, cols) => ({ u, y: 1.95, w, h: 2.2, cols, ...brown });

// One wall with its openings, stone lintels and sills, a stone ledge at the floor and a brick base with cellar lights.
// U: [centre, width, lights, only] with only = 1 for a window on the upper floor alone.
function face(f, u0, u1, U, { cellar = [], casing = true } = {}) {
  const up = U.map(([u, w, n]) => high(u, w, n)), down = U.filter(o => !o[3]).map(([u, w, n]) => ground(u, w, Math.max(1, n - 1)));
  banded(b, f, u0, u1, F1, EAVE - .25, [...down, ...up], brick); trims(b, f, down, STONE, { lintel: .3, sill: .2, lap: .12 }); trims(b, f, up, STONE, { lintel: 0, sill: .2, lap: .1 });
  if (casing) casings(b, f, up, WHITE, { t: .09, d: -.02, sill: 0, split: 0 });
  slab(b, f, u0, u1, DEEP, F1 - .16, .06, shade(BRICK, .82)); slab(b, f, u0, u1, F1 - .16, F1, .12, STONE);
  for (const u of cellar) { panel(b, f, u - .5, u + .5, .25, .8, .075, 0x24282a); for (const v of [-.25, 0, .25]) panel(b, f, u + v - .015, u + v + .015, .25, .8, .09, 0x8b8a84); }
}
const front = wallFrame('front', Z), mid = wallFrame('front', FRONT), rear = wallFrame('back', -BACK);
const three = [[-3.1, 1.75, 3], [0, 2.75, 4], [3.1, 1.75, 3]], pavilion = s => three.map(([u, w, n]) => [s * 16.1 + u, w, n]);
face(front, -X, -C, pavilion(-1), { cellar: [-17.8, -14.4] }); face(front, C, X, pavilion(1), { cellar: [14.4, 17.8] });
const centre = [[9.7, 2.2, 3], [6.5, 2.1, 3], [4.05, 1.05, 2]].flatMap(([u, w, n]) => [[-u, w, n], [u, w, n]]);
face(mid, -C, C, [...centre, [-1.95, 1.05, 2, 1], [0, .75, 1, 1], [1.95, 1.05, 2, 1]], { cellar: [-8.2, 8.2] });
for (const s of [-1, 1]) { cheek(b, s * C, Z, FRONT, DEEP, EAVE - .25, s, BRICK); for (const [f, u] of [[mid, C - .25], [mid, 8.1], [front, 14.6], [rear, 14.6]]) downpipe(b, f, s * u, -.2, EAVE - .4, GREY); }

// Rear: three windows on each pavilion and one more beside the low wing, plain brick above its roof.
face(rear, -X, -WING, [...pavilion(-1), [-9.9, 1.75, 3]], { casing: false }); face(rear, WING, X, [...pavilion(1), [9.9, 1.75, 3]], { casing: false });
banded(b, rear, -WING, WING, LOW, EAVE - .25, [], brick);
// Right-hand end as the front; left-hand end painted red, with narrow lights and a door behind the concrete frame that props it.
face(wallFrame('right', X), -Z, -BACK, [-7.1, -3, 1.2, 5.4].map(u => [u, 1.75, 3]), { casing: false });
{
  const f = wallFrame('left', X), U = spread(BACK, Z, 5), lane = [BACK + .7, -2, 4.4, Z - .7], up = U.map(u => high(u, .8, 1)), down = [U[0], U[4]].map(u => ground(u, .95, 1)), P = (u0, u1, y0, y1) => b.pushQuad(0, f(u1, y0, 1.15), f(u0, y0, 1.15), f(u0, y1, 1.15), f(u1, y1, 1.15), shade(WHITE, .8));
  banded(b, f, BACK, Z, F1, EAVE - .25, [...up, ...down, { u: U[2], y: F1, w: 1.3, h: 2.5, kind: 'door', leaves: 2, glass: .4, hex: 0x4a3a35, lit: .6 }], { ...brick, hex: RED });
  trims(b, f, up, WHITE, { lintel: 0, sill: .16 }); trims(b, f, down, STONE, { lintel: .25, sill: .16 }); slab(b, f, BACK, Z, DEEP, F1, .06, shade(RED, .85));
  bar(b, f, BACK + .3, Z - .3, 4.45, 5, 1.2, 1.55, WHITE); P(BACK + .3, Z - .3, 4.45, 5);
  for (const u of lane) { bar(b, f, u - .4, u + .4, DEEP, 7.9, 1.15, 1.6, WHITE); P(u - .4, u + .4, DEEP, 7.9); bar(b, f, u - .2, u + .2, 4.5, 4.9, 0, 1.2, WHITE); addStrut(b, f(u, 7.3, 1.2), f(u, 8.2, .02), .07, 0xc9ccca); }
  addBox(b, -X - 1.1, -X, DEEP, F1 - .02, .4, 2, STONE); steps(b, { u: 1.2, w: 1.6, edge: -X - 1.1, y0: 0, y1: F1 - .02, n: 5, tread: .28, dir: 'x-', hex: STONE, cheek: false });
}

// Rear wing of one storey, small windows between a stone base and stone lintels.
for (const [f, u0, u1, n] of [[wallFrame('back', -REAR), -WING, WING, 5], [wallFrame('right', WING), -BACK, -REAR, 4], [wallFrame('left', WING), REAR, BACK, 4]]) {
  const O = spread(u0, u1, n).map(u => ({ u, y: 2.1, w: 1.15, h: 1.35, cols: 2, ...brown })); banded(b, f, u0, u1, .9, LOW, O, brick); trims(b, f, O, STONE, { lintel: .24, sill: .16 }); slab(b, f, u0, u1, DEEP, .9, .07, STONE);
}

// Roofs: steep hips over the pavilions, a lower ridge between them, the hip of the middle in front, one more over the wing.
const metal = { hex: BLUE, step: 1.45, rib: .045, amount: .03 }, over = .75, hipped = { ...metal, over, fascia: .26, fasciaHex: GREY, ridgeR: .09 }, pitch = 5.1 / (8 + over), rise = r => (r + over) * pitch, flatter = .82;
for (const s of [-1, 1]) hip(b, s < 0 ? -X : X - 16, s < 0 ? 16 - X : X, BACK, Z, EAVE, rise(8), hipped);
gable(b, -12, 12, -2, 5.5, EAVE + over * pitch, EAVE + 3.7, { ...metal, over, end: 0, edge: GREY });
hip(b, -C, C, FRONT - 11.4, FRONT, EAVE, rise(5.7), hipped);
hip(b, -WING, WING, REAR, BACK + 6, LOW, rise(WING) * flatter, hipped);
const peep = (f, u, up, k = pitch, eave = EAVE) => dormer(b, f, u, eave + up, over - up / k, 1.35, .82, k, { roof: BLUE, rise: .5, over: .28 });
for (const s of [-1, 1]) { const side = s > 0 ? 'right' : 'left'; peep(front, s * 14.1, 1.5); peep(mid, s * 5.7, 1.6); peep(rear, s * 13.4, 1.5); peep(wallFrame(side, X), -s * 1.2, 1.5); peep(wallFrame(side, WING), s * 11.6, 1.2, pitch * flatter, LOW); }
peep(wallFrame('back', -REAR), 0, 1.2, pitch * flatter, LOW);

// Porch: brick piers and two granite columns under a lettered lintel, a brick gable with white raking boards broken at the foot.
{
  const D = FRONT + 2.15, H = 4.55, f = wallFrame('front', D), w = 2.45, GRANITE = 0xc6c1b6;
  addBox(b, -w, w, DEEP, F1, FRONT, D + .35, STONE);
  for (const s of [-1, 1]) {
    addBox(b, s > 0 ? w - .55 : -w, s > 0 ? w : -w + .55, F1, H, FRONT, D - .1, RED); tuscan(b, s * 1.52, D - .3, F1, H - .45, .235, GRANITE, { sides: 12 });
    bar(b, f, s > 0 ? w - .35 : -w - .75, s > 0 ? w + .75 : -w + .35, H - .02, H + .26, -.1, .5, WHITE);
    bar(b, wallFrame(s > 0 ? 'right' : 'left', w), s > 0 ? -D : FRONT, s > 0 ? -FRONT : D, H - .02, H + .26, 0, .7, WHITE);
    // Sloping granite cheeks of the steps.
    const [l, r] = s > 0 ? [2.05, 2.4] : [-2.4, -2.05], P = (x, t, y) => [x, y, D + .35 + t * 1.75], top = F1 + .18;
    b.pushQuad(0, P(l, 1, .3), P(r, 1, .3), P(r, 0, top), P(l, 0, top), shade(STONE, 1.12)); b.pushQuad(0, P(l, 1, -3), P(r, 1, -3), P(r, 1, .3), P(l, 1, .3), STONE);
    b.pushQuad(0, P(r, 1, -3), P(r, 0, -3), P(r, 0, top), P(r, 1, .3), STONE); b.pushQuad(0, P(l, 0, -3), P(l, 1, -3), P(l, 1, .3), P(l, 0, top), STONE);
  }
  steps(b, { u: 0, w: 4.1, edge: D + .35, y0: 0, y1: F1, n: 6, tread: .29, hex: 0xbdb7aa, cheek: false, base: -2.5 });
  bar(b, f, -w + .15, w - .15, H - .45, H - .02, -.5, .04, GRANITE); letters(b, 'WINSBOROUGH HALL', { x: 0, y: H - .35, z: D + .045, h: .23, hex: '#8f897d', depth: .012, weight: .14, track: .2 });
  b.pushTri(0, f(-w - .3, H + .26, 0), f(w + .3, H + .26, 0), f(0, H + 1.55, 0), RED); raking(b, f, [[-w - .75, H + .28], [0, H + 1.72], [w + .75, H + .28]], WHITE, { layers: [[-.3, 0, .52], [-.44, -.3, .4]], back: 0 });
  gable(b, FRONT - 1.2, D, 0, w + .1, H + .69, H + 1.84, { axis: 'z', hex: BLUE, step: 1.1, rib: .04, over: .85, end: .6, thick: .08, edge: WHITE, under: WHITE });
  b.pushQuad(0, [-w, H - .03, FRONT], [w, H - .03, FRONT], [w, H - .03, D], [-w, H - .03, D], shade(WHITE, .9));
  // Doorway: white frame with side lights and a transom, the two leaves standing open.
  bar(b, mid, -1.75, 1.75, F1, 4.3, 0, .07, WHITE); panel(b, mid, -.95, .95, F1, 3.3, .08, 0x2a2523); for (const u of [-1.33, 1.33]) panel(b, mid, u - .2, u + .2, 2.3, 4.05, .08, 0x46545c, 1);
  for (let i = 0; i < 4; i++) panel(b, mid, -.92 + i * .47, -.92 + i * .47 + .42, 3.5, 4.05, .08, 0xc9b98f, 2);
  for (const s of [-1, 1]) {
    addBox(b, s, s * 1.04, F1 + .03, 3.28, FRONT + .08, FRONT + 1, WHITE);
    const leaf = wallFrame(s > 0 ? 'left' : 'right', -.99), a = s > 0 ? FRONT + .18 : -FRONT - .9; for (let i = 0; i < 4; i++) panel(b, leaf, a, a + .72, F1 + .2 + i * .5, F1 + .6 + i * .5, 0, shade(WHITE, .86));
  }
  addPolyFrustum(b, { cx: w + .32, cz: D - .1, y0: 3.75, y1: 4, r0: .19, r1: .09, sides: 10, hex: 0x5d5a4c, capBot: true }); addStrut(b, [w + .32, 4, D - .1], [w + .32, H, D - .1], .015, 0x3a3a38);
}
// Garden: brick path between stones, layered pines, clipped azaleas.
addBox(b, -1.5, 1.5, -3, .06, FRONT + 4.2, 20.5, 0x9c5a48); for (let z = 15; z < 20.4; z += .9) b.pushQuad(0, [-1.5, .066, z + .04], [1.5, .066, z + .04], [1.5, .066, z], [-1.5, .066, z], 0x6b4036);
for (const s of [-1, 1]) rockEdge(b, [[s * 1.8, 15], [s * 1.8, 20.5]], { h: .3, size: .9, seed: 5 + s });
cloudPine(k, 8.6, 15.4, 5.2, { seed: 4 }); cloudPine(k, -9, 15.2, 4.1, { seed: 9 });
for (const [x, z, r] of [[-3.6, 11.5, .8], [3.7, 11.5, .9], [-6.8, 11.4, .6], [7.2, 11.4, .7], [-4.2, 17.5, 1], [4.4, 18, 1.1], [-13.5, 13, .8], [14.6, 13.4, .9]]) shrub(k, x, z, r, { h: r * .75, hex: '#5a6f3a', seed: Math.round(x + 30), sub: 0 });

await publish(b, {
  id: 'gwangju-winsborough-hall', record: '79-0003700000000-24', name: '광주 구 수피아여학교 윈스브로우 홀', en: 'Winsborough Hall of the Former Speer Girls\' School, Gwangju', gu: '광주 남구', enGu: 'Nam-gu, Gwangju',
  ...placeAt([35.13609, 126.90946], Math.PI - 1.1756, [-1.2, 0]), yOff: .5,
  footprint: [[-X - 2, BACK - 1], [-WING - 1.4, BACK - 1], [-WING - 1.4, REAR - .9], [WING + 1, REAR - .9], [WING + 1, BACK - 1], [X + 1.2, BACK - 1], [X + 1.2, Z + .8], [C + .8, FRONT + .8], [3.2, FRONT + .8], [3.2, 14.8], [-3.2, 14.8], [-3.2, FRONT + .8], [-X - 2, Z + .8]],
  coll: [[-X, X, BACK, Z, EAVE], [-C, C, Z, FRONT, EAVE], [-WING, WING, REAR, BACK, LOW], [-X - 1.6, -X - 1.1, BACK + .3, Z - .3, 7.9], [-2.45, 2.45, FRONT, 12.9, F1], ...[.9, .6, .3].map((y, i) => [-2.05, 2.05, 12.9 + i * .58, 13.48 + i * .58, y]), [-1.5, 1.5, 14.6, 20.5, .06]],
  documented: 'Built in 1927 by the missionary M. L. Swinehart from a birthday gift of Mrs. Winsborough; symmetrical, with rooms on both sides of a corridor, a small projecting porch at the entrance whose triangular gable rests on round Tuscan columns, two storeys and a cellar.',
  estimated: 'heights, the east side as the front, the right-hand end and parts of the rear, planting. The mapped outline (864 m2) is smaller than the building area in the record (1,040 m2) and is followed here; the brick shed beside the rear wing is left out.',
});
