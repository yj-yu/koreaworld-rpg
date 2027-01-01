// The coast of South Chungcheong: harbour lights on their breakwaters, the footbridge of Anheung, the tower above Mallipo beach
// and the memorial hall of the Chollipo arboretum. Every place says in its notes what is documented and what is estimated.
// Run: node scripts/regional-landmarks/chungcheong/chungnam-coast.mjs [id ...]
import { createHeritageBuilder, addKoreanPine, addBlob } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, rect, ellipse, outward, inset, flat, prism, parapet, wallFrame, pane, rib, windows, lathe, tube, sheet, stairs, letters, finishSite } from '../../lib/modern-kit.mjs';
import { farFrom } from './far-from.mjs';

const only = process.argv.slice(2), sites = {};
const { sin, cos, PI, max, min, abs, hypot, round } = Math;
const lerp = (a, c, t) => a + (c - a) * t;
const box = (b, x0, x1, z0, z1, y0, y1, hex, o) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, o);
const pick = (b, C) => C[Math.floor(b.rng() * C.length) % C.length];

// Wave breaker block of four tapered legs, tumbled at random. N sides a leg. bury leaves out the leg that sticks into the mound.
function tetrapod(b, x, y, z, s, hex, N = 5, bury = false) {
  const a = b.rng() * 6.3, c = b.rng() * 6.3, d = b.rng() * 6.3;
  const turn = ([p, q, r]) => { [p, q] = [p * cos(a) - q * sin(a), p * sin(a) + q * cos(a)]; [q, r] = [q * cos(c) - r * sin(c), q * sin(c) + r * cos(c)]; return [p * cos(d) - q * sin(d), p * sin(d) + q * cos(d), r]; };
  const X = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const legs = [[0, 1, 0], [.943, -.333, 0], [-.471, -.333, .816], [-.471, -.333, -.816]].map(turn), deepest = min(...legs.map(n => n[1]));
  for (const n of legs) {
    if (bury && n[1] === deepest) continue;
    const t = abs(n[1]) > .8 ? [1, 0, 0] : [0, 1, 0]; let u = X(n, t); const l = hypot(...u); u = u.map(v => v / l); const w = X(n, u);
    const at = (k, r, h) => { const g = k / N * 2 * PI; return [x, y, z].map((o, j) => o + s * (n[j] * h + (u[j] * cos(g) + w[j] * sin(g)) * r)); };
    for (let k = 0; k < N; k++) { b.pushQuad(WALL, at(k, .4, 0), at(k + 1, .4, 0), at(k + 1, .23, 1), at(k, .23, 1), hex); if (k > 1) b.pushTri(WALL, at(0, .23, 1), at(k - 1, .23, 1), at(k, .23, 1), hex); }
  }
}

// Smooth line through points of any dimension (Catmull-Rom), k steps between two of them.
const smooth = (P, k = 6) => { const o = []; for (let i = 0; i + 1 < P.length; i++) { const [a, c, d, e] = [P[max(0, i - 1)], P[i], P[i + 1], P[min(P.length - 1, i + 2)]]; for (let j = 0; j < k; j++) { const t = j / k; o.push(c.map((v, m) => .5 * (2 * v + (d[m] - a[m]) * t + (2 * a[m] - 5 * v + 4 * d[m] - e[m]) * t * t + (3 * v - a[m] - 3 * d[m] + e[m]) * t ** 3))); } } return [...o, P[P.length - 1]]; };
// Unit direction of a line [[x, z, ...], ...] at every point.
const along = P => P.map((_, i) => { const a = P[max(0, i - 1)], c = P[min(P.length - 1, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]) || 1; return [(c[0] - a[0]) / l, (c[1] - a[1]) / l]; });
// Quad that always faces up.
const upQuad = (b, p, q, r, t, hex) => b.pushQuad(WALL, ...((q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) > 0 ? [p, q, r, t] : [t, r, q, p]), hex);
// The same builder turned by a.
const spun = (b, a) => { const c = cos(a), s = sin(a), T = ([x, y, z]) => [x * c + z * s, y, z * c - x * s];
  return { ...b, rng: b.rng, buckets: b.buckets, pushTri: (m, p, q, r, h, n) => b.pushTri(m, T(p), T(q), T(r), h, n && T(n)), pushQuad: (m, p, q, r, t, h, n) => b.pushQuad(m, T(p), T(q), T(r), T(t), h, n && T(n)), pushIndexedMesh: (m, P, N, C, I) => b.pushIndexedMesh(m, P.map(T), N.map(T), C, I) }; };

// Red light tower on two round steps, door towards +z. H height above base, deck level of the walkway round it.
function lightTower(b, { H, deck, base, red, slim }) {
  const n = slim ? 20 : 28, k0 = slim ? 9 : 12, q = slim ? 3 : 4; // sides of the shaft, steps of half a gallery rail, sides of thin bars
  const con = '#b3afa5', deep = '#c4c0b6';
  // foot of the tower: two round steps
  lathe(b, 0, 0, [[4.2, deck - .1], [4.2, lerp(deck, base, .5)], [3.3, lerp(deck, base, .5)], [3.3, base], [0, base]], [deep, con, deep, con], { sides: slim ? 24 : 28, smooth: false });
  // tower: flared foot, tapered shaft, ring under the gallery
  const g = base + H * .73, rT = 1.28, rB = 1.75, sh = '#a5241b';
  lathe(b, 0, 0, [[2.35, base], [2.3, base + .35], [1.95, base + .8], [rB, base + 1.35]], red, { sides: n });
  lathe(b, 0, 0, [[rB, base + 1.35], [lerp(rB, rT, .5), base + H * .4], [rT, g - .7]], red, { sides: n });
  lathe(b, 0, 0, [[rT, g - .7], [1.5, g - .5], [2.2, g - .08]], sh, { sides: n }); lathe(b, 0, 0, [[2.2, g - .08], [2.3, g - .08], [2.3, g + .14], [0, g + .14]], red, { sides: n, smooth: false });
  // gallery rail
  for (const y of [.55, 1.05]) tube(b, Array.from({ length: k0 * 2 + 1 }, (_, i) => [2.16 * cos(i / k0 * PI), g + .14 + y, 2.16 * sin(i / k0 * PI)]), .035, red, { sides: q });
  for (let i = 0; i < 12; i++) { const a = i / 6 * PI; tube(b, [[2.16 * cos(a), g + .1, 2.16 * sin(a)], [2.16 * cos(a), g + 1.2, 2.16 * sin(a)]], .035, red, { sides: q }); }
  // lantern: low drum, glass with bars, dome, vent and rod
  const L = H * .27 - .14, y = g + .14;
  lathe(b, 0, 0, [[1.02, y], [1.02, y + L * .3]], red, { sides: 16 }); lathe(b, 0, 0, [[.9, y + L * .3], [.9, y + L * .64]], '#cfe0dc', { sides: 16, bucket: LIT });
  for (let i = 0; i < 8; i++) { const a = i / 4 * PI; tube(b, [[.95 * cos(a), y + L * .3, .95 * sin(a)], [.95 * cos(a), y + L * .64, .95 * sin(a)]], .045, red, { sides: q }); }
  lathe(b, 0, 0, [[1.18, y + L * .62], [1.18, y + L * .68], [1.0, y + L * .76], [.6, y + L * .87], [.18, y + L * .92], [.18, y + L * .97], [0, y + L]], red, { sides: 16 });
  tube(b, [[.75, y + L * .3, .75], [.75, y + L * 1.12, .75]], .03, '#d8d8d4', { sides: 4 });
  // door to the shore, small windows above it, ladder to the gallery on the harbour side
  const door = wallFrame([.55, 1.98], [-.55, 1.98]); rib(b, door, -.14, 1.24, base, base + 2.32, -.6, .06, sh); pane(b, door, .06, 1.04, base + .04, base + 2.1, .1, '#dcd9d0'); pane(b, door, .14, .22, base + 1, base + 1.12, .14, '#55585a');
  for (const k of [.36, .52]) { const r = lerp(rB, rT, k * 1.2), w = wallFrame([.3, r + .03], [-.3, r + .03]); rib(b, w, 0, .6, base + H * k, base + H * k + .95, -.4, .05, sh); pane(b, w, .09, .51, base + H * k + .1, base + H * k + .85, .08, '#31444e', GLASS); }
  for (const s of [-.24, .24]) tube(b, [[1.95, base + .3, s], [1.5, g - .8, s], [2.32, g - .1, s], [2.32, g + 1.1, s]], .03, '#d5d3cc', { sides: 4 });
  for (let i = 0; i < 14; i++) { const t = i / 14, x = lerp(1.95, 1.5, t); tube(b, [[x, lerp(base + .3, g - .8, t), -.24], [x, lerp(base + .3, g - .8, t), .24]], .025, '#d5d3cc', { sides: 3 }); }
  // steps from the walkway to the foot
  stairs(b, -1.1, 1.1, 3.1, deck, base, con, { tread: .32 });
}

