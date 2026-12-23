// The detached main breakwater of Seongsanpo harbour, Jeju, with a light on each
// head. The two heads lie at 33.476995 N 126.933793 E (red tower, two red
// flashes every 6 s) and 33.477019 N 126.927535 E (yellow tower), about 582 m
// apart, and the list of lights gives each a 15 m round concrete tower. The
// pivot is the middle of the breakwater, x runs west to east, -z is the open
// sea. Caisson width, parapet, armour units and lantern details are estimated.
import { GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, handrail, jitter, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(3347, [.7, .5, .3]), id = 'seogwipo-seongsan-lighthouse';
const S = 3, D = S + 3.8, L = 291, W = 5.5;   // sea level, deck, half length, half width
const conc = 0x8f8d86, wet = 0x4a4d49, steel = 0x9aa0a1, dark = 0x3a3f42;
const quad = (p, q, r, s, hex, k = 0) => addQuad(b, p, q, r, s, hex, k);

// Caissons, one every 16.5 m, each with its own tone, joint and tide mark.
const n = 36, w = 2 * (L + 4) / n;
for (let i = 0; i < n; i++) {
  const x0 = -L - 4 + i * w, x1 = x0 + w - .06, c = jitter(b, conc, .09), t = jitter(b, wet, .12);
  for (const z of [W, -W]) {
    const a = z > 0 ? [x0, x1] : [x1, x0];
    quad([a[0], 0, z], [a[1], 0, z], [a[1], S + 1.1, z], [a[0], S + 1.1, z], t);
    quad([a[0], S + 1.1, z], [a[1], S + 1.1, z], [a[1], D, z], [a[0], D, z], c);
  }
  quad([x0, D, W], [x1, D, W], [x1, D, -W], [x0, D, -W], jitter(b, 0x9a9890, .08));
  quad([x1, D - .02, W], [x1 + .06, D - .02, W], [x1 + .06, D - .02, -W], [x1, D - .02, -W], dark);
  // Wave wall on the sea side, left open round the towers.
  if (i > 0 && i < n - 1) addBox(b, x0, x1, D, D + 2.1, -W, -W + 1.1, jitter(b, conc, .08), 0);
  if (i % 2) for (const u of [.3, .7]) { const x = x0 + w * u; addBox(b, x - .22, x + .22, D, D + .42, W - .75, W - .3, dark, 0); }
}
for (const s of [-1, 1]) { const x = s * (L + 4), a = s > 0 ? [W, -W] : [-W, W]; quad([x, 0, a[0]], [x, 0, a[1]], [x, S + 1.1, a[1]], [x, S + 1.1, a[0]], wet); quad([x, S + 1.1, a[0]], [x, S + 1.1, a[1]], [x, D, a[1]], [x, D, a[0]], conc); }

// Four-legged armour units heaped against the sea side and round the heads.
const leg = (p, d, r, c) => {   // three-sided, tapering to a blunt tip
  const u = Math.abs(d[1]) > .9 ? [1, 0, 0] : [d[2], 0, -d[0]], l = Math.hypot(...u), n = u.map(v => v / l), m = [d[1] * n[2] - d[2] * n[1], d[2] * n[0] - d[0] * n[2], d[0] * n[1] - d[1] * n[0]];
  const at = (k, t, f) => { const a = k * 2.0944, q = Math.cos(a) * f, w = Math.sin(a) * f; return p.map((v, i) => v + d[i] * r * t + n[i] * q + m[i] * w); };
  for (let k = 0; k < 3; k++) quad(at(k, 0, r * .44), at(k + 1, 0, r * .44), at(k + 1, 1, r * .3), at(k, 1, r * .3), c);
  addTri(b, at(0, 1, r * .3), at(1, 1, r * .3), at(2, 1, r * .3), c, 0);
};
const unit = (x, y, z, r) => {
  const yaw = b.rng() * 6.283, c = jitter(b, 0x7f7e77, .22), up = b.rng() < .5 ? 1 : -1;
  for (let k = 0; k < 4; k++) {
    const a = yaw + k * 2.094, d = k === 3 ? [0, up, 0] : [Math.cos(a) * .94, -up * .33, Math.sin(a) * .94];
    leg([x, y, z], d, r, c);
  }
};
for (let x = -L - 3; x < L + 2; x += 4.3) for (const [z, y] of [[-W - 2, 1.3], [-W - 5.4, -.35]]) unit(x + b.rng(), S + y + b.rng() * .5, z - b.rng() * .8, 2.5);
for (const s of [-1, 1]) for (let z = -W; z <= W; z += 3.4) unit(s * (L + 5.6 + b.rng()), S + .5 + b.rng() * .6, z, 2.3);

// Round concrete towers: stepped plinth, tapered shaft, gallery, lantern.
const tower = (x, hex) => {
  const c = shade(hex, 1), P = (y0, y1, r0, r1, hex, bucket = 0, sides = 20) => addPolyFrustum(b, { cx: x, y0, y1, r0, r1, sides, hex, bucket });
  P(D, D + .5, 3.6, 3.6, conc); P(D + .5, D + 1, 3, 3, jitter(b, conc, .05));
  P(D + 1, D + 6, 1.62, 1.45, c); P(D + 6, D + 11, 1.45, 1.28, shade(hex, 1.04));
  P(D + 11, D + 11.5, 1.3, 2.1, shade(hex, .9)); P(D + 11.5, D + 11.75, 2.15, 2.15, c);
  P(D + 11.75, D + 12.4, .95, .95, c, 0, 12); P(D + 12.4, D + 13.6, .8, .8, 0xb9a878, GLOW, 12);
  P(D + 13.6, D + 13.75, 1.08, 1.08, c, 0, 12); P(D + 13.75, D + 14.4, 1.02, .2, c, 0, 12); P(D + 14.4, D + 15, .05, .04, steel, 0, 6);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; addStrut(b, [x + Math.cos(a) * .84, D + 12.4, Math.sin(a) * .84], [x + Math.cos(a) * .84, D + 13.6, Math.sin(a) * .84], .04, dark, 0); }
  handrail(b, Array.from({ length: 13 }, (_, k) => [x + Math.cos(k * Math.PI / 6) * 2.02, D + 11.75, Math.sin(k * Math.PI / 6) * 2.02]), { h: 1, step: 2, hex: steel, r: .025, rails: 3 });
  // Door and ladder on the sheltered side, small windows above it.
  addBox(b, x - .5, x + .5, D + 1, D + 3.1, 1.4, 1.72, dark, 0); addBox(b, x - .42, x + .42, D + 1.05, D + 3.02, 1.6, 1.75, steel, 0);
  for (const y of [5, 8.2]) { addBox(b, x - .24, x + .24, D + y, D + y + .7, 1.2, 1.56, dark, 0); }
  for (let k = 0; k < 3; k++) addBox(b, x - .9, x + .9, D, D + 1 - k * .33, 2.9 + k * .32, 3.22 + k * .32, conc, 0);
  // Solar panels and battery box beside the tower.
  const px = x + (x > 0 ? -5 : 5); addBox(b, px - .5, px + .5, D, D + 1.1, -1, -.3, steel, 0);
  quad([px - 1.1, D + 1.2, .9], [px + 1.1, D + 1.2, .9], [px + 1.1, D + 2.3, -.3], [px - 1.1, D + 2.3, -.3], 0x2a3a52); quad([px + 1.1, D + 1.18, .9], [px - 1.1, D + 1.18, .9], [px - 1.1, D + 2.28, -.3], [px + 1.1, D + 2.28, -.3], steel);
  for (const u of [-1, 1]) { addStrut(b, [px + u, D, .8], [px + u, D + 1.25, .8], .04, steel, 0); addStrut(b, [px + u, D, -.25], [px + u, D + 2.25, -.25], .04, steel, 0); }
};
tower(L, 0xa8332a); tower(-L, 0xc79a26);
// Landing steps and mooring fenders on the harbour side.
for (const x of [-L + 24, L - 24]) for (let k = 0; k < 10; k++) addBox(b, x + k * .42, x + (k + 1) * .42, S - .9, D - k * .42, W, W + 1.4, jitter(b, conc, .06), 0);
await finishModel(b, id, { quantum: .01 });
