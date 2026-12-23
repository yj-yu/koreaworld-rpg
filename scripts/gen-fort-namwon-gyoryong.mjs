// Gyoryongsanseong, Namwon: the east gate at the water gap. An arch without a
// gate pavilion: three courses of long dressed stone carry nine arch stones
// (Sillok wiki, OhmyNews), set in a rubble wall and guarded by a curved outer
// wall round which stone steps climb to the gate. Heights, thickness, the
// outer wall's outline and stone sizes are estimated.
import { BOTH, GLOW, addBox, addQuad, addTri, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1592), id = 'fort-namwon-gyoryong', G = 7.4, mix = (a, c, t) => a + (c - a) * t;
const stone = 0x8a8377, dressed = 0x9c9587, earth = 0x75664f, turf = 0x776c54, moss = 0x7b7762;
// Ground from public elevation tiles, 4 m grid in model axes, metres from the pivot.
const DEM = `9.9 9.5 9.1 8.6 8.3 7.9 7.7 7.6 7.4 7.2 7.1 7.2 7.4 8 8.7 7.9 7.5 7.1 6.8 6.6 6.4 6.4 6.3 6.1 6 5.9 5.9 6.2 6.9 7.6 5.8 5.4 5.1 5 4.8 4.8 4.9 4.9 4.8 4.6 4.6 4.6 5.1 5.7 6.6
3.7 3.4 3.2 3.1 3.1 3.3 3.4 3.3 3.3 3.2 3.1 3.4 3.8 4.5 5.5 1.5 1.2 1.2 1.2 1.3 1.5 1.7 1.7 1.7 1.7 1.7 2.1 2.6 3.5 4.5 -.6 -.8 -.8 -.7 -.5 -.3 -.1 0 .1 .1 .4 .9 1.6 2.5 3.5
-2.5 -2.6 -2.8 -2.6 -2.3 -2.1 -1.8 -1.7 -1.5 -1.3 -.8 -.3 .6 1.5 2.5 -4.3 -4.5 -4.5 -4.3 -4.2 -3.8 -3.6 -3.3 -3.1 -2.6 -2.1 -1.3 -.4 .6 1.7 -5.9 -6.2 -6.2 -6.1 -5.8 -5.5 -5.1 -4.8 -4.4 -3.8 -3.3 -2.3 -1.3 -.3 .8
-7.5 -7.7 -7.7 -7.6 -7.4 -7.1 -6.6 -6.2 -5.6 -5 -4.2 -3.3 -2.2 -1.1 0 -8.9 -9.1 -9.2 -9 -8.8 -8.4 -8 -7.4 -6.8 -6.1 -5.2 -4.3 -3.2 -2.1 -.9 -10.1 -10.3 -10.3 -10.3 -10.1 -9.7 -9.2 -8.6 -7.9 -7.1 -6.2 -5.3 -4.2 -3.1 -1.9`.split(/\s+/).map(Number);
const ground = (x, z) => {
  const p = Math.max(0, Math.min(13.999, (x + 28) / 4)), q = Math.max(0, Math.min(10.999, (z + 20) / 4)), i = Math.floor(p), j = Math.floor(q), u = p - i, v = q - j, a = (m, n) => DEM[n * 15 + m];
  return G + (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v;
};

// One rubble stone: a raised, slightly tilted face with worn edges near the gate, flat elsewhere.
function block(at, u0, u1, y0, y1, hex, deep) {
  u0 += .004; y0 += .004; // stones stay separate parts, so the far view can leave them out
  const j = () => (b.rng() - .5) * .07, d = .05 + b.rng() * .06, c = jitter(b, hex, .2), e = deep ? Math.min(.07, (u1 - u0) * .14) : .022;
  const B = [at(u0, y0, 0), at(u1, y0, 0), at(u1, y1, 0), at(u0, y1, 0)], F = [at(u0 + e + j(), y0 + e * .8, d), at(u1 - e, y0 + e * .8 + j() * .5, d + j()), at(u1 - e - j(), y1 - e * .8, d), at(u0 + e, y1 - e * .8 + j() * .5, d + j() * .6)];
  addQuad(b, ...F, c);
  if (deep) for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; addQuad(b, B[k], B[m], F[m], F[k], shade(c, [.62, .84, 1.16, .84][k])); }
}
// Rubble face. at(u, y, d); lo(u), hi(u): foot and top. gate: sill height of
// the arch the stones are cut round.
function rubble(at, u0, u1, lo, hi, { row = .5, size = .8, deep = () => true, gate = null, hex = stone } = {}) {
  const edge = [u0]; while (edge.at(-1) < u1 - .01) edge.push(Math.min(u1, edge.at(-1) + (gate !== null && Math.abs(edge.at(-1) + .1) < 1.95 ? .3 : 1.4)));
  const over = u => gate !== null && Math.abs(u) < RO - .14 ? gate + J + Math.sqrt((RO - .14) ** 2 - u * u) : lo(u); // underside of the wall above the arch
  for (let i = 1; i < edge.length; i++) { // dark joint bed behind the stones
    const a = edge[i - 1], c = edge[i];
    addQuad(b, at(a, over(a), -.02), at(c, over(c), -.02), at(c, hi(c), -.02), at(a, hi(a), -.02), 0x6c6559);
  }
  let base = 1e9, top = -1e9; for (let u = u0; u <= u1; u += .5) { base = Math.min(base, lo(u)); top = Math.max(top, hi(u)); }
  const lay = (a, c, y0, y1) => {
    if (gate !== null && y1 > gate - .25) {
      const mid = gate + J, clear = y1 < mid + RO - .3 ? (y1 <= mid ? W + .5 : Math.sqrt((RO - .1) ** 2 - (y1 - mid) ** 2)) : 0;
      if (clear) { // beside the opening: cut the stone back to it
        if (a < -clear && c > clear) { lay(a, -clear - .001, y0, y1); lay(clear + .001, c, y0, y1); return; }
        if (c > -clear && a < -clear) c = -clear; else if (a < clear && c > clear) a = clear; else if (a >= -clear && c <= clear) return;
      } else if (c - a > .75 && y0 < mid + RO && Math.min(Math.abs(a), Math.abs(c)) < RO) { const k = (a + c) / 2; lay(a, k, y0, y1); lay(k, c, y0, y1); return; } else { const m = a > 0 ? a : c < 0 ? -c : 0; if (m < RO - .1) y0 = Math.max(y0, mid + Math.sqrt((RO - .1) ** 2 - m * m)); }
    }
    if (c - a < .12 || y1 - y0 < .1) return;
    const m = (a + c) / 2;
    if (b.rng() < .14 && y1 - y0 > .45) { const s = mix(y0, y1, .5); block(at, a, c, y0, s, hex, deep(m)); block(at, a, c, s, y1, hex, deep(m)); }
    else block(at, a, c, y0, y1, b.rng() < .1 ? moss : hex, deep(m));
  };
  for (let y = base; y < top;) {
    const h = row * (.75 + b.rng() * .5);
    for (let u = u0 - b.rng() * size * .5; u < u1 - .08;) {
      const w = size * (.55 + b.rng() * .95), a = Math.max(u0, u), c = Math.min(u1, u + w), m = (a + c) / 2;
      lay(a, c, Math.max(y, lo(m) - .3), Math.min(y + h, hi(m)));
      u += w;
    }
    y += h;
  }
}

