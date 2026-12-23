// Dongdaegu Station: concourse above the tracks, curved glass front to the south plaza under a dark curved roof band,
// white flat roofs behind it, tan side block and white pergola. Roof parts, colours and sizes read from an aerial view.
import { createLeveled, addStrut, surface, GLASS, GLOW, slab, tube } from '../leveled-kit.mjs';
import { edge, loft, plate, curtain, mix, grow, lerp } from './shapes.mjs';
import { write } from './letters.mjs';

const PA = [.9487, -.3162], QA = [.3162, .9487]; // along the tracks, toward the plaza
const M = (p, q) => [PA[0] * p + QA[0] * q, PA[1] * p + QA[1] * q];
// Front line of the hall from the map outline, west to east.
const FRONT = [[-74.9, 16.1], [-68.1, 34.6], [-58.3, 51.7], [-48.1, 64.7], [-31.5, 77.9], [-3.9, 91.1], [12.8, 94.7], [52, 95.3]];
const frontQ = p => { for (let i = 0; i + 1 < FRONT.length; i++) if (p <= FRONT[i + 1][0]) return lerp(FRONT[i][1], FRONT[i + 1][1], Math.max(0, (p - FRONT[i][0]) / (FRONT[i + 1][0] - FRONT[i][0]))); return 95.3; };
const BASE = 7.6; // concourse floor over the rails

