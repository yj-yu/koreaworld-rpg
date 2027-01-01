// Seobu (West) intercity bus terminal: a long narrow two-storey block under red hipped roofs, grey platform canopy toward the yard,
// low flat annexes toward the road. Outline and roofs read on an aerial view; storeys, shops and doors are estimated.
import { createLeveled, addStrut, lathe, ribbon, tube } from '../leveled-kit.mjs';
import { frame, hash, pane, parapet, write, GLASS, GLOW } from './kit.mjs';

import { exportTerminal } from '../honam-terminal.mjs';
import { seobuFinish } from './seobu-finishes.mjs';
import { registerSeobu } from './seobu-site.mjs';

// u runs along the building (south-south-east), +v faces the main road, -v the bus yard.
const F = frame([.442, .897]);
const plan = {
  axis: F.T(1, 0), floor: .14, edge: -13, columns: [-10.6, -5.8, -1, 3.8, 8.6],
  upper: 7.6, first: -31, ends: [-5, 6.4], entry: [-5.1, -1.7],
};

export function writeSeobu(L, id) {
  const script = new URL('../../blender/gen_hero_terminal_daegu_seobu.py', import.meta.url);
  return exportTerminal(L, id, plan, { script, finish: seobuFinish(L), register: registerSeobu });
}

