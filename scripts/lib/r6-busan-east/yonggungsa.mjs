// Haedong Yonggungsa, seaside temple in Gijang. Plan: OpenStreetMap footprints (ODbL) of the main hall, the
// small hall beside it and a lower hall, with aerial imagery for the arched bridge, terrace edge and the Gwaneum
// on the hill; the main hall faces the sea to the north-east.
// View from the sea side (three arched bridge, balustraded terrace, brick wall, yellow hall with its gable to the
// front, open green doors) compared by eye with a visitor photo, Korea Tourism Organization, nothing stored:
//   https://korean.visitkorea.or.kr/detail/rem_detail.do?cotid=2c619c22-a4a4-4389-9258-4f15c426f8a4
// Estimated: all heights, the back sides, the exact places of the lion pagoda, gilt Budai and pigs.
import { createLeveled, addBox, addPolyFrustum, addTaperedBox, edge, slab, tube, addBlob, GLASS } from '../leveled-kit.mjs';
import { hall, place, masonry, spread, steps, gable, frame, stoneBase, tiledWall, tone, PAINT, C } from './hanok.mjs';
import { ball, both, block, rocks, lantern } from './stone.mjs';
import { form, standing, seated, lotus } from './figures.mjs';

const RY = 127.04 * Math.PI / 180, F = 2.2, GOLD = 0xc99a3a, ST = 0xb3ada1, STD = 0x8f8a80;
export const frameOf = { x: 0, z: 0, ry: RY };

/** Three storey stone pagoda with four sitting lions in the base. */
function pagoda(L, x, y, z) {
  const Q = both(L, { x, y, z, s: 1.05 }), { b, d } = Q;
  block(b, 0, -.2, 0, 3, .5, 3, STD); block(b, 0, .3, 0, 2.5, .45, 2.5, ST); block(b, 0, .75, 0, 2.7, .14, 2.7, ST);
  for (const [k, m] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const q = both(Q, { x: k * .78, y: .89, z: m * .78, ry: Math.atan2(k, m) });
    addPolyFrustum(q.d, { y0: 0, y1: .8, r0: .36, r1: .2, sides: 5, hex: ST, capTop: false }); ball(q.d, 0, .92, .12, .21, .2, .21, ST, 0);
  }
  addPolyFrustum(b, { y0: .89, y1: 1.95, r0: .3, r1: .24, sides: 6, hex: ST });
  block(b, 0, 1.95, 0, 2.3, .22, 2.3, ST);
  let yy = 2.17, w = 1.3, bh = .95;
  for (let i = 0; i < 3; i++) {
    block(b, 0, yy, 0, w, bh, w, ST, { top: false }); for (const s of [-1, 1]) for (const e of [edge([-w / 2, s * w / 2], [w / 2, s * w / 2], s)]) e.bar(d, .12, w - .12, yy + .1, yy + bh - .1, 0, .03, 0xa39d92);
    yy += bh; const r = w * .92; addTaperedBox(b, -w * .58, w * .58, -w * .58, w * .58, -r, r, -r, r, yy, yy + .2, ST, false); addTaperedBox(b, -r, r, -r, r, -w * .42, w * .42, -w * .42, w * .42, yy + .2, yy + .5, 0xa8a298);
    yy += .5; w *= .84; bh *= .55;
  }
  addPolyFrustum(b, { y0: yy, y1: yy + .2, r0: .3, r1: .34, sides: 6, hex: ST }); addPolyFrustum(b, { y0: yy + .2, y1: yy + 1.15, r0: .08, r1: .05, sides: 4, hex: STD });
  for (let i = 0; i < 3; i++) addPolyFrustum(d, { y0: yy + .35 + i * .22, y1: yy + .43 + i * .22, r0: .22 - i * .04, r1: .22 - i * .04, sides: 6, hex: ST });
}
function pig(L, o) {
  const { b, d } = both(L, o);
  addBlob(b, { x: 0, y: .62, z: 0, rx: .52, ry: .5, rz: .85, hex: GOLD, jit: 0, sub: 1, flattenBottom: .9 }); ball(b, 0, .78, .78, .36, .36, .34, GOLD, 0); addPolyFrustum(both({ b, d }, { y: .72, z: 1 }).b, { y0: -.12, y1: .12, r0: .16, r1: .16, sides: 6, hex: 0xa87c28 });
  for (const k of [-1, 1]) { ball(d, k * .24, 1.08, .72, .13, .16, .07, GOLD, 0); for (const m of [-.45, .45]) block(b, k * .3, -.05, m, .22, .4, .24, GOLD); }
  block(b, 0, -.75, .1, 1.5, .72, 2.4, ST);
}

