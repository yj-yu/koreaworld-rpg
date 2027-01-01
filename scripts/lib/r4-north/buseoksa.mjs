// Buseoksa temple, Yeongju: every hall round Muryangsujeon, Anyangnu and the bell pavilion (own models), the gate row, the two pagodas of
// the lower court, the pagoda east of the main hall, and the stone terraces that carry them.
// Layout and looks: the city's own aerial and ground panoramas (www.yeongju.go.kr/vr/170620busuk/tour.html) and its photographs
// (www.yeongju.go.kr/open_content/sosuseowon/page.do?mnu_uid=3349, KOGL type 1), for reference only and not stored. Plans of the halls: map outlines; the gate row,
// lower pagodas and terrace lines were fitted from the aerial view to thirteen mapped roofs (within 4 m); the upper pagoda stands
// at its registered point (Korea Heritage Service).
// ESTIMATED: heights of the terraces, halls and pagodas, bays, stairs, shrubs. Unpainted timber and white plaster, but the
// Samseonggak and the Jijangjeon are painted (panoramas). The level and the lower floor of the museum are estimated as well.
// Metres of the place: x east, z south of 36.9985 N, 128.6873 E. s runs uphill along the axis from the bell pavilion, t to the right of it.
import { createLeveled, addPolyFrustum } from '../leveled-kit.mjs';
import { site, houses, box, ramp, solids as made, RED, WHITE } from '../yeongju-houses.mjs';

