// Seogwipo Maeil Olle Market: the south end of its arcaded lane, with a water
// channel and benches down the middle (from general knowledge, no source read). The model
// fills the open lane between the mapped buildings: slim stalls stand on both
// kerbs and slender posts carry the roof over them. Gate, arch, stalls and
// colours are estimates. Shop signs are blank. Real ground is y = 1, +Z is south.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { detailLast } from './lib/detail-last.mjs';
import { dropHidden } from './lib/drop-hidden.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob, exportHeritageGlb } from './lib/heritage-park-kit.mjs';
import { hareubang, lavaFace } from './lib/jeju-kit.mjs';

const b = startModel(620, [.74, .6, .4]), id = 'seogwipo-olle-market', G = 1;
const W = 4.55, Z0 = -14, Z1 = 12.4, bays = 6, d = (Z1 - Z0) / bays, EV = G + 5.1, TOP = G + 7.55;
const white = 0xc9ccc8, steel = 0x8d9698, dark = 0x485055, wood = 0x8a6543;
addBox(b, -W, W, 0, G - .02, Z0, 14.4, 0x6c6a66);
for (const s of BOTH) { const x = [s * .98, s * 3.15].sort((p, q) => p - q); paving(b, x[0], x[1], Z0, 14.4, G + .02, { size: 1.08, hex: 0x86827a, bed: false }); addQuad(b, [x[0], G + .005, 14.4], [x[1], G + .005, 14.4], [x[1], G + .005, Z0], [x[0], G + .005, Z0], 0x55534f); addBox(b, s * 3.27 - .12, s * 3.27 + .12, G - .02, G + .05, Z0, 14.3, 0x5b5d5e); }

// Channel: basalt kerbs, dark pebbled water with fish, planting and slab bridges.
const runs = [[-13.4, -7.6], [-6, -.4], [1.2, 8.6]];
for (const [z0, z1] of runs) {
  addBox(b, -.62, .62, G - .02, G + .03, z0, z1, 0x2f4a4c);
  for (let i = 0; i < (z1 - z0) * 2; i++) { const x = (b.rng() - .5) * 1, z = z0 + .2 + b.rng() * (z1 - z0 - .4), r = .04 + b.rng() * .07; addPolyFrustum(b, { cx: x, cz: z, y0: G + .02, y1: G + .045 + r * .3, r0: r, r1: r * .6, sides: 4, hex: jitter(b, 0x5e6664, .3) }); }
  for (let i = 0; i < 6; i++) { const x = (b.rng() - .5) * .7, z = z0 + .7 + i * (z1 - z0 - 1.4) / 5, t = b.rng() * 6.28, c = Math.cos(t), s = Math.sin(t), y = G + .085, P = (u, v) => [x + c * u - s * v, y, z + s * u + c * v]; addQuad(b, P(.17, 0), P(0, -.05), P(-.13, 0), P(0, .05), i % 3 ? 0xb5613a : 0xc9c2b2); addQuad(b, P(-.12, 0), P(-.22, -.06), P(-.19, 0), P(-.22, .06), i % 3 ? 0xa8552f : 0xbdb6a6); }
  for (const s of BOTH) { const f = wallFrame(s > 0 ? 'right' : 'left', .62), sgn = s > 0 ? -1 : 1;
    for (let z = z0; z < z1 - .1;) { const e = Math.min(z1, z + .5 + b.rng() * .35), u = [sgn * z, sgn * e].sort((p, q) => p - q); bar(b, f, u[0] + .008, u[1] - .008, G - .02, G + .2, 0, .24, jitter(b, 0x5c5a57, .18)); addQuad(b, [s * .62, G, s > 0 ? z : e], [s * .62, G, s > 0 ? e : z], [s * .62, G + .2, s > 0 ? e : z], [s * .62, G + .2, s > 0 ? z : e], 0x3c3b3a); z = e; }
    // Light line under the kerb, seen from the bench.
    panel(b, f, Math.min(sgn * z0, sgn * z1), Math.max(sgn * z0, sgn * z1), G + .035, G + .065, .245, 0xb7c4b2, GLOW); }
  for (const z of [z0, z1]) addBox(b, -.86, .86, G - .02, G + .2, z - .16, z + .16, 0x5c5a57);
  // Timber benches on the kerbs, facing the stalls.
  for (const s of BOTH) for (const m of [z0 + 1.55, z1 - 1.55]) { for (let i = 0; i < 3; i++) addBox(b, s * (.68 + i * .16) - .07, s * (.68 + i * .16) + .07, G + .42, G + .47, m - 1.05, m + 1.05, jitter(b, wood, .1), 0, { bottom: true }); for (const k of [-.8, .8]) addBox(b, s * .84 - .19, s * .84 + .19, G + .18, G + .42, m + k - .05, m + k + .05, dark); }
  // Reeds and ferns between the benches.
  const m = (z0 + z1) / 2; for (let i = 0; i < 26; i++) { const x = (b.rng() - .5) * .8, z = m + (b.rng() - .5) * 1.1, a = b.rng() * 6.28, h = .35 + b.rng() * .5, q = .1 + b.rng() * .22, w = .03, c = Math.cos(a), s = Math.sin(a), g = jitter(b, 0x55753d, .3); const A = [x - s * w, G, z + c * w], B = [x + s * w, G, z - c * w], C = [x + c * q + s * .01, G + h, z + s * q - c * .01], D = [x + c * q - s * .01, G + h, z + s * q + c * .01]; addQuad(b, A, B, C, D, g); addQuad(b, B, A, D, C, shade(g, .85)); }
}

