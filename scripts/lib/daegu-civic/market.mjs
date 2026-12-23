// Chilseong Market: a corner market hall with open shop fronts, and a covered lane that starts at a gate on the main road.
import { createLeveled, addStrut, tube, surface, lathe, slab, walls, ribbon } from '../leveled-kit.mjs';
import { frame, hash, pane, parapet, write, GLASS, GLOW } from './kit.mjs';

// Metres from the model origin. The hall ring and the lane come from the map.
export const HALL = [[-4.6, -2.9], [11.7, -.3], [7.7, 24.9], [-8.6, 22.3]];
export const LANE = { o: [-10, -14], dir: [49, 24] };
const FRUIT = [0xb5423a, 0xc98a3a, 0x7f9a4c, 0xd0b45a, 0x8a4a5a, 0xc56a4a, 0x5f7f4a, 0xd6d0c0];

export function build() {
  const L = createLeveled({ seed: 7, flat: true, emissive: [1, .84, .56] }), { b, d } = L;
  const C = { tile: 0xc6bfae, tileD: 0xa79f8e, base: 0x8c867b, steel: 0xb4babb, dark: 0x4d5457, white: 0xd3d0c7, poly: 0xb5c6ca, polyB: 0x8fb0bd, blue: 0x3f6b8c, red: 0xa9483d, yel: 0xc79c47, green: 0x4e7d5e };
  const SIGN = [C.red, C.blue, C.white, C.green, C.yel, 0x6a5a7c, C.blue, C.white];
  // The lane climbs about 1.2 m to its far end; the roof stays level.
  const F = frame(LANE.dir, ...LANE.o, (t, y) => (y < 3.2 ? y + Math.max(0, t - 18) * .036 : y)), H = 8.6;
  const stand = (e, s0, s1, o, k) => { // sloped fruit stand on legs in front of a shop
    b.pushQuad(0, e.p(s0, .62, o + 1.15), e.p(s1, .62, o + 1.15), e.p(s1, 1.05, o), e.p(s0, 1.05, o), 0x9b7a55); e.quad(b, s0, s1, 0, .62, o + 1.1, [0x8a6b4a, 0x6f8a90, 0x9b7a55][k % 3]);
    for (const s of [s0, s1]) b.pushQuad(0, e.p(s, 0, o), e.p(s, 1.05, o), e.p(s, .62, o + 1.12), e.p(s, 0, o + 1.12), 0x846648);
    const n = Math.max(2, Math.round((s1 - s0) / .72)), w = (s1 - s0) / n;
    for (let i = 0; i < n; i++) { const hex = FRUIT[Math.floor(hash(k, i, 3) * 8)], a = s0 + i * w + .05, c = a + w - .1;
      b.pushQuad(0, e.p(a, .76, o + 1.08), e.p(c, .76, o + 1.08), e.p(c, 1.15, o + .08), e.p(a, 1.15, o + .08), hex);
      e.quad(b, a, c, .62, .76, o + 1.09, 0xb99a6c);
      for (let q = 0; q < 6; q++) { const x = a + (.17 + .33 * (q % 3)) * (c - a), v = .25 + .45 * (q >> 1 & 1) + (q > 3 ? .3 : 0), z = o + 1.05 - v * .95, y = .77 + v * .37, r = .115; const p = (i2, y2) => e.p(x + Math.cos(i2) * r, y2, z + Math.sin(i2) * r);
        for (let m = 0; m < 4; m++) d.pushTri(0, p(m * 1.571, y), p((m + 1) * 1.571, y), e.p(x, y + .15, z), hex); } }
  };
  const shop = (e, s0, s1, k, { deep = -1.8, aw = true } = {}) => {
    const a = s0 + .18, c = s1 - .18, p = e.p;
    e.quad(b, s0, a, -2.5, 3.2, 0, C.tileD); e.quad(b, c, s1, -2.5, 3.2, 0, C.tileD); e.quad(b, a, c, -2.5, .06, 0, C.base);
    if (k % 7 === 5) { e.quad(b, a, c, .06, 3.2, -.12, 0x9aa1a1); for (let y = .3; y < 2.9; y += .28) e.quad(d, a, c, y, y + .05, -.1, 0x7c8484); }
    else {
      e.quad(b, a, c, .06, 3.2, deep, 0xa79c88); b.pushQuad(0, p(a, .06, 0), p(c, .06, 0), p(c, .06, deep), p(a, .06, deep), 0x86827a, [0, 1, 0]);
      b.pushQuad(0, p(a, 3.2, 0), p(c, 3.2, 0), p(c, 3.2, deep), p(a, 3.2, deep), 0xbdb6a8, [0, -1, 0]);
      for (const s of [a, c]) b.pushQuad(0, p(s, .06, deep), p(s, 3.2, deep), p(s, 3.2, 0), p(s, .06, 0), 0x9d937f);
      e.quad(b, a + .5, c - .5, 2.55, 2.68, deep + .12, 0xffe6bd, GLOW);
      e.bar(b, a + .3, c - .3, .06, 1.75, deep + .02, deep + .5, [0xc3c8c8, 0x7f8f95, 0xa8895f][k % 3]);
      for (let y = 0; y < 3; y++) for (let q = 0; q < 6; q++) { const w = (c - a - .8) / 6; e.quad(d, a + .4 + q * w, a + .4 + (q + .85) * w, .25 + y * .5, .6 + y * .5, deep + .53, FRUIT[Math.floor(hash(k, q, y) * 8)]); }
      stand(e, a + .1, c - .75, .12, k);
    }
    e.bar(b, s0 + .06, s1 - .06, 3.2, 4.02, 0, .24, SIGN[(k * 3 + 1) % 8]);
    e.quad(d, s0 + .4, s1 - .4, 3.36, 3.86, .26, k % 2 ? 0xcfc8b6 : 0x59636a); e.quad(d, s0 + .7, s1 - 1.5, 3.52, 3.7, .275, k % 2 ? 0x5a4a40 : 0xcfc8b6);
    if (aw) { const hex = [C.green, C.blue, 0xb8b2a2, C.red][k % 4]; for (let i = 0; i < 4; i++) { const w = (s1 - s0 - .2) / 4, x = s0 + .1 + i * w; b.pushQuad(0, p(x, 3.05, .1), p(x + w, 3.05, .1), p(x + w, 2.55, 1.7), p(x, 2.55, 1.7), i % 2 ? C.white : hex); d.pushQuad(0, p(x, 2.55, 1.7), p(x + w, 2.55, 1.7), p(x + w, 2.33, 1.7), p(x, 2.33, 1.7), i % 2 ? C.white : hex); }
      for (const s of [s0 + .15, s1 - .15]) ribbon(d, [p(s, 3, .1), p(s, 2.55, 1.68)], .05, C.dark); }
  };
  // Market hall on the corner.
  walls(HALL, (e, i) => {
    const n = i % 2 ? 6 : 4, w = e.len / n;
    for (let k = 0; k < n; k++) {
      const s = k * w; shop(e, s, s + w, k + i * 5);
      e.quad(b, s, s + w, 3.2, H, 0, C.tile); const lit = hash(i, k) < .22;
      pane(L, e, s + .45, s + w - .45, 5.1, 6.9, { cols: 4, rows: 1, lit, frame: 0xbfc3c2, glass: 0x4d5f69 });
      e.quad(d, s + .06, s + .3, 4.1, H - .1, .02, C.tileD);
      if ((k + i) % 2 === 0) { e.bar(b, s + w - 1.5, s + w - .6, 4.2, 4.85, .05, .42, 0xc8cac6); e.quad(d, s + w - 1.4, s + w - .95, 4.28, 4.77, .43, 0x7b8385); }
    }
    e.bar(b, 0, e.len, 7.35, 7.6, 0, .14, C.tileD); e.bar(d, 0, e.len, 4.9, 5, 0, .1, C.tileD);
    for (let y = 7.75; y < H + .6; y += .22) e.quad(d, 0, e.len, y, y + .025, .012, C.tileD);
    tube(d, [e.p(.35, 4.1, .1), e.p(.35, H, .1)], .06, 0x8d9291, { sides: 4 });
  });
  parapet(b, HALL, H, .8, C.tile, { top: 0x5a8fbb, cap: C.tileD });
  const R = frame([16.3, 2.6], 1.55, 11); // axis of the hall
  R.box(b, 2.5, 6.8, H, H + 2.7, 5.5, 10.6, C.tile); R.box(b, 2.2, 7.1, H + 2.7, H + 2.95, 5.2, 10.9, C.tileD, 0, ''); R.box(d, 2.44, 2.5, H + .1, H + 2, 7, 8, C.blue);
  for (const [v, h] of [[-6, C.blue], [-8.8, C.yel]]) { const [x, z] = R.T(4.6, v); lathe(b, x, z, [[1.05, H + .5], [1.05, H + 2.1], [.25, H + 2.5]], h, { sides: 10 }); R.box(b, 3.6, 5.6, H, H + .5, v - 1, v + 1, C.base); }
  for (let k = 0; k < 4; k++) { R.box(b, -1 + k * 1.3, -.1 + k * 1.3, H, H + .95, 1, 1.5, 0xc4c7c4); R.box(d, -.9 + k * 1.3, -.35 + k * 1.3, H + .15, H + .8, 1.5, 1.52, 0x6f787b, 0, 'btnew'); }
  // Roof sign toward the main road: frame, dark panels, market name.
  { const u = -7.6, z0 = -7.6, z1 = 7.6, e = R.E([u, z0], [u, z1], -1); R.box(b, u - .1, u + .15, H + 1.2, H + 3.9, z0, z1, 0x35505e, 0, ''); R.box(b, u - .16, u + .2, H + 3.9, H + 4.05, z0 - .1, z1 + .1, C.yel, 0, '');
    write(b, e, '칠성시장', { s: 1.75, y: H + 1.55, size: 2, gap: .4, o: .13, hex: 0xf0e6cc });
    for (const v of [z0 + .6, -2.6, 2.6, z1 - .6]) { addStrut(b, R.P(u, H, v), R.P(u, H + 3.9, v), .07, C.steel); addStrut(b, R.P(u + .1, H + 3.4, v), R.P(u + 2.3, H, v), .05, C.steel); } }
  // Covered lane: steel arches, translucent vault with an open ridge.
  const V0 = -2.2, V1 = 2.4, mid = .1, half = 2.5, T0 = 9, T1 = 51, BAY = 6, vault = (a, up = 0) => [mid - Math.cos(a) * (half + up), 5.5 + Math.sin(a) * (1.9 + up)];
  for (let t = T0; t < T1; t += BAY) {
    for (const [a0, a1] of [[0, 1.35], [1.8, Math.PI]]) surface(b, (x, v) => { const [s, y] = vault(a0 + (a1 - a0) * (1 - v), .1); return F.P(t + x * BAY, y, s); }, 1, 4, (x, v) => (v > .3 && v < .8 ? C.poly : C.polyB));
    for (const o of [-1, 1]) F.quad(b, [t, 7.5, mid + o * .85], [t + BAY, 7.5, mid + o * .85], [t + BAY, 8.05, mid], [t, 8.05, mid], C.white, 0, [0, 1, o * .4]);
    for (const a of [.5, 1, 2.15, 2.65]) { const [s, y] = vault(a); ribbon(d, [F.P(t, y, s), F.P(t + BAY, y, s)], .07, C.steel); }
    F.box(b, t + 2.4, t + 3.6, 5.05, 5.17, mid - .1, mid + .1, 0xffe6bd, GLOW, ''); for (const x of [2.5, 3.5]) ribbon(d, [F.P(t + x, 5.17, mid), F.P(t + x, 7.3, mid)], .03, C.dark, { across: F.N(1, 0, 0) });
    // Hanging shop boards, both faces blank.
    for (const s of [V0 + .75, V1 - .75]) { F.box(b, t + 4.4, t + 4.55, 3.6, 4.5, s - .55, s + .55, SIGN[Math.floor(hash(t, s) * 8)], 0, ''); F.quad(d, [t + 4.39, 3.8, s - .4], [t + 4.39, 3.8, s + .4], [t + 4.39, 4.3, s + .4], [t + 4.39, 4.3, s - .4], 0xd2ccbc); }
  }
  for (let t = T0; t <= T1; t += BAY) { tube(b, Array.from({ length: 8 }, (_, i) => { const [s, y] = vault(i / 7 * Math.PI); return F.P(t, y, s); }), .09, C.steel, { sides: 4 }); addStrut(b, F.P(t, 5.45, V0), F.P(t, 5.45, V1), .04, C.steel);
    for (const s of [V0, V1]) { addStrut(b, F.P(t, -2.5, s), F.P(t, 5.5, s), .1, C.steel); F.box(b, t - .2, t + .2, -2.5, .5, s - .2, s + .2, C.base); F.box(d, t - .13, t + .13, 2.6, 3, s - .13, s + .13, C.blue); } }
  for (const s of [V0, V1]) { ribbon(b, [F.P(T0 - .2, 5.4, s), F.P(T1 + .2, 5.4, s)], .3, C.white); ribbon(d, [F.P(T0, 4.9, s), F.P(T1, 4.9, s)], .04, C.dark); }
  // Stands along both sides of the lane past the hall.
  for (let k = 0; k < 5; k++) { const t = 14.6 + k * 7.2; const g = u => ({ ...u, p: (x, y, o) => u.p(x, y + Math.max(0, t - 17) * .036, o) }), G = u => { const v = g(u); v.quad = (B, s0, s1, y0, y1, o, h, bk = 0) => B.pushQuad(bk, v.p(s0, y0, o), v.p(s0, y1, o), v.p(s1, y1, o), v.p(s1, y0, o), h); return v; };
    stand(G(F.E([t, V0], [t + 3, V0], -1)), 0, 3, .02, k + 40); if (k > 1) stand(G(F.E([t + 3.4, V1], [t + 6.4, V1], 1)), 0, 3, .02, k + 50); }
  // Gate on the main road: clad posts, curved board, name, seven round lamps set like the Dipper.
  const G0 = -2.5, G1 = 7, top = s => 7.6 + Math.sin(Math.PI * (s - G0) / (G1 - G0)) * 1.1;
  for (const s of [G0, G1]) { F.box(b, .1, .9, -2.5, 1, s - .4, s + .4, C.base); F.box(b, .2, .8, 1, 8, s - .3, s + .3, C.blue); F.box(b, .1, .9, 8, 8.2, s - .4, s + .4, C.white, 0, ''); for (let y = 1.6; y < 5.6; y += .8) F.box(d, .17, .83, y, y + .08, s - .33, s + .33, C.steel, 0, 'tb'); }
  { const N = 10, sv = i => G0 + .3 + (G1 - G0 - .6) * i / N; for (let i = 0; i < N; i++) { const a = sv(i), c = sv(i + 1); for (const [x, n] of [[.25, -1], [.75, 1]]) F.quad(b, [x, 5.6, a], [x, top(a), a], [x, top(c), c], [x, 5.6, c], 0x35505e, 0, [n, 0, 0]); F.quad(b, [.1, top(a), a], [.9, top(a), a], [.9, top(c), c], [.1, top(c), c], C.yel, 0, [0, 1, 0]); F.quad(b, [.1, top(a) - .22, a], [.1, top(a), a], [.1, top(c), c], [.1, top(c) - .22, c], C.yel, 0, [-1, 0, 0]); F.quad(d, [.9, top(a) - .22, a], [.9, top(a), a], [.9, top(c), c], [.9, top(c) - .22, c], C.yel, 0, [1, 0, 0]); }
    F.box(b, .12, .88, 5.4, 5.62, G0 + .3, G1 - .3, C.white, 0, '');
    write(b, F.E([.25, G0], [.25, G1], -1), '칠성시장', { s: 1.55, y: 5.95, size: 1.32, gap: .32, o: .05, hex: 0xf0e6cc });
    write(b, F.E([.75, G1], [.75, G0], -1), '칠성시장', { s: 1.55, y: 5.95, size: 1.32, gap: .32, o: .05, hex: 0xf0e6cc });
    const star = [[.4, 9.5], [1.5, 10], [2.6, 9.9], [3.6, 9.5], [3.9, 8.9], [5.3, 8.85], [5.5, 9.65]].map(([s, y]) => [s, y]);
    for (const [s, y] of star) { const [x, z] = F.T(.5, s - .2); lathe(b, x, z, [[.02, y - .24], [.22, y - .1], [.22, y + .1], [.02, y + .24]], 0xf5e8c4, { sides: 6, bucket: GLOW, hard: true }); }
    ribbon(b, [...star, star[3]].map(([s, y]) => F.P(.5, y, s - .2)), .08, C.steel); for (const [s, y] of star) ribbon(b, [F.P(.5, top(s - .2), s - .2), F.P(.5, y - .2, s - .2)], .07, C.steel, { across: F.N(0, 0, 1) }); }
  // Parasol sellers in the open mouth of the lane.
  for (const [k, t, s] of [[0, 3.6, 5.4], [1, 6.8, 4.9], [2, 4, .4]]) { const [x, z] = F.T(t, s), hex = [C.red, C.yel, C.blue][k]; addStrut(b, [x, 0, z], [x, 2.75, z], .03, C.white);
    for (let i = 0; i < 8; i++) { const p = j => [x + Math.cos(j * .7854) * 1.35, 2.15, z + Math.sin(j * .7854) * 1.35]; b.pushTri(0, p(i), p(i + 1), [x, 2.75, z], i % 2 ? C.white : hex); }
    stand(F.E([t - .8, s + .1], [t + .8, s + .1], -1), 0, 1.6, .1, k + 60); const [sx, sz] = F.T(t + .3, s - .6); lathe(d, sx, sz, [[.18, 0], [.2, .34], [0, .36]], C.blue, { sides: 6 }); }
  // Fruit boxes piled at the hall corners and a hand cart.
  for (let i = 0; i < 9; i++) { const a = -9.3 - (i % 3) * .06, z = 24 + (i % 3) * .05; const [x, y] = [a + Math.floor(i / 3) * .62, (i % 3) * .34]; const K = frame([1, .15], x, z + .6); K.box(b, 0, .56, y, y + .31, 0, .42, i % 2 ? 0xb99a6c : 0xc7b189); }
  { const K = frame(LANE.dir, ...F.T(7.5, 2.6)); K.box(b, 0, 1.5, .45, .52, 0, .8, C.steel, 0, ''); for (const u of [.25, 1.25]) for (const v of [.05, .75]) { K.box(d, u - .13, u + .13, 0, .26, v - .03, v + .03, C.dark, 0, ''); K.box(d, u - .02, u + .02, .26, .45, v - .02, v + .02, C.dark, 0, ''); } K.box(b, .1, .75, .52, .95, .08, .7, 0xb99a6c); K.box(b, .8, 1.4, .52, .8, .1, .65, C.green); for (const v of [.05, .75]) ribbon(d, [K.P(0, .5, v), K.P(-.2, 1.1, v)], .05, C.dark); }
  L.coll = [{ pts: HALL, h: 9.4 }, F.at(.1, .9, G0 - .4, G0 + .4, 8), F.at(.1, .9, G1 - .4, G1 + .4, 8), F.at(2.8, 4.8, -.9, .4, 1.1)];
  for (let k = 0; k < 5; k++) { const t = 14.6 + k * 7.2; L.coll.push(F.at(t, t + 3, V0, V0 + 1.15, 1.1)); if (k > 1) L.coll.push(F.at(t + 3.4, t + 6.4, V1 - 1.15, V1, 1.1)); }
  L.site = [[-10.9, -16.7], [-9, -17.5], ...[[14, -2.5], [51.5, -2.5], [51.5, 2.7], [25, 2.7]].map(p => F.T(...p)), HALL[1], HALL[2], HALL[3], [-13, -7.5]];
  return L;
}