const G = site('bs', -30, 10), { min, max, hypot, round, ceil } = Math, DEM = G.y0;
export const xz = (s, t) => [-21 + s * .683 + t * .73, 5 - s * .73 + t * .683];
const up = [.683, -.73], right = [.73, .683], abs = y => y - DEM;
const rect = (s0, s1, t0, t1) => [xz(s0, t0), xz(s0, t1), xz(s1, t1), xz(s1, t0)];
/** Terraces: outline with its open edge first (from the left end to the right end of the wall), level in metres over the sea, gap for the stair as [from, to] along the wall */
export const TERRACES = [
  { id: 'gate', p: rect(-57.5, -44, -40, 27), y: 468.2, stair: [38.4, 41.8], run: 5.5 },
  { id: 'pagodas', p: rect(-42, -26, -15, 25), y: 471.2, stair: [13.4, 16.8], run: 4.6 },
  { id: 'bell', p: rect(-23, -7, -36, 27), y: 476, stair: [34.4, 37.8], run: 4.8 },
  { id: 'bell left', p: rect(-6.6, 8, -34, -6.4), y: 478.2 }, { id: 'bell right', p: rect(-6.6, 8, 6.2, 27), y: 478.2 },
  { id: 'upper', p: rect(13.5, 22, -30, 25), y: 482.7, stair: [28.6, 31.6], run: 2.4 },
  { id: 'lower wall', p: [[-28, -32], [.3, -26.2], [1.8, -33.4], [2.2, -36], [-26, -43]], y: 488.7 }, { id: 'great wall', p: [[-27, -44.6], [2, -37.8], [4, -40], [-6, -56], [-26, -58]], y: 493.3 }, { id: 'east wall', p: [[19.6, -35], [32, -32], [32, -42], [19, -40]], y: 493.3 },
];
/** The building with two tiled wings west of the temple, by its shape and size the museum: place point at p along its north wing, q along its west wing. Map outline; look from the aerial panorama */
export const mu = (p, q) => [-134.2 + .9053 * p - .4248 * q, -39.3 + .4248 * p + .9053 * q];
const wing = (p, q, a, b, turn) => { const [x, z] = mu(p, q); return turn ? { x, z, ux: -.4248, uz: .9053, a, b } : { x, z, ux: .9053, uz: .4248, a, b }; };
export const MUSEUM = [wing(14.5, 6.4, 14.5, 6.4), wing(6, 16.4, 12.4, 6, true)];
TERRACES.push({ id: 'museum', p: [mu(-.8, 29), mu(29.6, 29), mu(29.6, -.8), mu(-.8, -.8)], y: 463.6, white: true });
const inside = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
/** Ground with the terraces on it */
export const S = { ...G, y: (x, z) => max(G.y(x, z), ...TERRACES.filter(T => inside(T.p, x, z)).map(T => abs(T.y))) };
/** Halls by name: mapped outline, colours, side of the front */
export const HALL = {
  samseonggak: [-30.6, -52.2, -39.1, -51.2, -39.7, -57.2, -31.2, -58.2], chwihyeonam: [-54.9, -47.2, -42.9, -47, -42.9, -41, -54.9, -41.2],
  eunghyanggak: [23.3, -14.1, 14.1, 2, 7.6, -1.7, 16.8, -17.8], eastUpper: [10, 2.9, 2.9, 12, -1.7, 8.3, 5.3, -.8], eastMiddle: [-.2, 17, -6.7, 25.2, -11.4, 21.4, -4.9, 13.2], eastLower: [-9.7, 27.4, -16.2, 35.6, -21, 31.8, -14.5, 23.6],
  westUpper: [-20.9, -23.6, -28.2, -14.2, -34.9, -19.4, -27.6, -28.8], westMiddle: [-35.4, -14.4, -40.6, -7.6, -45.4, -11.2, -40.2, -18], westLower: [-45.5, -5.2, -51.9, 3.2, -58.2, -1.6, -51.9, -10],
  quartersWest: [-66, -5.2, -77.6, 9.2, -84.6, 3.6, -73, -10.8], quartersEast: [-51.2, 9.3, -61.4, 21.3, -70.1, 14.2, -59.8, 2.2], jijangjeon: [13.5, 43.5, 7.8, 55.7, 1.9, 52.9, 7.6, 40.7],
};
const FACE = { samseonggak: [.2, 1], chwihyeonam: [.2, 1], eunghyanggak: [-1, -.6], eastUpper: [-1, -.7], eastMiddle: [-1, -.7], eastLower: [-1, -.7], westUpper: [1, .7], westMiddle: [1, .7], westLower: [1, .7], quartersWest: [1, .7], quartersEast: [-1, -.7], jijangjeon: [-1, -.4] };
const along = (s, t, a, b) => { const [x, z] = xz(s, t); return { x, z, ux: right[0], uz: right[1], a, b }; };
/** Gate row across the axis, from the left: two halls, the gate one walks through, a hall */
export const ROW = [along(-50.7, -27, 8.6, 4.4), along(-50.7, -10.6, 7.2, 4.1), along(-50.7, .6, 4.6, 4.7), along(-50.7, 13.2, 6.6, 4)];
export const PAGODAS = [[...xz(-37, -8), 3.9], [...xz(-37, 7.6), 3.9], [55.7, -35.9, 5.3]];
/** Edge of the place: map boxes and wild trees inside give way. Muryangsujeon, Anyangnu and the bell pavilion have their own. */
export const EDGE = [[-94, 4], [-110, 2], [-122, 7], [-154, -5], [-157, -18], [-139, -48], [-103, -31], [-94, -10], [-74, -20], [-60, -40], [-58, -60], [-28, -62], [-24, -36], [0, -28], [26, -20], [26, -8], [6, 24], [20, 42], [10, 62], [-14, 78], [-36, 78], [-66, 54], [-94, 24]];