export function dongdaegu() {
  const L = createLeveled({ matte: { rough: .7, metal: .08 }, emissive: [1, .88, .68] }), { b, d } = L;
  const C = { roof: 0xc6c9c8, dark: 0x575c63, tan: 0x9c8f7d, white: 0xd4d5d2, con: 0xb5b2aa, conD: 0x8e8d89, steel: 0xc6cacb, glass: 0x44606f, panel: 0xc4c5c1, stone: 0xa9a49a };
  // Roof band, 27 m deep, that follows the front line; dark metal, lighter lattice along the eave.
  const cut = (() => { const seg = FRONT.slice(1).map((p, i) => Math.hypot(p[0] - FRONT[i][0], p[1] - FRONT[i][1])), all = seg.reduce((a, c) => a + c, 0);
    const nor = i => { const [a, c] = [FRONT[Math.max(0, i - 1)], FRONT[Math.min(FRONT.length - 1, i + 1)]], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; };
    return u => { let s = u * all, i = 0; while (i < seg.length - 1 && s > seg[i]) s -= seg[i++]; const t = s / seg[i], n = mix(nor(i), nor(i + 1), t); return { p: mix(FRONT[i], FRONT[i + 1], t), n }; }; })();
  const HF = 20.4, roofY = () => HF, bandY = o => HF + 2.1 * Math.sin(Math.PI * Math.min(1, Math.max(0, (o + 4.5) / 31.5) * .8 + .12)) - .8;
  const pos = (u, o, dy = 0) => { const { p, n } = cut(u), [x, z] = M(p[0] + n[0] * o, p[1] + n[1] * o); return [x, bandY(o) + dy, z]; };
  const O0 = -4.5, O1 = 25, NB = 26;
  surface(b, (u, v) => pos(u, lerp(O0, O1, v)), NB, 5, C.dark); surface(b, (u, v) => pos(u, lerp(O0, O1, 1 - v), -1), 16, 2, 0xa7abab);
  for (let i = 0; i < NB; i++) for (const [o, k] of [[O0, 1], [O1, -1]]) { const a = pos(i / NB, o), c = pos((i + 1) / NB, o), n = cut((i + .5) / NB).n; b.pushQuad(0, [a[0], a[1] + .12, a[2]], [c[0], c[1] + .12, c[2]], [c[0], c[1] - (k > 0 ? 1.1 : 3.4), c[2]], [a[0], a[1] - (k > 0 ? 1.1 : 3.4), a[2]], C.white, [...M(-n[0] * k, -n[1] * k)].toSpliced(1, 0, 0)); }
  for (const [u, k] of [[0, -1], [1, 1]]) for (let i = 0; i < 5; i++) { const a = pos(u, lerp(O0, O1, i / 5)), c = pos(u, lerp(O0, O1, (i + 1) / 5)); b.pushQuad(0, a, c, [c[0], c[1] - 1.1, c[2]], [a[0], a[1] - 1.1, a[2]], C.white, k > 0 ? [PA[0], 0, PA[1]] : [-PA[0], 0, -PA[1]]); }
  for (let i = 1; i < 60; i++) for (let j = 0; j < 5; j++) { const w = .0009, f = (k, q) => pos(i / 60 + k * w, lerp(O0, O1, q / 5), .06); d.pushQuad(0, f(-1, j), f(-1, j + 1), f(1, j + 1), f(1, j), 0x6b7078, [0, 1, 0]); }
  // Lattice on the eave: two rails and cross bars in the standard version.
  for (const o of [-4.2, -1.2]) for (let i = 0; i < NB; i++) { const a = pos(i / NB, o, .28), c = pos((i + 1) / NB, o, .28), e = pos((i + 1) / NB, o + .3, .28), g = pos(i / NB, o + .3, .28); b.pushQuad(0, a, c, e, g, C.white, [0, 1, 0]); }
  for (let i = 0; i <= 78; i++) { const u = Math.min(.998, i / 78), w = .0009, f = (k, o) => pos(Math.max(0, Math.min(1, u + k * w)), o, .3); (i % 2 ? d : b).pushQuad(0, f(-1, -4.2), f(-1, -.9), f(1, -.9), f(1, -4.2), C.white, [0, 1, 0]); }
  // Fifteen square roof lights in one row.
  for (let i = 0; i < 15; i++) { const u = .1 + i * .058, w = .0068, f = (k, o, y) => pos(u + k * w, o, y), top = [f(-1, 14.4, .9), f(1, 14.4, .9), f(1, 17, .9), f(-1, 17, .9)]; b.pushQuad(GLASS, ...top, C.glass, [0, 1, 0]); for (let k = 0; k < 4; k++) { const [a, c] = [top[k], top[(k + 1) % 4]]; b.pushQuad(0, a, c, [c[0], c[1] - 1, c[2]], [a[0], a[1] - 1, a[2]], C.white); } }
  // Curved glass front: ground floor behind columns, tall hall above.
  const F = FRONT.slice(1).map(q => M(...q)), W0 = M(...FRONT[0]);
  const front = (a, c) => { const e = edge(a, c, 1), o = e.p(0, 0, 1); return (o[0] - a[0]) * QA[0] + (o[2] - a[1]) * QA[1] > 0 ? e : edge(c, a, 1); };
  const all = [W0, ...F];
  for (let i = 0; i + 1 < all.length; i++) {
    const e = front(all[i], all[i + 1]), wide = i === 6, n = Math.max(1, Math.round(e.len / 5)), w = e.len / n;
    e.quad(b, 0, e.len, -9, 6.5, -1.8, C.conD); e.quad(b, 0, e.len, -9, .1, 0, C.conD);
    curtain(L, e, { y0: .1, y1: 6.5, bay: w / 2, rows: 2, glass: 0x3a4d58, lit: (c, r) => r === 0 && (c + i) % 3 !== 2 });
    e.bar(b, 0, e.len, 6.5, 7.9, -.2, 1.4, C.white); e.quad(b, 0, e.len, 6.9, 7.05, 1.44, 0xc8c2b0, GLOW);
    // Hall glazing follows the roof line bay by bay.
    for (let k = 0; k < n; k++) {
      const s0 = k * w, s1 = s0 + w, yT = s => { const p = e.p(s, 0, 0), pp = p[0] * PA[0] + p[2] * PA[1], qq = p[0] * QA[0] + p[2] * QA[1]; return roofY(pp, qq) - .7; }, a = yT(s0), c = yT(s1), lit = (k * 2 + i) % 5 === 0;
      b.pushQuad(GLASS, e.p(s0, 7.9), e.p(s0, a), e.p(s1, c), e.p(s1, 7.9), C.glass, e.p(0, 0, 1).map((v, m) => v - e.p(0, 0, 0)[m]));
      if (lit) e.quad(b, s0 + .2, s1 - .2, 8, 10.8, .05, 0x7c8582, GLOW);
      e.bar(b, s0 - .14, s0 + .14, 7.9, a, 0, .5, C.white);
      for (const m of [.25, .5, .75]) e.quad(d, s0 + w * m - .04, s0 + w * m + .04, 7.9, Math.min(a, c), .1, C.steel);
      for (let y = 9.6; y < Math.min(a, c); y += 1.7) e.bar(d, s0, s1, y - .05, y + .05, 0, .14, C.steel);
      // Columns with forked heads carry the eave.
      if (k % 2 === (wide ? 0 : i % 2)) { const f = e.p(s0, 0, 3.2), t = o => { const p = e.p(s0 + o, 0, 3.6), pp = p[0] * PA[0] + p[2] * PA[1], qq = p[0] * QA[0] + p[2] * QA[1]; return [p[0], roofY(pp, qq) - .8, p[2]]; }; tube(b, [[f[0], -9, f[2]], [f[0], 13.4, f[2]]], .38, C.white, { sides: 8 }); for (const o of [-2.4, 2.4]) tube(b, [[f[0], 13.2, f[2]], t(o)], .2, C.white, { sides: 5 }); }
    }
    // Sign band with the station name on the long straight front.
    if (wide) {
      const mid = e.len / 2; e.bar(b, mid - 11, mid + 11, 12.4, 17, 4, 4.4, 0x58626a);
      const right = (e.p(1, 0)[0] - e.p(0, 0)[0]) * PA[0] + (e.p(1, 0)[2] - e.p(0, 0)[2]) * PA[1] > 0 ? 1 : -1;
      write(b, e, '동대구역', { s: mid - right * 7.4, y: 13.1, size: 3.2, gap: .3, w: .06, o: 4.46, dir: right });
      for (const s of [1.4 * w, 6.6 * w]) { e.bar(b, s - 4.5, s + 4.5, 3.7, 4.1, 0, 4.6, C.white); for (const k of [-4.2, 4.2]) e.bar(b, s + k - .1, s + k + .1, -4, 3.7, 4.2, 4.4, C.steel); e.quad(b, s - 3.9, s + 3.9, .3, 3.4, .16, 0x8a8f8a, GLOW); }
      // Broad steps down to the plaza.
      for (let k = 0; k < 4; k++) e.bar(b, 2 - k * .35, e.len - 2 + k * .35, k === 3 ? -9 : -.2 - k * .16 - .3, -.06 - k * .16, k ? 1.4 + 4.6 + (k - 1) * .4 : 0, 6 + k * .4, C.stone);
    }
  }
  // Deck over the tracks and the flat roofed blocks behind the band.
  const inner = Array.from({ length: 13 }, (_, i) => { const { p, n } = cut(i / 12); return [p[0] + n[0] * 24.6, p[1] + n[1] * 24.6]; });
  const deckR = [[-74.9, -99], [-19.7, -99.5], [-20.5, 12], [-3, 12], [-3, -52], [42, -52], [42, 12], [52, 12], [52, 95.3]].map(q => M(...q)).concat([...all].reverse().slice(1));
  slab(b, deckR, BASE - 1.1, C.conD, { down: true }); slab(b, deckR, BASE, C.con); loft(b, deckR, BASE - 1.2, deckR, BASE + .3, C.white, 0, i => i >= 9);
  const out = (a, c, o) => { const e = edge(M(...a), M(...c), 1), v = e.p(0, 0, 1).map((x, k) => x - e.p(0, 0, 0)[k]); return v[0] * o[0] + v[2] * o[1] < 0 ? edge(M(...c), M(...a), 1) : e; };
  // Wall of a block: panels, two rows of glass, rim. `side` is the outward direction in p, q.
  const wall = (a, c, side, top, { y0 = BASE, rows = 2, glass = C.glass, hex = C.panel, seed = 1 } = {}) => { const e = out(a, c, M(...side)); e.quad(b, 0, e.len, y0, 9.2, 0, hex); curtain(L, e, { y0: 9.2, y1: top - 1.7, bay: 5, rows, glass, lit: (q, r) => (q * 3 + r + seed) % 7 === 0 }); e.bar(b, 0, e.len, top - 1.7, top, 0, .4, C.white); e.quad(b, 0, e.len, top - .7, top, 0, C.con); };
  const flat = (ring, y, hex, o = {}) => slab(b, ring.map(q => M(...q)), y, hex, o);
  const box = (p0, p1, q0, q1, y0, y1, hex, top = hex) => { const c = [[p0, q0], [p1, q0], [p1, q1], [p0, q1]].map(q => M(...q)); loft(b, c, y0, c, y1, hex); slab(b, c, y1, top); return c; };
  const TW = 17.6;
  wall([-74.9, -99], [-19.7, -99.3], [0, -1], TW); wall([-74.9, -99], [-74.9, 16.1], [-1, 0], TW, { seed: 3 }); wall([-19.9, -99.3], [-20.4, 12], [1, 0], TW, { seed: 5 }); wall([-20.4, 12], [52, 12], [0, -1], TW, { seed: 2 }); wall([52, 12], [52, 95.3], [1, 0], TW, { seed: 4 });
  flat([[-74.9, -99], [-19.7, -99.3], [-20.4, 12], [52, 12], [52, 71], ...[...inner].reverse().slice(1), [-74.9, 14]], TW - .7, C.roof);
  // Raised middle strip, seams, blue roof light, plant.
  box(-53, -23, -84, -4, TW - .7, TW + .7, C.white, 0xcdd0cf); for (let q = -92; q < 10; q += 8.5) { const c = [[-74, q], [-21.5, q], [-21.5, q + .35], [-74, q + .35]].map(v => M(...v)); slab(d, c, TW - .66 + (q > -84 && q < -4 ? 1.4 : 0), 0xaab0b0); }
  { const c = box(-71.5, -62, -78, -54, TW - .7, TW + .5, C.white, 0x6f96b4); for (const k of [.25, .5, .75]) { const a = mix(c[0], c[3], k), e = mix(c[1], c[2], k); addStrut(d, [a[0], TW + .53, a[1]], [e[0], TW + .53, e[1]], .07, C.white); } }
  for (const [p0, p1, q0, q1, h] of [[-43, -36, -50, -30, .9], [-33, -30, -92, -78, 2.4], [-30, -24, -96, -92, 2], [-68, -63, 2, 9, 1.4], [-14, -5, 22, 26, 1.6], [2, 17, 18, 20.5, 1.5], [6, 13, 27, 33, .9], [-2, 4, 34, 40, 2.6], [22, 28, 42, 46, 2.2], [30, 36, 24, 30, 1.8], [12, 16, 50, 54, 2]]) { const c = box(p0, p1, q0, q1, TW - .7, TW + h, 0xaeb2b1, 0x90959a); for (let k = 0; k < 3; k++) { const g = grow(c, .05), y = TW - .3 + k * h * .3; loft(d, g, y, g, y + h * .12, 0x7f868a); } }
  // Tan side block over the tracks with a long roof slit; lower part at the rear.
  const TE = 14.6; for (const [a, c, o, k] of [[[-3, -40], [42, -40], [0, -1], 1], [[-3, -40], [-3, 12], [-1, 0], 2], [[42, -40], [42, 12], [1, 0], 3]]) wall(a, c, o, TE, { seed: k, hex: 0xb7ada0 });
  flat([[-3, -40], [42, -40], [42, 12], [-3, 12]], TE - .7, C.tan); box(18.6, 20, -32, 6, TE - .7, TE + .1, 0x4b5a5d); box(-1.5, 17, -39, -22, TE - .7, TE + 1, C.white, 0xb9bab6);
  for (const [a, c, o, k] of [[[-3, -52], [42, -52], [0, -1], 1], [[-3, -52], [-3, -40], [-1, 0], 2], [[42, -52], [42, -40], [1, 0], 3]]) wall(a, c, o, 12.8, { seed: k, rows: 1 }); flat([[-3, -52], [42, -52], [42, -40], [-3, -40]], 12.1, 0x8f8d85);
  // White pergola strips on the east side.
  for (const [p0, p1, q0, q1, y] of [[34.5, 41.5, -34, 9, TE + 2.6], [41, 51.5, 14, 80, TW + 2.8]]) { const n = Math.round((q1 - q0) / 4.2), P = (p, q) => { const [x, z] = M(p, q); return [x, y, z]; };
    for (const p of [p0, (p0 + p1) / 2, p1]) { const a = P(p - .2, q0), c = P(p + .2, q0), e = P(p + .2, q1), g = P(p - .2, q1); b.pushQuad(0, a, c, e, g, C.white, [0, 1, 0]); for (const [m, r] of [[a, g], [c, e]]) b.pushQuad(0, m, r, [r[0], y - .5, r[2]], [m[0], y - .5, m[2]], C.white); }
    for (let i = 0; i <= n; i++) { const q = lerp(q0, q1, i / n), a = P(p0, q - .15), c = P(p1, q - .15), e = P(p1, q + .15), g = P(p0, q + .15); b.pushQuad(0, a, c, e, g, C.white, [0, 1, 0]); b.pushQuad(0, a, c, [c[0], y - .4, c[2]], [a[0], y - .4, a[2]], C.white); if (i % 3 === 0) for (const p of [p0, p1]) { const v = P(p, q); addStrut(b, [v[0], y - 3.5, v[2]], v, .16, C.white); } } }
  // Dark glazed box beside the west end of the band.
  { const c = box(-74, -58, -1, 13, TW - .7, TW + 2.6, 0x4d555b, 0x585e64); for (const k of [.2, .4, .6, .8]) { const a = mix(c[0], c[1], k), e = mix(c[3], c[2], k); addStrut(d, [a[0], TW + 2.65, a[1]], [e[0], TW + 2.65, e[1]], .08, C.steel); } }
  // Columns under the deck, clear lanes for the platforms between the rows.
  for (const q of [-95, -72, -49, -26, -3, 20, 43, 66]) for (let p = -70; p <= 70; p += 14) { const over = q < -9 ? (p < -20 || (p > -3 && p < 42 && q > -52)) : q < frontQ(p) - 6 && p < 50; if (!over) continue; const [x, z] = M(p, q); tube(b, [[x, -9, z], [x, BASE - 1, z]], .5, C.con, { sides: 6 }); }
  // Railing along the open deck edges.
  for (const [a, c] of [[[-20, -99], [-20.6, 11]], [[-3, -52], [-3, 11]]]) for (const h of [.55, 1.1]) { const s = M(...a), t = M(...c); addStrut(d, [s[0], BASE + .3 + h, s[1]], [t[0], BASE + .3 + h, t[1]], .05, C.steel); }
  // Collision: the raised deck can be walked under, the ground floor behind the front is solid.
  const lm = [...FRONT, [52, 12], [42, 12], [42, -52], [-3, -52], [-3, 12], [-20.5, 12], [-19.7, -99.5], [-74.9, -99]];
  L.coll = [{ pts: lm.map(q => M(...q).map(v => +v.toFixed(1))), h: 19, low: BASE - 1.2 }, { pts: [...FRONT, ...FRONT.map(([p, q], i) => [p + (i < 6 ? 1.6 : 0), q - 1.8]).reverse()].map(q => M(...q).map(v => +v.toFixed(1))), h: 7.9 }];
  return L;
}
