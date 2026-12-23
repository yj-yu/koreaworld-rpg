// Jinnamgwan Hall, Yeosu (National Treasure). The Korea Heritage Service
// records 15 by 5 bays and a single-storey hipped-gable roof. The 54.5 m by
// 14 m column plan and 14 m height follow published descriptions; the rest
// is estimated. The hall stands open between its columns, facing the port.
import { BOTH, GLOW, HUE, addBox, bar, brackets, column, finishModel, latticeDoors, paintedBeam, panel, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(154), id = 'yeosu-jinnamgwan';
const X = 24.6, Z = 6.1, F = 2.25, H = 7.1;   // column lines, floor, column head (ground is y = 1.5)
const wood = 0x7b4a36, old = 0x5f7a66;
stoneBase(b, -26.1, 26.1, 0, F, -7.3, 7.3, { course: .4, block: 1.15 });
for (const u of [-16, 0, 16]) steps(b, { u, w: 3.4, edge: 7.3, y0: 1.5, y1: F, n: 3, base: 0 });
const bay = 2 * X / 15, xs = Array.from({ length: 16 }, (_, i) => -X + i * bay), zs = [-Z, -Z + 2.2, 0, Z - 2.2, Z];
for (const x of xs) for (const z of zs) if (Math.abs(z) > .1 || Math.abs(x) > X - bay - .1)
  column(b, x, z, F, H, .3, { hex: wood, footH: .26, sides: 8 });
addBox(b, -X - .5, X + .5, F, F + .03, -Z - .5, Z + .5, 0x8a7f70);
for (const [side, U, dist, bays] of [['front', X, Z, 15], ['back', X, Z, 15], ['left', Z, X, 4], ['right', Z, X, 4]]) {
  const f = wallFrame(side, dist);
  paintedBeam(b, f, U + .2, H - .55, .42, { bays, hex: wood, motif: [old, HUE.gold, old] });
  bar(b, f, -U - .35, U + .35, H - .1, H + .1, -.2, .26, 0x6a4030);
  brackets(b, f, U, H + .1, 1.15, { sets: Math.round(bays * 1.5), levels: 2, reach: .34, size: .22, colors: [old, wood, 0x86604a], tip: 0xc8a66a, back: 0x5d3a2c });
}
// Lattice screens close only the end bays behind the front aisle.
for (const s of BOTH) for (const side of ['front', 'back']) {
  const f = wallFrame(side, Z - 2.2);
  for (let i = 0; i < 2; i++) {
    const c = s * (X - (i + .5) * bay);
    latticeDoors(b, f, c - bay / 2 + .3, c + bay / 2 - .3, F + .05, H - 1.5, { leaves: 2, horiz: 10, frame: wood });
    panel(b, f, c - bay / 2 + .3, c + bay / 2 - .3, H - 1.5, H - .5, 0, HUE.plaster);
  }
}
// Crossbeams seen from below, and the lit ceiling between them.
for (const x of xs) addBox(b, x - .19, x + .19, H - .5, H, -Z, Z, 0x6b4231, 0, { bottom: true });
for (const z of [-Z + 2.2, Z - 2.2]) addBox(b, -X, X, H - .1, H + .3, z - .16, z + .16, old, 0, { bottom: true });
addBox(b, -X, X, H + 1.1, H + 1.16, -Z, Z, 0x59392b, 0, { bottom: true });
for (let i = 1; i < 15; i += 2) addBox(b, xs[i] + bay / 2 - .1, xs[i] + bay / 2 + .1, H - .16, H - .1, -.6, .6, 0xffe2a8, GLOW, { bottom: true });
// Name board, left unlettered.
const f = wallFrame('front', Z);
bar(b, f, -1.75, 1.75, H + .16, H + 1.35, .85, 1, 0x2a221c);
panel(b, f, -1.55, 1.55, H + .28, H + 1.23, 1.012, 0x1d1a17);
tiledRoof(b, { X: 27.2, Z: 8.55, eave: 8.35, ridge: 12.75, gx: 21.6, zg: 3.9, lift: .75, sag: .3, pitch: .78, seg: 4, ridgeH: .75, ridgeW: .5, gable: 0x6e4032, rafters: { step: .85, r: .12, hex: wood, inset: 2.3, tip: 0xb79d77 } });
await finishModel(b, id, { fine: 1 });
