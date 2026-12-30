// Aeyang hospital, Yeosu (1926): two storeys of coursed granite under one long gable of orange-red sheet, a low wing at the back on higher
// ground, and before the whole front a later screen of glass, reached by broad steps between brick planters.
import { addBox, bar, jitter } from '../../../lib/honam-kit.mjs';
import { boulders } from '../churches-west/parts-stone.mjs';
import { board } from '../churches-east/parts-yard.mjs';
import { yardWall } from '../houses4/parts-roofs.mjs';
import { casing, climb, fourWalls } from '../houses4/parts-mission.mjs';
import { anchor, start } from '../houses4/parts-site.mjs';
import { COVER, gable } from '../modern-east/parts-roofs.mjs';
import { shrub } from '../modern-east/parts-yard.mjs';
import { downpipe } from '../modern-west/parts-yard.mjs';
import { STEEL, between, glassBay } from '../schools-east/parts-modern.mjs';
import { rockWall } from '../schools-east/parts-stone.mjs';
import { forkedTree } from '../schools3/parts-verandah.mjs';
import { publish } from '../stations/parts-site.mjs';
import { hedge } from './parts-grounds.mjs';
import { bendYard } from './parts-slope.mjs';

const k = start(1926), b = k.b, X = 14.6, ZB = -6.4, ZF = 5, GL = 6.4, FLOOR = .25, BELT = 3.25, TOP = 6.15, PITCH = .5, M = (ZB + ZF) / 2, HALF = (ZF - ZB) / 2, PEAK = TOP + PITCH * HALF, coll = [];
const STONE = 0xa4997f, WHITE = 0xe8eae8, RED = { ...COVER.tin, step: .5, rows: 2, round: .5, lo: '#b5432a', hi: '#d05a38', ridge: '#b23f26', under: '#d9d6cc', edge: '#c24a2c', rw: .26, rh: .16 };
const rock = { hex: STONE, row: .47, len: 1.15, tint: .16, warm: 0xa89a80, amount: .14, rough: .04 };
const win = { w: .95, h: 1.7, frame: WHITE, cols: 1, rows: 1, depth: .18, lit: .3 }, up = { ...win, y: BELT + .75 }, low = { ...win, y: FLOOR + .8, h: 1.6 };
const five = [1.6, 3.65, 5.7, 7.75, 9.8], wing = { x0: -1.4, x1: 4.9, z0: -17, floor: 2.65, top: 5.3 };

/** Stone wall with its white windows: a cross rail low in each, long lintels and sills. */
function granite(f, u0, u1, y0, y1, list, opt = {}) {
  rockWall(b, f, u0, u1, y0, y1, list, { ...rock, ...opt }); casing(b, f, list, WHITE, { d: -.12, t: .08, meet: false });
  for (const o of list) { const a = o.u - o.w / 2, c = o.u + o.w / 2, y = o.y + o.h * .36; bar(b, f, a, c, y - .04, y + .04, -.17, -.09, WHITE); bar(b, f, a - .12, c + .12, o.y - .15, o.y, -.05, .07, jitter(b, 0xa59d8d, .05)); bar(b, f, a - .2, c + .2, o.y + o.h, o.y + o.h + .28, -.05, .035, jitter(b, 0xa09888, .05)); }
}

