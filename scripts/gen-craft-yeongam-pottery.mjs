// Yeongam Pottery Museum, 5 Seohojeong-gil, Gurim village. The plan is the mapped
// outline at 34.76059 N, 126.62036 E, read against an aerial picture: a big
// hipped-gable tile roof over the rear hall, and in front of it two flat-roofed
// halls whose outer sides end in bays of five, each bay with its own sloping tile
// skirt and white-capped hips, with the glazed way in between them.
// Heights, wall finish, openings, planting and signs are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';

const b = startModel(588, [.62, .47, .28]), id = 'craft-yeongam-pottery';
const G = 2, F = 2.45;
const wallHex = 0xbdb5a4, ochre = 0xa3805c, stone = 0x8f887c, tile = 0x3f444a, dark = 0x352c27, wood = 0x6f4d36, frame = 0x4a4641, glass = 0x47616a, lime = 0xc9c5ba, deck = 0xb4b2aa;
const mix = (a, c, t) => a + (c - a) * t;
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; return { l, f: (u, y, d = 0) => [m[0] + t[0] * u - t[1] * d, y, m[1] + t[1] * u + t[0] * d] }; };
// Ribbed tile slope between an eave edge and a top edge.
function slope(A, B, C, D, pitch = 1, seg = 2) {   // A, B eave left to right; C above B, D above A
  const L = (p, q, t) => p.map((v, i) => mix(v, q[i], t)), n = Math.max(1, Math.round(Math.hypot(B[0] - A[0], B[2] - A[2]) / pitch)), sag = () => 0;
  const at = (s, t) => { const p = L(L(A, B, s), L(D, C, s), t); p[1] += sag(t); return p; }, w = [(B[0] - A[0]), (B[2] - A[2])], l = Math.hypot(...w), e = [w[0] / l, w[1] / l];
  for (let j = 0; j < seg; j++) for (let i = 0; i < n; i += 2) { const s0 = i / n, s1 = Math.min(1, (i + 2) / n); addQuad(b, at(s0, j / seg), at(s1, j / seg), at(s1, (j + 1) / seg), at(s0, (j + 1) / seg), jitter(b, tile, .08)); }
  // Rolls run straight up the slope and stop at the hips.
  const dx = (D[0] - A[0]) * e[0] + (D[2] - A[2]) * e[1], cx = (B[0] - C[0]) * e[0] + (B[2] - C[2]) * e[1], run = Math.abs((D[0] - A[0]) * e[1] - (D[2] - A[2]) * e[0]), inX = [-e[1], e[0]], dir = Math.sign(((D[0] + C[0]) - (A[0] + B[0])) * inX[0] + ((D[2] + C[2]) - (A[2] + B[2])) * inX[1]);
  for (let i = 0; i < n; i++) {
    const u = (i + .5) / n * l - l / 2, lim = Math.min(1, dx > .01 ? (u + l / 2) / dx : 1, cx > .01 ? (l / 2 - u) / cx : 1); if (lim < .06) continue;
    const P = (t, d, h) => [(A[0] + B[0]) / 2 + e[0] * (u + d) + inX[0] * dir * run * t, mix(A[1], D[1], t) + sag(t) + h, (A[2] + B[2]) / 2 + e[1] * (u + d) + inX[1] * dir * run * t], hex = jitter(b, 0x545a61, .1), m = 2 * (lim > 0) - (lim < .6);
    for (let j = 0; j < m; j++) { const t0 = lim * j / m, t1 = lim * (j + 1) / m; addQuad(b, P(t0, -.13, .02), P(t0, 0, .17), P(t1, 0, .17), P(t1, -.13, .02), hex); addQuad(b, P(t0, 0, .17), P(t0, .13, .02), P(t1, .13, .02), P(t1, 0, .17), shade(hex, .86)); }
    addTri(b, P(0, -.1, -.04), P(0, .1, -.04), P(0, 0, .17), HUE.makse);
  }
}
// Tiled roof on a budget: a two-sided roll for each tile row, hipped-gable or
// plain gable. X, Z: half size at the eaves, gx: half length of the ridge.
function roof({ cx = 0, cz = 0, turn = false, X, Z, eave, ridge, hip = true, gx = hip ? X - Z * .78 : X, zg = Z * .42, lift = .3, pitch = .72, seg = 2, inset = 1.2, r = .1, gable = 0x71583f, raf = 1.5, rh = .36, rafter = wood, light = false, soffit = 0x54402f, inner = 0, rolls = true }) {
  const at = (x, y, z) => turn ? [cx + z, y, cz - x] : [cx + x, y, cz + z];
  const H = x => hip && !(inner && x * inner > 0);   // inner: the end that meets the main hall is a plain gable
  const hipX = z => !hip || z <= zg ? gx : mix(gx, X, (z - zg) / (Z - zg)), hipZ = x => mix(zg, Z, (x - gx) / (X - gx));
  const high = (x, z) => {
    const ax = Math.abs(x), az = Math.abs(z), h = H(x), side = h && ax > hipX(az) + 1e-6, run = side ? hipZ(ax) : az, t = run / Z;
    const s = h ? Math.max(0, (run - zg) / (Z - zg)) : t, c = !h ? ax / X : side ? az / hipZ(ax) : ax / Math.max(.01, hipX(az));
    return ridge - (ridge - eave) * (1.3 * t - .3 * t * t) + lift * s * s * Math.min(1, c) ** 3 + lift * (h ? .35 * Math.min(1, ax / gx) ** 4 * (1 - t) : .5 * (ax / X) ** 3 * (1 - s));
  };
  const P = (x, z, up = 0) => at(x, high(x, z) + up, z), put = (s, hex, ...v) => addQuad(b, ...(s < 0 ? v.reverse() : v), hex), up = (p, d) => [p[0], p[1] + d, p[2]];
  const slope = (len, top, point, sign) => {
    const n = Math.max(2, Math.round(2 * len / pitch)), w = 2 * len / n;
    // Tiles between the rolls: three rows in one piece where the slope is not cut by a hip.
    const whole = i => i >= 0 && i < n && top(-len + i * w) === 0 && top(-len + (i + 1) * w) === 0, start = Array.from({ length: n }, (_, i) => i).findIndex(whole);
    const span = i => !whole(i) ? 1 : (i - start) % 3 ? 0 : whole(i + 2) ? 3 : whole(i + 1) ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const u0 = -len + i * w, u1 = u0 + w, m = (u0 + u1) / 2, a0 = top(u0), a1 = top(u1), am = top(m), hex = jitter(b, HUE.roll, .12), row = (h, d, e) => up(point(m + d, am, h), e);
      for (let k = 0; k < seg; k++) {
        const f = k / seg, g = (k + 1) / seg;
        if (span(i)) { const e = -len + (i + span(i)) * w, t = top(e); put(sign, jitter(b, HUE.tile, .1), point(u0, a0, f), point(u0, a0, g), point(e, t, g), point(e, t, f)); }
        if (am > .95) continue;
        if (light) { put(sign, hex, row(f, -r, .05), row(g, -r, .05), row(g, r, .05), row(f, r, .05)); continue; }
        put(sign, hex, row(f, -r, 0), row(g, -r, 0), row(g, 0, r * 1.25), row(f, 0, r * 1.25));
        put(sign, shade(hex, .84), row(f, 0, r * 1.25), row(g, 0, r * 1.25), row(g, r, 0), row(f, r, 0));
      }
      if (!light || sign > 0 && len === X) { const e = [up(point(m - r, 1, 1), -.05), up(point(m + r, 1, 1), -.05), up(point(m, 1, 1), r * 1.25)];
      addTri(b, ...(sign < 0 ? [e[1], e[0], e[2]] : e), HUE.makse); }
    }
  };
  // Fascia, boarded soffit and painted rafters.
  const under = (len, edge) => {
    const n = len > 7 && hip ? 6 : 3, m = Math.round(2 * len / raf);
    for (let i = 0; i < n; i++) {
      const u0 = mix(-len, len, i / n), u1 = mix(-len, len, (i + 1) / n), p = edge(u0, 0), q = edge(u1, 0);
      addQuad(b, up(p, -.13), up(q, -.13), q, p, 0x43302a); addQuad(b, up(p, -.13), up(edge(u0, inset), -.13), up(edge(u1, inset), -.13), up(q, -.13), soffit);
    }
    if (raf) for (let i = 0; i <= m; i++) {
      const u = mix(-len + .2, len - .2, i / m), g = (u + len) / 2 / len * n, j = Math.min(n - 1, g | 0), on = d => { const v = edge(mix(-len, len, j / n), d), w = edge(mix(-len, len, (j + 1) / n), d); return v.map((c, k) => mix(c, w[k], g - j) - (k === 1 ? .13 : 0)); }, p = on(0), q = on(inset), d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, a = [-(q[2] - p[2]) / d * .055, 0, (q[0] - p[0]) / d * .055];
      const v = (o, k) => [o[0] + a[0] * k, o[1] - .015, o[2] + a[2] * k];
      addQuad(b, v(p, -1.4), v(q, -1.4), v(q, 1.4), v(p, 1.4), i % 2 ? rafter : shade(rafter, .8));
    }
  };
  // Ridges: tiles on a lime joint, with a raised end.
  const course = (v, w, h, end = 0) => {
    const d = Math.hypot(v[1][0] - v[0][0], v[1][2] - v[0][2]) || 1, nx = -(v[1][2] - v[0][2]) / d * w / 2, nz = (v[1][0] - v[0][0]) / d * w / 2, c = (p, k, y) => [p[0] + nx * k, p[1] + y, p[2] + nz * k];
    for (let i = 1; i < v.length; i++) for (const k of BOTH) for (const [y0, y1, w0, w1, hex] of [[-.1, h * .35, 1, 1, HUE.lime], [h * .35, h, 1.15, 0, HUE.ridge]]) {
      const [p, q] = k > 0 ? [v[i - 1], v[i]] : [v[i], v[i - 1]]; addQuad(b, c(p, k * w0, y0), c(q, k * w0, y0), c(q, k * w1, y1), c(p, k * w1, y1), hex);
    }
    const e = v.at(-1), z = v[0]; addQuad(b, c(e, 1, -.1), c(e, -1, -.1), c(e, -.6, h + end), c(e, .6, h + end), HUE.lime); addQuad(b, c(z, -1, -.1), c(z, 1, -.1), c(z, .6, h + end), c(z, -.6, h + end), HUE.lime);
  };
  const line = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n));
  course(line(light && X < 9 ? 2 : 4, t => P(mix(inner < 0 ? -X : -gx, inner > 0 ? X : gx, t), 0)), .3, rh, .12);
  for (const s of BOTH) {
    slope(X, u => !H(u) || Math.abs(u) <= gx ? 0 : hipZ(Math.abs(u)) / Z, (u, a, f) => P(u, s * Z * mix(a, 1, f)), s);
    under(X, (u, d) => P(Math.sign(u) * Math.min(Math.abs(u), X - (H(u) ? d * .8 : 0)), s * (Z - d)));
    if (H(s)) { slope(Z, u => Math.max(0, (Math.abs(u) - zg) / (Z - zg)), (u, a, f) => P(s * mix(gx, X, mix(a, 1, f)), u), -s); under(Z, (u, d) => P(s * (X - d), Math.sign(u) * Math.min(Math.abs(u), Z - d * .8))); }
    for (const k of BOTH) {
      if (!H(s)) { course(line(light ? 1 : 2, t => P(s * (X - .1), k * Z * mix(.03, .98, t))), .22, rh * .55); continue; }
      course(line(1, t => P(s * (gx - .05), k * mix(.05, zg, t))), .24, rh * .7); course(line(2, t => P(s * mix(gx, X - .12, t), k * mix(zg, Z - .12, t))), .22, rh * .62, .05);
    }
    if (hip && !H(s)) for (let i = 0; i < 8; i++) { const z0 = mix(-Z + 1.2, Z - 1.2, i / 8), z1 = mix(-Z + 1.2, Z - 1.2, (i + 1) / 8), x = s * (X - .5); put(s, wallHex, at(x, eave - .1, z1), at(x, eave - .1, z0), at(x, high(X - .5, z0) - .02, z0), at(x, high(X - .5, z1) - .02, z1)); }
    else if (hip) for (let i = 0; i < 6; i++) { const z0 = mix(-zg, zg, i / 6), z1 = mix(-zg, zg, (i + 1) / 6), x = s * (gx - .3), y = high(gx, zg) - .05; put(s, jitter(b, gable, .12), at(x, y, z1), at(x, y, z0), at(x, high(gx - .3, z0), z0), at(x, high(gx - .3, z1), z1)); }
  }
}
// Gurim jar: round shoulder, short neck. k: sides.
function jar(x, y, z, r, h, hex, k = 7, lid = false) {
  const P = [[0, .55], [.22, .86], [.55, 1], [.8, .82], [.9, .55], [1, .62]]; const c = jitter(b, hex, .12);
  for (let i = 1; i < P.length; i++) addPolyFrustum(b, { cx: x, cz: z, y0: y + P[i - 1][0] * h, y1: y + P[i][0] * h, r0: r * P[i - 1][1], r1: r * P[i][1], sides: k, hex: c, capTop: false, capBottom: false });
  if (lid) { addPolyFrustum(b, { cx: x, cz: z, y0: y + h, y1: y + h * 1.13, r0: r * .72, r1: r * .3, sides: k, hex: shade(hex, .85) }); } else addPolyFrustum(b, { cx: x, cz: z, y0: y + h * .93, y1: y + h * .94, r0: r * .56, r1: r * .55, sides: k, hex: 0x211a17 });
}

