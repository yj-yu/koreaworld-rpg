// Jeongeup Station, the KTX building of 2015. The outline is the 57.0 by 50.5 m
// building record in public/korea/m_*.bin at 35.57561 N, 126.84221 E. The mapped
// tracks and platforms (public/korea/rw_-1_13.json) run under it, so the
// concourse stands on columns between them, and an elevated passage goes on to
// the two mapped blocks of the west entrance (an east-west passage and a floor
// area of 5,358 square metres are published, and two storeys built over the
// tracks). The facade, roof shape, storey
// heights, stairs and materials are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2015, [.62, .52, .36]), id = 'station-branch-jeongeup';
const white = 0xc9cbc8, pale = 0xaeb3b4, frame = 0x59636a, glass = 0x4f6a77, stone = 0xb3a994, stoneD = 0x8f8674, base = 0x77736b, soffit = 0x9a9b97, wood = 0x8a6448, conc = 0x9c9a94, blue = 0x2f4d66;
const X = 28.5, Z = 25.25, P = 4.5, S = 10.25, F = 11.25, E = 17.35;   // half plan, plaza floor, underside, concourse floor, eaves

// Stone cladding: panels in running courses.
function clad(f, u0, u1, y0, y1, { w = 1.8, h = .9, d = 0 } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / w)), m = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / n, c = (y1 - y0) / m;
  panel(b, f, u0, u1, y0, y1, d, stoneD);
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) panel(b, f, u0 + i * a + .015, u0 + (i + 1) * a - .015, y0 + j * c + .015, y0 + (j + 1) * c - .015, d + .012, jitter(b, stone, .07));
}
const doors = (f, u, y, w, d) => { bar(b, f, u - w - .1, u + w + .1, y, y + 2.75, d, d + .16, frame); for (const s of BOTH) panel(b, f, u + (s < 0 ? -w : .04), u + (s < 0 ? -.04 : w), y + .06, y + 2.45, d + .17, 0x8ea1a6, GLOW); bar(b, f, u - w, u + w, y + 1.02, y + 1.09, d + .17, d + .22, 0xa9acaa); };

