// The detached main breakwater of Seongsanpo harbour, Jeju, with a light on each
// head: a red tower (two red flashes every 6 s) in the east and a yellow one in
// the west, 585 m apart; the list of lights gives each a 15 m round concrete
// tower. Seen from above the breakwater is one long heap of concrete armour
// units, about 20 m wide, laid in rows, with no open deck, and it widens to 24 m
// at both heads. x runs west to east, -z is the open sea. Heights above the sea,
// the shape of the units, the painted bases and lantern details are estimated.
import { GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, handrail, jitter, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(3347, [.7, .5, .3]), id = 'seogwipo-seongsan-lighthouse';
const S = 3, D = S + 3.8, C = 1.5;   // sea level, foot of the towers, centre line of the heap
const conc = 0x9a9587, wet = 0x4a4b43, steel = 0x9aa0a1, dark = 0x3a3f42, XE = 297.7, XW = -297.7, TE = 290.5, TW = -288.6;
const quad = (p, q, r, s, hex, k = 0) => addQuad(b, p, q, r, s, hex, k);
const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const half = x => 9.6 + 2.4 * smooth((Math.abs(x) - 272) / 8);
// Height of the bed at x and at w across the heap.
const bed = (x, w) => { const H = half(x), k = Math.max(0, Math.min(1, Math.min((H - Math.abs(w)) / 4.6, (299 - Math.abs(x)) / 4))); return S - .5 + 3.1 * k; };

// Dark bed under the units.
const W = [-1, -.52, 0, .52, 1], xs = [XW - 1.4, -294, -280, -272]; for (let x = -238; x < 270; x += 34) xs.push(x); xs.push(272, 280, 294, XE + 1.4);
for (let i = 1; i < xs.length; i++) {
  const [x0, x1] = [xs[i - 1], xs[i]], p = (x, k) => { const w = W[k] * half(x); return [x, bed(x, w), C + w]; };
  for (let k = 1; k < 5; k++) quad(p(x0, k), p(x1, k), p(x1, k - 1), p(x0, k - 1), jitter(b, 0x615e54, .06));
  for (const k of [0, 4]) { const u = p(x0, k), v = p(x1, k), q = [[u[0], 0, u[2]], [v[0], 0, v[2]], v, u]; quad(...(k ? q : [q[1], q[0], q[3], q[2]]), wet); }
}
for (const s of [-1, 1]) { const x = s * 299.4, H = half(x) + C, G = C - half(x), q = [[x, 0, H], [x, 0, G], [x, S - .5, G], [x, S - .5, H]]; quad(...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), wet); }

// Armour units in rows: only the leg that stands up from each is drawn, tidy in
// the eastern two thirds and tumbled in the west.
const R = 7, near = (x, w) => Math.min(Math.hypot(x - TE, w - .8), Math.hypot(x - TW, w + .6)) < 4.9;
for (let j = 0; j < R; j++) for (let x = XW + (j % 2) * 1.6, i = 0; x < XE; x += 3.4, i++) {
  const old = x < -110 ? 1 : .22, H = half(x), px = x + (b.rng() - .5) * 1.1 * old, w = ((j + .5) / R * 2 - 1) * (H - .3) + (b.rng() - .5) * old;
  if (near(px, w)) continue;
  const y = bed(px, w), out = Math.max(0, Math.abs(w) - H + 4.6) / 4.6 * Math.sign(w), a = (i + j) % 2 * Math.PI + (b.rng() - .5) * 2.2 * old, r = 1.72 + b.rng() * .2, h = 1.35 + b.rng() * .35 * (1 + old) - Math.abs(out) * .3, lx = (b.rng() - .5) * 1.3 * old, lw = out * .9 + (b.rng() - .5) * .8 * old;
  const q = (k, f, t) => [px + lx * t + Math.cos(a + k * 2.0944) * r * f, y - .12 + h * t + Math.cos(a + k * 2.0944) * lx * t * -.25, C + w + lw * t + Math.sin(a + k * 2.0944) * r * f * .95], c = jitter(b, y + h < S + 1.7 ? 0x7b776b : conc, .13);
  for (let k = 0; k < 3; k++) quad(q(k + 1, 1, 0), q(k, 1, 0), q(k, .4, 1), q(k + 1, .4, 1), shade(c, .9 + k * .05));
  addTri(b, q(2, .4, 1), q(1, .4, 1), q(0, .4, 1), shade(c, 1.14));
}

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
for (const [x0, s] of [[XW, -1], [XE, 1]]) for (let i = 0; i < 7; i++) unit(x0 + s * .1 - s * (i % 2) * .5, S + .9 + b.rng() * .5, C - 10.8 + i * 3.6, 1.3 + b.rng() * .15);
for (const x0 of [TW, TE]) for (let i = 0; i < 9; i++) { const g = i * .7; unit(x0 + Math.cos(g) * 5, D - .5 + b.rng() * .3, C - .1 + Math.sin(g) * 4.8, 1.45); }