// White cap of plaster and tile along a hip or an upper edge.
const cap = (p, q, w = .34, h = .3) => { const d = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1, n = [-(q[2] - p[2]) / d * w / 2, (q[0] - p[0]) / d * w / 2], v = (o, k, y) => [o[0] + n[0] * k, o[1] + y, o[2] + n[1] * k]; addQuad(b, v(p, 1, -.12), v(q, 1, -.12), v(q, 1, h), v(p, 1, h), lime); addQuad(b, v(q, -1, -.12), v(p, -1, -.12), v(p, -1, h), v(q, -1, h), lime); addQuad(b, v(p, 1, h), v(q, 1, h), v(q, -1, h), v(p, -1, h), 0xd2cec3); addQuad(b, v(q, 1, -.12), v(q, -1, -.12), v(q, -1, h), v(q, 1, h), lime); addQuad(b, v(p, -1, -.12), v(p, 1, -.12), v(p, 1, h), v(p, -1, h), lime); };
// Granite cladding: pale slabs in courses with thin joints.
function slabs(f, u0, u1, y0, y1, d = 0) { panel(b, f, u0, u1, y0, y1, d, shade(wallHex, .66)); const n = Math.max(1, Math.round((y1 - y0) / .8)), m = Math.max(1, Math.round((u1 - u0) / 1.9)), h = (y1 - y0) / n, w = (u1 - u0) / m; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) panel(b, f, u0 + i * w + .012, u0 + (i + 1) * w - .012, y0 + j * h + .012, y0 + (j + 1) * h - .012, d + .012, jitter(b, wallHex, .06)); }
// Ribbon window: tall green-tinted panes over a row of low vents.
function ribbon(f, u0, u1, y0, y1, lit = 0) { const n = Math.max(2, Math.round((u1 - u0) / 1.15)), w = (u1 - u0) / n, v = y0 + (y1 - y0) * .24; panel(b, f, u0 - .08, u1 + .08, y0 - .08, y1 + .08, .02, 0x9aa09a); bar(b, f, u0 - .2, u1 + .2, y0 - .24, y0 - .08, 0, .14, stone); for (let i = 0; i < n; i++) { const a = u0 + i * w + .05, c = u0 + (i + 1) * w - .05; panel(b, f, a, c, v + .05, y1, .035, jitter(b, 0x64786a, .1), lit && i % 3 === 1 ? GLOW : 0); panel(b, f, a, c, y0, v - .03, .035, jitter(b, 0x3f4f4d, .1)); } }