// Breakwater with its light. y 0 is the sea, the tower stands at the origin, arm is the middle of the walkway from there to the shore
// [[x, z], ...] with the open sea on its right hand side seen from the tower. sea, head: width of the mound of wave breaker blocks along the
// arm and round the light. ramp: metres at the shore end over which the walkway comes down to end.
function breakwater(b, { H, deck, base, arm, red, halfW, sea, head, ramp, end, blocks = 150, slim = false }) {
  const con = '#b3afa5', con2 = '#9d998f', deep = '#c4c0b6', P = smooth(arm, 5), D = along(P), S = [0]; P.forEach((p, i) => { if (i) S.push(S[i - 1] + hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1])); });
  const L = S[S.length - 1], Y = P.map((_, i) => (S[i] > L - ramp ? lerp(deck, end, (S[i] - L + ramp) / ramp) : deck)), N = D.map(([x, z]) => [-z, x]); // N to the sea
  const at = (i, d, y) => [P[i][0] + N[i][0] * d, y, P[i][1] + N[i][1] * d], coll = [];
  // walkway in lengths, quay wall on the harbour side, wave wall with a coping on the sea side
  for (let i = 0; i + 1 < P.length; i++) {
    const j = i + 1, w = halfW, y = Y[i], z = Y[j], tone = i % 2 ? con : '#aba79c';
    upQuad(b, at(i, -w, y), at(j, -w, z), at(j, w, z), at(i, w, y), tone);
    b.pushQuad(WALL, at(i, -w, -7), at(j, -w, -7), at(j, -w, z), at(i, -w, y), i % 2 ? con2 : '#948f85'); b.pushQuad(WALL, at(i, -w - .02, y - .5), at(j, -w - .02, z - .5), at(j, -w - .02, z), at(i, -w - .02, y), deep);
    b.pushQuad(WALL, at(j, w, -7), at(i, w, -7), at(i, w, y), at(j, w, z), con2);
    if (S[i] > L - ramp) continue;
    const h = 1.5, u = w - .7; b.pushQuad(WALL, at(i, u, y), at(j, u, z), at(j, u, z + h), at(i, u, y + h), con); b.pushQuad(WALL, at(j, w, z), at(i, w, y), at(i, w, y + h), at(j, w, z + h), con2);
    upQuad(b, at(i, u - .08, y + h), at(j, u - .08, z + h), at(j, w + .08, z + h), at(i, w + .08, y + h), deep); b.pushQuad(WALL, at(i, u - .08, y + h - .2), at(j, u - .08, z + h - .2), at(j, u - .08, z + h), at(i, u - .08, y + h), deep);
    b.pushQuad(WALL, at(i, u - .02, y), at(j, u - .02, z), at(j, u - .02, z + .3), at(i, u - .02, y + .3), con2);
    coll.push({ pts: [[i, -w], [j, -w], [j, w], [i, w]].map(([k, d]) => { const v = at(k, d, 0); return [v[0], v[2]]; }), h: deck });
  }
  // round end that carries the tower
  const E = ellipse(0, 0, halfW + .3, halfW + .3, 24); prism(b, E, -7, deck + .02, con2, { roofHex: con }); lightTower(spun(b, Math.atan2(D[1][0], D[1][1])), { H, deck: deck + .02, base, red, slim });
  coll.push({ pts: ellipse(0, 0, halfW + .3, halfW + .3, 12), h: deck }, { pts: ellipse(0, 0, 2.2, 2.2, 8), h: base + 9 });
  // mound: stations from the shore along the sea side, round the light, and a short way back on the harbour side
  const M = [], F = D[0].map(v => -v); // forward, away from the shore
  for (let i = P.length - 1; i > 0; i--) { if (S[i] > L - ramp * .4) continue; M.push([[at(i, halfW, 0)[0], at(i, halfW, 0)[2]], [at(i, halfW + sea, 0)[0], at(i, halfW + sea, 0)[2]]]); }
  for (let i = 0; i <= 18; i++) { const t = i / 18 * PI, u = [N[0][0] * cos(t) + F[0] * sin(t), N[0][1] * cos(t) + F[1] * sin(t)], r = halfW + lerp(sea, head, min(1, t / .9)) * (t > 2.6 ? lerp(1, .85, (t - 2.6) / .54) : 1); M.push([[u[0] * halfW, u[1] * halfW], [u[0] * r, u[1] * r]]); }
  for (let i = 1; i < P.length && S[i] < 30; i++) { const w = head * .85 * max(0, 1 - S[i] / 24) ** .7 + 1.5; M.push([[at(i, -halfW, 0)[0], at(i, -halfW, 0)[2]], [at(i, -halfW - w, 0)[0], at(i, -halfW - w, 0)[2]]]); }
  const K = 7, hy = v => lerp(deck - .9, -2, max(0, (v - .22) / .78) ** 1.15), C = ['#8f8a7d', '#7d796d', '#9a9486', '#716d63', '#878275'], W = ['#4f5149', '#45483f', '#595a51'];
  const G = M.map(([p, q]) => Array.from({ length: K + 1 }, (_, k) => { const v = k / K; return [lerp(p[0], q[0], v) + (k && k < K ? (b.rng() - .5) * 1.3 : 0), hy(v) + (k ? (b.rng() - .5) * 1.1 : 0), lerp(p[1], q[1], v) + (k && k < K ? (b.rng() - .5) * 1.3 : 0)]; }));
  for (let i = 0; i + 1 < G.length; i++) for (let k = 0; k < K; k++) upQuad(b, G[i][k], G[i + 1][k], G[i + 1][k + 1], G[i][k + 1], pick(b, hy(k / K) < 1.2 ? W : C));
  // loose blocks on the mound, close together round the light
  let done = 0; const near = M.map(([p]) => hypot(...p)); for (let g = 0; done < blocks && g < 9000; g++) { const i = Math.floor(b.rng() * (M.length - 1)); if (b.rng() > (near[i] < 40 ? 1 : .28)) continue; const v = .06 + .72 * b.rng() ** .9, t = b.rng(), y = hy(v); const [p, q] = [M[i], M[i + 1]], X = j => lerp(lerp(p[0][j], q[0][j], t), lerp(p[1][j], q[1][j], t), v); tetrapod(b, X(0), y + .35, X(1), 1.75, pick(b, y < .6 ? ['#6c6d63', '#5f6158'] : ['#b3ad9d', '#a39d8e', '#928d80', '#bcb6a6']), slim ? (near[i] < 32 ? 4 : 3) : 5, slim); done++; }
  // bollards and lamps on the harbour side
  for (let i = 3, z = 0; i < P.length - 1; i++) { if (S[i] < z || S[i] > L - ramp) continue; z = S[i] + 14; const [x, , c] = at(i, -halfW + .5, 0); lathe(b, x, c, [[.26, deck], [.2, deck + .3], [.34, deck + .42], [.3, deck + .55], [0, deck + .58]], '#3c4144', { sides: 8 });
    if (i % 2) { const [u, , v] = at(i, halfW - 1, 0), [m, , n] = at(i, halfW - 2.6, 0); tube(b, [[u, deck, v], [u, deck + 5.2, v], [m, deck + 5.7, n]], .07, '#c9cccc', { sides: 5 }); box(b, m - .3, m + .3, n - .14, n + .14, deck + 5.58, deck + 5.68, '#e9dfbd', { bottom: true }); } }
  // solar panel beside the light
  tube(b, [[2.6, base - .4, -1.6], [2.6, base + 1.5, -1.6]], .05, '#8e9294', { sides: 5 }); b.pushQuad(GLASS, [1.9, base + 1.35, -1.1], [3.3, base + 1.35, -1.1], [3.3, base + 2, -2], [1.9, base + 2, -2], '#27384f'); b.pushQuad(WALL, [3.3, base + 1.33, -1.1], [1.9, base + 1.33, -1.1], [1.9, base + 1.98, -2], [3.3, base + 1.98, -2], '#8e9294');
  return { coll, outline: [...M.map(m => m[1]), ...[...P.keys()].filter(i => S[i] >= 30 && i % 3 === 0).map(i => { const v = at(i, -halfW - 1, 0); return [v[0], v[2]]; }), (v => [v[0], v[2]])(at(P.length - 1, -halfW - 1, 0)), (v => [v[0], v[2]])(at(P.length - 1, halfW + 1, 0))] };
}