// Main wall across the gap, its top following the ground. The gateway climbs
// with the slope, so the inner arch stands higher than the outer one.
const D = 1.7, S0 = G - .52, S1 = G + .78, W = 1.2, J = 1.25, R = W, RO = R + .5, gateTop = G + 4.1;
const top = u => gateTop + Math.max(0, u - 12) * .2 - Math.max(0, -u - 13) * .07;
const front = (u, y, d = 0) => [u, y, D + d - (y - G) * .05], back = (u, y, d = 0) => [-u, y, -D - d + (y - G) * .03];
const arch = (r, k, sill) => { const a = Math.PI * (1 - k / 9); return [Math.cos(a) * r, sill + J + Math.sin(a) * r]; };
rubble(front, -26, 26, u => ground(u, D + .5) - .45, top, { deep: u => Math.abs(u) < 10.5, gate: S0 });
rubble(back, -26, 26, u => Math.min(top(-u) - .5, ground(-u, -D - .5) - .3), u => top(-u), { row: .55, size: 1, deep: u => Math.abs(u) < 6, gate: S1 });
for (const s of BOTH) { const x = s * 26, at = (u, y, d) => [x + s * d, y, -s * u]; rubble(at, -D, D, u => ground(x, -s * u) - .4, () => top(x) - .02, { deep: () => false }); }
// Wall walk: earth and winter turf between uneven coping stones.
for (let i = 0; i < 40; i++) {
  const a = -26 + i * 1.3, c = a + 1.3, y = u => top(u) + .02, z = D - .22;
  addQuad(b, [a, y(a), z], [c, y(c), z], [c, y(c) + .08, 0], [a, y(a) + .08, 0], jitter(b, i % 4 ? turf : earth, .07)); addQuad(b, [a, y(a) + .08, 0], [c, y(c) + .08, 0], [c, y(c), -z], [a, y(a), -z], jitter(b, i % 5 ? turf : earth, .07));
  for (const s of BOTH) { const h = .06 + b.rng() * .12, m = top((a + c) / 2), d = .45 + b.rng() * .3, e = s > 0 ? D - .16 : -D + d + .1; addBox(b, a + .03, c - .03 - b.rng() * .1, m - .16, m + h, e - d, e, jitter(b, stone, .16)); }
}
// Gateway, the same on both faces: three long courses a side, nine arch stones.
for (const [f, sill] of [[front, S0], [back, S1]]) {
  for (const k of BOTH) for (let i = 0; i < 3; i++) {
    const y0 = sill - (i ? 0 : .5) + i * J / 3, y1 = sill + (i + 1) * J / 3 - .015, w = W + [.74, .56, .66][i], c = jitter(b, dressed, .12), u0 = k > 0 ? W : -w, u1 = k > 0 ? w : -W;
    const p = [f(u0, y0, .13), f(u1, y0, .13), f(u1, y1, .13), f(u0, y1, .13)], q = [f(u0, y0, -.3), f(u1, y0, -.3), f(u1, y1, -.3), f(u0, y1, -.3)];
    addQuad(b, ...p, c); addQuad(b, p[3], p[2], q[2], q[3], shade(c, 1.1)); addQuad(b, q[0], p[0], p[3], q[3], shade(c, .82)); addQuad(b, p[1], q[1], q[2], p[2], shade(c, .82));
  }
  for (let i = 0; i < 9; i++) {
    const g = .03, A = (r, t, d) => { const [u, y] = arch(r, t, sill); return f(u, y, d); }, out = RO + (i === 4 ? .08 : (b.rng() - .5) * .08), c = jitter(b, dressed, .13);
    const p = [A(R, i + g, .15), A(out, i + g * .7, .15), A(out, i + 1 - g * .7, .15), A(R, i + 1 - g, .15)], q = [A(R, i + g, -.3), A(out, i + g * .7, -.3), A(out, i + 1 - g * .7, -.3), A(R, i + 1 - g, -.3)];
    addQuad(b, p[3], p[2], p[1], p[0], c); addQuad(b, p[1], p[2], q[2], q[1], shade(c, 1.12)); addQuad(b, q[0], q[3], p[3], p[0], shade(c, .72)); addQuad(b, p[0], p[1], q[1], q[0], shade(c, .7)); addQuad(b, q[3], q[2], p[2], p[3], shade(c, .7));
  }
}
{
  // Barrel vault and side walls in rings that climb with the floor.
  const n = 4, z = k => mix(D - .08, -D + .08, k / n), sl = k => mix(S0, S1, k / n);
  for (let k = 0; k < n; k++) {
    const z0 = z(k) + .015, z1 = z(k + 1) - .015, a0 = sl(k), a1 = sl(k + 1);
    for (let i = 0; i < 9; i++) { const [a, y] = arch(R + .015, i, a0), [c, w] = arch(R + .015, i + 1, a0), [, y2] = arch(R, i, a1), [, w2] = arch(R, i + 1, a1); addQuad(b, [a, y, z0], [c, w, z0], [c, w2, z1], [a, y2, z1], jitter(b, 0x857e71, .16)); }
    for (const s of BOTH) for (let i = 0; i < 3; i++) { const h = i * J / 3 - (i ? 0 : .5), g = (i + 1) * J / 3, x = s * (W + .015), q = [[x, a0 + h, z0], [x, a1 + h, z1], [x, a1 + g, z1], [x, a0 + g, z0]]; addQuad(b, ...(s > 0 ? q : q.reverse()), jitter(b, 0x8a8376, .15)); }
  }
  // Floor: shallow steps of worn slabs.
  const m = 7; for (let k = 0; k < m; k++) { const z0 = mix(D + .3, -D - .9, k / m), z1 = mix(D + .3, -D - .9, (k + 1) / m), y = mix(S0 + .06, S1 + .42, k / (m - 1)); for (const [a, c] of [[-W, -.3], [-.3, .5], [.5, W]]) addBox(b, a + .01, c - .01, y - .6, y + b.rng() * .02, z1, z0, jitter(b, 0x8b8579, .14)); }
}

