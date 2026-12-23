// Tea slope and viewing deck of the Boseong green tea garden. Published
// descriptions give stepped tea rows on a hillside, a central stair up to a
// viewing deck and tall cedars planted as a windbreak. Row count, deck size,
// stair, tree positions and heights are estimated. The rows follow the measured
// slope of the site, so the model sits on the live terrain.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, finishModel, jitter, shade, startModel, hexToLinear } from './lib/honam-kit.mjs';

const b = startModel(1939, [.6, .46, .26]), id = 'tea-boseong-green-tea', G = 1.5;
const mix = (a, c, t) => a + (c - a) * t;
// Terrain height around the pivot, sampled every 12 m in model axes (x, z from -24 to 24).
const DEM = [[6.6, 5.6, 4.9, 4.6, 4.1], [4.1, 3, 2.1, 1.7, 1.5], [2.5, .9, 0, -.3, -.3], [1.6, 0, -.6, -.8, -.8], [.7, -.5, -.8, -.8, -1]];
const ground = (x, z) => {
  const u = Math.min(3.999, Math.max(0, x / 12 + 2)), v = Math.min(3.999, Math.max(0, z / 12 + 2)), i = u | 0, j = v | 0;
  return G + mix(mix(DEM[j][i], DEM[j][i + 1], u - i), mix(DEM[j + 1][i], DEM[j + 1][i + 1], u - i), v - j);
};
const low = y => Math.max(0, y);
const mesh = (pos, col, idx) => {   // smooth shaded patch
  const n = pos.map(() => [0, 0, 0]);
  for (let t = 0; t < idx.length; t += 3) {
    const [p, q, r] = [0, 1, 2].map(k => pos[idx[t + k]]), u = q.map((v, k) => v - p[k]), w = r.map((v, k) => v - p[k]);
    const c = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    for (let k = 0; k < 3; k++) for (let e = 0; e < 3; e++) n[idx[t + k]][e] += c[e];
  }
  b.pushIndexedMesh(0, pos, n, col.map(hexToLinear), idx);
};