export function build() {
  const L = createLeveled({ flat: 'all', seed: 11, matte: { rough: .88, metal: 0 } }), { b, d } = L, H = houses(L, S), X = x => x - G.ox, Z = z => z - G.oz;
  const rnd = (n => () => (n = (n * 16807) % 2147483647) / 2147483647)(4242), tint = (hex, k) => [16, 8, 0].reduce((a, s) => a | min(255, round((hex >> s & 255) * k)) << s, 0);
  const PLASTER = 0xb4afa3, PALE = 0x9c8e70, ROCK = 0x7a7468;
  // terraces: a top that runs back into the slope, field stones in front, plain ends
  for (const T of TERRACES) {
    const y = abs(T.y), [A, B] = T.p, l = hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l, out = [-uz, ux], m = T.p.reduce((a, p) => [a[0] + p[0] / T.p.length, a[1] + p[1] / T.p.length], [0, 0]), sg = (m[0] - A[0]) * out[0] + (m[1] - A[1]) * out[1] > 0 ? -1 : 1, N = [out[0] * sg, 0, out[1] * sg];
    for (let i = 1; i + 1 < T.p.length; i += 2) { const q = [T.p[0], T.p[i], T.p[i + 1], T.p[min(i + 2, T.p.length - 1)]]; b.pushQuad(0, ...q.map(p => [X(p[0]), y, Z(p[1])]), T.white ? 0xb3946c : PALE, [0, 1, 0]); }
    (L.floors ??= []).push([T.p.map(p => [X(p[0]), 0, Z(p[1])]), y]);
    const at = (u, v, o = 0) => [X(A[0] + ux * u + N[0] * o), v, Z(A[1] + uz * u + N[2] * o)], foot = u => min(G.y(A[0] + ux * u + N[0] * .5, A[1] + uz * u + N[2] * .5), y - .3);
    const [g0, g1] = T.stair ?? [l, l];
    for (const [u0, u1] of [[0, g0], [g1, l]]) { if (u1 - u0 < .3) continue; const n = max(1, round((u1 - u0) / 1.5));
      for (let i = 0; i < n; i++) { const p = u0 + (u1 - u0) * i / n, q = u0 + (u1 - u0) * (i + 1) / n, low = min(foot(p), foot(q)) - .3, r = T.white ? 1 : max(1, min(6, round((y - low) / .75))); for (let k = 0; k < r; k++) { const j = k % 2 ? .3 : 0, a = max(u0, p - j), c = i === n - 1 ? q : q - j; b.pushQuad(0, at(a, low + (y - low) * k / r), at(c, low + (y - low) * k / r), at(c, low + (y - low) * (k + 1) / r), at(a, low + (y - low) * (k + 1) / r), T.white ? PLASTER : tint(ROCK, .74 + rnd() * .4), N); } }
      b.pushQuad(0, at(u0, y + .02, .08), at(u1, y + .02, .08), at(u1, y + .02, -.5), at(u0, y + .02, -.5), tint(ROCK, 1.12), [0, 1, 0]);
      (L.walls ??= []).push([[at(u0, 0, .05), at(u1, 0, .05), at(u1, 0, -.3), at(u0, 0, -.3)], y]); }
    for (const [i, j] of [[0, T.p.length - 1], [1, 2]]) { const p = T.p[i], q = T.p[j], n = 4; for (let k = 0; k < n; k++) { const f = [k / n, (k + 1) / n].map(t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]), g = f.map(e => min(y, G.y(...e) - .3)); if (g[0] < y || g[1] < y) b.pushQuad(0, [X(f[0][0]), g[0], Z(f[0][1])], [X(f[1][0]), g[1], Z(f[1][1])], [X(f[1][0]), y, Z(f[1][1])], [X(f[0][0]), y, Z(f[0][1])], T.white ? PLASTER : tint(ROCK, .9), [ux * (i ? 1 : -1), 0, uz * (i ? 1 : -1)]); } }
    if (!T.stair) continue;
    // stair in front of the gap
    const mid = (g0 + g1) / 2, w = g1 - g0, base = S.y(A[0] + ux * mid + N[0] * T.run, A[1] + uz * mid + N[2] * T.run), n = max(2, round((y - base) / .19)), P = at(mid, 0, T.run), Q = at(mid, 0, 0);
    for (let i = 0; i < n; i++) { const o0 = T.run * (1 - i / n), o1 = T.run * (1 - (i + 1) / n), h = base + (y - base) * (i + 1) / n; b.pushQuad(0, at(g0, h, o0), at(g1, h, o0), at(g1, h, o1), at(g0, h, o1), 0xa9a191, [0, 1, 0]); b.pushQuad(0, at(g0, h - (y - base) / n, o0), at(g1, h - (y - base) / n, o0), at(g1, h, o0), at(g0, h, o0), 0x8f8777, N); }
    for (const u of [g0, g1]) { b.pushQuad(0, at(u, base - .6, T.run), at(u, base - .6, 0), at(u, y, 0), at(u, base, T.run), 0x857d6f, [ux * (u === g0 ? -1 : 1), 0, uz * (u === g0 ? -1 : 1)]); }
    L.floors.push(ramp([P[0], P[2]], [Q[0], Q[2]], w, base, y));
  }
  // halls
  for (const [k, p] of Object.entries(HALL)) {
    if (k === 'samseonggak') H.house(p, 'tile', FACE[k], { colours: RED, h: 2.6, front: 'ggg', hip: false, fine: 1 });
    else if (k === 'jijangjeon') H.house(p, 'tile', FACE[k], { colours: { ...RED, green: 0x3f8f7c }, h: 3.2, front: 'ggggg', back: 'ppppp', hip: true, over: 1.4, floor: .7, fine: 1, rise: 3.1 });
    else if (k === 'eunghyanggak') H.house(p, 'tile', FACE[k], { colours: WHITE, h: 2.9, front: 'pdwdodwp', hip: false, fine: 1, roof: { gable: 0x8a3a2c } });
    else H.house(p, 'tile', FACE[k], { colours: WHITE, h: k.startsWith('quarters') ? 3 : 2.65, hip: k === 'chwihyeonam' || k.startsWith('quarters') ? k.startsWith('quarters') : false, fine: k.startsWith('west') || k.startsWith('east') ? 1 : 0 });
  }
  // the museum: two wings under hipped roofs that meet at the corner, round a sand court on a white wall with the lower floor behind it
  MUSEUM.forEach((q, i) => H.house(q, 'tile', i ? [.91, .42] : [-.42, .91], { colours: { ...WHITE, wall: 0xcfc9bb }, h: 3.7, rise: 4.1, over: 1.3, floor: .3, hip: true, fine: 1, front: 'pddddddp', back: 'pwpwpwpw', roof: { gable: 0x7a3b2e } }));
  { const y = abs(463.6), P = (p, q, h) => { const [x, z] = mu(p, q); return [X(x), y + h, Z(z)]; }, rail = (p0, q0, p1, q1) => { const s = p1 - p0 > q1 - q0, o = .14, c = s ? [[p0, q0 - o], [p1, q0 - o], [p1, q0 + o], [p0, q0 + o]] : [[p0 - o, q0], [p0 + o, q0], [p0 + o, q1], [p0 - o, q1]];
      for (let i = 0; i < 4; i++) { const a = c[i], e = c[(i + 1) % 4], n = [e[1] - a[1], a[0] - e[0]], l = hypot(...n) || 1; b.pushQuad(0, P(...a, 0), P(...e, 0), P(...e, 1), P(...a, 1), tint(PLASTER, 1.06), [(n[0] * .9053 - n[1] * .4248) / l, 0, (n[0] * .4248 + n[1] * .9053) / l]); }
      b.pushQuad(0, ...c.map(q => P(...q, 1)), tint(PLASTER, 1.15), [0, 1, 0]); (L.walls ??= []).push([c.map(q => P(...q, 0)), y + 1]); };
    rail(12.4, 28.8, 29.4, 29.08); rail(29.4, 17.5, 29.68, 29);
    // openings of the lower floor, where the wall is high enough
    for (let p = 1.5; p < 28; p += 3.3) { const [x, z] = mu(p, 29.5); if (y - G.y(x, z) > 3) b.pushQuad(0, P(p, 29.06, -2.5), P(p + 2, 29.06, -2.5), P(p + 2, 29.06, -1), P(p, 29.06, -1), 0x2f5350, [-.4248, 0, .9053]); } }
  // the short wing that joins the two halls of the monks' quarters
  H.house({ x: -66.6, z: 2.6, ux: right[0], uz: right[1], a: 4.8, b: 3.6 }, 'tile', [-.6, .7], { colours: WHITE, h: 2.7, hip: false, floor: .5 });
  ROW.forEach((q, i) => H.house(q, 'tile', [-.683, .73], i === 2 ? { colours: WHITE, h: 3.1, front: 'pop', back: 'pop', hip: false, floor: .12, fine: 1, rise: 2.9 } : { colours: WHITE, h: 2.7, hip: false, floor: .4, front: 'pwpdpwp', back: 'pdwpwdp' }));
  // one walks through the middle bay of the gate: its solid block becomes the two bays beside it
  { const g = ROW[2], u = g.a - .95, v = g.b - .95, i = L.solid.findLastIndex(([P]) => hypot(P.reduce((m, q) => m + q[0] / P.length, 0) - X(g.x), P.reduce((m, q) => m + q[2] / P.length, 0) - Z(g.z)) < .5), [[P0], h] = [L.solid[i][0], L.solid[i][1]], c = (s, w) => [X(g.x + g.ux * s - g.uz * w), P0[1], Z(g.z + g.uz * s + g.ux * w)];
    L.solid.splice(i, 1, ...[[-u - .2, -u / 3 - .05], [u / 3 + .05, u + .2]].map(([p, q]) => [[c(p, -v - .2), c(q, -v - .2), c(q, v + .2), c(p, v + .2)], h])); }
  // pagodas: two steps of base, three bodies under stepped roofs, a small top
  for (const [x, z, h] of PAGODAS) { const y = S.y(x, z), k = h / 3.9, D = Math.SQRT2, f = (r0, r1, a, c, hex) => addPolyFrustum(b, { cx: X(x), cz: Z(z), y0: y + a * k, y1: y + c * k, r0: r0 * k * D, r1: r1 * k * D, sides: 4, hex });
    const ST = 0x8f897c, DK = 0x787266; f(1.35, 1.3, -.5, .18, DK); f(1.02, 1, .18, .62, ST); f(1.2, 1.14, .62, .74, DK); f(.8, .78, .74, 1.34, ST); f(.98, .9, 1.34, 1.46, DK);
    let u = 1.46; for (const [w, t] of [[.54, .72], [.47, .3], [.4, .26]]) { f(w, w * .97, u, u + t, ST); u += t; f(w * .98, w * 1.62, u, u + .12, DK); f(w * 1.62, w * .8, u + .12, u + .34, tint(ST, .92)); u += .34; } f(.2, .24, u, u + .16, DK); f(.12, .05, u + .16, u + .5, ST);
    const r = 1.35 * k; L.solid.push([[[-r, -r], [r, -r], [r, r], [-r, r]].map(([p, q]) => [X(x) + p, y - .5, Z(z) + q]), h + .5]); }
  // clipped evergreen shrubs along the terraces and the stairs
  for (const T of TERRACES) { const [A, B] = T.p, l = hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / l, uz = (B[1] - A[1]) / l, back = [T.p.at(-1)[0] - A[0], T.p.at(-1)[1] - A[1]], q = hypot(...back);
    for (let u = 1.6; u < l - 1; u += 2.6 + rnd() * 2.4) { if (T.stair && u > T.stair[0] - 1.6 && u < T.stair[1] + 1.6 || T.id === 'gate' || T.white) continue; const o = 1.2 + rnd() * .5, x = A[0] + ux * u + back[0] / q * o, z = A[1] + uz * u + back[1] / q * o, r = .5 + rnd() * .4; if ([...Object.values(HALL).map(box), ...ROW].some(h => { const e = x - h.x, g = z - h.z; return Math.abs(e * h.ux + g * h.uz) < h.a + .4 && Math.abs(g * h.ux - e * h.uz) < h.b + .4; }) || hypot(x + 21, z - 5) < 11) continue;
      const y = abs(T.y), hex = tint(0x46543a, .8 + rnd() * .4); addPolyFrustum(b, { cx: X(x), cz: Z(z), y0: y - .1, y1: y + r * .75, r0: r * .85, r1: r, sides: 6, hex, capTop: false }); addPolyFrustum(b, { cx: X(x), cz: Z(z), y0: y + r * .75, y1: y + r * 1.35, r0: r, r1: r * .4, sides: 6, hex: tint(hex, 1.12) }); } }
  // earth wall with tiles round the Samseonggak
  H.wall([[-58, -38], [-59, -50], [-46, -52]], { h: 1.2 });
  return L;
}
export const solids = () => made(build());