sites['boryeong-daecheon-lighthouse'] = async () => {
  const b = createHeritageBuilder({ seed: 5, emissive: [1, .25, .16], waterOpts: { rough: .15, metal: .2 } }), con = '#a9a59a';
  const { coll, outline } = breakwater(b, { H: 10, deck: 5.6, base: 7, halfW: 4, sea: 22, head: 26, ramp: 34, end: 1.4, blocks: 185, slim: true, red: '#b92a20',
    arm: [[0, 0], [-7, 5.2], [-22.5, 15.6], [-42.5, 33.8], [-60.7, 53.8], [-75.3, 77.5], [-85, 103], [-91, 130], [-95, 158], [-96, 190], [-96, 222]] });
  // the wider quay inside the bend, with the floating pontoon bridges' abutments and a yellow kerb
  const Q = [[-83, 112], [-70.5, 130], [-70.5, 222], [-92.5, 222], [-92.5, 160], [-89, 135]]; prism(b, Q, -7, 3, '#9a968b', { roofHex: con }); coll.push({ pts: Q, h: 3 });
  for (let z = 131; z < 221; z += 3) box(b, -70.75, -70.45, z, z + 1.7, 3, 3.28, (z / 3 | 0) % 2 ? '#d9b23a' : '#3d3d3b'); for (let z = 136; z < 220; z += 12) lathe(b, -71.6, z, [[.26, 3], [.2, 3.3], [.34, 3.42], [0, 3.58]], '#3c4144', { sides: 8 });
  await finishSite(b, { id: 'boryeong-daecheon-lighthouse', name: '보령 대천항 방파제등대', en: 'Daecheon Port Breakwater Lighthouse', gu: '충남 보령시', enGu: 'Boryeong, Chungnam', lat: 36.330927, lon: 126.505632, ry: 0, town: false, near: 2600, night: 2, coll, footprint: outline,
    notes: 'Documented: West Breakwater Light of Daecheon port, a round concrete tower 10 m high painted red at the end of the west breakwater, focal plane 17 m, red flash every 6 s, https://ibiblio.org/lighthouse/krbory.htm . Position of the light, course of the curved breakwater, width of the block mound and the quay inside the bend compared with satellite imagery; the earlier model stood about 100 m south among the boats. Tower profile, gallery, lantern, door, heights of walkway and quay above the sea (chosen so that the light comes to 17 m), wave wall, shape and number of blocks and fittings are estimates. The pontoons and boats are not modelled.' });
  farFrom('boryeong-daecheon-lighthouse', 450);
};
sites['fport-seocheon-hongwon'] = async () => {
  const b = createHeritageBuilder({ seed: 9, emissive: [1, .25, .16], waterOpts: { rough: .15, metal: .2 } });
  const { coll, outline } = breakwater(b, { H: 11, deck: 5.8, base: 7, halfW: 3.4, sea: 17, head: 21, ramp: 30, end: .35, red: '#c0311f', blocks: 130,
    arm: [[0, 0], [-6.5, 6.2], [-27, 31.4], [-46, 51.5], [-62, 69], [-72, 80], [-81, 88], [-98, 99], [-116.4, 108.5]] });
  // sea fishing pier: a winding timber deck on steel piles beyond the mound, two footbridges to the breakwater
  const y = 7, wood = ['#8a7358', '#7e694f', '#94795c'], steel = '#c3c7c7', T = smooth([[-43.5, -9, 1.6], [-46.5, -5, 3.6], [-53.7, 3.5, 3.8], [-64.6, 14.5, 4.3], [-72.8, 25.4, 3.2], [-81, 36.3, 3.9], [-89, 45.8, 4.2], [-99, 55, 4.3], [-105, 61, 2.4]], 5), D = along(T), at = (i, k) => [T[i][0] - D[i][1] * T[i][2] * k, T[i][1] + D[i][0] * T[i][2] * k];
  const rail = (p, q) => { for (const [h, r] of [[1.15, .05], [.8, .02], [.45, .02]]) tube(b, [[p[0], y + h, p[1]], [q[0], y + h, q[1]]], r, steel, { sides: 3 }); tube(b, [[p[0], y, p[1]], [p[0], y + 1.15, p[1]]], .045, steel, { sides: 4 }); };
  const gate = (x, z) => [[-53.7, 8], [-88, 49]].some(([u, v]) => hypot(x - u, z - v) < 2.4);
  for (let i = 0; i + 1 < T.length; i++) { const A = at(i, 1), B = at(i + 1, 1), C = at(i + 1, -1), E = at(i, -1), v = (p, h) => [p[0], y + h, p[1]]; upQuad(b, v(A, 0), v(B, 0), v(C, 0), v(E, 0), wood[i % 3]); const dn = [v(A, -.6), v(B, -.6), v(C, -.6), v(E, -.6)]; b.pushQuad(WALL, ...((B[1] - A[1]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[1] - A[1]) > 0 ? dn.reverse() : dn), '#5d6468');
    b.pushQuad(WALL, v(B, -.6), v(A, -.6), v(A, 0), v(B, 0), '#8d9496'); b.pushQuad(WALL, v(E, -.6), v(C, -.6), v(C, 0), v(E, 0), '#8d9496');
    b.pushQuad(WALL, v(A, -.6), v(B, -.6), v(B, 0), v(A, 0), '#8d9496'); b.pushQuad(WALL, v(C, -.6), v(E, -.6), v(E, 0), v(C, 0), '#8d9496');
    for (const k of [1, -1]) if (!gate((at(i, k)[0] + at(i + 1, k)[0]) / 2, (at(i, k)[1] + at(i + 1, k)[1]) / 2)) rail(at(i, k), at(i + 1, k));
    if (i % 5 === 2) { for (const k of [.6, -.6]) { const p = at(i, k); lathe(b, p[0], p[1], [[.36, -8], [.36, y - .6]], '#6d6f6b', { sides: 8 }); } const p = at(i, .62), q = at(i, -.62); tube(b, [[p[0], y - .8, p[1]], [q[0], y - .8, q[1]]], .2, '#6d7679', { sides: 4 }); }
    if (i % 8 === 4) { const p = at(i, 0); for (const [u, w] of [[-1.3, -.9], [1.3, -.9], [-1.3, .9], [1.3, .9]]) tube(b, [[p[0] + u, y, p[1] + w], [p[0] + u, y + 2.4, p[1] + w]], .05, steel, { sides: 4 }); for (const s of [1, -1]) upQuad(b, [p[0] - 1.6, y + 2.4, p[1] + s * 1.2], [p[0] + 1.6, y + 2.4, p[1] + s * 1.2], [p[0] + 1.6, y + 2.9, p[1]], [p[0] - 1.6, y + 2.9, p[1]], '#5f7f94'); } }
  for (const [p, q] of [[[-53, 9], [-31, 29]], [[-88, 50], [-67, 70]]]) { const d = [q[0] - p[0], q[1] - p[1]], l = hypot(...d), n = [-d[1] / l * 1.15, d[0] / l * 1.15], g = (t, k, h) => [p[0] + d[0] * t + n[0] * k, h, p[1] + d[1] * t + n[1] * k];
    for (let i = 0; i < 12; i++) upQuad(b, g(i / 12, 1, y - .02), g((i + 1) / 12, 1, y - .02), g((i + 1) / 12, -1, y - .02), g(i / 12, -1, y - .02), wood[i % 3]); for (const k of [1, -1]) { tube(b, [g(0, k, y - .3), g(1, k, y - .3)], .26, '#7b8387', { sides: 4 }); for (let i = 0; i < 12; i++) { const a = g(i / 12, k, 0), c = g((i + 1) / 12, k, 0); rail([a[0], a[2]], [c[0], c[2]]); } } const e = g(1, 0, 0); box(b, e[0] - 1.6, e[0] + 1.6, e[2] - 1.6, e[2] + 1.6, 4, y - .04, '#aaa69b'); }
  for (let i = 0; i + 5 < T.length; i += 5) coll.push({ pts: [at(i, 1), at(i + 5, 1), at(i + 5, -1), at(i, -1)], h: y });
 
  await finishSite(b, { id: 'fport-seocheon-hongwon', name: '서천 홍원항', en: 'Hongwon Port, Seocheon', gu: '충남 서천군', enGu: 'Seocheon, Chungnam', lat: 36.161448, lon: 126.50346, ry: 0, town: false, near: 2600, night: 2, yOff: .1, coll,
    footprint: [[20, -14], [6, -24], [-12, -20], [-38, -14], [-46, -15], [-60, 0], [-112, 58], [-108, 68], [-96, 74], [-120, 100], [-118, 116], [-80, 94], [-24, 36], [4, 24], [22, 8]],
    notes: 'Documented: West Breakwater Light of Hongwon port, a round concrete tower 11 m high painted red at the end of the west (main) breakwater, focal plane 18 m, two red flashes every 6 s, https://ibiblio.org/lighthouse/krguns.htm . Position of the light, course and width of the breakwater, the mound of blocks round its end and the winding fishing pier with two footbridges on the sea side compared with satellite imagery. Tower profile, gallery, lantern, door, heights of walkway and pier above the sea (chosen so that the light comes to 18 m), wave wall, blocks, piles, railings, shelters and fittings are estimates. The white east light, the marina and the boats are not modelled.' });
};

