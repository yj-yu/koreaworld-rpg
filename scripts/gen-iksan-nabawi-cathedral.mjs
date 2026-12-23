// Nabawi Church, Iksan (1906 to 1907, brick work of 1916 to 1917). Published
// descriptions give a hanok of five by thirteen bays with a hipped-gable tile
// roof, open galleries along both sides, octagonal lights below the upper
// eaves and a Gothic brick bell tower on the front. The front follows a visitor
// photograph: a slim tower with grey brick corner piers in stages, red brick
// between, a round window, two louvred belfry slits and a bronze brown spire; a
// low brick arcade with small crosses on its posts, and the brick gable of the
// nave behind. Sizes are scaled by eye from that view and the mapped width.
// The ground falls 4 m from the back to the front, so a stone terrace and steps
// carry the entrance.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, paving, shade, startModel, steps, stoneBase, tiledRoof, wallFrame } from './lib/honam-kit.mjs';
import { archHole, archOpening, brickWall, corbels } from './lib/brick-heritage-kit.mjs';

const b = startModel(1906), id = 'iksan-nabawi-cathedral';
const RED = 0x92503f, GREY = 0x7d776d, STONE = 0xa8a195, WOOD = 0x6b4530, LIME = 0xd8d0c0, LEAD = 0x75796f, BRONZE = 0x66543f;
const G = 1.5, F = 1.95, W = 6.1, A = 4.7, C = 3.6, Z0 = -17.6, Z1 = 13.4, BAYS = 13, bay = (Z1 - Z0) / BAYS;
const zc = i => Z0 + (i + .5) * bay, mid = (Z0 + Z1) / 2, half = (Z1 - Z0) / 2;

stoneBase(b, -W - .45, W + .45, 0, F, Z0 - .45, Z1 + .35, { course: .5, block: 3.4, hex: STONE });
addBox(b, -A + .3, A - .3, F, 5.6, Z0 + .3, Z1 - .3, 0x3f3029);
const win = { wall: RED, trim: GREY, rise: .42, seg: 4, band: .17, vert: 1, horiz: 2, sash: 0x6d5644, pane: 0xc4b48c, key: false, proud: .05, depth: .16 };
// Light arched window for the long walls behind the gallery: frame, pane and bars.
const lancet = (f, u, y, w, h) => { const r = w / 2, s = y + h - r, n = 4, p = (i, k, d) => { const a = Math.PI * (1 - i / n); return f(u + Math.cos(a) * r * k, s + Math.sin(a) * r * k, d); }; panel(b, f, u - r - .02, u + r + .02, y, y + h, -.02, RED); panel(b, f, u - r, u + r, y, s, .01, 0xc4b48c, GLOW);
  for (let i = 0; i < n; i++) { addTri(b, f(u, s, .01), p(i + 1, 1, .01), p(i, 1, .01), 0xc4b48c, GLOW); addQuad(b, p(i, 1, .05), p(i, 1.4, .05), p(i + 1, 1.4, .05), p(i + 1, 1, .05), i % 2 ? shade(GREY, 1.1) : GREY); }
  for (const k of BOTH) panel(b, f, Math.min(u + k * r, u + k * r * 1.4), Math.max(u + k * r, u + k * r * 1.4), y, s, .05, GREY); panel(b, f, u - .03, u + .03, y, y + h, .03, 0x6d5644); for (const t of [.05, .55, 1]) panel(b, f, u - r, u + r, y + (s - y) * t - .03, y + (s - y) * t + .03, .03, 0x6d5644); };