// Rear hall: the big roof, seen over everything else.
const eaveY = F + 7, topY = F + 9.1, deckY = F + 8.55;
{
  const U = 19, cz = -10.6, W = 8, H = F + 8.9;
  addBox(b, -U, U, 0, F, cz - W, cz + W, stone);
  for (const [s, d, h] of [['back', W, U], ['left', U, W], ['right', U, W]]) {
    const f = wallFrame(s, d, 0, cz); slabs(f, -h, h, F, H); bar(b, f, -h, h, H - .5, H, 0, .14, shade(wallHex, .84));
    if (s === 'back') { for (const y of [F + 1.2, F + 5]) for (const u of [-12.5, 0, 12.5]) ribbon(f, u - 3.4, u + 3.4, y, y + 2.1); } else { ribbon(f, -6.4, -1, F + 1.2, F + 3.3); ribbon(f, -6.4, -1, F + 5, F + 7.1); bar(b, f, 2.4, 4.4, F, F + 2.3, .02, .12, 0x59513f); }
  }
  roof({ cz, X: 21, Z: 10.2, eave: H + .15, ridge: H + 6.1, gx: 16.4, zg: 6.4, lift: .55, pitch: 1, seg: 2, inset: 2.1, raf: 1.6, rafter: 0x8d8577, soffit: 0x8f897d, rh: .62, light: true, gable: 0xb0a794 });
  { const T = H + 6.1, K = T - 4.15; cap([-16.6, T + .1, cz], [16.6, T + .1, cz], .62, .72); for (const s of BOTH) for (const k of BOTH) { cap([s * 16.4, K + .12, cz + k * 6.4], [s * 20.9, H + .68, cz + k * 10.1], .4, .34); cap([s * 16.4, T, cz + k * .3], [s * 16.4, K + .15, cz + k * 6.4], .36, .34); } }
}

