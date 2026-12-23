// Lee Hyo-seok literature hall on its hill: low brick hall with shingle roofs, the curved garden wing,
// the round lawn with its timber deck, the entrance gate on the drive and the open air theatre.
// node scripts/gen-lit-pyeongchang-leehyoseok.mjs && node scripts/regional-landmarks/gangwon/finish.mjs lit-pyeongchang-leehyoseok
import { mulberry32 } from './lib/heritage-park-kit.mjs';
import { painted, frame, block, bar, lathe, tint, save, isMain, tris } from './gen-pyeongchang-woljeongsa-pagoda.mjs';
import { ground } from './gen-ranch-pyeongchang-daegwallyeong.mjs';

const { PI, cos, sin, min, max, abs, hypot, round } = Math;
const RY = -.52, BASE = 586, YARD = 7;
const BRICK = ['#a8633f', '#b56d45', '#9c5a3a', '#bb7850'], WOOD = '#4a3a30', TILE = ['#6e685e', '#5d574f', '#7b7468', '#544e47'], TRIM = '#3c3632';
const lerp = (a, b, t) => a + (b - a) * t, rnd = mulberry32(12);

// Brick wall panel with darker joints every few courses, looking to +z of f
function brick(f, x0, x1, y0, y1, z) {
  const n = max(1, round((y1 - y0) / .55)); f.pushQuad(0, [x0, y0, z - .02], [x1, y0, z - .02], [x1, y1, z - .02], [x0, y1, z - .02], '#6f452f');
  for (let i = 0; i < n; i++) { const a = lerp(y0, y1, i / n), c = lerp(y0, y1, (i + 1) / n) - .05, w = x1 - x0, m = max(1, round(w / 1.6)); for (let k = 0; k < m; k++) f.pushQuad(0, [x0 + w * k / m + .02, a, z], [x0 + w * (k + 1) / m - .02, a, z], [x0 + w * (k + 1) / m - .02, c, z], [x0 + w * k / m + .02, c, z], BRICK[(i * 3 + k * 5) % 4]); }
}
// Shingled gable roof, ridge along x, gable ends boarded. l x w is the eave size.
function gable(f, l, w, eave, rise, { ends = [1, 1], wall = 1.1, cols = 9 } = {}) {
  const R = 6;
  for (const s of [1, -1]) for (let j = 0; j < R; j++) for (let i = 0; i < cols; i++) { const sh = (j & 1) * .35, X = k => max(-l / 2, min(l / 2, -l / 2 + l * (k - sh) / cols)), z = t => s * w / 2 * (1 - t), y = t => eave + rise * t, a = j / R, c = (j + 1) / R, x0 = X(i), x1 = i === cols - 1 ? l / 2 : X(i + 1);
    const q = [[x0, y(a) + .07, z(a)], [x1, y(a) + .07, z(a)], [x1, y(c), z(c)], [x0, y(c), z(c)]]; f.pushQuad(0, ...(s > 0 ? q : q.reverse()), tint(TILE[(i * 5 + j * 3) % 4], .9 + rnd() * .2)); }
  for (const s of [1, -1]) { const A = [-l / 2, eave, s * w / 2], B = [l / 2, eave, s * w / 2], q = [[A[0], eave - .3, A[2]], [B[0], eave - .3, B[2]], [B[0], eave + .07, B[2]], [A[0], eave + .07, A[2]]]; f.pushQuad(0, ...(s > 0 ? q : q.reverse()), TRIM);
    const u = [[A[0], eave - .3, A[2]], [B[0], eave - .3, B[2]], [B[0], eave - .1, B[2] - s * wall], [A[0], eave - .1, A[2] - s * wall]]; f.pushQuad(0, ...(s > 0 ? u.reverse() : u), '#5a4838'); }
  [-1, 1].forEach((s, k) => { if (!ends[k]) return; const g = frame(f, s * l / 2, 0, 0, s * PI / 2), h = w / 2, W = h - wall, yb = eave - .1, top = eave + rise * (1 - 0) - .25, at = z => eave + rise * (1 - abs(z) / h) - .22;
    for (const q of [-1, 1]) { const v = [[q * h, eave - .32, .02], [0, eave + rise - .3, .02], [0, eave + rise + .1, .02], [q * h, eave + .1, .02]]; g.pushQuad(0, ...(q < 0 ? v : v.reverse()), TRIM); const u = [[q * h, eave - .3, 0], [0, eave + rise - .28, 0], [0, eave + rise - .28, -wall], [q * h, eave - .3, -wall]]; g.pushQuad(0, ...(q < 0 ? u.reverse() : u), '#5a4838'); }
    const n = 8; for (let i = 0; i < n; i++) { const a = -W + 2 * W * i / n, c = a + 2 * W / n - .04, z = -wall; g.pushQuad(0, [a, yb, z], [c, yb, z], [c, at(c), z], [a, at(a), z], tint('#5b483b', .85 + .3 * (i * 7 % 3) / 2)); }
    void top; });
  bar(f, [-l / 2, eave + rise + .04, 0], [l / 2, eave + rise + .04, 0], .13, TRIM);
}
// Row of brick piers with tall dark framed glazing and a boarded band above
function front(f, half, h, bays, { pier = .9, door = -1 } = {}) {
  const w = 2 * half / bays; f.pushQuad(0, [-half, h - 1, .05], [half, h - 1, .05], [half, h, .05], [-half, h, .05], WOOD); for (let k = 1; k < 4; k++) f.pushQuad(0, [-half, h - 1 + k * .25, .07], [half, h - 1 + k * .25, .07], [half, h - .96 + k * .25, .07], [-half, h - .96 + k * .25, .07], '#2f2621');
  for (let i = 0; i <= bays; i++) { const x = -half + w * i, a = max(-half, x - pier / 2), c = min(half, x + pier / 2); brick(f, a, c, 0, h - 1, .1); }
  for (let i = 0; i < bays; i++) { const a = -half + w * i + pier / 2, c = a + w - pier, m = (a + c) / 2; f.pushQuad(0, [a, 0, -.12], [c, 0, -.12], [c, h - 1, -.12], [a, h - 1, -.12], '#3a302a'); for (const [u, v] of [[a + .08, m - .04], [m + .04, c - .08]]) for (const [y0, y1] of [[.12, 2.2], [2.3, h - 1.08]]) f.pushQuad(2, [u, y0, -.08], [v, y0, -.08], [v, y1, -.08], [u, y1, -.08], i === door ? '#b9b7a2' : '#6f8186'); }
}

