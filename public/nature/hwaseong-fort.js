// Suwon Hwaseong: signal flags along the parapet of the fortress wall, the round island and the willows of Yongyeon pond under
//   Banghwasuryujeong, the paving and the martial arts ground before the gate of the temporary palace (Haenggung), the archery ground beside Yeonmudae, and the landing place of the tethered balloon outside Changnyongmun (hwaseong-balloon.js).
//   Flags follow public/props-ext/wall-walks.json. Colours by side as in the five directions: blue east, white west, red south, black north.
//   ESTIMATES: flag spacing and size, the outline of the island, the trees, and everything on the archery ground.
import { hash, mix, tint } from './kit.js';
import { PAD, PAD_R, padY } from './hwaseong-balloon.js';
const { hypot, sin, cos, PI, abs, max, min } = Math;
export const id = 'hwaseong-fort', R = 330, FINE = 90;
const STEP = 28, TOWERS = [[2783.7, 31140.8, 14], [3807.7, 31631, 15], [4159.1, 30795.2, 16], [3543, 30946, 13], [4094, 30758, 14]], MID = [3420, 31420];
const SIDE = [[.12, .27, .55], [.86, .2, .15], [.88, .87, .82], [.11, .11, .13]], WOOD = [.36, .23, .14], POLE = [.2, .16, .12], STONE = [.62, .6, .55], GRASS = [.33, .4, .19], STRAW = [.6, .52, .34];
export const POND = { x: 3562, z: 30907, r: 8.6 }, RANGE = { x: 4046, z: 30868, d: 30 }, SQUARE = { x0: 3256, x1: 3382, z0: 31536, z1: 31632, cz: 31585.6, show: 3274 };
const WILLOWS = [[3533, 30870.5, 1], [3597.5, 30879, 1.1], [3603, 30903, .95], [3601, 30921, 1.05], [3521, 30893, .9]];

/** Flags of one wall: [x, y, z, colour index] */
export function flagsOf(lines) {
  const out = [];
  for (const L of lines) {
    let left = STEP / 2;
    for (let i = 3; i < L.length; i += 3) {
      const ax = L[i - 3], az = L[i - 2], dx = L[i] - ax, dz = L[i + 1] - az, l = hypot(dx, dz); let t = left;
      for (; t < l; t += STEP) {
        const x = ax + dx * t / l, z = az + dz * t / l, rx = x - MID[0], rz = z - MID[1], q = hypot(rx, rz); let nx = -dz / l, nz = dx / l; const d = (nx * rx + nz * rz) / q;
        if (abs(d) < .45 || TOWERS.some(([a, b, r]) => hypot(a - x, b - z) < r)) continue; if (d < 0) { nx = -nx; nz = -nz; }
        out.push([x + nx * .8, L[i - 1] + (L[i + 2] - L[i - 1]) * t / l, z + nz * .8, abs(rx) > abs(rz) * .8 ? rx > 0 ? 0 : 2 : rz > 0 ? 1 : 3]);
      }
      left = t - l;
    }
  }
  return out;
}
async function places(env) {
  const w = await env.json('../props-ext/wall-walks.json'), cells = new Map(), S = [];
  for (const f of flagsOf(w.walls.find(q => q.id === 'hwaseong').lines)) { const k = Math.floor(f[0] / 90) + '_' + Math.floor(f[2] / 90); cells.get(k)?.push(f) || cells.set(k, [f]); }
  for (const [k, F] of cells) { const x = F.reduce((s, f) => s + f[0], 0) / F.length, z = F.reduce((s, f) => s + f[2], 0) / F.length; S.push({ k: 'flag' + k, x, z, r: max(...F.map(f => hypot(f[0] - x, f[2] - z))), F }); }
  S.push({ k: 'pond', ...POND, r: 46 }, { k: 'square', x: 3319, z: 31584, r: 78 }, { k: 'archery', x: RANGE.x, z: RANGE.z - 15, r: 26 }, { k: 'balloon', x: PAD[0], z: PAD[1], r: PAD_R + 2 });
  return S;
}
export const load = () => ({ S: null, wait: null });
/** Nothing is fetched before someone is near Suwon */
export function sites(D, x, z, r, env) {
  if (hypot(MID[0] - x, MID[1] - z) > 2600) return [];
  if (!D.S) { D.wait ||= places(env).then(S => { D.S = S; }).catch(() => { D.wait = null; }); return []; }
  return D.S.filter(s => hypot(s.x - x, s.z - z) < r + s.r);
}