const wall = (f, u0, u1, centres, { w = .86, h = 1.75, y = 2.75, top = 4.95 } = {}) => {
  // Red brick between grey brick bands.
  brickWall(b, f, u0, u1, F, 2.45, { hex: GREY, row: .5, run: 9 });
  brickWall(b, f, u0, u1, 2.45, top, { hex: RED, row: 1.25, run: 9, holes: centres.map(u => archHole(u, y, w, h)) });
  for (const u of centres) lancet(f, u, y, w, h);
  bar(b, f, u0, u1, 2.42, 2.5, 0, .04, shade(GREY, 1.15));
};
for (const s of BOTH) {
  const f = wallFrame(s < 0 ? 'left' : 'right', A, 0, mid), dir = s < 0 ? 1 : -1;
  wall(f, -half, half, Array.from({ length: BAYS }, (_, i) => dir * (zc(i) - mid)));
  for (let i = 0; i <= BAYS; i++) {
    const z = Z0 + i * bay, u = dir * (z - mid);
    bar(b, f, u - .13, u + .13, F, 4.95, 0, .1, shade(GREY, .95));
    if (i === BAYS) continue;
    // Gallery post on its stone, tie beam back to the wall.
    if (i) {
      addBox(b, s * W - .2, s * W + .2, F - .02, F + .24, z - .2, z + .2, STONE);
      addBox(b, s * W - .11, s * W + .11, F + .24, 4.6, z - .11, z + .11, WOOD);
    }
    addBox(b, Math.min(s * A, s * W), Math.max(s * A, s * W), 4.38, 4.58, z - .07, z + .07, shade(WOOD, .85), 0, { bottom: true });
  }
  addBox(b, s * W - .1, s * W + .1, 4.4, 4.68, Z0, Z1, WOOD, 0, { bottom: true });
}
wall(wallFrame('back', -Z0), -W, W, [-3.6, -1.8, 1.8, 3.6]);
// Square brick piers close the galleries at the corners.
for (const s of BOTH) for (const z of [Z0, Z1]) addBox(b, s * W - .26, s * W + .26, F, 4.7, z - .26, z + .26, GREY);