// Rows: each one is a clipped hedge on its own narrow terrace.
const PITCH = 1.82, ROWS = 15, FRONT = 13.6, STAIR = 1.55;
const line = (k, x) => FRONT - k * PITCH - .1 * x - x * x / 62 + .45 * Math.sin(x * .21 + k * .12);
const level = (k, x) => ground(x, line(k, x)) + .24;
const deck = { x0: -5.2, x1: 5.2, z0: -18.2, z1: -10.6, y: 5.5 };
const blocked = (k, x) => { const z = line(k, x); return Math.abs(x) < deck.x1 + .5 && z < deck.z1 + 1.1; };
const soil = 0x75614a, grass = 0x5d6a3c, leafLow = 0x2c4424, leafMid = 0x47672f, leafTop = 0x7a9444;
const prof = [[.56, 0, leafLow], [.62, .42, leafMid], [.32, .78, leafTop], [-.32, .8, leafTop], [-.62, .42, leafMid], [-.56, 0, leafLow]];
for (let k = 0; k < ROWS; k++) for (const s of BOTH) {
  let end = 20.6 - .9 * Math.abs(Math.sin(k * 1.7 + s));
  while (Math.hypot(end, line(k, s * end)) > 23.2) end -= .3;
  let start = STAIR;
  while (blocked(k, s * start) && start < end) start += .2;
  if (end - start < 3) continue;
  const n = Math.max(3, Math.round((end - start) / 1.9)), at = i => s * mix(start, end, i / n);
  // Terrace surface and the bank down to the row in front.
  for (let i = 0; i < n; i++) {
    const [p, q] = s > 0 ? [at(i), at(i + 1)] : [at(i + 1), at(i)], tone = jitter(b, soil, .1);
    const P = (x, d, y) => [x, y ?? level(k, x), line(k, x) + d], w = PITCH / 2;
    addQuad(b, P(p, w), P(q, w), P(q, -w), P(p, -w), tone);
    const foot = x => k ? level(k - 1, x) - .05 : low(level(0, x) - 1);
    addQuad(b, P(p, w + .06, Math.min(foot(p), level(k, p) - .02)), P(q, w + .06, Math.min(foot(q), level(k, q) - .02)), P(q, w), P(p, w), jitter(b, grass, .14));
  }
  for (const e of [start, end]) {   // side of the terrace, buried
    const x = s * e, y = level(k, x), z = line(k, x), w = PITCH / 2;
    addQuad(b, [x, low(y - 1.1), z + w], [x, low(y - 1.1), z - w], [x, y, z - w], [x, y, z + w], grass);
  }
  const pos = [], col = [], idx = [], m = prof.length;
  for (let i = 0; i <= n; i++) {
    const tip = i === 0 || i === n, x = at(i) + (i ? -s * (i === n ? .1 : 0) : s * .12);
    prof.forEach(([d, h, c], j) => {
      const r = 1 + (b.rng() - .5) * .17, z = line(k, x) + d * r * (tip ? .82 : 1);
      pos.push([x, level(k, x) + h * (tip ? .8 : r), z]); col.push(jitter(b, c, .24));
    });
    if (i) for (let j = 0; j + 1 < m; j++) {
      const a = (i - 1) * m + j, c = i * m + j;
      idx.push(...(s > 0 ? [a, c, c + 1, a, c + 1, a + 1] : [a, c + 1, c, a, a + 1, c + 1]));
    }
  }
  mesh(pos, col, idx);
  for (const [o, f] of [[0, -s], [n * m, s]]) for (let j = 1; j + 1 < m; j++) {
    const q = [pos[o], pos[o + j], pos[o + j + 1]]; b.pushTri(0, ...(f > 0 ? q : q.reverse()), jitter(b, leafMid, .1), [f, .3, 0]);
  }
}
// Leaf sprays over the clipped rows, denser beside the stair, so they read as bushes.
for (let i = 0; i < 1900; i++) {
  const k = Math.floor(b.rng() * ROWS), s = b.rng() < .5 ? -1 : 1, x = s * (STAIR + .25 + b.rng() ** 1.35 * 18.6), z0 = line(k, x);
  if (blocked(k, x - s * .9) || Math.hypot(x, z0) > 22.4) continue;
  const v = b.rng() * 2 - .75, t = Math.min(1, Math.abs(v)), d = v < 0 ? v * .5 : v * .62, y = level(k, x) + mix(.8, .28, Math.max(0, t - .4) / .6), z = z0 + d;
  const r = .15 + b.rng() * .15, a = b.rng() * 3.14, c = jitter(b, t > .75 ? 0x4d7030 : b.rng() < .35 ? 0x9bb05c : 0x7f9a48, .2), dx = Math.cos(a) * r, dz = Math.sin(a) * r;
  const lean = t > .5 ? Math.sign(v) * .1 : 0;
  b.pushQuad(0, [x - dz * .55, y + .07, z + dx * .55 + lean], [x + dx, y + .02, z + dz + lean], [x + dz * .55, y + .05, z - dx * .55 + lean], [x - dx, y, z - dz + lean], c, [(b.rng() - .5) * .7, 1, lean * 6 + (b.rng() - .5) * .7]);
}

// Central stair: sleeper steps in the slope, then a timber flight to the deck.
const wood = 0x8a6a4a, dark = 0x5c4632, sz0 = 15.2, sz1 = deck.z1, N = 58;
const climb = z => { const t = Math.min(1, Math.max(0, (0 - z) / -sz1)); return Math.max(ground(0, z) + .36, mix(ground(0, 0) + .36, deck.y, t)); };
for (let i = 0; i < N; i++) {
  const z = mix(sz0, sz1, i / N), e = mix(sz0, sz1, (i + 1) / N), y = climb((z + e) / 2);
  addBox(b, -1.3, 1.3, low(y - 1.3), y, e - .02, z, jitter(b, wood, .1));
  addQuad(b, [-1.3, y + .006, z], [1.3, y + .006, z], [1.3, y + .006, z - .07], [-1.3, y + .006, z - .07], dark);
}
for (const s of BOTH) {
  const pts = [];
  for (let i = 0; i <= 13; i++) { const z = mix(sz0 - .2, sz1 + .2, i / 13); pts.push([s * 1.32, climb(z), z]); }
  pts.forEach(([x, y, z], i) => {
    addStrut(b, [x, low(y - .7), z], [x, y + 1.02, z], .075, wood);
    addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.02, y1: y + 1.09, r0: .1, r1: .06, sides: 6, hex: dark });
    if (i % 3 === 1) addBox(b, x - .09, x + .09, y + .72, y + .88, z - .09, z + .09, 0xe6cf9a, GLOW);
    if (i) for (const h of [.5, .92]) {   // sagging rope
      const [, y0, z0] = pts[i - 1], M = [x, (y + y0) / 2 + h - .09, (z + z0) / 2];
      addStrut(b, [x, y0 + h, z0], M, .024, 0xb09a72); addStrut(b, M, [x, y + h, z], .024, 0xb09a72);
    }
  });
}