// Front halls. Q: eave line of the bay, I: upper edge of its tile skirt round the flat roof, V: walls.
for (const s of BOTH) {
  const Q = [[-20.2, -8.6], [-28.8, -.8], [-28.8, 10], [-21.3, 17.7], [-10.2, 17.5], [-3.9, 10.2]], I = [[-20.6, -4.8], [-24.6, -1.4], [-24.6, 6.4], [-19.6, 11.6], [-11.8, 11.5], [-6.6, 5.9]], V = [[-19.6, -7], [-27.3, -.1], [-27.3, 9.3], [-20.7, 16.1], [-10.8, 15.9], [-5.3, 9.2]];
  const m = p => [p[0] * -s, p[1]], P = (p, y) => { const q = m(p); return [q[0], y, q[1]]; };
  for (let i = 0; i < 5; i++) {
    const o = L => s < 0 ? [L[i], L[i + 1]] : [L[i + 1], L[i]], [q0, q1] = o(Q), [i0, i1] = o(I), [v0, v1] = o(V);
    const { l, f } = edge(m(v0), m(v1)), L = l / 2;
    slope(P(q0, eaveY), P(q1, eaveY), P(i1, topY), P(i0, topY), .8, 1);
    cap(P(i0, topY), P(i1, topY)); if (i === 0) cap(P(Q[0], eaveY + .05), P(I[0], topY)); cap(P(Q[i + 1], eaveY + .05), P(I[i + 1], topY), .32, .26);
    { const e = edge(m(q0), m(q1)); panel(b, e.f, -e.l / 2, e.l / 2, eaveY - .22, eaveY + .02, 0, 0x6d6a64); } addQuad(b, P(q0, eaveY - .22), P(v0, eaveY - .34), P(v1, eaveY - .34), P(q1, eaveY - .22), 0x8f897d);
    for (let k = 0, n = 7; k <= n; k++) { const t = k / n, at = (A, B, y) => { const p = A.map((v, e) => mix(v, B[e], t)); return P(p, y); }; addStrut(b, at(q0, q1, eaveY - .26), at(v0, v1, eaveY - .4), .1, 0xa09a8d); }   // pale rafters
    addQuad(b, P(i1, topY), P(i0, topY), P(i0, deckY), P(i1, deckY), shade(lime, .85));   // inner face of the parapet
    panel(b, f, -L, L, 0, F + .1, .06, stone); addQuad(b, f(-L, F + .1, .06), f(L, F + .1, .06), f(L, F + .1, 0), f(-L, F + .1, 0), stone); slabs(f, -L, L, F + .1, eaveY - .3);
    const a = -L + .9; ribbon(f, a, -a, F + .85, F + 2.75, 1); ribbon(f, a, -a, F + 4.15, F + 6.35, 1); bar(b, f, -L, L, F + 3.35, F + 3.5, 0, .06, shade(wallHex, .8));
  }
  // Flat roof, light grey, running back under the big eaves and across to the middle.
  const D = [...I, [0, 5.9], [0, -4], [-20.6, -4]], c = m([-12, 2]); for (let i = 0; i < D.length; i++) { const p = m(D[i]), q = m(D[(i + 1) % D.length]), t = [[p[0], deckY, p[1]], [q[0], deckY, q[1]], [c[0], deckY, c[1]]]; addTri(b, ...(s < 0 ? t : [t[1], t[0], t[2]]), jitter(b, deck, .03)); }
}