// Stalls: 1.25 m deep units on each kerb, open to the lane.
const fruit = [0xc97a25, 0xc98a2c, 0xb9681f];
const crate = (f, u, y, w, dep, q, kind) => {
  if (kind < 4) bar(b, f, u - w / 2, u + w / 2, y, y + .15, q - dep, q, [0x9a7650, 0x6f8c9a, 0x5a7d62, 0xa39a86][kind % 4]);
  const n = kind === 4 ? 3 : 4, P = (x, h, z) => f(u + x, y + h, q + z);
  if (kind === 1) { addQuad(b, P(-w / 2 + .03, .16, -.03), P(w / 2 - .03, .16, -.03), P(w / 2 - .03, .25, -dep), P(-w / 2 + .03, .25, -dep), 0xb7c5c8);
    for (let i = 0; i < 5; i++) { const x = -w / 2 + .12 + i * (w - .24) / 4, c = jitter(b, i % 2 ? 0x8d989d : 0xa87f70, .15); addQuad(b, P(x - .055, .23, -dep * .2), P(x + .055, .23, -dep * .2), P(x + .035, .31, -dep * .72), P(x - .035, .31, -dep * .72), c); addQuad(b, P(x - .02, .31, -dep * .7), P(x + .02, .31, -dep * .7), P(x + .06, .33, -dep * .88), P(x - .06, .33, -dep * .88), shade(c, .7)); } }
  else if (kind === 0) { for (let j = 0; j < 3; j++) for (let i = 0; i < 5 - j; i++) for (let k = 0; k < 1; k++) { const p = P((i - (4 - j) / 2) * w / 5.3, .2 + j * .1, -.11 - k * .19 - j * .08); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: p[1] - .055, y1: p[1] + .06, r0: .085, r1: .05, sides: 5, hex: jitter(b, fruit[(i + j + k) % 3], .1) }); } }
  else if (kind === 2 || kind === 4) for (let i = 0; i < n; i++) for (let k = 0; k < (n === 4 ? 2 : 1); k++) { const x = -w / 2 + .05 + i * (w - .06) / n, h = .14 + b.rng() * .12; bar(b, f, u + x, u + x + (w - .1) / n - .03, kind === 4 ? y : y + .12, y + .15 + h, q - .24 - k * .26, q - .05 - k * .26, jitter(b, [0xc9b98f, 0xa8543a, 0x7d8f4e, 0xc99a4c, 0x6b7f94][(i + k * 2) % 5], .1)); }
  else for (let i = 0; i < 3; i++) { const p = P(-w / 3 + i * w / 3, .15, -dep * .45); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: p[1], y1: p[1] + .12, r0: w * .12, r1: w * .15, sides: 8, hex: 0x8d9698 }); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: p[1] + .1, y1: p[1] + .2, r0: w * .14, r1: w * .05, sides: 8, hex: jitter(b, [0xa65334, 0x7a8a48, 0xc8a468][i], .1) }); }
};
const cloth = [0x8c4a38, 0x3f6c66, 0xa87434, 0x47637f, 0x66704a, 0x7d4c5a], signs = [0xa9b5ae, 0xb79a68, 0x7f9ba1, 0xb0826a, 0x9fa884, 0xb8b09b];
for (const s of BOTH) {
  const F = 3.3, f = wallFrame(s > 0 ? 'left' : 'right', -F), U = z => s > 0 ? z : -z, back = -(W - F);
  addBox(b, s > 0 ? W - .1 : -W, s > 0 ? W : -W + .1, G, EV - .3, Z0, Z1, 0x8f8a80);
  for (let i = 0; i < bays; i++) {
    const z = Z0 + (i + .5) * d, u = U(z), w = d - .3, k0 = (i * 2 + (s > 0 ? 0 : 1)) % 4, c = cloth[(i + (s > 0 ? 0 : 3)) % 6];
    panel(b, f, u - w / 2, u + w / 2, G, G + 3, back + .11, 0xa79d86);
    for (const x of BOTH) { bar(b, f, u + x * (w / 2 + .04) - .05, u + x * (w / 2 + .04) + .05, G, G + 3.1, back, -.05, 0x77736b); }
    for (const y of [1.45, 1.95, 2.45]) { bar(b, f, u - w / 2, u + w / 2, G + y - .04, G + y, back + .1, back + .38, 0x7d6b55); for (let k = 0; k < 6; k++) { const x = u - w / 2 + .1 + k * (w - .15) / 6; bar(b, f, x, x + .3, G + y, G + y + .14 + b.rng() * .18, back + .12, back + .33, jitter(b, [0xa8543a, 0xc9b98f, 0x5e7a55, 0xb98439, 0x5e7488][(k + i) % 5], .15)); } }
    for (let k = 0; k < 4; k++) { const x = u - w / 2 + (k + .5) * w / 4; crate(f, x, G + .5, w / 4 - .05, .5, 0, (k0 + (k >> 1)) % 4); crate(f, x, G + .74, w / 4 - .05, .36, -.5, 4); }
    bar(b, f, u - w / 2, u + w / 2, G, G + .5, -.5, -.02, [0x6d6256, 0x6c7f86, 0x74786a][i % 3]); bar(b, f, u - w / 2, u + w / 2, G + .5, G + .74, -.86, -.5, 0x5f584e);
    // Name board (blank), lamp strip, fabric blind and a projecting light box.
    bar(b, f, u - w / 2 - .06, u + w / 2 + .06, G + 3, G + 3.75, back, .1, 0x5d6466); panel(b, f, u - w / 2 + .04, u + w / 2 - .04, G + 3.1, G + 3.65, .11, signs[(i * 2 + (s > 0 ? 0 : 3)) % 6], GLOW); panel(b, f, u - w * .22, u + w * .22, G + 3.2, G + 3.55, .118, shade(signs[(i * 2 + (s > 0 ? 0 : 3)) % 6], .62));
    const n = 6; for (let k = 0; k < n; k++) { const x0 = u - w / 2 + k * w / n, x1 = x0 + w / n, h = k % 2 ? 0xc4bba6 : c; addQuad(b, f(x0, G + 2.6, .55), f(x1, G + 2.6, .55), f(x1, G + 2.98, .1), f(x0, G + 2.98, .1), h); addQuad(b, f(x1, G + 2.59, .55), f(x0, G + 2.59, .55), f(x0, G + 2.97, .1), f(x1, G + 2.97, .1), shade(h, .6)); addQuad(b, f(x0, G + 2.42, .55), f(x1, G + 2.42, .55), f(x1, G + 2.6, .55), f(x0, G + 2.6, .55), shade(h, .85)); }
    bar(b, f, u + w / 2 - .12, u + w / 2 - .02, G + 3.95, G + 4.75, .1, .7, 0x5d6466); for (const [x, o] of [[u + w / 2 - .125, 0], [u + w / 2 - .015, 1]]) { const q = [f(x, G + 4.02, .16), f(x, G + 4.02, .64), f(x, G + 4.68, .64), f(x, G + 4.68, .16)]; addQuad(b, ...(o ? q.reverse() : q), signs[(i + 2) % 6], GLOW); }
    // Upper lattice screen between name boards and roof beam.
    bar(b, f, u - w / 2 - .06, u + w / 2 + .06, G + 3.86, G + 3.94, back, .02, steel);
  }
  // Outer face against the neighbouring buildings: plain sheet with ribs.
  const o = wallFrame(s > 0 ? 'right' : 'left', W); for (let i = 0; i <= 12; i++) { const u = -(U(Z0 + .1) + (U(Z1 - .1) - U(Z0 + .1)) * i / 12); panel(b, o, u - .05, u + .05, G, EV - .3, .03, 0x9a958b); }
}