function yard(b, G) { // levelled hilltop: brick paving, round lawn, grass banks down to the real ground
  const rim = [[-24, -9], [-31, -3], [-33, 6], [-31.5, 15], [-26, 23], [-18, 28.5], [-8, 31.5], [4, 33], [13, 28], [19, 18], [22, 6], [22, -8], [20, -24], [16, -39], [-4, -39], [-21, -33]], c = [0, 0], Y = YARD;
  rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; b.pushTri(0, [c[0], Y, c[1]], [q[0], Y, q[1]], [p[0], Y, p[1]], ['#9d6350', '#a66a55', '#97604f'][i % 3]);
    const out = v => { const l = hypot(...v); let k = 3; while (k < 13 && G(v[0] * (1 + k / l), v[1] * (1 + k / l)) < Y - k * .95) k += 1; const u = v[0] * (1 + k / l), w = v[1] * (1 + k / l); return [u, min(Y - .3, G(u, w) - .6), w]; }, P = out(p), Q = out(q), m = (a, d) => [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2 + .5, (a[2] + d[2]) / 2], A = [p[0], Y, p[1]], B = [q[0], Y, q[1]], M = m(A, P), N = m(B, Q);
    b.pushQuad(0, Q, P, M, N, '#6f7a45'); b.pushQuad(0, N, M, A, B, '#7f8a4e');
    if (i > 0 && i < 9) { const n = 4; for (let k = 0; k < n; k++) { const t = k / n, x = lerp(p[0], q[0], t) * .985, z = lerp(p[1], q[1], t) * .985; block(b, x, Y, z, .14, 1.05, .14, '#3b2d25'); } for (const y of [.5, .95]) bar(b, [p[0] * .985, Y + y, p[1] * .985], [q[0] * .985, Y + y, q[1] * .985], .05, '#4a392e'); } });
  const L = [-15.5, 8.5], n = 30; for (let i = 0; i < n; i++) { const P = (k, r) => { const a = k / n * 2 * PI, x = L[0] + cos(a) * r, z = L[1] + sin(a) * r; return [x, Y + .05, max(-3.2, z)]; }; b.pushTri(0, [L[0], Y + .05, L[1]], P(i + 1, 14.6), P(i, 14.6), i % 2 ? '#9a9a5c' : '#a3a263'); b.pushQuad(0, P(i, 14.6), P(i + 1, 14.6), P(i + 1, 15), P(i, 15), '#c4b9a6'); }
  // Paving bands, bowl planters, timber deck with low posts and a plain writing desk
  for (let i = 0; i < 6; i++) b.pushQuad(0, [-20 + i * 5, Y + .04, -3.4], [-19.6 + i * 5, Y + .04, -3.4], [-19.6 + i * 5, Y + .04, -6.6], [-20 + i * 5, Y + .04, -6.6], '#5f4a45');
  for (const [x, z] of [[-24, -4.6], [-18.5, -4.4], [-13, -4.4], [-7.5, -4.4], [-2.4, -4.2], [16.5, -2], [17.5, 4]]) { lathe(b, x, z, [[Y, .3], [Y + .22, .4], [Y + .55, .95], [Y + .62, .95], [Y + .55, .8]], '#6d665d', 10); lathe(b, x, z, [[Y + .55, .8], [Y + .8, .5], [Y + .88, .02]], '#b7a13f', 8); }
  const d = frame(b, -17.2, Y, 19.8, .5); block(d, 0, .05, 0, 6.4, .3, 6.4, '#43342b'); for (let i = 0; i < 8; i++) d.pushQuad(0, [-3.1 + i * .78, .37, 3.1], [-2.4 + i * .78, .37, 3.1], [-2.4 + i * .78, .37, -3.1], [-3.1 + i * .78, .37, -3.1], i % 2 ? '#5a463a' : '#514034');
  for (const s of [-1, 1]) for (const [x, z, w, e] of [[0, s * 3.3, 6.8, .2], [s * 3.3, 0, .2, 6.8]]) { block(d, x, .72, z, w, .12, e, '#2f2520', 0, { bottom: true }); for (const k of [-3.3, -1.1, 1.1, 3.3]) block(d, x || k, .35, z || k, .16, .4, .16, '#2f2520'); }
  block(d, 0, 1.05, .3, 2.2, .1, 1, '#3e4240', 0, { bottom: true }); for (const s of [-1, 1]) block(d, s * .95, .38, .3, .1, .7, .8, '#3e4240');
  // Clipped pines beside the hall
  for (const [x, z, s] of [[-14, -5.3, 1], [-9.8, -5.6, .9], [-3.8, -5.4, 1], [11, -7.6, 1.2], [13.6, -6.6, 1]]) { bar(b, [x, Y, z], [x + .1, Y + 1.6 * s, z], .12, '#6b4a33'); lathe(b, x, z, [[Y + 1.3 * s, .3], [Y + 1.6 * s, 1.5 * s], [Y + 2.2 * s, 1.45 * s], [Y + 2.8 * s, .7 * s], [Y + 3 * s, .05]], '#4d6330', 9); }
}

