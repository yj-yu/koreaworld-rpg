// Daeungbojeon, main hall of Songgwangsa. The Academy of Korean Studies records
// a hall rebuilt in 1988 on a plan shaped like the character for "sub" (a
// rectangle with four notched corners) with a floor of 108 pyeong, about 357
// square metres. A 24 by 16 m plan less four 3.4 by 2 m notches gives that
// area. Bays, heights and the stepped double roof are estimated.
import { BOTH, GLOW, HUE, addBox, bar, brackets, column, finishModel, jitter, latticeDoors, paintedBeam, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(108), id = 'suncheon-songgwangsa-daeungbojeon';
const G = 1.5, F = 2.7, H = 6.55, X = 12, Z = 8, x1 = 8.6, z1 = 6;   // ground, floor, column head, plan and notch lines
const red = 0x7b3427, green = 0x3f7361, teal = 0x35616c, gold = 0xc79a50, pale = 0xcfc5ae;
// Terrace following the plan, with a wide front stair and side stairs.
const push = b.pushQuad;
const without = (hidden, draw) => { b.pushQuad = (k, ...q) => q.slice(0, 4).every(hidden) ? false : push(k, ...q); draw(); b.pushQuad = push; };
const inside = (x, z) => p => Math.abs(p[0]) < x && Math.abs(p[2]) < z;
without(inside(10.3, 9.7), () => stoneBase(b, -13.9, 13.9, 0, F, -7.8, 7.8, { course: .6, block: 1.5 }));
without(inside(13.8, 7.7), () => stoneBase(b, -10.4, 10.4, 0, F + .004, -9.8, 9.8, { course: .6, block: 1.5 }));
paving(b, -10.3, 10.3, 8.1, 9.75, F + .03, { size: 1.6 });
steps(b, { u: 0, w: 6.4, edge: 9.8, y0: G, y1: F, n: 6, tread: .33, base: 0 });
for (const s of BOTH) steps(b, { u: s * 7.7, w: 2.2, edge: 9.8, y0: G, y1: F, n: 6, tread: .33, base: 0 });
for (const s of BOTH) steps(b, { u: 0, w: 2.4, edge: s * 13.9, y0: G, y1: F, n: 6, tread: .33, dir: s > 0 ? 'x+' : 'x-', base: 0 });
// Carved cheek stones beside the main stair.
for (const s of BOTH) { addBox(b, s * 3.5 - .2, s * 3.5 + .2, 0, G + .75, 11.75, 12.2, 0xaaa294); addBox(b, s * 3.5 - .14, s * 3.5 + .14, G + .75, G + 1.05, 11.83, 12.12, 0xb8b0a2); }

const xs = [-x1, -5.3, -1.95, 1.95, 5.3, x1], zs = [-z1, -2.1, 2.1, z1];
const spots = new Set();
for (const x of xs) for (const s of BOTH) spots.add([x, s * Z].join());
for (const z of zs) for (const s of BOTH) spots.add([s * X, z].join());
for (const s of BOTH) for (const k of BOTH) spots.add([s * x1, k * z1].join());
for (const p of spots) { const [x, z] = p.split(',').map(Number); column(b, x, z, F, H, .29, { hex: red, footH: .24, sides: 8, head: green }); }

// One wall run: joinery between columns, painted beams, bracket sets.
// at: the frame; e: column positions along the run; kinds: infill per bay.
function run(side, dist, e, kinds, cu = 0) {
  const base = wallFrame(side, dist), f = (u, y, d) => base(u + cu, y, d), U = (e.at(-1) - e[0]) / 2, m = (e.at(-1) + e[0]) / 2, g = (u, y, d) => f(u + m, y, d);
  const n = e.length - 1, D = H - 1.62;
  kinds.forEach((kind, i) => {
    const a = e[i] + .3, c = e[i + 1] - .3;
    bar(b, f, a, c, F, F + .24, -.12, .12, red);
    bar(b, f, a, c, D, D + .18, -.1, .1, red);
    if (kind === 'door') {
      latticeDoors(b, f, a, c, F + .24, D, { leaves: c - a > 3 ? 4 : 3, solid: .27, vert: 4, horiz: side === 'front' ? 8 : 6, frame: 0x6f4a33, lat: 0x47614f });
      latticeDoors(b, f, a, c, D + .18, H - .62, { leaves: c - a > 3 ? 4 : 3, solid: 0, vert: 3, horiz: 2, frame: 0x6f4a33, lat: 0x47614f, lit: false });
    } else {
      // Plastered wall with a framed, plain mural field and a low timber dado.
      panel(b, f, a, c, F + .24, H - .6, 0, pale);
      bar(b, f, a, c, F + 1.12, F + 1.24, 0, .08, red);
      if (kind === 'mural') {
        const w = .22, y = F + 1.42, t = D - .16;
        panel(b, f, a + w, c - w, y, t, .012, 0x6d4a35);
        for (let k = 0; k < 4; k++) panel(b, f, a + w + .07, c - w - .07, y + .07 + (t - y - .14) * k / 4, y + .07 + (t - y - .14) * (k + 1) / 4, .024, [0x7d8a6c, 0x9aa08a, 0xb4b39f, 0x9fb0ae][k]);
      }
    }
  });
  paintedBeam(b, g, U + .12, H - .56, .46, { bays: n, d: .2, hex: green, motif: [red, gold, teal, HUE.white, 0x5d8a55] });
  bar(b, g, -U - .32, U + .32, H - .1, H + .1, -.24, .34, shade(red, .95));
  for (let i = 0; i < n; i++) for (const k of [.34, .5, .66]) panel(b, f, e[i] + (e[i + 1] - e[i]) * k - .13, e[i] + (e[i + 1] - e[i]) * k + .13, H - .46, H - .2, .212, k === .5 ? gold : teal);
  brackets(b, g, U, H + .1, 1.12, { sets: Math.max(1, Math.round(2 * U / (side === 'front' ? 1.5 : 1.9))), levels: side === 'front' ? 3 : 2, reach: side === 'front' ? .27 : .4, size: .2, colors: [green, red, teal], tip: gold, back: 0x5a3a2c });
}
const D5 = ['door', 'door', 'door', 'door', 'door'];
run('front', Z, xs, D5);
run('back', Z, xs, ['mural', 'mural', 'door', 'mural', 'mural']);
for (const s of ['left', 'right']) run(s, X, zs, ['mural', 'door', 'mural']);
for (const s of ['front', 'back']) for (const k of BOTH) run(s, z1, [-1.7, 1.7], [s === 'front' ? 'door' : 'mural'], k * (x1 + 1.7));
for (const s of ['left', 'right']) for (const k of BOTH) run(s, x1, [-1, 1], ['plain'], k * 7);
// Solid core behind the joinery, so no view passes through the hall.
addBox(b, -x1 + .1, x1 - .1, F, H + 1.2, -Z + .1, Z - .1, 0x4b3528); addBox(b, -X + .1, X - .1, F, H + 1.2, -z1 + .1, z1 - .1, 0x4b3528);
// Name board, left unlettered, and two lanterns by the main door.
const f = wallFrame('front', Z);
bar(b, f, -1.9, 1.9, H - .1, H + 1.12, 1.02, 1.18, 0x5d7a62); panel(b, f, -1.65, 1.65, H + .08, H + .94, 1.195, 0x25211d);
for (const s of BOTH) addBox(b, s * 2.4 - .16, s * 2.4 + .16, H - 1.25, H - .75, Z + .62, Z + .94, 0xe3c287, GLOW, { bottom: true });
// Raised roof over the deep middle, lower wings each side.
const rafters = { step: 1.06, r: .12, hex: green, inset: 2.1, tip: 0xd4c6a2 };
const low = { X: 14.3, Z: 8.3, eave: 7.72, ridge: 10.7, gx: 10.9, zg: 3.6, lift: .7, sag: .3, pitch: .92, seg: 3, rollR: .12, ridgeH: .6, ridgeW: .44, gable: 0x7d4434, rafters };
const high = { X: 10.9, Z: 10.3, eave: 7.72, ridge: 11.9, gx: 7.3, zg: 4.3, lift: .7, sag: .32, pitch: .78, seg: 4, rollR: .115, ridgeH: .72, ridgeW: .5, gable: 0x7d4434, rafters };
// Each roof drops the faces that lie buried under the other one.
b.pushQuad = () => false;
const cover = [high, low].map(o => ({ ...o, at: tiledRoof(b, o).high }));
const clipped = (o, over) => without(([x, y, z]) => Math.abs(x) < over.X - .1 && Math.abs(z) < over.Z - .1 && y < over.at(x, z) - .06, () => tiledRoof(b, o));
clipped(low, cover[0]); clipped(high, cover[1]);
await finishModel(b, id);
