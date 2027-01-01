// Rock-carved standing Buddha at Icheon-dong, Andong. Published (encykorea.aks.ac.kr E0034659):
// 12.38 m high; body in shallow lines on a natural boulder, head a separate stone in the round with
// a large ushnisha, three neck lines, robe over both shoulders, bare chest with the hem of the inner
// garment, one hand at the belly and one at the chest with thumb and middle finger touching, incised
// single-petal lotus below. Estimated: head 2.4 m, boulder 7.2 m wide, side rocks, course of the
// folds, terrace, altar, lamps, pine and the facing toward the lower ground in the south-west.
// Local frame: z toward the viewer, y = 0 the worship terrace.
import { createLeveled, addBox, addPolyFrustum, addKoreanPine, surface } from '../leveled-kit.mjs';
import { C, place, stroke, noise, rock, steps, tone, outEdges, masonry } from './hanok.mjs';

export const RY = -.85;
const N = noise(5), R = 0xa39c8d, LINE = 0x7c7466, HI = 0xb3ac9c;
const front = (x, y) => .55 - .05 * Math.max(0, y) + .11 * N(x * .55, y * .4, 2) - .035 * x * x * .5;
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .92, metal: 0 }, seed: 3 }), { b, d } = L;
  place(L, { ry: RY }, () => {
    // Body boulder: flat carved face, rounded shoulders, rough back.
    const W = y => 3.65 - .012 * (y - 4) ** 2 * (y > 4 ? 1.1 : .3), TOP = 9.95;
    const nu = 14, nv = 15, col = (x, y) => tone(R, 1 + .07 * N(x * .8, y * .5, 9) + .09 * N(x * 2.6, y * .22, 4) - (y < .6 ? .1 : 0));
    const yTop = x => TOP - .42 * Math.max(0, Math.abs(x) - .9) ** 1.5 * .8, xy = (u, v) => { const t = u * 2 - 1, y = -2 + (TOP + 2) * v, x = W(y) * t; return [x, Math.min(y, -2 + (yTop(x) + 2) * v)]; };
    surface(b, (u, v) => { const [x, y] = xy(u, v), e = Math.max(0, Math.abs(u * 2 - 1) - .82) / .18; return [x, y, front(x, y) - e * e * .7 - Math.max(0, v - .93) * 6]; }, nu, nv, (u, v) => col(...xy(u, v)));
    // Top, sides and back as one rough shell behind the face.
    rock(b, (a, t) => { const c = Math.cos(a), s = Math.sin(a), y = -2 + (TOP + 1.9) * t, k = 1 - .16 * t ** 3 + .08 * N(c * 2, y * .4, s * 2), z = s > 0 ? Math.min(.6, s * 4) : s * 6.2; return [c * W(y) * k * 1.0, Math.min(y, yTop(c * 3.6) - .06) , (z - .5) * k - .25]; }, { nu: 14, nv: 6, hex: R, seed: 7 });
    // Neighbour rocks with the deep crack between them.
    rock(b, (a, t) => { const c = Math.cos(a), s = Math.sin(a), y = -3 + 11.3 * t, k = (1 - .5 * t ** 5) * (1 + .34 * N(c * 1.6 + 5, y * .3, s * 1.6)); return [6.3 + c * 3.0 * k - t * .5, y * (t > .8 ? 1 + .1 * c - .1 * s : 1), -2.9 + s * 3.4 * k]; }, { nu: 18, nv: 10, hex: 0x989184, seed: 11 });
    rock(b, (a, t) => { const c = Math.cos(a), s = Math.sin(a), y = -3 + 8.8 * t, k = (1 - .5 * t ** 4) * (1 + .34 * N(c * 1.6 + 9, y * .32, s * 1.6)); return [-6.0 + c * 3.2 * k + t * .5, y * (t > .8 ? 1 - .12 * c : 1), -3.5 + s * 3.4 * k]; }, { nu: 18, nv: 8, hex: 0x948d7f, seed: 13 });
    rock(b, (a, t) => { const c = Math.cos(a), s = Math.sin(a), k = (1 - .55 * t ** 2) * (1 + .3 * N(c * 2, t * 2, s * 2 + 3)); return [-7.6 + c * 1.9 * k, -3 + 5.2 * t, -.6 + s * 1.7 * k]; }, { nu: 12, nv: 4, hex: 0x8f897b, seed: 17 });
    rock(b, (a, t) => { const c = Math.cos(a), s = Math.sin(a), k = (1 - .5 * t ** 2) * (1 + .3 * N(c * 2, t * 2, s * 2 + 8)); return [8.9 + c * 1.7 * k, -3 + 4.6 * t, -.9 + s * 1.9 * k]; }, { nu: 12, nv: 4, hex: 0x8f897b, seed: 19 });

    // Robe and hands on the face.
    const at = o => (x, y) => [x, y, front(x, y) + o], F = at(.05), arc = (x0, y0, x1, y1, sag, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - sag * 4 * t * (1 - t)]; });
    const cut = (pts, w = .1) => { stroke(b, pts, w * .9, LINE, F); stroke(d, pts.map(([x, y]) => [x + .02, y - w * .8]), w * .6, HI, at(.045)); };
    cut(arc(-1.25, 9.5, -.55, 5.75, -.35)); cut(arc(1.25, 9.5, .15, 5.6, -.3)); // open collar
    cut(arc(-1.3, 7.05, .85, 7.2, .28), .08); cut(arc(-1.2, 6.85, .8, 7.0, .28), .06); // hem of the inner garment
    for (let i = 0; i < 5; i++) cut(arc(2.0 + i * .24, 9.3 - i * .42, -1.9 - i * .18, 4.7 - i * .78, .75 + i * .1, 8), .1);
    for (let i = 0; i < 4; i++) cut(arc(-1.75 - i * .36, 9.25 - i * .4, -2.0 - i * .3, 5.2 - i * .5, -.06), .09);
    for (let i = 0; i < 3; i++) cut(arc(2.75 + i * .22, 6.8 - i * .4, 2.2 + i * .35, 1.5, -.05), .09);
    for (let i = 0; i < 4; i++) cut(arc(-2.5 + i * .5, 2.0 - i * .1, 2.1 - i * .45, 2.3 - i * .1, .5 + i * .1, 7), .08);
    cut(arc(-2.9, 1.35, 2.9, 1.35, .12), .1);
    // Feet and lotus petals.
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) cut([[s * (.35 + i * .16), 1.2], [s * (.38 + i * .17), .98]], .06);
    for (let i = -3; i <= 3; i++) { const x = i * .88; cut([[x - .4, .92], [x - .36, .5], [x, .16], [x + .36, .5], [x + .4, .92]], .08); stroke(d, [[x - .2, .85], [x - .17, .58], [x, .38], [x + .17, .58], [x + .2, .85]], .05, LINE, F); }
    stroke(b, [[-3.4, 3.1], [-2.2, 3.35], [-.9, 3.2], [.6, 3.42], [2.1, 3.3], [3.4, 3.5]], .045, 0x6a6357, at(.035));
    // Raised hands: forearm, palm and fingers in low relief.
    const relief = (pts, w0, w1, o = .16, hex = 0xb0a897) => { for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l, ww = [w0 + (w1 - w0) * i / (pts.length - 1), w0 + (w1 - w0) * (i + 1) / (pts.length - 1)];
      const e = (r, w, k) => at(k ? o : .01)(r[0] + nx * w * (k ? .32 : .5), r[1] + ny * w * (k ? .32 : .5)); const [a0, a1, a2, a3] = [e(p, -ww[0], 0), e(p, -ww[0], 1), e(p, ww[0], 1), e(p, ww[0], 0)], [c0, c1, c2, c3] = [e(q, -ww[1], 0), e(q, -ww[1], 1), e(q, ww[1], 1), e(q, ww[1], 0)];
      b.pushQuad(0, a0, c0, c1, a1, tone(hex, .86)); b.pushQuad(0, a1, c1, c2, a2, hex); b.pushQuad(0, a2, c2, c3, a3, tone(hex, .94)); } };
    relief([[-2.7, 5.1], [-1.5, 4.75]], .95, .7, .1, 0xa9a190); relief([[-1.5, 4.75], [-.55, 4.7]], .85, .8, .2); // right hand flat at the belly
    for (let i = 0; i < 4; i++) relief([[-.6, 5.02 - i * .22], [.0, 4.99 - i * .22], [.46 - i * .07, 4.88 - i * .21]], .25, .19, .24);
    relief([[-1.15, 5.05], [-.85, 5.42], [-.5, 5.5]], .24, .15, .22);
    relief([[2.6, 5.55], [1.65, 6.05]], .95, .68, .1, 0xa9a190); relief([[1.7, 6.0], [1.12, 6.62]], .78, .82, .2); // left hand up at the chest
    for (let i = 0; i < 4; i++) { const x = .8 + i * .23, up = [.62, .3, .66, .55][i]; relief(i === 1 ? [[x, 6.95], [x - .16, 7.2], [x - .4, 7.02]] : [[x, 6.95], [x - .03, 6.95 + up * .6], [x - .02, 6.95 + up]], .24, .18, .24); }
    relief([[.85, 6.5], [.5, 6.75], [.5, 7.0]], .24, .15, .24);

    // Head in the round.
    place(L, { y: TOP - .28, z: -.75 }, () => {
      addPolyFrustum(b, { cx: 0, cz: 0, y0: -.4, y1: .55, r0: .85, r1: .68, sides: 14, hex: 0xaea594, capTop: false });
      for (const y of [.02, .2, .38]) addPolyFrustum(b, { cx: 0, cz: 0, y0: y, y1: y + .06, r0: .86 - y * .2, r1: .83 - y * .2, sides: 14, hex: LINE, capTop: false });
      const T = [[.3, .3], [.36, .52], [.5, .7], [.78, .95], [1.15, 1.06], [1.5, 1.06], [1.78, 1.0], [2.0, .84], [2.14, .56], [2.2, .5], [2.36, .5], [2.52, .4], [2.66, .02]];
      const rad = y => { let i = 0; while (i < T.length - 2 && y > T[i + 1][0]) i++; const t = Math.max(0, Math.min(1, (y - T[i][0]) / (T[i + 1][0] - T[i][0]))); return T[i][1] + (T[i + 1][1] - T[i][1]) * t; };
      const hz = (x, y) => { const r = rad(y); return Math.sqrt(Math.max(0, r * r - x * x)) * .98; }, hair = (a, y) => y > 1.72 - .25 * Math.max(0, Math.cos(a) ** 8) - (Math.sin(a) < .1 ? 1.1 : 0);
      const cols = 18; surface(b, (u, v) => { const k = v * (T.length - 1), i = Math.min(T.length - 2, Math.floor(k)), f = k - i, y = T[i][0] + (T[i + 1][0] - T[i][0]) * f, r = T[i][1] + (T[i + 1][1] - T[i][1]) * f, a = -u * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r * .98]; }, cols, T.length - 1, (u, v) => { const k = Math.round(v * (T.length - 1)), y = T[k][0], a = -u * Math.PI * 2; return hair(a, y) ? 0x6f6a60 : 0xbdb09c; });
      const H = o => (x, y) => [x, y, hz(x, y) + o], S = (p, w, h, o = .03, k = b) => stroke(k, p, w, h, H(o));
      for (const s of [-1, 1]) {
        S([[s * .13, 1.42], [s * .28, 1.53], [s * .5, 1.52], [s * .7, 1.38]], .07, 0x7a7163);
        S([[s * .17, 1.24], [s * .32, 1.31], [s * .5, 1.3], [s * .66, 1.2]], .11, 0xa79a87, .05); S([[s * .17, 1.19], [s * .34, 1.2], [s * .5, 1.195], [s * .66, 1.16]], .05, 0x4c463d, .055); S([[s * .2, 1.12], [s * .4, 1.1], [s * .62, 1.12]], .04, 0x8b8070, .04);
        for (const [y0, y1, w, o] of [[.62, .95, .1, .14], [.95, 1.35, .13, .1], [1.35, 1.62, .16, .16]]) addBox(b, s * 1.0 - .05, s * 1.0 + .11 * s + .05 * s, y0, y1, -.18 - w * .4, .02 + w * .3, 0xaea18d);
        S([[s * .17, .84], [s * .24, .97], [s * .22, 1.05]], .04, 0x94877a, .03, d);
      }
      const nose = [[1.42, .07, .05], [1.2, .09, .16], [1.0, .16, .27], [.93, .17, .24], [.9, .15, .02]]; // y, half width, projection
      for (let i = 0; i + 1 < nose.length; i++) { const [p, q] = [nose[i], nose[i + 1]]; for (const s of [-1, 1]) b.pushQuad(0, H(.01)(s * p[1], p[0]), [0, p[0], hz(0, p[0]) + p[2]], [0, q[0], hz(0, q[0]) + q[2]], H(.01)(s * q[1], q[0]), s > 0 ? 0xc4b7a3 : 0xb0a490); }
      S([[-.25, .77], [-.1, .8], [0, .785], [.1, .8], [.25, .77]], .06, 0x9a5b4c, .06); S([[-.24, .74], [0, .735], [.24, .74]], .025, 0x5d4238, .065); S([[-.2, .7], [0, .675], [.2, .7]], .07, 0xa3695a, .06);
      S([[-.18, .56], [0, .53], [.18, .56]], .04, 0x94897a, .03); S([[0, 1.6], [0, 1.68]], .09, 0x8a7f6f, .04);
    });

    // Terrace, altar and lamps.
    const x0 = -6.6, x1 = 7, z0 = -.6, z1 = 8.6;
    outEdges(x0, x1, z0, z1).forEach((e, i) => { if (i !== 2) { masonry(i ? d : b, e, { y0: -2.8, y1: -.12, course: .42, len: .95, seed: 4 + i, hex: 0x979083 }); e.quad(b, 0, e.len, -4.5, i ? -.12 : -2.8, i ? -.04 : -.02, 0x8b8477); e.bar(b, 0, e.len, -.14, .06, -.35, .05, 0xb1aa9c); } });
    addBox(b, x0 + .3, x1 - .3, -.5, .02, z0, z1 - .3, 0xa9a192);
    for (let i = 1; i < 11; i++) d.pushQuad(0, [x0 + .3, .028, z0 + i * .85], [x1 - .3, .028, z0 + i * .85], [x1 - .3, .028, z0 + i * .85 + .03], [x0 + .3, .028, z0 + i * .85 + .03], 0x7f786c, [0, 1, 0]);
    for (let i = 1; i < 9; i++) d.pushQuad(0, [x0 + i * 1.5, .029, z0], [x0 + i * 1.5 + .03, .029, z0], [x0 + i * 1.5 + .03, .029, z1 - .3], [x0 + i * 1.5, .029, z1 - .3], 0x7f786c, [0, 1, 0]);
    steps(b, -1.5, 1.5, z1 + .02, z1 + 4.2, -3.2, -.12, 10, 0xaaa395); for (const s of [-1, 1]) addBox(b, s * 1.5, s * 1.85, -4.5, -.05, z1 + .02, z1 + 1, 0x9d968a);
    addBox(b, -1.5, 1.5, .92, 1.1, 1.7, 2.6, 0xbab3a5, 0, { bottom: true }); for (const s of [-1, 1]) addBox(b, s * 1.1 - .2, s * 1.1 + .2, 0, .92, 1.85, 2.45, 0xa8a193); addBox(b, -.9, .9, 0, .92, 2.1, 2.2, 0x9b9486);
    addPolyFrustum(b, { cx: 0, cz: 2.15, y0: 1.1, y1: 1.42, r0: .16, r1: .24, sides: 8, hex: 0x8c7a4f }); for (const s of [-.9, .9]) addPolyFrustum(b, { cx: s, cz: 2.15, y0: 1.1, y1: 1.45, r0: .07, r1: .1, sides: 6, hex: 0xc9c2b2 });
    for (const s of [-1, 1]) { const x = s * 3.9, z = 3.6, P = (y0, y1, r0, r1, h = 0xb5aea0) => addPolyFrustum(b, { cx: x, cz: z, y0, y1, r0, r1, sides: 8, hex: h }); P(0, .22, .5, .42); P(.22, 1.35, .16, .14); P(1.35, 1.55, .2, .42); P(1.55, 2.0, .27, .27, 0x7b756a); P(2, 2.12, .55, .5); P(2.12, 2.5, .48, .1); P(2.5, 2.7, .1, .04); }
    addKoreanPine(b, { x: -4.9, z: -5.6, y: 3.2, scale: 1.55, leanX: .5, leanZ: .2, seed: 6, detail: 'low' });
  });
  return L;
}