function main(b) {
  const f = frame(b, 0, YARD, 0), H = 3.7;
  // Main range (ridge along x), with two gabled wings to the lawn and one at the back
  const R = [-18.2, 14.6, -30, -11], cx = (R[0] + R[1]) / 2, hx = (R[1] - R[0]) / 2, cz = (R[2] + R[3]) / 2, hz = (R[3] - R[2]) / 2, m = frame(f, cx, 0, cz);
  front(frame(m, 0, 0, hz), hx, H, 9); brick(frame(m, 0, 0, -hz, PI), -hx, hx, -3, H, 0);
  for (const s of [-1, 1]) { const g = frame(m, s * hx, 0, 0, s * PI / 2); brick(g, -hz, hz, -3, H, 0); for (const x of [-6, -2, 2, 6]) { g.pushQuad(0, [x - .45, .4, .05], [x + .45, .4, .05], [x + .45, H, .05], [x - .45, H, .05], '#2f2823'); g.pushQuad(2, [x - .35, .5, .07], [x + .35, .5, .07], [x + .35, H - .1, .07], [x - .35, H - .1, .07], '#6f8186'); } }
  gable(m, 2 * hx + 2.4, 2 * hz + 2.4, H, 4.6, { cols: 15 });
  for (const [x, w, z1, bays] of [[-12.3, 11.6, -7, 4], [3.6, 9, -6.7, 3]]) { const l = z1 + 20, g = frame(f, x, 0, z1), side = frame(f, x, 0, z1 - l / 2, -PI / 2); front(g, w / 2, H, bays, { door: x > 0 ? 1 : -1 }); for (const s of [-1, 1]) brick(frame(f, x + s * w / 2, 0, z1 - 2.2, s * PI / 2), -2.2, 2.2, 0, H, 0); gable(side, l + 2.4, w + 2, H + .02, 3.1, { ends: [0, 1], cols: 7 }); }
  const B = frame(f, 5.7, 0, -33); for (const [r, w, z] of [[PI / 2, 3.6, 4.9], [PI, 4.9, 3.6], [-PI / 2, 3.6, 4.9]]) brick(frame(frame(B, 0, 0, 0, r), 0, 0, z), -w, w, -3, 3, 0); gable(frame(B, 0, 0, 0, -PI / 2), 12, 11.4, 3.1, 2.6, { ends: [0, 0], cols: 5 });
  // Sign board of the hall beside the entrance: plain panel without lettering
  block(f, 9.6, .6, -8.6, 2.2, 1.5, .14, '#dfe0d6', 0, { bottom: true });
  // White tube and glass link toward the curved wing
  const g = frame(f, 4.3, 0, -1.6); for (const x of [-2, 2]) for (const z of [-3.6, 0, 3.6]) bar(g, [x, 0, z], [x, 3.4, z], .09, '#e4e5e1'); for (const x of [-2, 2]) for (const y of [3.4, 2.7]) bar(g, [x, y, -4.4], [x, y, 5.2], .07, '#e4e5e1'); g.pushQuad(0, [-2.3, 3.5, 5.4], [2.3, 3.5, 5.4], [2.3, 3.5, -4.6], [-2.3, 3.5, -4.6], '#d3dad6'); g.pushQuad(0, [2.3, 3.42, 5.4], [-2.3, 3.42, 5.4], [-2.3, 3.42, -4.6], [2.3, 3.42, -4.6], '#aeb8b4'); block(g, 0, 3.4, 5.45, 4.8, .5, .12, '#e4e5e1', 0, { bottom: true });
}