// Leave out hidden faces before the roof goes on: a visitor stands inside, but
// the kit only looks from outside, so it would also drop goods under the arcade.
{
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'olle-')), file = path.join(dir, 'low.glb');
  await exportHeritageGlb(b, { prefix: id, outPath: file, quantum: .001 });
  await dropHidden(file);
  const doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(file);
  fs.rmSync(dir, { recursive: true });
  for (const k of b.buckets) k.pos.length = k.norm.length = k.color.length = k.idx.length = 0;
  for (const node of doc.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() ?? []) {
    const read = name => { const a = prim.getAttribute(name); return Array.from({ length: a.getCount() }, (_, i) => a.getElement(i, [])); };
    const m = node.getMatrix(), at = v => [0, 1, 2].map(e => m[e] * v[0] + m[4 + e] * v[1] + m[8 + e] * v[2] + m[12 + e]);
    b.pushIndexedMesh(/glow/i.test(node.getName()) ? GLOW : 0, read('POSITION').map(at), read('NORMAL'), read('COLOR_0').map(c => c.slice(0, 3)), prim.getIndices().getArray());
  }
}

// Roof: white posts branching at the head, arched ribs, milky panels, open vent.
const R = W - .05, N = 10, rise = TOP - EV - .3, pt = (t, z, up = 0) => { const a = Math.PI * t; return [-Math.cos(a) * R, EV + Math.sin(a) ** .8 * rise + up, z]; };
const Zf = 13.2, cells = 12, st = (Zf - Z0) / cells;
for (let j = 0; j < cells; j++) for (let k = 0; k < N; k++) { if (k === 4 || k === 5) continue; const z0 = Z0 + j * st, lit = (k === 2 || k === 7) && j % 2 === 0; const q = [pt(k / N, z0 + st), pt((k + 1) / N, z0 + st), pt((k + 1) / N, z0), pt(k / N, z0)]; addQuad(b, ...q, lit ? 0xc9c7b6 : jitter(b, 0xa9b5b4, .06), lit ? GLOW : 0); }
for (const k of [4, 6]) addStrut(b, pt(k / N, Z0, .16), pt(k / N, Zf, .16), .05, white);
for (let j = 0; j < 6; j++) for (const s of BOTH) { const z0 = Z0 + j * st * 2, z1 = z0 + st * 2, q = [[0, TOP, z1], [s * 1.75, TOP - .22, z1], [s * 1.75, TOP - .22, z0], [0, TOP, z0]]; addQuad(b, ...(s > 0 ? q.reverse() : q).map(v => v), jitter(b, 0xa9b5b4, .05)); }
for (let j = 0; j <= cells; j++) { const z = Z0 + j * st, main = j % 2 === 0;
  for (let k = 0; k < N; k += main ? 1 : 2) addStrut(b, pt(k / N, z, -.05), pt((k + (main ? 1 : 2)) / N, z, -.05), main ? .06 : .03, white);
  if (main) { for (const s of BOTH) { addStrut(b, [s * 1.45, pt(.38, z)[1], z], [s * 1.65, TOP - .22, z], .03, white); addStrut(b, [s * 1.7, TOP - .22, z], [0, TOP, z], .035, white);
    const zz = Math.min(z, Z1 - .1); addPolyFrustum(b, { cx: s * 3.42, cz: zz, y0: G, y1: G + .3, r0: .16, r1: .12, sides: 6, hex: dark }); addPolyFrustum(b, { cx: s * 3.42, cz: zz, y0: G + .3, y1: EV - .5, r0: .075, r1: .075, sides: 6, hex: white, capTop: false });
    for (const [x, t] of [[2.75, .2], [1.95, .3]]) addStrut(b, [s * 3.42, EV - .55, zz], [s * x, pt(t, z, -.06)[1], z], .04, white); addStrut(b, [s * 3.42, EV - .55, zz], [s * W, EV - .05, z], .04, white); }
    addStrut(b, [-3.42, EV - .55, zc(z)], [3.42, EV - .55, zc(z)], .022, steel); } }
