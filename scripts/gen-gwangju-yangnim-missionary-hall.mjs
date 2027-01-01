// Owen Memorial Hall, 6 Baekseo-ro 70beon-gil, Yangnim-dong, Gwangju (1914).
// Published facts: square two-storey hall of grey brick in Dutch bond on a
// granite plinth, 275 m2 on the ground, arranged on the diagonal towards a
// pulpit corner; equal main porches with round brick arches and a granite
// keystone on the north and west sides, small doors by the corner on the east
// and south, flat-arched openings with granite sills, a hipped roof on mansard
// trusses covered in sheet metal, one chimney. The model front is north.
// Heights, bay count, roof pitches and porch size are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1914, [.68, .5, .26]), id = 'gwangju-yangnim-missionary-hall';
const G = 1.5, F = G + 1.05, CX = -1.5, CZ = -1.7, H = 8.3, L2 = F + 3.45, EY = F + 6.5, BY = EY + 2.5, RY = EY + 4.3;
const brick = 0x7c7c79, brickDark = 0x5f605f, mortar = 0x9a968c, granite = 0x9b958a, white = 0xcfc9bb, green = 0x4a5a50, pane = 0x46545a, roofC = 0x656b69, door = 0x5b4334;

// Brick wall as staggered stretcher panels, cut round the openings.
function masonry(f, U, y0, y1, holes, w, h) {
  const rows = Math.round((y1 - y0) / h), c = (y1 - y0) / rows;
  // Mortar behind, as strips between the openings.
  const ys = [...new Set([y0, y1, ...holes.flatMap(o => [o[2], o[3]])])].sort((p, q) => p - q);
  for (let i = 0; i + 1 < ys.length; i++) { let u = -U; const mid = (ys[i] + ys[i + 1]) / 2; for (const o of [...holes.filter(o => o[2] < mid && o[3] > mid).sort((p, q) => p[0] - q[0]), [U, U]]) { if (o[0] - u > .01) panel(b, f, u, o[0], ys[i], ys[i + 1], 0, mortar); u = o[1]; } }
  for (let j = 0; j < rows; j++) {
    const y = y0 + j * c + .008, t = y0 + (j + 1) * c - .008, cut = holes.filter(o => o[2] < t - .02 && o[3] > y + .02).sort((p, q) => p[0] - q[0]);
    let s = -U; for (const o of [...cut, [U, U]]) {
      const e = o[0]; if (e - s > .05) { let u = s; const off = j % 2 ? w / 2 : w; let next = s + off; while (u < e - .02) { const v = next > e - w * .3 ? e : next; panel(b, f, u + .006, v - .006, y, t, .014, jitter(b, brick, .13)); u = v; next = v + w; } }
      s = o[1];
    }
  }
}
// Twin sash window in a brick reveal: white frames, soldier lintel, granite sill.
function sash(f, u, w, y0, y1, lit) {
  const a = u - w / 2, c = u + w / 2, D = -.24;
  for (const [p, r] of [[a, 1], [c, 0]]) { const q = [f(p, y0, 0), f(p, y0, D), f(p, y1, D), f(p, y1, 0)]; addQuad(b, ...(r ? q : q.reverse()), brickDark); }
  addQuad(b, f(a, y1, D), f(c, y1, D), f(c, y1, 0), f(a, y1, 0), shade(brickDark, .7));
  panel(b, f, a, c, y0, y1, D, pane); const m = (y0 + y1) / 2;
  if (lit) for (const k of BOTH) panel(b, f, u + (k < 0 ? -w / 2 + .1 : .05), u + (k < 0 ? -.05 : w / 2 - .1), m, y1 - .1, D + .01, 0x8f9a94, GLOW);
  for (const [p, q] of [[a, a + .09], [c - .09, c], [u - .045, u + .045]]) bar(b, f, p, q, y0, y1, D, D + .1, white);
  for (const y of [y0, m - .04, y1 - .09]) bar(b, f, a, c, y, y + .09, D, D + .09, white);
  for (const k of BOTH) { panel(b, f, u + k * w / 4 - .014, u + k * w / 4 + .014, y0, y1, D + .03, white); } for (const y of [(y0 + m) / 2, (m + y1) / 2]) panel(b, f, a, c, y - .014, y + .014, D + .034, white);
  bar(b, f, a - .14, c + .14, y0 - .16, y0, -.1, .1, granite);
  const n = 9, W = w + .5; for (let i = 0; i < n; i++) { const p = u - W / 2 + i * W / n, lift = .1 * (1 - ((i - 4) / 4.5) ** 2); panel(b, f, p + .006, p + W / n - .006, y1 + .0, y1 + .27 + lift, .03, jitter(b, brickDark, .1)); }
}
const N = 5, W = 1.25, S1 = [F + .95, F + 2.75], S2 = [L2 + .75, L2 + 2.5];
const wf = name => wallFrame(name, H, CX, CZ);
// Panelled double door in a frame with a glazed transom, set at depth D.
function leaves(f, u, w, t, D) {
  panel(b, f, u - w, u + w, F, t, D, shade(door, .7)); const lw = w - .1;
  for (const k of BOTH) { const a = u + (k < 0 ? -lw : .015), c = a + lw - .015; bar(b, f, a, c, F + .04, F + 2.1, D, D + .06, door); for (const [p, q] of [[.14, .66], [.8, 1.06], [1.2, 1.96]]) { panel(b, f, a + .1, c - .1, F + p, F + q, D + .066, shade(door, .72)); panel(b, f, a + .15, c - .15, F + p + .05, F + q - .05, D + .07, shade(door, 1.15)); } bar(b, f, u + k * .08 - .02, u + k * .08 + .02, F + .95, F + 1.15, D + .06, D + .12, 0x9a8455); }
  bar(b, f, u - w, u + w, F + 2.1, F + 2.2, D, D + .12, white); for (const k of BOTH) { panel(b, f, u + (k < 0 ? -lw : .03), u + (k < 0 ? -.03 : lw), F + 2.26, t - .09, D + .02, 0x8f9a94, GLOW); bar(b, f, u + k * (w - .05) - .05, u + k * (w - .05) + .05, F, t, D, D + .13, white); } bar(b, f, u - w, u + w, t - .09, t, D, D + .13, white);
}
const stepsAt = (f, u, w, d0, n = 6) => { for (let k = 0; k < n; k++) bar(b, f, u - w, u + w, k === n - 1 ? G - .7 : F - (k + 2) * .175 - .02, F - k * .175 - .02, d0 - .02, d0 + (k + 1) * .33, shade(granite, k % 2 ? 1.05 : .94)); };
const side = (name, porch, corner) => {
  const f = wf(name), U = H, w = 2 * (U - .7) / N, at = i => -U + .7 + (i + .5) * w, holes = [], front = porch;
  const small = [-.45, .45, L2 + .95, L2 + 2.35], dU = corner * (U - 1.55);
  for (let i = 0; i < N; i++) { const u = at(i); if (porch && i === 2) { holes.push(small, [-.95, .95, F, F + 2.9]); continue; } holes.push([u - W / 2, u + W / 2, ...S2]); if (!(corner && Math.abs(u - dU) < 1.6)) holes.push([u - W / 2, u + W / 2, ...S1]); }
  if (corner) holes.push([dU - .6, dU + .6, F, F + 2.7]);
  masonry(f, U, F, EY, holes, front ? .58 : .95, front ? .2 : .32);
  for (const [a, c, y0, y1] of holes) { if (y0 > F + .5) sash(f, (a + c) / 2, c - a, y0, y1, b.rng() < .5); }
  if (corner) { for (const [p, r] of [[dU - .6, 1], [dU + .6, 0]]) { const q = [f(p, F, 0), f(p, F, -.3), f(p, F + 2.7, -.3), f(p, F + 2.7, 0)]; addQuad(b, ...(r ? q : q.reverse()), brickDark); } leaves(f, dU, .6, F + 2.7, -.3); for (let i = 0; i < 9; i++) { const p = dU - .85 + i * 1.7 / 9; panel(b, f, p + .006, p + .183, F + 2.7, F + 3.0, .03, jitter(b, brickDark, .1)); } stepsAt(f, dU, .95, 0); }
  // Brick corbels carry the sill of the small window over the porch.
  if (porch) for (let j = 0; j < 3; j++) bar(b, f, -.35 - j * .12, .35 + j * .12, L2 + .4 + j * .13, L2 + .53 + j * .13, 0, .06 + j * .06, jitter(b, j % 2 ? brick : brickDark, .06));
  bar(b, f, -U, U, L2 - .12, L2 + .02, 0, .08, brickDark); bar(b, f, -U, U, L2 + .02, L2 + .12, 0, .13, shade(brick, 1.1));
  for (const k of BOTH) bar(b, f, k * (U - .35) - .35, k * (U - .35) + .35, F, EY - .3, 0, .1, shade(brick, .92));
  for (let j = 0; j < 3; j++) bar(b, f, -U - .05, U + .05, EY - .42 + j * .14, EY - .28 + j * .14, 0, .07 + j * .07, jitter(b, j % 2 ? brickDark : brick, .05));
  for (let j = 0; j < 2; j++) { const m = 13, a = 2 * U / m; for (let i = 0; i < m; i++) panel(b, f, -U + i * a + .01, -U + (i + 1) * a - .01, G - .05 + j * .5, G + .43 + j * .5, .11, jitter(b, granite, .09)); }
  panel(b, f, -U - .1, U + .1, 0, F - .08, .1, shade(granite, .62)); bar(b, f, -U - .14, U + .14, F - .1, F + .03, 0, .15, shade(granite, 1.1));
  if (porch) entrance(f);
};
// Main porch: brick box, round arch with a granite keystone, boarded ceiling.
function entrance(f) {
  const D = 2.35, P = 1.9, R = 1.1, sy = F + 1.95, top = F + 3.55, n = 14;
  leaves(f, 0, .95, F + 2.9, -.3);
  const arc = (i, r) => { const t = Math.PI * (1 - i / n); return [r * Math.cos(t), sy + r * Math.sin(t)]; };
  const q2 = (p, q, r, t, d, hex) => addQuad(b, f(p[0], p[1], d), f(q[0], q[1], d), f(r[0], r[1], d), f(t[0], t[1], d), hex);
  for (let i = 0; i < n; i++) {
    const p = arc(i, R), q = arc(i + 1, R), v = arc(i, R + .3), w = arc(i + 1, R + .3), z = arc(i, R + .44), y = arc(i + 1, R + .44);
    q2([p[0] + .006, p[1]], [q[0] - .006, q[1]], w, v, D + .05, jitter(b, brickDark, .12)); q2(v, w, y, z, D + .09, jitter(b, brick, .06));
    addQuad(b, f(v[0], v[1], D + .05), f(w[0], w[1], D + .05), f(w[0], w[1], D + .09), f(v[0], v[1], D + .09), brickDark);
    addQuad(b, f(p[0], p[1], D + .05), f(p[0], p[1], D - .3), f(q[0], q[1], D - .3), f(q[0], q[1], D + .05), shade(brickDark, .9));
    q2([p[0], p[1]], [q[0], q[1]], [q[0], top], [p[0], top], D, brick);
  }
  bar(b, f, -.17, .17, sy + R - .08, sy + R + .56, D, D + .16, shade(granite, 1.12));
  for (const k of BOTH) {
    const a = k < 0 ? -P : R, c = k < 0 ? -R : P;
    for (let j = 0; j < 10; j++) for (let i = 0; i < 2; i++) { const m = (a + c) / 2 + (j % 2 ? .12 : -.12), y = F + j * .195; panel(b, f, i ? m + .006 : a + .006, i ? c - .006 : m - .006, y + .006, y + .189, D + .012, jitter(b, brick, .13)); }
    panel(b, f, a, c, F, top, D, mortar); for (let j = 0; j < 7; j++) panel(b, f, k < 0 ? a + .01 : c - .3, k < 0 ? a + .3 : c - .01, sy + j * .195 + .01, sy + j * .195 + .185, D + .012, jitter(b, brick, .13));
    bar(b, f, k * (R + .2) - .24, k * (R + .2) + .24, sy - .16, sy, D, D + .13, granite); addPolyFrustum(b, { cx: f(k * (P + .02), 0, D + .02)[0], cz: f(k * (P + .02), 0, D + .02)[2], y0: F - .1, y1: top + .1, r0: .13, r1: .13, sides: 10, hex: 0x4b5351, capTop: false });
    // Cheeks, with an opening on each side, and the inner faces.
    const g = (v, y, d = 0) => f(k * (P + d), y, k < 0 ? v : D - v); for (const [v0, v1, y0, y1] of [[0, .7, F, top], [1.65, D, F, top], [.7, 1.65, F, F + 1], [.7, 1.65, F + 2.4, top]]) { panel(b, g, v0, v1, y0, y1, 0, jitter(b, brick, .05)); const h = (v, y) => f(k * (P - .3), y, k < 0 ? D - v : v); const a0 = D - v1, a1 = D - v0; panel(b, h, a0, a1, y0, y1, 0, shade(brick, .85)); }
    bar(b, g, .62, 1.73, F + .92, F + 1.02, -.3, .07, granite); for (const v of [.7, 1.65]) { const q = [g(v, F + 1, 0), g(v, F + 1, -.3), g(v, F + 2.4, -.3), g(v, F + 2.4, 0)]; addQuad(b, ...(v < 1 ? q : q.reverse()), brickDark); }
    for (let j = 0; j < 8; j++) panel(b, g, 0, D, F + .2 + j * .42, F + .212 + j * .42, .004, mortar);
    bar(b, f, k * (R + .55) - .16, k * (R + .55) + .16, G - .7, F - .04, D, D + .55, granite); bar(b, f, k * (R + .55) - .16, k * (R + .55) + .16, G - .7, G + .5, D + .5, D + 2.1, granite); handrail(b, [f(k * (R + .55), F - .04, D + .15), f(k * (R + .55), F - .04, D + .5), f(k * (R + .55), G + .5, D + 2)], { h: .85, rails: 2, step: 1.7, r: .025, hex: 0x3e4444 });
  }
  bar(b, f, -P, P, G - .7, F, 0, D, granite); stepsAt(f, 0, R + .4, D);
  for (let i = 0; i < 6; i++) { const y = top - .12, d0 = i * D / 6, d1 = d0 + D / 6 - .02; addQuad(b, f(-P + .3, y, d0), f(P - .3, y, d0), f(P - .3, y, d1), f(-P + .3, y, d1), jitter(b, 0x8a6d4e, .12)); }
  bar(b, f, -.13, .13, top - .34, top - .12, 1.1, 1.36, 0xf2dca8, GLOW);
  // Brick cornice and a low hipped roof of sheet metal.
  for (let j = 0; j < 3; j++) bar(b, f, -P - .05 - j * .05, P + .05 + j * .05, top - .2 + j * .12, top - .08 + j * .12, 0, D + .06 + j * .06, jitter(b, j % 2 ? brickDark : brick, .05));
  const y = top + .16, e = P + .3, d = D + .32, r = .8, yr = y + .72; bar(b, f, -e, e, y, y + .1, 0, d, white);
  addQuad(b, f(-e, y + .1, d), f(e, y + .1, d), f(r, yr, .9), f(-r, yr, .9), roofC); addQuad(b, f(-r, yr, .9), f(r, yr, .9), f(r, yr, 0), f(-r, yr, 0), roofC); addQuad(b, f(e, y + .1, d), f(e, y + .1, 0), f(r, yr, 0), f(r, yr, .9), shade(roofC, .93)); addQuad(b, f(-e, y + .1, 0), f(-e, y + .1, d), f(-r, yr, .9), f(-r, yr, 0), shade(roofC, .93));
}
side('front', true, 0); side('right', true, 0); side('back', false, 1); side('left', false, -1);