// ---- main block: five windows wide at the gables, a louvre under each ridge ----
fourWalls([-X, X, ZB, ZF], {
  left: five.map(x => ({ ...up, x })).concat([1.6, 3.65, 8.3, 9.9].map(x => ({ ...low, x }))), right: five.flatMap(x => [{ ...up, x }, { ...low, x }]),
  back: [1.5, 3.8, 6.1, 8.3, 17.6, 19.9, 22.2, 24.5, 27.2].map(x => ({ ...up, x })),
}, (f, u0, u1, list, name) => {
  if (name === 'front') return; // behind the glass
  granite(f, u0, u1, -1.4, TOP, list); bar(b, f, u0, u1, -4.4, -1.4, -.2, .02, 0x8a8375); bar(b, f, u0 - .05, u1 + .05, BELT, BELT + .14, 0, .06, 0xa8a090);
  if (name === 'back') { for (const u of [u0 + .3, u1 - .3]) downpipe(b, f, u, 0, TOP - .15, 0xd8d8d2); return; }
  const g = k.at(name === 'left' ? -X : X, M, name === 'left' ? -Math.PI / 2 : Math.PI / 2), h = (u, y, d) => g.w([u, y, d]);
  rockWall(b, h, -HALF, HALF, TOP, PEAK, [], { ...rock, limit: y => { const w = HALF * Math.max(0, 1 - (y - TOP) / (PEAK - TOP)); return [-w, w]; } });
  g.box(-.62, .62, TOP + .45, TOP + 1.95, 0, .08, '#e4e6e3', { skip: 'n' }); for (let i = 0; i < 9; i++) g.box(-.52, .52, TOP + .56 + i * .145, TOP + .64 + i * .145, .08, .12, '#c9cdca', { skip: 'new' });
  g.beam([0, PEAK + .02, .3], [-HALF - .25, TOP - .1, .3], .1, .26, '#e6e4dc', { ends: 'q' }); g.beam([0, PEAK + .02, .3], [HALF + .25, TOP - .1, .3], .1, .26, '#e6e4dc', { ends: 'q' });
});
gable(k.at(0, M), { X, Z: HALF, top: TOP, pitch: PITCH, over: .32, end: .42, cover: RED, board: '#c24a2c' });
for (const s of [-1, 1]) { k.cyl(s * (X + .3), M, PEAK + .2, PEAK + .5, .13, .11, 6, '#b23f26'); k.cyl(s * (X + .3), M, PEAK + .5, PEAK + .68, .16, .02, 6, '#b23f26'); }
// Glazed lobby before the west door, tinted green, on a low step.
{
  const f = k.at(-X, ZB + 6.05, -Math.PI / 2), w = 1.05, d = 1.3, y = FLOOR - .05, h = 2.35, T = '#4f7f78';
  f.box(-w - .1, w + .1, -3.6, y, 0, d + .15, '#aaa59a', { skip: 'n' });
  for (const [g, a, c] of [[f.at(0, d), -w, w], [f.at(w, d / 2, Math.PI / 2), -d / 2, d / 2], [f.at(-w, d / 2, -Math.PI / 2), -d / 2, d / 2]]) {
    g.poly([[a, y, 0], [c, y, 0], [c, y + h, 0], [a, y + h, 0]], T, 1); for (const u of c > w - .01 ? [a, a + .55, c - .55, c] : [a, c]) g.box(u - .04, u + .04, y, y + h, 0, .05, '#eef0ee', { skip: 'nbt' }); g.box(a, c, y + 1.95, y + 2.02, 0, .05, '#eef0ee', { skip: 'new' });
  }
  f.box(-w - .1, w + .1, y + h, y + h + .14, 0, d + .1, '#eef0ee', { skip: 'n' }); f.box(-.14, .14, y + h - .1, y + h - .01, .5, .78, '#f3e7c6', { bucket: 2, skip: 't' }); coll.push([-X - d - .15, -X, ZB + 4.9, ZB + 7.2, y]);
  k.box(-X - 5.4, -X - d - .15, -3.6, .04, ZB + 4.4, ZB + 7.4, '#a58478', { amt: .03 }); coll.push([-X - 5.4, -X - d - .15, ZB + 4.4, ZB + 7.4, .04]);
}

// ---- rear wing, one storey, its ridge running back from the main roof; the white piece with three windows in the angle ----
{
  const { x0, x1, z0, floor, top } = wing, y = floor + .95, small = { ...win, y, h: 1.15 };
  fourWalls([x0, x1, z0, ZB], { right: [2, 4.6, 7.6].map(x => ({ ...small, x })), back: [1.7, 4.6].map(x => ({ ...small, x })), left: [1.6, 4.2].map(x => ({ ...small, x })) }, (f, u0, u1, list, name) => { if (name !== 'front') { granite(f, u0, u1, .6, top, list); bar(b, f, u0, u1, -4, .6, -.2, .02, 0x8a8375); } });
  const m = (x0 + x1) / 2, w = (x1 - x0) / 2, deep = 4, L = (ZB + deep - z0) / 2, peak = top + .42 * w, g = k.at(m, z0, Math.PI);
  gable(k.at(m, (z0 + ZB + deep) / 2, Math.PI / 2), { X: L, Z: w, top, pitch: .42, over: .3, end: .3, cover: RED, board: '#c24a2c' });
  rockWall(b, (u, v, d) => g.w([u, v, d]), -w, w, top, peak, [], { ...rock, limit: v => { const q = w * Math.max(0, 1 - (v - top) / (peak - top)); return [-q, q]; } });
  const e = x0 - 1.7, f = k.at(e, ZB - 2.4, -Math.PI / 2); k.box(e, x0, -4, top - .72, ZB - 4.8, ZB, '#e9eae7', { skip: 'es' }); k.poly([[e - .3, top - .72, ZB - 5], [e - .3, top - .72, ZB], [x0, top + .02, ZB], [x0, top + .02, ZB - 5]], '#c9502f');
  for (const u of [-1.5, 0, 1.5]) { f.box(u - .55, u + .55, y - .06, y + 1.2, 0, .06, '#f1f2f0', { skip: 'n' }); f.poly([[u - .47, y, .065], [u + .47, y, .065], [u + .47, y + 1.13, .065], [u - .47, y + 1.13, .065]], '#46545c', 1); f.box(u - .47, u + .47, y + .4, y + .46, .06, .1, '#f1f2f0', { skip: 'new' }); }
  coll.push([x0, x1, z0, ZB, 6], [e, x0, ZB - 4.8, ZB, top - .4]);
}