// Main hall colours: posts bleached by sun and salt, green beams, red-brown gable boards.
const TEMPLE = { ...PAINT, post: 0x9c8566, beam: 0x55786a, band: 0x9a5238, plaster: 0xb9a680, paper: 0x3f7a63, gable: 0x8a4632 };

/** Stone balustrade: posts with a budded top, a thick top rail and a thin lower one. Posts are close-up only. */
function rail({ b, d }, pts, { h = 1, gap = 2, hex = 0xbdb5a5, far = b } = {}) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], e = edge([p[0], p[2]], [q[0], q[2]]), n = Math.max(1, Math.round(e.len / gap)), Y = s => p[1] + (q[1] - p[1]) * s / e.len, out = [-e.dz, 0, e.dx];
    const strip = (B, y0, y1, o) => { for (const s of [-1, 1]) B.pushQuad(0, e.p(0, Y(0) + y0, o * s), e.p(0, Y(0) + y1, o * s), e.p(e.len, Y(e.len) + y1, o * s), e.p(e.len, Y(e.len) + y0, o * s), hex, out.map(v => -v * s)); };
    strip(far, h * .66, h * .86, .09); far.pushQuad(0, e.p(0, Y(0) + h * .86, -.09), e.p(0, Y(0) + h * .86, .09), e.p(e.len, Y(e.len) + h * .86, .09), e.p(e.len, Y(e.len) + h * .86, -.09), hex, [0, 1, 0]); strip(d, h * .1, h * .3, .07);
    for (let k = i ? 1 : 0; k <= n; k++) {
      const s = e.len * k / n, B = d, y = Y(s), c = [[-.13, -.13], [.13, -.13], [.13, .13], [-.13, .13]].map(([u, o]) => t => e.p(s + u, y + t, o));
      for (let j = 0; j < 4; j++) { const u = c[j], v = c[(j + 1) % 4]; B.pushQuad(0, u(-.05), u(h + .06), v(h + .06), v(-.05), hex); B.pushTri(0, u(h + .06), v(h + .06), e.p(s, y + h + .22, 0), hex, [0, .6, 0]); }
      if (k < n) for (const o of [.05]) { const m = s + e.len / n / 2, y0 = Y(m) + h * .3, y1 = Y(m) + h * .68; d.pushQuad(0, e.p(m - .07, y0, o), e.p(m - .2, y1, o), e.p(m + .2, y1, o), e.p(m + .07, y0, o), hex, [e.dz, 0, -e.dx]); }
    }
  }
}