// Viewing deck on braced timber posts, open towards the valley.
const { x0, x1, z0, z1, y: D } = deck;
for (let i = 0; i < 30; i++) { const x = mix(x0, x1, i / 30); addBox(b, x + .012, x + (x1 - x0) / 30 - .012, D - .07, D, z0, z1, jitter(b, 0x937252, .13), 0, { bottom: true }); }
for (const z of [z0 + .12, (z0 + z1) / 2, z1 - .12]) addBox(b, x0, x1, D - .42, D - .07, z - .1, z + .1, dark, 0, { bottom: true });
for (let i = 0; i < 5; i++) {
  const x = mix(x0 + .2, x1 - .2, i / 4);
  addBox(b, x - .08, x + .08, D - .3, D - .07, z0, z1, wood, 0, { bottom: true });
  for (const z of [z0 + .3, (z0 + z1) / 2, z1 - .2]) {
    const g = ground(x, z);
    addBox(b, x - .13, x + .13, low(g - .8), D - .42, z - .13, z + .13, dark);
    if (D - .7 > g + .2) addBox(b, x - .24, x + .24, low(g - .6), g + .16, z - .24, z + .24, 0x9b958a);
  }
  if (i) { const a = mix(x0 + .2, x1 - .2, (i - 1) / 4), g = ground(a, z1); addStrut(b, [a, g + .3, z1 - .2], [x, D - .45, z1 - .2], .05, wood); }
}
addBox(b, x0 - .04, x1 + .04, D - .34, D + .03, z1, z1 + .06, wood); addBox(b, x0 - .06, x0, D - .34, D + .03, z0, z1, wood); addBox(b, x1, x1 + .06, D - .34, D + .03, z0, z1, wood);
const rail = (p, q) => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(l / 1.45), at = t => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
  const alongX = Math.abs(q[0] - p[0]) > .1, S = (t0, t1, a, c, w, hex) => {
    const [ax, az] = at(t0), [cx, cz] = at(t1), X = [Math.min(ax, cx), Math.max(ax, cx)], Z = [Math.min(az, cz), Math.max(az, cz)];
    addBox(b, X[0] - (alongX ? 0 : w), X[1] + (alongX ? 0 : w), a, c, Z[0] - (alongX ? w : 0), Z[1] + (alongX ? w : 0), hex, 0, { bottom: true });
  };
  S(0, 1, D + 1.1, D + 1.17, .09, 0x9b7a58); S(0, 1, D + .14, D + .21, .035, wood);
  for (let i = 0; i <= n; i++) { const [x, z] = at(i / n); addBox(b, x - .06, x + .06, D, D + 1.1, z - .06, z + .06, wood); }
  const v = Math.round(l / .19);
  for (let i = 1; i < v; i++) { const [x, z] = at(i / v), w = .018; addQuad(b, ...(alongX ? [[x - w, D + .2, z], [x + w, D + .2, z], [x + w, D + 1.1, z], [x - w, D + 1.1, z]] : [[x, D + .2, z - w], [x, D + .2, z + w], [x, D + 1.1, z + w], [x, D + 1.1, z - w]]), 0x7b5e42); }
};
rail([x0 + .08, z1 - .08], [-1.4, z1 - .08]); rail([1.4, z1 - .08], [x1 - .08, z1 - .08]);
rail([x0 + .08, z0 + .08], [x0 + .08, z1 - .08]); rail([x1 - .08, z0 + .08], [x1 - .08, z1 - .08]);
rail([x0 + .08, z0 + .08], [-1.6, z0 + .08]); rail([1.6, z0 + .08], [x1 - .08, z0 + .08]);
for (const s of BOTH) {   // benches, and a tilted view panel with no lettering
  const x = s * 3.2;
  for (let i = 0; i < 4; i++) addBox(b, x - 1.1, x + 1.1, D + .42, D + .47, -15.5 + i * .13, -15.4 + i * .13, jitter(b, 0xa07e5a, .1), 0, { bottom: true });
  for (const k of BOTH) addBox(b, x + k * .85 - .05, x + k * .85 + .05, D, D + .42, -15.48, -15.02, 0x4b4d4c);
  addQuad(b, [x - .7, D + 1.02, z1 - .75], [x + .7, D + 1.02, z1 - .75], [x + .7, D + 1.3, z1 - .28], [x - .7, D + 1.3, z1 - .28], 0x6f8272);
  for (const k of BOTH) addStrut(b, [x + k * .5, D, z1 - .5], [x + k * .5, D + 1.14, z1 - .5], .035, 0x4b4d4c);
}
for (const x of [x0 + .5, x1 - .5]) for (const z of [z0 + .5, z1 - .5]) addPolyFrustum(b, { cx: x, cz: z, y0: D, y1: D + .34, r0: .07, r1: .07, sides: 6, hex: 0xe6cf9a, bucket: GLOW });

