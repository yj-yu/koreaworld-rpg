// Former Higashi Honganji branch temple, Mokpo (early 1930s): a Japanese main hall built in granite instead of timber, with a very
// high hip-and-gable roof and a stone porch under a curved karahafu gable. Later a church, now an exhibition hall.
import { addBox, addStrut, bar, jitter, panel, shade, steps, wallFrame } from '../../../lib/honam-kit.mjs';
import { yardTree, bargeboard, curvedRoof } from './parts-karahafu.mjs';
import { cornice, courses, plinth, wall } from './parts-walls.mjs';
import { row } from './parts-openings.mjs';
import { japaneseRoof, plate } from './parts-roofs.mjs';
import { downpipe, plaque, shrub } from './parts-yard.mjs';
import { placeOn, publish, start } from './parts-site.mjs';

const b = start(34), STONE = 0xa9a192, TRIM = 0xbab3a4, WOOD = 0x3f2c24, X = 7.3, Z0 = -7.7, Z1 = 5.4, FLOOR = .85, EAVE = 5.1;
const ashlar = { hex: STONE, row: .54, run: 2.6, amount: .05, bond: .03 };
const front = wallFrame('front', Z1), left = wallFrame('left', X), right = wallFrame('right', X), rear = wallFrame('back', -Z0);
const cross = { y: 1.75, w: 1.55, h: 2.45, cols: 2, rows: 3, frame: 0x5b4a3c, depth: .26, lit: .5 };

// Cross window: a granite post and transom in the opening, a flat stone frame around it.
function crossBars(f, { u, y, w, h }) {
  const s = w / 2, t = y + h * .66;
  bar(b, f, u - .09, u + .09, y, y + h, -.24, .03, TRIM); bar(b, f, u - s, u + s, t - .09, t + .09, -.24, .03, TRIM);
  for (const [a, c, e, g] of [[-s - .2, -s, y - .2, y + h + .2], [s, s + .2, y - .2, y + h + .2], [-s, s, y + h, y + h + .2], [-s, s, y - .2, y]]) bar(b, f, u + a, u + c, e, g, 0, .07, TRIM);
}
// Granite wall with corner and bay pilasters and the beams of a timber hall carved as bands.
function hallWall(f, u0, u1, windows, posts, others = []) {
  wall(b, f, u0, u1, FLOOR, EAVE + .2, [...windows, ...others], ashlar);
  windows.forEach(o => crossBars(f, o));
  for (const u of posts) { bar(b, f, u - .24, u + .24, FLOOR, EAVE - .1, 0, .13, jitter(b, TRIM, .04)); bar(b, f, u - .36, u + .36, EAVE - .42, EAVE - .14, 0, .3, TRIM); }
  for (const [y, h, d] of [[1.35, .1, .08], [4.42, .2, .1], [EAVE - .14, .2, .2]]) for (const [p, q] of gaps(u0, u1, y, windows.concat(others))) bar(b, f, p, q, y, y + h, 0, d, TRIM);
}
function gaps(u0, u1, y, holes) {
  const cut = holes.filter(o => o.y < y && o.y + o.h > y).sort((p, q) => p.u - q.u), out = []; let from = u0;
  for (const o of cut) { out.push([from, o.u - o.w / 2]); from = o.u + o.w / 2; }
  return [...out, [from, u1]];
}
const panelDoor = { y: FLOOR + .1, w: 1, h: 2.3, kind: 'door', leaves: 1, hex: WOOD, depth: .24 };
hallWall(front, -X, X, row([-5.85, 5.85], { ...cross, w: 1.45 }), [-X + .24, X - .24]);
// The yard side: two cross windows, a shuttered opening towards the front, a narrow door and window to the rear.
hallWall(left, Z0, Z1, row([-2.6, .4], cross), [Z0 + .24, -4.4, 1.9, Z1 - .24], [{ ...panelDoor, u: -5.2, w: .8 }, { u: 3.6, y: 1.6, w: 1.75, h: 2.2, cols: 4, rows: 3, frame: WOOD, lit: 0 }, { u: -6.7, y: 2.2, w: .6, h: 1.7, cols: 1, rows: 3, frame: 0x5b4a3c }]);
hallWall(right, -Z1, -Z0, row([-3.4, -.4, 2.6, 5.6], cross), [-Z1 + .24, -1.9, 1.1, 4.1, -Z0 - .24]);
hallWall(rear, -X, X, [], [-X + .24, X - .24], row([-6, 6], { y: 2.2, w: .8, h: 1.7, cols: 2, rows: 3 }));
plinth(b, -X, X, Z0, Z1, FLOOR, TRIM);

