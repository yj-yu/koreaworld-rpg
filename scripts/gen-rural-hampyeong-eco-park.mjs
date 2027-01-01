// Hampyeong Natural Ecology Park, Hakdong-ro 1398-77, Daedong-myeon: the row of
// exhibition houses. The building tiles give every outline used here: an L-shaped
// hall of 42 m, a regular hexagon 31 m across, five long houses 33 m deep and two
// small blocks behind, all square to one axis. The county lists a butterfly and
// insect specimen hall, a subtropical plant house and three orchid houses; which
// outline is which, all heights, frames, the butterfly relief, the scrap-steel
// beetle and the name stone are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(1398, [.6, .54, .36]), id = 'rural-hampyeong-eco-park', G = 2.2;
const white = 0xc9cac4, steel = 0x8b9290, pane = 0x90a8a4, leaf = 0x5c6b52, brick = 0x8d6350, render = 0xc4bba8, slate = 0x565c60, timber = 0x86613f, base = 0x8d877c;
const DEM = `6.8 5.3 3.8 2.1 1 .7 1.1 1.7 2.2 2.8 3.7 5.1 6.2 5.9 4.8 3.4 1.5 .4 0 .5 1 1.6 2.1 2.9 4.2 4.9 5.2 4.4 2.9 1.2 0 -.3 .2 .7 1 1.5 2.1 3.4 4.1 4.6 3.7 2.3 .9 -.1 -.4 0 .5 .7 .9 1.6 2.7 3.5
4 3 1.7 .5 -.3 -.4 -.2 0 .4 .5 1.3 2.2 2.9 3.5 2.5 1.4 .3 -.4 -.4 -.3 -.3 0 .3 1.1 2 2.7 3.1 2.3 1.3 .3 -.3 -.3 -.3 -.4 -.3 .1 1 1.8 2 2.7 2.3 1.4 .6 0 .1 -.1 -.3 -.4 -.1 .6 1.2 1.1`.split(/\s+/).map(Number);
const ground = (x, z) => { const p = Math.max(0, Math.min(11.999, (x + 84) / 14)), q = Math.max(0, Math.min(6.999, (z + 24) / 8)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 13 + m]; return G + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l; return [l, (u, y, d = 0) => [p[0] + tx * u - tz * d, y, p[1] + tz * u + tx * d]]; };
const both = (p, q, r, s, hex, bucket) => addQuad(b, p, q, r, s, hex, bucket);
// Glazing rib: a low ridge of two faces, seen from above.
const rib = (p, q, w, hex = white) => {
  const l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, nx = -(q[2] - p[2]) / l * w, nz = (q[0] - p[0]) / l * w, e = (v, k, h) => [v[0] + nx * k, v[1] + h, v[2] + nz * k];
  addQuad(b, e(p, 1, 0), e(q, 1, 0), e(q, 0, w * 1.3), e(p, 0, w * 1.3), hex); addQuad(b, e(q, -1, 0), e(p, -1, 0), e(p, 0, w * 1.3), e(q, 0, w * 1.3), shade(hex, .85));
};
// Upright bar without its hidden ends.
const post = (f, u0, u1, y0, y1, d0, d1, hex) => { panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), shade(hex, .86)); addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), shade(hex, .86)); };
const pole = (p, q, w, hex) => addStrut(b, p, q, w, hex);
const glass = (lo) => { const k = b.rng(); return k < .3 ? [shade(0xa9b89f, .75 + b.rng() * .3), GLOW] : lo && k < .72 ? [jitter(b, leaf, .22), 0] : [jitter(b, pane, .14), 0]; };