// Round concrete towers: block foundation, broad painted base, tapered shaft,
// gallery, lantern. The door and ladder face the harbour.
const tower = (x, z, hex) => {
  const c = shade(hex, 1), P = (y0, y1, r0, r1, hex, bucket = 0, sides = 20) => addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0, r1, sides, hex, bucket }), B = (x0, x1, y0, y1, z0, z1, hex) => addBox(b, x + x0, x + x1, y0, y1, z + z0, z + z1, hex, 0);
  B(-3.9, 3.9, S - .4, D, -3.9, 3.9, jitter(b, conc, .05)); B(-3.4, 3.4, D, D + .35, -3.4, 3.4, shade(conc, 1.1));
  P(D + .35, D + 2.3, 2.9, 2.75, c); P(D + 2.3, D + 2.42, 2.9, 2.9, shade(hex, .85));
  P(D + 2.42, D + 6.5, 1.6, 1.45, c); P(D + 6.5, D + 11, 1.45, 1.28, shade(hex, 1.04));
  P(D + 11, D + 11.5, 1.3, 2.1, shade(hex, .9)); P(D + 11.5, D + 11.75, 2.15, 2.15, c);
  P(D + 11.75, D + 12.4, .95, .95, c, 0, 12); P(D + 12.4, D + 13.6, .8, .8, 0xb9a878, GLOW, 12);
  P(D + 13.6, D + 13.75, 1.08, 1.08, c, 0, 12); P(D + 13.75, D + 14.4, 1.02, .2, c, 0, 12); P(D + 14.4, D + 15, .05, .04, steel, 0, 6);
  for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, X = x + Math.cos(a) * .84, Z = z + Math.sin(a) * .84; addStrut(b, [X, D + 12.4, Z], [X, D + 13.6, Z], .04, dark, 0); }
  const ring = (r, y, n) => handrail(b, Array.from({ length: n + 1 }, (_, k) => [x + Math.cos(k * 2 * Math.PI / n) * r, y, z + Math.sin(k * 2 * Math.PI / n) * r]), { h: 1, step: 2, hex: steel, r: .025, rails: 2 });
  ring(2.02, D + 11.75, 10); ring(2.72, D + 2.42, 10);
  B(-.5, .5, D + .35, D + 2.2, 2.6, 2.95, dark); B(-.42, .42, D + .4, D + 2.12, 2.8, 2.98, steel); B(-.45, .45, D + 2.42, D + 4.4, 1.3, 1.62, dark);
  for (const y of [5.9, 8.6]) B(-.24, .24, D + y, D + y + .7, 1.2, 1.55, dark);
  for (let k = 0; k < 3; k++) B(-.9, .9, D - .5, D + .35 - k * .28, 3.4 + k * .32, 3.72 + k * .32, conc);
  for (const s of [-1, 1]) addStrut(b, [x + 1.2 + s * .22, D + .35, z + 2.78], [x + 1.2 + s * .22, D + 3.4, z + 2.62], .03, steel, 0);
  for (let k = 0; k < 6; k++) addStrut(b, [x + .98, D + .7 + k * .36, z + 2.74], [x + 1.42, D + .7 + k * .36, z + 2.74], .02, steel, 0);
  // Solar panel on the base.
  const q = [[x - 2.3, D + 2.9, z + 1.5], [x - 1.2, D + 2.9, z + 2.2], [x - 1.5, D + 3.7, z + 1.5], [x - 2.5, D + 3.7, z + .8]]; quad(...q, 0x2a3a52); quad(q[1], q[0], q[3], q[2], steel); addStrut(b, [x - 1.9, D + 2.4, z + 1.45], [x - 1.9, D + 3.3, z + 1.45], .04, steel, 0);
};
tower(TE, 2.3, 0xb53a2c); tower(TW, .9, 0xc99a22);
await finishModel(b, id, { quantum: .01, fine: 1 });
