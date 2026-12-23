// Jeonju National Museum, main building (opened 1990). Published: two storeys
// over one basement, 8,030 sq m, traditional style after a Joseon government
// office. The plan takes the 90 x 36 m mass and the splayed east forecourt of
// the open map outline: a tall middle hall between two lower wings whose
// gables face the court, all on a stone terrace that takes up the 5 m slope.
// Bays, roof heights, joinery and materials are estimated.
import { BOTH, GLOW, HUE, addBox, addQuad, addStrut, bar, column, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { addKoreanPine, addZelkovaTree } from './lib/heritage-park-kit.mjs';

const b = startModel(1990, [.68, .52, .3]), id = 'jeonju-national-museum';
const CX = 11, F = 5.6, G = 2, WING = 33.5, WZ = 6;     // axis of the front, terrace floor, forecourt, wing offset and centre
const wall = 0xb9ab91, granite = 0xa09a8e, pale = 0xbdb6a7, wood = 0x6a4a36, dark = 0x46362a, glass = 0x41535a;

// One window bay: stone dado, timber-toned frame, grid lattice over glass.
function windowBay(f, u0, u1, y0, y1, { lit = .4, sill = 1.1, nu = 4, nv = 3, d = 0, plain = false } = {}) {
  const a = u0 + .32, c = u1 - .32, y = y0 + sill, t = y1 - .3, on = b.rng() < lit;
  panel(b, f, a, c, y, t, d - .14, on ? shade(0xc9b98f, .85 + b.rng() * .2) : jitter(b, glass, .15), on ? GLOW : 0);
  if (plain) { // sides seen only from afar: flat frames
    for (const u of [a, c]) panel(b, f, u - .09, u + .09, y - .1, t + .1, d + .07, wood);
    for (const v of [y, t]) panel(b, f, a - .09, c + .09, v - .1, v + .1, d + .08, wood);
  } else {
    for (const u of [a, c]) bar(b, f, u - .09, u + .09, y - .1, t + .1, d - .14, d + .07, wood);
    for (const v of [y, t]) bar(b, f, a - .09, c + .09, v - .1, v + .1, d - .14, d + .09, wood);
  }
  for (let i = 1; i < nu; i++) { const u = a + (c - a) * i / nu; panel(b, f, u - .045, u + .045, y, t, d - .1, dark); }
  for (let j = 1; j < nv; j++) { const v = y + (t - y) * j / nv; panel(b, f, a, c, v - .04, v + .04, d - .09, dark); }
}
// Wall run: posts, tie beams, plaster fields and two storeys of windows.
function facade(f, U, y0, y1, bays, { mid = (y0 + y1) / 2 + .2, blind = () => false, plain = false } = {}) {
  const w = 2 * U / bays;
  panel(b, f, -U, U, y0 + .9, y1 - .9, 0, wall);
  for (let i = 0; i < bays; i++) {
    const u0 = -U + i * w, u1 = u0 + w;
    for (const [lo, hi, top] of [[y0 + .9, mid, 0], [mid + .5, y1 - .9, 1]]) {
      const shut = blind(i, top);
      if (shut) { bar(b, f, u0 + .7, u1 - .7, lo + .6, hi - .5, 0, .06, shade(wall, 1.12)); continue; }
      windowBay(f, u0, u1, lo, hi, { sill: top ? .35 : .5, d: .16, plain, nu: plain ? 3 : w > 4.5 ? 6 : 4, nv: plain ? 2 : top ? 3 : 4 });
    }
  }
  for (let i = 0; i <= bays; i++) { const u = -U + i * w; bar(b, f, u - .24, u + .24, y0, y1, -.05, .2, pale); }
  bar(b, f, -U, U, y0, y0 + .9, -.02, .14, granite);
  bar(b, f, -U, U, mid, mid + .5, -.02, .26, pale);
  bar(b, f, -U, U, y1 - .9, y1 - .45, -.02, .28, wood);
  panel(b, f, -U, U, y1 - .45, y1 + .6, .02, shade(wall, .9));
  // Bracket arms under the eaves, one per post and one between.
  for (let i = 0; i <= bays * 2; i += plain ? 2 : 1) {
    const u = -U + i * w / 2;
    bar(b, f, u - .16, u + .16, y1 - .45, y1 - .08, .02, .75, pale);
    if (!plain) bar(b, f, u - .55, u + .55, y1 - .08, y1 + .2, .3, .62, wood);
  }
}

// The gable (hapgak) of a hipped-gable roof, carried out over the end slope:
// short tiled verge, boarded triangle with a frame, and the ridge end.
function gable(high, { gx, zg, X, Z, seg, ridgeH, ridgeW, at }) {
  const run = (X - gx) / seg, x0 = gx - .1, x1 = gx + run + .55, xb = gx + run + .02, zz = zg + (Z - zg) / seg - .15, n = 5;
  const y = z => high(gx - .3, Math.min(z, zg)) - Math.max(0, z - zg) * .5 + .14, base = high(gx + run, zz) - .1;
  for (const s of BOTH) {
    const Q = (hex, ...p) => { const q = p.map(([x, h, z]) => at(s * x, h, z)); const e = q[1].map((v, i) => v - q[0][i]), g = q[2].map((v, i) => v - q[0][i]);
      return [q, e, g, hex]; };
    const put = (want, hex, ...p) => { const [q, e, g] = Q(hex, ...p), c = [e[1] * g[2] - e[2] * g[1], e[2] * g[0] - e[0] * g[2], e[0] * g[1] - e[1] * g[0]], o = at(0, 0, 0), w = at(s * want[0], want[1], want[2]).map((v, i) => v - o[i]);
      addQuad(b, ...(c[0] * w[0] + c[1] * w[1] + c[2] * w[2] < 0 ? q.reverse() : q), hex); };
    for (const k of BOTH) for (let i = 0; i < n; i++) {
      const a = zz * i / n, c = zz * (i + 1) / n, ya = y(a), yc = y(c);
      put([0, 1, 0], jitter(b, HUE.tile, .08), [x0, ya, k * a], [x1, ya, k * a], [x1, yc, k * c], [x0, yc, k * c]);
      put([1, 0, 0], HUE.lime, [x1, ya - .28, k * a], [x1, yc - .28, k * c], [x1, yc + .02, k * c], [x1, ya + .02, k * a]);
      put([1, 0, 0], HUE.ridge, [x1 + .01, ya - .02, k * a], [x1 + .01, yc - .02, k * c], [x1 + .01, yc + .26, k * c], [x1 + .01, ya + .26, k * a]);
      put([0, 1, 0], HUE.roll, [x1 - .5, ya + .27, k * a], [x1 + .02, ya + .27, k * a], [x1 + .02, yc + .27, k * c], [x1 - .5, yc + .27, k * c]);
      put([0, 0, -k], HUE.ridge, [x1 - .5, ya, k * a], [x1 - .5, ya + .27, k * a], [x1 - .5, yc + .27, k * c], [x1 - .5, yc, k * c]);
      put([0, -1, 0], 0x4a2c22, [xb - .1, ya - .28, k * a], [x1, ya - .28, k * a], [x1, yc - .28, k * c], [xb - .1, yc - .28, k * c]);
      put([1, 0, 0], jitter(b, i % 2 ? 0x8f806a : 0x857660, .06), [xb, Math.min(base, yc - .2), k * a], [xb, Math.min(base, yc - .2), k * c], [xb, yc - .2, k * c], [xb, ya - .2, k * a]);
    }
    const top = y(0);
    put([1, 0, 0], wood, [xb + .05, base, -.16], [xb + .05, base, .16], [xb + .05, top - .3, .16], [xb + .05, top - .3, -.16]);
    put([1, 0, 0], wood, [xb + .05, base + .7, -zz * .62], [xb + .05, base + .7, zz * .62], [xb + .05, base + .98, zz * .62], [xb + .05, base + .98, -zz * .62]);
    const p = at(s * x0, top, 0), q = at(s * (x1 + .12), top, 0), w = ridgeW / 2;
    const [ax, bx] = [p[0], q[0]].sort((m, o) => m - o), [az, bz] = [p[2], q[2]].sort((m, o) => m - o), tx = bx - ax < .01 ? w : 0, tz = bz - az < .01 ? w : 0;
    addBox(b, ax - tx, bx + tx, top - .2, top + ridgeH - .1, az - tz, bz + tz, HUE.ridge);
  }
}
const TILES = { rollR: .23, ridgeW: .55, gable: 0x8d7f69, ends: false };

// Terrace: coursed granite, a slab floor and a projecting forecourt landing.
stoneBase(b, CX - WING - 13.4, CX + WING + 13.4, 0, F, WZ - 20.4, WZ + 20, { course: 1.35, block: 3, hex: granite, cap: .28, lip: .12 });
stoneBase(b, CX - 13, CX + 13, 0, F, WZ + 19.5, WZ + 25, { course: 1.35, block: 3, hex: granite, cap: .28, lip: .12 });
paving(b, CX - 20.5, CX + 20.5, 21.6, 25.9, F + .015, { size: 2.4, hex: 0xa7a094 });
paving(b, CX - 12.8, CX + 12.8, 25.9, 30.9, F + .015, { size: 2.4, hex: 0xa7a094 });
// Grand stair in two flights either side of a planted ramp stone, with rails.
for (const s of BOTH) steps(b, { u: CX + s * 5.9, w: 9.2, edge: 31.12, y0: G - .7, y1: F, n: 26, tread: .36, hex: 0xa9a296, cheek: false, base: 0 });
{
  const z0 = 31.1, z1 = 31.1 + 26 * .36, lo = G - .55, hi = F + .06;
  const slab = (x0, x1, up, hex) => {
    addQuad(b, [x0, lo + up, z1], [x1, lo + up, z1], [x1, hi + up, z0], [x0, hi + up, z0], hex);
    addQuad(b, [x0, 0, z1], [x1, 0, z1], [x1, lo + up, z1], [x0, lo + up, z1], shade(hex, .9));
    addQuad(b, [x1, 0, z1], [x1, 0, z0], [x1, hi + up, z0], [x1, lo + up, z1], shade(hex, .84));
    addQuad(b, [x0, 0, z0], [x0, 0, z1], [x0, lo + up, z1], [x0, hi + up, z0], shade(hex, .84));
  };
  slab(CX - 1.3, CX + 1.3, .12, pale);
  for (let i = 0; i < 4; i++) { // carved panels on the ramp stone, plain
    const p = t => [lo + .14 + (hi - lo) * (1 - t), z0 + (z1 - z0) * t], [y0, a] = p(.06 + i * .235), [y1, c] = p(.06 + i * .235 + .19);
    addQuad(b, [CX - .95, y1, c], [CX + .95, y1, c], [CX + .95, y0, a], [CX - .95, y0, a], shade(granite, .82));
  }
  for (const s of BOTH) slab(CX + s * 10.85 - .35, CX + s * 10.85 + .35, .35, pale);
  for (const s of BOTH) handrail(b, [[CX + s * 5.9, hi, z0 + .2], [CX + s * 5.9, lo, z1 - .1]], { h: .95, step: 2, rails: 2, hex: 0x7d8385 });
}
// Granite balustrade along the terrace edge.
const rail = (p, q) => {
  const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.2), at = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); addBox(b, x - .13, x + .13, F, F + 1.12, z - .13, z + .13, pale); }
  addStrut(b, [p[0], F + .92, p[1]], [q[0], F + .92, q[1]], .085, granite); addStrut(b, [p[0], F + .42, p[1]], [q[0], F + .42, q[1]], .07, granite);
};
for (const s of BOTH) {
  rail([CX + s * 13.2, 25.8], [CX + s * (WING + 13.2), 25.8]);
  rail([CX + s * 12.8, 26.2], [CX + s * 12.8, 30.8]);
  rail([CX + s * 12.8, 30.8], [CX + s * 11.4, 30.8]);
}

