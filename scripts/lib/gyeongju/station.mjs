// Gyeongju KTX station (opened 2010): elevated tracks through a hall on the mapped plan
// (OpenStreetMap, ODbL). Read from aerial views: the hall roof is one fluted skin of about 22
// waves, 130 m along the tracks and 75 m across, set 23 m north-west of the middle of the
// platforms; beyond it stand two dark platform roofs and white roofs over both outer edges.
// The curved roof follows a traditional tiled roof (encykorea E0081098). Heights, facade bays,
// door canopies and platform levels are estimated; the platforms follow the game's track
// heights and leave every track clear.
import { addBox, addStrut, surface, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { block, both, kit } from './parts.mjs';

export const ANGLE = 34.6 * Math.PI / 180;
export const U = 172, HC = -23, HU = 65, V = 38.6, WALL = 36.2;
const WAVES = 22, E0 = 18.2, RISE = 8.2;
const flute = x => { const f = Math.cos((x - HC + HU) / (2 * HU) * WAVES * Math.PI * 2); return .62 * Math.sign(f) * Math.abs(f) ** .7; };
const base = v => { const k = Math.min(1, Math.abs(v) / V); return E0 + RISE * (.5 + .5 * Math.cos(k * Math.PI)) ** 1.15 + 1.5 * k ** 7; };
const roofY = (v, x) => base(v) + flute(x) + .9 * (Math.abs(x - HC) / HU) ** 6;

export function build() {
  const W = kit({ flat: true, matte: { rough: .62, metal: .12 }, emissive: [1, .88, .66], seed: 19 }), L = both(W, { ry: -ANGLE }), { b, d } = L;
  const WHITE = 0xd0d0cb, STEEL = 0xbfc3c2, STONE = 0xb3ada0, SKIN = [0x9aa6a6, 0x6f7f80, 0x54666a, 0x6f7f80], X0 = HC - HU, X1 = HC + HU, nu = WAVES * 4;
  const tint = u => SKIN[Math.round(u * nu) % 4];
  // Fluted skin, its thick edge and a pale soffit.
  surface(b, (u, v) => { const x = X0 + 2 * HU * u, z = V - 2 * V * v; return [x, roofY(z, x), z]; }, nu, 12, tint);
  surface(b, (u, v) => { const x = X0 + .4 + (2 * HU - .8) * u, z = -V + .6 + (2 * V - 1.2) * v; return [x, base(z) - 1.35, z]; }, 8, 12, 0xbfc0b8);
  for (const s of [-1, 1]) for (let i = 0; i < nu; i++) { const x = X0 + 2 * HU * i / nu, q = x + 2 * HU / nu, y = roofY(V, x), w = roofY(V, q); b.pushQuad(0, [x, base(V) - 1.35, s * V], [q, base(V) - 1.35, s * V], [q, w, s * V], [x, y, s * V], i % 4 === 1 || i % 4 === 2 ? 0x78878a : 0xb9c1c0, [0, 0, s]); }
  // Wave ends: a spout under every crest and a bright line on it.
  for (let i = 0; i <= WAVES; i++) { const x = Math.min(X1 - .3, Math.max(X0 + .3, X0 + 2 * HU * i / WAVES)); for (const s of [-1, 1]) addBox(b, x - .5, x + .5, base(V) - 1.7, base(V) + .35, s * (V - .4), s * (V + 1.1), 0xaab3b2, 0, { bottom: true });
    for (let k = 0; k < 10; k++) { const [p, q] = [k, k + 1].map(m => -V + 2 * V * m / 10); d.pushQuad(0, [x - .12, roofY(p, x) + .05, p], [x + .12, roofY(p, x) + .05, p], [x + .12, roofY(q, x) + .05, q], [x - .12, roofY(q, x) + .05, q], 0xb9c4c3, [0, 1, 0]); } }
  // Open ends above the tracks: verge band and glass screen.
  for (const s of [-1, 1]) { const x = HC + s * HU, vs = Array.from({ length: 17 }, (_, i) => -V + i * V / 8);
    for (let i = 0; i < 16; i++) { const [p, q] = [vs[i], vs[i + 1]]; b.pushQuad(0, [x, base(p) - 1.35, p], [x, base(q) - 1.35, q], [x, roofY(q, x), q], [x, roofY(p, x), p], 0xc4c9c6, [s, 0, 0]);
      if (Math.abs(p + q) / 2 < 31) { const y = 19.4, g = x - s * .8; b.pushQuad(GLASS, [g, y, p], [g, y, q], [g, base(q) - 1.3, q], [g, base(p) - 1.3, p], i % 2 ? 0x6d8188 : 0x647980, [s, 0, 0]); addBox(d, g - .1, g + .1, y, base(p) - 1.3, p - .1, p + .1, STEEL); } }
    addBox(b, x - s * 1.1, x - s * .5, 18.9, 19.4, -31, 31, STEEL, 0, { bottom: true }); }
  // Frames: wall columns every bay, forked columns on the platforms.
  const N = 10, bay = 2 * HU / N;
  for (let i = 0; i <= N; i++) { const x = X0 + Math.min(N * bay - 1, Math.max(1, i * bay));
    for (const s of [-1, 1]) { addBox(b, x - .5, x + .5, -5, base(WALL) - 1.3, s * (WALL - .5), s * (WALL + .55), WHITE); addStrut(b, [x, 14.2, s * WALL], [x, base(28) - 1.4, s * 28], .17, STEEL);
      for (const [p, q] of [[WALL, 22], [22, 8], [8, 0]]) d.pushQuad(0, [x, base(p) - 1.35, s * p], [x, base(q) - 1.35, s * q], [x, base(q) - 2.1, s * q], [x, base(p) - 2.1, s * p], STEEL, [1, 0, 0]); }
    if (i % 2) for (const [v, y] of [[-19.3, 8.9], [15.8, 12.6]]) { tube(b, [[x, y, v], [x, y + 6, v]], .34, WHITE, { sides: 7 }); for (const [k, q] of [[-1, -1], [1, 1], [-1, 1], [1, -1]]) addStrut(q === k ? b : d, [x, y + 5.9, v], [x + k * 5, base(v + q * 5) - 1.4, v + q * 5], .18, WHITE); } }
  // Island platforms, with dark glass roofs outside the hall.
  for (const [v0, v1, y] of [[-31.9, -6.6, 8.9], [10.7, 20.9, 12.6]]) { const c = (v0 + v1) / 2;
    addBox(b, -U + 4, U - 4, y - 1.5, y, v0, v1, 0xa9a69d, 0, { bottom: true });
    for (const [v, s] of [[v0, 1], [v1, -1]]) { addBox(b, -U + 4, U - 4, y, y + .012, v + s * .75, v + s * 1.15, 0xc9a943); addBox(d, -U + 4, U - 4, y - .3, y + .01, v - s * .08, v, 0xc4c2ba); }
    for (let x = -160; x <= 160; x += 20) if (x < X0 + 4 || x > X1 - 4) block(b, x, -5, c, 1.6, y + 3.5, Math.min(8, v1 - v0 - 3), 0xa5a29a);
    for (const x of [-68, 22]) { const k = x < HC ? 1 : -1; for (const s of [-1, 1]) addBox(b, x - 6, x + 6, y, y + 1.05, c + s * 2.25 - .05, c + s * 2.25 + .05, 0x86979d, GLASS); block(d, x + k * 6, y, c, .1, 1.05, 4.5, STEEL); block(b, x - k * 9, y, c, 3, 2.9, 3.2, 0xb9bcba); }
    for (const x of [-120, -50, 0, 80, 130]) { const z = c + (v1 - v0) * .2; block(d, x, y + .38, z, 3, .09, .5, 0x8c7455); for (const k of [-1.2, 1.2]) block(d, x + k, y, z, .1, .38, .4, 0x73797b); block(d, x + 6, y + 3, c, 3.2, .55, .18, 0x3a4c5e); }
    for (const [a, e] of [[-U + 8, X0 - 3], [X1 + 3, U - 8]]) { const h = y + 4.7, w = 5.4, n = Math.round((e - a) / 6);
      for (const s of [-1, 1]) { b.pushQuad(0, [a, h, c], [e, h, c], [e, h + .75, c + s * w], [a, h + .75, c + s * w], 0x51646b, [0, 1, 0]); b.pushQuad(0, [a, h - .16, c], [e, h - .16, c], [e, h + .55, c + s * w], [a, h + .55, c + s * w], 0xb9bbb5, [0, -1, 0]); addBox(b, a, e, h + .5, h + .82, c + s * w - .1, c + s * w + .1, 0xc6cac7, 0, { bottom: true }); }
      for (let k = 0; k <= n; k++) { const x = a + (e - a) * k / n; if (k % 2 === 0) { block(b, x, y, c, .35, 4.7, .35, WHITE); for (const s of [-1, 1]) addStrut(d, [x, h - .9, c], [x, h + .35, c + s * 3.6], .1, WHITE); } for (const s of [-1, 1]) d.pushQuad(0, [x - .08, h + .03, c], [x + .08, h + .03, c], [x + .08, h + .79, c + s * w], [x - .08, h + .79, c + s * w], 0x9aa8a9, [0, 1, 0]); }
      for (let x = a + 7; x < e - 4; x += 14) addBox(b, x - 3, x + 3, h - .1, h - .02, c - .12, c + .12, 0xd9d3c0, GLOW, { bottom: true }); } }
  // Long sides.
  for (const s of [-1, 1]) {
    const F = both(L, { z: s * WALL, ry: s > 0 ? 0 : Math.PI }), k0 = s > 0 ? 1 : -1, C = k0 * HC;
    addBox(F.b, -U, U, 7.4, 8.8, -.3, .75, 0xcac9c3, 0, { bottom: true });
    // Outside the hall: parapet, posts and the white edge roof on open piers.
    for (const [a, e] of [[-U, C - HU], [C + HU, U]]) { const n = Math.round((e - a) / 12);
      F.b.pushQuad(0, [a, 8.8, .3], [e, 8.8, .3], [e, 11.4, .3], [a, 11.4, .3], 0xbcbfba, [0, 0, 1]); F.b.pushQuad(0, [a, 8.8, 0], [e, 8.8, 0], [e, 11.4, 0], [a, 11.4, 0], 0xb0b3ae, [0, 0, -1]); addBox(F.b, a, e, 11.4, 11.6, -.1, .4, WHITE);
      F.b.pushQuad(GLASS, [a, 11.6, .15], [e, 11.6, .15], [e, 16.9, .15], [a, 16.9, .15], 0x82949a, [0, 0, 1]);
      addBox(F.b, a, e, 17.5, 17.8, -5, 1.6, 0xd6d7d3, 0, { bottom: true }); addBox(F.b, a, e, 17.05, 17.5, 1.1, 1.45, 0xbfc2be, 0, { bottom: true });
      for (let i = 0; i <= n; i++) { const x = a + .4 + (e - a - .8) * i / n; block(F.b, x, -5, -.6, 1.7, 12.4, 2.6, 0xa9a69d); addBox(F.b, x - .16, x + .16, 8.8, 17.5, .1, .55, WHITE); addStrut(F.d, [x, 15.6, .1], [x, 17.5, -3.6], .1, WHITE); if (i < n) for (let q = 1; q < 4; q++) addBox(F.d, x + 3 * q - .05, x + 3 * q + .05, 11.6, 16.9, .1, .3, STEEL); } }
    // Glazed concourse and platform screen of the hall.
    addBox(F.b, C - HU, C + HU, base(WALL) - 2.1, base(WALL) - 1.3, -.3, .6, WHITE, 0, { bottom: true });
    const top = base(WALL) - 2.1;
    for (let i = 0; i < N; i++) {
      const x0 = C - HU + i * bay + .5, x1 = x0 + bay - 1, w = x1 - x0, gate = i === 4 || i === 5;
      F.b.pushQuad(GLASS, [x0, 10.3, 0], [x1, 10.3, 0], [x1, top, 0], [x0, top, 0], i % 2 ? 0x6f858c : 0x677d85, [0, 0, 1]);
      F.b.pushQuad(0, [x0, 8.8, .05], [x1, 8.8, .05], [x1, 10.3, .05], [x0, 10.3, .05], 0xaeb2b0, [0, 0, 1]);
      for (let k = 1; k < 4; k++) addBox(F.b, x0 + w * k / 4 - .09, x0 + w * k / 4 + .09, 8.8, top, 0, .35, STEEL);
      for (const y of [10.2, 12.6, 15]) addBox(y < 11 ? F.b : F.d, x0, x1, y, y + .16, 0, .2, STEEL);
      if (!gate) addBox(F.b, x0, x1, -5, .75, -.2, .35, STONE);
      for (let k = 0; k < 4; k++) { const a = x0 + w * k / 4, e = a + w / 4, lit = (i * 4 + k) % 3 !== 0, y0 = gate ? .1 : .75;
        F.b.pushQuad(lit ? GLOW : GLASS, [a, y0, 0], [e, y0, 0], [e, 5.6, 0], [a, 5.6, 0], lit ? 0x8f9ea0 : 0x5f737b, [0, 0, 1]); addBox(F.b, a - .09, a + .09, y0, 7.4, 0, .28, 0x868d8f);
        F.d.pushQuad(0, [(a + e) / 2 - .06, y0, .08], [(a + e) / 2 + .06, y0, .08], [(a + e) / 2 + .06, 5.5, .08], [(a + e) / 2 - .06, 5.5, .08], 0x868d8f, [0, 0, 1]); F.d.pushQuad(0, [a, 2.7, .1], [e, 2.7, .1], [e, 2.82, .1], [a, 2.82, .1], 0x868d8f, [0, 0, 1]); }
      F.b.pushQuad(0, [x0, 5.6, .06], [x1, 5.6, .06], [x1, 7.4, .06], [x0, 7.4, .06], 0xb7b2a5, [0, 0, 1]); addBox(F.b, x0, x1, 5.5, 5.72, 0, .32, 0x868d8f);
    }
    // Flat door canopy on slim posts, with a blank name board above the doors.
    const w = 17, z = 9;
    addBox(F.b, C - w, C + w, 5.9, 6.4, 0, z, 0xc4c8c5, 0, { bottom: true }); addBox(F.b, C - w - .15, C + w + .15, 6.35, 6.55, -.05, z + .15, 0x8b9697);
    for (const x of [-15, -5, 5, 15]) { tube(F.b, [[C + x, -3, z - 1], [C + x, 5.9, z - 1]], .22, WHITE, { sides: 8 }); addBox(F.d, C + x - .1, C + x + .1, 5.55, 5.9, .3, z - .4, STEEL, 0, { bottom: true }); }
    for (const x of [-10, 0, 10]) addBox(F.b, C + x - 1.6, C + x + 1.6, 5.82, 5.9, 3.5, 3.9, 0xe0dac8, GLOW, { bottom: true });
    addBox(F.b, C - w, C + w, -4, .1, 0, z + 1, 0xaaa69b); addBox(F.b, C - 6, C + 6, 6.75, 8.5, .75, 1, 0x33475a, 0, { bottom: true });
  }
  return W;
}