function zc(z) { return Math.min(z, Z1 - .1); }
for (const s of BOTH) { addBox(b, s * W - .1, s * W + .1, EV - .32, EV + .02, Z0, Zf, white, 0, { bottom: true }); for (const t of [.1, .2, .3]) addStrut(b, pt(s > 0 ? 1 - t : t, Z0, -.02), pt(s > 0 ? 1 - t : t, Zf, -.02), .028, white); }
// Lanterns shaped like tangerines hang over the channel.
for (let i = 0; i < 6; i++) { const z = Z0 + st + i * st * 2, y = EV - .95; addStrut(b, [0, y + .3, z], [0, EV - .5, z], .012, dark); addBlob(b, { x: 0, y, z, rx: .36, ry: .3, rz: .36, hex: 0xc0813a, sub: 1, jit: .02, flattenBottom: 1, seed: 3 + i, bucket: GLOW }); for (const k of BOTH) addQuad(b, [0, y + .29, z - .03], [k * .13, y + .33, z + .07], [k * .27, y + .29, z + .02], [k * .13, y + .34, z - .06], 0x4d6b38); }

// South gate: basalt piers, timber-clad portal and a lit name board under a low arch.
const gz = 13.6;
for (const s of BOTH) {
  const c = s * 4, w = .55; addBox(b, c - w + .02, c + w - .02, 0, G + 3.2, gz - .53, gz + .53, 0x3c3b3d);
  for (const [side, u, dist] of [['front', w, .55], ['back', w, .55], ['left', .55, w], ['right', .55, w]]) lavaFace(b, wallFrame(side, dist, c, gz), -u, u, G - .3, G + 3.2, 0, { course: .38, size: .5 });
  addBox(b, c - w - .06, c + w + .06, G + 3.2, G + 3.36, gz - .62, gz + .62, 0x8b8880);
  addBox(b, c - .36, c + .36, G + 3.36, G + 5.1, gz - .36, gz + .36, 0x59636a); for (let i = 0; i < 5; i++) addBox(b, c - .4, c + .4, G + 3.46 + i * .33, G + 3.66 + i * .33, gz - .4, gz + .4, jitter(b, 0x5f4a36, .08));
  hareubang(b, s * 2.72, 13.75, G, .72);
}
const bow = (u, y) => y + .85 * (1 - (u / 4.6) ** 2), seg = 14;
for (let i = 0; i < seg; i++) { const u0 = -4.6 + i * 9.2 / seg, u1 = u0 + 9.2 / seg, lo = G + 4.95, hi = G + 6.45, q = (y, z) => [[u0, bow(u0, y), z], [u1, bow(u1, y), z]];
  const face = (a, c, z, hex, k = 0, flip = 0) => { const [p, r] = q(a, z), [m, n] = q(c, z); addQuad(b, ...(flip ? [r, p, m, n] : [p, r, n, m]), hex, k); };
  face(lo, hi, gz + .3, 0x46555a); face(lo + .16, hi - .16, gz + .32, i > 1 && i < seg - 2 ? 0x5f7f7c : 0x6b5138); face(lo, hi, gz - .3, 0x59636a, 0, 1);
  const [a, c] = q(hi, gz + .3), [m, n] = q(hi, gz - .3); addQuad(b, a, c, n, m, 0x9aa1a2); const [e, g] = q(lo, gz + .3), [h, l] = q(lo, gz - .3); addQuad(b, h, l, g, e, 0x39434a);
  for (const y of [lo, hi]) { const [v, w] = q(y, gz + .36); addStrut(b, v, w, .055, white); } }