// Middle hall: two storeys behind an open colonnade of eight columns.
const T = 14.4, hx = 21, zf = 17.2, zb = -12;
const front = (u, y, d = 0) => [CX + u, y, zf + d];
addBox(b, CX - hx, CX + hx, F, T + .8, zb, zf - .2, wall, 0);
{
  const n = 7, w = 2 * hx / n;
  for (let i = 0; i < n; i++) {
    const u0 = -hx + i * w, u1 = u0 + w, door = i > 1 && i < 5;
    if (door) {
      // Glazed entrance, floor to beam, with door leaves and a lit transom.
      for (let k = 0; k < 4; k++) {
        const a = u0 + .3 + k * (w - .6) / 4, c = a + (w - .6) / 4;
        panel(b, front, a, c, F + .05, F + 2.8, .02, jitter(b, 0x5d7178, .12), k % 3 ? GLOW : 0);
        panel(b, front, a, c, F + 3.1, 10.1, .02, shade(0xc7b78e, .85 + b.rng() * .2), GLOW);
        bar(b, front, a - .05, a + .05, F, 10.1, .02, .12, wood);
        for (const v of [.33, .67]) panel(b, front, a, c, F + 3.1 + v * 1.4 - .03, F + 3.1 + v * 1.4 + .03, .05, dark);
        panel(b, front, (a + c) / 2 - .02, (a + c) / 2 + .02, F + 3.1, 10.1, .05, dark);
        if (k < 4) bar(b, front, k % 2 ? a + .14 : c - .18, k % 2 ? a + .18 : c - .14, F + .9, F + 1.7, .04, .12, 0x9a9c98);
      }
      bar(b, front, u0, u1, F + 2.8, F + 3.1, .02, .2, wood);
    } else {
      bar(b, front, u0, u1, F, F + .9, 0, .14, granite);
      windowBay(front, u0, u1, F + .9, 10.1, { sill: .2, nu: 6, nv: 5, d: .16, lit: .6 });
    }
    bar(b, front, u0, u1, 10.1, 10.7, 0, .24, pale);
    windowBay(front, u0, u1, 10.7, 13.7, { sill: .3, nu: 6, nv: 3, d: .16, lit: .5 });
    bar(b, front, u0, u1, 13.7, T + .6, 0, .2, wood);
  }
  for (let i = 0; i <= n; i++) {
    const u = -hx + i * w, x = CX + u;
    bar(b, front, u - .28, u + .28, F, T, 0, .3, pale);
    column(b, x, 20.6, F, 13.1, .46, { hex: 0xb1a792, foot: granite, sides: 12, footH: .35 });
    // Cross beam back to the wall and a two-arm bracket at the head.
    addBox(b, x - .2, x + .2, 12.3, 12.85, 17.3, 20.6, wood, 0, { bottom: true });
    addBox(b, x - .75, x + .75, 13.1, 13.5, 20.3, 20.9, pale, 0, { bottom: true });
    addBox(b, x - .28, x + .28, 13.1, 13.95, 19.8, 21.75, pale, 0, { bottom: true });
    if (i < n) { addBox(b, x + w / 2 - .5, x + w / 2 + .5, 13.1, 13.5, 20.35, 20.85, pale, 0, { bottom: true });
      addBox(b, x + w / 2 - .28, x + w / 2 + .28, 11.35, 11.9, 18.72, 19.28, 0xe2cf9c, GLOW, { bottom: true }); addStrut(b, [x + w / 2, 11.9, 19], [x + w / 2, 13.5, 19], .03, dark); }
  }
  addBox(b, CX - hx - .5, CX + hx + .5, 12.45, 13.1, 20.38, 20.82, wood, 0, { bottom: true });
  addBox(b, CX - hx - .5, CX + hx + .5, 13.5, 14.1, 20.38, 20.82, wood, 0, { bottom: true });
}
facade((u, y, d = 0) => [CX - u, y, zb - d], hx, F, T, 8, { plain: true, blind: (i, top) => !top });
for (const s of BOTH) { // clerestory walls above the wings
  const f = wallFrame(s > 0 ? 'right' : 'left', hx, CX, 2.6);
  panel(b, f, -14.6, 14.6, F, T + .8, .02, wall); bar(b, f, -14.6, 14.6, 13.3, 13.8, 0, .25, wood);
}
{
  const o = { ...TILES, X: 24.6, Z: 19, eave: 14.35, ridge: 22, gx: 14.4, zg: 7.6, lift: 1.05, sag: .34, pitch: 1.5, seg: 3, cx: CX, cz: 3.9, thick: .3, ridgeH: .8 };
  gable(tiledRoof(b, o).high, { ...o, at: (x, y, z) => [CX + x, y, 3.9 + z] });
}