function curved(b) { // wing on an arc around the lawn: brick colonnade inside, closed wall outside
  const C = [-15.5, 8], A0 = -.22, A1 = .92, n = 14, H = 3.6, Y = YARD, P = (a, r, y) => [C[0] + cos(a) * r, Y + y, C[1] + sin(a) * r], at = i => lerp(A0, A1, i / n);
  for (let i = 0; i < n; i++) { const a = at(i), c = at(i + 1), q = (r, y0, y1, col, inn, bk = 0, u = a, v = c) => { const w = [P(u, r, y0), P(v, r, y0), P(v, r, y1), P(u, r, y1)]; b.pushQuad(bk, ...(inn ? w : w.reverse()), col); };
    q(20.2, 0, H, '#4a3b32', true); for (const [k, y0, y1] of [[.08, .2, 2.4], [.54, .2, 2.4]]) q(20.15, y0, y1, '#73858a', true, 2, lerp(a, c, k), lerp(a, c, k + .38));
    for (let j = 0; j < 4; j++) q(27.4, -6 + j * 2.4, -6 + (j + 1) * 2.4 - .03, BRICK[(i + j * 3) % 4], false); if (i % 2) q(27.45, 1, 2.6, '#73858a', false, 2, lerp(a, c, .25), lerp(a, c, .75));
    q(18, H - 1, H, WOOD, true); for (let k = 1; k < 4; k++) q(17.97, H - 1 + k * .25, H - .95 + k * .25, '#2f2621', true); b.pushQuad(0, P(c, 18, H - 1), P(a, 18, H - 1), P(a, 20.2, H - 1), P(c, 20.2, H - 1), '#a08c6c');
    if (i % 2 === 0) { const g = frame(b, ...P(a + .02, 18.2, 0), PI / 2 - a - .02 + PI); for (let k = 0; k < 4; k++) { const w = frame(g, 0, 0, 0, k * PI / 2); brick(w, -.45, .45, 0, H - 1, .45); } }
    // Gable roof bent along the arc, highest on the ridge at r = 23
    for (const [r0, y0, r1, y1, s] of [[16.6, H - .1, 22.8, H + 3, 1], [28.9, H - .1, 22.8, H + 3, -1]]) for (let j = 0; j < 4; j++) { const u = j / 4, v = (j + 1) / 4, k = [P(a, lerp(r0, r1, u), lerp(y0, y1, u) + .07), P(c, lerp(r0, r1, u), lerp(y0, y1, u) + .07), P(c, lerp(r0, r1, v), lerp(y0, y1, v)), P(a, lerp(r0, r1, v), lerp(y0, y1, v))]; b.pushQuad(0, ...(s > 0 ? k : k.reverse()), tint(TILE[(i * 5 + j * 3) % 4], s > 0 ? .9 : 1.15)); }
    q(16.6, H - .45, H, TRIM, true); q(28.9, H - .45, H, TRIM, false); b.pushQuad(0, P(c, 16.6, H - .45), P(a, 16.6, H - .45), P(a, 18, H), P(c, 18, H), '#c2a984'); b.pushQuad(0, P(a, 28.9, H - .45), P(c, 28.9, H - .45), P(c, 27.4, H), P(a, 27.4, H), '#5a4838'); bar(b, P(a, 22.8, H + 3.05), P(c, 22.8, H + 3.05), .12, TRIM); }
  for (const [a, s] of [[A0, 1], [A1, -1]]) { const w = [P(a, 20.2, -6), P(a, 27.4, -6), P(a, 27.4, H), P(a, 20.2, H)]; b.pushQuad(0, ...(s > 0 ? w : w.reverse()), BRICK[1]); for (const [r0, r1] of [[17, 22.8], [22.8, 28.5]]) { const t = r => H + 3 * (1 - abs(r - 22.8) / 6.2) - .1, v = [P(a, r0, H - .3), P(a, r1, H - .3), P(a, r1, t(r1)), P(a, r0, t(r0))]; b.pushQuad(0, ...(s > 0 ? v : v.reverse()), WOOD); } }
}