// Two-pitch hipped roof of standing-seam sheet, small flat ridge, one chimney.
const E0 = H + .75, E1 = 6.3, E2 = .9;
for (const name of ['front', 'right', 'back', 'left']) {
  const f = wallFrame(name, 0, CX, CZ), n = 18, P = (v, h, y) => f(v * h, y, h);
  for (let i = 0; i < n; i++) { const a = -1 + 2 * i / n, c = a + 2 / n;
    for (const [h0, y0, h1, y1, m] of [[E0, EY + .1, E1, BY, 2], [E1, BY, E2, RY, 2]]) for (let k = 0; k < m; k++) { const t0 = k / m, t1 = (k + 1) / m, hh = t => h0 + (h1 - h0) * t, yy = t => y0 + (y1 - y0) * t; addQuad(b, P(a, hh(t0), yy(t0)), P(c, hh(t0), yy(t0)), P(c, hh(t1), yy(t1)), P(a, hh(t1), yy(t1)), jitter(b, roofC, .06)); }
    // Seams run straight up the slope and stop at the hip.
    const u = a * E0; if (i) { const hTop = Math.max(Math.abs(u) + .05, E1), g = (h, y, k, d) => f(u + k * .03, y + d, h), sl = h => EY + .1 + (E0 - h) / (E0 - E1) * (BY - EY - .1); for (const k of BOTH) { const q = [g(E0, EY + .1, k, 0), g(hTop, sl(hTop), k, 0), g(hTop, sl(hTop), 0, .07), g(E0, EY + .1, 0, .07)]; addQuad(b, ...(k < 0 ? q.reverse() : q), shade(roofC, .85)); } }
  }
  const hip = [[E0, EY + .1], [E1, BY], [E2, RY]]; for (let i = 0; i < 2; i++) for (const k of BOTH) { const [p, q] = [hip[i], hip[i + 1]], v = (h, y, o, d) => f(h - (k > 0 ? o : 0), y + d, h - (k < 0 ? o : 0)); const r = [v(p[0], p[1], .2, .03), v(q[0], q[1], .2, .03), v(q[0], q[1], 0, .12), v(p[0], p[1], 0, .12)]; addQuad(b, ...(k > 0 ? r.reverse() : r), 0x4a504f); }
  bar(b, f, -E1, E1, BY - .05, BY + .06, E1 - .1, E1 + .07, 0x4a504f);
  const g = wallFrame(name, E0, CX, CZ); panel(b, g, -E0, E0, EY - .16, EY + .1, 0, white); addQuad(b, g(-E0, EY - .16, -.8), g(E0, EY - .16, -.8), g(E0, EY - .16, 0), g(-E0, EY - .16, 0), shade(white, .85)); bar(b, g, -E0 - .1, E0 + .1, EY + .02, EY + .15, 0, .13, 0x4b5351);
  for (const k of [-1]) bar(b, g, k * (H - .2) - .06, k * (H - .2) + .06, G, EY - .1, -.62, -.5, 0x4b5351);
}
addBox(b, CX - E2, CX + E2, RY - .1, RY + .08, CZ - E2, CZ + E2, 0x4a504f);
{ const x = CX - 4.6, z = CZ - 4.6; addBox(b, x - .5, x + .5, BY - .6, RY + .5, z - .5, z + .5, brick); for (let k = 0; k < 9; k++) addBox(b, x - .505, x + .505, BY + .3 + k * .22, BY + .312 + k * .22, z - .505, z + .505, mortar); addBox(b, x - .6, x + .6, RY + .4, RY + .66, z - .6, z + .6, brickDark); for (const k of BOTH) addPolyFrustum(b, { cx: x + k * .2, cz: z, y0: RY + .66, y1: RY + .95, r0: .13, r1: .11, sides: 8, hex: 0x7d5a47 }); }

