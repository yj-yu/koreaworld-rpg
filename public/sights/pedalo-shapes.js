// Shapes of the pedal boat rental: duck boat, kayak, safety boat, jetty, buoys. Vertex coloured triangles with smooth normals (../nature/kit.js).
// Frame of a craft: +z ahead, +x to the left of whoever sits in it, y 0 at the water. ESTIMATES by the common type of such boats: 2.9 m long,
// 1.56 m wide, two seats side by side, pedals in front of both, one steering lever between them, a roof on four posts, the head of a duck in front.
// No maker's model or mark is meant. This file is a part of pedalo.js.
import { mix, tint } from '../nature/kit.js';
import { DECK, MOORED, MOOR_A, BERTH, SEAT, floats } from './pedalo-core.js';
const { sin, cos, PI, max, min, abs, hypot, sign } = Math;
const nm = v => { const l = hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sb = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

/** Smooth skin over a net of points P[i][j]. loop: the rows close. flip: the other side is outside. col: colour or (i, j) => colour */
export function net(S, P, col, { loop = false, flip = false, ends = null } = {}) {
  const I = P.length, J = P[0].length, at = (i, j) => P[max(0, min(I - 1, i))][loop ? (j + J) % J : max(0, min(J - 1, j))];
  const N = P.map((r, i) => r.map((_, j) => { if (ends && (!i || i === I - 1)) return ends[+!!i]; let u = sb(at(i + 1, j), at(i - 1, j)), v = sb(at(i, j + 1), at(i, j - 1)); if (hypot(...v) < 1e-5) v = sb(at(i === 0 ? 1 : i - 1, j + 1), at(i === 0 ? 1 : i - 1, j - 1)); let n = cr(u, v); if (hypot(...n) < 1e-9) n = sb(r[j], at(i ? i - 1 : 1, j)); n = nm(n); return flip ? n.map(x => -x) : n; }));
  for (let i = 0; i + 1 < I; i++) for (let j = 0; j < (loop ? J : J - 1); j++) {
    const k = (j + 1) % J, a = P[i][j], b = P[i + 1][j], c = P[i + 1][k], d = P[i][k], na = N[i][j], nb = N[i + 1][j], nc = N[i + 1][k], nd = N[i][k], q = typeof col === 'function' ? col(i, j) : col;
    const T = (p, r, s, u, v, w) => { if (hypot(...cr(sb(r, p), sb(s, p))) > 1e-7) flip ? S.tri(p, s, r, q, [u, w, v]) : S.tri(p, r, s, q, [u, v, w]); };
    T(a, b, c, na, nb, nc); T(a, c, d, na, nc, nd);
  }
  return S;
}
/** ball with half sizes, n sides, m rows */
export function ball(S, [x, y, z], [rx, ry, rz], n, m, col, tilt = 0) {
  const c = cos(tilt), s = sin(tilt), P = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: n }, (_, j) => { const t = i / m * PI, f = j / n * 2 * PI, u = [sin(t) * cos(f) * rx, cos(t) * ry, sin(t) * sin(f) * rz]; return [x + u[0], y + u[1] * c - u[2] * s, z + u[1] * s + u[2] * c]; }));
  for (const i of [0, m]) for (const p of P[i]) for (let k = 0; k < 3; k++) p[k] = P[i].reduce((a, q) => a + q[k], 0) / n;
  // normals of a ball are known, no need to measure them
  const N = P.map(r => r.map(p => { const d = [p[0] - x, p[1] - y, p[2] - z], u = [d[0], d[1] * c + d[2] * s, -d[1] * s + d[2] * c], q = [u[0] / rx ** 2, u[1] / ry ** 2, u[2] / rz ** 2]; return nm([q[0], q[1] * c - q[2] * s, q[1] * s + q[2] * c]); }));
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, q = typeof col === 'function' ? col(i, j) : col; if (i < m - 1) S.tri(P[i][j], P[i + 1][k], P[i + 1][j], q, [N[i][j], N[i + 1][k], N[i + 1][j]]); if (i) S.tri(P[i][j], P[i][k], P[i + 1][k], q, [N[i][j], N[i][k], N[i + 1][k]]); }
  return S;
}
/** round tube through points [x, y, z, half width, half height] lying in the plane x = const */
function tube(S, L, n, col) {
  const P = L.map((c, i) => { const p = L[max(0, i - 1)], q = L[min(L.length - 1, i + 1)], T = nm([0, q[1] - p[1], q[2] - p[2]]), v = [0, T[2], -T[1]]; return Array.from({ length: n }, (_, j) => { const f = j / n * 2 * PI; return [c[0] + cos(f) * c[3], c[1] + v[1] * sin(f) * c[4], c[2] + v[2] * sin(f) * c[4]]; }); });
  return net(S, P, col, { loop: true });
}