// ---- Anheung Narae footbridge: an S shaped walk between Sinjindo and the inner harbour under two white arches, and a round ramp on the east side ----
sites['fport-taean-anheung'] = async () => {
  const b = createHeritageBuilder({ seed: 21, emissive: [.55, .75, 1], waterOpts: { rough: .2, metal: .2 } }), coll = [];
  const steel = '#e2e4e1', steel2 = '#b9c0c3', con = '#b4b0a6', con2 = '#9a968d';
  // middle of the walk [east, south, height]: white deck, then the brown ramp that turns once to the left and passes below itself
  const A = smooth([[-137, 5.8, 11.3], [-131, 1.8, 11.35], [-121.6, -2.6, 11.5], [-109.8, -5, 11.7], [-98, -4.5, 11.9], [-80.2, -.2, 12.2], [-62.5, 2, 12.45], [-44.8, 2.8, 12.6], [-27, 3, 12.7], [-9, 1, 12.7], [6, -2.2, 12.65], [22.8, -10, 12.5], [38, -16.6, 12.3], [52, -23.2, 12], [67.6, -31.6, 11.6], [78.5, -39.2, 11.25], [87.6, -46.8, 10.9]], 4);
  const R = smooth([[87.6, -46.8, 10.9], [95.3, -53.5, 10.61], [103.4, -60.4, 10.31], [109.9, -66.6, 10.02], [113.6, -72.2, 9.72], [115, -78, 9.43], [113.2, -85.7, 9.09], [107, -91.5, 8.75], [98.2, -93.8, 8.37], [89.4, -91.7, 7.99], [82.5, -85.1, 7.61], [79.8, -76.4, 7.23], [81.7, -67.1, 6.85], [87.2, -60.4, 6.52], [94.7, -56.8, 6.22], [102.3, -56.2, 5.97], [109, -59.4, 5.72], [116.3, -65.2, 5.42], [124, -72, 5.17], [129, -77, 5.0]], 4);
  // one length of deck with side beams, rails and posts. hw half width of the walk
  const walk = (P, hw, boards, thick) => { const D = along(P), at = (i, k, h) => [P[i][0] - D[i][1] * k, P[i][2] + h, P[i][1] + D[i][0] * k];
    for (let i = 0; i + 1 < P.length; i++) { const j = i + 1; upQuad(b, at(i, hw, 0), at(j, hw, 0), at(j, -hw, 0), at(i, -hw, 0), boards[i % boards.length]);
      for (const s of [1, -1]) { const F = (d0, h0, d1, h1, hex, bk = WALL, out = true) => { const q = [at(i, s * d0, h0), at(j, s * d0, h0), at(j, s * d1, h1), at(i, s * d1, h1)]; b.pushQuad(bk, ...((s < 0) === out ? q.reverse() : q), hex); };
        F(hw + .55, -.55, hw + .3, .14, steel); F(hw + .3, .14, hw, .14, steel); F(hw, .14, hw, 0, steel, WALL, true); F(hw * .45, -thick, hw + .55, -.55, steel2); F(hw + .57, -.5, hw + .5, -.3, '#9fc4d8', LIT);
        for (const [h, r] of [[1.2, .05], [.85, .02], [.5, .02]]) tube(b, [at(i, s * (hw + .12), h), at(j, s * (hw + .12), h)], r, h > 1 ? steel : '#c8cdce', { sides: h > 1 ? 4 : 3 });
        tube(b, [at(i, s * (hw + .12), .1), at(i, s * (hw + .12), 1.2)], .035, steel, { sides: 3 }); }
      const u = [at(i, -hw * .45, -thick), at(j, -hw * .45, -thick), at(j, hw * .45, -thick), at(i, hw * .45, -thick)]; b.pushQuad(WALL, ...u, steel2); }
    return at; };
  const deck = walk(A, 2.4, ['#d8cdb0', '#d2c6a7'], 1.35); walk(R, 1.85, ['#74483c', '#6b4137'], .9);
  // arches: single white box ribs in upright planes that cross over the curved deck, [east, south, height] of the middle of the rib
  const arch = (P, w, h) => { const Q = smooth(P, 5), D = along(Q), n = Q.length - 1, ring = i => { const [x, z, y] = Q[i], a = Q[max(0, i - 1)], c = Q[min(n, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), t = [(c[0] - a[0]) / l, (c[2] - a[2]) / l, (c[1] - a[1]) / l], e = [-D[i][1], 0, D[i][0]], m = [e[1] * t[2] - e[2] * t[1], e[2] * t[0] - e[0] * t[2], e[0] * t[1] - e[1] * t[0]], k = 1 + .35 * abs(2 * i / n - 1) ** 2;
      return [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([p, q]) => [x + e[0] * w * p * k + m[0] * h * q * k, y + m[1] * h * q * k, z + e[2] * w * p * k + m[2] * h * q * k]); };
    const G = Q.map((_, i) => ring(i)); for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const j = (k + 1) % 4; b.pushQuad(WALL, G[i][k], G[i][j], G[i + 1][j], G[i + 1][k], k % 2 ? '#d3d7d6' : '#eceeea'); }
    return Q; };
  const bow = (p, q, H) => Array.from({ length: 13 }, (_, i) => { const v = -cos(i / 12 * PI), t = (v + 1) / 2, y = lerp(p[2], q[2], t); return [lerp(p[0], q[0], t), lerp(p[1], q[1], t), y + (H - (p[2] + q[2]) / 2) * (1 - abs(v) ** 2.25)]; });
  const E = arch(bow([-4.5, 5.8, 10.2], [89.5, -51.8, 3.4], 39.5), 1.35, 1.1), W = arch(bow([-97, -9.6, 2.4], [-11, 5.8, 10.2], 31), 1.2, 1);
  // hangers from the ribs down to the north edge of the deck
  for (const Q of [E, W]) for (let i = 8; i < Q.length - 8; i += 2) { const p = Q[i]; let m = 0, d = 1e9; A.forEach((a, k) => { const v = hypot(a[0] - p[0], a[1] - p[1]); if (v < d) { d = v; m = k; } }); const e = deck(m, p[1] < A[m][1] ? -2.8 : 2.8, .1); if (p[2] > e[1] + 3) tube(b, [[p[0], p[2] - .6, p[1]], e], .055, '#e8ebea', { sides: 3 }); }
  // big middle pier with its steel saddle, piers where the arches come down, columns below the ends and the ramp
  const oval = (x, z, a, r, t, y0, y1, hex) => { const c = cos(a), s = sin(a), P = ellipse(0, 0, 1, 1, 20).map(([u, v]) => [u * r + 0, Math.sign(v) * (abs(v) * r + t)]).map(([u, v]) => [x + u * c + v * s, z - u * s + v * c]); prism(b, P, y0, y1, hex, { roofHex: con, bottom: y0 > 0 }); return P; };
  // middle pier: white block that widens upwards on a dark foot; the outer ends of the ribs stand on low white wedges
  const cup = (x, z, a, lo, hi, y0, y1, hex, top = hex) => { const c = cos(a), n = sin(a), at = ([p, q], y) => [x + p * c + q * n, y, z - p * n + q * c], C = [[1, 1], [1, -1], [-1, -1], [-1, 1]], g = (S, k, y) => at([C[k % 4][0] * S[0], C[k % 4][1] * S[1]], y);
    for (let k = 0; k < 4; k++) b.pushQuad(WALL, g(lo, k, y0), g(lo, k + 1, y0), g(hi, k + 1, y1), g(hi, k, y1), k % 2 ? shadeW : hex); upQuad(b, g(hi, 0, y1), g(hi, 1, y1), g(hi, 2, y1), g(hi, 3, y1), top); }, shadeW = '#cdd2d2';
  coll.push({ pts: oval(-7.5, 4, .25, 4.2, 4.6, -9, 1.7, '#4f5452'), h: 1.7 }, { pts: oval(-7.5, 4, .25, 2, 3, 1.7, 2.4, '#dfe2e0'), h: 9.5 }); cup(-7.5, 4, .25, [2.3, 3.6], [5.2, 5.2], 2.4, 9.9, '#e3e6e3');
  for (const [x, z, a] of [[-97.4, -9.7, -.18], [90, -52.1, .55]]) { coll.push({ pts: oval(x, z, a, 3.4, 3.2, -9, 1.5, '#55595a'), h: 1.5 }); cup(x, z, a, [4.6, 3.6], [2.5, 2.1], 1.5, x < 0 ? 3 : 4.6, '#e3e6e3'); }
  for (const [x, z, top] of [[-121.6, -2.6, 10.1], [-95, -4, 10.5], [88, -46.6, 9.9], [105, -61.8, 9.35], [114.6, -80, 8.4], [98.2, -93.8, 7.45], [80, -78, 6.4], [84.5, -63, 5.7]]) { lathe(b, x, z, [[1.3, -9], [1.3, .8], [.75, .8], [.75, top - .9], [1.5, top - .2], [1.5, top]], ['#6d706d', '#d5d8d6', '#d5d8d6', '#dfe2e0', '#dfe2e0'], { sides: 12, smooth: false }); coll.push({ pts: ellipse(x, z, .8, .8, 8), h: top - 1 }); }
  // west end: round lookout with a timber floor and a ring bench, solid base in the slope
  { const x = -141.5, z = 9.4, y = 11.25; prism(b, ellipse(x, z, 7.4, 7.4, 32), 0, y, con, { roofHex: '#b9805a' }); lathe(b, x, z, [[2.6, y], [2.6, y + .06], [0, y + .06]], ['#c9c0ae', '#c9c0ae'], { sides: 24, smooth: false }); coll.push({ pts: ellipse(x, z, 7.4, 7.4, 12), h: y });
    const arc = ellipse(x, z, 7.1, 7.1, 26, -.25, 3.9); for (let i = 0; i < 25; i++) { const [p, q] = [arc[i], arc[i + 1]]; for (const h of [1.15, .8, .45]) tube(b, [[p[0], y + h, p[1]], [q[0], y + h, q[1]]], h > 1 ? .05 : .02, steel, { sides: 3 }); tube(b, [[p[0], y, p[1]], [p[0], y + 1.15, p[1]]], .04, steel, { sides: 3 }); }
    lathe(b, x, z, [[5.7, y + .45], [5.1, y + .45]], '#8e6547', { sides: 18, a0: .2, a1: 3.3, smooth: false }); lathe(b, x, z, [[5.7, y], [5.7, y + .45]], '#9c9789', { sides: 18, a0: .2, a1: 3.3 }); lathe(b, x, z, [[5.1, y + .45], [5.1, y]], '#9c9789', { sides: 18, a0: .2, a1: 3.3 }); }
  // east end: brown platform at the harbour street, name stone
  { const P = [[125, -74.5], [130.5, -69.5], [135.5, -75.5], [130.5, -81.5]]; prism(b, P, -8, 4.98, con2, { roofHex: '#7a6350' }); box(b, 133.4, 134, -80, -76.6, 4.6, 6.5, '#c9c4b8'); letters(b, '안흥나래교', { x: 134.02, y: 5.25, z: -78.3, h: .5, hex: '#3f4a50', dir: [0, -1], depth: .05 }); }
  await finishSite(b, { id: 'fport-taean-anheung', name: '태안 안흥항', en: 'Anheung Port, Taean', gu: '충남 태안군', enGu: 'Taean, Chungnam', lat: 36.677195, lon: 126.15413, ry: 0, town: false, yOff: .6, near: 3200, night: 1.4, lines: true,
    footprint: [[-150, 16], [-150, 0], [-110, -13], [-70, -16], [-20, -8], [20, -32], [60, -50], [77, -62], [74, -80], [84, -97], [105, -98], [118, -84], [134, -86], [140, -74], [122, -58], [90, -38], [50, -14], [10, 4], [0, 14], [-14, 14], [-60, 10], [-100, 4], [-128, 10], [-136, 18]], coll,
    notes: 'The footbridge of Anheung port (Anheung Narae bridge). Documented: a sea footbridge between Sinjindo and the inner harbour whose shape follows a gull with its wings spread, https://info.koreacharts.com/tour/en/4247568/contents.html ; planned as a two-span arch bridge 300 m long in the form of a rising gull, http://www.ccnnews.co.kr/news/articleView.html?idxno=47068 . Course of the S shaped deck, the two white ribs on the north side, their hangers, the round ramp at the east end that passes below itself, the round lookout at the west end, piers and colours of the decks compared with satellite imagery; fronts compared with public photographs, which show upright ribs crossing over the curved deck, the eastern one clearly higher, a white middle pier that widens upwards, white wedges at the outer feet, white columns and a red brown ramp. Estimates: all heights (deck about 12 m above the sea, crowns of the ribs 40 and 31 m, judged from the proportions in the photographs), section of ribs and deck, columns, railings and lighting.' });
};