// ---- main roof: steep, the slopes hollow, small latticed gables ----
const roof = { X: 8.75, Z: 8, cz: (Z0 + Z1) / 2, eave: EAVE + .1, ridge: 11.5, gx: 5.1, zg: 3.75, sag: .5, lift: .38, tile: 0x5a626a, seg: 4, pitch: .72, ridgeH: .62, ridgeW: .42, wood: 0x57463a, soffit: 0x7d7568 };
japaneseRoof(b, roof);
for (const s of [-1, 1]) {
  // Ogre tiles at the ridge ends and at the foot of the descending ridges, a pendant below each gable.
  const x = s * roof.gx, y = roof.ridge;
  addBox(b, x - .16, x + .16, y - .1, y + .98, roof.cz - .42, roof.cz + .42, 0x3f464d); addBox(b, x - .1, x + .1, y + .98, y + 1.2, roof.cz - .16, roof.cz + .16, 0x4a5259);
  for (const k of [-1, 1]) { const z = roof.cz + k * roof.zg; addBox(b, x - .24, x + .24, 7.35, 8.1, z - .2, z + .2, 0x3f464d); }
  const f = wallFrame(s > 0 ? 'right' : 'left', roof.gx - .26, 0, roof.cz), top = u => 10.9 - Math.abs(u) * .98 - .1;
  for (let u = -2.7; u <= 2.71; u += .3) if (top(u) > 7.75) panel(b, f, u - .035, u + .035, 7.7, top(u), .04, 0x8b8172);
  for (let v = 8.05; v < 10.6; v += .4) { const w = (10.8 - v) / .98 - .1; panel(b, f, -w, w, v, v + .05, .05, 0x8b8172); }
  bar(b, f, -.2, .2, 9.9, 10.8, .05, .16, WOOD);
}

// ---- porch ----
{
  const W = 4.45, D = 9.55, H = 4.1, f = wallFrame('front', D), crown = 6.05, half = 5.85;
  const line = Array.from({ length: 13 }, (_, i) => { const u = -W + 2 * W * i / 12; return [u, curve(u) - .22]; });
  function curve(u) { const t = Math.min(1, Math.abs(u) / half); return H - .1 + (crown - H + .1) * (.5 + .5 * Math.cos(Math.PI * t)) ** .85 + .3 * t ** 5; }
  const gate = { u: 0, y: FLOOR + .05, w: 5.1, h: 3.05, kind: 'door', leaves: 4, hex: WOOD, depth: .3 };
  wall(b, f, -W, W, FLOOR, crown, [gate], { ...ashlar, run: 1.9, top: line });
  // Horizontal ledges of the shutters, the white threshold with its iron stays.
  for (let y = 1.3; y < 3.8; y += .42) panel(b, f, -2.5, 2.5, y, y + .035, -.25, 0x5f4638);
  bar(b, f, -2.55, 2.55, FLOOR - .02, FLOOR + .42, -.28, -.2, 0xd6d8d6);
  for (const u of [-1.3, 1.3]) bar(b, f, u - .05, u + .05, FLOOR, FLOOR + .5, -.2, -.1, 0x2a2624);
  for (const s of [-1, 1]) {
    const e = wallFrame(s > 0 ? 'right' : 'left', W), at = s > 0 ? [-D, -Z1] : [Z1, D], m = s * -(Z1 + D) / 2;
    wall(b, e, ...at, FLOOR, H + .1, [{ ...cross, u: m, w: 1.5, h: 1.6, y: 2.1, rows: 2 }], ashlar);
    for (const y of [1.35, H - .2]) bar(b, e, ...at, y, y + .16, 0, .1, TRIM);
    bar(b, f, s * 2.75 - .2, s * 2.75 + .2, FLOOR, 4.1, 0, .1, TRIM); bar(b, f, s * 4.2 - .26, s * 4.2 + .26, FLOOR, H + .1, 0, .16, TRIM);
    addBox(b, s * 4.2 - .3, s * 4.2 + .3, H - .05, H + .3, D, D + .55, TRIM);
  }
  bar(b, f, -W, W, 4.1, 4.4, 0, .1, TRIM); cornice(b, f, -3.4, 3.4, 4.92, { h: .07, out: .05, hex: TRIM });
  curvedRoof(b, curve, half, Z1 - .9, D + .75, { hex: 0x82968c, rust: 0x85604e, under: 0x4a362b });
  bargeboard(b, curve, half, D + .75, WOOD);
  addBox(b, -.35, .35, crown + .05, crown + .5, 6.4, D + .7, 0x55606a); addBox(b, -.62, .62, crown + .05, crown + .62, D + .55, D + .85, 0x4a545c); addBox(b, -.95, .95, crown, crown + .28, D + .58, D + .82, 0x55606a);
  plinth(b, -W, W, Z1, D, FLOOR, TRIM);
  steps(b, { u: 0, w: 6.2, edge: D + .1, y0: 0, y1: FLOOR, n: 5, tread: .33, hex: 0x8f897d });
}