// Long glasshouse, gable to the front: brick plinth, glazed walls, two roof slopes.
function house(x0, x1, z0, z1, F, eave, rise, { name, shadeNet = 0, bays = 6, arched = false }) {
  const cx = (x0 + x1) / 2, w = (x1 - x0) / 2, sill = F + .75, E = F + eave, L = z1 - z0, step = L / bays;
  addBox(b, x0 - .12, x1 + .12, 0, F + .04, z0 - .12, z1 + .12, base);
  // Roof profile from eave to ridge.
  const prof = arched ? [[1, 0], [.86, .42], [.5, .84], [0, 1]] : [[1, 0], [.5, .5], [0, 1]], at = (s, k, z, up = 0) => [cx + s * w * prof[k][0], E + rise * prof[k][1] + up, z];
  for (const s of BOTH) {
    const [, f] = s > 0 ? edge([x1, z1], [x1, z0]) : edge([x0, z0], [x0, z1]);
    panel(b, f, 0, L, F, sill, 0, brick); bar(b, f, 0, L, sill, sill + .1, 0, .1, white);
    for (let i = 0; i < bays; i++) {
      const u = i * step; const [h, k] = glass(true); panel(b, f, u, u + step / 2, sill, E, 0, h, k); const [h2, k2] = glass(true); panel(b, f, u + step / 2, u + step, sill, E, 0, h2, k2);
      const za = z0 + i * step, zb = za + step;
      for (let j = 0; j + 1 < prof.length; j++) { const net = shadeNet && j + 1 >= shadeNet, [h3, k3] = net ? [jitter(b, 0x4c5250, .1), 0] : glass(false), q = [at(s, j, za), at(s, j, zb), at(s, j + 1, zb), at(s, j + 1, za)]; both(...(s > 0 ? [q[1], q[0], q[3], q[2]].map((_, m) => [q[1], q[0], q[3], q[2]][m]) : q), h3, k3); }
    }
    for (let i = 0; i <= bays; i++) { post(f, i * step - .05, i * step + .05, sill, E, 0, .09, white); const z = z0 + i * step; for (let j = 0; j + 1 < prof.length; j++) rib(at(s, j, z, .05), at(s, j + 1, z, .05), .06); }
    for (let i = 0; i < bays; i++) panel(b, f, (i + .5) * step - .03, (i + .5) * step + .03, sill, E, .03, white);
    bar(b, f, -.1, L + .1, E - .08, E + .1, 0, .16, steel);
    for (let j = 1; j + 1 < prof.length; j++) rib(at(s, j, z0, .05), at(s, j, z1, .05), .05);
  }
  addBox(b, cx - .16, cx + .16, E + rise - .04, E + rise + .16, z0 - .1, z1 + .1, steel);
  // Ridge vents, some of them open.
  for (let i = 1; i < bays; i += 2) { const z = z0 + i * step + .15, y = E + rise + .06, o = .35 + (i % 3) * .22; for (const s of BOTH) both(...(q => s > 0 ? q : q.reverse())([[cx + s * .1, y, z], [cx + s * .1, y, z + step - .3].map((v, k) => k ? v : v), [cx + s * 1.15, y - o * .5 + .28, z + step - .3], [cx + s * 1.15, y - o * .5 + .28, z]]).reverse(), pane); }
  for (const side of ['front', 'back']) {
    const f = side === 'front' ? (u, y, d = 0) => [cx + u, y, z1 + d] : (u, y, d = 0) => [cx - u, y, z0 - d], n = 6, top = u => { const t = Math.abs(u) / w; for (let j = 0; j + 1 < prof.length; j++) if (t <= prof[j][0] && t >= prof[j + 1][0]) return E + rise * (prof[j][1] + (prof[j + 1][1] - prof[j][1]) * (prof[j][0] - t) / (prof[j][0] - prof[j + 1][0])); return E; };
    panel(b, f, -w, w, F, sill, 0, brick);
    for (let i = 0; i < n; i++) { const u = -w + i * w / 3, v = u + w / 3; const [h, k] = glass(true); panel(b, f, u, v, sill, E, 0, h, k); const [h2, k2] = glass(false); both(f(u, E), f(v, E), f(v, top(v)), f(u, top(u)), h2, k2); if (i) post(f, u - .05, u + .05, sill, top(u), 0, .08, white); }
    for (const s of BOTH) { post(f, s * w - .09, s * w + .09, F, E, 0, .1, white); for (let j = 0; j + 1 < prof.length; j++) pole(f(s * w * prof[j][0], E + rise * prof[j][1], .06), f(s * w * prof[j + 1][0], E + rise * prof[j + 1][1], .06), .09, white); }
    bar(b, f, -w, w, E - .07, E + .07, 0, .1, white); bar(b, f, -w, w, sill - .04, sill + .06, 0, .08, white);
    if (side === 'back') continue;
    // Porch with double doors and the house name.
    const g = (u, y, d = 0) => f(u, y, d + 1.3), H = F + 2.5;
    for (const s of BOTH) { const [, k] = s > 0 ? edge([cx + 1.25, z1 + 1.3], [cx + 1.25, z1]) : edge([cx - 1.25, z1], [cx - 1.25, z1 + 1.3]); panel(b, k, 0, 1.3, F, H, 0, jitter(b, pane, .1)); bar(b, k, .58, .68, F, H, 0, .05, white); post(g, s * 1.2 - .06, s * 1.2 + .06, F, H, -.1, .05, white); panel(b, g, s * .62 - .54, s * .62 + .54, F + .06, H - .3, 0, shade(pane, .75), GLOW); post(g, s * .1 - .04, s * .1 + .04, F, H - .3, 0, .06, white); post(g, s * .24 - .025, s * .24 + .025, F + .85, F + 1.5, .06, .12, steel); }
    addBox(b, cx - 1.5, cx + 1.5, H, H + .14, z1, z1 + 1.65, steel, 0, { bottom: true });
    bar(b, g, -1.4, 1.4, H - .3, H, -.05, .05, white);
    if (name) { const m = name.length * .5 + .35; bar(b, f, -m / 2, m / 2, H + .2, H + .82, 1.2, 1.3, 0x40604f); signText(b, f, name, 0, H + .32, .4, { d: 1.315, hex: 0xe4e0cf, gap: .14 }); }
    addBox(b, cx - 1.9, cx + 1.9, Math.max(0, ground(cx, z1 + 3) - .6), F + .02, z1, z1 + 2.2, 0x9a9488);
    for (let i = 1, k = Math.max(0, Math.round((F - ground(cx, z1 + 3)) / .17)); i < k; i++) addBox(b, cx - 1.9, cx + 1.9, 0, F - i * .17, z1 + 2.2 + (i - 1) * .32, z1 + 2.2 + i * .32, 0x9a9488);
  }
}
house(-28.3, -21.3, -16.3, 16.2, G + .15, 2.5, 1.6, { name: '풍란관', shadeNet: 2, arched: true });
house(-9.4, -.4, -15, 17.5, G + .45, 2.8, 2.1, { name: '동양란관' });
house(47.1, 57.7, -12.6, 20.4, G + 2.05, 3, 2.5, { name: '자생란관', arched: true });
house(67.2, 74.6, -12.1, 20.8, G + 3, 2.6, 1.7, { shadeNet: 1, arched: true });
house(83.4, 89.8, -12, 20.8, G + 3.7, 2.5, 1.5, {});

