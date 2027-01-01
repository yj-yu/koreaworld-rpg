// From scripts/lib/r5-villages/gate.mjs (same repository, same licence). Raised gate with gate-range wings, a one-bay yard gate, a jar stand and garden rocks, shared by the old houses here.
import { addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { C, place, outEdges, steps, tone, rock } from './timber.mjs';
import { board } from './parts.mjs';
import { lightRoof, shed } from './light.mjs';

/** Gate range facing +z. left, right = { bays, w } of the wings; t = post height of the raised bay. */
export function gateRange(L, { y = .5, deep = -1.5, left, right, d: dep = 2.7, h = 2.3, half = 1.6, t = 3.75, spikes = true, plaques = 0, sign = true, lift = 1.35, X, wood = C.wood, frontSteps = 2 }) {
  const { b, d } = L, W = tone(wood, .92), g = y - .3;
  for (const [s, o] of [[-1, left], [1, right]]) if (o) place(L, { x: s * (half + .22 + o.w / 2) }, () => {
    shed(L, { bays: o.bays, w: o.w, z: dep, y, deep, h, front: o.front ?? ['window', 'plaster'], back: o.back ?? ['door', 'plank'], ends: s < 0 ? [1, 0] : [0, 1] });
  });
  for (const e of outEdges(-half - .2, half + .2, -dep / 2 - .4, dep / 2 + .4)) e.quad(b, 0, e.len, deep, g, 0, 0x958d7f);
  b.pushQuad(0, [-half - .2, g, -dep / 2 - .4], [-half - .2, g, dep / 2 + .4], [half + .2, g, dep / 2 + .4], [half + .2, g, -dep / 2 - .4], 0xaaa294, [0, 1, 0]);
  const z1 = dep / 2;
  for (const x of [-half, half]) for (const z of [-z1, 0, z1]) addPolyFrustum(b, { cx: x, cz: z, y0: g, y1: g + t, r0: .17, r1: .16, sides: 5, hex: W, capTop: false });
  for (const z of [-z1, 0, z1]) addBox(b, -half - .1, half + .1, g + t - .28, g + t, z - .1, z + .1, W, 0, { bottom: true });
  for (const x of [-half, half]) for (const z of [-1, 1]) b.pushQuad(0, [x, g, 0], [x, g, z * z1], [x, g + t - .1, z * z1], [x, g + t - .1, 0], C.plaster, [1, 0, 0]);
  const lin = g + 2.55; addBox(b, -half, half, lin, lin + .22, -.12, .12, W, 0, { bottom: true }); addBox(d, -half, half, g, g + .2, -.12, .12, W);
  if (spikes) for (let i = 0; i < 11; i++) { const x = (i - 5) * half * .175; b.pushQuad(0, [x - .035, lin + .2, .02], [x + .035, lin + .2, .02], [x + .035, g + t - .1, .02], [x - .035, g + t - .1, .02], 0x8a3b2b, [0, 0, 1]); }
  else b.pushQuad(0, [-half, lin + .2, 0], [half, lin + .2, 0], [half, g + t - .2, 0], [-half, g + t - .2, 0], C.plaster, [0, 0, 1]);
  // Red honour plaques hung in a row under the raised beam.
  for (let i = 0; i < plaques; i++) { const x = (i - (plaques - 1) / 2) * half * 2 / (plaques + .3), w = half / (plaques + .6); addBox(b, x - w, x + w, lin + .34, lin + .74, .07, .12, 0x7d4132, 0, { bottom: true }); for (const u of [-.55, 0, .55]) d.pushQuad(0, [x + u * w - .02, lin + .42, .128], [x + u * w + .02, lin + .42, .128], [x + u * w + .02, lin + .66, .128], [x + u * w - .02, lin + .66, .128], 0xd2c9b4, [0, 0, 1]); }
  for (const s of [-1, 1]) { const x = s * (half - .22); addBox(b, x - .035, x + .035, g + .22, lin, -z1 + .05, -.12, tone(W, .85), 0, { bottom: true }); for (const u of [.5, 1.4, 2.2]) addBox(d, x - s * .06 - .03, x - s * .06 + .03, g + u, g + u + .09, -z1 + .1, -.16, 0x3b352e); }
  lightRoof(L, { X: X ?? half + .95, Z: dep / 2 + 1.05, y: g + t - .05, h: lift + .2, wx: half + .1, wz: dep / 2 + .07, gap: .9, lift: .26, gable: tone(W, .9) });
  if (sign) board(L, 0, g + t - .34, dep / 2 + .1, 1.4, .46);
  if (frontSteps) steps(b, -half, half, dep / 2 + .4, dep / 2 + .4 + frontSteps * .4, g - frontSteps * .3, g, frontSteps, 0xa59d8e);
}
/** One-bay gate in a wall, facing +z. */
export function yardGate(L, { y = 0, half = .85, h = 2.1 }) {
  const { b, d } = L, W = tone(C.wood, .92);
  for (const x of [-half, half]) addBox(b, x - .11, x + .11, y - .8, y + h, -.12, .12, W); addBox(b, -half - .2, half + .2, y + h - .2, y + h, -.1, .1, W, 0, { bottom: true });
  for (const s of [-1, 1]) addBox(b, s * (half - .16) - .03, s * (half - .16) + .03, y + .08, y + h - .22, -.95, -.1, tone(W, .85), 0, { bottom: true });
  addBox(b, -half, half, y - .5, y + .1, -.12, .12, 0x9d9587);
  lightRoof(L, { X: half + .55, Z: .95, y: y + h - .02, h: .72, wx: half + .15, wz: .16, gap: .9, ridgeH: .2, lift: .1 });
}
/** Rows of dark clay jars. */
export function jars({ b }, x, z, y, cols, rows = 2) {
  for (let i = 0; i < cols * rows; i++) { const cx = x + (i % cols) * .85, cz = z + Math.floor(i / cols) * .85, h = .62 + .14 * ((i * 2) % 3), a = [0x5c4636, 0x664e3c][i % 2];
    addPolyFrustum(b, { cx, cz, y0: y - .3, y1: y + h * .6, r0: .2, r1: .36, sides: 5, hex: a, capTop: false }); addPolyFrustum(b, { cx, cz, y0: y + h * .6, y1: y + h, r0: .36, r1: .22, sides: 5, hex: a }); }
}
export function gardenRock({ b }, x, z, y, r, h, seed, hex = 0x8e8a80) {
  rock(b, (a, t) => { const k = r * (1 - .55 * t * t) * (.85 + .2 * Math.sin(a * 2 + seed)); return [x + Math.cos(a) * k, y - .3 + (h + .3) * t, z + Math.sin(a) * k * .75]; }, { nu: 7, nv: 2, hex, seed });
}