// ---- low store rooms along the rear ----
{
  const x0 = -5.4, x1 = 5.4, z = -10.1, H = 3.5, f = wallFrame('back', -z);
  wall(b, f, -x1, -x0, .4, H, row([-3.4, 0, 3.4], { y: 1.5, w: .9, h: 1.2, rows: 2 }), { ...ashlar, run: 3.4 });
  for (const [s, a, c] of [['left', z, Z0], ['right', -Z0, -z]]) courses(b, wallFrame(s, x1), a, c, .4, H, { ...ashlar, top: s === 'left' ? [[a, H - .4], [c, H]] : [[a, H], [c, H - .4]] });
  plate(b, [x1 + .3, H - .4, z - .3], [x0 - .3, H - .4, z - .3], [x0 - .3, H + .5, Z0], [x1 + .3, H + .5, Z0], { hex: 0x6d7377, ribs: .8, thick: .12 });
  addBox(b, x0 - .06, x1 + .06, -3.4, .4, z - .06, Z0, TRIM);
}
for (const [f, u] of [[left, Z1 - .75], [front, -X + .7], [front, X - .7], [right, -Z0 - .75]]) downpipe(b, f, u, .3, EAVE - .4, 0x6a5a4c);

// ---- yard: evergreen shrubs by the steps, leaning trees, the stone of the heritage service ----
for (const [x, z, r] of [[-5.1, 10.7, .8], [-6.6, 10.3, .7], [5, 10.8, .75], [6.5, 10.4, .8]]) shrub(b, x, z, r, 0, 0x435636, Math.round(z * 9 + x));
yardTree(b, -8.3, 11.2, 4.6); yardTree(b, 8.4, 11, 5.2);
plaque(b, 4.6, 13);
addStrut(b, [-X - .1, .2, Z0 + .3], [-X - .1, 3.6, Z0 + .3], .05, 0x6a5a4c);

await publish(b, {
  id: 'mokpo-dongbonwonsa', town: 'mokpo', record: '79-0003400000000-36', name: '구 동본원사 목포별원', en: 'Former Higashi Honganji Mokpo Branch Temple',
  ...placeOn([34.78968, 126.38423], [[9.7, 5.5], [6.9, -11.8]], 10.2),
  footprint: [[-8.8, -10.4], [8.9, -10.4], [8.9, 10.3], [-8.8, 10.3]],
  coll: [[-X, X, Z0, Z1, EAVE], [-4.5, 4.5, Z1, 9.6, 4], [-5.4, 5.4, -10.1, Z0, 3.4]],
  documented: 'One-storey Buddhist hall of the early 1930s in stone imitating timber parts, 281 m2, a porch before the hall under a curved Japanese gable, used as a church from 1957.',
  estimated: 'heights, the front to the east (the open yard and the hills on the photographs), the right and rear walls, trees.',
});
