// Seobu (West) intercity bus terminal: a long narrow two-storey block under red hipped roofs, grey platform canopy toward the yard,
// low flat annexes toward the road. Outline and roofs read on an aerial view; storeys, shops and doors are estimated.
import { createLeveled, addStrut, lathe, ribbon, slab, tube, walls } from '../leveled-kit.mjs';
import { frame, hash, pane, parapet, write, GLASS, GLOW } from './kit.mjs';

// u runs along the building (south-south-east), +v faces the main road, -v the bus yard. 
const F = frame([.442, .897]);
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const LINE = { a: [0, 1, 1, 1], b: [1, 1, 1, .5], c: [1, .5, 1, 0], d: [0, 0, 1, 0], e: [0, 0, 0, .5], f: [0, .5, 0, 1], g: [0, .5, 1, .5] };

export function build() {
  const L = createLeveled({ seed: 21, flat: true, emissive: [1, .88, .64] }), { b, d } = L, { box, P, N } = F;
  const C = { wall: 0xcdc6b5, wallD: 0xaea692, band: 0x7a909b, bandD: 0x566a76, base: 0x8a857b, frame: 0xbcc1c0, dark: 0x50575b, roof: 0x8f9189, tile: 0xb3423c, tileD: 0x8c332f, conc: 0xa8a49a, red: 0xa65346, yel: 0xc9a24a, green: 0x5b7f63, steel: 0xadb3b4, lite: 0xd6d2c6 };
  const SIGN = [C.red, C.lite, C.band, C.yel, C.green, C.lite, 0x79566b];
  const G = 4, FH = 3.5, HA = G + FH + .2, HC = G + FH * 2 + .3;
  // Upper floor: ribbon windows between thin concrete fins, a sill band in faded blue.
  const upper = (e, y0, seed, { s0 = 0, s1 = e.len, w = 3 } = {}) => {
    const n = Math.max(1, Math.round((s1 - s0) / w)), k = (s1 - s0) / n; e.quad(b, s0, s1, y0, y0 + FH, 0, C.wall); e.quad(b, s0, s1, y0 + .12, y0 + .95, .05, C.band); e.bar(b, s0, s1, y0 + .95, y0 + 1.07, 0, .22, C.lite);
    for (let i = 0; i < n; i++) { const a = s0 + i * k, lit = hash(seed, i) < .2, blind = hash(seed, i, 2) < .3; pane(L, e, a + .22, a + k - .22, y0 + 1.07, y0 + 2.85, { cols: 3, rows: 1, sill: null, trim: 0, lit, sash: C.frame, glass: blind ? 0x8d9592 : 0x4f626d }); e.quad(d, a + .22, a + k - .22, y0 + 2.3, y0 + 2.35, .06, C.frame);
      if (i) { e.quad(b, a - .16, a + .16, y0, y0 + FH, .22, C.wall); for (const q of [-.16, .16]) d.pushQuad(0, e.p(a + q, y0, 0), e.p(a + q, y0 + FH, 0), e.p(a + q, y0 + FH, .22), e.p(a + q, y0, .22), C.wallD); }
      if (hash(seed, i, 7) < .3) { e.bar(b, a + .5, a + 1.35, y0 + .3, y0 + .9, .05, .45, 0xc4c6c1); e.quad(d, a + .58, a + 1.05, y0 + .37, y0 + .83, .46, 0x7a8284); }
      // Rain stains below the sills.
      if (hash(seed, i, 9) < .5) e.quad(d, a + .4 + hash(seed, i, 4), a + .55 + hash(seed, i, 4), y0 + .12, y0 + .93, .062, C.bandD); } };
  const shops = (e, n, seed, s0 = 0, s1 = e.len) => { const w = (s1 - s0) / n; for (let i = 0; i < n; i++) { const a = s0 + i * w, c = a + w, shut = hash(seed, i, 3) < .22, lit = hash(seed, i) < .45; e.quad(b, a, a + .2, -2, 3, 0, C.wallD); e.quad(b, c - .2, c, -2, 3, 0, C.wallD);
      e.quad(b, a + .2, c - .2, -2, .25, 0, C.base); if (shut) { e.quad(b, a + .2, c - .2, .25, 3, -.15, 0x9da3a1); for (let y = .5; y < 2.9; y += .3) e.quad(d, a + .2, c - .2, y, y + .05, -.13, 0x80888a); }
      else { e.quad(b, a + .2, c - .2, .25, 3, -.15, lit ? 0xdac795 : 0x53656d, lit ? GLOW : GLASS); for (const q of [.2, .4, .6, .8]) e.quad(d, a + w * q - .04, a + w * q + .04, .25, 3, -.1, C.frame); e.quad(d, a + .2, c - .2, 2.35, 2.42, -.1, C.frame); e.quad(d, a + w * .22, a + w * .38, .9, 1.9, -.12, SIGN[Math.floor(hash(seed, i, 6) * 7)]); }
      const h = SIGN[Math.floor(hash(seed, i, 5) * 7)]; e.bar(b, a + .08, c - .08, 3, 3.85, 0, .28, h); e.quad(d, a + .5, c - .5, 3.18, 3.67, .29, h === C.lite ? 0x5a6a74 : 0xcfc9bb); } };
  const plain = (e, y0, y1) => e.quad(b, 0, e.len, y0, y1, 0, C.wall);
  // One long block in three slightly offset pieces, each under its own red hipped roof.
  const S1 = [-31, -9, -5, 6.4], S2 = [-9, 11, -6.4, 6.2], S3 = [11, 33, -5.8, 5];
  const ends = (e, seed) => { shops(e, 3, seed); e.quad(b, 0, e.len, 3, G, 0, C.wallD); upper(e, G, seed); };
  [[S1, 10, 'w'], [S2, 9.7, ''], [S3, 10.2, 'e']].forEach(([[u0, u1, v0, v1], top, open], k) => {
    const n = Math.round((u1 - u0) / 4.2), f = F.E([u1, v1], [u0, v1], 1), r = F.E([u0, v0], [u1, v0], 1);
    for (const [e, t] of [[f, 10], [r, 20]]) { shops(e, n, t + k); e.quad(b, 0, e.len, 3, G, 0, C.wallD); upper(e, G, t + k); }
    const w = F.E([u0, v1], [u0, v0], 1), q = F.E([u1, v0], [u1, v1], 1); if (open === 'w') ends(w, 31); else plain(w, G, HA); if (open === 'e') ends(q, 32); else plain(q, G, HA);
    // Hipped roof with standing seams and a pale eaves board.
    const o = .5, a = [u0 - (open === 'w' ? o : 0), u1 + (open === 'e' ? o : 0), v0 - o, v1 + o], y = HA - .1, m = (v0 + v1) / 2, h0 = a[0] + (open === 'w' ? 4.2 : k === 2 ? 3.6 : 0), h1 = a[1] - (open === 'e' ? 4.2 : k === 0 ? 3.6 : 0), run = (v1 - v0) / 2 + o, sl = (top - y) / run;
    F.quad(b, [a[0], y, a[3]], [h0, top, m], [h1, top, m], [a[1], y, a[3]], C.tile, 0, [0, 1, sl]); F.quad(b, [a[0], y, a[2]], [h0, top, m], [h1, top, m], [a[1], y, a[2]], C.tile, 0, [0, 1, -sl]);
    if (h0 > a[0]) F.tri(b, [a[0], y, a[2]], [h0, top, m], [a[0], y, a[3]], C.tileD, 0, [-.8, 1, 0]); else F.tri(b, [a[0], y, a[2]], [h0, top, m], [a[0], y, a[3]], C.tileD, 0, [-1, 0, 0]); if (h1 < a[1]) F.tri(b, [a[1], y, a[2]], [h1, top, m], [a[1], y, a[3]], C.tileD, 0, [.8, 1, 0]); else F.tri(b, [a[1], y, a[2]], [h1, top, m], [a[1], y, a[3]], C.tileD, 0, [1, 0, 0]);
    box(b, a[0], a[1], y - .28, y, a[2], a[3], C.lite, 0, 't'); ribbon(b, [P(h0, top + .05, m), P(h1, top + .05, m)], .3, C.tileD, { across: N(0, 0, 1) });
    for (const [u, v, h] of [[a[0], a[2], h0], [a[0], a[3], h0], [a[1], a[2], h1], [a[1], a[3], h1]]) if (h !== u) addStrut(b, P(u, y + .04, v), P(h, top + .04, m), .09, C.tileD);
    for (let u = a[0] + 1; u < a[1]; u += 1) { const t = Math.min(1, h0 > a[0] ? (u - a[0]) / (h0 - a[0]) : 1, h1 < a[1] ? (a[1] - u) / (a[1] - h1) : 1); for (const v of [a[2], a[3]]) ribbon(d, [P(u, y + .05, v), P(u, y + .05 + (top - y) * t, v + (m - v) * t)], .07, C.tileD, { across: N(1, 0, 0) }); }
  });
  // Low flat annexes toward the road and at the south end.
  for (const [u0, u1, v0, v1, h, hex, t] of [[-6.6, 3, 6.3, 14.2, 3.9, 0xa3988a, 1], [3, 12, 6.3, 14, 3.6, 0x7c4a42, 2], [33, 41, -5.8, 4, 3.5, 0x4f8061, 3]]) {
    parapet(b, F.ring(u0, u1, v0, v1), h, .5, C.wall, { top: hex, cap: C.lite });
    for (const [e, sh] of [[F.E([u1, v1], [u0, v1], 1), t < 3], [F.E([u0, v1], [u0, v0], 1), 0], [F.E([u1, v0], [u1, v1], 1), t > 1], [F.E([u0, v0], [u1, v0], 1), t > 2]]) { if (sh) { e.quad(b, 0, e.len, 3, h, 0, C.wallD); shops(e, 2, 50 + t); } else { e.quad(b, 0, e.len, -2, h, 0, C.wall); e.quad(b, 0, e.len, -2, .4, .03, C.base); } } }
  // Hall doors, thin canopy and the station name toward the road, on the south piece.
  { const e = F.E([13, 5], [31, 5], -1); e.bar(b, 3, 15, 3.1, 3.4, 0, 2.6, C.lite); e.bar(b, 2.6, 15.4, G + .2, G + 2.3, .3, .5, C.bandD); write(b, e, '서부정류장', { s: 4, y: G + .45, size: 1.6, gap: .4, o: .55, hex: 0xeee3c6 }); for (const s of [3.4, 14.6]) { const p = e.p(s, 0, 2.3); addStrut(b, [p[0], -1.5, p[2]], [p[0], 3.1, p[2]], .1, C.steel); } }
  // Yard side: platform, canopy on round columns, saw-tooth bays with numbers.
  { const V = -13, top = 4.35; box(b, -13, 11, -1.5, .18, V, -5, C.conc);
    box(b, -13.6, 11.6, top, top + .28, V - 1.4, -5.5, 0x8b9399, 0, '');
    box(b, -13.7, 11.7, top - .12, top + .5, V - 1.55, V - 1.4, C.band, 0, ''); ribbon(d, [P(-13.7, top + .2, V - 1.57), P(11.7, top + .2, V - 1.57)], .12, C.lite);
    for (let u = -13; u < 11; u += 2.9) box(d, u, u + .12, top - .2, top, V - 1.4, -6.6, C.steel, 0, 't');
    const n = 5, w = 24 / n; for (let i = 0; i < n; i++) { const u = -13 + i * w; F.tri(b, [u, .18, V], [u + w, .18, V], [u + w, .18, V - 2.3], C.conc, 0, [0, 1, 0]); F.quad(b, [u, -1.5, V], [u, .18, V], [u + w, .18, V - 2.3], [u + w, -1.5, V - 2.3], C.yel, 0, [-.3, 0, -1]); F.quad(b, [u + w, -1.5, V], [u + w, .18, V], [u + w, .18, V - 2.3], [u + w, -1.5, V - 2.3], C.base, 0, [1, 0, 0]);
      const [x, z] = F.T(u + w / 2, V + 1.1); lathe(b, x, z, [[.17, 0], [.17, top]], C.lite, { sides: 8 }); lathe(d, x, z, [[.3, .15], [.3, .5], [.17, .6]], C.yel, { sides: 8 }); lathe(d, x, z, [[.18, 1.5], [.18, 1.9]], C.band, { sides: 8 });
      // Number board, lit from behind.
      box(b, u + w / 2 - .55, u + w / 2 + .55, 3.2, 4.1, V - .6, V - .45, C.bandD, 0, ''); const t = String(i + 1); [...t].forEach((ch, q) => { for (const s of SEG[ch]) { const [x0, y0, x1, y1] = LINE[s], c = t.length === 1 ? .16 : .36 - q * .42, at = (a, h) => P(u + w / 2 + c - a * .3, 3.36 + h * .58, V - .63); ribbon(b, [at(x0, y0), at(x1, y1)], .09, 0xffe9bf, { bucket: GLOW, across: x0 === x1 ? N(1, 0, 0) : [0, 1, 0] }); } });
      box(b, u + .5, u + w - 1.2, top - .2, top - .1, V + 2.6, V + 2.75, 0xfff0d0, GLOW, 'tew');
      if (i % 2) { const c = u + 1, s = V + 2.9; box(b, c, c + 2.4, .55, .62, s, s + .45, C.band, 0, ''); box(b, c, c + 2.4, .75, 1.1, s + .45, s + .5, C.band, 0, ''); for (const q of [.2, 2.1]) box(d, c + q, c + q + .08, .18, .55, s + .05, s + .4, C.dark, 0, 't'); for (const q of [.8, 1.6]) box(d, c + q - .02, c + q + .02, .62, .8, s, s + .45, C.dark, 0, ''); } else { box(b, u + 2, u + 3.3, .9, 2.3, V + 3.6, V + 3.68, C.lite, 0, ''); for (const q of [2.05, 3.2]) box(d, u + q, u + q + .06, .18, .9, V + 3.6, V + 3.66, C.dark); for (let r = 0; r < 6; r++) box(d, u + 2.1, u + 3.2, 1.02 + r * .2, 1.12 + r * .2, V + 3.57, V + 3.6, r % 2 ? 0x6f8794 : 0xa0998a, 0, 'btsew'); } } }
  for (const [u, v] of [[-26, 12], [22, 12], [37, 9]]) { const [x, z] = F.T(u, v); addStrut(b, [x, -.5, z], [x, 6, z], .07, C.dark); tube(d, [[x, 6, z], P(u, 6.35, v + .6), P(u, 6.4, v + 1.3)], .05, C.dark, { sides: 4 }); box(b, u - .16, u + .16, 6.32, 6.42, v + .9, v + 1.7, 0xfff0d0, GLOW, ''); }
  L.coll = [F.at(...S1, 9), F.at(...S2, 9), F.at(...S3, 9), F.at(-6.6, 12, 6.3, 14.1, 4.2), F.at(33, 41, -5.8, 4, 4)];
  L.site = [[-32, -6.5], [-14.2, -6.8], [-14.2, -15], [12, -15], [12, -7], [41.6, -7], [41.6, 6], [13, 6], [13, 15], [-7.2, 15], [-7.2, 7.4], [-32, 7.4]].map(p => F.T(...p));
  return L;
}