// Roof: a shallow arch across the front, seamed metal, lifted over the plaza.
const RX = X + 2.4, Z1 = Z + 3.4, Z0 = -Z - 1.6, high = (x, z) => E + .75 + 2.5 * Math.cos(x / RX * Math.PI / 2) + (z > 0 ? .9 * (z / Z1) ** 2 : 0);
{
  const n = 28, m = [Z0, -9, 6, 17, Z1], t = .62;
  for (let i = 0; i < n; i++) {
    const a = -RX + 2 * RX * i / n, c = -RX + 2 * RX * (i + 1) / n;
    for (let j = 1; j < m.length; j++) { const p = m[j - 1], q = m[j]; addQuad(b, [a, high(a, q), q], [c, high(c, q), q], [c, high(c, p), p], [a, high(a, p), p], jitter(b, 0x8b9091, .03));
      if (i % 2) addQuad(b, [a - .05, high(a, q) + .07, q], [a + .05, high(a, q) + .07, q], [a + .05, high(a, p) + .07, p], [a - .05, high(a, p) + .07, p], 0x6f7576); }
    for (const [z, s] of [[Z1, 1], [Z0, -1]]) { const v = [[a, high(a, z) - t, z], [c, high(c, z) - t, z], [c, high(c, z) + .08, z], [a, high(a, z) + .08, z]]; addQuad(b, ...(s > 0 ? v : v.reverse()), white); }
    // Timber-coloured soffit under the front and rear overhang.
    addQuad(b, [a, high(a, Z) - t, Z - .1], [c, high(c, Z) - t, Z - .1], [c, high(c, Z1) - t, Z1], [a, high(a, Z1) - t, Z1], jitter(b, wood, .08));
    addQuad(b, [a, high(a, Z0) - t, Z0], [c, high(c, Z0) - t, Z0], [c, high(c, -Z) - t, -Z + .1], [a, high(a, -Z) - t, -Z + .1], soffit);
    if (i % 4 === 2) addQuad(b, [a + .2, high(a, Z + 1.5) - t - .015, Z + 1.4], [c - .2, high(c, Z + 1.5) - t - .015, Z + 1.4], [c - .2, high(c, Z + 1.7) - t - .015, Z + 1.75], [a + .2, high(a, Z + 1.7) - t - .015, Z + 1.75], 0xffe9c4, GLOW);
  }
  // Skylights over the concourse, on low kerbs.
  for (const u of [-18, -6, 6, 18]) for (const z of [-15, -4, 7]) { const v = (a, c, d) => [a, high(a, c) + d, c], [p, q, r, t2] = [u - 1.6, u + 1.6, z - 3.2, z + 3.2];
    for (let k = 0; k < 4; k++) { const c = r + k * 1.6; addQuad(b, v(p + .1, c + 1.54, .42), v(q - .1, c + 1.54, .42), v(q - .1, c + .06, .42), v(p + .1, c + .06, .42), jitter(b, glass, .12), k === 1 ? GLOW : 0); }
    addQuad(b, v(p, t2, .4), v(q, t2, .4), v(q, r, .4), v(p, r, .4), white); addQuad(b, v(p, t2, -.1), v(q, t2, -.1), v(q, t2, .4), v(p, t2, .4), pale); addQuad(b, v(q, r, -.1), v(p, r, -.1), v(p, r, .4), v(q, r, .4), pale); addQuad(b, v(q, t2, -.1), v(q, r, -.1), v(q, r, .4), v(q, t2, .4), pale); addQuad(b, v(p, r, -.1), v(p, t2, -.1), v(p, t2, .4), v(p, r, .4), pale); }
  for (const s of BOTH) for (let j = 1; j < m.length; j++) { const p = m[j - 1], q = m[j], x = s * RX, v = [[x, high(x, q) - t, q], [x, high(x, p) - t, p], [x, high(x, p) + .08, p], [x, high(x, q) + .08, q]]; addQuad(b, ...(s > 0 ? v : v.reverse()), white);
    const w = [[x, high(x, p) - t, p], [x, high(x, q) - t, q], [s * X, high(s * X, q) - t, q], [s * X, high(s * X, p) - t, p]]; addQuad(b, ...(s > 0 ? w : w.reverse()), soffit); }
  // Glazed lunette between the eaves line and the arch, front and back.
  for (const [side, z] of [['front', Z], ['back', -Z]]) { const f = wallFrame(side, Z); for (let i = 0; i < 24; i++) { const a = -X + 2 * X * i / 24, c = a + 2 * X / 24, y = u => high(u, z) - .6; addQuad(b, f(a, E, 0), f(c, E, 0), f(c, y(c), 0), f(a, y(a), 0), jitter(b, glass, .16), i % 7 === 3 ? GLOW : 0); bar(b, f, a - .04, a + .04, E, y(a), 0, .08, frame); } }
  for (const s of ['left', 'right']) { const f = wallFrame(s, X); panel(b, f, -Z, Z, E, E + 1.05, 0, pale); }
}

// Concourse: glass to the plaza, stone ends, ribbon windows on the sides.
{
  addBox(b, -X, X, S, F, -Z, Z, conc, 0, { bottom: true });
  const f = wallFrame('front', Z), r = wallFrame('back', Z);
  bar(b, f, -X - .25, X + .25, S - .1, F + .35, -.1, .45, white); bar(b, r, -X - .25, X + .25, S - .1, F + .35, -.1, .3, white);
  curtainWall(b, f, -X + 5.2, X - 5.2, F + .35, E - .45, { cols: 24, rows: 3, glass, frame, lit: .5, depth: .16, bar: .07 });
  for (const s of BOTH) { const a = s < 0 ? -X : X - 5.2; clad(f, a, a + 5.2, F + .35, E - .45, { w: 1.7, h: .95 }); for (const y of [F + 1.2]) { panel(b, f, a + 1.1, a + 4.1, y, y + 3.7, .02, 0x3a444a); panel(b, f, a + 1.18, a + 2.56, y + .07, y + 3.63, .03, jitter(b, glass, .1), GLOW); panel(b, f, a + 2.64, a + 4.02, y + .07, y + 3.63, .03, jitter(b, glass, .1)); } }
  bar(b, f, -X - .1, X + .1, E - .45, E + .05, -.1, .4, white); bar(b, r, -X - .1, X + .1, E - .45, E + .05, -.1, .3, white);
  // Tall fins on the glass front.
  for (let i = 0; i <= 8; i++) { const u = -X + 5.2 + i * (2 * X - 10.4) / 8; bar(b, f, u - .11, u + .11, F + .35, E - .45, .1, .62, white); }
  clad(r, -X, X, F + .35, E - .45, { w: 3.4, h: 1.5 });
  for (let i = 0; i < 12; i++) { const u = -X + 2.2 + i * 4.75; if (Math.abs(u + 1.6 + 4) < 5) continue; panel(b, r, u, u + 3.2, F + 1.4, F + 4.4, .02, 0x3a444a); for (let k = 0; k < 3; k++) panel(b, r, u + .08 + k * 1.04, u + 1.04 + k * 1.04, F + 1.48, F + 4.32, .03, jitter(b, glass, .15), (i + k) % 4 === 1 ? GLOW : 0); }
  for (const s of ['left', 'right']) {
    const g = wallFrame(s, X); bar(b, g, -Z, Z, S - .1, F + .35, -.1, .3, white); bar(b, g, -Z, Z, E - .45, E + .05, -.1, .3, white);
    clad(g, -Z, Z, F + .35, F + 1.4, { w: 3.6, h: 1.05 }); clad(g, -Z, Z, E - 1.3, E - .45, { w: 3.6, h: .85 });
    curtainWall(b, g, -Z + .3, Z - .3, F + 1.4, E - 1.3, { cols: 16, rows: 1, glass, frame, lit: .3, depth: .1 });
    for (let i = 0; i <= 5; i++) { const u = -Z + .3 + i * (2 * Z - .6) / 5; bar(b, g, u - .3, u + .3, F + .35, E - .45, 0, .2, pale); }
  }
}