function gate(b, G) { // two pale pylons with a flat translucent canopy over the drive, dark panels and a timber kiosk
  const y = G(-20, 72) + .1, f = frame(b, -20, y, 72.4, .12), W = 4.6;
  for (const s of [-1, 1]) { block(f, s * W, -2, 0, .9, 6.6, 2.4, '#d6d5cc'); for (const z of [-1.21, 1.21]) for (let i = 0; i < 7; i++) f.pushQuad(0, ...((z > 0) ? [0, 1, 2, 3] : [1, 0, 3, 2]).map(k => [[-.16, 0], [.16, 0], [.16, .3], [-.16, .3]][k]).map(([u, v]) => [s * W + u, 3.9 - i * .46 + v, z]), '#7e8a88'); }
  for (const z of [-1.7, 1.7]) block(f, 0, 4.55, z, 13, .4, .22, '#c9cbc5', 0, { bottom: true }); for (const s of [-1, 1]) block(f, s * 6.4, 4.55, 0, .22, .4, 3.4, '#c9cbc5', 0, { bottom: true });
  for (let i = 0; i < 9; i++) { const x = -6.3 + i * 1.4; f.pushQuad(2, [x + .05, 4.9, 1.6], [x + 1.35, 4.9, 1.6], [x + 1.35, 4.9, -1.6], [x + .05, 4.9, -1.6], '#c9c6ad'); f.pushQuad(2, [x + 1.35, 4.8, 1.6], [x + .05, 4.8, 1.6], [x + .05, 4.8, -1.6], [x + 1.35, 4.8, -1.6], '#d3ceb2'); bar(f, [x, 4.7, -1.6], [x, 4.7, 1.6], .06, '#8e918b'); }
  for (let i = 0; i < 4; i++) block(f, -5.8 - i * .75, -1, -.4 - i * .1, .6, 3.6 + (i * 3 % 4) * .25, .12, ['#6e6a62', '#6b4a46', '#5c5a55', '#3f4a4a'][i]);
  const k = frame(b, -30.4, G(-30.4, 71.7), 71.7); for (let r = 0; r < 4; r++) { const g = frame(k, 0, 0, 0, r * PI / 2); for (let i = 0; i < 7; i++) g.pushQuad(0, [-3, -2 + (i ? i * .45 + 1.7 : 0), 3], [3, -2 + (i ? i * .45 + 1.7 : 0), 3], [3, .12 + i * .45, 3 + .04], [-3, .12 + i * .45, 3 + .04], i % 2 ? '#6e5a49' : '#7a6552'); if (r !== 2) g.pushQuad(2, [-1.2, 1, 3.08], [1.2, 1, 3.08], [1.2, 2.2, 3.08], [-1.2, 2.2, 3.08], '#c0b489'); } gable(k, 8, 7.6, 2.9, 1.8, { cols: 5, wall: .8 });
}