// Name board beside the north porch, stone marker, planting and paved strip.
{ const f = wf('front'); bar(b, f, 2.1, 5.7, L2 - .02 + .16, L2 + .6, .02, .1, 0x4a3b2e); signText(b, f, '오웬기념각', 3.9, L2 + .2, .34, { d: .108, hex: 0xe6ddc6, gap: .5 }); }
const ZF = CZ + H, XR = CX + H;
addBox(b, CX - H, 11, 0, G - .02, ZF, 11.8, 0x7a766d); addBox(b, XR, 11, 0, G - .02, CZ - H, ZF, 0x7a766d); paving(b, CX - H, 11, ZF + .15, 11.8, G + .012, { size: 1.3, hex: 0x97928a, bed: false }); paving(b, XR + .15, 11, CZ - H, ZF + .15, G + .012, { size: 1.3, hex: 0x97928a, bed: false });
addBox(b, 3.4, 5.2, G, G + .28, ZF + 3, ZF + 3.6, granite); addBox(b, 3.55, 5.05, G + .28, G + 1.35, ZF + 3.18, ZF + 3.42, 0x5a5d5e); { const g = wallFrame('front', ZF + 3.42); signText(b, g, '광주 근대 건축', 4.3, G + 1.02, .16, { d: .01, hex: 0xd8d2c2, gap: .2 }); signText(b, g, '오웬기념각', 4.3, G + .62, .24, { d: .01, hex: 0xd8d2c2, gap: .3 }); }
let seed = 14; for (const [x0, x1] of [[-9.2, -5.2], [2.4, 6.2]]) { addBox(b, x0, x1, G, G + .2, ZF + .3, ZF + 1.1, granite); for (let i = 0; i < 4; i++) addBlob(b, { x: x0 + (i + .5) * (x1 - x0) / 4, y: G + .44, z: ZF + .7, rx: .46, ry: .36, rz: .34, midHex: i % 2 ? 0x434e38 : 0x4d563f, jit: .3, seed: seed += 7 }); }
await finishModel(b, id, { fine: 1, quantum: .001 });