// Columns between the tracks, with cross beams under the concourse.
for (const z of [12.1, 1.8, -12.6, -23.2]) {
  for (const x of [-26.5, -13.25, 0, 13.25, 26.5]) { addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: S - 1, r0: .48, r1: .48, sides: 10, hex: conc, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: 3.9, r0: .6, r1: .6, sides: 10, hex: 0x8a8882 }); }
  addBox(b, -X + .5, X - .5, S - 1, S, z - .55, z + .55, soffit, 0, { bottom: true });
}
for (const x of [-19.9, -6.6, 6.6, 19.9]) addBox(b, x - .3, x + .3, S - .6, S, -Z + .4, Z - 2.2, soffit, 0, { bottom: true });
// Covered stairs from the concourse down to the platforms, and a lift tower.
function stair(x0, x1, z, y0, w = 1.7) {
  const y1 = S, h = 2.9, s = Math.sign(x1 - x0), at = t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t];
  for (const k of BOTH) for (let i = 0; i < 6; i++) { const [a, p] = at(i / 6), [c, q] = at((i + 1) / 6), zz = z + k * w, v = (y, o) => Math.min(y + o, S);
    const wall = (o0, o1, hex, g = 0, d = 0) => { const e = [[a, v(p, o0), zz + k * d], [c, v(q, o0), zz + k * d], [c, v(q, o1), zz + k * d], [a, v(p, o1), zz + k * d]]; addQuad(b, ...(k * s > 0 ? e : e.reverse()), hex, g); };
    wall(-.45, .95, pale); wall(.95, h, jitter(b, glass, .14), i % 3 === 1 ? GLOW : 0); addStrut(b, [a, v(p, .95), zz], [a, v(p, h), zz], .04, frame); }
  const [a, p] = at(0), [c, q] = at(1), t = (S - h - y0) / (y1 - y0), [m] = at(t);
  const u = [[a, p + h, z - w], [m, S, z - w], [m, S, z + w], [a, p + h, z + w]]; addQuad(b, ...(s > 0 ? u.reverse() : u), white);
  const l = [[a, p - .45, z - w], [c, q - .45, z - w], [c, q - .45, z + w], [a, p - .45, z + w]]; addQuad(b, ...(s > 0 ? l : l.reverse()), soffit);
  for (let i = 0; i < 8; i++) { const x = a + s * (i + .5) * .32, y = p + i * .17; addBox(b, x - .16, x + .16, p - .4, y + .17, z - w + .1, z + w - .1, conc); }
}
stair(-20, -7, 17.6, 4.5); stair(20, 7, -13, 3.6); stair(-20, -7, -13, 3.6);
for (const [x, z, y] of [[17, 18, 4.3], [0, -10.6, 3.4]]) { addBox(b, x - 1.3, x + 1.3, 0, S, z - 1.2, z + 1.2, pale); for (const s of ['front', 'back']) { const f = wallFrame(s, 1.2, x, z); panel(b, f, -.75, .75, y, y + 2.3, .02, 0x6a7479); panel(b, f, -.95, .95, y + 2.6, S - .3, .02, glass, GLOW); } }