// Hexagonal plant house: glazed walls, six slopes and a lantern.
{
  const cx = 31.8, cz = -2.4, R = 15.9, F = G + .9, sill = F + .9, E = F + 5.2, S = E + 5.4, r = 3.2, P = (i, q) => { const a = i * Math.PI / 3; return [cx + Math.cos(a) * q, cz + Math.sin(a) * q]; };
  addPolyFrustum(b, { cx, cz, y0: 0, y1: F, r0: R + .35, r1: R + .35, sides: 6, hex: base, angleOff: 0 });
  for (let i = 0; i < 6; i++) {
    const p = P(i + 1, R), q = P(i, R), [l, f] = edge(p, q), front = i === 1, n = 5, w = l / n, tp = P(i + 1, r), tq = P(i, r);
    panel(b, f, 0, l, F, sill, 0, brick); bar(b, f, 0, l, sill - .05, sill + .1, 0, .12, white);
    for (let k = 0; k < n; k++) for (const [y0, y1, lo] of [[sill, F + 3.1, 1], [F + 3.1, E, 0]]) { const [h, g] = glass(lo); panel(b, f, k * w, k * w + w, y0, y1, 0, h, g); }
    for (let k = 0; k <= n; k++) post(f, k * w - .07, k * w + .07, sill, E, 0, k % n ? .12 : .2, white);
    bar(b, f, 0, l, F + 3.04, F + 3.16, 0, .1, white); bar(b, f, -.15, l + .15, E - .12, E + .16, -.05, .3, steel);
    // Roof slope cut in three rings.
    const on = (t, u) => { const A = [p[0] + (tp[0] - p[0]) * t, p[1] + (tp[1] - p[1]) * t], B = [q[0] + (tq[0] - q[0]) * t, q[1] + (tq[1] - q[1]) * t]; return [A[0] + (B[0] - A[0]) * u, E + .12 + (S - E) * t, A[1] + (B[1] - A[1]) * u]; };
    for (let k = 0; k < 3; k++) for (let m = 0; m < n; m++) { const [h, g] = glass(false); both(on(k / 3, m / n), on(k / 3, (m + 1) / n), on((k + 1) / 3, (m + 1) / n), on((k + 1) / 3, m / n), h, g); }
    const up = v => [v[0], v[1] + .06, v[2]];
    for (let m = 1; m < n; m++) rib(up(on(0, m / n)), up(on(1, m / n)), .05);
    for (let k = 1; k < 3; k++) rib(up(on(k / 3, 0)), up(on(k / 3, 1)), .05);
    rib(up(on(0, 0)), up(on(1, 0)), .15, white);
    // Lantern.
    const [m, g] = edge(tp, tq); panel(b, g, 0, m, S, S + 1.4, 0, shade(pane, .85), GLOW); for (const u of [0, m / 3, 2 * m / 3, m]) post(g, u - .05, u + .05, S, S + 1.4, 0, .08, white); bar(b, g, -.2, m + .2, S + 1.4, S + 1.56, -.1, .35, steel);
    addTri(b, [tp[0], S + 1.56, tp[1]], [tq[0], S + 1.56, tq[1]], [cx, S + 2.9, cz], slate);
    if (front) {   // entrance on the side towards the path
      const c = l / 2; for (const s of BOTH) { addBox(b, cx + s * 2.6 - .2, cx + s * 2.6 + .2, F, F + 3.3, cz + 13.77 + 3, cz + 13.77 + 3.4, brick); panel(b, f, c + s * .95 - .85, c + s * .95 + .85, F + .06, F + 2.6, .14, 0x7f938f, GLOW); bar(b, f, c + s * .95 - .9, c + s * .95 + .9, F + 2.6, F + 2.75, .1, .2, white); for (const u of [.08, 1.82]) post(f, c + s * u - .05, c + s * u + .05, F, F + 2.6, .1, .2, white); }
      addBox(b, cx - 3.4, cx + 3.4, F + 3.3, F + 3.55, cz + 13.77, cz + 17.6, slate, 0, { bottom: true });
      const y = F + 3.55, g = (u, v, d = 0) => [cx + u, v, cz + 17.5 + d]; bar(b, g, -3, 3, y, y + .95, -.12, 0, 0x3f5f4e); signText(b, g, '아열대식물관', 0, y + .2, .6, { d: .02, hex: 0xe6e1cd, gap: .14 });
      addBox(b, cx - 3.4, cx + 3.4, 0, F, cz + 13.77, cz + 17.7, 0x9a9488); for (let k = 1; k < 5; k++) addBox(b, cx - 3.4, cx + 3.4, 0, F - k * .17, cz + 17.7 + (k - 1) * .34, cz + 17.7 + k * .34, 0x9a9488);
    }
  }
}