// Cedar windbreak: straight trunks, dense narrow crowns of drooping sprays.
function cedar(x, z, h, R) {
  const g = ground(x, z), base = g + h * .17, bark = 0x6b4a37, H = g + h;
  addPolyFrustum(b, { cx: x, cz: z, y0: low(g - .8), y1: g + .7, r0: .46, r1: .3, sides: 7, hex: shade(bark, .8), capTop: false });
  addPolyFrustum(b, { cx: x, cz: z, y0: g + .7, y1: H - h * .3, r0: .3, r1: .16, sides: 7, hex: bark, altHex: shade(bark, .82), capTop: false });
  const rad = t => R * Math.min(1, .62 + t * 2.4) * (1 - t) ** .72;
  for (let i = 0; i < 4; i++) { const t = i / 4, u = (i + 1) / 4; addPolyFrustum(b, { cx: x, cz: z, y0: mix(base, H, t) + .3, y1: mix(base, H, u), r0: rad(t) * .7, r1: Math.max(.03, rad(u) * .62), sides: 7, hex: 0x2a4329, altHex: 0x34502f, capTop: false, capBot: i === 0 }); }
  const L = 15; let a = b.rng() * 6;
  for (let j = 0; j < L; j++) {
    const t = j / L, y = mix(base, H - .5, t), n = Math.max(4, Math.round(8 * (1 - t * .55)));
    for (let i = 0; i < n; i++) {
      a += 2.399; const r = rad(t) * (.78 + b.rng() * .42), w = (.42 + r * .24) * (.7 + b.rng() * .5), c = Math.cos(a), s = Math.sin(a), g0 = .62 + b.rng() * .5, jy = (b.rng() - .5) * .5;
      const P = (d, e, up) => [x + c * d - s * e, y + up + jy, z + s * d + c * e];
      const v = [P(r * .3, 0, .55), P(r * .72, w, -.12), P(r * .78, 0, .3), P(r * .72, -w, -.12), P(r * 1.04, 0, -.5 - r * .12)];
      const N = [c * .55, .75, s * .55];
      b.pushIndexedMesh(0, v, v.map((_, k) => k === 1 ? [N[0] - s * .4, .6, N[2] + c * .4] : k === 3 ? [N[0] + s * .4, .6, N[2] - c * .4] : N),
        [0x2f4a29, 0x4c6b38, 0x587740, 0x4c6b38, 0x74904f].map(q => shade(q, g0)), [0, 1, 2, 0, 2, 3, 1, 4, 2, 2, 4, 3]);
    }
  }
}
for (const [x, z, h, R] of [[-18.3, -13.4, 15.6, 2.1], [-14.2, -17.2, 17.2, 2.2], [-20.9, -8.6, 14.2, 2], [-9.4, -20.4, 16.2, 2.1], [9.2, -20.2, 16.8, 2.1], [13.8, -17.6, 15.4, 2.1], [17.9, -13.6, 14.6, 2], [20.8, -8.8, 13.4, 1.9]]) cedar(x, z, h, R);
await finishModel(b, id, { fine: 1 });