// Plaza side: entrance hall wall with doors, shops at the ends, a deep canopy.
{
  const f = wallFrame('front', Z), W = 13.4;
  addBox(b, -X, X, 0, P, 23.55, Z + .1, base); addBox(b, -X, X, P, S, 23.55, Z - .06, stoneD);
  curtainWall(b, f, -W, W, P + .1, S - .1, { cols: 14, rows: 3, glass, frame, lit: .6, depth: .14, bar: .07 });
  for (const u of [-9.6, -4.8, 0, 4.8, 9.6]) doors(f, u, P, 1.15, .16);
  for (const s of BOTH) {
    const a = s < 0 ? -X : W, c = s < 0 ? -W : X; clad(f, a, c, P, S - .1);
    for (let i = 0; i < 3; i++) { const u = a + 1.1 + i * 4.75; panel(b, f, u, u + 3.7, P + .5, P + 3.1, .03, 0x3a444a); for (let k = 0; k < 2; k++) panel(b, f, u + .08 + k * 1.8, u + 1.8 + k * 1.8, P + .58, P + 3.02, .04, jitter(b, glass, .12), (i + k) % 2 ? GLOW : 0); bar(b, f, u - .1, u + 3.8, P + 3.1, P + 3.3, 0, .55, pale); panel(b, f, u + .2, u + 3.5, P + 4, P + 5, .03, 0x4c5a62); for (let k = 1; k < 4; k++) panel(b, f, u + .2, u + 3.5, P + 4 + k * .25 - .02, P + 4 + k * .25 + .02, .045, pale); }
  }
  // Canopy on slim columns.
  const y = P + 4.05; bar(b, f, -W - 1.6, W + 1.6, y, y + .55, 0, 5.2, white); panel(b, f, -W - 1.4, W + 1.4, y + .56, y + .57, .1, pale); addQuad(b, f(-W - 1.5, y - .01, .1), f(W + 1.5, y - .01, .1), f(W + 1.5, y - .01, 5.1), f(-W - 1.5, y - .01, 5.1), wood);
  for (let i = 0; i < 7; i++) { const u = -12.6 + i * 4.2; addQuad(b, f(u - .7, y - .03, 2.4), f(u + .7, y - .03, 2.4), f(u + .7, y - .03, 2.75), f(u - .7, y - .03, 2.75), 0xffe9c4, GLOW); }
  for (const u of [-13.6, -6.8, 0, 6.8, 13.6]) addPolyFrustum(b, { cx: u, cz: Z + 4.5, y0: P - .4, y1: y, r0: .17, r1: .17, sides: 8, hex: 0x7d8588, capTop: false });
  addBox(b, -W - 2, W + 2, 0, P + .02, Z, Z + 6, 0x98928a); paving(b, -W - 1.9, W + 1.9, Z + .1, Z + 5.9, P + .05, { size: 1.9, hex: 0xa29b90 });
  for (const s of BOTH) for (const u of [2.4, 7.2]) for (let k = -1; k < 2; k += 2) addPolyFrustum(b, { cx: s * u + k * .6, cz: Z + 5.3, y0: P, y1: P + .85, r0: .1, r1: .1, sides: 6, hex: 0x6c7478 });
  // Name over the entrance, in front of the glass.
  bar(b, f, -6.2, 6.2, E - 3.3, E - .75, .62, .82, blue); signText(b, f, '정읍역', 0, E - 2.9, 1.7, { d: .85, bucket: GLOW, hex: 0xe6e8e2, gap: .55 });
  // Struts from the front columns to the lifted eaves.
  for (const u of [-22.6, -11.3, 11.3, 22.6]) for (const k of BOTH) addStrut(b, [u, F + .2, Z + .55], [u + k * 2.2, high(u + k * 2.2, Z1 - .8) - .64, Z1 - .8], .1, 0x8b9395);
}