export function build() {
  const L = createLeveled({ seed: 21, flat: 'all' }), { b, d } = L, { box, P, N } = F;
  L.everyDevice = true;
  L.fineMargin = 115;
  const C = { wall: 0xdcd7c3, wallD: 0xbab6a8, band: 0x9da8a5, bandD: 0x50626f, base: 0x8a857b, frame: 0xbcc1c0, dark: 0x50575b, roof: 0x8f9189, tile: 0xb3473c, tileD: 0x8c3b32, conc: 0xa8a49a, red: 0xa65346, yel: 0xc9a24a, green: 0x5b7f63, steel: 0xadb3b4, lite: 0xd6d2c6 };
  const SIGN = [C.red, C.lite, C.band, C.wall, C.wallD, C.lite, C.bandD];
  const G = 4, FH = 3.5, HA = G + FH + .2;
  // Upper floor: ribbon windows between thin concrete fins, a sill band in faded blue.
  const upper = (e, y0, seed, { s0 = 0, s1 = e.len, w = 3 } = {}) => {
    const n = Math.max(1, Math.round((s1 - s0) / w)), k = (s1 - s0) / n; e.quad(b, s0, s1, y0, y0 + FH, 0, C.wall); e.quad(b, s0, s1, y0 + .12, y0 + .95, .05, C.band); e.bar(d, s0, s1, y0 + .95, y0 + 1.07, 0, .22, C.lite);
    for (let i = 0; i < n; i++) { const a = s0 + i * k, lit = hash(seed*7919, i*691, 421) < .19, blind = hash(seed, i, 2) < .3; pane(L, e, a + .22, a + k - .22, y0 + 1.07, y0 + 2.85, { cols: 3, rows: 1, sill: null, trim: 0, lit, glow: 0xeccda3, sash: C.frame, glass: blind ? 0x8d9592 : 0x4f626d }); e.quad(d, a + .22, a + k - .22, y0 + 2.3, y0 + 2.35, .06, C.frame);
      if (i) { e.quad(d, a - .16, a + .16, y0, y0 + FH, .22, C.wall); for (const q of [-.16, .16]) d.pushQuad(0, e.p(a + q, y0, 0), e.p(a + q, y0 + FH, 0), e.p(a + q, y0 + FH, .22), e.p(a + q, y0, .22), C.wallD); }
      if (hash(seed, i, 7) < .3) { e.bar(d, a + .5, a + 1.35, y0 + .3, y0 + .9, .05, .45, 0xc4c6c1); e.quad(d, a + .58, a + 1.05, y0 + .37, y0 + .83, .46, 0x7a8284); }
      // Rain stains below the sills.
      if (hash(seed, i, 9) < .5) e.quad(d, a + .4 + hash(seed, i, 4), a + .55 + hash(seed, i, 4), y0 + .12, y0 + .93, .062, C.bandD); } };
  const shops = (e, n, seed, s0 = 0, s1 = e.len) => { const w = (s1 - s0) / n; for (let i = 0; i < n; i++) { const a = s0 + i * w, c = a + w, shut = hash(seed*133, i*937, 3) < .22, lit = hash(seed*947, i*433, 33) < .38; e.quad(b, a, c, -2, 3, -.19, C.wallD);
      for (const j of [a, c - .2]) {
        e.quad(b, j, j + .2, -2, 3, 0, C.wallD);
        const u = j === a ? j + .2 : j;
        d.pushQuad(0, e.p(u, -2, -.19), e.p(u, 3, -.19), e.p(u, 3, .005), e.p(u, -2, .005), C.base);
      }
      e.quad(b, a + .2, c - .2, -2, .25, 0, C.base); if (shut) { e.quad(b, a + .2, c - .2, .25, 3, -.15, 0x9da3a1); for (let y = .5; y < 2.9; y += .3) e.quad(d, a + .2, c - .2, y, y + .05, -.13, 0x80888a); }
      else { e.quad(b, a + .2, c - .2, .25, 3, -.15, lit ? 0xdac795 : 0x53656d, lit ? GLOW : GLASS); for (const q of [.2, .4, .6, .8]) e.quad(d, a + w * q - .04, a + w * q + .04, .25, 3, -.1, C.frame); e.quad(d, a + .2, c - .2, 2.35, 2.42, -.1, C.frame);  }
      const h = SIGN[Math.floor(hash(seed, i, 5) * 7)]; e.quad(b, a + .08, c - .08, 3, 3.85, .23, h); // Folded returns, a rain lip and two seams in the existing fascia.
      e.bar(d, a + .08, c - .08, 3.78, 3.87, 0, .32, C.frame);
      e.bar(d, a + .08, c - .08, 2.97, 3.04, -.19, .27, C.bandD);
      for (const j of [.08,.32,.68,.92]) e.quad(d, a+j*w-.018, a+j*w+.018, 3.04, 3.78, .245, C.base); } };
  const plain = (e, y0, y1) => e.quad(b, 0, e.len, y0, y1, 0, C.wall);
  // One long block in three slightly offset pieces, each under its own red hipped roof.
  const S1 = [-31, -9, -5, 6.4], S2 = [-9, 11, -6.4, 6.2], S3 = [11, 33, -5.8, 5];
  const ends = (e, seed) => { shops(e, 3, seed); e.quad(b, 0, e.len, 3, G, 0, C.wallD); upper(e, G, seed); };
  [[S1, 10, 'w'], [S2, 9.7, ''], [S3, 10.2, 'e']].forEach(([[u0, u1, v0, v1], top, open], k) => {
    const n = Math.round((u1 - u0) / 4.2), f = F.E([u1, v1], [u0, v1], 1), r = F.E([u0, v0], [u1, v0], 1);
    for (const [e, t] of [[f, 10], [r, 20]]) {
      if (k !== 1) shops(e, n, t + k);
      else {
        // The former central shop wall ran right through the waiting hall.
        // Keep the shopfronts at either side of the shared ground floor.
        if (e === f) {
          plain(e, 3, G);
          e.quad(b, 0, 8, -2, 3, 0, C.wall);
          e.quad(b, 17.6, 20, -2, 3, 0, C.wall);
        } else {
          shops(e, 1, t + k, 0, 2.4);
          shops(e, 2, t + k, 12, 20);
        }
      }
      if (k !== 1 || e !== f) plain(e, 3, G);
      upper(e, G, t + k);
    }
    const w = F.E([u0, v1], [u0, v0], 1), q = F.E([u1, v0], [u1, v1], 1);
    if (k === 0) q.quad(b, 11.2, 11.4, -2, HA, 0, C.wall);
    if (k === 1) { plain(w, -2, HA); plain(q, -2, HA); }
    if (open === 'e') ends(q, 32);
    // Hipped roof with standing seams and a pale eaves board.
    const o = .5, a = [u0 - (open === 'w' ? o : 0), u1 + (open === 'e' ? o : 0), v0 - o, v1 + o], y = HA - .1, m = (v0 + v1) / 2, h0 = a[0] + (open === 'w' ? 4.2 : k === 2 ? 3.6 : 0), h1 = a[1] - (open === 'e' ? 4.2 : k === 0 ? 3.6 : 0), run = (v1 - v0) / 2 + o, sl = (top - y) / run;
    F.quad(b, [a[0], y, a[3]], [h0, top, m], [h1, top, m], [a[1], y, a[3]], C.tile, 0, [0, 1, sl]); F.quad(b, [a[0], y, a[2]], [h0, top, m], [h1, top, m], [a[1], y, a[2]], C.tile, 0, [0, 1, -sl]);
    if (h0 > a[0]) F.tri(b, [a[0], y, a[2]], [h0, top, m], [a[0], y, a[3]], C.tileD, 0, [-.8, 1, 0]); else F.tri(b, [a[0], y, a[2]], [h0, top, m], [a[0], y, a[3]], C.tileD, 0, [-1, 0, 0]); if (h1 < a[1]) F.tri(b, [a[1], y, a[2]], [h1, top, m], [a[1], y, a[3]], C.tileD, 0, [.8, 1, 0]); else F.tri(b, [a[1], y, a[2]], [h1, top, m], [a[1], y, a[3]], C.tileD, 0, [1, 0, 0]);
    box(b, a[0], a[1], y - .28, y, a[2], a[3], C.lite, 0, 't'); ribbon(b, [P(h0, top + .05, m), P(h1, top + .05, m)], .3, C.tileD, { across: N(0, 0, 1) });
    for (const [u, v, h] of [[a[0], a[2], h0], [a[0], a[3], h0], [a[1], a[2], h1], [a[1], a[3], h1]]) if (h !== u) addStrut(d, P(u, y + .04, v), P(h, top + .04, m), .09, C.tileD);
    for (let u = a[0] + 1; u < a[1]; u += 1) { const t = Math.min(1, h0 > a[0] ? (u - a[0]) / (h0 - a[0]) : 1, h1 < a[1] ? (a[1] - u) / (a[1] - h1) : 1); for (const v of [a[2], a[3]]) ribbon(d, [P(u, y + .05, v), P(u, y + .05 + (top - y) * t, v + (m - v) * t)], .07, C.tileD, { across: N(1, 0, 0) }); }
  });
  // Low flat annexes toward the road and at the south end.
  for (const [u0, u1, v0, v1, h, hex, t] of [[-6.6, 3, 6.3, 14.2, 3.9, 0xa3988a, 1], [3, 12, 6.3, 14, 3.6, 0x7c4a42, 2], [33, 41, -5.8, 4, 3.5, 0x4f8061, 3]]) {
    parapet(b, F.ring(u0, u1, v0, v1), h, .5, C.wall, { top: hex, cap: C.lite });
    if (t === 1) continue; // Ground-level shell and opening drawn together in Blender.
    for (const [e, sh] of [[F.E([u1, v1], [u0, v1], 1), t < 3], [F.E([u0, v1], [u0, v0], 1), 0], [F.E([u1, v0], [u1, v1], 1), t > 1], [F.E([u0, v0], [u1, v0], 1), t > 2]]) { if (sh) { e.quad(b, 0, e.len, 3, h, 0, C.wallD); shops(e, 2, 50 + t); } else { e.quad(b, 0, e.len, -2, h, 0, C.wall); e.quad(b, 0, e.len, -2, .4, .03, C.base); } } }
  // The historic board reads across the short north end. No shop names,
  // advertisements or inferred platform assignments.
  const sign = F.E([plan.first, -5], [plan.first, 6.4], -1);
  write(b, sign, '서부정류장', { s: .40, y: 7.88, size: 1.54, gap: .47, w: .068, o: .47, hex: 0xf2e4bc });

  // Keep the southern shelter and the three outdoor lights.
  const shelter = F.E([13, 5], [31, 5], -1);
  shelter.bar(b, 3, 15, 3.1, 3.4, 0, 2.6, C.lite);
  for (const s of [3.4, 14.6]) addStrut(b, shelter.p(s, -1.6, 2.3), shelter.p(s, 3.1, 2.3), .1, C.steel);
  for (const [u, v] of [[-26, 12], [22, 12], [37, 9]]) {
    addStrut(b, P(u, -1.6, v), P(u, 6, v), .07, C.dark);
    tube(d, [P(u, 6, v), P(u, 6.35, v + .6), P(u, 6.4, v + 1.3)], .05, C.dark, { sides: 4 });
    box(d, u - .16, u + .16, 6.32, 6.42, v + .9, v + 1.7, 0xf7efd0, GLOW, '');
  }

  // Preserve the grey roof and five round steel supports. The sawtooth
  // platform and its walking outline share the same corners in Blender.
  const V = plan.edge, top = 4.35;
  box(b, -13.6, 11.6, top, top + .28, V - 1.4, -5.5, 0x8b9399, 0, '');
  box(b, -13.7, 11.7, top - .12, top + .5, V - 1.55, V - 1.4, C.bandD, 0, '');
  ribbon(d, [P(-13.7, top + .2, V - 1.57), P(11.7, top + .2, V - 1.57)], .12, C.lite);
  for (const u of plan.columns) {
    const [x, z] = F.T(u, V + 1.1);
    lathe(b, x, z, [[.17, .1], [.17, top]], C.lite, { sides: 8 });
    lathe(d, x, z, [[.27, .14], [.27, .5], [.17, .59]], C.yel, { sides: 8 });
    lathe(d, x, z, [[.18, 1.5], [.18, 1.83]], C.bandD, { sides: 8 });
  }
  L.site = [[-32, -6.5], [-14.2, -6.8], [-14.2, -15], [12, -15], [12, -7], [41.6, -7], [41.6, 6], [13, 6], [13, 15], [-7.2, 15], [-7.2, 7.4], [-32, 7.4]].map(p => F.T(...p));
  return L;
}