// Aisle roof: tile rows on a skirt around the raised nave.
const SX = 7.15, SZ = half + 1.05, eave = 4.72, rim = 6.1, ix = C + .06, iz = half - 2.5;
const skirt = (len, inner, point) => {
  const n = Math.round(2 * len / 1.45), w = 2 * len / n, at = (u, k) => {   // k: 0 eave, 1 wall
    const lim = len + (inner - len) * k, v = Math.max(-lim, Math.min(lim, u)), up = .4 * Math.max(0, Math.abs(u) / len - .82) / .18;
    return point(v, k, eave + (rim - eave) * (k * .82 + k * k * .18) + up * (1 - k) ** 2);
  };
  for (let i = 0; i < n; i++) {
    const u0 = -len + i * w, u1 = u0 + w, m = (u0 + u1) / 2;
    const stop = Math.min(1, Math.max(.02, (len - Math.abs(m)) / (len - inner)));
    for (let k = 0; k < 2; k++) {
      const p = k / 2, q = (k + 1) / 2;
      addQuad(b, at(u0, p), at(u1, p), at(u1, q), at(u0, q), jitter(b, HUE.tile, .1));
      const lo = stop * p, hi = stop * q, tone = jitter(b, HUE.roll, .1), r = .12;
      const lift = (d, y, t) => { const v = at(m + d, t); return [v[0], v[1] + y, v[2]]; };
      const a = [lift(-r, 0, lo), lift(0, r * 1.15, lo), lift(r, 0, lo)], c = [lift(-r, 0, hi), lift(0, r * 1.15, hi), lift(r, 0, hi)];
      for (let j = 0; j < 2; j++) addQuad(b, a[j], a[j + 1], c[j + 1], c[j], tone);
      if (!k) addTri(b, ...a, HUE.lime);
    }
    const p = at(u0, 0), q = at(u1, 0), low = v => [v[0], v[1] - .15, v[2]];
    addQuad(b, low(p), low(q), q, p, HUE.woodDark);
    addQuad(b, low(at(u0, .5)), low(at(u1, .5)), low(q), low(p), shade(WOOD, .7));
  }
  for (const s of BOTH) for (let k = 0; k < 4; k++) {
    const p = at(s * len, k / 4), q = at(s * len, (k + 1) / 4);
    addStrut(b, [p[0], p[1] + .12, p[2]], [q[0], q[1] + .12, q[2]], .13, k ? HUE.ridge : HUE.lime);
  }
};
const blend = (o, i, k) => o + (i - o) * k;
for (const s of BOTH) {
  skirt(SZ, iz, (u, k, y) => [s * blend(SX, ix, k), y, mid - s * u]);
  if (s < 0) skirt(SX, ix, (u, k, y) => [s * u, y, mid + s * blend(SZ, iz, k)]); else addQuad(b, [-SX, eave, mid + SZ], [SX, eave, mid + SZ], [ix, rim, mid + iz], [-ix, rim, mid + iz], HUE.tile);
}
// Raised nave wall with the octagonal lights.
const octagon = (f, u, y, r) => {
  const v = (i, k, d) => { const a = (i + .5) * Math.PI / 4; return f(u + Math.cos(a) * r * k, y + Math.sin(a) * r * k, d); };
  for (const [k, d, hex, g] of [[1.24, .03, WOOD, 0], [1, .045, 0xc9b98f, GLOW]]) for (const i of [0, 2, 4]) addQuad(b, ...(i === 2 ? [v(3, k, d), v(4, k, d), v(7, k, d), v(0, k, d)] : i ? [v(4, k, d), v(5, k, d), v(6, k, d), v(7, k, d)] : [v(0, k, d), v(1, k, d), v(2, k, d), v(3, k, d)]), hex, g);
  for (const [x, z] of [[r * .92, .018], [.018, r * .92]]) panel(b, f, u - x, u + x, y - z, y + z, .06, shade(WOOD, .8));
};
addBox(b, -C + .02, C - .02, 5.5, 7.4, mid - iz + .02, mid + iz - .02, LIME);
for (const s of BOTH) {
  const f = wallFrame(s < 0 ? 'left' : 'right', C, 0, mid), g = wallFrame(s < 0 ? 'back' : 'front', iz, 0, mid);
  for (const [fr, len, n] of s < 0 ? [[f, iz, 13], [g, C, 4]] : [[f, iz, 13]]) {
    bar(b, fr, -len, len, 7.02, 7.26, 0, .1, WOOD);
    bar(b, fr, -len, len, 6.06, 6.2, 0, .08, WOOD);
    for (let i = 0; i <= n; i++) { const u = -len + 2 * len * i / n; bar(b, fr, u - .08, u + .08, 6.1, 7.1, 0, .07, WOOD); }
    for (let i = 0; i < n; i++) octagon(fr, -len + 2 * len * (i + .5) / n, 6.62, .33);
  }
}
tiledRoof(b, { X: iz + 1.15, Z: 4.95, eave: 7.3, ridge: 9.75, gx: iz - 1.1, zg: 2.6, cz: mid, turn: true, lift: .5, sag: .28, pitch: 1.45, seg: 2, ridgeH: .5, ridgeW: .36, rollR: .13, ends: false, gable: 0x9a8f80, rafters: { step: 2.4, r: .08, hex: WOOD, inset: 1.35, tip: 0xa58c6c, flying: false } });

// A cross stands at each end of the ridge.
const cross = (x, y, z, h, r, hex = 0x4a4c4b) => { addBox(b, x - r, x + r, y, y + h, z - r, z + r, hex); addBox(b, x - h * .3, x + h * .3, y + h * .6, y + h * .6 + 2 * r, z - r, z + r, hex, 0, { bottom: true }); };
cross(0, 10.4, mid - iz + 1.2, 1.1, .05);