// ---- Mallipo observation tower: a blue and cream saucer on one white slab, a green glass lift shaft and an open stair behind it ---
sites['beach-taean-mallipo'] = async () => {
  const b = createHeritageBuilder({ seed: 31, emissive: [.75, .42, .85], waterOpts: { rough: .1, metal: .35 } });
  const white = '#e2e2dd', shade = '#c9cbc8', blue = '#3f86bd', deep = '#2c6699', cream = '#d9d2c0', wood = '#7c5a4f', dark = '#54382f', green = '#7fae9f', violet = '#8b8490', Y1 = 29.6;
  // timber terrace on a boulder bank: boards, slatted apron, brown railing
  const T = [[-13, 10.5], [15.5, 8], [15.5, -8.5], [-9.5, -8.5]]; prism(b, T, -9, 0, '#8f8b82', { roofHex: wood });
  for (let i = 0; i < 24; i++) { const x = -12 + i * 1.16, z1 = 10.3 - (x + 13) * .0877, z0 = x < -9.5 ? 10.5 - (x + 13) * 5.43 : -8.4; if (z1 - z0 > .5) flat(b, rect(x, x + .56, z0, z1), .012, i % 3 ? '#856257' : '#745247'); }
  for (let i = 0; i < 4; i++) { const p = T[i], q = T[(i + 1) % 4], f = wallFrame(...(i === 3 ? [p, q] : [p, q])), L = hypot(q[0] - p[0], q[1] - p[1]), g = (t, y) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t], n = round(L / 1.9), gap = i === 3;
    b.pushQuad(WALL, g(0, -1.7), g(1, -1.7), g(1, .02), g(0, .02), dark); b.pushQuad(WALL, g(1, -1.7), g(0, -1.7), g(0, .02), g(1, .02), dark);
    for (let k = 0; k <= n; k++) { if (gap && k > n * .3 && k < n * .55) continue; tube(b, [g(k / n, 0), g(k / n, 1.25)], .075, dark, { sides: 4 }); }
    for (const [t0, t1] of gap ? [[0, .31], [.55, 1]] : [[0, 1]]) { for (const [y, r] of [[1.18, .07], [.2, .045]]) tube(b, [g(t0, y), g(t1, y)], r, dark, { sides: 4 }); const m = round(L * (t1 - t0) / .55); for (let k = 0; k < m; k++) { const a = g(t0 + (t1 - t0) * k / m, .2), c = g(t0 + (t1 - t0) * (k + .5) / m, 1.18); b.pushTri(WALL, a, g(t0 + (t1 - t0) * (k + .16) / m, .2), c, wood); b.pushTri(WALL, g(t0 + (t1 - t0) * (k + .16) / m, .2), a, c, wood); } } }
  for (let i = 0; i < 40; i++) { const u = b.rng(), side = i % 4 === 3, x = side ? 15.6 + b.rng() * 1.4 : -13 + 29 * u, z = side ? -7 + 14 * u : 10.4 - (x + 13) * .0877 + b.rng() * 1.5, r = .6 + b.rng() * .55, y = -2.2 - b.rng() * 1.5; lathe(b, x, z, [[r * .8, y - 1.2], [r, y - .1], [r * .6, y + r * .6], [0, y + r * .75]], pick(b, ['#a7a49c', '#95928a', '#b5b1a7', '#87857e']), { sides: 5, a0: u * 6, a1: u * 6 + 2 * PI, smooth: false }); }
  // steps from the road on the land side
  for (let i = 0; i < 8; i++) { const x = -11.6 - i * .36, y = -.18 * i; box(b, x - .36, x, -1.6, 3, -6, y - .02, i % 2 ? '#8d8b84' : '#a09d95'); }
  // ground floor shop under a flat blue roof
  const S = [-6.2, 4.6, -7.4, .8]; box(b, ...S, 0, 3.5, violet); box(b, -7.1, 5.5, -8.3, 1.9, 3.5, 4.25, blue, { roofHex: '#4a93c8', bottom: true }); box(b, -7.15, 5.55, -8.35, 1.95, 3.5, 3.62, deep, { bottom: true });
  windows(b, [4.6, .8], [-6.2, .8], { y0: 0, floors: 1, fh: 3.4, bay: 1.8, sill: .5, head: .5, gap: .22, glass: '#44606e', frame: '#d8dad8', lit: .5 }); windows(b, [-6.2, .8], [-6.2, -7.4], { y0: 0, floors: 1, fh: 3.4, bay: 2, sill: .5, head: .5, gap: .3, glass: '#44606e', frame: '#d8dad8', lit: .5 }); windows(b, [4.6, -7.4], [4.6, .8], { y0: 0, floors: 1, fh: 3.4, bay: 2.7, sill: 1, head: .6, gap: .9, glass: '#44606e', frame: '#d8dad8', lit: .3 });
  { const f = wallFrame([-3.4, .84], [-5.6, .84]); pane(b, f, 0, 2.2, .02, 2.6, .08, '#6f8d99', LIT); for (const u of [0, 1.06, 2.12]) rib(b, f, u, u + .08, .02, 2.6, .06, .14, '#e4e6e4', { under: false }); }
  // the slab: 4.8 m wide, sweeping forward towards its foot
  { const z = y => 2.5 + 1.5 * (1 - y / Y1) ** 2.2, w = y => 2.28 + .2 * (1 - y / Y1) ** 2, n = 12, t = 1.05; for (let i = 0; i < n; i++) { const [p, q] = [i, i + 1].map(k => (Y1 + 1.5) * k / n), [W, V] = [w(min(p, Y1)), w(min(q, Y1))], [a, c] = [z(min(p, Y1)), z(min(q, Y1))];
      b.pushQuad(WALL, [-W, p, a], [W, p, a], [V, q, c], [-V, q, c], white); b.pushQuad(WALL, [W, p, a - t], [-W, p, a - t], [-V, q, c - t], [V, q, c - t], shade); b.pushQuad(WALL, [W, p, a], [W, p, a - t], [V, q, c - t], [V, q, c], shade); b.pushQuad(WALL, [-W, p, a - t], [-W, p, a], [-V, q, c], [-V, q, c - t], shade); } }
  // glass lift shaft: green panes between white transoms
  { const P = [[1.9, 1.35], [1.9, -2.6], [.9, -3.5], [-3.1, -3.5], [-4.1, -2.6], [-4.1, .4], [-3.1, 1.35]]; prism(b, P, 3.4, Y1 + 1, green, { bucket: GLASS, top: false });
    outward(P).forEach((p, i, Q) => { const q = Q[(i + 1) % Q.length], f = wallFrame(p, q), n = max(1, round(f.L / 1.5)); if (f.L < .1) return; for (let k = 0; k <= n; k++) pane(b, f, max(0, f.L * k / n - .05), min(f.L, f.L * k / n + .05), 4.2, Y1 + 1, .04, '#dfe5e1'); for (let y = 6.2; y < Y1; y += 1.95) pane(b, f, 0, f.L, y, y + .1, .05, '#c4d3cb', LIT); }); }
  // open stair behind the shaft: landings to the left and right, white flights between them
  { const L = [[-1, 4.25], [1, 7.2], [-1, 10.6], [1, 14.5], [-1, 18.4], [1, 22.3], [-1, 26.1], [1, 29]], rail = (p, q) => { for (const h of [1.1, .55]) tube(b, [[p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]]], .035, '#6a7375', { sides: 3 }); };
    L.forEach(([s, y], i) => { const x0 = s < 0 ? -5.5 : 1.9, x1 = s < 0 ? -4.1 : 3.2; if (i) { box(b, x0, x1, -5.1, s < 0 ? 1.2 : -.4, y - .3, y, white, { bottom: true }); const o = s < 0 ? x0 + .06 : x1 - .06, e = s < 0 ? 1.1 : -.5; rail([o, y, -5], [o, y, e]); rail([o, y, e], [s < 0 ? x1 : x0, y, e]); for (const z of [-5, -3, -1, e]) tube(b, [[o, y, z], [o, y + 1.1, z]], .035, '#6a7375', { sides: 3 }); }
      if (i + 1 < L.length) { const v = L[i + 1][1], a = s < 0 ? -4.1 : 1.9, c = -a - 2.2, Q = (x, h, z) => [x, h, z]; for (const [h, up] of [[0, 1], [-.3, 0]]) { const q = [Q(a, y + h, -3.7), Q(c, v + h, -3.7), Q(c, v + h, -5), Q(a, y + h, -5)]; const o = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; b.pushQuad(WALL, ...(o === !!up ? q : q.reverse()), up ? '#9aa19f' : white); }
        for (const z of [-3.7, -5]) { const q = [Q(a, y - .35, z), Q(c, v - .35, z), Q(c, v + .2, z), Q(a, y + .2, z)]; b.pushQuad(WALL, ...q, white); b.pushQuad(WALL, ...q.reverse(), white); } rail([a, y, -5], [c, v, -5]); } }); }
  // saucer: cream bowl, blue band, window ring leaning out, shallow blue dome, mast on a small housing
  const cx = -1.1, cz = -1, N = 48; lathe(b, cx, cz, [[0, Y1 - .5], [2.6, Y1 - .35], [4.4, Y1 + .35], [5.9, Y1 + 1.5], [6.9, Y1 + 3]], cream, { sides: N });
  lathe(b, cx, cz, [[6.9, Y1 + 3], [7.35, Y1 + 3.05], [7.4, Y1 + 3.75], [7.15, Y1 + 3.85]], [deep, blue, '#5a9fce'], { sides: N, smooth: false }); lathe(b, cx, cz, [[7.1, Y1 + 3.85], [7.3, Y1 + 6]], '#5b7f8d', { sides: N, bucket: (k, i) => (i % 6 === 2 ? LIT : GLASS) });
  for (let i = 0; i < 24; i++) { const a = i / 12 * PI; tube(b, [[cx + 7.14 * cos(a), Y1 + 3.8, cz + 7.14 * sin(a)], [cx + 7.34 * cos(a), Y1 + 6.05, cz + 7.34 * sin(a)]], .07, '#dfe4e4', { sides: 4 }); } lathe(b, cx, cz, [[7.2, Y1 + 4.95], [7.24, Y1 + 5.02]], '#dfe4e4', { sides: N });
  lathe(b, cx, cz, [[7.3, Y1 + 6], [7.5, Y1 + 6.02], [7.5, Y1 + 6.3], [7.2, Y1 + 6.4]], [deep, blue, blue], { sides: N, smooth: false }); lathe(b, cx, cz, [[7.2, Y1 + 6.4], [5.6, Y1 + 7.1], [3.4, Y1 + 7.65], [1.2, Y1 + 7.88], [0, Y1 + 7.9]], '#5c9fd0', { sides: N });
  for (let i = 0; i < 12; i++) { const a = i / 6 * PI; tube(b, [[7.2, 6.43], [5.6, 7.13], [3.4, 7.68], [1.2, 7.9]].map(([r, y]) => [cx + r * cos(a), Y1 + y, cz + r * sin(a)]), .04, '#3d7fb2', { sides: 3 }); }
  for (const x of [-.6, .6]) for (const z of [-.6, .6]) tube(b, [[cx + x, Y1 + 7.7, cz + z], [cx + x, Y1 + 9.2, cz + z]], .06, '#4b5458', { sides: 4 }); box(b, cx - .75, cx + .75, cz - .75, cz + .75, Y1 + 8.8, Y1 + 9.3, '#59646a', { bottom: true }); tube(b, [[cx, Y1 + 9.3, cz], [cx, Y1 + 13.2, cz]], .05, '#8c9498', { sides: 4 });
  // benches and lamps on the terrace
  for (const [x, z] of [[-8.6, 5.2], [-4.6, 6.8], [8.4, 5.4], [11.6, 2], [10.6, -4]]) { box(b, x - .9, x + .9, z - .4, z + .4, .68, .78, '#a5744e', { bottom: true }); for (const s of [-.75, .75]) { box(b, x - .8, x + .8, z + s - .16, z + s + .16, .4, .47, '#a5744e', { bottom: true }); } for (const s of [-.6, .6]) box(b, x + s - .05, x + s + .05, z - .8, z + .8, 0, .68, '#6d4b36'); }
  for (const [x, z] of [[-11.6, 9.6], [14.8, 7.4], [3.2, 8.4]]) { tube(b, [[x, 0, z], [x, 4.2, z]], .07, '#3f4648', { sides: 5 }); lathe(b, x, z, [[.1, 4.2], [.26, 4.3], [.22, 4.65], [0, 4.72]], '#e9dfbd', { sides: 8, bucket: LIT }); }
  await finishSite(b, { id: 'beach-taean-mallipo', clear: 14, name: '태안 만리포 전망타워', en: 'Mallipo Observation Tower, Taean', gu: '충남 태안군', enGu: 'Taean, Chungnam', lat: 36.78342, lon: 126.14111, ry: -2.674, town: false, near: 3000, night: 1.5, lines: true,
    footprint: [[-14, 11.5], [16, 9], [16, -9], [-10, -9]], coll: [[...S, 4.2], [-2.4, 2.4, 1.5, 3.6, 30], [-4, 1.9, -3.5, 1.3, 30]],
    notes: 'The observation tower of Mallipo beach. Documented: 37.5 m high and 15 m across, opened on 3 July 2021, a shop on the ground floor, evening lighting in orange, magenta, purple and blue, https://www.dailycc.net/news/articleView.html?idxno=651328 ; one lift, https://www.imetalart.co.kr/taean-observatory . Fronts compared with public photographs, https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=b851cccd-0058-4780-8120-bfa38c9833a7 : one white slab that carries a cream saucer with a blue band, a ring of windows and a shallow blue dome, a green glass shaft with an open white stair behind the slab, a low building with a flat blue roof and a brown timber terrace on boulders. The place moved about 850 m from the wet sand of the beach to the coordinates given for the tower, https://info.koreacharts.com/tour/en/4199428/contents.html . The tower is not in the building map and the satellite imagery is older than the tower: it shows a freshly cleared strip of ground about 15 m east of those coordinates, on which the model stands (position good to about 15 m). Heights of the parts, the back of the tower, the stair, size of building and terrace, windows and furniture are estimates; the slab faces along the beach as in the photograph, exact heading estimated. Modelled by hand.' });
};

