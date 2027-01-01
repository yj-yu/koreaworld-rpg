// Pohang Gyeongju Airport passenger terminal, opened June 2002 (https://en.wikipedia.org/wiki/Pohang_Airport).
// Plan: OpenStreetMap outline, a 98 m x 40 m street side hall and a 134 m x 35 m wing with splayed
// ends toward the apron on the north. Roof colours, skylights, plant rooms and the place of
// the two boarding bridges: aerial imagery (viewed only). Estimated: heights, curved roofs, bays, canopy, doors. The street side stands 2 m higher than the middle of the model on the
// game terrain, so the floor sits at 2.3 m on a base wall.
import { GLASS, GLOW, createLeveled, slab, edge, surface, tube, addBox, ringWall, grow, letters, quadUp, quadDown, lerp } from './shared.mjs';

const WHITE = 0xd5d5d1, METAL = 0xaab1b5, SEAM = 0x8f979c, BASE = 0x9d9a93, PANEL = 0xbfc4c5, PANE = 0x4c6a7c, DARK = 0x4a5257, LIT = 0x43606f, SOFF = 0xc2c3bf, SLATE = 0x5d6c76;
const F = 2.3, X0 = -48.6, X1 = 50.3, ZF = 31, ZE = 37.6, ZB = -2.4;
const WING = [[-67.2, -37.2], [66.5, -36.7], [59.6, -2.4], [-55.3, -2.4]];
const hall = z => { const t = (ZE - z) / (ZE - ZB + 1); return F + 9.6 + 6.4 * Math.sin(t * Math.PI * .62); };
const wing = z => { const t = (z + 38.6) / 36.2; return F + 9.4 + 3.6 * Math.sin(t * Math.PI / 2); };
const wx = (z, s) => s < 0 ? lerp(-67.2, -55.3, (z + 37.2) / 34.8) : lerp(66.5, 59.6, (z + 36.7) / 34.3);

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .55, metal: .15 }, emissive: [1, .9, .7], seed: 7 }), { b, d } = L;
  const HALL = [[X0, ZF], [X1, ZF], [X1, ZB], [X0, ZB]];
  ringWall(b, grow(HALL, .35), -4, F, BASE); ringWall(b, grow(WING, .35), -8, F, BASE);

  // Roof shells: top, underside and edge fascia, standing seams up close.
  const shell = (fy, xa, xb, z0, z1, n, seam, top = METAL) => {
    const P = (u, v, o) => { const z = lerp(z0, z1, v); return [lerp(xa(z), xb(z), u), fy(z) + o, z]; };
    surface(b, (u, v) => P(u, v, .7), 1, n, top); surface(b, (u, v) => P(u, v, 0), 1, n, SOFF);
    for (let i = 0; i < n; i++) for (const u of [0, 1]) b.pushQuad(0, P(u, i / n, 0), P(u, i / n, .7), P(u, (i + 1) / n, .7), P(u, (i + 1) / n, 0), WHITE, [u ? 1 : -1, 0, 0]);
    for (const v of [0, 1]) b.pushQuad(0, P(0, v, 0), P(0, v, .7), P(1, v, .7), P(1, v, 0), WHITE, [0, 0, v ? 1 : -1]);
    for (let i = 1; i < seam; i++) for (let k = 0; k < n; k++) { const u = i / seam, e = .0009; d.pushQuad(0, P(u - e, k / n, .74), P(u - e, (k + 1) / n, .74), P(u + e, (k + 1) / n, .74), P(u + e, k / n, .74), top === METAL ? SEAM : 0x4e5c66, [0, 1, 0]); }
  };
  shell(hall, () => X0 - 2.4, () => X1 + 2.4, ZB - 1, ZE, 9, 34, SLATE);
  shell(wing, z => wx(z, -1) - 1.6, z => wx(z, 1) + 1.6, -38.8, ZB, 5, 40);

  // Street front: tall glass wall between white columns, floor band, entrances.
  const f = edge([X0, ZF], [X1, ZF], -1), top = hall(ZF), n = 14, w = f.len / n, side = f.p(1, 0, 1)[2] > ZF ? 1 : -1;
  const q = (k, s0, s1, y0, y1, o, h, bk) => f.quad(k, s0, s1, y0, y1, o * side, h, bk), bar = (k, s0, s1, y0, y1, o0, o1, h) => { const y = [y0, y1]; k === 0 || f.quad(k, s0, s1, ...y, o1 * side, h); for (const [s] of [[s0], [s1]]) k.pushQuad(0, f.p(s, y0, o0 * side), f.p(s, y1, o0 * side), f.p(s, y1, o1 * side), f.p(s, y0, o1 * side), h); for (const v of y) k.pushQuad(0, f.p(s0, v, o0 * side), f.p(s0, v, o1 * side), f.p(s1, v, o1 * side), f.p(s1, v, o0 * side), h, [0, v === y1 ? 1 : -1, 0]); };
  for (let i = 0; i < n; i++) {
    const s = i * w, end = i === 0 || i === n - 1, door = i === 3 || i === 6 || i === 7 || i === 10;
    if (end) { q(b, s, s + w, F, top, 0, PANEL); for (const y of [2.4, 4.8, 7.2]) q(d, s, s + w, F + y, F + y + .05, .02, DARK); q(d, s + w / 2 - .03, s + w / 2 + .03, F, top, .02, DARK); continue; }
    q(b, s, s + w, F, F + .5, 0, BASE); q(b, s, s + w, F + .5, F + 4.4, -.1, door || i % 3 === 1 ? LIT : PANE, door || i % 3 === 1 ? GLOW : GLASS);
    q(b, s, s + w, F + 4.4, F + 5.4, 0, WHITE); q(b, s, s + w, F + 5.4, top, -.1, i % 4 === 2 ? LIT : PANE, i % 4 === 2 ? GLOW : GLASS);
    for (let m = 1; m < 4; m++) q(d, s + w * m / 4 - .05, s + w * m / 4 + .05, F + .5, top, 0, WHITE);
    for (const y of [3, 6.9, 8.6, 10.2]) q(d, s, s + w, F + y - .04, F + y + .04, 0, WHITE);
    if (door) { // Glass vestibule with sliding leaves.
      const x = X0 + s + w / 2, z1 = ZF + 2.4; addBox(b, x - 2.6, x + 2.6, F + 2.9, F + 3.35, ZF, z1 + .3, WHITE, 0, { bottom: true });
      for (const o of [-2.5, 2.5]) { b.pushQuad(GLASS, [x + o, F, ZF], [x + o, F + 2.9, ZF], [x + o, F + 2.9, z1], [x + o, F, z1], PANE); addBox(b, x + o - .06, x + o + .06, F, F + 2.9, z1 - .12, z1, WHITE); }
      for (const o of [-1.25, 0, 1.25]) addBox(d, x + o - .035, x + o + .035, F, F + 2.9, z1 - .1, z1, DARK);
      b.pushQuad(GLASS, [x - 2.5, F, z1 - .05], [x - 2.5, F + 2.9, z1 - .05], [x - 1.25, F + 2.9, z1 - .05], [x - 1.25, F, z1 - .05], PANE); b.pushQuad(GLASS, [x + 1.25, F, z1 - .05], [x + 1.25, F + 2.9, z1 - .05], [x + 2.5, F + 2.9, z1 - .05], [x + 2.5, F, z1 - .05], PANE);
    }
  }
  // Columns carry the deep eave over the kerb walk. Slim raking struts at the top.
  for (let i = 0; i <= n; i++) { const x = X0 + i * w; addBox(b, x - .22, x + .22, F, top, ZF - .1, ZF + .25, WHITE, 0, { bottom: false, top: false });
    if (i % 2 === 0) { const z = ZE - 1.6; tube(b, [[x, F, z], [x, hall(z) + .02, z]], .24, WHITE, { sides: 7 }); tube(d, [[x, F + 7, z], [x + 2.6, hall(z), z]], .08, WHITE, { sides: 4 }); tube(d, [[x, F + 7, z], [x - 2.6, hall(z), z]], .08, WHITE, { sides: 4 }); } }
  quadUp(b, X0 - 1, X1 + 1, ZF, ZE, F - .02, 0xaaa79f); b.pushQuad(0, [X0 - 1, -4, ZE], [X1 + 1, -4, ZE], [X1 + 1, F - .02, ZE], [X0 - 1, F - .02, ZE], BASE, [0, 0, 1]);
  for (const x of [X0 - 1, X1 + 1]) b.pushQuad(0, [x, -4, ZF], [x, F - .02, ZF], [x, F - .02, ZE], [x, -4, ZE], BASE);
  for (let i = 1; i < n; i += 2) { const x = X0 + (i + .5) * w; quadDown(b, x - 1.2, x + 1.2, ZE - 3.2, ZE - 2.9, hall(ZE - 3) - .02, 0xe6dfcf, GLOW); }

  for (let i = 0; i < 4; i++) addBox(b, X0 - 1, X1 + 1, F - .4 - .22 * i, F - .2 - .22 * i, ZE, ZE + .4 * (i + 1), i % 2 ? 0xa39f97 : 0xb1ada4);
  // Seven long narrow skylights on the street side roof and two plant rooms between the roofs (aerial imagery).
  for (let i = 0; i < 7; i++) { const x = 1.3 + (i - 3) * 12, n = 4, P = (u, t, o) => { const z = lerp(0, 20.5, t); return [x + u, hall(z) + .7 + o, z]; };
    for (let k = 0; k < n; k++) for (const o of [-1, 1]) { const a = k / n, c = (k + 1) / n;
      b.pushQuad(0, P(o * 1.05, a, -.2), P(o * 1.05, a, .35), P(o * 1.05, c, .35), P(o * 1.05, c, -.2), WHITE, [o, 0, 0]);
      b.pushQuad(GLASS, P(o * 1.05, a, .35), P(o * 1.05, c, .35), P(0, c, 1.05), P(0, a, 1.05), 0x7d949c, [o, 1.5, 0]); }
    for (const [t, g] of [[0, -1], [1, 1]]) { b.pushTri(0, P(-1.05, t, .35), P(0, t, 1.05), P(1.05, t, .35), WHITE, [0, 0, g]); b.pushQuad(0, P(-1.05, t, -.3), P(-1.05, t, .35), P(1.05, t, .35), P(1.05, t, -.3), WHITE, [0, 0, g]); }
    for (let k = 1; k < 12; k++) for (const o of [-1, 1]) d.pushQuad(0, P(o * 1.06, k / 12 - .004, .37), P(o * 1.06, k / 12 + .004, .37), P(0, k / 12 + .004, 1.07), P(0, k / 12 - .004, 1.07), WHITE, [o, 1.5, 0]); }
  for (const [x0, x1, z0] of [[-20.5, -2.5, -13.5], [.5, 10.5, -13.5], [10.5, 21.5, -14.6], [6, 15, -8.6]]) { const y = wing(z0), t = hall(ZB) + (z0 < -9 ? 1.5 : .9); addBox(b, x0, x1, y - .5, t, z0, ZB - 1.3, 0xb3bbbd); addBox(b, x0 - .15, x1 + .15, t, t + .18, z0 - .15, ZB - 1.15, 0xc6cbcb); for (let k = 0; k < 4; k++) addBox(d, x0 + 1, x1 - 1, t - 1.5 + k * .3, t - 1.36 + k * .3, z0 - .05, z0, 0x7d868b); }

  // End walls and gables follow the curved roofs.
  const flank = (pts, fy, cols, rows) => { for (let i = 0; i + 1 < pts.length; i++) {
    const [p, r] = [pts[i], pts[i + 1]], P = (t, y, o = 0) => [lerp(p[0], r[0], t) + o, y, lerp(p[1], r[1], t)], s = Math.sign(p[0]) * .06;
    b.pushQuad(0, P(0, F), P(0, fy(p[1])), P(1, fy(r[1])), P(1, F), PANEL, [s, 0, 0]);
    if (!cols(i)) continue;
    for (const [a, c] of rows) { b.pushQuad(GLASS, P(.12, F + a, s), P(.12, F + c, s), P(.88, F + c, s), P(.88, F + a, s), PANE, [s, 0, 0]);
      for (const t of [.12, .37, .63, .88]) d.pushQuad(0, P(t - .012, F + a, s * 1.6), P(t - .012, F + c, s * 1.6), P(t + .012, F + c, s * 1.6), P(t + .012, F + a, s * 1.6), WHITE, [s, 0, 0]);
      for (const y of [a, c]) d.pushQuad(0, P(.11, F + y - .06, s * 1.7), P(.11, F + y + .06, s * 1.7), P(.89, F + y + .06, s * 1.7), P(.89, F + y - .06, s * 1.7), WHITE, [s, 0, 0]); }
  } };
  for (const s of [-1, 1]) {
    const x = s < 0 ? X0 : X1; flank(Array.from({ length: 7 }, (_, i) => [x, lerp(ZF, ZB, i / 6)]), hall, i => i < 5, [[1, 3.8], [5.8, 8.6]]);
    flank(Array.from({ length: 6 }, (_, i) => { const z = lerp(ZB, -37, i / 5); return [wx(z, s), z]; }), wing, i => i > 0, [[1, 3.6], [5.6, 8.4]]);
    // South return of the wing beside the hall.
    const a = [s * (s < 0 ? 55.3 : 59.6), x]; b.pushQuad(0, [a[0], F, ZB], [a[0], wing(ZB), ZB], [x, wing(ZB), ZB], [x, F, ZB], PANEL, [0, 0, 1]);
    b.pushQuad(0, [lerp(a[0], x, .3), F, ZB + .05], [lerp(a[0], x, .3), F + 2.5, ZB + .05], [lerp(a[0], x, .62), F + 2.5, ZB + .05], [lerp(a[0], x, .62), F, ZB + .05], DARK, [0, 0, 1]);
  }
  // Clerestory between the two roofs.
  b.pushQuad(GLASS, [X0, wing(ZB) + .7, ZB], [X0, hall(ZB), ZB], [X1, hall(ZB), ZB], [X1, wing(ZB) + .7, ZB], PANE, [0, 0, -1]);
  for (let i = 0; i <= 28; i++) { const x = lerp(X0, X1, i / 28); (i % 2 ? d : b).pushQuad(0, [x - .09, wing(ZB) + .7, ZB - .06], [x - .09, hall(ZB), ZB - .06], [x + .09, hall(ZB), ZB - .06], [x + .09, wing(ZB) + .7, ZB - .06], WHITE, [0, 0, -1]); }

  // Apron side: ground floor for baggage and services, lounge glass above.
  const a = edge([66.5, -36.7], [-67.2, -37.2], -1), out = a.p(1, 0, 1)[2] < -37 ? 1 : -1, m = 18, v = a.len / m, tp = wing(-37), Q = (k, s0, s1, y0, y1, o, h, bk) => a.quad(k, s0, s1, y0, y1, o * out, h, bk);
  for (let i = 0; i < m; i++) { const s = i * v, gate = i % 6 === 2, solid = i === 0 || i === m - 1;
    Q(b, s, s + v, F, F + 4.6, 0, i % 2 ? PANEL : 0xb4babc); if (solid) { Q(b, s, s + v, F + 4.6, tp, 0, PANEL); continue; }
    if (gate) { Q(b, s + .9, s + v - .9, F, F + 3.6, .05, 0x7e8a90); for (let y = .6; y < 3.5; y += .6) Q(d, s + .9, s + v - .9, F + y, F + y + .05, .08, DARK); } else Q(b, s + .8, s + v - .8, F + 1.6, F + 3.4, .05, PANE, GLASS);
    Q(b, s, s + v, F + 4.6, F + 5.3, .1, WHITE); Q(b, s, s + v, F + 5.3, tp, -.1, i % 4 === 1 ? LIT : PANE, i % 4 === 1 ? GLOW : GLASS);
    Q(b, s - .14, s + .14, F, tp, .22, WHITE); for (let k = 1; k < 4; k++) Q(d, s + v * k / 4 - .04, s + v * k / 4 + .04, F + 5.3, tp, 0, WHITE); Q(d, s, s + v, F + 7.4, F + 7.5, 0, WHITE);
  }
  // Two boarding bridges: fixed link, round pivot, sloping tunnel on wheels, cab.
  for (const [x, zp, tx, tz] of [[-41, -42, -48, -61], [15.5, -49, 5, -68]]) {
    const y = F + 4.9, z0 = -37, t = [tx, y - 1, tz];
    addBox(b, x - 1.6, x + 1.6, y, y + 3, zp, z0, WHITE, 0, { bottom: true }); for (const s of [-1, 1]) b.pushQuad(GLASS, [x + s * 1.63, y + 1, zp + 1.8], [x + s * 1.63, y + 2.2, zp + 1.8], [x + s * 1.63, y + 2.2, z0 - .4], [x + s * 1.63, y + 1, z0 - .4], PANE);
    tube(b, [[x, -8, zp], [x, y, zp]], .5, METAL, { sides: 8 }); ringWall(b, Array.from({ length: 12 }, (_, i) => [x + 2.3 * Math.cos(i * Math.PI / 6), zp + 2.3 * Math.sin(i * Math.PI / 6)]), y - .2, y + 3.3, PANEL);
    for (const [k, dn] of [[y + 3.3, false], [y - .2, true]]) slab(b, Array.from({ length: 12 }, (_, i) => [x + 2.3 * Math.cos(i * Math.PI / 6), zp + 2.3 * Math.sin(i * Math.PI / 6)]), k, METAL, { down: dn });
    const dir = [t[0] - x, t[2] - zp], l = Math.hypot(...dir), ux = dir[0] / l, uz = dir[1] / l;
    const box = (s0, s1, hw, h0, h1, hex, bk = 0, faces = 'tbsf') => { const P = (s, o, h) => [x + ux * s - uz * o, y - s / l + h, zp + uz * s + ux * o];
      for (const o of [-hw, hw]) b.pushQuad(bk, P(s0, o, h0), P(s0, o, h1), P(s1, o, h1), P(s1, o, h0), hex, [-uz * Math.sign(o), 0, ux * Math.sign(o)]);
      if (faces.includes('t')) { b.pushQuad(bk, P(s0, -hw, h1), P(s1, -hw, h1), P(s1, hw, h1), P(s0, hw, h1), hex, [0, 1, 0]); b.pushQuad(bk, P(s0, -hw, h0), P(s1, -hw, h0), P(s1, hw, h0), P(s0, hw, h0), hex, [0, -1, 0]); }
      if (faces.includes('f')) for (const [s, g] of [[s0, -1], [s1, 1]]) b.pushQuad(bk, P(s, -hw, h0), P(s, -hw, h1), P(s, hw, h1), P(s, hw, h0), hex, [ux * g, 0, uz * g]); };
    box(2, l * .58, 1.4, .1, 2.9, WHITE); box(l * .52, l, 1.65, -.05, 3.05, PANEL); box(3, l * .5, 1.43, 1.1, 2.1, PANE, GLASS, ''); box(l * .6, l * .92, 1.68, 1.1, 2.1, PANE, GLASS, ''); box(l, l + 2.6, 2, -.2, 3.4, DARK);
    const P = [x + ux * l * .82, zp + uz * l * .82]; for (const o of [-1.9, 1.9]) tube(b, [[P[0] - uz * o, -8, P[1] + ux * o], [P[0] - uz * o, y - 1, P[1] + ux * o]], .2, METAL, { sides: 6 }); addBox(b, P[0] - 2.4, P[0] + 2.4, -.9, .1, P[1] - .5, P[1] + .5, DARK);
  }
  // Name in letters standing on the eave.
  const zL = ZE - .35, yL = hall(zL) + .95; letters(b, '포항경주공항', (u, y) => [1 + u, yL + y, zL], 2.3, 0x3d6fa8, [0, 0, 1]);
  for (let i = 0; i < 9; i++) tube(d, [[-6.5 + i * 1.9, yL - .5, zL - .15], [-6.5 + i * 1.9, yL + 2, zL - .15]], .04, DARK, { sides: 3 }); addBox(b, -7.2, 9.2, yL - .2, yL - .08, zL - .2, zL - .08, DARK);
  return L;
}
export const SITE = { at: [35.98412, 129.43403], er: 40, ring: [[-69, -63], [69, -63], [69, -2], [53, 0], [53, 39], [-51, 39], [-51, 0], [-69, -2]], dem: 27.6, h: 20.1, r: 82, near: 1500, night: 1,
  coll: [[X0, X1, ZB, ZF, 16], { pts: WING, h: 13 }, ...[[-41, -42], [15.5, -49]].map(([x, z]) => [x - .5, x + .5, z - .5, z + .5, 9]), ...Array.from({ length: 8 }, (_, i) => { const x = +(X0 + i * 2 * 98.9 / 14).toFixed(1); return [x - .25, x + .25, 35.7, 36.3, 11]; })],
  notes: 'Outline from OpenStreetMap (ODbL). Opening in June 2002 from https://en.wikipedia.org/wiki/Pohang_Airport. Heights, curved roofs, glazing bays, canopy, boarding bridges and colours are estimated.',
  note: '포항경주공항 터미널이 지도에 있는 실제 평면대로 서고, 도로 쪽 유리벽과 휘어진 지붕, 활주로 쪽 탑승교 두 개가 보입니다.' };
