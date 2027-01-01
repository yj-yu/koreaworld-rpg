// Dokdo lighthouse on Dongdo. Published: white round concrete tower 15 m tall, station 161 m2, built 1954,
// extended and staffed from December 1998 (https://dokdo.mofa.go.kr/eng/introduce/facility.jsp,
// https://ibiblio.org/lighthouse/krulle.htm). Plan 14.4 by 10.6 m and bearing: OpenStreetMap footprint (ODbL).
// Form after the reviewed notes in audit/regional-landmarks/ulleung-dokdo-lighthouse.md: tower at the end of the
// two storey station, two dark triangular roofs across it, staggered windows, flared gallery.
// Estimated: which end the tower stands on (south, by the path), rear side, colours, terrace wall, masts, panels.
import { createLeveled, lathe, slab, walls, edge, addBox, addStrut, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, win, rail, lantern, cyl, lampBox } from './common.mjs';

const W = 0xd8d6d0, SH = 0xbfc0bb, TRIM = 0xa3aaa9, ROOF = 0x43535d, CON = 0xa7a49b, ST = 0x59656b, DARK = 0x2f3d45;
export const FRAME = { ry: .188 };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .7 }, emissive: [1, .86, .58], seed: 3 });
  place(L, FRAME, L => {
    const { b, d } = L, X = 4.1, Z0 = -7.1, Z1 = 4.5, T = 4.8, H = 9.04;
    // Terrace with a retaining wall down the slope.
    const pad = [[-5.6, -8], [5.6, -8], [5.6, 6.2], [3.2, 9.4], [-3.2, 9.4], [-5.6, 6.2]];
    walls(pad, e => { e.quad(b, 0, e.len, -11, .12, 0, CON); for (let y = -10.5; y < 0; y += 1.5) e.quad(d, 0, e.len, y, y + .04, .012, 0x86837b); });
    slab(b, pad, .12, 0xb3b0a7);
    rail(L, [[-5.45, .12, -7.8], [-5.45, .12, 6.1], [-3.1, .12, 9.25], [-1.2, .12, 9.25]], { gap: 2.2 });
    rail(L, [[5.45, .12, -7.8], [5.45, .12, 6.1], [3.1, .12, 9.25], [1.9, .12, 9.25]], { gap: 2.2 });
    // Station: two storeys over a half basement.
    const ring = [[-X, Z0], [X, Z0], [X, Z1], [-X, Z1]];
    walls(ring, (e, i) => {
      e.quad(b, 0, e.len, .1, H, 0, W);
      e.quad(b, 0, e.len, .12, .28, .03, SH); e.quad(b, 0, e.len, 4.95, 5.08, .02, SH);
      if (i % 2) {
        const f = i === 1 ? s => e.len - s : s => s, at = (s, w) => i === 1 ? e.len - s - w / 2 : s - w / 2;
        [1.42, 4.94, 6.62, 10.2].forEach((s, k) => win(L, e, at(s, 1.08), 2.75, 1.08, 1.17, { glow: k === 1 }));
        for (const s of [5.53, 9.57]) win(L, e, at(s, 1.08), 6.3, 1.08, 1.17);
        for (const s of [2.13, 6.06, 9.8]) win(L, e, at(s, 2.6), .42, 2.6, .66, { bars: [2, 1], sill: 0 });
        for (const s of [1.2, 4.2, 7.2, 10.2]) { const q = f(s), p = e.p(q, H - 1, -.05), t = e.p(q, H + .06, 1.05); addStrut(b, p, t, .075, TRIM); }
        // Downpipe.
        ribbon(b, [e.p(f(3.4), .2, .07), e.p(f(3.4), H, .07)], .1, TRIM, { across: [0, 0, 1] });
      } else if (i === 0) { win(L, e, 1.5, 2.75, 1.08, 1.17); win(L, e, 5.4, 6.3, 1.08, 1.17); e.bar(b, 3.4, 4.5, .12, 2.3, 0, .05, 0x6b777c); e.bar(b, 3.1, 4.8, 2.5, 2.62, 0, .8, W); }
      else win(L, e, 5.9, 5.3, 1.08, 1.17);
    });
    // Oversailing roof deck with a low kerb and rails on the long sides.
    addBox(b, -5.35, 5.35, H, H + .28, Z0 - .2, Z1 + .15, W, 0, { bottom: true });
    for (const s of [-1, 1]) { addBox(b, s * 5.26 - .09, s * 5.26 + .09, H + .28, H + .56, Z0 - .2, Z1 + .15, W); rail(L, [[s * 5.22, H + .5, Z0 - .15], [s * 5.22, H + .5, Z1 + .1]], { h: .85, gap: 1.2, hex: ST }); }
    addBox(b, -X, X, H + .28, 10.3, Z1 - .2, Z1, W); addBox(b, -X, X, H + .28, 9.7, Z0, Z0 + .18, W);
    // Two dark roofs with ridges across the building, open gables with a frame.
    for (const z of [-4.25, 1.55]) {
      const y0 = 9.42, y1 = 11.05, k = 2.77, x = 4.48;
      for (const s of [-1, 1]) {
        b.pushQuad(GLASS, [-x, y1, z], [x, y1, z], [x, y0, z + s * k], [-x, y0, z + s * k], ROOF, [0, 1, s * .6]);
        for (let i = -3; i <= 3; i++) d.pushQuad(0, [i * 1.12 - .025, y1 + .02, z], [i * 1.12 + .025, y1 + .02, z], [i * 1.12 + .025, y0 + .02, z + s * k], [i * 1.12 - .025, y0 + .02, z + s * k], 0x6d7a82, [0, 1, s * .6]);
        // Rake edge boards.
        for (const q of [-1, 1]) b.pushQuad(0, [q * (x + .03), y1 - .1, z], [q * (x + .03), y1 + .05, z], [q * (x + .03), y0 + .05, z + s * k], [q * (x + .03), y0 - .1, z + s * k], TRIM, [q, 0, 0]);
      }
      for (const q of [-1, 1]) { b.pushTri(0, [q * 3.9, y0, z - k], [q * 3.9, y1 - .06, z], [q * 3.9, y0, z + k], DARK, [q, 0, 0]); for (const m of [-1.2, 0, 1.2]) ribbon(d, [[q * 3.95, y0, z + m], [q * 3.95, y1 - .1 - Math.abs(m) * .59, z + m]], .07, TRIM, { across: [0, 0, 1] }); }
      addBox(b, -x - .05, x + .05, y1, y1 + .09, z - .07, z + .07, ST);
    }
    // Round tower, flared under the gallery.
    lathe(b, 0, T, [[1.78, .12], [1.78, .35], [1.69, .4], [1.69, 10.55], [1.78, 10.8], [2.33, 11.05], [2.48, 11.1], [2.48, 11.46], [0, 11.46]], W, { sides: 28 });
    lathe(b, 0, T, [[2.52, 11.36], [2.52, 11.48], [2.4, 11.48]], SH, { sides: 28 });
    const face = (a, y0, y1, w, o, hex, k = 0, q = b) => { const u = w / 1.69, n = 2; for (let i = 0; i < n; i++) { const s = a - u / 2 + u * i / n, t = s + u / n; q.pushQuad(k, cyl(0, T, s, 1.69 + o, y0), cyl(0, T, s, 1.69 + o, y1), cyl(0, T, t, 1.69 + o, y1), cyl(0, T, t, 1.69 + o, y0), hex, [Math.cos((s + t) / 2), 0, Math.sin((s + t) / 2)]); } };
    const S = Math.PI / 2;
    for (const y of [3.45, 7.25]) {
      face(S, y - .08, y + 1.3, 1.12, .035, 0xc9cbc8); face(S, y, y + 1.22, .96, .06, 0x33454f, GLASS);
      face(S, y, y + 1.22, .06, .08, 0xc9cbc8, 0, d); face(S, y + .58, y + .64, .96, .08, 0xc9cbc8, 0, d); face(S, y - .2, y - .08, 1.3, .12, SH, 0, d);
    }
    // Door a little to the west side with canopy and steps.
    const A = S - .39; face(A, .5, 2.75, 1.1, .05, 0xc9cbc8); face(A, .5, 2.62, .92, .07, 0x4b5a62); face(A, .5, 2.62, .03, .085, 0x2c363b, 0, d);
    const P = (r, s, y) => { const p = cyl(0, T, A, r, y); return [p[0] - Math.sin(A) * s, y, p[2] + Math.cos(A) * s]; };
    const block = (r0, r1, w, y0, y1, hex) => { const c = [[r0, -w], [r1, -w], [r1, w], [r0, w]], v = y => c.map(([r, s]) => P(r, s, y)); b.pushQuad(0, ...v(y1), hex, [0, 1, 0]); b.pushQuad(0, ...v(y0), hex, [0, -1, 0]); for (let i = 1; i < 4; i++) { const j = i - 1; b.pushQuad(0, v(y0)[j], v(y1)[j], v(y1)[i], v(y0)[i], hex); } };
    block(1.55, 2.7, .82, 2.86, 3, W); block(1.55, 2.75, .8, .1, .26, CON); block(1.55, 2.45, .8, .26, .4, CON); block(1.55, 2.15, .8, .4, .52, CON);
    { const p = P(2.1, 0, 2.8); lampBox(b, p[0], p[1], p[2], .1); }
    const top = lantern(L, 0, T, 11.46, { rail: 2.38, r: 1.5, curb: .55, pane: 1, dome: 1.1, vent: .72 });
    // Radio mast and solar panels on the terrace side.
    addStrut(b, [-3.6, 9.3, Z0 + .6], [-3.6, 13.4, Z0 + .6], .05, ST); for (const [y, w] of [[12.2, .7], [12.9, .45]]) ribbon(b, [[-3.6 - w, y, Z0 + .6], [-3.6 + w, y, Z0 + .6]], .05, ST);
    L.note = `top ${top.toFixed(2)}`;
  });
  return L;
}