// Brick gable that closes the nave, with its strip of roof, posts and small crosses.
const T = 1.95, tz = Z1 + 2, tc = tz - 2, Zf = Z1 + 1.15, gy = u => 10 - Math.abs(u) * .6;
const topped = (x, z, y, r = .24) => { addBox(b, x - r - .07, x + r + .07, y, y + .14, z - r - .07, z + r + .07, STONE, 0, { bottom: true }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .14, y1: y + .6, r0: r * 1.25, r1: .06, sides: 4, hex: LEAD }); cross(x, y + .56, z, .62, .035); };
{ const f = wallFrame('front', Z1), w = 4.35; brickWall(b, f, -w, w, 5.2, 10, { hex: RED, row: .6, run: 2.2, top: gy });
  for (const s of BOTH) {
    for (const [d0, d1, h, k] of [[0, .12, .26, 1]]) { const q = [f(0, gy(0), d1), f(s * w, gy(w), d1), f(s * w, gy(w) + h, d1), f(0, gy(0) + h, d1)]; addQuad(b, ...(s > 0 ? q : q.reverse()), GREY); const t = [f(0, gy(0) + h, d1), f(s * w, gy(w) + h, d1), f(s * w, gy(w) + h, -.25), f(0, gy(0) + h, -.25)]; addQuad(b, ...(s > 0 ? t : t.reverse()), shade(GREY, 1.1)); }
    const z0 = mid + iz - .6, n = 5, L = (z1, u, y = 0) => [s * u, gy(u) - .05 + y, z1]; for (let i = 0; i < n; i++) { const p = z0 + (Z1 - .2 - z0) * i / n, q = z0 + (Z1 - .2 - z0) * (i + 1) / n, m = (p + q) / 2; const v = [L(p, 0), L(q, 0), L(q, 4.7), L(p, 4.7)]; addQuad(b, ...(s > 0 ? v.reverse() : v), jitter(b, HUE.tile, .08)); for (const [k, o] of [[-.13, 0], [0, .13]]) { const r = [L(m + k, 0, k < 0 ? 0 : .15), L(m + o, 0, k < 0 ? .15 : 0), L(m + o, 4.7, k < 0 ? .15 : 0), L(m + k, 4.7, k < 0 ? 0 : .15)]; addQuad(b, ...(s > 0 ? r.reverse() : r), HUE.roll); } }
    addBox(b, Math.min(s * (C - .3), s * C), Math.max(s * (C - .3), s * C), 5.4, 7.3, mid + iz - .1, Z1 - .02, LIME);
    addBox(b, s * 4.55 - .28, s * 4.55 + .28, 4.9, 7.6, Z1 - .35, Z1 + .2, GREY); topped(s * 4.55, Z1 - .07, 7.6, .27);
  }
  addBox(b, -.2, .2, 9.95, 10.35, mid + iz - .8, Z1 - .1, HUE.ridge); }
// Low arcade in front: flat outer bays, inner bays that climb towards the tower.
{ const f = wallFrame('front', Zf), top = u => Math.abs(u) > 3.9 ? 5.25 : 5.45 + (3.9 - Math.abs(u)) * .36, X1 = 6.35, holes = [5.1, 2.85]; bar(b, f, -X1, X1, 5.12, 5.13, 0, .01, GREY);
  for (const s of BOTH) { const f0 = (a, c) => [Math.min(s * a, s * c), Math.max(s * a, s * c)], H = [archHole(s * 5.1, F, 1.2, 2.05), archHole(s * 2.85, F, 1.25, 2.3)];
    brickWall(b, f, ...f0(T - .1, X1), F, 6.2, { hex: RED, row: .55, run: 2.4, holes: H, top }); H.forEach((h, i) => archOpening(b, f, (h[0] + h[1]) / 2, F, h[1] - h[0], h[3] - F, { ...win, rise: (h[1] - h[0]) / 2, seg: 8, band: .24, depth: .5, sill: false, door: i ? 0x6a5a4c : 0x3a302b, blockwork: false }));
    for (const [a, c] of [[T - .1, 3.75], [3.75, X1]]) { const p = s > 0 ? [a, c] : [-c, -a], y = u => a > 3 ? 5.25 : top(u); addQuad(b, f(p[0], y(p[0]), .1), f(p[1], y(p[1]), .1), f(p[1], y(p[1]) + .18, .1), f(p[0], y(p[0]) + .18, .1), GREY); addQuad(b, f(p[0], y(p[0]) + .18, .1), f(p[1], y(p[1]) + .18, .1), f(p[1], y(p[1]) + .18, -.45), f(p[0], y(p[0]) + .18, -.45), shade(GREY, 1.12)); addQuad(b, f(p[1], y(p[1]) - .3, -.45), f(p[0], y(p[0]) - .3, -.45), f(p[0], y(p[0]) + .18, -.45), f(p[1], y(p[1]) + .18, -.45), shade(GREY, .8)); }
    for (const [x, y] of [[3.85, 5.95], [6.15, 5.7]]) { bar(b, f, s * x - .25, s * x + .25, F, y, -.45, .16, jitter(b, GREY, .05)); bar(b, f, s * x - .3, s * x + .3, F, F + .5, .16, .24, STONE); topped(s * x, Zf - .12, y, .24); }
    const g = wallFrame(s < 0 ? 'left' : 'right', X1); brickWall(b, g, ...(s < 0 ? [Z1 - .3, Zf] : [-Zf, -Z1 + .3]), F, 4.9, { hex: RED, row: .98, run: 3 }); for (const y of [4.55, 2.45]) bar(b, f, ...f0(T, X1), y, y + .1, 0, .05, GREY); } }