// L-shaped specimen hall on its terrace.
{
  const F = G + 2.2, H = F + 5, A = F + 6.7, hall = [[-89.1, -3.5], [-60, -3.5], [-60, 9.5], [-46.6, 9.5], [-46.6, -8], [-47.8, -8], [-47.8, -18.8], [-89.1, -18.8]];
  hall.forEach((p, i) => {
    const q = hall[(i + 1) % hall.length], [l, f] = edge(p, q);
    panel(b, f, 0, l, 0, F, 0, base); if (l < 3.2) { panel(b, f, 0, l, F, i > 2 ? A : H, 0, render); return; }
    const n = Math.max(1, Math.round(l / 3.4)), w = l / n, T = i > 0 && i < 4 ? A : H;
    panel(b, f, 0, l, F, T, 0, render); for (let k = 0; k <= n; k++) panel(b, f, Math.max(0, k * w - .02), Math.min(l, k * w + .02), F, T, .01, shade(render, .7));
    bar(b, f, -.05, l + .05, F - .02, F + .3, 0, .06, 0x77716a);
    if (i === 1 || i === 2) return;
    for (let k = 0; k < n; k++) if (i !== 6 || k % 2) {
      const u = k * w + .55, v = k * w + w - .55, lo = i === 0 ? F + .9 : F + 2.6, hi = F + 4;
      panel(b, f, u, v, lo, hi, .03, jitter(b, 0x4d6268, .15), b.rng() < .45 ? GLOW : 0); for (const [a, c, y0, y1] of [[u - .08, v + .08, hi, hi + .1], [u - .08, v + .08, lo - .1, lo]]) bar(b, f, a, c, y0, y1, 0, .14, white); for (const a of [u - .08, (u + v) / 2 - .03, v]) post(f, a, a + .08, lo, hi, .02, .11, white);
    }
    if (i === 0) for (let k = 0; k < n; k++) for (let m = 0; m < 3; m++) post(f, k * w - .3 + m * .22, k * w - .2 + m * .22, F + .3, H - .1, .02, .16, timber);
  });
  // Standing-seam gable roofs over both arms.
  const roof = (x0, x1, z0, z1, rise, turn, H) => {
    const at = turn ? (u, y, v) => [(x0 + x1) / 2 + v, y, u] : (u, y, v) => [u, y, (z0 + z1) / 2 + v], [a, c, h] = turn ? [z0, z1, (x1 - x0) / 2] : [x0, x1, (z1 - z0) / 2], n = Math.round((c - a) / 2.2);
    for (const s of BOTH) {
      const Q = (...v) => both(...((s > 0) !== !!turn ? v : v.reverse()), slate);
      Q(at(a, H, s * h), at(c, H, s * h), at(c, H + rise, 0), at(a, H + rise, 0)); both(...((s > 0) !== !!turn ? [at(a, H - .3, s * h), at(c, H - .3, s * h), at(c, H, s * h), at(a, H, s * h)] : [at(c, H - .3, s * h), at(a, H - .3, s * h), at(a, H, s * h), at(c, H, s * h)]), white);
      both(...((s > 0) !== !!turn ? [at(c, H - .3, s * h), at(a, H - .3, s * h), at(a, H - .3, s * (h - 1.05)), at(c, H - .3, s * (h - 1.05))] : [at(a, H - .3, s * h), at(c, H - .3, s * h), at(c, H - .3, s * (h - 1.05)), at(a, H - .3, s * (h - 1.05))]), 0x8b8479);
      for (const e of [a, c - 1.1]) both(...((s > 0) !== !!turn ? [at(e + 1.1, H - .08, s * h), at(e, H - .08, s * h), at(e, H + rise - .08, 0), at(e + 1.1, H + rise - .08, 0)] : [at(e, H - .08, s * h), at(e + 1.1, H - .08, s * h), at(e + 1.1, H + rise - .08, 0), at(e, H + rise - .08, 0)]), 0x8b8479);
      for (let i = 1; i < n; i++) { const u = a + (c - a) * i / n; for (const k of BOTH) both(...((s > 0) === (k > 0) === !turn ? [at(u - .05 * k, H, s * h), at(u, H + .1, s * h), at(u, H + rise + .1, 0), at(u - .05 * k, H + rise, 0)] : [at(u, H + .1, s * h), at(u - .05 * k, H, s * h), at(u - .05 * k, H + rise, 0), at(u, H + rise + .1, 0)]), shade(slate, k > 0 ? 1.25 : .8)); }
      const e = s > 0 ? c : a, i = e - s * 1.1; // gable wall under the verge
      const t = (v, u = i) => at(u, H + rise * (1 - Math.abs(v) / h) - .02, v), lo = v => at(i, H, v), o = (s > 0) !== !!turn ? 1 : -1;
      both(...(o > 0 ? [lo(h - .9), lo(0), t(0), t(h - .9)] : [lo(0), lo(h - .9), t(h - .9), t(0)]), render); both(...(o > 0 ? [lo(0), lo(-h + .9), t(-h + .9), t(0)] : [lo(-h + .9), lo(0), t(0), t(-h + .9)]), render);
      for (const k of BOTH) pole(at(e, H - .1, k * h), at(e, H + rise - .1, 0), .17, white);
    }
  };
  roof(-90.1, -46.8, -19.8, -2.5, 2.7, false, H); roof(-61, -45.6, -11, 10.6, 2.4, true, A);
  // Front gable: glazed entrance below, butterfly relief above.
  const cx = -53.3, f = (u, y, d = 0) => [cx + u, y, 9.5 + d];
  for (let k = 0; k < 6; k++) { panel(b, f, -4.5 + k * 1.5, -3 + k * 1.5, F + .05, F + 2.7, .03, k === 2 || k === 3 ? 0x71868a : jitter(b, 0x4d6268, .1), k === 2 || k === 3 ? GLOW : 0); post(f, -4.5 + k * 1.5 - .05, -4.5 + k * 1.5 + .05, F, F + 2.7, .03, .14, white); }
  post(f, 4.45, 4.55, F, F + 2.7, .03, .14, white); addBox(b, cx - 5.4, cx + 5.4, F + 2.75, F + 3, 9.4, 12.6, slate, 0, { bottom: true }); for (const s of BOTH) addBox(b, cx + s * 5 - .13, cx + s * 5 + .13, F, F + 2.75, 12.1, 12.36, timber);
  bar(b, f, -4.6, 4.6, F + 3, F + 3.85, 2.9, 3, 0x6e4c34); signText(b, f, '나비곤충표본전시관', 0, F + 3.16, .58, { d: 3.02, hex: 0xe8dfc8, gap: .12 });
  {   // two wings a side in tangent quads, veined and spotted
    const y = F + 6.1, W = [[[.12, .1], [1.4, 1.35], [2.55, 1.5], [2.5, .55], [1.5, .02], [.12, -.1]], [[.12, -.12], [1.45, -.08], [1.95, -.75], [1.3, -1.35], [.5, -.95]]];
    for (const s of BOTH) W.forEach((w, m) => {
      w = w.map(p => [p[0] * 1.25, p[1] * 1.25]); const c = [w.reduce((a, p) => a + p[0], 0) / w.length, w.reduce((a, p) => a + p[1], 0) / w.length], ring = (g, d, hex) => w.forEach((p, i) => { const q = w[(i + 1) % w.length], v = [c, p, q].map(e => f(s * (c[0] + (e[0] - c[0]) * g), y + c[1] + (e[1] - c[1]) * g, d)); addTri(b, ...(s > 0 ? [v[0], v[2], v[1]] : v), hex); });
      ring(1, .1, 0x33312f); ring(.84, .115, m ? 0xc09a3e : 0xcaa23c); ring(.36, .13, m ? 0x9c5a34 : 0x7e4a32);
    });
    bar(b, f, -.12, .12, y - 1, y + .55, .05, .24, 0x35302b); for (const s of BOTH) pole(f(s * .08, y + .5, .16), f(s * .75, y + 1.35, .16), .035, 0x35302b);
  }
  const gz = ground(cx, 17), n = Math.round((F - gz) / .17); addBox(b, cx - 5.6, cx + 5.6, 0, F, 9.5, 12.9, 0x9a9488);
  for (let k = 1; k < n; k++) addBox(b, cx - 4, cx + 4, 0, F - k * .17, 12.9 + (k - 1) * .33, 12.9 + k * .33, 0x9a9488);
}
// Two service blocks behind.
for (const [x0, x1, z0, z1, F] of [[-13.6, 7.9, -31.6, -22.1, G + 1.2], [48.4, 64.9, -28, -17.5, G + 3]]) {
  addBox(b, x0, x1, 0, F + 3.2, z0, z1, 0xada595); addBox(b, x0 - .4, x1 + .4, F + 3.2, F + 3.45, z0 - .4, z1 + .4, slate, 0, { bottom: true });
  const [l, f] = edge([x0, z1], [x1, z1]); for (let u = 1.2; u < l - 2; u += 3.3) { panel(b, f, u, u + 1.7, F + 1, F + 2.4, .02, 0x4d6268, u > 9 ? GLOW : 0); bar(b, f, u - .08, u + 1.78, F + .92, F + 1, 0, .12, white); bar(b, f, u + .81, u + .89, F + 1, F + 2.4, .02, .08, white); }
}