// ---- Chollipo arboretum: the memorial hall of the founder, two wings under thatch-shaped roofs ------------------------------
sites['arboretum-chollipo'] = async () => {
  const b = createHeritageBuilder({ seed: 41, emissive: [.95, .7, .38], waterOpts: { rough: .1, metal: .1 } });
  const wall = '#ddd6c6', timber = '#5e4430', timber2 = '#7a5a3f', stone = '#99938a', glass = '#3f5058', G = ['#c9a86c', '#bf9e63', '#d0b077', '#b8975d'];
  // roof like a heap of thatch: a full round body with soft corners, thick eaves that dip at the corners
  const thatch = (cx, cz, a, c, y, h) => {
    const K = 9, sup = t => { const C = cos(t), S = sin(t); return [Math.sign(C) * abs(C) ** (2 / K), Math.sign(S) * abs(S) ** (2 / K)]; };
    const N = 40, M = 9, hexAt = (u, v) => G[(round(v * M) * 5 + round(u * N) * round(u * N) + round(u * N * .37)) % 4];
    const f = (u, v) => { const [p, q] = sup(-u * 2 * PI), k = 1 - v; // shrinks to a short ridge along x
      const X = (p * (a - c * v ** 1.15 * .42)), Z = q * c * (1 - v ** 1.15); return [cx + X, y + h * sin(v * PI / 2) ** .92 - .22 * (abs(p) * abs(q)) ** 6 * k, cz + Z]; };
    sheet(b, f, N, M, hexAt);
    // thick rounded edge and soffit
    sheet(b, (u, v) => { const [p, q] = sup(-u * 2 * PI), t = v * PI / 2, d = .3 * (1 - sin(t)); return [cx + p * (a - d), y - .46 * (1 - v) - .22 * (abs(p) * abs(q)) ** 6, cz + q * (c - d)]; }, N, 3, '#6a5945');
    sheet(b, (u, v) => { const [p, q] = sup(u * 2 * PI), k = 1 - v * .35; return [cx + p * (a - .3) * k, y - .46 + .16 * v - .22 * (abs(p) * abs(q)) ** 6 * (1 - v), cz + q * (c - .3) * k]; }, N, 1, '#6b5038');
    // straw ropes over the ridge
    for (const s of [-.62, -.2, .2, .62]) { const X = cx + s * (a - c * .55), P = []; for (let i = 0; i <= 14; i++) { const t = -1 + i / 7, v = (1 - abs(t)) ; const z = Math.sign(t) * c * (1 - v ** 1.15), yy = y + h * sin(v * PI / 2) ** .92; P.push([X, yy + .05, cz + z]); } tube(b, P, .045, '#5b4c39', { sides: 4 }); }
  };
  // lattice window with timber frame
  const win = (f, u0, u1, y0, y1, lit) => { rib(b, f, u0 - .12, u1 + .12, y0 - .12, y1 + .12, 0, .08, timber); pane(b, f, u0, u1, y0, y1, .1, lit ? '#cbb48a' : glass, lit ? LIT : GLASS); const n = max(2, round((u1 - u0) / .55)); for (let i = 1; i < n; i++) { const u = lerp(u0, u1, i / n); pane(b, f, u - .025, u + .025, y0, y1, .12, timber2); } for (const t of [.33, .67]) pane(b, f, u0, u1, lerp(y0, y1, t) - .02, lerp(y0, y1, t) + .02, .12, timber2); };
  const wing = (x0, x1, z0, z1, h1, h2, rise) => {
    box(b, x0 - .5, x1 + .5, z0 - .5, z1 + .5, -4, .35, stone, { roofHex: '#aaa59b' });
    const P = rect(x0, x1, z0, z1); prism(b, P, .35, h2 + .5, wall);
    for (const [i, p] of outward(P).entries()) { const q = outward(P)[(i + 1) % 4], f = wallFrame(p, q), n = max(2, round(f.L / 2.75));
      for (let k = 0; k <= n; k++) { const u = lerp(.13, f.L - .13, k / n); rib(b, f, u - .13, u + .13, .35, h2 + .3, 0, .1, timber, { under: false }); }
      for (const y of [h1 - .14, h2 - .1]) rib(b, f, 0, f.L, y, y + .28, 0, .13, timber2);
      const back = f.at(0, 0, 1)[2] < z0; // fewer openings behind
      for (let k = 0; k < n; k++) { const a = lerp(.13, f.L - .13, k / n) + .42, c = lerp(.13, f.L - .13, (k + 1) / n) - .42; if (back && k % 2) continue; win(f, a, c, back ? 1.3 : .75, h1 - .5, b.rng() < .4); win(f, a, c, h1 + .85, h2 - .45, b.rng() < .45); } }
    // a gallery along the upper floor on the garden side
    const d = 1.25; box(b, x0 - .1, x1 + .1, z1, z1 + d, h1 - .1, h1 + .14, timber2, { bottom: true });
    const n = round((x1 - x0) / 2.75); for (let i = 0; i <= n; i++) { const x = lerp(x0, x1, i / n); tube(b, [[x, .2, z1 + d - .12], [x, h2 + .3, z1 + d - .12]], .1, timber, { sides: 8 }); }
    for (const y of [.5, .95]) box(b, x0, x1, z1 + d - .16, z1 + d - .08, h1 + y, h1 + y + .08, timber, { bottom: true }); for (let x = x0 + .4; x < x1; x += .45) box(b, x - .025, x + .025, z1 + d - .14, z1 + d - .1, h1 + .14, h1 + .95, timber);
    thatch((x0 + x1) / 2, (z0 + z1) / 2 + .25, (x1 - x0) / 2 + 1.25, (z1 - z0) / 2 + 1.55, h2 + .62, rise);
  };
  const y = [2.95, 5.55]; wing(-13.9, -4.3, -3.25, 1.95, ...y, 2.7); wing(1.95, 17.5, -5.4, 1.9, ...y, 3.3);
  // glazed link on the ground floor with the entrance, terrace roof above
  box(b, -4.3, 1.95, -1.5, 1.3, -4, .35, stone); box(b, -4.3, 1.95, -1.4, 1.2, .35, 3, wall, { roofHex: '#8d8578' }); { const f = wallFrame([1.95, 1.2], [-4.3, 1.2]); pane(b, f, .3, 5.95, .4, 2.7, .05, '#c4ae85', LIT); for (let i = 0; i <= 6; i++) { const u = .3 + 5.65 * i / 6; rib(b, f, u - .06, u + .06, .35, 2.8, 0, .12, timber, { under: false }); } rib(b, f, 0, f.L, 2.7, 3.02, 0, .9, timber2); }
  letters(b, '민병갈기념관', { x: -1.18, y: 3.06, z: 2.15, h: .5, hex: '#3a2d22', depth: .06 }); box(b, -3.4, 1.05, 2.04, 2.14, 3, 3.66, '#c9b28c');
  // forecourt: stepping stones, lawn edge, round shrubs, pines
  box(b, -4.2, 2, 1.6, 3.4, -4, .18, '#a39e94'); for (let i = 0; i < 9; i++) { const x = -1.1 + sin(i * .8) * .5, z = 4.3 + i * 1.05; prism(b, ellipse(x, z, .62 + .1 * sin(i * 3), .42, 8, .3), -1.6, .07, i % 2 ? '#a7a298' : '#98938a'); }
  for (const [x, z, r, c] of [[-13.6, 4.6, .8, 1], [-11.4, 5.2, 1, 0], [-7, 4.9, .75, 2], [4.4, 5, .8, 0], [7, 5.4, 1, 1], [10.6, 5.1, .85, 2], [14.4, 5.2, 1.05, 0], [18.4, 4, .8, 1]]) addBlob(b, { x, y: r * .45 - .1, z, rx: r * 1.15, ry: r * .8, rz: r, shadeHex: ['#2f4a2c', '#3a4f2a', '#54402f'][c], midHex: ['#46683c', '#57703a', '#8c5a62'][c], sunHex: ['#64854f', '#7a8f4c', '#b97f88'][c], seed: 7 + round(x * 3 + 60), sub: 1 });
  addKoreanPine(b, { x: -8.6, z: 8.8, y: -.2, scale: .8, seed: 4 }); addKoreanPine(b, { x: 5.4, z: 9.4, y: -.2, scale: .7, seed: 8 });
  addKoreanPine(b, { x: 14.8, z: 9.2, y: -.2, scale: 1.45, seed: 3 }); addKoreanPine(b, { x: -15.8, z: .6, y: -.2, scale: 1.5, seed: 12 }); addKoreanPine(b, { x: -1.2, z: -5.2, y: -.2, scale: 1.7, seed: 15 });
  await finishSite(b, { id: 'arboretum-chollipo', clear: 14, name: '태안 천리포수목원', en: 'Chollipo Arboretum, Taean', gu: '충남 태안군', enGu: 'Taean, Chungnam', lat: 36.79845, lon: 126.1499, ry: -.685, town: false, yOff: .3, near: 1500, night: 1.1,
    footprint: [[-17, -5.5], [0, -7.8], [19.8, -7.8], [19.8, 7], [14, 11], [-10, 11], [-17, 6]], coll: [[-13.9, -4.3, -3.25, 1.95, 8], [1.95, 17.5, -5.4, 1.9, 8.4], [-4.3, 1.95, -1.4, 1.2, 3]],
    notes: 'The memorial hall of the founder, the landmark of the arboretum. Documented: shaped like a thatched house, gallery on the first floor and memorial rooms on the second, https://www.imaeil.com/page/view/2019012217273207536 ; built in 1994 after the form of the Korean thatched roof, with an east and a west wing, https://xn--989a00af8jnslv3dba.com/wiki/%EC%B2%9C%EB%A6%AC%ED%8F%AC%EC%88%98%EB%AA%A9%EC%9B%90 . The map has one building in the garden made of two wings with a narrow link; that it is this hall is a reading of those two texts, not a labelled fact. Position, heading, size of the two roofs, their straight ridges and tan colour compared with satellite imagery, 70 m west-south-west of the point used at first, which lay on the road. Side of the front, heights, windows, gallery, timber, ropes on the roof, link, lettering, plants and stones are estimates. Modelled by hand.' });
};

for (const [id, f] of Object.entries(sites)) if (!only.length || only.includes(id)) await f();
