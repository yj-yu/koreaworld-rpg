// Insect and plant house (곤충식물원) and butterfly garden (나비정원) of Seoul Forest, as seen from outside. Drawn by kit.js, out of the main bundle.
//   The room and everything one can do is public/sights/insecthouse.js. The generic blocks of the city on both outlines are hidden in the map data.
//   SOURCED: outlines OpenStreetMap ways 856378840 and 856378841 (ODbL). 1,800 m2, 2 storeys, the rapid filtration building of the old Ttukdo water
//   plant (closed in 2003) with wide column spacing, glass entrance door since January 2025, butterfly garden next door open May to October
//   (mediahub.seoul.go.kr/archives/2013157, /2013179, /2013195).
//   Outside after photographs: guide map of the park (parks.seoul.go.kr, 2026), mediahub.seoul.go.kr/archives/2013179 (house from the west, butterfly garden from the front)
//   and /2013178. Both show their gables to the brick walk on their north side: the house one wide gable of glass, a panel of dark wood in its middle and a porch of
//   concrete slabs leaning forward; the garden two gables on the rough beams of the old water plant, a pink frame and a butterfly on legs before it, IN on the left, OUT on the right.
//   East of the garden: open beams of the same old plant over a water garden behind a picket fence (photograph /2013178), then toilets at both ends of one house and a shop in
//   its middle (guide map; points and outline of the open map; no picture found, so one low storey, walls, doors and signs are an ESTIMATE).
//   ESTIMATE: every height (measured in the pictures against the width of the map outline), the long sides and the backs, hedge and benches, the beds in the garden and the
//   straw over them from November to April. The level ground is scripts/fit-seoul-forest.mjs.
import { UNWORN, hash, tint, mix } from './kit.js';

export const id = 'insecthouse', R = 230, FINE = 55;
const { sin, cos, PI, abs, max, min, hypot } = Math;
/** both sites share one turn: local +z looks north west out of the front, +x runs along the front to the south west */
export const YAW = Math.atan2(-.9021, -.4315), HOUSE = { x: 5401.2, z: 2780.8, hx: 25.1, hz: 13.6 }, GARDEN = { x: 5430.9, z: 2782.5, h: 13.3 };
/** entrance of the house and gate of the garden, in the metres of their own site: [x, z] */
export const PORCH = [-25.1, 0], GATE = [-13.3, -8.55], GATE_W = .95;
/** where the door is in the model of the room (public/sights/insecthouse-room.js), which has a plan of its own; heights EAVE to NAVE below are the room's as well */
export const DOOR = [-16.75, 13.6];
/** the shells: eave and ridge of the house, foot and top of the beam, eave and ridge of the garden */
export const SHELL = { eave: 7.2, ridge: 11.6, beam: 4.6, sill: 5.9, low: 6.5, high: 9.2 };
export const world = (s, u, v) => [s.x + cos(YAW) * u + sin(YAW) * v, s.z - sin(YAW) * u + cos(YAW) * v];
/** the butterfly garden is open from May to October */
export const butterflies = month => month >= 5 && month <= 10;
/** the four beds: middle x, z and half sizes; the paths between them form a cross with a round place in the middle */
export const BEDS = [[-6.7, -6.7], [6.7, -6.7], [-6.7, 6.7], [6.7, 6.7]].map(([x, z]) => [x, z, 4.6, 4.6]);
/** toilets and kiosk: middle, and the boxes of the outline in its own metres, [u0, u1, v0, v1]: a back and three arms to the north */
export const REST = { x: 5468.6, z: 2791.8, L: [[1.1, 5.6, -13.3, 13.3], [-5.4, 1.1, 8.8, 13.3], [-5.4, 1.1, -1.9, 2.6], [-5.4, 1.1, -13.3, -8]] };
const month = () => new Date(Date.now() + 324e5).getUTCMonth() + 1;
const SITES = [{ k: 'house', x: HOUSE.x, z: HOUSE.z, r: 27 }, { k: 'garden', x: GARDEN.x, z: GARDEN.z, r: 18 }, { k: 'walk', x: 5426.8, z: 2757.2, r: 32 }, { k: 'frame', x: 5447.6, z: 2790.3, r: 16 }, { k: 'rest', x: REST.x, z: REST.z, r: 16 }];
export const sites = (d, x, z, R) => SITES.filter(s => (x - s.x) ** 2 + (z - s.z) ** 2 < (R + s.r) ** 2);

const CON = [.66, .64, .59], BASE = [.55, .53, .50], STEEL = [.36, .39, .38], FRAME = [.60, .60, .59], CLAD = [.40, .27, .20], PINK = [.80, .58, .66], BRICK = [.66, .50, .42], GRANITE = [.66, .65, .62], WHITE = [.86, .87, .85], WOOD = [.55, .43, .31], LEAF = [.27, .40, .20], STRAW = [.70, .60, .38], SOIL = [.36, .29, .22];
// quad that is seen from the side o
export const quad = (S, a, b, c, d, o, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = (u[1] * v[2] - u[2] * v[1]) * o[0] + (u[2] * v[0] - u[0] * v[2]) * o[1] + (u[0] * v[1] - u[1] * v[0]) * o[2]; return k < 0 ? S.quad(a, d, c, b, col) : S.quad(a, b, c, d, col); };
export const EAVE = 9, RIDGE = 12, FLOOR2 = 4.2, NAVE = 9;