// Walk along the fronts, laid on the slope.
for (let i = 0; i < 25; i++) for (let j = 0; j < 2; j++) { const x0 = -62 + i * 6, x1 = x0 + 5.96, z0 = 24.5 + j * 2, z1 = z0 + 1.96, y = (x, z) => ground(x, z) + .06; addQuad(b, [x0, y(x0, z1), z1], [x1, y(x1, z1), z1], [x1, y(x1, z0), z0], [x0, y(x0, z0), z0], jitter(b, j ? 0x9c9486 : 0x8f7d6b, .08)); }
// Name stone.
{
  const x = 9, z = 22, g = ground(x, z), P = [[-3, 0], [-2.8, 1.5], [-1.4, 2.15], [.8, 1.95], [2.5, 1.55], [3.1, .4], [3, 0]], f = (u, y, d = 0) => [x + u, g + y, z + d];
  addBox(b, x - 3.5, x + 3.5, 0, g + .28, z - .9, z + 1, 0x7e786d); const o = P.map(p => [p[0], p[1] + .25]);
  for (let i = 1; i + 1 < o.length; i++) { addTri(b, f(o[0][0], o[0][1], .45), f(o[i + 1][0], o[i + 1][1], .45), f(o[i][0], o[i][1], .45), jitter(b, 0x9b948a, .02)); addTri(b, f(o[0][0], o[0][1], -.4), f(o[i][0], o[i][1], -.4), f(o[i + 1][0], o[i + 1][1], -.4), 0x857e74); }
  for (let i = 0; i + 1 < o.length; i++) addQuad(b, f(...o[i + 1], .45), f(...o[i + 1], -.4), f(...o[i], -.4), f(...o[i], .45), jitter(b, 0x928b80, .1));
  signText(b, f, '함평자연생태공원', 0, .95, .56, { d: .47, hex: 0x38352f, gap: .1, w: .13 });
}
// Rhinoceros beetle of scrap steel for the junk-art garden.
{
  const x = -36, z = 20.5, y = ground(x, z), rust = 0x7a4c33, iron = 0x545352, blob = (cx, cy, cz, rx, ry, rz, hex, n = 10, m = 5) => { const p = (i, j) => { const a = i / n * 6.28319, t = -1.35 + j / m * 2.7; return [cx + Math.cos(a) * Math.cos(t) * rx, cy + Math.sin(t) * ry, cz - Math.sin(a) * Math.cos(t) * rz]; }; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) addQuad(b, p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), jitter(b, hex, .2)); };
  addBox(b, x - 1.9, x + 1.9, 0, y + .35, z - 2.7, z + 2.9, 0x8d877c);
  blob(x, y + 1.45, z - .7, 1.15, .85, 1.75, rust); blob(x, y + 1.5, z + 1.2, .85, .7, .65, iron); blob(x, y + 1.3, z + 1.95, .42, .38, .42, rust, 8, 4);
  addBox(b, x - .035, x + .035, y + 2.1, y + 2.36, z - 2.1, z + .5, iron);
  const horn = [[0, 1.45, 2.25], [0, 1.75, 3], [0, 2.45, 3.45]]; for (let i = 0; i < 2; i++) addStrut(b, ...[horn[i], horn[i + 1]].map(p => [x + p[0], y + p[1], z + p[2]]), .13 - i * .03, iron); for (const s of BOTH) { addStrut(b, [x, y + 2.45, z + 3.45], [x + s * .42, y + 2.95, z + 3.6], .07, iron); addStrut(b, [x, y + 2, z + 1.4], [x + s * .1, y + 2.55, z + 1.95], .07, iron); }
  for (const s of BOTH) for (const [k, o] of [[1.1, .9], [-.3, .1], [-1.4, -.9]]) { const m = [x + s * 1.75, y + 1.35, z + k + o * .3]; addStrut(b, [x + s * .85, y + 1.05, z + k], m, .1, iron); addStrut(b, m, [x + s * 1.8, y + .36, z + k + o], .08, iron); }
}
await finishModel(b, id, { quantum: .004, fine: .8 });