// ---- glass screen: fourteen bays in four rows, returns at both ends, flat top with a thin rail, dark doorway in the middle ----
{
  const y0 = FLOOR + .05, y1 = 5.8, { L, f } = between([-X, GL], [X, GL]), c = L / 2 - 1.5, door = 1.2;
  for (const [a, e] of [[0, c - door], [c + door, L]]) glassBay(b, (u, y, d) => f(u + a, y, d), e - a, y0, y1, { cols: Math.round((e - a) / 2.05), rows: 4, lit: .1, vent: 0 });
  glassBay(b, (u, y, d) => f(u + c - door, y, d), door * 2, y0 + 2.75, y1, { cols: 1, rows: 2, lit: 0, vent: 0 });
  for (const [p, q] of [[[-X, ZF - .1], [-X, GL]], [[X, GL], [X, ZF - .1]]]) { const s = between(p, q); glassBay(b, s.f, s.L, y0, y1, { cols: 1, rows: 4, lit: 0, vent: 0 }); }
  const x = c - L / 2, g = k.at(x, GL); g.box(-door, door, y0, y0 + 2.75, -.9, -.86, '#1f2426', { skip: 'newtb' }); g.poly([[-door, y0 + 2.75, -.9], [door, y0 + 2.75, -.9], [door, y0 + 2.75, 0], [-door, y0 + 2.75, 0]].reverse(), '#5a5f60');
  for (const s of [-1, 1]) { g.box(Math.min(s * door, s * door - s * .08), Math.max(s * door, s * door - s * .08), y0, y0 + 2.75, -.9, .1, '#7d8384', { skip: 'nb' }); g.poly([[s * .55 - .48, y0 + .1, -.84], [s * .55 + .48, y0 + .1, -.84], [s * .55 + .48, y0 + 2.2, -.84], [s * .55 - .48, y0 + 2.2, -.84]], '#8d8f7c', 2); }
  k.box(-X - .06, X + .06, y1, y1 + .12, ZF - .3, GL + .12, '#c3c8c9', { skip: 'b' }); bar(b, f, 0, L, y1 + .5, y1 + .55, 0, .05, STEEL); for (let i = 0; i <= 14; i++) bar(b, f, L * i / 14 - .025, L * i / 14 + .025, y1 + .1, y1 + .52, 0, .05, STEEL);
  k.box(-X - .1, X + .1, -4.2, y0, ZF - .5, GL + .16, '#a9a69c', { skip: 'nb' });

  // Paved strip, then thirteen broad steps of ochre tiles; planters of dark brick with pale caps step down beside them.
  const z0 = GL + 2.2, end = -1.1, n = 13, tread = .62, w = 4.4, BRICK = '#7b4a42'; k.box(x - 5.2, x + 5.2, -4.2, FLOOR - .06, GL + .16, z0, '#a79a86', { amt: .02, skip: 'bn' }); coll.push([x - 5.2, x + 5.2, GL, z0, FLOOR - .06]);
  climb(b, coll, x, z0, w, FLOOR - .06, end, { n, tread, hex: '#b7935f', dark: '#8d6c45' });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const a = z0 + i * n * tread / 4, h = FLOOR + .3 - i * (FLOOR - .06 - end) / 4, u = x + s * (w / 2 + .42); addBox(b, u - .42, u + .42, -4.2, h, a, a + n * tread / 4 + .02, jitter(b, 0x7b4a42, .06)); addBox(b, u - .46, u + .46, h, h + .07, a - .02, a + n * tread / 4 + .04, 0xb9a58d);
    for (const v of [.55, 1.45]) shrub(k, u, a + v, .4, { y: h + .02, hex: v > 1 ? '#4d7434' : '#5d8440', seed: i * 3 + s + 7 });
    coll.push([u - .42, u + .42, a, a + n * tread / 4, h]);
  }
  for (const s of [-1, 1]) { const e = z0 + n * tread - .3; yardWall(k, s < 0 ? [x - 5.9, e] : [x + 3, e], s < 0 ? [x - 3, e] : [x + 5.4, e], end + .75, { t: .4, hex: BRICK, block: .5, capHex: '#b9a58d' }); }
  for (const [u, v, r] of [[-3.9, 2, .8], [-4.6, 4.2, 1], [-3.8, 6.2, .75], [3.8, 2.4, .7], [4.4, 4.6, .85], [-6.2, 3.2, .7]]) shrub(k, x + u, z0 + v, r, { y: -.15 - v * .13, hex: ['#4d7434', '#6e9440', '#587a39'][(r * 20 | 0) % 3], seed: v * 9 | 0 });
  hedge(k, [-X + .6, GL + 1.1], [x - 5.4, GL + 1.1], -.15, .6, .6); hedge(k, [x + 5.4, GL + 1.1], [X - .6, GL + 1.1], -.15, .6, .6);
  addBox(b, x - 5.4, x - 4.4, end - 2, end + 1.75, z0 + 8.6, z0 + 8.95, 0x9a8a76); k.box(x - 5.2, x - 4.6, end + .75, end + 1.45, z0 + 8.95, z0 + 8.98, '#4f6a60', { skip: 'n' }); // memorial stone with its plate
}