/** corners p, q, ... on the plane at `at` of a wall: face 'u' stands across the length (points are [v, height]), face 'v' along it ([u, height]); e: the side it looks to */
export const onWall = (face, at, e) => ({ p: (t, h, d = 0) => face === 'u' ? [at + e * d, h, t] : [t, h, at + e * d], o: face === 'u' ? [e, 0, 0] : [0, 0, e] });
export const rect = (S, w, t0, t1, h0, h1, d, col) => quad(S, w.p(t0, h0, d), w.p(t1, h0, d), w.p(t1, h1, d), w.p(t0, h1, d), w.o, col);
export const poly = (S, w, L, d, col) => { for (let i = 1; i + 1 < L.length; i++) { const a = w.p(...L[0], d), b = w.p(...L[i], d), c = w.p(...L[i + 1], d), n = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), m = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); n * w.o[0] + m * w.o[2] < 0 ? S.tri(a, c, b, col) : S.tri(a, b, c, col); } };
/** panes of a glass wall: bays n from t0 to t1, rows between the heights H, cut off by top(t). tone(row, bay) is the colour, null leaves the pane out */
export function* glass(S, w, t0, t1, n, H, top, tone, d = 0) {
  for (let i = 0; i < n; i++) { const a = t0 + (t1 - t0) * i / n, b = t0 + (t1 - t0) * (i + 1) / n, A = top(a), B = top(b);
    for (let k = 0; k + 1 < H.length; k++) { const a0 = min(H[k], A), b0 = min(H[k], B), a1 = min(H[k + 1], A), b1 = min(H[k + 1], B), c = (a1 - a0 > .02 || b1 - b0 > .02) && tone(k, i); if (c) quad(S, w.p(a, a0, d), w.p(b, b0, d), w.p(b, b1, d), w.p(a, a1, d), w.o, c); } } yield;
}
/** the frame before them: posts and rails, flat strips. rail(h): half length of the rail at that height round the middle m, 0 for none */
export function frame(P, R, w, t0, t1, n, H, top, col, k = .045, d = .05) { P.mark(0, UNWORN); R.mark(0, UNWORN);
  for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n; if (top(t) - H[0] > .1) quad(P, w.p(t - k, H[0], d), w.p(t + k, H[0], d), w.p(t + k, top(t), d), w.p(t - k, top(t), d), w.o, col); }
  for (const h of H.slice(1, -1)) { let a = t0, b = t1; while (a < b && top(a) < h) a += .1; while (b > a && top(b) < h) b -= .1; if (b - a > .3) rect(R, w, a, b, h - k, h + k, d, col); } P.mark(); R.mark();
}
const SKYPANE = [.62, .74, .80], WARMPANE = [.72, .73, .60], MILK = [.82, .83, .78];
const make = {
  * house(s, env, out) { // one wide gable of glass from end to end
    const { far, near } = out, { hx, hz } = HOUSE, { eave: E, ridge: T } = SHELL, X = PORCH[0], y = env.H(...world(s, X - 2.5, 0)) + .2; for (const S of [far, near]) S.at(s.x, y, s.z, YAW);
    const roof = v => E + (T - E) * (1 - abs(v) / hz), flat = () => E, N = 14, rows = [.6, 2.7, 4.8, 6.9, 9, T], low = [.6, 2.7, 4.8, E];
    const tone = q => (k, i) => { const t = hash(i * 5 + k, q, 3); return tint(mix(WARMPANE, SKYPANE, min(1, k * .27 + t * .3)), .93 + .11 * hash(i, k, q + 6)); };
    for (const e of [-1, 1]) { // the two gables
      const w = onWall('u', e * hx, e), front = e < 0; rect(far, w, -hz - .1, hz + .1, -2.6, .6, .1, BASE); far.mark(0, UNWORN);
      yield* glass(far, w, -hz, hz, N, rows, roof, (k, i) => front && k < 2 && abs(i - 6.5) < 2 ? null : tone(e + 2)(k, i)); far.mark(); frame(far, far, w, -hz, hz, N, rows, roof, FRAME);
      for (const k of [-1, 1]) { far.bar(w.p(k * hz, E, .02), w.p(0, T, .02), .13, .13, 4, FRAME); far.bar(w.p(k * hz, -.5, 0), w.p(k * hz, E, 0), .16, .16, 4, FRAME); }
      yield* leaves(e, w, hz, N, roof, front ? 5 : 0);
    }
    for (const e of [-1, 1]) { // long sides, milky glass
      const w = onWall('v', e * hz, e), n = 26, t = tone(e + 7); rect(far, w, -hx, hx, -2.6, .6, .1, BASE); far.mark(0, UNWORN);
      yield* glass(far, w, -hx, hx, n, low, flat, (k, i) => mix(t(k, i), MILK, .45)); far.mark(); frame(near, far, w, -hx, hx, n, low, flat, FRAME); rect(far, w, -hx, hx, E - .14, E + .1, .08, FRAME); yield* leaves(e + 4, w, hx, n, flat, 0);
      const K = 13, z = j => e * hz * (1 - j / 3), h = j => E + (T - E) * j / 3; far.mark(0, UNWORN);
      for (let i = 0; i < K; i++) for (let j = 0; j < 3; j++) { const a = -hx + 2 * hx * i / K, b = a + 2 * hx / K; quad(far, [a, h(j), z(j)], [b, h(j), z(j)], [b, h(j + 1), z(j + 1)], [a, h(j + 1), z(j + 1)], [0, 1, e], tint(mix(SKYPANE, MILK, .3 + .4 * hash(i, j, e + 2)), .95 + .1 * hash(j, i, 4))); } far.mark();
      for (let i = 0; i <= K * 2; i++) { const a = -hx + hx * i / K; quad(i % 2 ? near : far, [a - .05, h(0) + .05, z(0)], [a + .05, h(0) + .05, z(0)], [a + .05, T + .05, 0], [a - .05, T + .05, 0], [0, 1, e], FRAME); }
      for (let j = 1; j < 3; j++) quad(far, [-hx, h(j) + .05, z(j) + .05], [hx, h(j) + .05, z(j) + .05], [hx, h(j) + .09, z(j) - .05], [-hx, h(j) + .09, z(j) - .05], [0, 1, e], FRAME); yield;
    }
    far.bar([-hx, T + .04, 0], [hx, T + .04, 0], .12, .12, 4, FRAME);
    function* leaves(q, w, L, n, top, skip) { // plants pressed against the glass from inside: fans of long leaves
      for (let i = 0; i < n; i++) { const m = -L + (i + .5) * 2 * L / n; if (abs(m) < skip) continue; for (let j = 0; j < 2; j++) { const u = m + (hash(i, j, q + 5) - .5) * .8, r = 1 + hash(i, j, q + 8) * 1.7, h0 = .65 + j * 1.7 * hash(i, q, 3), g = mix(WARMPANE, tint(LEAF, .8 + hash(i, j, 3) * .5), .42);
        for (let l = 0; l < 4; l++) { const t = -.95 + l * .6 + hash(l, i, j) * .25, x = max(m - L / n + .06, min(m + L / n - .06, u + sin(t) * r)), h = min(h0 + cos(t) * r, top(x) - .2); poly(j ? near : far, w, [[u + sin(t) * r * .3 - .1, h0 + cos(t) * r * .3], [x, h], [u + sin(t) * r * .3 + .1, h0 + cos(t) * r * .3 - .06]], .02, g); } } } yield;
    }
    // the panel of dark wood and the porch before it: two slabs and a lintel, their front leaning out
    const w = onWall('u', X, -1), W = 5.05, H = 5.6; far.box(X - .1, -.6, 0, .3, H + .6, 2 * W, CLAD); for (let i = 1; i < 19; i++) rect(near, w, -W, W, i * .3 - .012, i * .3 + .012, .26, tint(CLAD, .6));
    const a = 2.3, b = 1.75, h = 3.7, l = 3.05, D0 = 1.9, D1 = 2.8, f = k => -(D0 + (D1 - D0) * k / h), P = (d, k, v) => [X + d, k, v], G = [.56, .56, .54];
    for (const e of [-1, 1]) { quad(far, P(0, -.6, e * a), P(-D0, -.6, e * a), P(f(h), h, e * a), P(0, h, e * a), [0, 0, e], G); quad(far, P(0, 0, e * b), P(-D0, 0, e * b), P(f(l), l, e * b), P(0, l, e * b), [0, 0, -e], tint(G, .8)); quad(far, P(-D0, -.6, e * a), P(-D0, -.6, e * b), P(f(l), l, e * b), P(f(l), l, e * a), [-1, 0, 0], tint(CLAD, .75));
      for (const k of [1.2, 2.4]) quad(near, P(-.3, k - .012, e * (a + .01)), P(f(k), k - .012, e * (a + .01)), P(f(k), k + .012, e * (a + .01)), P(-.3, k + .012, e * (a + .01)), [0, 0, e], tint(G, .7)); }
    quad(far, P(f(l), l, -a), P(f(l), l, a), P(f(h), h, a), P(f(h), h, -a), [-1, 0, 0], tint(CLAD, .75)); quad(far, P(0, h, -a), P(f(h), h, -a), P(f(h), h, a), P(0, h, a), [0, 1, 0], tint(G, 1.1)); quad(far, P(0, l, -b), P(f(l), l, -b), P(f(l), l, b), P(0, l, b), [0, -1, 0], tint(G, .7)); yield;
    far.mark(0, .7); rect(far, w, -b, b, 0, l, .5, [.42, .50, .48]); far.mark(); for (const v of [-b + .05, -.85, 0, .85, b - .05]) rect(far, w, v - .05, v + .05, 0, l, .53, tint(STEEL, .5)); rect(far, w, -b, b, 2.45, 2.55, .53, tint(STEEL, .5)); for (const v of [-.14, .14]) near.box(X - .6, .5, v, .05, 1.5, .05, tint(WOOD, 1.1));
    const n = [-cos(YAW), sin(YAW)], text = (t, d, v, k, hw, size, col) => { const [x, z] = world(s, X + d, v); out.text(t, x, z, ...n, hw, y + k, size, col); };
    text('곤충식물원', f(3.4) - .06, -.75, 3.18, 1.05, .4, WHITE); text('Insect Garden', f(3.4) - .06, 1.1, 3.25, .8, .24, WHITE);
    { const v = 3.3, d = -1.9, [x, z] = world(s, X + d, v); near.box(X + d, 0, v, .06, 1.5, .8, [.22, .32, .24]); text('여름 10:00~17:00', d - .05, v, 1.12, .36, .12, WHITE); text('겨울 10:00~16:00', d - .05, v, .88, .36, .12, WHITE); text('월요일 휴관', d - .05, v, .62, .3, .12, [.95, .80, .35]); out.solid(x, z, .35, y + 1.5); }
    // clipped shrubs along the glass, three benches of dark wood on the west side
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const v = e * (4.6 + i * 1.5), c = env.bare ? tint([.44, .37, .29], .9 + .2 * hash(i, e, 2)) : tint(LEAF, .8 + .4 * hash(i, e, 2)); far.rock(X - 1.2, -.1, v, .6, .62, .95, c, { seed: i + e * 9, sides: 7, rows: 2, rough: .22, sunk: 0, smooth: true }); for (let k = 0; k < 9; k++) near.blade(X - 1.2 + (hash(k, i, e) - .5) * .8, .4, v + (hash(i, k, e + 3) - .5) * 1.3, .55, .05, k * 1.3, .15, tint(c, .8)); out.solid(...world(s, X - 1.2, v), .7, y + .7); }
    for (const v of [5.4, 8.6, 11.8]) { for (const e of [-.7, .7]) far.box(X - 2.6, -.1, v + e, .5, .5, .2, BASE); far.box(X - 2.65, .4, v, .5, .07, 1.9, CLAD); far.box(X - 2.36, .6, v, .07, .4, 1.9, CLAD); out.solid(...world(s, X - 2.6, v), .5, y + .5); }
    yield; for (const [L, D, along] of [[hx, hz, 1], [hz, hx, 0]]) for (const e of [-1, 1]) for (let t = -L + 1.1; t <= L - 1; t += 1.95) { const d = e * (D - 1.45), p = along ? [t, d] : [d, t]; out.solid(...world(s, ...p), 1.12, y + E); } // squares do not turn, so they stay a little inside the slanted wall
    for (const e of [-1, 1]) for (const d of [-.6, -1.5]) out.solid(...world(s, X + d, e * 2.05), .3, y + h); out.solid(...world(s, X + .3, 0), .8, y + h);
  },
  * walk(s, env, { far }) { // the walk of bricks before both houses with a strip of light stone to each door
    const H = HOUSE, f = (u, v, h) => { const [x, z] = world(H, u, v); return [x, env.H(x, z) + h, z]; }, U0 = -39.5, U1 = -25.1, V0 = -41.5, V1 = 14.4, m = 8, n = 28; far.at(0, 0, 0).mark(1); // .2 m up, over the grey footpath of the map that crosses it
    const floor = (a, b, c, d, h, col) => quad(far, f(a, c, h), f(b, c, h), f(b, d, h), f(a, d, h), [0, 1, 0], col);
    for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) floor(U0 + (U1 - U0) * i / m, U0 + (U1 - U0) * (i + 1) / m, V0 + (V1 - V0) * j / n, V0 + (V1 - V0) * (j + 1) / n, .2, tint(BRICK, .95 + hash(i, j, 5) * .09)); yield;
    for (const v of [0, -27.5]) for (let i = 0; i < 6; i++) { const a = U0 + i * 2.05, b = a + 2; floor(a, b, v - .85, v + .85, .25, tint(GRANITE, .96 + hash(i, v, 2) * .08)); for (const e of [-1, 1]) floor(a, b + .05, v + e * 1.1 - .25, v + e * 1.1 + .25, .25, tint(BRICK, .82)); } far.mark();
  },
  * frame(s, env, { far, near, solid }) { // four bays of old beams on posts, creepers on them, a pond under them
    const G = (u, v) => env.H(...world(s, u, v)), y = max(G(-9, 0), G(9, 0), G(-9, 3), G(9, 3)), B = SHELL.beam, h = 1, V = [-4.6, .6], old = i => tint(CON, .72 + .3 * hash(i, 4, 11)); for (const S of [far, near]) S.at(s.x, y, s.z, YAW);
    let q = 0; for (const u of [-12.6, -4.2, 4.2, 12.6]) { for (const v of V) { const f = G(u, v) - y; far.box(u, f - .4, v, .55, B - f + .4, .55, old(q++)); solid(...world(s, u, v), .3, y + B); } far.box(u, B, .4, .45, h, 10, old(q++), { bottom: true }); } yield;
    for (const v of V) for (let i = 0; i < 6; i++) far.box(-12.6 + (i + .5) * 4.2, B + .1, v, 4.2, h - .1, .42, old(q++), { bottom: true });
    const VINE = env.bare ? [.45, .33, .22] : LEAF; for (let i = 0; i < 60; i++) { const v = V[i & 1] + (i & 2 ? .24 : -.24), u = -12.4 + hash(i, 1, 3) * 24.8, l = .3 + hash(i, 2, 3) ** 2 * 1.5, w = .15 + hash(i, 3, 3) * .3; (i % 3 ? near : far).blade(u, B + h, v, -l, w * 2, 0, (i & 2 ? .06 : -.06), tint(VINE, .7 + hash(i, 5, 3) * .6)); } yield;
    const a = 9, b = 3, m = .1; far.box(0, -1.6, m, 2 * a + .5, 1.72, 2 * b + .5, CON); quad(far, [-a, .13, m - b], [a, .13, m - b], [a, .13, m + b], [-a, .13, m + b], [0, 1, 0], env.bare ? [.46, .50, .50] : [.17, .24, .22]); // thin ice in the cold months
    for (let i = 0; i < 26; i++) { const u = (hash(i, 1, 8) * 2 - 1) * (a - .4), v = m + (hash(i, 2, 8) * 2 - 1) * (b - .3); for (let k = 0; k < 3; k++) near.blade(u + k * .1, .13, v, .6 + hash(i, k, 8) * .6, .06, i + k * 2, .15, env.bare ? STRAW : LEAF); }
    const F = [.33, .22, .17], post = (u, v) => { near.box(u, .1, v, .09, .95, .02, F); }; for (const e of [-1, 1]) { for (const k of [.35, .8]) { far.box(0, k, m + e * (b + .15), 2 * a + .4, .07, .04, F); far.box(e * (a + .15), k, m, .04, .07, 2 * b + .3, F); } for (let u = -a; u <= a; u += .36) post(u, m + e * (b + .18)); for (let v = -b; v <= b; v += .36) near.box(e * (a + .18), .1, m + v, .02, .95, .09, F); for (let u = -a + .8; u < a; u += 1.5) solid(...world(s, u, m + e * (b - .6)), .8, y + 1); }
    for (let u = -a + 1; u < a; u += 2) solid(...world(s, u, m), 1.2, y + 1);
  },
  * rest(s, env, out) { // toilets and kiosk, one low storey
    const { far, near, solid } = out, y = max(...REST.L.map(([a, b, c, d]) => env.H(...world(s, a, (c + d) / 2)))) + .12, H = 3.4, WALL = [.52, .47, .42], DARK = [.28, .27, .26]; for (const S of [far, near]) S.at(s.x, y, s.z, YAW);
    for (const [a, b, c, d] of REST.L) { const u = (a + b) / 2, v = (c + d) / 2; far.box(u, -2.4, v, b - a, H + 2.4, d - c, WALL); far.box(u, H, v, b - a + .5, .34, d - c + .5, DARK, { bottom: true, top: [.50, .50, .49] }); for (let p = a + .8; p < b; p += 1.4) for (let q = c + .8; q < d; q += 1.4) solid(...world(s, min(p, b - .8), min(q, d - .8)), .8, y + H); } yield;
    const w = onWall('u', 1.1, -1), f = onWall('u', -5.4, -1), n = [-cos(YAW), sin(YAW)], text = (t, d, v, k, hw, size, c) => { const [x, z] = world(s, d, v); out.text(t, x, z, ...n, hw, y + k, size, c); };
    for (const [c, d] of [[2.6, 8.8], [-8, -1.9]]) { const m = (c + d) / 2; far.mark(0, .35); for (const e of [-1, 1]) rect(far, w, m + e * 1.5 - .6, m + e * 1.5 + .6, .05, 2.4, .04, [.55, .60, .58]); far.mark(); for (const e of [-1, 1]) for (const k of [-.63, .63]) rect(near, w, m + e * 1.5 + k - .05, m + e * 1.5 + k + .05, .05, 2.5, .06, DARK); rect(far, w, c, d, -2, .05, .5, BASE); quad(far, [1.1, .05, c], [1.1, .05, d], [-5.4, .05, d], [-5.4, .05, c], [0, 1, 0], BASE); quad(far, [-5.4, -2, c], [-5.4, -2, d], [-5.4, .05, d], [-5.4, .05, c], [-1, 0, 0], tint(BASE, .8)); for (let i = 1; i < 6; i++) far.box(-5.4 - i * .32 + .1, -i * .2 - .5, m, .5, .53, 2.6, tint(BASE, 1.1 - i * .03)); }
    far.mark(0, .45); rect(far, f, -1.4, 2.1, 1, 2.6, .03, [.60, .64, .60]); far.mark(); far.box(-5.75, .85, .35, .6, .1, 3.7, WOOD); text('매점', -5.46, .35, 2.75, .7, .42, WHITE); text('화장실', 1.03, 5.7, 2.65, .8, .4, WHITE); text('화장실', 1.03, -4.95, 2.65, .8, .4, WHITE);
  },
  * garden(s, env, out) { // two glass gables on the old beams, four beds inside
    const { far, near } = out, h = GARDEN.h, on = butterflies(month()), G = (u, v) => env.H(...world(s, u, v)), y = G(0, 0); for (const S of [far, near]) S.at(s.x, y, s.z, YAW); const g = (u, v) => G(u, v) - y, { beam: B, sill: Q, low: E, high: T } = SHELL;
    const floor = (S, u0, v0, u1, v1, d, c) => quad(S, [u0, g(u0, v0) + d, v0], [u1, g(u1, v0) + d, v0], [u1, g(u1, v1) + d, v1], [u0, g(u0, v1) + d, v1], [0, 1, 0], c);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const a = -h + i * h / 3, b = -h + j * h / 3; floor(far, a, b, a + h / 3, b + h / 3, .12, tint([.60, .55, .46], .95 + hash(i, j, 4) * .09)); } yield;
    let base = -9; for (const v of [-h, 0, h]) base = max(base, g(-h, v)); const roof = v => base + E + (T - E) * (1 - abs(abs(v) - h / 2) / (h / 2)), flat = k => () => base + k, up = a => a.map(k => base + k);
    const old = (S, w, a, b, h0, h1, d, q) => { quad(S, w.p(a, base + h0, d), w.p(b, base + h0, d), w.p(b, base + h0, -.2), w.p(a, base + h0, -.2), [0, -1, 0], tint(CON, .7)); const n = Math.ceil((b - a) / 1.9); for (let i = 0; i < n; i++) { const t0 = a + (b - a) * i / n, t1 = a + (b - a) * (i + 1) / n; rect(S, w, t0, t1, base + h0, base + h1, d, tint(CON, .82 + .3 * hash(i, q, 7))); const t = t0 + (t1 - t0) * hash(i, q, 9), l = .3 + .5 * hash(i, q, 4), k = base + h0 + (h1 - h0) * (.2 + .5 * hash(q, i, 8)); poly(near, w, [[t - l, k], [t + l * .7, k + .1], [t + l * .4, k + .45], [t - l * .5, k + .55]], d + .01, tint(CON, .66 + .2 * hash(i, 3, q))); } };
    for (const e of [-1, 1]) { // front and back
      const w = onWall('u', e * h, e), front = e < 0, R = up([Q, 7.5, T]), L = up([0, 3.2, B]); old(far, w, -h, h, B, Q, .12, e + 3); far.mark(0, UNWORN);
      yield* glass(far, w, -h, h, 16, R, roof, (k, i) => tint(MILK, .92 + .14 * hash(i, k, e + 5))); yield* glass(far, w, -h, h, 14, L, flat(B), (k, i) => front && on && !k && i === 2 ? null : tint(mix(k ? WARMPANE : MILK, [.60, .57, .46], .4), .84 + .2 * hash(i, k, e + 9)), -.1); far.mark();
      frame(far, far, w, -h, h, 16, R, roof, FRAME); frame(far, far, w, -h, h, 14, L, flat(B), tint(FRAME, .75), .05, -.06); rect(far, w, -h, h, base - 1.5, base + .06, .1, BASE); rect(far, w, -h, h, base + Q - .1, base + Q + .08, .2, FRAME);
      for (const m of [-h / 2, h / 2]) { for (const k of [-1, 1]) far.bar(w.p(m + k * h / 2, base + E, .03), w.p(m, base + T, .03), .1, .1, 4, FRAME); // dark lattice behind the middle panes
        for (let i = 0; i < 4; i++) { const a = m + (i - 2) * h / 8, b = a + h / 8; for (const [p, q] of [[a, b], [b, a]]) for (const k of [0, .75]) { const h0 = base + Q + .1 + k; quad(near, w.p(p, h0, .02), w.p(q, h0 + .68, .02), w.p(q, h0 + .8, .02), w.p(p, h0 + .12, .02), w.o, [.30, .24, .20]); } } }
      for (const k of [-1, 1]) far.box(e * (h + .02), base - 1.5, k * (h - .25), .5, B + 1.5, .5, tint(CON, .85)); yield;
    }
    for (const e of [-1, 1]) { // the sides: old posts and beam, panes between
      const w = onWall('v', e * h, e), L = up([.7, B]); old(far, w, -h, h, B, Q, .12, e + 6); rect(far, w, -h, h, base - 1.5, base + .7, .05, CON); far.mark(0, UNWORN); yield* glass(far, w, -h, h, 14, L, flat(B), (k, i) => tint(mix(WARMPANE, MILK, .35), .85 + .2 * hash(i, e, 3)), -.1); far.mark(); frame(near, far, w, -h, h, 14, L, flat(B), tint(FRAME, .75), .05, -.06);
      for (let i = 1; i < 6; i++) far.box(-h + i * h / 3, base - 1.5, e * h, .45, B + 1.5, .5, tint(CON, .8 + .15 * hash(i, e, 1))); rect(far, w, -h, h, base + Q, base + E, .05, MILK); yield;
    }
    // roof: four slopes of milky panes on steel ribs, the valley on the middle row of posts
    for (const m of [-1, 1]) for (const k of [-1, 1]) { const v0 = m * h / 2 + k * h / 2, v1 = m * h / 2; far.mark(0, UNWORN); for (let i = 0; i < 8; i++) { const a = -h + i * h / 4, b = a + h / 4; quad(far, [a, base + E, v0], [b, base + E, v0], [b, base + T, v1], [a, base + T, v1], [0, 1, k], tint(MILK, .92 + .13 * hash(i, m, k + 3))); } far.mark(); for (let i = 0; i <= 8; i++) far.bar([-h + i * h / 4, base + E, v0], [-h + i * h / 4, base + T, v1], .05, .05, 3, FRAME); }
    for (const v of [-h, -h / 2, 0, h / 2, h]) far.bar([-h, base + (abs(v) === h / 2 ? T : E), v], [h, base + (abs(v) === h / 2 ? T : E), v], .08, .08, 4, FRAME);
    for (let i = 1; i < 6; i++) { const u = -h + i * h / 3; if (abs(u) < 2) continue; far.box(u, g(u, 0) - .2, 0, .3, base + E - g(u, 0) + .2, .3, tint(CON, .9)); out.solid(...world(s, u, 0), .15, y + base + E); } yield;
    // the pink frame: a box of glass with its own gable, the name across it, planters, and the butterfly
    const w = onWall('u', -h, -1), D = 1.5, W = 6.6, K = base + 4.75, P = base + 6.45, d = D - .12, slope = v => K + (P - K) * (1 - abs(v) / W), DARK = [.30, .27, .26]; far.mark(0, UNWORN); poly(far, w, [[-W, base], [W, base], [W, base + 3.5], [-W, base + 3.5]], d, [.55, .54, .45]); far.mark(); rect(far, w, -W, W, base + 3.5, base + 4.6, d + .02, DARK); far.mark(0, UNWORN); poly(far, w, [[-W, base + 4.6], [W, base + 4.6], [W, K], [0, P], [-W, K]], d, [.42, .41, .37]); far.mark();
    for (const v of [-3.1, 0, 3.1]) rect(far, w, v - .06, v + .06, base, slope(v), d + .03, DARK);
    for (const e of [-1, 1]) { const S = far; S.box(-h - D / 2, base - 1.2, e * W, D + .1, K - base + 1.2, .42, PINK); near.box(-h - D / 2, base, e * W, D + .14, 1.1, .46, [.52, .20, .20]); quad(S, w.p(e * (W + .21), K - .12, D + .05), w.p(0, P - .1, D + .05), w.p(0, P + .3, D + .05), w.p(e * (W + .21), K + .3, D + .05), w.o, PINK); quad(S, w.p(e * (W + .21), K + .3, D + .05), w.p(0, P + .3, D + .05), w.p(0, P + .3, 0), w.p(e * (W + .21), K + .3, 0), [0, 1, 0], tint(PINK, 1.08));
      S.box(-h - D - .35, base + .02, e * 4.75, .5, .6, 2.6, CLAD, { top: SOIL }); for (let i = 0; i < 9; i++) near.blade(-h - D - .35 + (hash(i, e, 1) - .5) * .3, base + .6, e * 4.75 + (i - 4) * .28, .25 + hash(i, e, 2) * .25, .07, i, .08, env.bare ? tint(STRAW, .7) : LEAF); out.solid(...world(s, -h - D / 2, e * W), .5, y + K); for (const v of [1, 3, 5]) out.solid(...world(s, -h - D + .2, e * v), .95, y + P); }
    { const F = D + .75, m = .0189, U = [[12, 70], [60, 72], [125, 85], [158, 105], [170, 130], [165, 155], [140, 172], [95, 165], [40, 130], [15, 95]], V = [[12, 45], [35, 15], [70, 0], [105, 12], [118, 35], [105, 58], [60, 66], [12, 68]], put = (S, L, e, k, d, c) => { const cx = L.reduce((t, q) => t + q[0], 0) / L.length, cy = L.reduce((t, q) => t + q[1], 0) / L.length; poly(S, w, L.map(([a, b]) => [e * (cx + (a - cx) * k) * m, base + .12 + (cy + (b - cy) * k) * m]), d, c); }, dot = (e, a, b, r, d, c) => poly(near, w, Array.from({ length: 7 }, (_, i) => [e * (a + sin(i * .8976) * r) * m, base + .12 + (b + cos(i * .8976) * r) * m]), d, c), RED = [.84, .33, .40], GREEN = [.42, .66, .20], SPOT = [.24, .16, .16];
      for (const e of [-1, 1]) { put(far, U, e, 1.06, F, WHITE); put(far, V, e, 1.08, F, WHITE); put(far, V, e, 1, F + .02, GREEN); put(far, U, e, 1, F + .03, RED); put(near, U, e, .6, F + .04, tint(RED, .8)); put(near, V, e, .55, F + .04, tint(GREEN, .72));
        for (const [a, b, r] of [[148, 152, 9], [158, 130, 7], [140, 105, 8], [112, 92, 6], [122, 158, 6], [70, 140, 5]]) dot(e, a, b, r, F + .05, WHITE); for (const [a, b, r] of [[108, 142, 9], [108, 112, 8], [78, 118, 7], [80, 22, 7], [92, 42, 7], [48, 44, 6]]) dot(e, a, b, r, F + .05, SPOT); for (const [a, b, r] of [[104, 26, 6], [58, 14, 5], [70, 56, 5]]) dot(e, a, b, r, F + .05, WHITE);
        far.bar(w.p(e * .08, base + 2.35, F), w.p(e * .42, base + 3.15, F), .03, .03, 4, [.85, .60, .20]); far.bar(w.p(e * .9, base - .3, F - .1), w.p(e * .9, base + 1.2, F - .1), .04, .04, 4, STEEL); out.solid(...world(s, -h - F, e * 1.2), .7, y + base + 2.6); }
      far.rock(-h - F, base + 1.25, 0, .14, .95, .16, [.55, .38, .16], { seed: 3, rough: 0, sides: 6, rows: 3, sunk: 1 }); far.rock(-h - F, base + 2.2, 0, .18, .2, .2, [.90, .62, .16], { seed: 4, rough: 0, sides: 6, rows: 2, sunk: 1 }); }
    const n = [-cos(YAW), sin(YAW)], text = (t, d, v, k, hw, size, c) => { const [x, z] = world(s, -h - d, v); out.text(t, x, z, ...n, hw, y + base + k, size, c); };
    text('나비정원', D - .04, -1, 3.72, 1.55, .72, [.82, .80, .76]); text('ButterFly', D - .04, 1.75, 4.08, .75, .3, [.82, .80, .76]); text('Garden', D - .04, 1.65, 3.72, .6, .3, [.82, .80, .76]); text('IN', .02, GATE[1] + 1.45, .35, .35, .5, DARK); text('OUT', .02, -GATE[1] - 1.5, .35, .45, .5, DARK); text('5월~10월 개방', .02, GATE[1] - 1.5, 1.6, .6, .16, DARK); yield;
    // walls: every side is shut but the door on the left, and that one too in the cold months
    for (const [ax, e] of [[0, -1], [0, 1], [1, -1], [1, 1]]) for (let t = -h; t <= h + .01; t += .95) if (!(ax && e < 0) || abs(t - GATE[1]) > GATE_W + .4) out.solid(...world(s, ...(ax ? [e * h, t] : [t, e * h])), .42, y + base + B);
    if (!on) for (const e of [-.5, .5]) out.solid(...world(s, -h, GATE[1] + e), .45, y + base + B);
    if (on) for (const e of [-1, 1]) near.box(-h, base, GATE[1] + e * GATE_W, .1, 3.2, .08, DARK); yield;
    // beds: timber edge, soil, shrubs and flowers from May to October, straw mats and bound shrubs in the cold months
    let b = 0; for (const [x, z, a, c] of BEDS) { b++; for (const [u0, v0, u1, v1, o] of [[x - a, z - c, x + a, z - c, [0, 0, -1]], [x - a, z + c, x + a, z + c, [0, 0, 1]], [x - a, z - c, x - a, z + c, [-1, 0, 0]], [x + a, z - c, x + a, z + c, [1, 0, 0]]]) quad(far, [u0, g(u0, v0) - .1, v0], [u1, g(u1, v1) - .1, v1], [u1, g(u1, v1) + .3, v1], [u0, g(u0, v0) + .3, v0], o, WOOD);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const p = 2 * a / 3, u = x - a + i * p, v = z - c + j * p; floor(far, u, v, u + p, v + p, .27, on ? tint(mix(SOIL, LEAF, .5 + hash(i, j, b) * .25), .9) : tint(STRAW, .80 + hash(i, j, b) * .16)); if (!on) for (let k = 0; k < 2; k++) { const e = u + p * hash(k, i + b, j), q = v + p * hash(k, j + b, i + 7); far.rock(e, g(e, q) + .27, q, .95 + hash(k, i, j) * .6, .07, .5 + hash(k, j, i) * .4, tint(STRAW, .78 + hash(k, i + j, b) * .42), { seed: k + i * 5 + j * 11 + b, sides: 6, rows: 0, rough: .45, sunk: .2 }); for (let l = 0; l < 2; l++) near.blade(e + l * .3, g(e, q) + .27, q, .16, .06, k * 2.1 + l, .3, tint(STRAW, 1.25)); } }
      for (let i = 0; i < 9; i++) { const u = x - 3.7 + (i % 3) * 3.7 + (hash(i, b, 1) - .5) * 1.1, v = z - 3.7 + (i / 3 | 0) * 3.7 + (hash(i, b, 2) - .5) * 1.1, f = g(u, v) + .25, r = .55 + hash(i, b, 3) * .4;
        if (on) { // clumps of long narrow leaves, flower spikes or flat heads on stems above them
          const F = [[.72, .36, .54], [.88, .70, .22], [.50, .38, .72], [.90, .88, .82], [.80, .34, .20]][(i + b) % 5], spike = (i + b) % 2, R = r * 1.5;
          for (let n = 0; n < 20; n++) { const w = n * 2.4 + i, e = (n + .5) / 20, q = R * .85 * Math.sqrt(e), l = r * (1.15 - .55 * e) * (.8 + .4 * hash(n, i, b)); (n % 2 ? near : far).blade(u + sin(w) * q, f - .02, v + cos(w) * q, l, n % 2 ? .11 : .22, w + hash(n, b, i) - .5, l * (.15 + .5 * e), tint(LEAF, .55 + .5 * hash(n, i, 3) + .2 * (1 - e))); }
          for (let n = 0; n < 7; n++) { const w = n * 2.4 + b, q = R * .7 * Math.sqrt((n + .5) / 7), l = r * (1.15 + .5 * hash(n, b, i)), U = u + sin(w) * q, V = v + cos(w) * q, d = .03 + .015 * hash(n, i, 2), c = tint(F, .85 + hash(n, i, 6) * .3); if (spike) near.blade(U, f + l * .72, V, .28, .05, w, .03, c); else quad(near, [U - d, f + l, V - d], [U + d, f + l + .02, V - d], [U + d, f + l, V + d], [U - d, f + l - .02, V + d], [0, 1, 0], c); near.blade(U, f, V, l, .02, w, 0, tint(LEAF, .7)); } }
        else { const k = r * 1.05; far.bar([u, f, v], [u, f + k * 1.3, v], .26 * r + .07, .1 * r + .03, 6, tint(STRAW, .8 + hash(i, b, 4) * .25), 1); near.bar([u, f + k * .6, v], [u, f + k * .66, v], .2 * r + .07, .2 * r + .07, 5, tint(WOOD, .7)); for (let t = 0; t < 4; t++) { const w = t * 1.6 + i; near.blade(u, f + k * 1.25, v, .4, .03, w, .24, [.36, .29, .24]); } } }
      out.solid(...world(s, x, z), 3.1, y + g(x, z) + .9); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) out.solid(...world(s, x + i * 2.9, z + j * 2.9), 1.6, y + g(x, z) + .6); yield; }
    // the round place in the middle: a post with a dish of fruit for the butterflies, and two benches
    const f = g(0, 0); far.bar([0, f - .1, 0], [0, f + .95, 0], .07, .06, 6, WOOD); far.bar([0, f + .93, 0], [0, f + 1, 0], .34, .38, 10, on ? [.66, .52, .36] : WOOD, 1); if (on) for (let i = 0; i < 5; i++) near.rock(sin(i * 1.26) * .2, f + 1.01, cos(i * 1.26) * .2, .075, .05, .075, [[.93, .55, .16], [.86, .30, .24], [.94, .82, .35]][i % 3], { seed: i, rough: 0, sides: 6, rows: 1, sunk: 0 }); out.solid(s.x, s.z, .3, y + f + 1);
  },
};
export function build(s, env, out) { return make[s.k](s, env, out); }