// Bell tower: grey corner piers in three stages, red brick between them.
const S1 = F + 3.3, S2 = F + 7.55, S3 = F + 11, S4 = F + 12.35, Q = .82;
addBox(b, -T + .3, T - .3, F, S4, tc - T + .3, tz - .55, 0x3a2f2a);
stoneBase(b, -T - .4, T + .4, 0, F, Z1 + .2, tz + .4, { course: .5, block: 1.1, hex: STONE });
const round = (f, y, r) => { const n = 14, p = (i, k, d) => { const a = i / n * Math.PI * 2; return f(Math.cos(a) * r * k, y + Math.sin(a) * r * k, d); }; for (let i = 0; i < n; i++) { addTri(b, f(0, y, .04), p(i, 1, .04), p(i + 1, 1, .04), 0x8fa39c, GLOW); addQuad(b, p(i, 1, .04), p(i, 1.08, .14), p(i + 1, 1.08, .14), p(i + 1, 1, .04), 0xb9b4a6); addQuad(b, p(i, 1.08, .14), p(i, 1.36, .14), p(i + 1, 1.36, .14), p(i + 1, 1.08, .14), jitter(b, GREY, .1)); addQuad(b, p(i, 1.36, .14), p(i, 1.36, 0), p(i + 1, 1.36, 0), p(i + 1, 1.36, .14), shade(GREY, .8)); } for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3, c = Math.cos(a), t = Math.sin(a); addQuad(b, f(-c * r - t * .025, y - t * r + c * .025, .05), f(-c * r + t * .025, y - t * r - c * .025, .05), f(c * r + t * .025, y + t * r - c * .025, .05), f(c * r - t * .025, y + t * r + c * .025, .05), 0x6d7370); } };
for (const side of ['front', 'left', 'right', 'back']) {
  const f = wallFrame(side, T, 0, tc), face = side === 'front', back = side === 'back', W0 = T - Q + .05, door = archHole(0, F, 1.6, 2.6), bells = BOTH.map(s => archHole(s * .43, F + 8.2, .52, 2.75)), lo = back ? F + 7 : F;
  if (!back) { brickWall(b, f, -W0, W0, F, S1, { hex: RED, row: .66, run: 1.6, holes: face ? [door] : [] }); brickWall(b, f, -W0, W0, S1, S2, { hex: RED, row: .7, run: 1.6 }); round(f, F + 5.35, .76);
    for (const y of [S1, S1 + .72, S2 - 1.05, S2 - .3]) bar(b, f, -W0, W0, y, y + .13, 0, .1, GREY);
    for (const y of [S1 + .2, S2 - .85]) for (let i = 0; i < 5; i++) bar(b, f, -.9 + i * .4, -.7 + i * .4, y, y + .42, 0, .06, shade(RED, i % 2 ? 1.15 : .85)); }
  if (face) { archOpening(b, f, 0, F, 1.6, 2.6, { ...win, rise: .8, seg: 10, band: .3, depth: .5, door: 0x6f665c, sill: false, blockwork: false }); }
  brickWall(b, f, -W0, W0, S2, S3, { hex: RED, row: .86, run: 1.6, holes: bells }); for (const s of BOTH) archOpening(b, f, s * .43, F + 8.2, .52, 2.75, { ...win, rise: .26, seg: 4, band: .13, louvre: true, pane: 0x201d1b, sash: 0x86857c, key: false, blockwork: false, lite: true });
  brickWall(b, f, -T + .12, T - .12, S3, S4, { hex: RED, row: .6, run: 2, d: -.02 }); corbels(b, f, -T + .1, T - .1, S4 - .5, { hex: GREY, step: .42, out: .12, h: .2, cap: .16 });
  // Piers, each stage a little slimmer, with sloping stone shoulders.
  for (const s of BOTH) for (const [y0, y1, d] of [[lo, S1, .36], [S1 + .1, S2, .24], [S2 + .1, S3 + .05, .12]]) { if (back && y1 < S3) continue; const u = s * (T - Q / 2 + d * .5), w = Q + d; bar(b, f, u - w / 2, u + w / 2, y0, y1, 0, d, jitter(b, GREY, .04)); for (let y = y0 + .55, i = 0; y < y1 - .2; y += .95, i++) panel(b, f, u - w / 2, u + w / 2, y, y + .05, d + .006, shade(GREY, .8)); addQuad(b, f(u - w / 2, y1, d), f(u + w / 2, y1, d), f(u + w / 2, y1 + .3, 0), f(u - w / 2, y1 + .3, 0), STONE); }
  // Flared eave of the spire.
  const c = T + .36, sq = (r, y) => [f(-r, y, r - T), f(r, y, r - T)]; const lv = [[c, S4 - .02], [c, S4 + .12], [1.52, S4 + .72]]; for (let k = 1; k < 3; k++) { const [p, q] = sq(...lv[k - 1]), [t, v] = sq(...lv[k]); addQuad(b, p, q, v, t, k === 1 ? shade(LEAD, .85) : LEAD); }
  const [p, q] = sq(T - .3, S4 - .02), [t, v] = sq(c, S4 - .02); addQuad(b, p, q, v, t, shade(LEAD, .6));
}
{ // Eight-sided spire with wide front faces, seams, a small lead cap and the iron cross.
  const y0 = S4 + .5, y1 = S4 + 6.1, v = (i, r, y) => { const k = i % 8, a = 1, e = .56, o = [[-e, a], [e, a], [a, e], [a, -e], [e, -a], [-e, -a], [-a, -e], [-a, e]][k]; return [o[0] * r, y, tc + o[1] * r]; };
  for (let i = 0; i < 8; i++) { addQuad(b, v(i, 1.4, y0), v(i + 1, 1.4, y0), v(i + 1, .14, y1), v(i, .14, y1), shade(BRONZE, i % 2 ? .85 : 1)); addStrut(b, v(i, 1.41, y0), v(i, .15, y1), .04, LEAD); }
  addPolyFrustum(b, { cx: 0, cz: tc, y0: y1 - .05, y1: y1 + .3, r0: .24, r1: .16, sides: 8, hex: LEAD }); cross(0, y1 + .28, tc, 2, .045, 0x3f4241); }