// Curved outer wall: leaves the main wall right of the gate and bends round in front of it.
{
  const n = 22, path = t => { const a = mix(-.12, 1.78, t); return [-1.4 + Math.cos(a) * 7, D + 1.1 + Math.sin(a) * 8.2]; }, cut = [], thick = 1.9;
  let L = 0; for (let i = 0; i <= n; i++) { const p = path(i / n); if (i) L += Math.hypot(p[0] - cut[i - 1].p[0], p[1] - cut[i - 1].p[1]); const e = .002, q0 = path(i / n - e), q1 = path(i / n + e), l = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]); cut.push({ p, L, n: [(q1[1] - q0[1]) / l, -(q1[0] - q0[0]) / l] }); }
  const at = (u, d) => { let i = 1; while (i < n && cut[i].L < u) i++; const A = cut[i - 1], B = cut[i], t = (u - A.L) / (B.L - A.L), m = [0, 1].map(e => mix(A.n[e], B.n[e], t)); return [mix(A.p[0], B.p[0], t) + m[0] * d, mix(A.p[1], B.p[1], t) + m[1] * d]; };
  const crest = u => gateTop - .7 - 4.2 * (u / L) ** 1.25;
  const outer = (u, y, d) => { const [x, z] = at(L - u, thick / 2 + d - (y - G + 3) * .05); return [x, y, z]; }, inner = (u, y, d) => { const [x, z] = at(u, -thick / 2 - d); return [x, y, z]; };
  const g = (u, d) => { const [x, z] = at(u, d); return ground(x, z); };
  rubble(outer, 0, L, u => g(L - u, 1.2) - .45, u => crest(L - u), { deep: () => true, size: .85 });
  rubble(inner, 0, L, u => g(u, -1.2) - .4, crest, { deep: u => u > 3, size: .75 });
  const end = (u, y, d) => { const [x, z] = at(L + d, -u); return [x, y, z]; };
  // The free end, square to the path of the wall.
  const E = cut[n], dir = [-E.n[1], E.n[0]], face = (u, y, d) => [E.p[0] - E.n[0] * -u + dir[0] * d, y, E.p[1] - E.n[1] * -u + dir[1] * d];
  rubble((u, y, d) => face(-u, y, d), -thick / 2, thick / 2, () => ground(E.p[0], E.p[1]) - .5, () => crest(L), { size: .7 });
  for (let i = 0; i < 17; i++) {
    const a = L * i / 17, c = L * (i + 1) / 17, V = (u, d, h) => { const [x, z] = at(u, d); return [x, crest(u) + h, z]; };
    addQuad(b, V(a, .9, .02), V(a, -.9, .02), V(c, -.9, .02), V(c, .9, .02), jitter(b, turf, .12));
    for (const s of BOTH) { const h = .1 + b.rng() * .14, d0 = s * .42, d1 = s * .97, col = jitter(b, stone, .2), e = L * .004, q = [V(a + e, d0, h), V(c - e, d0, h), V(c - e, d1, h), V(a + e, d1, h)]; addQuad(b, ...(s > 0 ? q.reverse() : q), col); for (const d of [d0, d1]) { const w = [V(a + e, d, -.1), V(c - e, d, -.1), V(c - e, d, h), V(a + e, d, h)]; addQuad(b, ...((d > d0) === (d1 > d0) && d === d1 ? (s > 0 ? w.reverse() : w) : (s > 0 ? w : w.reverse())), shade(col, .85)); } for (const [u, k] of [[a + e, 1], [c - e, -1]]) { const w = [V(u, Math.min(d0, d1), -.1), V(u, Math.max(d0, d1), -.1), V(u, Math.max(d0, d1), h), V(u, Math.min(d0, d1), h)]; addQuad(b, ...(k > 0 ? w : w.reverse()), shade(col, .8)); } }
  }
}

