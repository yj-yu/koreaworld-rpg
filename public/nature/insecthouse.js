// Insect and plant house (곤충식물원) and butterfly garden (나비정원) of Seoul Forest, as seen from outside. Drawn by kit.js, out of the main bundle.
//   The room and everything one can do is public/sights/insecthouse.js. The generic blocks of the city on both outlines are hidden in the map data.
//   SOURCED: outlines OpenStreetMap ways 856378840 and 856378841 (ODbL). 1,800 m2, 2 storeys, the rapid filtration building of the old Ttukdo water
//   plant (closed in 2003) with wide column spacing, glass entrance door since January 2025, butterfly garden next door open May to October
//   (mediahub.seoul.go.kr/archives/2013157, /2013179, /2013195).
//   ESTIMATE: no free photograph of the outside was found. Heights (9 m eave, glass roof 12 m), frame of light concrete with glass between, side and place
//   of the entrance, lettering, benches, and the whole build of the garden (steel arches with a net, four beds, straw over them from November to April).
import { hash, tint, mix } from './kit.js';

export const id = 'insecthouse', R = 230, FINE = 55;
const { sin, cos, PI, abs, max, min, hypot } = Math;
/** both sites share one turn: local +z looks north west out of the front, +x runs along the front to the south west */
export const YAW = Math.atan2(-.9021, -.4315), HOUSE = { x: 5401.2, z: 2780.8, hx: 25.1, hz: 13.6 }, GARDEN = { x: 5430.9, z: 2782.5, h: 13.3 };
/** entrance of the house and gate of the garden, in the metres of their own site: [x, z] */
export const DOOR = [-16.75, 13.6], GATE = [-13.3, 0], GATE_W = 1.5;
export const world = (s, u, v) => [s.x + cos(YAW) * u + sin(YAW) * v, s.z - sin(YAW) * u + cos(YAW) * v];
/** the butterfly garden is open from May to October */
export const butterflies = month => month >= 5 && month <= 10;
/** the four beds: middle x, z and half sizes; the paths between them form a cross with a round place in the middle */
export const BEDS = [[-7.2, -7.2], [7.2, -7.2], [-7.2, 7.2], [7.2, 7.2]].map(([x, z]) => [x, z, 5, 5]);
const month = () => new Date(Date.now() + 324e5).getUTCMonth() + 1;
const SITES = [{ k: 'house', x: HOUSE.x, z: HOUSE.z, r: 27 }, { k: 'garden', x: GARDEN.x, z: GARDEN.z, r: 18 }];
export const sites = (d, x, z, R) => SITES.filter(s => (x - s.x) ** 2 + (z - s.z) ** 2 < (R + s.r) ** 2);

const CON = [.74, .73, .69], BASE = [.50, .49, .47], STEEL = [.36, .39, .38], WHITE = [.86, .87, .85], WOOD = [.55, .43, .31], LEAF = [.27, .40, .20], STRAW = [.70, .60, .38], SOIL = [.36, .29, .22];
// quad that is seen from the side o
const quad = (S, a, b, c, d, o, col) => { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], k = (u[1] * v[2] - u[2] * v[1]) * o[0] + (u[2] * v[0] - u[0] * v[2]) * o[1] + (u[0] * v[1] - u[1] * v[0]) * o[2]; return k < 0 ? S.quad(a, d, c, b, col) : S.quad(a, b, c, d, col); };
// fine wire: a sliver seen from both sides (2 triangles)
const wire = (S, a, b, w, col) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], up = abs(d[1]) > hypot(d[0], d[2]), l = hypot(d[0], d[2]) || 1, e = up ? (abs(a[0]) > abs(a[2]) ? [0, 0, w] : [w, 0, 0]) : [0, w, 0], p = a.map((v, i) => v + e[i]), m = b.map((v, i) => v + e[i] * .4); S.tri(a, m, p, col); S.tri(a, p, m, col); };
export const EAVE = 9, RIDGE = 12, FLOOR2 = 4.2, NAVE = 9;