function flag(S, x, y, z, col, seed) {
  const h = 4.2, yaw = .5 + hash(seed, 1) * .5, P = [0, .6, 1.2, 1.7].map((t, i) => [t, sin(i * 1.7 + seed * 6) * .11 * t]), edge = mix(col, [.95, .8, .3], .75);
  S.at(x, y, z, yaw).bar([0, 0, 0], [0, h, 0], .028, .022, 4, POLE).bar([0, h, 0], [0, h + .22, 0], .05, .004, 4, [.8, .65, .25]);
  for (let i = 0; i < 3; i++) { const [a, u] = P[i], [b, v] = P[i + 1], c = i === 2 ? edge : tint(col, 1 - .1 * (i & 1)), hi = h - .06, lo = h - 1.4, n = i === 2 ? .42 : 0;
    const q = [[a, lo, u], [b, lo + n, v], [b, hi - n, v], [a, hi, u]]; S.quad(...q, c); S.quad(q[1], q[0], q[3], q[2], c); }
}
// weeping willow: a leaning trunk, boughs, and curtains of hanging twigs (straw coloured in winter)
function* willow(far, near, x, y, z, k, seed, bare) {
  const leaf = bare ? [.47, .4, .25] : [.42, .5, .2], bark = [.27, .22, .17], h = 5.2 * k;
  far.at(x, y - .2, z, hash(seed, 0) * 6).bar([0, 0, 0], [.35, h * .55, .1], .3 * k, .2 * k, 7, bark);
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 2 * PI + hash(seed, i, 1) * .5, r = (2 + hash(seed, i, 2) * 1.4) * k, top = h * (1.05 + .35 * hash(seed, i, 3)), p = [.35 + cos(a) * r * .55, top, .1 + sin(a) * r * .55], q = [.35 + cos(a) * r * 1.15, top - .5 * k, .1 + sin(a) * r * 1.15];
    far.bar([.35, h * .55, .1], p, .12 * k, .06 * k, 4, bark).bar(p, q, .06 * k, .025 * k, 3, bark);
    for (let j = 0; j < (bare ? 15 : 22); j++) {
      const t = hash(seed + i, j, 4), b = a + (hash(seed + i, j, 5) - .5) * .95, d = r * (.35 + .9 * t), x0 = .35 + cos(b) * d, z0 = .1 + sin(b) * d, y0 = top - .1 - .5 * k * t + .25 * hash(j, seed, 6), len = min(y0 - .7, (2 + 2.6 * hash(seed + i, j, 7)) * k), w = bare ? .05 : .15, c = tint(leaf, .72 + .5 * hash(seed + i, j, 8)), o = b + PI / 2;
      const u = [cos(o) * w, sin(o) * w], m = [x0 + cos(b) * .18, y0 - len * .5, z0 + sin(b) * .18], A = [x0, y0, z0], B = [m[0] + u[0], m[1], m[2] + u[1]], C = [m[0] - u[0], m[1], m[2] - u[1]], D = [x0 + cos(b) * .1, y0 - len, z0 + sin(b) * .1], n = [cos(b) * .7, .5, sin(b) * .7], N = [n, n, n];
      for (const [e, f, g] of [[A, B, C], [B, D, C]]) { far.tri(e, f, g, c, N); far.tri(e, g, f, c, N); }
    }
    yield;
  }
}
export function* build(s, env, out) {
  const F = out.far, N = out.near;
  if (s.F) { for (const [x, y, z, c] of s.F) flag(F, x, y, z, SIDE[c], hash(x * 10, z * 10)); return; }
  if (s.k === 'pond') {
    // the round island: a low ring of dressed stone with turf on it
    const { x, z, r } = POND, ring = q => Array.from({ length: 28 }, (_, i) => [cos(i / 28 * 2 * PI) * q, sin(i / 28 * 2 * PI) * q]);
    F.at(x, 0, z).slab(ring(r), 59, 61.5, tint(STONE, .85), { top: STONE }); F.mark(1).slab(ring(r - .45), 61.4, 61.62, GRASS, { top: env.bare ? STRAW : GRASS }).mark(); yield;
    yield* willow(F, N, x + 1.5, max(61.6, env.H(x + 1.5, z)), z - 1, 1.15, 5, env.bare);
    for (const [i, [a, b, k]] of WILLOWS.entries()) if (env.cover(a, b) !== 3 && env.free(a, b, .6)) { yield* willow(F, N, a, env.H(a, b), b, k, 11 + i, env.bare); out.solid(a, b, .3, 3); }
    return;
  }
  if (s.k === 'square') {
    // joints of the granite paving, 4 m apart, over the stone ground of the game, and a way of darker slabs from the gate to the street
    const { x0, x1, z0, z1, cz, show } = SQUARE, Y = (x, z, up) => env.H(x, z) + up, E = 4, w = .022, J = [.4, .385, .36], ok = (x, z) => abs(z - cz) > 2.6 && env.free(x, z, .2);
    const strip = (S, a, b, d, e, up, c) => S.quad([a, Y(a, e, up), e], [b, Y(b, e, up), e], [b, Y(b, d, up), d], [a, Y(a, d, up), d], c); N.at(0, 0, 0).mark(1); F.at(0, 0, 0).mark(1);
    for (let z = z0; z <= z1; z += E) { for (let x = x0; x < x1; x += E) { if (ok(x + E / 2, z)) strip(N, x, x + E, z - w, z + w, .03, J); if (z < z1 && ok(x, z + E / 2)) strip(N, x - w, x + w, z, z + E, .03, J); } yield; }
    for (let x = x0, i = 0; x < x1 - 1; x += 1.6, i++) { for (let j = 0; j < 4; j++) { const d = cz - 2.6 + j * 1.3, o = j & 1 ? .8 : 0; if (env.free(x + .8 + o, d + .65, .3)) strip(F, x + o + .015, x + o + 1.585, d + .015, d + 1.285, .045, tint([.47, .455, .43], .86 + .26 * hash(i, j, 9))); } if (i % 8 === 7) yield; }
    N.mark(); F.mark();
    // the ground of the martial arts show: weapon racks, two war drums and flags round an open floor
    for (const e of [-1, 1]) {
      const z = cz + e * 11, y = env.H(show, z), l = 4.2; F.at(show, y, z);
      for (const u of [-l / 2, l / 2]) F.box(u, 0, 0, .1, 1.25, .1, WOOD).box(u, 0, 0, .1, .08, .7, WOOD); F.box(0, 1.12, 0, l, .08, .08, WOOD).box(0, .3, 0, l, .06, .08, WOOD);
      for (let i = 0; i < 7; i++) { const u = -1.8 + i * .6, h = 2.3 + .35 * hash(i, e, 3), steel = [.62, .64, .66]; N.at(show, y, z).bar([u, .02, e * -.16], [u, h, e * .1], .018, .016, 4, i & 1 ? [.4, .12, .1] : WOOD).bar([u, h, e * .1], [u, h + .32, e * .135], .035, .003, 4, steel); if (i % 3 === 1) for (const s of [-1, 1]) N.bar([u + s * .13, h, e * .1], [u + s * .13, h + .24, e * .13], .02, .003, 3, steel).bar([u, h - .03, e * .1], [u + s * .13, h, e * .1], .016, .016, 3, steel); }
      const dx = show - 9, dz = cz + e * 9, dy = env.H(dx, dz); F.at(dx, dy, dz, PI / 2); for (const u of [-.55, .55]) F.box(u, 0, 0, .1, 1.1, .8, WOOD); F.bar([0, 1.25, -.48], [0, 1.25, .48], .62, .62, 14, [.55, .13, .1]); for (const s of [-1, 1]) F.bar([0, 1.25, s * .48], [0, 1.25, s * .5], .6, .57, 14, [.86, .8, .66], 1);
      out.solid(show - 1.5, z, .7, y + 1.3); out.solid(show, z, .7, y + 1.3); out.solid(show + 1.5, z, .7, y + 1.3); out.solid(dx, dz, .7, dy + 1.8);
      for (let i = 0; i < 4; i++) { const a = show - 6 + i * 5.5, b = cz + e * 13.5; flag(F, a, env.H(a, b), b, SIDE[(i + (e > 0 ? 2 : 0)) % 4], hash(i, e, 8)); out.solid(a, b, .12, env.H(a, b) + 3); }
      yield;
    }
    return;
  }
  if (s.k === 'archery') {
    const { x, z, d } = RANGE, H = (u, v) => env.H(x + u, z + v), gold = [.72, .53, .3];
    // earth bank behind the targets
    for (let i = 0; i < 7; i++) { const u = -12 + i * 4, y = min(H(u, -d - 2), H(u, -d - 5)) - .4; F.at(x + u, y, z - d - 3.6).box(0, 0, 0, 4.06, 2.7 + .15 * (i & 1), 3.6, env.bare ? STRAW : GRASS, { taper: .7 }); }
    for (let i = 0; i < 5; i++) {
      const u = -9 + i * 4.5, y = H(u, -d); F.at(x + u, y, z - d, 0);
      const face = (w, h0, h1, o, c) => F.quad([-w, h0, .06 + o - h0 * .12], [w, h0, .06 + o - h0 * .12], [w, h1, .06 + o - h1 * .12], [-w, h1, .06 + o - h1 * .12], c);
      F.box(0, 0, -.12, 1.5, .18, .3, WOOD); face(.72, .15, 2, 0, [.93, .91, .84]); face(.72, 1.55, 1.8, .012, [.1, .1, .11]); F.quad([.72, .15, .04], [-.72, .15, .04], [-.72, 2, -.18], [.72, 2, -.18], WOOD);
      for (let q = 0; q < 10; q++) { const a = q / 10 * 2 * PI, b = (q + 1) / 10 * 2 * PI, P = t => [cos(t) * .36, .85 + sin(t) * .36, .08 - (.85 + sin(t) * .36) * .12]; F.tri([0, .85, -.022], P(a), P(b), [.78, .13, .1]); }
      for (let q = 0; q < 3; q++) { const a = (hash(i, q, 1) - .5) * 1.1, b = .5 + hash(i, q, 2) * 1.1; N.at(x + u, y, z - d).bar([a, b, -.1], [a + .02, b + .1, .62], .008, .008, 3, gold).box(a + .02, b + .07, .58, .05, .06, .1, [.9, .9, .86]); }
      // the place to shoot from: a mat, and a stand with bows
      const v = H(u, 0); F.at(x + u, v, z).mark(1).box(0, -.05, 0, 1.6, .09, 1.1, [.66, .57, .36]).mark(); F.box(1.5, 0, .5, .08, 1.15, .08, WOOD).box(2.3, 0, .5, .08, 1.15, .08, WOOD).box(1.9, 1.02, .5, 1, .07, .09, WOOD);
      for (let q = 0; q < 2; q++) { const w = 1.72 + q * .34, B = [[0, .3], [.2, .5], [.13, .85], [.2, 1.2], [0, 1.42]]; for (let j = 0; j < 4; j++) N.at(x + u, v, z).bar([w, B[j][1], .5 + B[j][0]], [w, B[j + 1][1], .5 + B[j + 1][0]], .018, .018, 3, [.45, .26, .14]); }
      out.solid(x + u, z - d, .5, y + 2); out.solid(x + u + 1.9, z + .5, .35, v + 1.1); yield;
    }
    // rope fence along both sides, and a white awning for those who wait
    for (const e of [-1, 1]) for (let i = 0; i < 8; i++) { const v = 1 - i * 4.4, u = e * 13.2, y = H(u, v); F.at(x + u, y, z + v).box(0, 0, 0, .1, .95, .1, WOOD); if (i < 7) N.at(x + u, 0, z + v).bar([0, y + .85, 0], [0, H(u, v - 4.4) + .85, -4.4], .015, .015, 3, [.75, .7, .55]); }
    const y = H(4, 5.5); F.at(x + 4, y, z + 5.5); for (const a of [-2.8, 2.8]) for (const b of [-1.5, 1.5]) F.box(a, -.3, b, .09, 2.7, .09, WOOD);
    const W = [.9, .88, .82], q = [[-3.1, 2.35, 1.8], [3.1, 2.35, 1.8], [2.2, 3, 0], [-2.2, 3, 0], [-3.1, 2.35, -1.8], [3.1, 2.35, -1.8]];
    for (const [a, b, c, e] of [[0, 1, 2, 3], [5, 4, 3, 2]]) { F.quad(q[a], q[b], q[c], q[e], W); F.quad(q[b], q[a], q[e], q[c], tint(W, .8)); } for (const [a, b, c] of [[4, 0, 3], [1, 5, 2]]) { F.tri(q[a], q[b], q[c], W); F.tri(q[b], q[a], q[c], tint(W, .8)); }
    F.box(0, .02, -.9, 4.6, .42, .4, WOOD); out.solid(x + 4, z + 4.6, .4, y + .44);
    const b = H(-11.4, 3); F.at(x - 11.4, b, z + 3).box(-.9, 0, 0, .09, 2, .09, WOOD).box(.9, 0, 0, .09, 2, .09, WOOD).box(0, 1.05, 0, 2, .75, .07, [.24, .3, .24], { bottom: true }); out.text('국궁 체험장', x - 11.4, z + 3.045, 0, 1, .8, b + 1.2, .42, [.95, .94, .86]);
    return;
  }
  // landing place of the balloon: a round deck level with the ground, a low fence with an opening to the south, lamps, and a board
  const [x, z] = PAD, y = padY(env.H), ring = q => Array.from({ length: 32 }, (_, i) => [cos(i / 32 * 2 * PI) * q, sin(i / 32 * 2 * PI) * q]); let lo = y; for (const [a, b] of ring(PAD_R)) lo = min(lo, env.H(x + a, z + b));
  F.at(x, 0, z).mark(1).slab(ring(PAD_R - 2), lo - .4, y, [.6, .58, .54], { top: [.68, .66, .62] }).slab(ring(3.6), y - .1, y + .03, [.5, .3, .22], { top: [.55, .42, .33] }).mark(); yield;
  out.path(x, z, 0, 0, [[-(PAD_R - 2), y], [0, y], [PAD_R - 2, y]], 5.4);
  for (let i = 0; i < 28; i++) {
    const a = PI / 2 + (i + .5) / 28 * 2 * PI, b = a + 2 * PI / 28, r = PAD_R - 2.3, gate = i < 1 || i > 25, P = [cos(a) * r, sin(a) * r], Q = [cos(b) * r, sin(b) * r];
    F.at(x, y, z).box(P[0], 0, P[1], .07, 1.05, .07, [.42, .43, .45]); if (!gate) for (const h of [.55, 1.02]) F.bar([P[0], h, P[1]], [Q[0], h, Q[1]], .025, .025, 3, [.5, .51, .53]);
    if (!gate) for (const t of [.25, .75]) out.solid(x + P[0] + (Q[0] - P[0]) * t, z + P[1] + (Q[1] - P[1]) * t, .3, y + 1.1); if (i % 7 === 3) { F.box(P[0], 1.05, P[1], .14, .1, .14, [.4, .4, .42]).mark(0, 1).box(P[0], 1.15, P[1], .13, .16, .13, [1, .85, .6]).mark(); }
  }
  yield; const g = env.H(x + 4.6, z + PAD_R - .4); F.at(x + 4.6, g, z + PAD_R - .4).box(-.8, 0, 0, .09, 2.1, .09, [.4, .41, .43]).box(.8, 0, 0, .09, 2.1, .09, [.4, .41, .43]).box(0, 1.1, 0, 2, .8, .08, [.12, .28, .46], { bottom: true }); out.solid(x + 4.6, z + PAD_R - .4, .5, g + 2.1); out.text('열기구 타는 곳', x + 4.6, z + PAD_R - .355, 0, 1, .85, g + 1.32, .36, [.97, .97, .95]);
}
