// Dongdaegu Station: concourse above the tracks, curved glass front to the south plaza, long curved roof.
import { createLeveled, addStrut, surface, GLASS, GLOW, slab, tube } from '../leveled-kit.mjs';
import { edge, loft, plate, curtain, mix, grow, lerp } from './shapes.mjs';
import { write } from './letters.mjs';

const PA = [.9487, -.3162], QA = [.3162, .9487]; // along the tracks, toward the plaza
const M = (p, q) => [PA[0] * p + QA[0] * q, PA[1] * p + QA[1] * q];
// Front line of the hall from the map outline, west to east.
const FRONT = [[-74.9, 16.1], [-68.1, 34.6], [-58.3, 51.7], [-48.1, 64.7], [-31.5, 77.9], [-3.9, 91.1], [12.8, 94.7], [72.6, 95.3]];
const frontQ = p => { for (let i = 0; i + 1 < FRONT.length; i++) if (p <= FRONT[i + 1][0]) return lerp(FRONT[i][1], FRONT[i + 1][1], Math.max(0, (p - FRONT[i][0]) / (FRONT[i + 1][0] - FRONT[i][0]))); return 95.3; };
const BASE = 7.6; // concourse floor over the rails

export function dongdaegu() {
  const L = createLeveled({ matte: { rough: .7, metal: .08 }, emissive: [1, .88, .68] }), { b, d } = L;
  const C = { roof: 0xb9c0c4, white: 0xd4d5d2, con: 0xb5b2aa, conD: 0x8e8d89, steel: 0xc6cacb, glass: 0x44606f, panel: 0xc4c5c1, stone: 0xa9a49a };
  // Great roof: rises from the rear, crests over the hall and dips at the front eave.
  const P0 = -76, P1 = 75, Q0 = -13;
  const eave = p => frontQ(p) + 4.5, roofY = (p, q) => { const t = (q - Q0) / (100 - Q0); return 16.6 + 9.4 * Math.sin(Math.PI * Math.min(1, Math.max(0, .06 + .84 * t))) ** .85; };
  const pos = (u, v, dy = 0) => { const p = lerp(P0, P1, u), q = lerp(Q0, Math.max(eave(p), 18), v), [x, z] = M(p, q); return [x, roofY(p, q) + dy, z]; };
  surface(b, (u, v) => pos(u, 1 - v), 24, 14, C.roof); surface(b, (u, v) => pos(u, v, -.7), 16, 8, 0xa7abab);
  for (let i = 0; i < 24; i++) for (const [v, k] of [[0, -1], [1, 1]]) { const a = pos(i / 24, v), c = pos((i + 1) / 24, v); b.pushQuad(0, a, c, [c[0], c[1] - .9, c[2]], [a[0], a[1] - .9, a[2]], C.white, [QA[0] * k, 0, QA[1] * k]); }
  for (let i = 0; i < 14; i++) for (const [u, k] of [[0, -1], [1, 1]]) { const a = pos(u, i / 14), c = pos(u, (i + 1) / 14); b.pushQuad(0, a, c, [c[0], c[1] - .9, c[2]], [a[0], a[1] - .9, a[2]], C.white, [PA[0] * k, 0, PA[1] * k]); }
  // Seams and three long rooflights.
  for (let i = 1; i < 48; i++) for (let j = 0; j < 14; j++) { const a = pos(i / 48 - .0012, j / 14, .06), c = pos(i / 48 + .0012, j / 14, .06), g = pos(i / 48 + .0012, (j + 1) / 14, .06), h = pos(i / 48 - .0012, (j + 1) / 14, .06); if (i % 2 === 0) d.pushQuad(0, a, h, g, c, 0x99a1a6, [0, 1, 0]); }
  for (const [u0, u1] of [[.3, .42], [.52, .64], [.74, .86]]) for (let j = 4; j < 10; j++) { const a = pos(u0, j / 14, .32), c = pos(u1, j / 14, .32), g = pos(u1, (j + 1) / 14, .32), h = pos(u0, (j + 1) / 14, .32); b.pushQuad(GLASS, a, h, g, c, C.glass, [0, 1, 0]); for (const k of [.33, .66]) d.pushQuad(0, mix(a, c, k - .01), mix(h, g, k - .01), mix(h, g, k + .01), mix(a, c, k + .01), C.white, [0, 1, 0]); for (const [s, t] of [[a, h], [c, g]]) b.pushQuad(0, s, t, [t[0], t[1] - .4, t[2]], [s[0], s[1] - .4, s[2]], C.white); if (j === 4 || j === 9) { const [s, t] = j === 4 ? [a, c] : [h, g]; b.pushQuad(0, s, t, [t[0], t[1] - .4, t[2]], [s[0], s[1] - .4, s[2]], C.white); } }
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
      const mid = e.len / 2; e.bar(b, mid - 15, mid + 15, 12.4, 17, 4, 4.4, 0x58626a);
      const right = (e.p(1, 0)[0] - e.p(0, 0)[0]) * PA[0] + (e.p(1, 0)[2] - e.p(0, 0)[2]) * PA[1] > 0 ? 1 : -1;
      write(b, e, '동대구역', { s: mid - right * 7.4, y: 13.1, size: 3.2, gap: .3, w: .06, o: 4.46, dir: right });
      for (const s of [3 * w, 9 * w]) { e.bar(b, s - 4.5, s + 4.5, 3.7, 4.1, 0, 4.6, C.white); for (const k of [-4.2, 4.2]) e.bar(b, s + k - .1, s + k + .1, -4, 3.7, 4.2, 4.4, C.steel); e.quad(b, s - 3.9, s + 3.9, .3, 3.4, .16, 0x8a8f8a, GLOW); }
      // Broad steps down to the plaza.
      for (let k = 0; k < 4; k++) e.bar(b, 2 - k * .35, e.len - 2 + k * .35, k === 3 ? -9 : -.2 - k * .16 - .3, -.06 - k * .16, k ? 1.4 + 4.6 + (k - 1) * .4 : 0, 6 + k * .4, C.stone);
    }
  }
  // Main hall sides and rear, raised over the tracks.
  const deckR = [M(-74.9, -99), M(-19.7, -99.5), M(-21, -9.5), M(0, -9.5), M(1.5, -54.8), M(51.7, -54.1), M(71.6, -28.5), M(72.6, 95.3), ...[...all].reverse().slice(1)];
  slab(b, deckR, BASE - 1.1, C.conD, { down: true }); slab(b, deckR, BASE, C.con); loft(b, deckR, BASE - 1.2, deckR, BASE + .3, C.white, 0, i => i >= 8);
  const roofWall = (a, c, o) => { // glass wall up to the big roof
    let e = edge(M(...a), M(...c), 1); const v = e.p(0, 0, 1).map((x, k) => x - e.p(0, 0, 0)[k]); if (v[0] * o[0] + v[2] * o[1] < 0) e = edge(M(...c), M(...a), 1);
    const n = Math.round(e.len / 6), w = e.len / n, N = e.p(0, 0, 1).map((x, k) => x - e.p(0, 0, 0)[k]);
    for (let k = 0; k < n; k++) { const yT = s => { const p = e.p(s, 0, 0); return roofY(p[0] * PA[0] + p[2] * PA[1], p[0] * QA[0] + p[2] * QA[1]) - .7; }, s0 = k * w, s1 = s0 + w; e.quad(b, s0, s1, BASE, 9.6, 0, C.panel); b.pushQuad(GLASS, e.p(s0, 9.6), e.p(s0, yT(s0)), e.p(s1, yT(s1)), e.p(s1, 9.6), C.glass, N); if (k % 4 === 1) e.quad(b, s0 + .2, s1 - .2, 9.8, 12.2, .05, 0x7c8582, GLOW); e.bar(b, s0 - .13, s0 + .13, BASE, yT(s0), 0, .4, C.white); for (let y = 12.3; y < yT(s0); y += 2.4) e.bar(d, s0, s1, y - .06, y + .06, 0, .15, C.steel); e.quad(d, s0 + w / 2 - .05, s0 + w / 2 + .05, 9.6, Math.min(yT(s0), yT(s1)), .1, C.steel); }
  };
  roofWall([72.2, -9.5], [72.6, 95.3], PA); roofWall([-74.9, 16.1], [-74.9, -9.5], PA.map(v => -v)); roofWall([-75, -9.5], [72, -9.5], QA.map(v => -v));
  // Lower rear blocks: west wing and the platform side hall.
  const block = (P, top, k0) => {
    const R = P.map(q => M(...q)); slab(b, grow(R, -.3), top - .5, 0xa4a5a1);
    R.forEach((p, i) => { let e = edge(p, R[(i + 1) % R.length], 1); const c = R.reduce((s, q) => [s[0] + q[0] / R.length, s[1] + q[1] / R.length], [0, 0]), v = e.p(e.len / 2, 0, 1); if (Math.hypot(v[0] - c[0], v[2] - c[1]) < Math.hypot(e.p(e.len / 2, 0)[0] - c[0], e.p(e.len / 2, 0)[2] - c[1])) e = edge(R[(i + 1) % R.length], p, 1);
      if (i === k0) return; e.quad(b, 0, e.len, BASE, 9.2, 0, C.panel); curtain(L, e, { y0: 9.2, y1: top - 1.6, bay: 5, rows: 2, glass: C.glass, lit: (c, r) => (c * 3 + r + i) % 7 === 0 }); e.bar(b, 0, e.len, top - 1.6, top, -.3, .5, C.white); e.quad(b, 0, e.len, top - .5, top, -.3, C.con); });
  };
  block([[-74.9, -98.5], [-19.7, -99.5], [-22, -13], [-74.9, -13]], 15.4, 2); block([[1.5, -54.8], [51.7, -54.1], [71.6, -28.5], [71.6, -13], [-1, -13]], 14.6, 3);
  for (const [p, q] of [[-60, -80], [-36, -80], [-60, -45], [-36, -45], [20, -38], [46, -36]]) { const c = [[-7, -4], [7, -4], [7, 4], [-7, 4]].map(([a, k]) => M(p + a, q + k)), top = p < 0 ? 14.9 : 14.1; loft(b, c, top, c, top + 1.9, 0xb0b3b1); slab(b, c, top + 1.9, 0x9da09e); for (let k = 0; k < 3; k++) { const g = grow(c, .06); loft(d, g, top + .3 + k * .5, g, top + .5 + k * .5, 0x81878a); } }
  // Columns under the deck, clear lanes for the platforms between the rows.
  for (const q of [-95, -72, -49, -26, -3, 20, 43, 66]) for (let p = -70; p <= 70; p += 14) { const over = q < -9 ? (p < -20 || (p > 2 && q > -52)) : q < frontQ(p) - 6; if (!over) continue; const [x, z] = M(p, q); tube(b, [[x, -9, z], [x, BASE - 1, z]], .5, C.con, { sides: 6 }); }
  // Railing along the open deck edges.
  for (const [a, c] of [[[-20, -99], [-21.5, -13]], [[1.2, -54], [-1, -13]]]) for (const h of [.55, 1.1]) { const s = M(...a), t = M(...c); addStrut(d, [s[0], BASE + .3 + h, s[1]], [t[0], BASE + .3 + h, t[1]], .05, C.steel); }
  // Collision: the raised deck can be walked under, the ground floor behind the front is solid.
  const lm = [...FRONT, [71.6, -28.5], [51.7, -54.1], [1.5, -54.8], [-2.4, -10], [-23.5, -9.5], [-19.7, -99.5], [-71.4, -98.2]];
  L.coll = [{ pts: lm.map(q => M(...q).map(v => +v.toFixed(1))), h: 26, low: BASE - 1.2 }, { pts: [...FRONT, ...FRONT.map(([p, q], i) => [p + (i < 6 ? 1.6 : 0), q - 1.8]).reverse()].map(q => M(...q).map(v => +v.toFixed(1))), h: 7.9 }];
  return L;
}