/** Bridge along x (24 m) with three arches, cobbled sides, pale arch rings and stone balustrades. */
function bridge(L) {
  const { b, d } = L, X0 = 1.5, X1 = 26, C0 = 30, W = 1.35, FOOT = -8.4, ROCK = [0x9d8f74, 0x8b8069, 0xaa9b7e, 0x958a76];
  const arches = [[11, 15.3, F - 5.3, 1.55], [15.9, 20.2, F - 5.35, 1.6], [20.8, 25, F - 6, 1.45]];
  const deck = x => { const t = Math.max(0, Math.min(1, (x - 8.5) / 8)), q = Math.max(0, (x - 16.5) / 9.5); return F - 3.9 + .85 * t * t * (3 - 2 * t) - 2.1 * q ** 1.6; };
  const under = x => { for (const [a, c, y, r] of arches) if (x > a - 1e-6 && x < c + 1e-6) { const u = (x - (a + c) / 2) / ((c - a) / 2); return y + r * Math.sqrt(Math.max(0, 1 - u * u)); } return FOOT; };
  const cuts = [X0, 5, 8.5, 9.8]; for (const [a, c] of arches) for (let k = 0; k <= 7; k++) cuts.push((a + c) / 2 - Math.cos(k / 7 * Math.PI) * (c - a) / 2); cuts.push(X1);
  for (let i = 0; i + 1 < cuts.length; i++) {
    const p = cuts[i], q = cuts[i + 1], m = (p + q) / 2, open = under(m) > FOOT, [up, uq] = open ? [under(p + 1e-7), under(q - 1e-7)] : [FOOT, FOOT];
    for (const s of [-1, 1]) {
      const z = C0 + s * W, rows = open ? 1 : 4;
      for (let r = 0; r < rows; r++) { const y = (lo, x) => lo + (deck(x) - lo) * r / rows, Y = (lo, x) => lo + (deck(x) - lo) * (r + 1) / rows; b.pushQuad(0, [p, y(up, p), z], [p, Y(up, p), z], [q, Y(uq, q), z], [q, y(uq, q), z], ROCK[(i * 3 + r) % 4], [0, 0, s]); }
      if (open) { const g = x => { const a = arches.find(v => m > v[0] && m < v[1]), c = (a[0] + a[1]) / 2, l = Math.hypot(x - c, under(x) - a[2] + .4) || 1; return [x + (x - c) / l * .34, under(x) + (under(x) - a[2] + .4) / l * .34]; }, u = g(p + (p < m ? 1e-7 : 0)), v = g(q - 1e-7); b.pushQuad(0, [p, up, z + s * .07], [u[0], u[1], z + s * .07], [v[0], v[1], z + s * .07], [q, uq, z + s * .07], i % 2 ? 0xb9ad93 : 0xaca088, [0, 0, s]); }
      b.pushQuad(0, [p, deck(p) - .02, z + s * .16], [p, deck(p) + .16, z + s * .16], [q, deck(q) + .16, z + s * .16], [q, deck(q) - .02, z + s * .16], 0xbdb5a4, [0, 0, s]); b.pushQuad(0, [p, deck(p) + .16, z + s * .16], [p, deck(p) + .16, z - s * .3], [q, deck(q) + .16, z - s * .3], [q, deck(q) + .16, z + s * .16], 0xbdb5a4, [0, 1, 0]);
    }
    b.pushQuad(0, [p, deck(p) + .05, C0 - W], [p, deck(p) + .05, C0 + W], [q, deck(q) + .05, C0 + W], [q, deck(q) + .05, C0 - W], 0xaaa393, [0, 1, 0]);
    if (open) b.pushQuad(0, [p, up, C0 - W], [p, up, C0 + W], [q, uq, C0 + W], [q, uq, C0 - W], 0x857b69, [0, -1, 0]);
  }
  for (const [a, c, y] of arches) for (const [x, s] of [[a, 1], [c, -1]]) b.pushQuad(0, [x, FOOT, C0 - W], [x, y, C0 - W], [x, y, C0 + W], [x, FOOT, C0 + W], 0x8b8069, [s, 0, 0]);
  // Dressed blocks on the solid stretch at the temple end.
  masonry(b, edge([10.2, C0 + W + .03], [X0, C0 + W + .03], 1), { y0: FOOT, y1: F - 4, course: .82, len: 1.5, hex: 0x9b9382, vary: .12, gap: .03, seed: 21 });
  const xs = [X0 + .15, 4.6, 7.4, 9.7, 11.7, 13.7, 15.7, 17.7, 19.7, 21.7, 23.8, X1 - .2];
  for (const s of [-1, 1]) rail(L, xs.map(x => [x, deck(x) + .14, C0 + s * 1.2]), { gap: 3, h: .92, hex: 0xc0b8a7 });
  for (let i = 0; i < 5; i++) addBox(b, X1 + i * .42, X1 + i * .42 + .44, FOOT, deck(X1) - .1 - i * .24, C0 - W, C0 + W, i % 2 ? 0xa39b8a : 0xb0a895);
}