// Elevated passage over the western tracks.
{
  const x0 = 1.2, x1 = 7.2, z0 = -66.8, z1 = -Z, cx = (x0 + x1) / 2, L = (z1 - z0) / 2, cz = (z0 + z1) / 2, top = F + 3.5;
  addBox(b, x0, x1, S, F, z0, z1, pale, 0, { bottom: true });
  for (const s of ['left', 'right']) { const f = wallFrame(s, 3, cx, cz); curtainWall(b, f, -L, L, F, top, { cols: 18, rows: 1, glass, frame, lit: .35, depth: .1, spandrel: .28 }); bar(b, f, -L, L, S - .05, F + .1, 0, .16, white); bar(b, f, -L, L, top, top + .3, 0, .22, white); }
  for (let i = 0; i < 6; i++) { const y = t => top + .3 + .75 * Math.sin(Math.PI * t), a = i / 6, c = (i + 1) / 6, u = t => x0 - .22 + 6.44 * t; addQuad(b, [u(a), y(a), z1], [u(c), y(c), z1], [u(c), y(c), z0], [u(a), y(a), z0], jitter(b, 0x8b9091, .05)); }
  for (const z of [-27.6, -44.4, -58.9]) { for (const x of [x0 + 1, x1 - 1]) addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: S - .7, r0: .42, r1: .42, sides: 10, hex: conc, capTop: false }); addBox(b, x0, x1, S - .7, S, z - .5, z + .5, soffit, 0, { bottom: true }); }
}
// West entrance: two joined blocks, stairs behind glass, name to the street.
{
  const top = 16.1;
  addBox(b, -8.1, 5.4, 0, top - 2.6, -79.1, -67.2, stoneD); addBox(b, 5.4, 19.4, 0, top, -79.8, -67, stoneD);
  for (const [cx, U, zb, zf, t, lit, y0] of [[-1.4, 6.8, -79.2, -67.1, top - 2.6, .3, 2.6], [12.45, 7.05, -79.9, -66.9, top, .45, 1.5]]) {   // y0: ground at the west doors
    const V = (zf - zb) / 2, cz = (zf + zb) / 2;
    for (const [side, D, L] of [['front', V, U], ['back', V, U], [cx < 0 ? 'left' : 'right', U, V]]) {
      const f = wallFrame(side, D, cx, cz); bar(b, f, -L, L, 0, y0 + .4, 0, .08, base); bar(b, f, -L - .1, L + .1, t - .5, t + .45, -.3, .2, white);
      if (side === 'back') { curtainWall(b, f, -L + 1.1, L - 1.1, y0 + 3.2, t - .9, { cols: 7, rows: 4, glass, frame, lit, depth: .12 }); for (const s of BOTH) clad(f, s < 0 ? -L : L - 1.1, s < 0 ? -L + 1.1 : L, y0 + .4, t - .5, { w: 1.1 }); panel(b, f, -L + 1.1, L - 1.1, y0 + .4, y0 + 3.2, .02, jitter(b, glass, .1), cx > 0 ? GLOW : 0); for (const u of cx > 0 ? [-2.6, 2.6] : [0]) doors(f, u, y0 + .4, 1.1, .1); }
      else { clad(f, -L, L, y0 + .4, t - .5, { w: 1.95, h: 1.1 }); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const u = -L + 1.5 + i * (2 * L - 3) / 3, y = y0 + 1.6 + j * 3.4; if (y + 1.6 > t - .6) continue; panel(b, f, u + .3, u + 2.9, y, y + 1.6, .03, 0x3a444a); for (let k = 0; k < 2; k++) panel(b, f, u + .38 + k * 1.24, u + 1.56 + k * 1.24, y + .08, y + 1.52, .04, jitter(b, glass, .15), (i + j + k) % 4 === 0 ? GLOW : 0); } }
    }
    addQuad(b, [cx - U, t + .02, zf], [cx + U, t + .02, zf], [cx + U, t + .02, zb], [cx - U, t + .02, zb], 0x85867f);
  }
  const g = wallFrame('left', -5.4, 0, -73.4); panel(b, g, -6.5, 6.5, top - 2.6, top + .45, 0, stone);
  const f = wallFrame('back', 6.5, 12.45, -73.4); bar(b, f, -6.4, 6.4, 5.2, 5.6, 0, 2.6, white); addBox(b, 6.4, 18.5, 0, 1.75, -82.2, -79.9, 0x98928a); bar(b, f, -3.9, 3.9, top - 2.45, top - .75, .12, .28, blue); signText(b, f, '정읍역', 0, top - 2.15, 1.1, { d: .31, bucket: GLOW, hex: 0xe6e8e2, gap: .4 });
}
await finishModel(b, id, { quantum: .004, fine: 1 });
