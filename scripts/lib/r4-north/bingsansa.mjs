// Five-storey stone pagoda at the Bingsansa site, Bingye valley, Uiseong. Published (encykorea.aks.ac.kr
// E0043277, dh.aks.ac.kr heritage wiki): 8.15 m high, stone cut to look like brickwork after the Tapri-ri
// pagoda; one base of 16 ground stones, 15 face stones with a middle pillar on each side and 8 cover
// stones under a separate tall support; first storey with a niche 1.53 high, 1.16 wide and 0.56 m deep
// framed by four stone posts; roofs with four steps below and five above; only the finial base is left.
// Position from the same wiki. Estimated: base and storey widths, storey heights, that the niche faces
// south, block pattern, colours, the levelled plot with its retaining wall, stones, rail and board.
// World axes, x east, z south; y = 0 at 152.2 m.
import { createLeveled, addBox, addPolyFrustum, edge, ribbon } from '../leveled-kit.mjs';
import { tone, noise, rock, masonry, outEdges, steps } from './hanok.mjs';

const S = 0x968e7e, n = noise(17);
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .92, metal: 0 }, seed: 5 }), { b, d } = L;
  /** Square course from half width r, bottom y0 to y1, cut into blocks, with its top or underside. */
  const course = (r, y0, y1, { cap = 0, k = 2, c = S, vary = .17, under = false } = {}) => outEdges(-r, r, -r, r).forEach((e, i) => {
    const cut = [0]; for (let j = 1; j < k; j++) cut.push(e.len * (j / k + .1 * n(j * 3.3 + y0 * 9, i * 5.1, r * 4))); cut.push(e.len);
    for (let j = 0; j < k; j++) { const t = tone(c, 1 + vary * n(j * 2.7 + i, y0 * 7.7, r * 5) - (i === 2 ? .05 : 0)), a = cut[j], q = cut[j + 1], o = .012 * n(j * 7, y0 * 5, i * 3); e.quad(b, a, q, y0, y1, o, t);
      if (j) e.quad(d, a - .008, a + .008, y0, y1, .014, 0x5a5347);
      if (cap) { const y = under ? y0 : y1, A = Math.max(a, cap * (j === 0)), Q = Math.min(q, j === k - 1 ? e.len - cap : q); b.pushQuad(0, e.p(a, y, o), e.p(q, y, o), e.p(Q, y, -cap), e.p(A, y, -cap), tone(t, under ? .72 : 1.07 - .1 * Math.max(0, n(a * 2 + i, y * 3))), [0, under ? -1 : 1, 0]); } }
  });
  // Levelled plot: dry stone wall on the falling sides, sand floor, steps from the south.
  const px0 = -4.7, px1 = 5.3, pz0 = -5, pz1 = 5.6; outEdges(px0, px1, pz0, pz1).forEach((e, i) => { if (i === 2 || i === 3) { e.quad(b, 0, e.len, -2.5, 0, 0, 0x8f8879); return; } masonry(b, e, { y0: -3.4, y1: 0, course: .46, len: .95, seed: 31 + i, hex: 0x9a9181, vary: .2, gap: .035, joint: 0x5e574b }); e.quad(b, 0, e.len, -4.6, -3.4, 0, 0x857e70); });
  b.pushQuad(0, [px0, 0, pz0], [px0, 0, pz1], [px1, 0, pz1], [px1, 0, pz0], 0x928b6d, [0, 1, 0]);
  for (let i = 0; i < 26; i++) { const x = px0 + .7 + 8.4 * ((i * .618) % 1), z = pz0 + .5 + 9.4 * ((i * .377 + .1) % 1), r = .35 + .3 * ((i * .73) % 1); if (Math.max(Math.abs(x), Math.abs(z)) < 2.7) continue; const P = a => [x + Math.cos(a) * r * 1.5, .012, z + Math.sin(a) * r]; for (let j = 1; j < 5; j++) d.pushTri(0, P(0), P(j * Math.PI / 3), P((j + 1) * Math.PI / 3), i % 3 ? 0x84845a : 0xa39a80, [0, 1, 0]); }
  steps(b, -1.1, 1.1, pz1 + .02, pz1 + 3.6, -2.4, 0, 9, 0xa1998a); for (const s of [-1, 1]) b.pushQuad(0, [s * 1.11, -3.6, pz1], [s * 1.11, -3.6, pz1 + 3.7], [s * 1.11, -2.6, pz1 + 3.7], [s * 1.11, -.3, pz1], 0x8f8879);
  // Base: ground stones, faces with corner and middle pillars, cover stones, storey support.
  course(2.2, -.3, .16, { cap: .3, k: 4, c: tone(S, .9) }); course(1.93, .16, .24, { cap: .15, k: 4, c: tone(S, .95) });
  const R = 1.8; outEdges(-R, R, -R, R).forEach((e, i) => { e.quad(b, 0, e.len, .24, 1.02, -.05, tone(S, .86)); for (const [s, w] of [[0, .28], [e.len / 2 - .15, .3], [e.len - .28, .28]]) e.bar(b, s, s + w, .24, 1.02, -.05, .02, tone(S, 1.03 + .07 * n(s, i))); for (const f of [.28, .72]) { e.quad(d, e.len * f - .01, e.len * f + .01, .24, 1.02, -.044, 0x5a5347); e.quad(b, e.len * f + (f < .5 ? -.7 : .02), e.len * f + (f < .5 ? -.02 : .7), .26, 1, -.047, tone(S, .92 + .1 * n(f * 9, i * 3))); } });
  course(2.02, 1.02, 1.17, { cap: 0, k: 2, c: tone(S, 1.05) }); course(2.02, 1.17, 1.171, { cap: .85, k: 2, c: tone(S, 1.02) }); for (const e of outEdges(-2.02, 2.02, -2.02, 2.02)) b.pushQuad(0, e.p(0, 1.02, 0), e.p(e.len, 1.02, 0), e.p(e.len - .22, 1.02, -.24), e.p(.22, 1.02, -.24), tone(S, .68), [0, -1, 0]);
  course(1.27, 1.17, 1.36, { cap: .25, k: 2, c: tone(S, 1.02) });
  // Storeys.
  const half = [1.06, .87, .75, .64, .54], hb = [1.66, .55, .5, .46, .42], eave = [1.7, 1.46, 1.27, 1.1, .95], hr = [.66, .61, .57, .53, .5]; let y = 1.36;
  for (let k = 0; k < 5; k++) {
    const r = half[k], y1 = y + hb[k];
    if (!k) { // Slabs with corner posts; the south side is the niche.
      outEdges(-r, r, -r, r).forEach((e, i) => { const w = .24; if (i) { e.quad(b, w, e.len - w, y, y1, -.03, tone(S, .97 + .06 * n(i, 2))); e.quad(d, e.len * .52, e.len * .52 + .015, y, y1, -.024, 0x5a5347); }
        for (const s of [0, e.len - w]) e.bar(b, s, s + w, y, y1, i ? -.03 : -.3, .015, tone(S, 1.04 + .06 * n(s, i, 3))); });
      const z = r, x = .58, t = y + 1.53, q = z - .56, N = tone(S, .62); // Niche: posts, lintel, floor, back and sides.
      for (const s of [-1, 1]) { addBox(b, s * (x + .12) - .12, s * (x + .12) + .12, y, t, z - .3, z + .015, tone(S, 1.08)); b.pushQuad(0, [s * x, y, q], [s * x, y, z], [s * x, t, z], [s * x, t, q], tone(S, .74), [-s, 0, 0]); addBox(b, s * (x - .075) - .075, s * (x - .075) + .075, y, t, z - .22, z - .05, tone(S, .98)); }
      b.pushQuad(0, [-x, y, q], [x, y, q], [x, t, q], [-x, t, q], N, [0, 0, 1]); b.pushQuad(0, [-x, y + .02, q], [x, y + .02, q], [x, y + .02, z], [-x, y + .02, z], tone(S, .88), [0, 1, 0]); b.pushQuad(0, [-x, t, q], [x, t, q], [x, t, z], [-x, t, z], tone(S, .5), [0, -1, 0]); addBox(b, -r + .24, r - .24, t, y1, z - .3, z + .015, tone(S, 1.02), 0, { bottom: true }); addBox(d, -.3, .3, y + .02, y + .16, q + .06, q + .46, tone(S, .9));
    } else { course(r, y, y1, { k: 1, c: tone(S, .98) }); outEdges(-r, r, -r, r).forEach((e, i) => { for (const s of [0, e.len - .14]) e.bar(k < 3 ? b : d, s, s + .14, y, y1, 0, .025, tone(S, 1.06 + .05 * n(k, i, s))); }); }
    y = y1; const E = eave[k], u = hr[k] * .1, st = (E - .06 - r) / 4;
    for (let j = 0; j < 4; j++) { course(r + st * (j + 1) - .03, y, y + u, { cap: st, under: true, k: k < 3 ? 2 : 1, c: tone(S, .93) }); y += u; }
    const ev = hr[k] * .17; course(E, y, y + ev, { cap: .1, under: true, k: k < 3 ? 3 : 2, c: tone(S, 1.04) }); y += ev;
    const nx = (half[k + 1] ?? .36) + .05, su = hr[k] * .43 / 5, dr = (E - nx) / 5; for (let j = 0; j < 5; j++) { const q = E - dr * (j + 1); course(q + dr, y - .001, y, { cap: dr, k: j < 2 && k < 3 ? 3 : 2, c: tone(S, .98 - .05 * (j % 2)) }); if (j < 4) { course(q, y, y + su * 1.25, { k: k < 3 ? 2 : 1, c: tone(S, .95) }); y += su * 1.25; } }
  }
  // Rain streaks and lichen on the faces, close range only.
  { let q = 1.36; for (let k = 0; k < 5; k++) { const r = half[k]; for (const [i, e] of outEdges(-r, r, -r, r).entries()) { if (!k && !i) continue; for (let j = 0; j < 5; j++) { const a = e.len * (.17 + .14 * j + .05 * n(j * 3, i * 2, k * 5)), w = .05 + .05 * Math.abs(n(j, i, k * 3)), h = hb[k] * (.35 + .5 * Math.abs(n(j * 5, k, i))), o = k ? .006 : -.022; d.pushQuad(0, e.p(a, q + hb[k], o), e.p(a + w, q + hb[k], o), e.p(a + w * .7, q + hb[k] - h, o), e.p(a + w * .3, q + hb[k] - h, o), tone(S, .76 + .06 * n(j, k)), e.p(1, 0, 1).map((v, m) => v - e.p(1, 0, 0)[m])); } } q += hb[k] + hr[k] * (.4 + .17 + .43); } }
  addBox(b, -.4, .4, y - .02, y + .05, -.4, .4, tone(S, 1.02)); addBox(b, -.29, .29, y + .05, y + .24, -.29, .29, tone(S, .96)); addBox(b, -.36, .36, y + .24, y + .34, -.36, .36, tone(S, 1.06), 0, { bottom: true }); addPolyFrustum(b, { cx: 0, cz: 0, y0: y + .34, y1: y + .345, r0: .1, r1: .1, sides: 8, hex: 0x3a352d });
  L.top = y + .345;
  // Old hall stones on the plot, a broken roof stone, the low rail and the board.
  for (const [x, z, r, s] of [[3.7, -3.4, .42, 1], [4.1, -1.2, .36, 2], [3.6, 1.6, .4, 3], [-3.6, 3.7, .38, 4], [-3.7, -3.9, .4, 5]]) { rock(b, (a, t) => { const k = (1 - .25 * t * t) * (1 + .16 * n(Math.cos(a) * 2 + s, Math.sin(a) * 2)); return [x + Math.cos(a) * r * k, -.1 + .42 * t, z + Math.sin(a) * r * k]; }, { nu: 8, nv: 2, hex: 0x9c9483, seed: s }); if (s < 4) addPolyFrustum(d, { cx: x, cz: z, y0: .3, y1: .36, r0: .24, r1: .23, sides: 10, hex: 0xa8a08f }); }
  const Q = 2.95, P = 0x6b665c; for (const [p, q] of [[[-1.1, Q], [-Q, Q]], [[-Q, Q], [-Q, -Q]], [[-Q, -Q], [Q, -Q]], [[Q, -Q], [Q, Q]], [[Q, Q], [1.1, Q]]]) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = Math.max(1, Math.round(l / 1.95)); for (let i = 0; i <= k; i++) { const x = p[0] + (q[0] - p[0]) * i / k, z = p[1] + (q[1] - p[1]) * i / k; addBox(b, x - .05, x + .05, 0, .62, z - .05, z + .05, P); } for (const h of [.3, .55]) for (const a of [[0, 1, 0], q[0] === p[0] ? [1, 0, 0] : [0, 0, 1]]) ribbon(h > .5 ? b : d, [[p[0], h, p[1]], [q[0], h, q[1]]], .05, tone(P, 1.1), { across: a }); }
  for (const x of [2.5, 4]) addBox(b, x - .05, x + .05, -.1, 1.25, 4.6, 4.7, 0x5c4a3a); b.pushQuad(0, [2.4, .85, 4.75], [4.1, .85, 4.75], [4.1, 1.45, 4.5], [2.4, 1.45, 4.5], 0x5c4a3a, [0, .4, 1]); d.pushQuad(0, [2.48, .9, 4.74], [4.02, .9, 4.74], [4.02, 1.4, 4.53], [2.48, 1.4, 4.53], 0xcfcabd, [0, .4, 1]);
  return L;
}