/** Yellow hall beside the main hall, its boarded gable to the sea. */
function yellowHall(L) {
  place(L, { ...at2(20.6, 3.4), y: 0, ry: RY - Math.PI / 2 }, () => {
    const { b, d } = L, YEL = 0xd0a02c, X = 8, Z = 5.6, y = F + .3, t = y + 2.75, BOARD = 0xa8683a;
    addBox(b, -X - .3, X + .3, -5, y, -Z - .3, Z + .3, 0xa8a297);
    const ring = [[X, -Z], [X, Z], [-X, Z], [-X, -Z]];
    ring.forEach((p, i) => { const q = ring[(i + 1) % 4], e = edge(p, q, 1), front = i === 0;
      e.quad(b, 0, e.len, y, t, 0, front ? YEL : tone(YEL, i === 2 ? .92 : .97)); e.bar(b, 0, e.len, y, y + .22, 0, .05, 0x9a7a4a);
      const n = front ? 3 : 5; for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .12, Math.max(.12, e.len * k / n)); e.bar(front ? b : d, s - .12, s + .12, y, t, 0, .06, tone(YEL, front ? 1.06 : .9)); }
      for (let k = 0; k < n; k++) { if (front && k === 2 || i === 2 && k % 2) continue; const m = e.len * (k + .5) / n; e.quad(b, m - .72, m + .72, y + 1, y + 2.15, .03, 0xc9bfa8); e.quad(b, m - .62, m + .62, y + 1.1, y + 2.05, .045, 0x59656a, GLASS); e.quad(d, m - .03, m + .03, y + 1.1, y + 2.05, .06, 0xc9bfa8); }
    });
    gable(L, { X: X + .9, Z: Z + 1.3, y: t - .05, h: 2.5, wx: X, wz: Z, nu: 2, gap: 1.6 });
    // Upright boards and the round white temple sign on the gable.
    for (const s of [-1, 1]) {
      const B = s > 0 ? b : d, x = s * (X + .55), top = z => t + .22 + 2.05 * (1 - Math.abs(z) / 6.5), n = s > 0 ? 18 : 6;
      for (let k = 0; k < n; k++) { const z0 = -6.2 + 12.4 * k / n, z1 = -6.2 + 12.4 * (k + 1) / n; b.pushQuad(0, [x, t - .1, z0], [x, top(z0), z0], [x, top(z1), z1], [x, t - .1, z1], k % 2 ? BOARD : tone(BOARD, .86), [s, 0, 0]); if (k === (n >> 1) - 1) b.pushTri(0, [x, top(z0), z0], [x, top(0), 0], [x, top(z1), z1], BOARD, [s, 0, 0]); }
      addBox(b, Math.min(x, x - s * .6), Math.max(x, x - s * .6), t - .22, t - .08, -6.4, 6.4, C.tileDark, 0, { bottom: true });
      if (s < 0) continue;
      const disc = (r, o, hex) => { for (let k = 0; k < 16; k++) { const p = [k, k + 1].map(v => v / 16 * Math.PI * 2); B.pushTri(0, [x + o, t + 1.02, 0], [x + o, t + 1.02 + Math.sin(p[0]) * r, Math.cos(p[0]) * r], [x + o, t + 1.02 + Math.sin(p[1]) * r, Math.cos(p[1]) * r], hex, [1, 0, 0]); } };
      disc(.82, .03, 0xd8d6d0); disc(.58, .045, 0x9a5a34);
      const bar = (z0, z1, y0, y1) => B.pushQuad(0, [x + .075, t + 1.02 + y0, z0], [x + .075, t + 1.02 + y1, z0], [x + .075, t + 1.02 + y1, z1], [x + .075, t + 1.02 + y0, z1], 0xd8d6d0, [1, 0, 0]), w = .065, m = .37;
      // Buddhist temple mark as seen from the sea side (left arm of the upright points left at the top).
      bar(-w, w, -m, m); bar(-m, m, -w, w); bar(0, m, m - 2 * w, m); bar(-m, 0, -m, -m + 2 * w); bar(-m, -m + 2 * w, 0, m); bar(m - 2 * w, m, -m, 0);
    }
  });
}