function theatre(b, G) { // open air theatre: eight curved benches around a sandy floor
  const C = [-46.5, 70], g = min(G(-46, 66), G(-42, 60)) + .2, n = 12, A0 = -2.45, A1 = -1.05, P = (a, r, y) => [C[0] + cos(a) * r, y, C[1] + sin(a) * r];
  for (let i = 0; i < n; i++) { const a = lerp(A0, A1, i / n), c = lerp(A0, A1, (i + 1) / n); b.pushTri(0, P(0, 0, g), P(c, 9, g), P(a, 9, g), '#b6a483'); for (let j = 0; j < 8; j++) { const r = 9 + j * 1.25, y = g + (j + 1) * .42; b.pushQuad(0, P(a, r, y - .42 - (j ? 0 : 1)), P(c, r, y - .42 - (j ? 0 : 1)), P(c, r, y), P(a, r, y), '#8b8f8c'); b.pushQuad(0, P(a, r, y), P(c, r, y), P(c, r + 1.27, y), P(a, r + 1.27, y), i % 4 === 0 ? '#b7b5aa' : j % 2 ? '#a9b0ae' : '#bcc2bf'); } b.pushQuad(0, P(c, 19, g - 3), P(a, 19, g - 3), P(a, 19, g + 3.4), P(c, 19, g + 3.4), '#7f8178'); }
  for (const [a, s] of [[A0, 1], [A1, -1]]) { const w = [P(a, 9, g - 2), P(a, 19, g - 3), P(a, 19, g + 3.4), P(a, 9, g + .4)]; b.pushQuad(0, ...(s > 0 ? w : w.reverse()), '#8a8c84'); }
}

if (isMain(import.meta.url)) {
  const C = cos(RY), S = sin(RY), g0 = ground(37.613323, 128.370154, 125, BASE), G = (x, z) => g0(x * C + z * S, -x * S + z * C), root = painted(29), b = frame(root, 0, 16, 0);
  for (const part of [yard, main, curved, gate, theatre]) { const n = tris(root); part(b, G); console.log(part.name, tris(root) - n); }
  await save(root, 'lit-pyeongchang-leehyoseok');
}