// Steps of field stone: up from the left, round the outer wall, to the arch.
const way = t => { const k = [[-7.6, 15.6], [-6.7, 13.2], [-5.4, 10.8], [-3.7, 8.6], [-1.8, 6.6], [-.5, 4.6], [0, D + .28]], s = Math.min(k.length - 1.001, t * (k.length - 1)), i = Math.floor(s), f = s - i, q = j => k[Math.max(0, Math.min(k.length - 1, j))], [p0, p1, p2, p3] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; return [0, 1].map(e => .5 * (2 * p1[e] + (p2[e] - p0[e]) * f + (2 * p0[e] - 5 * p1[e] + 4 * p2[e] - p3[e]) * f * f + (3 * p1[e] - p0[e] - 3 * p2[e] + p3[e]) * f ** 3)); };
const treads = [];
{
  const n = 34, y0 = ground(-7.6, 15.6) + .05, y1 = S0 + .04;
  for (let i = 0; i < n; i++) {
    const p = way(i / n), q = way((i + 1.15) / n), l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], r = [-d[1], d[0]];
    const y = Math.max(mix(y0, y1, (i + 1) / n), ...[-1.2, 0, 1.2].flatMap(s => [p, q].map(o => ground(o[0] + r[0] * s, o[1] + r[1] * s) + .07)), treads.at(-1)?.[2] ?? 0); treads.push([p, q, y]);
    const w = 1.12 + b.rng() * .16, mid = (b.rng() - .5) * .8, P = (s, u, h) => [p[0] + r[0] * s + d[0] * u, h, p[1] + r[1] * s + d[1] * u];
    for (const [a, c] of [[-w, mid - .015], [mid + .015, w]]) {
      const k = b.rng() * .03, col = jitter(b, 0x8f887a, .15);
      addQuad(b, P(a, 0, y - k), P(c, 0, y - k), P(c, l, y - k), P(a, l, y - k), col); addQuad(b, P(a, 0, Math.max(0, y - .6)), P(c, 0, Math.max(0, y - .6)), P(c, 0, y - k), P(a, 0, y - k), shade(col, .8));
    }
    for (const s of BOTH) { const v = [P(s * w, 0, Math.max(0, y - .7)), P(s * w, l, Math.max(0, y - .7)), P(s * w, l, y), P(s * w, 0, y)]; addQuad(b, ...(s > 0 ? v.reverse() : v), shade(stone, .7)); }
  }
}
// Fallen wall stones and leaf litter on the slope beside the steps.
for (let i = 0; i < 46; i++) {
  const x = -24 + b.rng() * 47, z = i < 34 ? D + .6 + b.rng() ** 2 * 5 : -D - .8 - b.rng() * 3; if (Math.abs(x - way(1 - Math.min(1, (z - D) / 13))[0]) < 2 || (x > -3 && x < 8)) continue;
  const r = .2 + b.rng() * .32, y = ground(x, z), n = 5, s = b.rng() * 6, c = jitter(b, b.rng() < .25 ? moss : stone, .2), ring = (m, h) => Array.from({ length: n }, (_, k) => { const a = s + k / n * 6.283, e = r * m * (.75 + hash(k + i) * .5); return [x + Math.cos(a) * e, y + h, z + Math.sin(a) * e]; }), A = ring(1, -.2), B = ring(.7, r * .6);
  for (let k = 0; k < n; k++) { const j = (k + 1) % n; addQuad(b, A[j], A[k], B[k], B[j], shade(c, .8 + .3 * (k % 2))); if (k > 0 && k < n - 1) addTri(b, B[0], B[j], B[k], shade(c, 1.1)); }
}
function hash(i) { const s = Math.sin(i * 91.7) * 43758.5; return s - Math.floor(s); }
// Wooden name board and a stone lamp post at the foot of the steps.
{
  const cx = -10.4, cz = 13.6, a = .25, c = Math.cos(a), s = Math.sin(a), f = (u, y, d = 0) => [cx + u * c + d * s, y, cz - u * s + d * c], y = ground(cx, cz);
  const slab = (u0, u1, y0, y1, d0, d1, hex) => { panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u1, y0, d0), f(u0, y0, d0), f(u0, y1, d0), f(u1, y1, d0), shade(hex, .8)); addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), shade(hex, .85)); addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), shade(hex, .9)); addQuad(b, f(u0, y1, d1), f(u1, y1, d1), f(u1, y1, d0), f(u0, y1, d0), shade(hex, 1.1)); };
  for (const k of BOTH) slab(k * 1.2 - .07, k * 1.2 + .07, y - .5, y + 2.05, -.07, .07, 0x5a4431);
  slab(-1.13, 1.13, y + .95, y + 1.8, -.04, .04, 0x6b4f37);
  signText(b, f, '남원 교룡산성', 0, y + 1.38, .26, { d: .055, hex: 0xe0d8c4, w: .11 }); signText(b, f, '동문', 0, y + 1.07, .18, { d: .055, hex: 0xe0d8c4, w: .11, gap: .4 });
  for (const k of BOTH) { const q = [f(-1.4, y + 2, k * .3), f(1.4, y + 2, k * .3), f(1.4, y + 2.2, 0), f(-1.4, y + 2.2, 0)]; addQuad(b, ...(k > 0 ? q : q.reverse()), 0x4a3828); }
  const u = [f(-1.4, y + 1.98, .3), f(1.4, y + 1.98, .3), f(1.4, y + 1.98, -.3), f(-1.4, y + 1.98, -.3)]; addQuad(b, ...u.reverse(), 0x3d2f23);
}
for (const [x, z] of [[-9.1, 15.2], [-6.1, 8.2]]) { const y = ground(x, z); addBox(b, x - .11, x + .11, Math.max(0, y - .5), y + .8, z - .11, z + .11, 0x8f887a); addBox(b, x - .09, x + .09, y + .8, y + 1, z - .09, z + .09, 0xd6c79f, GLOW); addBox(b, x - .16, x + .16, y + 1, y + 1.1, z - .16, z + .16, 0x8f887a); }
await finishModel(b, id, { fine: .8 });