for (const s of BOTH) { const y0 = bow(4.6, G + 4.95), y1 = y0 + 1.5, q = [[s * 4.6, y0, gz + .3], [s * 4.6, y0, gz - .3], [s * 4.6, y1, gz - .3], [s * 4.6, y1, gz + .3]]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x59636a); }
// The name follows the bow of the board.
signText(b, (u, y, d) => [u, bow(u, y), gz + .33 + d], '서귀포매일올레시장', 0, G + 5.38, .62, { bucket: GLOW });
for (const [u, r] of [[-3.35, .36], [3.35, .36]]) { const y = bow(u, G + 5.7); addBlob(b, { x: u, y, z: gz + .42, rx: r, ry: r * .9, rz: .22, hex: 0xc47a26, sub: 1, jit: .02, flattenBottom: 1, seed: 5 }); addQuad(b, [u, y + r * .8, gz + .5], [u + .2, y + r * .75, gz + .56], [u + .36, y + r * 1.05, gz + .5], [u + .14, y + r * 1.1, gz + .46], 0x4d6b38); }
// Basalt planters mark the start of the channel and keep the mouth car-free.
{ const x = 0; for (const [side, u, dist] of [['front', .7, .45], ['back', .7, .45], ['left', .45, .7], ['right', .45, .7]]) lavaFace(b, wallFrame(side, dist, x, 10.8), -u, u, G, G + .5, 0, { course: .25, size: .4 }); addQuad(b, [x - .7, G + .46, 11.25], [x + .7, G + .46, 11.25], [x + .7, G + .46, 10.35], [x - .7, G + .46, 10.35], 0x4b4436); for (const k of [-.35, .32]) addBlob(b, { x: x + k, y: G + .72, z: 10.8, rx: .38, ry: .34, rz: .38, hex: 0x46693a, sub: 1, jit: .2, seed: 9 + k * 10 }); }
const out = `${process.env.HERO_OUT || 'public/models/heroes'}/${id}.glb`;
const stats = await exportHeritageGlb(b, { prefix: id, outPath: out, quantum: .001 }), { standard } = await detailLast(out);
console.log(id, stats.triangles, 'tris', standard, 'far', markHeritageGlb(id, out), 'bytes', stats.minY, stats.maxY);
