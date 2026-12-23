// Dodong ferry terminal, Ulleungdo. Published: three storeys, 1,496.24 m2 of floor
// (https://pohang.mof.go.kr/ko/page.do?menuIdx=2743). Outline of the building, its planted roof, the long roof ramp
// toward the town, stair well, round seat and east stair follow aerial imagery (viewed only).
// Estimated: storey split, glass and timber fronts, heights, stair detail, colours, lettering.
import { createLeveled, slab, walls, edge, addPolyFrustum, addStrut, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { rail, band, word, lampBox } from './common.mjs';

const W = 0xd6d4ce, SH = 0xb4b5b0, CON = 0xa5a29a, G = 0x4a6370, G2 = 0x3b525e, F = 0xc3c7c6, WOOD = 0x99785a, WOOD2 = 0x7d614a, ST = 0x7f8a8e, LIT = 0x8f8a78;
const lerp = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
const D = [21.9, -5.2], E = [8.6, 26.9];
export const BODY = [[-27.5, -12.8], [-22, -18], [-10, -17.2], [12.5, -4.7], [-.6, 27], [-24.9, -1.9], [-23.5, -8.5]];
// Ramp from the roof to the town road: quay side point, cliff side point, height.
export const RAMP = [[[-27.5, -12.8], [-22, -18], 8.3], [[-36.6, -17.5], [-31.5, -19.6], 7.6], [[-41.8, -22.6], [-37.7, -23], 7], [[-45.4, -29], [-43, -29.8], 6.6], [[-47.8, -36.6], [-46.4, -36.9], 6.5]];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .68 }, emissive: [1, .86, .62], seed: 6 }), { b, d } = L;
  const H1 = 4.3, H2 = 8.3;
  // Quay apron under the building only.
  const apron = [[-28.6, -12.6], [-22.2, -19], [-9.6, -18.2], [13, -5.9], [22.9, -5.9], [9.2, 28.6], [-.8, 28.4], [-26.1, -1.7], [-24.8, -8]];
  walls(apron, e => e.quad(b, 0, e.len, -6, .14, 0, CON)); slab(b, apron, .14, 0xb0ada4);
  // Ground floor: glass set back 1.1 m behind round columns on the quay front, solid ends.
  walls(BODY, (e, i) => {
    const quay = i === 4, prow = i === 3 || i === 0, town = i === 5;
    if (quay || town) {
      const n = quay ? 8 : 2, w = e.len / n, o = -1.1;
      e.quad(b, 0, e.len, .14, .5, o, CON); e.quad(b, 0, e.len, .5, H1 - .5, o + .01, G, GLASS);
      e.quad(b, 0, e.len, H1 - .5, H1, o, SH);
      b.pushQuad(0, e.p(0, H1 - .02, o), e.p(0, H1 - .02, 0), e.p(e.len, H1 - .02, 0), e.p(e.len, H1 - .02, o), 0xc8c5bd, [0, -1, 0]);
      for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .35, Math.max(.35, k * w)), p = e.p(s, 0, -.35); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: .14, y1: H1, r0: .24, r1: .24, sides: 8, hex: W, capTop: false }); }
      const m = Math.round(e.len / 1.5); for (let k = 0; k <= m; k++) { const s = e.len * k / m; e.quad(k % 3 ? d : b, Math.max(0, s - .035), Math.min(e.len, s + .035), .5, H1 - .5, o + .05, F); }
      e.quad(d, 0, e.len, 2.6, 2.68, o + .055, F);
      // Doors with lit lobbies behind, and downlights in the soffit.
      for (const s of quay ? [w * 1.5, w * 4.5] : [w * .5]) { e.quad(b, s - 1.4, s + 1.4, .14, 2.6, o + .06, LIT, GLOW); for (const q of [-1.4, -.7, 0, .7, 1.4]) e.quad(b, s + q - .05, s + q + .05, .14, 2.65, o + .08, 0x5c676b); e.quad(b, s - 1.45, s + 1.45, 2.6, 2.75, o + .08, 0x5c676b); }
      for (let k = 0; k < n; k++) { const p = e.p((k + .5) * w, H1 - .05, -.5); b.pushQuad(GLOW, [p[0] - .16, p[1], p[2] - .16], [p[0] - .16, p[1], p[2] + .16], [p[0] + .16, p[1], p[2] + .16], [p[0] + .16, p[1], p[2] - .16], 0xd8d2c0, [0, -1, 0]); }
    } else {
      e.quad(b, 0, e.len, .14, H1, 0, prow ? 0x9c9a93 : W);
      if (!prow) { const n = Math.max(1, Math.round(e.len / 4)); for (let k = 0; k < n; k++) { const s = (k + .5) * e.len / n; e.quad(b, s - 1.1, s + 1.1, 1.3, 3.4, .03, F); e.quad(b, s - 1.02, s + 1.02, 1.38, 3.32, .05, G2, GLASS); e.quad(d, s - .03, s + .03, 1.38, 3.32, .07, F); } }
    }
  });
  // Upper floor: white frame round a long window with timber fins on the quay side.
  walls(BODY, (e, i) => {
    if (i === 3 || i === 0) { e.quad(b, 0, e.len, H1, H2, 0, W); if (i) for (const q of [6, 13, 20, 27]) { e.quad(b, q - .1, q + 2.1, 5.4, 7, .03, F); e.quad(b, q, q + 2, 5.5, 6.9, .05, G2, GLASS); e.quad(d, q + .97, q + 1.03, 5.5, 6.9, .07, F); } return; }
    const big = i === 4;
    e.quad(b, 0, e.len, H1, H1 + .75, 0, W); e.quad(b, 0, e.len, H2 - .75, H2, 0, W);
    e.quad(b, 0, .8, H1 + .75, H2 - .75, 0, W); e.quad(b, e.len - .8, e.len, H1 + .75, H2 - .75, 0, W);
    e.quad(b, .8, e.len - .8, H1 + .75, H2 - .75, -.3, G, GLASS);
    b.pushQuad(0, e.p(.8, H1 + .75, -.3), e.p(.8, H1 + .75, 0), e.p(e.len - .8, H1 + .75, 0), e.p(e.len - .8, H1 + .75, -.3), SH, [0, 1, 0]);
    b.pushQuad(0, e.p(.8, H2 - .75, -.3), e.p(.8, H2 - .75, 0), e.p(e.len - .8, H2 - .75, 0), e.p(e.len - .8, H2 - .75, -.3), SH, [0, -1, 0]);
    // A few bays of the waiting hall stay lit.
    if (big) for (const s of [12, 16, 24, 28]) e.quad(b, s, s + 2.8, H1 + 1, H2 - 1, -.27, 0x5d6d70, GLOW);
    if (i === 5) e.quad(b, 2, 4.6, H1 + 1, H2 - 1, -.27, 0x5d6d70, GLOW);
    const n = Math.round((e.len - 1.6) / (big ? .62 : 1.4));
    for (let k = 1; k < n; k++) {
      const s = .8 + (e.len - 1.6) * k / n;
      if (big && s > 11 && s < 33) { for (const q of [-.05, .05]) b.pushQuad(0, e.p(s + q, H1 + .75, -.02), e.p(s + q, H2 - .75, -.02), e.p(s + q, H2 - .75, -.28), e.p(s + q, H1 + .75, -.28), k % 2 ? WOOD : WOOD2, [e.dx * Math.sign(q), 0, e.dz * Math.sign(q)]); e.quad(b, s - .05, s + .05, H1 + .75, H2 - .75, -.02, WOOD); }
      else if (!big || k % 2 === 0) e.quad(d, s - .035, s + .035, H1 + .75, H2 - .75, -.25, F);
    }
  });
  band(b, BODY, H1 - .12, H1 + .1, SH, .04);
  // Planted roof with a white kerb. The kerb is a wide sunshade on the quay and town sides.
  const LAWN = 0x85795f, tones = [0x85795f, 0x7e7359, 0x8c8066];
  const RIM = [[-11.3, -13.4], [-4, -11.6], [-5, -7.2], [-12.4, -9.1]];
  slab(b, BODY, H2, LAWN, { holes: [RIM] });
  walls(BODY, (e, i) => { if (i) { e.bar(b, 0, e.len, H2 - .3, H2 + .35, -.3, i === 4 ? 1 : i > 4 ? 2.6 : .1, W); if (i > 3) b.pushQuad(0, e.p(0, H2 - .3, 0), e.p(0, H2 - .3, i === 4 ? 1 : 2.6), e.p(e.len, H2 - .3, i === 4 ? 1 : 2.6), e.p(e.len, H2 - .3, 0), 0xc3bfb6, [0, -1, 0]); } });
  // Strips of winter grass, so the roof is not one flat tone.
  for (let z = -16; z < 24; z += 2.2) { const hit = []; BODY.forEach((p, i) => { const q = BODY[(i + 1) % BODY.length]; if ((p[1] - z) * (q[1] - z) < 0) hit.push(p[0] + (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1])); }); hit.sort((a, c) => a - c); if (hit.length === 2 && (z > -6 || z < -14)) for (let k = 0; k < 4; k++) { const x0 = hit[0] + 1 + (hit[1] - hit[0] - 3) * k / 4, x1 = x0 + (hit[1] - hit[0] - 3) / 4; (k % 2 ? b : d).pushQuad(0, [x0, H2 + .012, z], [x1, H2 + .012, z], [x1 - .4, H2 + .012, z + 1.4], [x0 - .4, H2 + .012, z + 1.4], tones[(k * 2 + Math.round(z)) & 1 ? 1 : 2], [0, 1, 0]); } }
  const path = (pts, w, hex) => ribbon(b, pts.map(([x, z]) => [x, H2 + .03, z]), w, hex);
  path([[-12.6, -8.6], [-15.4, -.8], [-7, 6.2]], .35, 0xd0ccc2); path([[-14.6, 4.2], [-6.6, 13.4]], .5, WOOD); path([[-13.6, 2.2], [-9.8, 8]], .5, WOOD); path([[-21, -9.4], [-21.6, -2.6], [-18.6, 1.2]], .35, 0xd0ccc2);
  // Stair well with a white kerb wall, steps going down.
  walls(RIM, e => { e.bar(b, 0, e.len, H2, H2 + 1, -.3, 0, W); });
  slab(b, RIM, H2 - 2.6, 0x4b4a47);
  for (let k = 0; k < 8; k++) { const t0 = k / 8, t1 = (k + 1) / 8, y = H2 - .3 * k, P = (t, v) => { const m = lerp(RIM[3], RIM[2], t), q = lerp(RIM[0], RIM[1], t); return lerp(m, q, v); }, c = [P(t0, .08), P(t1, .08), P(t1, .92), P(t0, .92)]; b.pushQuad(0, ...c.map(p => [p[0], y - .3, p[1]]), 0x8f8c84, [0, 1, 0]); b.pushQuad(0, [c[0][0], y, c[0][1]], [c[3][0], y, c[3][1]], [c[3][0], y - .3, c[3][1]], [c[0][0], y - .3, c[0][1]], 0x77746d, [1, 0, 0]); }
  walls(RIM, e => { e.quad(b, 0, e.len, H2 - 2.6, H2, -.3, 0x8a8780); });
  // Small white plant room and the round seat with a tree bed.
  walls([[-3.7, -10], [-.8, -9.2], [-1.4, -7], [-4.3, -7.8]], (e, i) => { e.quad(b, 0, e.len, H2, H2 + 2.6, 0, W); e.bar(b, 0, e.len, H2 + 2.5, H2 + 2.7, -.2, .12, W); if (i === 2) e.quad(b, .9, 1.9, H2 + .05, H2 + 2.1, .03, 0x5c676b); });
  slab(b, [[-3.7, -10], [-.8, -9.2], [-1.4, -7], [-4.3, -7.8]], H2 + 2.6, SH);
  addPolyFrustum(b, { cx: -1.2, cz: -3.8, y0: H2, y1: H2 + .5, r0: 1.9, r1: 1.9, sides: 24, hex: W }); addPolyFrustum(b, { cx: -1.2, cz: -3.8, y0: H2 + .5, y1: H2 + .52, r0: 1.35, r1: 1.35, sides: 24, hex: 0x6f6a4c });
  // Rails, and lamp posts along the seaward edge.
  const y3 = p => [p[0], H2 + .3, p[1]];
  rail(L, [BODY[1], BODY[2], lerp(BODY[3], BODY[2], .04)].map(y3), { h: .9, gap: 2.4, hex: ST });
  rail(L, [lerp(BODY[3], BODY[4], .1), BODY[4], BODY[5], BODY[6], BODY[0]].map(y3), { h: .9, gap: 2.4, hex: ST });
  for (const t of [.08, .36, .64, .92]) { const p = lerp(BODY[4], BODY[5], t), x = p[0] + .9, z = p[1] - 1; addStrut(b, [x, H2, z], [x, H2 + 3.4, z], .05, ST); lampBox(b, x, H2 + 3.4, z, .13); }
  // Lettering on the quay front.
  { const e = edge(BODY[5], BODY[4], -1); word(b, e, '도동항', e.len - 9.6, H1 + .95, 2.1, 0xe6e4dc, { o: .02 }); }
  // Stair from the south tip up to the deck and the cliff walk: three flights with landings.
  const run = edge(E, D, 1), SW = 3.5, len = run.len, inn = (s, y) => run.p(s, y, -SW), out = (s, y) => run.p(s, y, 0);
  const steps = [[1, 9.5], [12, 20.5], [23, 31]], R = (H2 - .14) / 3; let y = .14, prev = 0;
  const tread = (s0, s1, y0, y1, k) => { k.pushQuad(0, inn(s0, y1), out(s0, y1), out(s1, y1), inn(s1, y1), 0xb7b4ab, [0, 1, 0]); if (y1 > y0) k.pushQuad(0, inn(s0, y0), out(s0, y0), out(s0, y1), inn(s0, y1), 0x8f8c84, [-run.dx, 0, -run.dz]); };
  const side = (s0, s1, y0, y1) => { b.pushQuad(0, out(s0, 0), out(s0, y0), out(s1, y1), out(s1, 0), W, out(0, 0).map((v, k) => v - inn(0, 0)[k])); b.pushQuad(0, inn(s0, 0), inn(s0, y0), inn(s1, y1), inn(s1, 0), SH, inn(0, 0).map((v, k) => v - out(0, 0)[k])); };
  const line = [];
  for (const [s0, s1] of steps) {
    if (s0 > prev) { tread(prev, s0, y, y, b); if (y > 1) side(prev, s0, y, y); }
    line.push([s0, y]); const n = 9; for (let k = 0; k < n; k++) tread(s0 + (s1 - s0) * k / n, s0 + (s1 - s0) * (k + 1) / n, y + R * k / n, y + R * (k + 1) / n, b);
    side(s0, s1, y + .1, y + R + .1); y += R; prev = s1; line.push([s1, y]);
  }
  tread(prev, len, y, y, b); side(prev, len, y, y); line.push([len, y]);
  b.pushQuad(0, inn(len, 0), inn(len, H2), out(len, H2), out(len, 0), W, [run.dx, 0, run.dz]);
  rail(L, line.map(([s, v]) => run.p(s, v + .1, -.12)), { h: 1.05, gap: 1.9, hex: ST });
  rail(L, line.slice(0, -1).map(([s, v]) => run.p(s, v + .1, -SW + .12)), { h: 1.05, gap: 1.9, hex: ST });
  // Bridge from the stair head to the roof over the back lane.
  { const p = [inn(len - 3, H2), inn(len - .4, H2)], q = [lerp(BODY[3], BODY[4], .1), BODY[3]].map(v => [v[0] - .3, H2, v[1]]); b.pushQuad(0, q[0], p[0], p[1], q[1], 0xb7b4ab, [0, 1, 0]); b.pushQuad(0, ...[q[0], p[0], p[1], q[1]].map(v => [v[0], H2 - .35, v[2]]), SH, [0, -1, 0]); for (const i of [0, 1]) { b.pushQuad(0, q[i], p[i], [p[i][0], H2 - .35, p[i][2]], [q[i][0], H2 - .35, q[i][2]], SH, [0, 0, i ? -1 : 1]); rail(L, [q[i], p[i]], { gap: 1.6, hex: ST }); } }
  // Footbridge stub to the cliff path at the north-east corner.
  { const e = edge(D, [30.5, -10.6], 1); e.bar(b, -.6, e.len, H2 - .35, H2 - .02, -2, .2, SH); const p = [e.p(0, H2, .1), e.p(e.len, H2, .1)], q = [e.p(.8, H2, -1.9), e.p(e.len, H2, -1.9)]; rail(L, p, { gap: 1.6, hex: ST }); rail(L, q, { gap: 1.6, hex: ST }); }
  // Ramp of the planted roof to the town road: grass, white kerbs, solid side walls.
  for (let k = 0; k + 1 < RAMP.length; k++) {
    const [a0, c0, y0] = RAMP[k], [a1, c1, y1] = RAMP[k + 1], V = (p, y) => [p[0], y, p[1]];
    b.pushQuad(0, V(a0, y0), V(a1, y1), V(c1, y1), V(c0, y0), k % 2 ? LAWN : tones[1], [0, 1, 0]);
    { const m0 = lerp(a0, c0, .55), n0 = lerp(a0, c0, .8), m1 = lerp(a1, c1, .55), n1 = lerp(a1, c1, .8); b.pushQuad(0, V(m0, y0 + .02), V(m1, y1 + .02), V(n1, y1 + .02), V(n0, y0 + .02), 0xbdb6a6, [0, 1, 0]); }
    for (const [p, q, g] of [[a0, a1, 1], [c0, c1, -1]]) {
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(q[1] - p[1]) / l * g, 0, -(q[0] - p[0]) / l * g], o = v => [v[0] - n[0] * .35, v[1] - n[2] * .35];
      b.pushQuad(0, V(p, -2), V(p, y0 + .4), V(q, y1 + .4), V(q, -2), g > 0 ? W : 0xbab7ae, n);
      b.pushQuad(0, V(p, y0 + .4), V(q, y1 + .4), V(o(q), y1 + .4), V(o(p), y0 + .4), W, [0, 1, 0]); b.pushQuad(0, V(o(p), y0), V(o(p), y0 + .4), V(o(q), y1 + .4), V(o(q), y1), W, n.map(v => -v));
      if (g > 0) for (let i = 1; i < l / 3; i++) { const t = i * 3 / l, v = lerp(p, q, t); d.pushQuad(0, ...[[-.03, -2], [-.03, 9], [.03, 9], [.03, -2]].map(([u, y]) => [v[0] + (q[0] - p[0]) / l * u + n[0] * .012, y > 0 ? y0 + (y1 - y0) * t : y, v[1] + (q[1] - p[1]) / l * u + n[2] * .012]), SH, n); }
    }
  }
  rail(L, RAMP.map(([p, , y]) => [p[0], y + .38, p[1]]), { h: .85, gap: 2.4, hex: ST });
  return L;
}