const WHITE = [.93, .93, .9], YELLOW = [.97, .80, .20], ORANGE = [.93, .47, .10], INK = [.05, .05, .06], INSIDE = [.72, .76, .78], FLOOR = [.36, .4, .43], METAL = [.72, .74, .76], RUBBER = [.12, .12, .13], TARP = [.24, .36, .46];
/** looks of the boats: body, wing, roof, seat */
export const LOOKS = [
  { body: YELLOW, wing: [.99, .88, .42], roof: [.95, .95, .93], seat: [.20, .42, .66] }, { body: WHITE, wing: [.99, .99, .97], roof: [.26, .55, .80], seat: [.80, .30, .25] },
  { body: [.97, .72, .76], wing: [.99, .84, .86], roof: [.95, .95, .93], seat: [.45, .35, .60] }, { body: WHITE, wing: [.99, .99, .97], roof: [.88, .36, .30], seat: [.20, .42, .66] },
  { body: [.60, .82, .86], wing: [.78, .92, .94], roof: [.95, .95, .93], seat: [.93, .62, .20] }, { body: YELLOW, wing: [.99, .88, .42], roof: [.30, .62, .44], seat: [.25, .28, .32] },
];
// half width of the hull at the gunwale and height of the gunwale, from the stern (-1.45) to the breast (1.42)
const PLAN = [[-1.45, 0, .98], [-1.40, .20, .95], [-1.28, .37, .87], [-1.12, .52, .77], [-.8, .68, .66], [-.3, .77, .62], [.3, .78, .62], [.78, .745, .68], [1.0, .69, .75], [1.16, .60, .80], [1.3, .455, .83], [1.39, .27, .82], [1.42, 0, .80]];
const plan = z => { let i = 0; while (i < PLAN.length - 2 && z > PLAN[i + 1][0]) i++; const a = PLAN[i], b = PLAN[i + 1], t = max(0, min(1, (z - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
const C0 = -.92, C1 = .84, LIP = .09, FLOOR_Y = SEAT.duck[1];                   // the cockpit, and its floor above the water: ripples stay outside

/** Duck boat. fine: the one that is used (about 2,400 triangles), else a moored one (about 500). cover: laid up under a tarpaulin.
 *  Returns the moving parts: { pedals: [{ from, to, side, k }], lever: { from, to } } in corners of S */
export function duck(S, look, fine, { cover = false } = {}) {
  const L = look, move = { pedals: [], lever: null }, zs = fine ? [-1.45, -1.40, -1.28, -1.12, -.92, -.6, -.2, .2, .6, .84, 1.0, 1.16, 1.3, 1.39, 1.42] : [-1.45, -1.28, -.92, 0, .84, 1.2, 1.42], M = fine ? 10 : 6;
  // the shell: from the left gunwale round the bottom to the right one, fullest a hand above the water, drawn in at the gunwale
  const ring = z => { const [w, h] = plan(z), k = min(1, w / .5), draw = z > .9 ? .24 * min(1, (z - .9) * 3) : z < -1 ? .16 * min(1, (-z - 1) * 3) : 0; return Array.from({ length: M + 1 }, (_, j) => { const t = j / M * PI, c = cos(t), s = sin(t), y = h - (h + .16 * k) * s ** .85, full = 1 + .11 * sin(PI * min(1, max(0, (h - y) / (h + .05)))); return [sign(c) * abs(c) ** .62 * w * full, y, z * (1 - draw * (1 - (y + .16) / (h + .16)) ** 2)]; }); };
  net(S, zs.map(ring), (i, j) => { const y = ring(zs[i])[j][1]; return y < .02 ? tint(L.body, .72) : L.body; }, { ends: [[0, .2, -1], [0, .2, 1]] });
  // decks in front of and behind the cockpit, arched
  const deck = (zz, rise) => net(S, zz.map(z => { const [w, h] = plan(z); return Array.from({ length: (fine ? 8 : 4) + 1 }, (_, j) => { const u = 1 - 2 * j / (fine ? 8 : 4); return [u * w, h + rise * (1 - u * u) * min(1, w / .4), z]; }); }), L.body, { flip: true });
  deck(fine ? [C1, .92, 1.0, 1.1, 1.2, 1.3, 1.38, 1.42] : [C1, 1.1, 1.3, 1.42], .16); deck(fine ? [-1.45, -1.40, -1.28, -1.12, C0] : [-1.45, -1.28, C0], .07);
  // tail feathers
  tube(S, [[0, .80, -1.16, .34, .10], [0, .94, -1.36, .24, .09], [0, 1.08, -1.50, .13, .06], [0, 1.18, -1.58, .015, .01]], fine ? 8 : 4, L.wing);
  // wings on the flanks: a flat ball with a scalloped lower edge of three feathers
  for (const s of [1, -1]) { ball(S, [s * .765, .45, -.10], [.095, .235, .60], fine ? 10 : 5, fine ? 5 : 2, L.wing, .10); if (fine) for (let i = 0; i < 3; i++) ball(S, [s * .775, .40 + i * .055, -.56 - i * .07], [.055, .085, .27], 6, 3, tint(L.wing, .96 - i * .03), .16); }
  // neck and head
  const n = fine ? 10 : 6; tube(S, fine ? [[0, .74, .98, .33, .27], [0, .90, 1.03, .27, .23], [0, 1.08, 1.08, .20, .185], [0, 1.26, 1.10, .165, .16], [0, 1.44, 1.09, .16, .155], [0, 1.60, 1.08, .17, .17]] : [[0, .74, .98, .33, .27], [0, 1.05, 1.08, .20, .18], [0, 1.55, 1.08, .165, .165]], n, L.body);
  ball(S, [0, 1.74, 1.10], [.255, .245, .285], fine ? 14 : 7, fine ? 8 : 4, L.body);
  if (fine) { // bill: upper half with a ridge, lower half a little open, nostrils; cheeks; eyes with a glint
    tube(S, [[0, 1.70, 1.32, .125, .065], [0, 1.695, 1.42, .145, .046], [0, 1.695, 1.53, .14, .030], [0, 1.705, 1.60, .085, .018], [0, 1.71, 1.625, .01, .005]], 10, ORANGE); tube(S, [[0, 1.65, 1.32, .115, .035], [0, 1.642, 1.43, .115, .026], [0, 1.655, 1.53, .08, .015], [0, 1.665, 1.56, .01, .005]], 8, tint(ORANGE, .82));
    for (const s of [1, -1]) { ball(S, [s * .035, 1.742, 1.43], [.010, .006, .018], 5, 2, tint(ORANGE, .4)); ball(S, [s * .196, 1.80, 1.235], [.032, .056, .046], 8, 5, INK, -.2); ball(S, [s * .222, 1.823, 1.254], [.008, .014, .012], 5, 3, [1, 1, 1]); ball(S, [s * .205, 1.665, 1.225], [.022, .036, .044], 8, 4, mix(L.body, [.95, .45, .35], .45)); }
    for (let i = 0; i < 3; i++) tube(S, [[(i - 1) * .03, 1.96, 1.09 - i * .02, .022, .022], [(i - 1) * .045, 2.05, 1.05 - i * .03, .017, .017], [(i - 1) * .06, 2.10, .98 - i * .03, .003, .003]], 5, L.body);
  } else { tube(S, [[0, 1.68, 1.30, .125, .08], [0, 1.68, 1.46, .13, .045], [0, 1.69, 1.60, .01, .01]], 4, ORANGE); for (const s of [1, -1]) ball(S, [s * .205, 1.80, 1.22], [.03, .055, .045], 4, 2, INK); }
  // cockpit: rolled gunwale, side walls, floor, both ends
  const cz = fine ? [C0, -.6, -.2, .2, .6, C1] : [C0, 0, C1], wall = shade => tint(INSIDE, shade);
  for (const s of [1, -1]) { const P = cz.map(z => { const [w, h] = plan(z); return fine ? [[s * w, h, z], [s * (w - .02), h + .025, z], [s * (w - LIP + .02), h + .025, z], [s * (w - LIP), h, z]] : [[s * w, h, z], [s * (w - LIP), h, z]]; }); net(S, P, L.wing, { flip: s > 0 }); net(S, cz.map(z => { const [w, h] = plan(z); return [[s * (w - LIP), h, z], [s * (w - LIP - .05), FLOOR_Y, z]]; }), wall(.86), { flip: s > 0 }); }
  net(S, cz.map(z => { const w = plan(z)[0] - LIP - .05; return [[w, FLOOR_Y, z], [0, FLOOR_Y, z], [-w, FLOOR_Y, z]]; }), FLOOR, { flip: true });
  for (const [z, k] of [[C0, 1], [C1, -1]]) { const [w, h] = plan(z), a = w - LIP, b = a - .05, q = [[-b, FLOOR_Y, z], [b, FLOOR_Y, z], [a, h, z], [0, h + (k < 0 ? .16 : .07), z], [-a, h, z]]; for (let i = 1; i < 4; i++) k > 0 ? S.tri(q[0], q[i], q[i + 1], wall(.8)) : S.tri(q[0], q[i + 1], q[i], wall(.8)); }
  const RY = 1.86, rz0 = -.98, rz1 = .74, rw = .74;
  if (cover) { // tarpaulin tied down over the cockpit
    net(S, [-1.02, -.7, 0, .6, .94].map((z, i) => { const [w, h] = plan(z), u = [0, .30, .36, .26, .04][i]; return [[w + .05, h - .14, z], [w + .04, h + .05, z], [w * .5, h + u * .85, z], [0, h + u + .03, z], [-w * .5, h + u * .85, z], [-w - .04, h + .05, z], [-w - .05, h - .14, z]]; }), TARP, { flip: true }); return move;
  }
  // roof on four posts, arched both ways, with a drip edge
  { const nx = fine ? 8 : 2, nz = fine ? 4 : 2, top = (u, v, d) => [u * rw, RY + .10 * (1 - u * u) + .05 * (1 - v * v) - d, (rz0 + rz1) / 2 + v * (rz1 - rz0) / 2]; const G = d => Array.from({ length: nz + 1 }, (_, i) => Array.from({ length: nx + 1 }, (_, j) => top(1 - 2 * j / nx, -1 + 2 * i / nz, d)));
    net(S, G(0), (i, j) => fine && j % 2 ? mix(L.roof, WHITE, .75) : L.roof, { flip: true }); net(S, G(.035), tint(L.roof, .62));
    const A = G(0), edge = (p, q) => S.quad([p[0], p[1] - .075, p[2]], [q[0], q[1] - .075, q[2]], q, p, L.roof); for (let i = 0; i < nz; i++) { edge(A[i][nx], A[i + 1][nx]); edge(A[i + 1][0], A[i][0]); } for (let j = 0; j < nx; j++) { edge(A[0][j], A[0][j + 1]); edge(A[nz][j + 1], A[nz][j]); } }
  for (const s of [1, -1]) for (const [z, zt] of [[-.86, -.90], [.70, .60]]) { const [w, h] = plan(z); S.bar([s * (w - .045), h, z], [s * .68, RY + .03, zt], .017, .017, fine ? 7 : 3, METAL); }
  // two bucket seats
  const [sx, , sz] = SEAT.duck; for (const s of [1, -1]) {
    const x = s * sx; if (!fine) { S.box(x, FLOOR_Y, sz, .44, .30, .42, L.seat); S.box(x, FLOOR_Y + .3, sz - .26, .42, .42, .08, L.seat); continue; }
    S.box(x, FLOOR_Y, sz - .02, .40, .22, .36, wall(.7));
    // one bent shell: front edge, hollow, back, top
    const line = [[.25, .305], [.21, .335], [.05, .335], [-.10, .33], [-.19, .37], [-.245, .50], [-.275, .66], [-.285, .76], [-.30, .77]], row = ([z, y], d) => Array.from({ length: 5 }, (_, j) => { const u = 1 - j / 2; return [x + u * (.225 - .02 * max(0, y - .5)), FLOOR_Y + y + .035 * u ** 4 * (y < .5 ? 1 : .4) + d, sz + z + (y > .45 ? .045 * u * u : 0)]; });
    net(S, line.map(p => row(p, 0)), L.seat); net(S, line.map(([z, y]) => [z - (y > .45 ? .03 : 0), y]).map(p => row(p, p[1] > .45 ? 0 : -.03)), tint(L.seat, .7), { flip: true });
  }
  if (!fine) return move;
  // box of the paddle wheel between the feet, cranks, pedals; the lever with its slot
  S.box(0, FLOOR_Y, .12, .15, .20, .80, wall(.95), { taper: .86, top: wall(1.08) }); S.box(0, FLOOR_Y + .20, .10, .05, .006, .3, RUBBER);
  const [py, pz] = CRANK; for (const s of [1, -1]) { const x = s * sx; for (const q of [-.2, .2]) S.bar([x + q, FLOOR_Y, pz], [x + q, py, pz], .018, .018, 6, METAL); S.bar([x - .2, py, pz], [x + .2, py, pz], .016, .016, 6, METAL); }
  for (const s of [1, -1]) for (const k of [1, -1]) { const from = S.tris * 3, x = s * sx + k * .10; S.box(x, py - .013, pz, .105, .026, .085, RUBBER, { bottom: true }); S.box(x + k * -.062, py - .012, pz, .016, .024, .20, METAL, { bottom: true }); move.pedals.push({ from, to: S.tris * 3, k, r: .11 }); }
  { const from = S.tris * 3; S.bar([0, FLOOR_Y + .19, LEVER[2]], [0, LEVER[1] - .10, LEVER[2] - .05], .014, .013, 7, METAL); S.bar([0, LEVER[1] - .10, LEVER[2] - .05], [0, LEVER[1] + .03, LEVER[2] - .07], .022, .022, 8, RUBBER, 1); ball(S, [0, LEVER[1] + .045, LEVER[2] - .072], [.029, .029, .029], 8, 5, [.75, .12, .1]); move.lever = { from, to: S.tris * 3 }; }
  for (const s of [1, -1]) { S.bar([s * .60, .66, -.10], [s * .60, .74, -.06], .012, .012, 5, METAL); S.bar([s * .60, .74, -.06], [s * .60, .74, .24], .015, .015, 6, RUBBER, 2); S.bar([s * .60, .74, .24], [s * .60, .66, .28], .012, .012, 5, METAL); }  // grab rails
  return move;
}
export const CRANK = [.37, .38], LEVER = [0, .70, .06];                        // axle of the pedals [height, ahead]; grip of the lever

/** Sit-on kayak, 3.4 m, and its paddle (moving part, middle at the origin of the paddle, along x) */
export function kayak(S, fine, col = [.93, .42, .12]) {
  const zs = fine ? [-1.7, -1.6, -1.35, -1, -.6, -.2, .25, .7, 1.1, 1.42, 1.62, 1.7] : [-1.7, -1.1, 0, 1.1, 1.7], w = z => .36 * (1 - abs(z / 1.7) ** 2.4) + .012, h = z => .19 + .13 * abs(z / 1.7) ** 3, M = fine ? 8 : 4, W = fine ? 8 : 4;
  net(S, zs.map(z => Array.from({ length: M + 1 }, (_, j) => { const t = j / M * PI, c = cos(t); return [sign(c) * abs(c) ** .7 * w(z), h(z) - (h(z) + .09) * sin(t) ** .9, z]; })), col);
  net(S, zs.map(z => Array.from({ length: W + 1 }, (_, j) => { const u = 1 - 2 * j / W, dip = abs(z) < .95 ? .11 * min(1, (.95 - abs(z)) * 4) * max(0, 1 - (u * 1.28) ** 4) : 0; return [u * w(z), h(z) + .035 * (1 - u * u) - dip, z]; })), (i, j) => abs(zs[i]) < .95 ? tint(col, .82) : col, { flip: true });
  S.box(0, .10, SEAT.kayak[2] - .22, .40, .26, .05, RUBBER); if (!fine) return { paddle: null };
  for (const z of [-1.2, 1.2]) S.box(0, h(z) + .02, z, .16, .012, .10, RUBBER);
  const from = S.tris * 3; S.bar([-1.08, 0, 0], [1.08, 0, 0], .015, .015, 7, INK, 2);
  for (const s of [1, -1]) net(S, [[.70, .02], [.80, .075], [.95, .092], [1.06, .07], [1.10, .01]].map(([x, r]) => [[s * x, r, 0], [s * x, 0, .012], [s * x, -r, 0], [s * x, 0, -.012]]), [.95, .85, .2], { loop: true, flip: s < 0 });
  return { paddle: { from, to: S.tris * 3 } };
}

/** Safety boat ahead of the bow with the line: 4.2 m inflatable with an outboard, the pilot in orange. z: its stern */
export function tug(S, z = 7) {
  const O = [.90, .38, .10], G = [.32, .34, .36], line = [[0, .55, 1.44], [0, .30, 3.2], [0, .28, 5], [0, .52, z + .1]];
  for (let i = 0; i < 3; i++) S.bar(line[i], line[i + 1], .014, .014, 4, [.9, .86, .5]);
  for (const s of [1, -1]) { const P = [[.74, .34, z - .1, .02], [.74, .34, z, .2], [.74, .34, z + 1.4, .22], [.70, .36, z + 2.6, .22], [.48, .42, z + 3.5, .21], [.16, .50, z + 4.05, .19], [0, .54, z + 4.15, .17]]; net(S, P.map(([x, y, zz, r], i) => { const a = i > 3 ? (i - 3) * .42 : 0; return Array.from({ length: 8 }, (_, j) => { const f = j / 8 * 2 * PI; return [s * (x + cos(f) * r * cos(a)), y + sin(f) * r, zz + cos(f) * r * sin(a)]; }); }), (i, j) => j > 0 && j < 3 ? tint(O, 1.08) : O, { loop: true, flip: s < 0 }); }
  S.quad([-.62, .22, z + .05], [.62, .22, z + .05], [.5, .24, z + 3.4], [-.5, .24, z + 3.4].slice(), G); S.quad([-.5, .24, z + 3.4], [.5, .24, z + 3.4], [.62, .22, z + .05], [-.62, .22, z + .05], G);
  S.box(0, .1, z + .02, 1.2, .5, .07, [.85, .85, .83]); S.box(0, .45, z - .2, .30, .42, .36, INK, { taper: .82 }); S.box(0, -.2, z - .2, .10, .66, .16, G); S.box(0, .22, z + 1.5, .5, .62, .42, WHITE, { taper: .8 });
  // the pilot stands at the console and looks ahead
  const y = .22, q = z + 1.02; for (const s of [1, -1]) { S.bar([s * .10, y, q], [s * .09, y + .86, q], .075, .095, 7, [.13, .16, .22]); S.bar([s * .24, y + 1.36, q], [s * .22, y + 1.02, q + .26], .055, .045, 6, O); S.bar([s * .22, y + 1.02, q + .26], [s * .12, y + .92, q + .42], .045, .04, 6, [.78, .58, .46], 1); }
  net(S, [[.80, .17, .13], [1.0, .19, .14], [1.28, .235, .15], [1.44, .16, .11], [1.50, .06, .06]].map(([h, a, b]) => Array.from({ length: 10 }, (_, j) => { const f = j / 10 * 2 * PI; return [cos(f) * a, y + h, q + sin(f) * b]; })), (i) => i === 1 ? [.95, .85, .25] : O, { loop: true, flip: true });
  ball(S, [0, y + 1.64, q], [.095, .125, .11], 10, 6, (i) => i < 3 ? [.12, .18, .32] : [.80, .60, .48]); S.box(0, y + 1.67, q + .13, .17, .015, .10, [.12, .18, .32]); return S;
}

// ---- letters of the sign: strokes in a box of 1 x 1, [x0, y0, x1, y1], and rings [x, y, r]
const SIGN = { 오: [[.5, .68, .22], [.5, .44, .5, .16], [.08, .16, .92, .16]], 리: [[.08, .9, .56, .9], [.56, .9, .56, .56], [.08, .56, .56, .56], [.08, .56, .08, .18], [.08, .18, .6, .18], [.82, .98, .82, .02]], 배: [[.08, .9, .08, .2], [.46, .9, .46, .2], [.08, .56, .46, .56], [.08, .2, .46, .2], [.66, .94, .66, .06], [.9, .98, .9, .02], [.66, .5, .9, .5]] };
export function sign3(S, x, y, z, h, col, back) { // back: read by somebody who comes from the bank and looks ahead, else from the water
  const k = back ? -1 : 1, put = (u, v) => [x + k * u, y + v, z], t = h * .058, q = (a, b, c, d) => S.quad(put(...a), put(...b), put(...c), put(...d), col);
  [...'오리배'].forEach((ch, n) => { const o = (n - 1.5) * h * 1.12; for (const s of SIGN[ch]) {
    if (s.length === 3) { for (let i = 0; i < 14; i++) { const a = i / 14 * 2 * PI, b = (i + 1) / 14 * 2 * PI, p = (f, r) => [o + (s[0] + cos(f) * r) * h, (s[1] + sin(f) * r) * h], r0 = s[2] - .055, r1 = s[2] + .055; q(p(a, r0), p(a, r1), p(b, r1), p(b, r0)); } continue; }
    const a = [o + s[0] * h, s[1] * h], b = [o + s[2] * h, s[3] * h]; if (a[1] === b[1]) q([a[0] - t, a[1] - t], [b[0] + t, a[1] - t], [b[0] + t, a[1] + t], [a[0] - t, a[1] + t]); else q([a[0] - t, b[1] - t], [a[0] + t, b[1] - t], [a[0] + t, a[1] + t], [a[0] - t, a[1] + t]);
  } });
}

const PLANK = [.52, .44, .34], FLOATS = [.20, .34, .48], POST = [.82, .84, .85], VEST = [.93, .40, .08];
/** Everything of a place that lies still, in its own frame (y 0 at the water). Order: berth duck, the rest, kayak at its berth; returns the marks between them */
export function scene(S, place, bank, { cover = false } = {}) {
  const D = DECK, [f0, f1, g0, g1] = D.finger, at = (x, z, yaw = 0, y = 0) => S.at(x, y, z, yaw); at(...BERTH.duck); duck(S, LOOKS[0], false); const a = S.tris * 3; at(0, 0);
  // pontoon: a row of floats, planks across, rail towards the bank
  S.box(0, -.35, D.deep / 2, D.hw * 2 - .3, .72, D.deep - .3, FLOATS); S.box((f0 + f1) / 2, -.35, (g0 + g1) / 2, f1 - f0 - .3, .72, g1 - g0 - .1, FLOATS);
  const n = 24; for (let i = 0; i < n; i++) { const x = -D.hw + (i + .5) * D.hw * 2 / n; S.box(x, D.top - .13, D.deep / 2, D.hw * 2 / n - .02, .13, D.deep, tint(PLANK, .88 + .24 * ((i * 7) % 5) / 5)); }
  for (let i = 0; i < 6; i++) S.box((f0 + f1) / 2, D.top - .13, g0 + (i + .5) * (g1 - g0) / 6, f1 - f0, .13, (g1 - g0) / 6 - .02, tint(PLANK, .88 + .24 * ((i * 3) % 5) / 5));
  const rail = (p, q) => { const l = hypot(q[0] - p[0], q[2] - p[2]), m = max(1, Math.round(l / 1.9)); S.bar([p[0], p[1] + 1, p[2]], [q[0], q[1] + 1, q[2]], .026, .026, 5, POST); S.bar([p[0], p[1] + .55, p[2]], [q[0], q[1] + .55, q[2]], .016, .016, 4, POST); for (let i = 0; i <= m; i++) { const t = i / m, v = [0, 1, 2].map(k => p[k] + (q[k] - p[k]) * t); S.bar(v, [v[0], v[1] + 1, v[2]], .02, .02, 4, POST); } };
  const T = D.top; rail([-D.hw + .05, T, .05], [-1.2, T, .05]); rail([1.2, T, .05], [D.hw - .05, T, .05]); rail([D.hw - .05, T, .05], [D.hw - .05, T, g1]);
  // gangway
  const l = place.len, y = z => bank + (T - bank) * (z + l) / l; S.quad([-1.1, y(-l), -l], [-1.1, T, 0], [1.1, T, 0], [1.1, y(-l), -l], [.55, .57, .58]); S.quad([1.1, y(-l) - .14, -l], [1.1, T - .14, 0], [-1.1, T - .14, 0], [-1.1, y(-l) - .14, -l], [.25, .27, .29]);
  for (const s of [1, -1]) { const e = [[s * 1.1, y(-l) - .22, -l], [s * 1.1, T - .22, 0], [s * 1.1, T + .04, 0], [s * 1.1, y(-l) + .04, -l]]; s > 0 ? S.quad(e[1], e[0], e[3], e[2], POST) : S.quad(e[0], e[1], e[2], e[3], POST); rail([s * 1.07, bank, -l + .6], [s * 1.07, T, -.05]); }
  for (const x of [-D.hw + .5, D.hw - .5]) { S.bar([x, -1.2, -.28], [x, 2.7, -.28], .15, .15, 8, [.24, .26, .29], 1); S.bar([x, 2.25, -.28], [x, 2.55, -.28], .16, .16, 8, [.86, .70, .18]); }
  // ticket hut with a window towards the deck, the sign on its roof
  const hx = 4.3, hz = 1.1; S.box(hx, T, hz, 2.2, 2.1, 1.6, [.93, .92, .88]); S.box(hx, T + 2.1, hz, 2.6, .12, 2.1, [.22, .44, .62]); for (const k of [1, -1]) { S.box(hx, T + .95, hz + k * .80, 1.3, .85, .03, [.13, .17, .20]); S.box(hx, T + .86, hz + k * .92, 1.5, .06, .28, PLANK); }
  S.box(hx - 1.11, T + .02, hz, .03, 1.9, .75, [.22, .44, .62]); S.box(hx, T + 2.22, hz, 2.3, .82, .10, YELLOW, { bottom: true }); sign3(S, hx, T + 2.33, hz - .055, .58, INK, true); sign3(S, hx, T + 2.33, hz + .055, .58, INK, false);
  // rack with life jackets, life buoy on the rail
  S.bar([-5.5, T, .5], [-5.5, T + 1.5, .5], .03, .03, 5, POST); S.bar([-3.3, T, .5], [-3.3, T + 1.5, .5], .03, .03, 5, POST); S.bar([-5.5, T + 1.45, .5], [-3.3, T + 1.45, .5], .025, .025, 5, POST);
  if (!cover) for (let i = 0; i < 6; i++) { const x = -5.2 + i * .34; S.box(x, T + .82, .5, .14, .56, .40, i % 3 === 2 ? [.93, .78, .12] : VEST, { taper: .8, bottom: true }); S.box(x, T + 1.02, .5, .146, .05, .37, [.9, .9, .85]); }
  net(S, Array.from({ length: 11 }, (_, i) => { const f = i / 10 * 2 * PI; return Array.from({ length: 5 }, (_, j) => { const g = j / 5 * 2 * PI, r = .27 + .07 * cos(g); return [2.3 + cos(f) * r, T + .62 + sin(f) * r, .16 + .05 * sin(g)]; }); }), i => i % 5 < 2 ? [.93, .93, .9] : VEST, { loop: true });
  // the boats
  MOORED.forEach((x, i) => { at(x, MOOR_A + .05 * ((i * 5) % 3 - 1), .03 * ((i * 7) % 5 - 2), 0); duck(S, LOOKS[(i + 1) % 6 || 2], false, { cover }); at(0, 0); S.bar([x + .3, T, 2.95], [x + .2, .72, MOOR_A - 1.2], .012, .012, 3, [.85, .8, .6]); });
  if (cover) { at(...BERTH.duck); duck(S, LOOKS[0], false, { cover }); at(0, 0); }
  // float line and the three numbered buoys: 1 red, 2 yellow, 3 white, with as many rings as their number
  if (!cover) {
    for (const [s, z] of floats(place.area)) ball(S, [s, .07, z], [.19, .17, .19], 6, 3, VEST);
    place.course.forEach(([s, z], i) => { const c = [[.86, .16, .12], [.96, .78, .10], [.94, .94, .92]][i]; ball(S, [s, .22, z], [.42, .40, .42], 12, 6, c); S.bar([s, .5, z], [s, 1.95, z], .035, .03, 6, INK, 1); for (let k = 0; k <= i; k++) S.bar([s, 1.0 + k * .2, z], [s, 1.09 + k * .2, z], .075, .075, 8, [.95, .95, .95], 2); S.tri([s, 1.94, z], [s, 1.56, z], [s - .55, 1.75, z], c); S.tri([s, 1.56, z], [s, 1.94, z], [s - .55, 1.75, z], c); });
  }
  const b = S.tris * 3; if (place.kayak && !cover) { at(...BERTH.kayak); kayak(S, false); at(0, 0); }
  return { berth: a, kayak: b, end: S.tris * 3 };
}