const make = {
  * house(s, env, out) {
    const { far, near } = out, { hx, hz } = HOUSE, P = world(s, DOOR[0], DOOR[1] + 1.6), y = env.H(...P) + .06, n = 9, m = 5; for (const S of [far, near]) S.at(s.x, y, s.z, YAW);
    // four walls: [length half, distance, turn of the wall, bays]
    let q = 0; for (const [L, D, turn, bays] of [[hx, hz, 0, n], [hx, hz, PI, n], [hz, hx, PI / 2, m], [hz, hx, -PI / 2, m]]) {
      const c = cos(turn), i0 = sin(turn), T = (u, h, d) => [c * u + i0 * (D + d), h, -i0 * u + c * (D + d)], o = [i0, 0, c], w = 2 * L / bays;
      const F = (S, a, b, h0, h1, d, col) => quad(S, T(a, h0, d), T(b, h0, d), T(b, h1, d), T(a, h1, d), o, col), top = (S, a, b, h, d0, d1, col) => quad(S, T(a, h, d0), T(b, h, d0), T(b, h, d1), T(a, h, d1), [0, 1, 0], col);
      F(far, -L - .1, L + .1, -3.2, .5, .1, BASE); top(far, -L, L, .5, -.25, .1, tint(BASE, 1.15)); F(far, -L, L, FLOOR2 - .35, FLOOR2 + .45, .06, CON); top(far, -L, L, FLOOR2 + .45, -.25, .06, CON); F(far, -L - .12, L + .12, EAVE - 1, EAVE + .45, .12, CON); top(far, -L - .12, L + .12, EAVE + .45, -.4, .12, tint(CON, 1.1)); quad(far, T(-L, EAVE + .45, -.4), T(L, EAVE + .45, -.4), T(L, EAVE - .1, -.4), T(-L, EAVE - .1, -.4), o.map(v => -v), tint(CON, .8));
      F(far, -L, L, EAVE - 1.06, EAVE - 1, .1, tint(CON, .55));
      for (let i = 0; i <= bays; i++) { const u = -L + i * w, a = i ? u - .3 : u - .1, b = i < bays ? u + .3 : u + .1; F(far, a, b, .5, EAVE - 1, .1, tint(CON, .93 + hash(i, q, 2) * .08)); for (const [e, k] of [[a, -1], [b, 1]]) if (abs(e) < L) quad(far, T(e, .5, -.25), T(e, .5, .1), T(e, EAVE - 1, .1), T(e, EAVE - 1, -.25), [k * c, 0, -k * i0], tint(CON, .7)); }
      for (let i = 0; i < bays; i++) for (let f = 0; f < 2; f++) {
        const a = -L + i * w + .3, b = a + w - .6, h0 = f ? FLOOR2 + .45 : .5, h1 = f ? EAVE - 1 : FLOOR2 - .35; if (!q && i === 1 && !f) continue; const lobby = !q && i < 2;
        for (let k = 0; k < 4; k++) { const u0 = a + (b - a) * k / 4, u1 = a + (b - a) * (k + 1) / 4, t = hash(i * 9 + k, f, q); far.mark(0, lobby ? .5 : .16 + .12 * t); const hm = h0 + (h1 - h0) * .62, g = mix([.33, .38, .36], [.55, .60, .62], t * .55 + f * .25); F(far, u0, u1, h0, hm, -.25, tint(g, .84)); F(far, u0, u1, hm, h1, -.25, mix(g, [.66, .71, .74], .4)); far.mark(); if (k) F(near, u0 - .03, u0 + .03, h0, h1, -.2, STEEL); }
        F(near, a, b, h0 + (h1 - h0) * .62 - .025, h0 + (h1 - h0) * .62 + .035, -.2, STEEL);
        // plants pressed against the glass from inside: fans of long leaves
        if (!lobby) for (let j = 0; j < 2; j++) { const u = a + .5 + (b - a - 1) * hash(i, j + f * 3, q + 5), r = 1.1 + hash(i, j, q + 8) * 1.3, g = mix([.30, .35, .31], tint(LEAF, .9 + hash(i, j, f + 3) * .5), .62); for (let l = 0; l < 5; l++) { const t = -1.1 + l * .55 + hash(l, i, j) * .25, e = [max(a, min(b, u + sin(t) * r)), min(h1 - .05, h0 + .1 + cos(t) * r)], w = .13; const p = [u + sin(t) * r * .3 + cos(t) * w, h0 + cos(t) * r * .3 - sin(t) * w], m = [max(a, u + sin(t) * r * .3 - cos(t) * w), h0 + cos(t) * r * .3 + sin(t) * w], A = T(...p, -.235), B = T(...e, -.235), C = T(...m, -.235), S = j || !f && (i & 1) ? near : far; S.tri(A, B, C, g); } }
      }
      q++; yield;
    }
    // flat roof round the glass roof of the nave
    const g0 = -13.94, g1 = hx - 1.2, t0 = EAVE - .1, roof = [.45, .45, .44]; for (const [a, b, c, d] of [[-hx, g0, -hz, hz], [g0, g1, -hz, -NAVE], [g0, g1, NAVE, hz], [g1, hx, -hz, hz]]) quad(far, [a, t0, c], [b, t0, c], [b, t0, d], [a, t0, d], [0, 1, 0], roof);
    const rise = v => EAVE + .5 + (RIDGE - EAVE - .5) * (1 - abs(v) / NAVE), K = 14; for (const e of [-1, 1]) { quad(far, [g0, t0, e * NAVE], [g1, t0, e * NAVE], [g1, EAVE + .5, e * NAVE], [g0, EAVE + .5, e * NAVE], [0, 0, e], WHITE); for (let i = 0; i < K; i++) for (let j = 0; j < 2; j++) { const a = g0 + (g1 - g0) * i / K, b = g0 + (g1 - g0) * (i + 1) / K, v0 = e * NAVE * (1 - j / 2), v1 = e * NAVE * (.5 - j / 2); far.mark(0, .14); quad(far, [a, rise(v0), v0], [b, rise(v0), v0], [b, rise(v1), v1], [a, rise(v1), v1], [0, 1, e], mix([.40, .52, .52], [.58, .69, .73], hash(i, j, e + 4))); far.mark(); }
      for (let i = 0; i <= K; i += 1) { const a = g0 + (g1 - g0) * i / K; quad(i % 2 ? near : far, [a - .05, rise(NAVE) + .05, e * NAVE], [a + .05, rise(NAVE) + .05, e * NAVE], [a + .05, RIDGE + .05, 0], [a - .05, RIDGE + .05, 0], [0, 1, e], WHITE); } }
    for (const [u, k] of [[g0, -1], [g1, 1]]) { far.mark(0, .12); const a = [u, EAVE + .5, -NAVE], b = [u, EAVE + .5, NAVE], c = [u, RIDGE, 0]; k > 0 ? far.tri(a, c, b, [.44, .55, .56]) : far.tri(a, b, c, [.44, .55, .56]); far.mark(); quad(far, [u, t0, -NAVE], [u, t0, NAVE], [u, EAVE + .5, NAVE], [u, EAVE + .5, -NAVE], [k, 0, 0], WHITE); }
    far.bar([g0, RIDGE + .05, 0], [g1, RIDGE + .05, 0], .09, .09, 4, WHITE); yield;
    // entrance: a glass porch under a steel roof, wooden steps, the name above it
    const X = DOOR[0], w = 2.4, D = 2.2, H = 3.1; far.mark(0, .75); for (const e of [-1, 1]) quad(far, [X + e * w, .1, hz + .06], [X + e * w, .1, hz + D], [X + e * w, H, hz + D], [X + e * w, H, hz + .06], [e, 0, 0], [.50, .60, .60]); quad(far, [X - w, .1, hz + D], [X - .95, .1, hz + D], [X - .95, H, hz + D], [X - w, H, hz + D], [0, 0, 1], [.47, .57, .58]); quad(far, [X + .95, .1, hz + D], [X + w, .1, hz + D], [X + w, H, hz + D], [X + .95, H, hz + D], [0, 0, 1], [.47, .57, .58]); quad(far, [X - .95, .1, hz + D - .05], [X + .95, .1, hz + D - .05], [X + .95, H, hz + D - .05], [X - .95, H, hz + D - .05], [0, 0, 1], [.58, .63, .56]); far.mark();
    for (const e of [-1, 1]) { far.box(X + e * w, 0, hz + D, .12, H, .12, STEEL); far.box(X + e * .98, 0, hz + D, .09, H, .1, STEEL); near.box(X + e * .1, .95, hz + D + .03, .04, .7, .05, WHITE); } near.box(X, .1, hz + D, .05, 2.5, .05, STEEL); far.box(X, 2.55, hz + D, 1.9, .08, .1, STEEL); far.box(X, H, hz + D / 2 + .25, 2 * w + .9, .26, D + .9, tint(STEEL, .9), { bottom: true, top: tint(STEEL, 1.2) });
    const Y0 = i => .1 - i * .15; for (let i = 0; i < 3; i++) far.box(X, Y0(i) - .7, hz + D + .55 + i * .34, 2 * w + 1.4, .7, 1.1, tint(WOOD, 1 - i * .06), { top: tint(WOOD, 1.12 - i * .08) }); for (let i = 0; i < 6; i++) near.box(X, .1, hz + D + .1 + i * .17, 2 * w + 1.4, .012, .012, tint(WOOD, .6));
    const N = [sin(YAW), cos(YAW)], text = (t, u, v, h, hw, k, col) => { const [a, b] = world(s, u, v); out.text(t, a, b, ...N, hw, y + h, k, col); };
    text('곤충식물원', X, hz + D + .72, H + .3, 2.3, .8, [.16, .30, .18]); quad(far, [X - 2.6, H + .22, hz + D + .66], [X + 2.6, H + .22, hz + D + .66], [X + 2.6, H + 1.2, hz + D + .66], [X - 2.6, H + 1.2, hz + D + .66], [0, 0, 1], WHITE); quad(far, [X - 2.6, H + .22, hz + D + .6], [X + 2.6, H + .22, hz + D + .6], [X + 2.6, H + 1.2, hz + D + .6], [X - 2.6, H + 1.2, hz + D + .6], [0, 0, -1], tint(WHITE, .7));
    yield; { const u = X + 4.3, v = hz + D + .2; near.box(u, -1, v, 1.3, 2.65, .1, [.22, .32, .24]); text('여름 10:00~17:00', u, v + .056, 1.2, .55, .14, WHITE); text('겨울 10:00~16:00', u, v + .056, .95, .55, .14, WHITE); text('월요일 휴관', u, v + .056, .68, .4, .14, [.95, .80, .35]); out.solid(...world(s, u, v), .5, y + 1.7); }
    // long planters with grasses before the front, two benches
    for (const u of [-6, 4, 14]) { const b = y - env.H(...world(s, u, hz + 1.6)), f = -b; near.box(u, f - .3, hz + 1.5, 5.4, .75, .9, tint(WOOD, .8), { top: SOIL }); for (let i = 0; i < 16; i++) near.blade(u - 2.5 + hash(i, u, 1) * 5, f + .42, hz + 1.2 + hash(i, u, 2) * .6, .4 + hash(i, u, 3) * .4, .09, hash(i, u, 4) * 6, .16, env.bare ? tint(STRAW, .7 + hash(i, u, 5) * .3) : tint(LEAF, .9 + hash(i, u, 5) * .7)); for (const e of [-1.8, -.6, .6, 1.8]) out.solid(...world(s, u + e, hz + 1.5), .55, y + f + .5); }
    yield; for (const [L, D, along] of [[hx, hz, 1], [hz, hx, 0]]) for (const e of [-1, 1]) for (let t = -L + 1.1; t <= L - 1; t += 1.95) { const d = e * (D - 1.45), p = along ? [t, d] : [d, t]; out.solid(...world(s, ...p), 1.12, y + EAVE); } // squares do not turn, so they stay a little inside the slanted wall
    for (const e of [-1, 1]) out.solid(...world(s, X + e * 1.75, hz + 1.1), .7, y + H); out.solid(...world(s, X, hz + .7), .8, y + H);
  },
  * garden(s, env, out) { // steel arches over two aisles, fine net between them, four beds
    const { far, near } = out, h = GARDEN.h, on = butterflies(month()), G = (u, v) => env.H(...world(s, u, v)), y = G(0, 0); for (const S of [far, near]) S.at(s.x, y, s.z, YAW); const g = (u, v) => G(u, v) - y, W = 3.1, TOP = 5.1, n = 6, col = tint(WHITE, .9);
    const floor = (S, u0, v0, u1, v1, d, c) => quad(S, [u0, g(u0, v0) + d, v0], [u1, g(u1, v0) + d, v0], [u1, g(u1, v1) + d, v1], [u0, g(u0, v1) + d, v1], [0, 1, 0], c);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const a = -h + i * h / 3, b = -h + j * h / 3; floor(far, a, b, a + h / 3, b + h / 3, .12, tint([.60, .55, .46], .95 + hash(i, j, 4) * .09)); } yield;
    const roofY = v => { const t = abs(v) / h; return W + (TOP - W) * Math.sqrt(max(0, 1 - (2 * abs(t - .5)) ** 2)) * .98; }; // two arches side by side, meeting over the middle row of posts
    const RB = [-1, -.88, -.66, -.34, -.12, 0, .12, .34, .66, .88, 1].map(v => v * h); let top = -9; for (const u of [-h, h]) for (const v of [-h, h]) top = max(top, g(u, v)); const base = top; // the frame is level, its posts reach down to the slope
    for (let i = 0; i <= n; i++) { const u = -h + i * 2 * h / n; for (const v of [-h, 0, h]) if (v || abs(u) > 2 && abs(u) < h - 1) { far.bar([u, g(u, v) - .2, v], [u, base + W, v], .05, .05, 4, col); if (!v) out.solid(...world(s, u, v), .1, y + base + W); } else if (!v && abs(u) > h - 1) far.bar([u, base + 2.5, v], [u, base + W, v], .05, .05, 4, col); for (let j = 0; j + 1 < RB.length; j++) far.bar([u, base + roofY(RB[j]), RB[j]], [u, base + roofY(RB[j + 1]), RB[j + 1]], .04, .04, 3, col); }
    for (const v of [-1, -.86, -.5, -.14, 0, .14, .5, .86, 1]) far.bar([-h, base + roofY(v * h), v * h], [h, base + roofY(v * h), v * h], .03, .03, 3, col); yield;
    // side walls: a kerb, rails, and the net as fine lines
    for (const [ax, e] of [[0, -1], [0, 1], [1, -1], [1, 1]]) { const gate = ax && e < 0, N = 6; for (let i = 0; i < N; i++) { const a = -h + i * 2 * h / N, b = a + 2 * h / N, p = (t, k, d = 0) => ax ? [e * (h + d), k, t] : [t, k, e * (h + d)], f = t => (ax ? g(e * h, t) : g(t, e * h)), o = ax ? [e, 0, 0] : [0, 0, e], seg = gate && (i === 2 || i === 3) ? (i === 2 ? [a, -GATE_W] : [GATE_W, b]) : [a, b], [c, d] = seg;
      quad(far, p(c, f(c) - .4, .1), p(d, f(d) - .4, .1), p(d, f(d) + .42, .1), p(c, f(c) + .42, .1), o, CON); quad(far, p(c, f(c) + .42, .1), p(d, f(d) + .42, .1), p(d, f(d) + .42, -.1), p(c, f(c) + .42, -.1), [0, 1, 0], tint(CON, 1.1)); quad(far, p(c, f(c), -.1), p(d, f(d), -.1), p(d, f(d) + .42, -.1), p(c, f(c) + .42, -.1), o.map(v => -v), tint(CON, .8));
      far.bar(p(c, base + 1.55), p(d, base + 1.55), .025, .025, 3, col); for (let j = 1; j < 7; j++) { const t = c + (d - c) * j / 7; wire(near, p(t, f(t) + .4), p(t, base + W), .02, tint(WHITE, .8)); } for (let k = 1; k < 5; k++) wire(near, p(c, f(c) + .4 + (base + W - f(c) - .4) * k / 5), p(d, f(d) + .4 + (base + W - f(d) - .4) * k / 5), .02, tint(WHITE, .8)); }
      for (let t = -h; t <= h + .01; t += .95) if (!gate || abs(t) > GATE_W + .4) out.solid(...world(s, ...(ax ? [e * h, t] : [t, e * h])), .42, y + base + W); }
    if (!on) for (const e of [-.85, 0, .85]) out.solid(...world(s, -h, e), .45, y + base + W); yield;
    // the gate: two leaves of steel and net, wide open in the season
    for (const e of [-1, 1]) { const f = g(-h, e * GATE_W), Q = on ? (t, k) => [-h - t * .97, k, e * (GATE_W + t * .25)] : (t, k) => [-h, k, e * (GATE_W - t)], L = GATE_W - .02; far.box(-h, f - .2, e * GATE_W, .1, 2.75 + base - f, .1, STEEL); for (const k of [.12, 1.1, 2.1]) far.bar(Q(.04, f + k), Q(L, f + k), .028, .028, 4, STEEL); for (const t of [.05, L]) far.bar(Q(t, f + .1), Q(t, f + 2.12), .028, .028, 4, STEEL); for (let i = 1; i < 7; i++) wire(near, Q(L * i / 7, f + .12), Q(L * i / 7, f + 2.1), .02, tint(WHITE, .8)); }
    quad(far, [-h - .06, base + 2.5, -1.6], [-h - .06, base + 2.5, 1.6], [-h - .06, base + 3.12, 1.6], [-h - .06, base + 3.12, -1.6], [-1, 0, 0], WHITE); { const [a, b] = world(s, -h - .07, 0); out.text('나비정원', a, b, -cos(YAW), sin(YAW), 1.1, y + base + 2.58, .46, [.20, .34, .52]); const [c, d] = world(s, -h - .2, 3), k = g(-h, 3); near.box(-h - .12, k - .1, 3, .06, 1.7, 1.1, [.22, .32, .24]); out.text('5월~10월 개방', c + cos(YAW) * .04, d - sin(YAW) * .04, -cos(YAW), sin(YAW), .5, y + k + 1.2, .15, WHITE); }
    yield;
    // beds: timber edge, soil, shrubs and flowers from May to October, straw mats and bound shrubs in the cold months
    let b = 0; for (const [x, z, a, c] of BEDS) { b++; for (const [u0, v0, u1, v1, o] of [[x - a, z - c, x + a, z - c, [0, 0, -1]], [x - a, z + c, x + a, z + c, [0, 0, 1]], [x - a, z - c, x - a, z + c, [-1, 0, 0]], [x + a, z - c, x + a, z + c, [1, 0, 0]]]) quad(far, [u0, g(u0, v0) - .1, v0], [u1, g(u1, v1) - .1, v1], [u1, g(u1, v1) + .3, v1], [u0, g(u0, v0) + .3, v0], o, WOOD);
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { const p = 2 * a / 3, u = x - a + i * p, v = z - c + j * p; floor(far, u, v, u + p, v + p, .27, on ? tint(mix(SOIL, LEAF, .5 + hash(i, j, b) * .25), .9) : tint(STRAW, .80 + hash(i, j, b) * .16)); if (!on) for (let k = 0; k < 2; k++) { const e = u + p * hash(k, i + b, j), q = v + p * hash(k, j + b, i + 7); far.rock(e, g(e, q) + .27, q, .95 + hash(k, i, j) * .6, .07, .5 + hash(k, j, i) * .4, tint(STRAW, .78 + hash(k, i + j, b) * .42), { seed: k + i * 5 + j * 11 + b, sides: 6, rows: 0, rough: .45, sunk: .2 }); for (let l = 0; l < 2; l++) near.blade(e + l * .3, g(e, q) + .27, q, .16, .06, k * 2.1 + l, .3, tint(STRAW, 1.25)); } }
      for (let i = 0; i < 9; i++) { const u = x - 3.7 + (i % 3) * 3.7 + (hash(i, b, 1) - .5) * 1.1, v = z - 3.7 + (i / 3 | 0) * 3.7 + (hash(i, b, 2) - .5) * 1.1, f = g(u, v) + .25, r = .55 + hash(i, b, 3) * .4;
        if (on) { // clumps of long narrow leaves, flower spikes or flat heads on stems above them
          const F = [[.72, .36, .54], [.88, .70, .22], [.50, .38, .72], [.90, .88, .82], [.80, .34, .20]][(i + b) % 5], spike = (i + b) % 2, R = r * 1.5;
          for (let n = 0; n < 20; n++) { const w = n * 2.4 + i, e = (n + .5) / 20, q = R * .85 * Math.sqrt(e), l = r * (1.15 - .55 * e) * (.8 + .4 * hash(n, i, b)); (n % 2 ? near : far).blade(u + sin(w) * q, f - .02, v + cos(w) * q, l, n % 2 ? .11 : .22, w + hash(n, b, i) - .5, l * (.15 + .5 * e), tint(LEAF, .55 + .5 * hash(n, i, 3) + .2 * (1 - e))); }
          for (let n = 0; n < 7; n++) { const w = n * 2.4 + b, q = R * .7 * Math.sqrt((n + .5) / 7), l = r * (1.15 + .5 * hash(n, b, i)), U = u + sin(w) * q, V = v + cos(w) * q, d = .03 + .015 * hash(n, i, 2), c = tint(F, .85 + hash(n, i, 6) * .3); if (spike) near.blade(U, f + l * .72, V, .28, .05, w, .03, c); else quad(near, [U - d, f + l, V - d], [U + d, f + l + .02, V - d], [U + d, f + l, V + d], [U - d, f + l - .02, V + d], [0, 1, 0], c); near.blade(U, f, V, l, .02, w, 0, tint(LEAF, .7)); } }
        else { const k = r * 1.05; far.bar([u, f, v], [u, f + k * 1.3, v], .26 * r + .07, .1 * r + .03, 6, tint(STRAW, .8 + hash(i, b, 4) * .25), 1); near.bar([u, f + k * .6, v], [u, f + k * .66, v], .2 * r + .07, .2 * r + .07, 5, tint(WOOD, .7)); for (let t = 0; t < 4; t++) { const w = t * 1.6 + i; near.blade(u, f + k * 1.25, v, .4, .03, w, .24, [.36, .29, .24]); } } }
      out.solid(...world(s, x, z), 3.4, y + g(x, z) + .9); for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) out.solid(...world(s, x + i * 3.1, z + j * 3.1), 1.7, y + g(x, z) + .6); yield; }
    // the round place in the middle: a post with a dish of fruit for the butterflies, and two benches
    const f = g(0, 0); far.bar([0, f - .1, 0], [0, f + .95, 0], .07, .06, 6, WOOD); far.bar([0, f + .93, 0], [0, f + 1, 0], .34, .38, 10, on ? [.66, .52, .36] : WOOD, 1); if (on) for (let i = 0; i < 5; i++) near.rock(sin(i * 1.26) * .2, f + 1.01, cos(i * 1.26) * .2, .075, .05, .075, [[.93, .55, .16], [.86, .30, .24], [.94, .82, .35]][i % 3], { seed: i, rough: 0, sides: 6, rows: 1, sunk: 0 }); out.solid(s.x, s.z, .3, y + f + 1);
  },
};
export function build(s, env, out) { return make[s.k](s, env, out); }