// Wings, gable to the court, with a glazed gallery end.
for (const s of BOTH) {
  const cx = CX + s * WING, U = 11.2, V = 17.4, t = 11.3;
  addBox(b, cx - U + .05, cx + U - .05, F, t + .6, WZ - V + .05, WZ + V - .3, shade(wall, .8), 0);
  facade(wallFrame('front', V, cx, WZ), U, F, t, 5, { mid: 8.6, blind: i => i === 0 || i === 4 });
  facade(wallFrame('back', V, cx, WZ), U, F, t, 5, { mid: 8.6, plain: true, blind: (i, top) => !top });
  facade(wallFrame(s > 0 ? 'right' : 'left', U, cx, WZ), V, F, t, 7, { mid: 8.6, plain: true, blind: (i, top) => i % 3 === 0 && !top });
  // Only the front part of the inner side is free; the hall covers the rest.
  const f = wallFrame(s > 0 ? 'left' : 'right', U, cx, WZ + V - 3);
  facade(f, 3, F, t, 1, { mid: 8.6 });
  const o = { ...TILES, X: 19.8, Z: 13.3, eave: 11.3, ridge: 17.3, gx: 12.6, zg: 5.6, lift: .85, sag: .32, pitch: 2.1, seg: 3, cx, cz: WZ, turn: true, thick: .28, ridgeH: .66 };
  gable(tiledRoof(b, o).high, { ...o, at: (x, y, z) => [cx + z, y, WZ - x] });
}

// Forecourt planting on the terrace foot, and lamps on the landing.
for (const [x, z, k] of [[-19, 32, 1.1], [42, 32.5, 1]]) addKoreanPine(b, { x, z, y: .15, scale: .95 * k, seed: 5 + x * x });
for (const s of BOTH) for (const z of [27, 30]) {
  const x = CX + s * 11.6;
  addBox(b, x - .22, x + .22, F, F + .8, z - .22, z + .22, granite); addBox(b, x - .17, x + .17, F + .8, F + 1.25, z - .17, z + .17, 0xe5d3a4, GLOW); addBox(b, x - .32, x + .32, F + 1.25, F + 1.42, z - .32, z + .32, granite, 0, { bottom: true });
}
await finishModel(b, id, { quantum: .002, fine: 1.3 });