export function build() {
  const L = createLeveled({ flat: true, seed: 6 }), { b, d } = L, G = F - 1.3, CAP = 0xbdb5a5;
  place(L, frameOf, () => {
    // Upper terrace round the halls. Its front edge runs from the stairs past the yellow hall.
    const ring = [[-12, -10], [13.4, -10], [13.4, 9], [28.3, 9], [28.3, 17.5], [0, 17.5], [0, 9.5], [-12, 9.5]];
    slab(b, ring, F, 0xb1a894);
    for (let x = 2; x < 28; x += 2.6) d.pushQuad(0, [x - .02, F + .01, 10.5], [x - .02, F + .01, 17.4], [x + .02, F + .01, 17.4], [x + .02, F + .01, 10.5], 0x8f8878, [0, 1, 0]);
    for (const z of [12.4, 14.9]) d.pushQuad(0, [0, F + .012, z - .02], [0, F + .012, z + .02], [28.3, F + .012, z + .02], [28.3, F + .012, z - .02], 0x8f8878, [0, 1, 0]);
    // Front wall: a pale storey with a strip of small windows on the left, ribbed pale brick on the right.
    const front = edge([0, 17.5], [28.3, 17.5], -1), under = -4.6;
    front.quad(b, 0, 13, under, F - .3, 0, 0xb7ad98); front.quad(b, 13, 28.3, under, F - .3, 0, 0xa9a08c); front.quad(b, 0, 28.3, -7.5, under, .02, 0x8f8674);
    for (let k = 0; k < 11; k++) { const s = .7 + k * 1.1; front.quad(b, s, s + .78, F - 1.15, F - .65, .02, k % 4 === 2 ? 0x6b4a38 : 0x474c4d); front.quad(d, s - .06, s + .84, F - 1.21, F - .59, .012, 0x8a5a40); }
    for (let k = 0; k < 17; k++) front.bar(k % 2 ? d : b, 13.3 + k * .9, 13.48 + k * .9, under, F - .5, 0, .12, 0x6d6558); for (let r = 1; r < 9; r++) front.quad(d, 13, 28.3, under + r * .7, under + r * .7 + .03, .008, 0x8f8674);
    front.bar(b, 13, 28.3, F - 1.15, F - .95, 0, .16, 0xb3aa97); front.quad(b, 11.4, 12.8, under, F - 1.5, .03, 0x4e443a); front.bar(b, 11.2, 13, F - 1.5, F - 1.3, 0, .2, 0x8a5a40);
    front.bar(b, -.1, 28.4, F - .3, F + .02, -.5, .16, CAP);
    const side = (p, q, y0, y1, seed, [ix, iz] = [2, 5]) => { let e = edge(p, q, 1); const o = e.p(e.len / 2, 0, 1), m = e.p(e.len / 2, 0, 0); if (Math.hypot(o[0] - ix, o[2] - iz) < Math.hypot(m[0] - ix, m[2] - iz)) e = edge(p, q, -1); masonry(b, e, { y0, y1: y1 - .28, course: 2.1, len: 6, hex: 0x9d9484, vary: .16, gap: .045, seed }); e.bar(b, 0, e.len, y1 - .28, y1 + .02, -.5, .1, CAP); };
    side([-12, 9.5], [-12, -10], -4, F, 9); side([28.3, 9], [28.3, 17.5], -7, F, 10); side([0, 9.5], [-12, 9.5], G - 1, F, 11);
    front.quad(b, 0, .01, G, F, 0, CAP); side([0, 17.5], [0, 9.5], G - 1, F, 12);
    rail(L, [[.15, F, 14.6], [.15, F, 17.3], [28.1, F, 17.3], [28.1, F, 10]], { gap: 2.6, hex: CAP }); rail(L, [[-11.8, F, -8], [-11.8, F, 9.3], [-.2, F, 9.3]], { gap: 3.4, hex: CAP });
    // Stairs down to the lower court, with dragon cheeks.
    for (let i = 0; i < 7; i++) addBox(b, -.36 * (i + 1), -.36 * i, G - .3, F - (i + 1) * .186, 10.2, 13.9, i % 2 ? 0xada699 : 0xa19a8c);
    for (const z of [9.95, 14.15]) { b.pushQuad(0, [.2, F + .6, z - .2], [.2, F + .6, z + .2], [-3, G + .55, z + .2], [-3, G + .55, z - .2], CAP, [0, 1, 0]); for (const s of [-1, 1]) b.pushQuad(0, [.2, G, z + s * .2], [.2, F + .6, z + s * .2], [-3, G + .55, z + s * .2], [-3, G, z + s * .2], 0xaaa294, [0, 0, s]);
      tube(d, [[.1, F + .75, z], [-.8, F + .62, z + .08], [-1.7, F + .1, z - .08], [-2.6, G + .75, z], [-3.05, G + 1, z], [-3.4, G + .95, z]], t => .12 + t * .1, 0xa8a496, { sides: 5 }); ball(d, -3.35, G + 1.02, z, .36, .26, .24, 0xa8a496, 0); for (const s of [-1, 1]) tube(d, [[-3.2, G + 1.15, z + s * .12], [-2.85, G + 1.45, z + s * .2]], .04, 0xa8a496, { sides: 3 }); }
    // Lower court and the rocky point in front of it.
    const court = [[-17, -4], [-12, -4], [-12, 9.5], [0, 9.5], [0, 20], [4.2, 25.5], [4.2, 31.2], [-6, 32], [-13, 29], [-17, 18]];
    slab(b, court, G, 0xa89f8b); [[4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 0]].forEach(([i, j], k) => side(court[j], court[i], [-5, -8.2, -8.6, -8.2, -6.5, -4][k], G, 30 + k, [-5, 20]));
    rail(L, [[4, G, 24.6], [4, G, 31], [-6, G, 31.8], [-12.8, G, 28.8], [-16.8, G, 18]], { gap: 3.2, h: .85, hex: CAP });
    // Passage from the bridge under the point.
    { const e = edge([4.2, 28.5], [4.2, 31], -1); e.quad(b, .35, 2.15, F - 4, F - 1.9, .14, 0x2c2723); for (const s of [.1, 2.15]) e.bar(b, s, s + .25, F - 4, F - 1.85, .1, .3, 0xa79d88); e.bar(b, 0, 2.5, F - 1.9, F - 1.45, .1, .42, 0x4d3a2e); }
    // Brick wall with a tiled top behind the bridge.
    tiledWall(L, [[4.4, 26.4, -5.5, F - 1.75], [14, 26.4, -5.5, F - 1.75], [23.5, 26.4, -5.5, F - 1.95]], { hex: 0xa66c4e, base: 0x978a75 });
    { const e = edge([4.4, 26.4], [23.5, 26.4], -1); for (let r = 0; r < 6; r++) e.quad(d, 0, e.len, F - 2.1 - r * .2, F - 2.08 - r * .2, .16, 0x84513c); }
    bridge(L);
    rocks(b, [[-14.5, -6.8, 30, 5], [-8, -7.4, 33, 5.2], [0, -8.4, 34, 3.6], [27.8, -7, 32.8, 3.8], [30.6, -5.8, 28, 4.6]], [0xa08d70, 0x8d7e67, 0xb09c7c]);
    // Main hall.
    const xs = spread(5, 15.4, 1.15), zs = [-5.3, -1.8, 1.8, 5.3], y = F + 1.3;
    hall(L, { xs, zs, y, h: 4.4, over: 2.8, rise: 5.9, r: .28, bracket: 1.5, out: 1.05, gapB: 2.4, base: { out: 1.5, y0: F - 1.5 }, leaves: 4, c: TEMPLE, roof: { lift: .85, ridgeLift: .3, gap: 1.5, rafters: 1.7, ridgeH: .62, ornament: .7, nu: 6, ridge: 0x5a5a56, soffit: 0x7c4a38, rafter: 0x5a7a68 },
      sides: { front: 'none', back: 'plain', left: ['plain', 'plain', 'door'], right: ['plain', 'plain', 'door'] } });
    // Front bays: dark interior between folded green lattice leaves, carved panels above.
    for (let i = 0; i < 5; i++) {
      const a = xs[i] + .22, c = xs[i + 1] - .22, w = c - a, z = 5.12, Q = (B, x0, x1, y0, y1, dz, hex) => B.pushQuad(0, [x0, y0, z + dz], [x0, y1, z + dz], [x1, y1, z + dz], [x1, y0, z + dz], hex, [0, 0, 1]);
      Q(b, a, c, y, y + 2.75, -.05, i === 2 ? 0x6a5238 : 0x33261f); Q(b, a, c, y + 2.75, y + 4.05, 0, 0xab9468); addBox(b, a, c, y + 2.7, y + 2.92, z, z + .16, 0x8c4c34); addBox(b, a, c, y, y + .24, z - .05, z + .14, 0x8a7358); Q(d, a + .15, c - .15, y + 3.05, y + 3.9, .012, 0xc0ad83); Q(d, a + .5, c - .5, y + 3.2, y + 3.75, .024, i % 2 ? 0x5f8272 : 0x8f5a42);
      for (const s of [0, 1]) { const x0 = s ? c - w * .24 : a, x1 = x0 + w * .24; Q(b, x0, x1, y + .24, y + 2.7, .1, 0x3c7a61); Q(b, x0 + .08, x1 - .08, y + .34, y + .85, .115, 0x2f6350); for (let k = 1; k < 4; k++) Q(d, x0 + (x1 - x0) * k / 4 - .012, x0 + (x1 - x0) * k / 4 + .012, y + .95, y + 2.6, .115, 0x7fae95); for (let k = 0; k < 5; k++) Q(d, x0 + .05, x1 - .05, y + 1 + k * .38, y + 1.025 + k * .38, .118, 0x7fae95); }
    }
    // Name board and three white rings on the gable boards.
    b.pushQuad(0, [-1.35, F + 5.5, 6.35], [-1.35, F + 6.8, 6.95], [1.35, F + 6.8, 6.95], [1.35, F + 5.5, 6.35], 0x24282a, [0, -.3, 1]); for (const s of [-1, 1]) d.pushQuad(0, [s * 1.42 - .07, F + 5.45, 6.38], [s * 1.42 - .07, F + 6.85, 6.98], [s * 1.42 + .07, F + 6.85, 6.98], [s * 1.42 + .07, F + 5.45, 6.38], 0x9a5238, [0, -.3, 1]); for (let k = 0; k < 3; k++) d.pushQuad(0, [k * .8 - 1.1, F + 5.75, 6.5], [k * .8 - 1.1, F + 6.5, 6.83], [k * .8 - .5, F + 6.5, 6.83], [k * .8 - .5, F + 5.75, 6.5], 0xc8c4b8, [0, -.3, 1]);
    steps(b, -2.6, 2.6, 6.8, 8.9, F, F + 1.3, 5); for (const x of [-3, 2.6]) addBox(b, x, x + .4, F - .1, F + .75, 6.8, 9, 0xb8b2a6);
    // Lion pagoda at the hall's left corner; gilt Budai, pigs and lanterns in the lower court.
    { const from = [...b.buckets, ...d.buckets].map(k => k.pos.length); pagoda({ b, d }, 0, 0, 0); [...b.buckets, ...d.buckets].forEach((k, n) => { for (let i = from[n]; i < k.pos.length; i += 3) { k.pos[i] = k.pos[i] * .62 - 10.6; k.pos[i + 1] = k.pos[i + 1] * .62 + F + .1; k.pos[i + 2] = k.pos[i + 2] * .62 + 3.6; } }); }
    for (const [x, z, s] of [[2.4, 29.4, 1.1], [-8, 28.6, 1.15], [-14, 20, 1], [-3.6, 17.5, .95]]) lantern({ b }, x, G, z, s, CAP);
    const B = both({ b: d, d }, { x: -13.6, y: G, z: 11.5, ry: .5 }); block(B.b, 0, 0, 0, 2.6, .7, 2, ST); const bd = both(B, { y: .7 });
    form(bd.b, [[0, 1.15, .85], [.5, 1.2, .95, 0, .05], [1.15, .85, .7], [1.6, .6, .45], [1.75, .25, .24]], GOLD, { nu: 8, nv: 4 }); ball(bd.b, 0, 2.02, .04, .38, .4, .38, GOLD, 0); for (const k of [-1, 1]) { ball(bd.b, k * .95, .95, .25, .3, .5, .3, GOLD, 0); ball(bd.d, k * .36, 1.98, .02, .09, .24, .1, GOLD, 0); ball(bd.d, k * .13, 2.1, .4, .05, .03, .03, 0x5c4316, 0); }
    pig({ b: d, d }, { x: -10, y: G + .72, z: 12.4, ry: .35 });
  });
  yellowHall(L);
  // Small walled hall on the higher ground to the left, with a painted panel wall.
  place(L, { ...at2(-21.4, -.4), y: 0, ry: RY }, () => {
    stoneBase(L, -2.7, 2.7, -2.7, 2.7, -3, 4.2);
    hall(L, { xs: [-2, 2], zs: [-1.9, 1.9], y: 4.2, h: 3.1, over: 1.35, rise: 2.6, bracket: 0, r: .18, round: 4, g: .55, c: TEMPLE, sides: { front: 'none', back: 'plain', left: 'plain', right: 'plain' }, roof: { gap: 1.7, nu: 2, rafters: 2.4, ornament: .4 } });
    for (const [x0, x1, y0, y1, o, hex] of [[-1.85, 1.85, 4.2, 6.7, 1.8, 0xa9673c], [-.6, .6, 4.3, 6.4, 1.85, 0x3c7a61], [-1.7, -.8, 5.1, 6.3, 1.84, 0x9aa38e], [.8, 1.7, 5.1, 6.3, 1.84, 0x9aa38e]]) b.pushQuad(0, [x0, y0, o], [x0, y1, o], [x1, y1, o], [x1, y0, o], hex, [0, 0, 1]);
    for (const s of [-1, 1]) b.pushQuad(0, [s * 2.08, 5.2, -1.4], [s * 2.08, 6.35, -1.4], [s * 2.08, 6.35, 1.4], [s * 2.08, 5.2, 1.4], 0x8f9c8c, [s, 0, 0]);
  });
  // A lower hall by the shore.
  const low = (o, X, Z, y0, y1, n) => place(L, o, () => {
    stoneBase(L, -X + 1, X - 1, -Z + 1, Z - 1, y0, y1);
    frame(L, { xs: spread(n, 2 * X - 2.8), zs: [-Z + 1.3, Z - 1.3], y0: y1, y1: y1 + 2.9, r: .16, wood: 0x7a5a45, sides: { front: 'plain', back: 'plain', left: 'plain', right: 'plain' }, opt: { paper: C.paper, plaster: 0xd3cbb9 } });
    gable(L, { X, Z, y: y1 + 2.75, h: Z * .52, wx: X - 1.4, wz: Z - 1.3, nu: 2, gap: 3 });
  });
  low({ ...at2(-40.6, 11.2), y: 0, ry: RY - Math.PI / 2 - .25 }, 10.5, 4, -5.5, -.6, 4);
  // White standing Gwaneum on a walled round terrace up the hill to the left, looking out to sea.
  place(L, { ...at2(-39, -15), y: 0, ry: RY + .62 }, () => {
    const W = 0xd2cfc6, y = 9.6;
    addPolyFrustum(b, { y0: y - 8, y1: y + .5, r0: 5.4, r1: 5.2, sides: 10, hex: 0xa39c90 }); addPolyFrustum(b, { y0: y + .5, y1: y + 1.5, r0: 2.3, r1: 2.2, sides: 8, hex: ST }); addPolyFrustum(b, { y0: y + 1.5, y1: y + 2.2, r0: 1.9, r1: 1.7, sides: 8, hex: 0xa9a399 });
    lotus(L, 0, y + 2.1, 0, 2.3, 2.1, 1, W, 0xa9a498, 8);
    const none = { rng: b.rng, buckets: [], pushTri() {}, pushQuad() {}, pushIndexedMesh() {} };
    standing(both({ b, d: none }, { y: y + 3 }), 7.6, W, { kind: 'attendant', dark: 0xaaa69b });
    rail(L, Array.from({ length: 11 }, (_, i) => [Math.sin(i * Math.PI / 6 + .5) * 5, y + .5, Math.cos(i * Math.PI / 6 + .5) * 5]), { gap: 9 });
  });
  return L;
}
/** Point of the temple frame in world axes. */
export const at2 = (a, c) => ({ x: a * Math.cos(RY) + c * Math.sin(RY), z: -a * Math.sin(RY) + c * Math.cos(RY) });