steps(b, { u: 0, w: 2.6, edge: tz + .4, y0: G, y1: F, n: 2, hex: STONE, base: G - .1 }); for (const u of [-5.1, -2.85, 2.85, 5.1]) addBox(b, u - .8, u + .8, G - .1, F - .22, Zf, Zf + .45, STONE);
// Forecourt terrace in front of the doors, with a wide flight down to the yard.
const TX = 7.4, T0 = Z1 + .2, T1 = 18.8, LOW = -2.5;
stoneBase(b, -TX, TX, LOW, G - .02, T0, T1, { course: .62, block: 2.4, hex: shade(STONE, .86) });
paving(b, -TX + .3, TX - .3, T0 + .1, T1 - .3, G + .01, { size: 2.8, hex: 0x9a8d76 });
steps(b, { u: 0, w: 5.2, edge: T1, y0: -2.05, y1: G, n: 15, tread: .32, hex: STONE, base: LOW });
for (const s of BOTH) { const x = s * 2.9, p = [x, G, T1 + .1], q = [x, -2.05, T1 + 4.6]; for (const h of [.5, 1]) addStrut(b, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .035, 0x6f7678); for (let i = 0; i <= 4; i++) { const y = p[1] + (q[1] - p[1]) * i / 4, z = p[2] + (q[2] - p[2]) * i / 4; addStrut(b, [x, y - .3, z], [x, y + 1, z], .035, 0x6f7678); } }
await finishModel(b, id, { skirt: { boxes: [[-W - .45, W + .45, Z0 - .45, Z1 + .35]], depth: 2, hex: shade(STONE, .8) } });