// Way in: glass doors under a deep dark canopy band, a set-back upper wall and a short tile eave.
{
  const z = 7.2, f = wallFrame('front', z), U = 5.6, H = eaveY + .1, C = wallFrame('front', 12.6), band = 0x4c5458;
  addBox(b, -7.4, 7.4, 0, F, -3, 15.6, 0xa59c8b); paving(b, -7.2, 7.2, 13, 15.55, F + .015, { size: 1.4, hex: 0xaaa190 });
  slabs(f, -U, U, F + 4, H); ribbon(f, -5, -2.1, F + 4.5, F + 6.6, 1); ribbon(f, 2.1, 5, F + 4.5, F + 6.6, 1); bar(b, f, -2, 2, F + 4.2, F + 7, 0, .18, 0xb9b3a4);
  slope([-4.6, eaveY + .1, 9], [4.6, eaveY + .1, 9], [5.6, topY, 5.9], [-5.6, topY, 5.9], 1, 1); addQuad(b, [-4.6, eaveY - .15, 9], [4.6, eaveY - .15, 9], [4.6, eaveY + .12, 9], [-4.6, eaveY + .12, 9], 0x6d6a64); addQuad(b, [-5.4, eaveY - .16, 7.2], [5.4, eaveY - .16, 7.2], [4.6, eaveY - .15, 9], [-4.6, eaveY - .15, 9], 0x8f897d); cap([-5.8, topY, 5.9], [5.8, topY, 5.9]);
  // Doors stand well back of the canopy edge; cheeks of stone either side.
  const D = wallFrame('front', 11); curtainWall(b, D, -U, U, F, F + 3.05, { cols: 10, rows: 1, glass: 0x4b5c5c, frame: 0x55504a, lit: .5, d: 0, bar: .1, depth: .14 }); bar(b, D, -U, U, F + 2.2, F + 2.32, 0, .16, 0x55504a);
  for (const u of [-3.6, -1.2, 1.2, 3.6]) for (const k of BOTH) bar(b, D, u + k * .14 - .03, u + k * .14 + .03, F + .8, F + 1.6, .1, .2, 0xa0a19d);
  for (const s of BOTH) { addBox(b, Math.min(s * U, s * 6.9), Math.max(s * U, s * 6.9), F, F + 3.1, 9.4, 11.4, wallHex); }
  // The band is wider at the wall than at its front.
  const B = [[-8.2, 10.6], [-7.2, 13.2], [7.2, 13.2], [8.2, 10.6]], y0 = F + 3.05, y1 = F + 4.1; for (let i = 0; i < 3; i++) { const e = edge(B[i], B[i + 1]), h = e.l / 2; panel(b, e.f, -h, h, y0 + .14, y1 - .12, 0, band); bar(b, e.f, -h - .05, h + .05, y1 - .12, y1, -.1, .08, 0x5d666a); bar(b, e.f, -h - .05, h + .05, y0, y0 + .14, -.1, .06, 0x3c4346); if (i === 1) for (let u = -h + 1.6; u < h - .5; u += 1.6) panel(b, e.f, u - .012, u + .012, y0 + .14, y1 - .12, .01, 0x363d40); }
  addQuad(b, ...B.map(([x, w]) => [x, y1 - .02, w]).reverse(), 0x7d8283); addQuad(b, ...B.map(([x, w]) => [x, y0 + .01, w]), 0x8d8a83); addQuad(b, [-8.2, y1 - .02, 10.6], [8.2, y1 - .02, 10.6], [8.2, y1 - .02, 7], [-8.2, y1 - .02, 7], 0x7d8283); addQuad(b, [-8.2, y0 + .02, 7], [8.2, y0 + .02, 7], [8.2, y0 + .02, 10.6], [-8.2, y0 + .02, 10.6], 0x8d8a83);
  signText(b, wallFrame('front', 13.2), '영암도기박물관', .5, y0 + .3, .5, { d: .03, hex: 0xd8d5cc, gap: .22, w: .12 });
  steps(b, { u: 0, w: 14, edge: 15.6, y0: G - .05, y1: F, n: 3, hex: 0xa59c8b, base: 0, cheek: false });
}
// Forecourt flaring to the drive, and beside the steps raised beds of rough granite with a clipped russet hedge.
{
  const y = G + .05; for (let j = 0; j < 4; j++) for (let i = 0; i < 6; i++) { const w = t => 6.8 + 3 * t, z = 16.7 + j * 2.6, a = w(j / 4), c = w((j + 1) / 4), x = (u, h) => -h + 2 * h * u / 6; addQuad(b, [x(i, c), y, z + 2.57], [x(i + 1, c) - .03, y, z + 2.57], [x(i + 1, a) - .03, y, z], [x(i, a), y, z], jitter(b, 0xb0a48e, .05)); }
  for (const s of BOTH) {
    const E = [[7.5, 13.2], [10.4, 17], [20.6, 18.6], [22.4, 21.6], [19.6, 25.4], [15.4, 26.9], [11, 26.7], [9.9, 21.5], [7.5, 16.6]].map(([x, z]) => [x * s, z]); if (s < 0) E.reverse();
    const hi = z => G + (z < 22 ? 1.05 : z < 26 ? .55 : .3), K = [s * 14.5, G + 1.05, 21.6];
    E.forEach((p, i) => { const q = E[(i + 1) % E.length], { l, f } = edge(q, p), k = Math.max(1, Math.round(l / 1.7)), Y = t => mix(hi(q[1]), hi(p[1]), t); for (let j = 0; j < k; j++) { const a = j / k, c = (j + 1) / k, U = t => -l / 2 + l * t; addQuad(b, f(U(a), .5, .12), f(U(c) - .02, .5, .12), f(U(c) - .02, Y(c), .12), f(U(a), Y(a), .12), jitter(b, 0x9f998c, .12)); } addQuad(b, f(-l / 2, Y(0), .12), f(l / 2, Y(1), .12), f(l / 2, Y(1), -.3), f(-l / 2, Y(0), -.3), 0xb0aa9d); addTri(b, [p[0], hi(p[1]) - .08, p[1]], [q[0], hi(q[1]) - .08, q[1]], [K[0], K[1] - .08, K[2]], 0x5f523d); });
    for (const [x0, z0, x1, z1, h] of [[10.1, 16.6, 10.9, 20.8, .55], [11.6, 18.4, 19.8, 19.8, .5]]) { for (let i = 0, n = 6; i < n; i++) for (let k = 0; k < 2; k++) { const long = x1 - x0 > z1 - z0, a = (i + .5) / n, e = (k + .5) / 2, x = s * (long ? mix(x0, x1, a) : mix(x0, x1, e)), z = long ? mix(z0, z1, e) : mix(z0, z1, a), c = jitter(b, 0x5a3a2f, .12), q = .85; addPolyFrustum(b, { cx: x, cz: z, y0: G + .8, y1: G + .98 + h * .7, r0: q, r1: q * 1.05, sides: 7, hex: c, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: G + .98 + h * .7, y1: G + 1.05 + h + b.rng() * .08, r0: q * 1.05, r1: q * .55, sides: 7, hex: shade(c, 1.15) }); } }
    for (let i = 0; i < 3; i++) jar(s * (13 + i * 1.5), G + .5, 24.4, .5, 1.15, [0x4f342a, 0x5e4031, 0x453631][i], 8, true);
  }
}
await finishModel(b, id, { quantum: .002, fine: 1 });