// ---- lawn on the west: two old trees, a brick pier at the path ----
forkedTree(b, -18.6, .3, -9.4, [[.2, 1.7, 7.4], [2.2, 1.9, 8.2], [4.2, 1.6, 7]], { r: .3, crown: 1.6, leaf: 0x7c8f45, seed: 6 }); forkedTree(b, -17.4, -.1, -4.6, [[1, 1.5, 6.4], [3.4, 1.6, 6.9]], { r: .24, crown: 1.5, leaf: 0x6f8a3f, seed: 8 });
for (const x of [-16.4, -18]) k.box(x - .3, x + .3, -3.6, .85, ZB + 3.6, ZB + 4.2, '#a2603f'); boulders(b, [[-16.2, -3.2], [-20, -2.6]], -.4, .3, { size: .5 }); board(k, -17.5, 6.6, -.1, .2);

coll.push([-X, X, ZB, GL, TOP + 1.2]);
const entry = await publish(k, {
  id: 'yeosu-aeyang-hospital', name: '여수 애양병원', en: 'Aeyang Hospital, Yeosu', gu: '여수', enGu: 'Yeosu', code: '79/0000330000000/36',
  ...anchor([34.840539, 127.629522], 0, [3, 1.75], .0345), town: false,
  yard: { level: 25.7, outline: [[-19, -18], [15.5, -18], [15.5, 9], [6, 18.5], [-9, 18.5], [-19, 9]], edge: 1, reach: 13 },
  footprint: [[-15.2, -7], [-2.8, -7], [-2.8, -17.6], [5.4, -17.6], [5.4, -7], [15.2, -7], [15.2, 7], [3.6, 9], [1, 17.6], [-7.4, 17.6], [-9, 9], [-15.2, 7]], coll,
  documented: 'stone hospital building of two storeys, 1926, 416.6 m2 of floor. The gable of coursed granite with its rows of white windows, louvre and glazed lobby, the red sheet roofs, the low wing on the higher ground behind with its white piece in the angle, the later glass screen before the whole front and the ochre steps between brick planters follow the two photographs of the record.',
  estimated: 'the regional map gives place, heading and outline (445 m2, larger than the listed building, so later parts are included). That the photographed gable is the west one is read from the wing, which the map shows on the north. Heights, the east end, the windows of the back and the shift of the doorway towards the west, which keeps the steps clear of the next mapped building, are assumptions. The ground is shaped after the photographs, higher behind and falling to the steps in front. The reflections in the glass are left out.',
});
bendYard(entry, (x, z, h) => (z < -4 ? Math.max(h, Math.min(2.6, (-4 - z) * .2)) : z > 8 ? Math.min(h, (8 - z) * .11) : h));
