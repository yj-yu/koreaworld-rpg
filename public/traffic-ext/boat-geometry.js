// Shared shape kit for the boats (public/hanriver/han-water.js, public/hanriver/port-boats.js, public/traffic-ext/ferries.js).
// Local axes: +z bow, y up with 0 at the water line, x across, metres.
// A model is one indexed geometry: position, normal, vertex colour and `surf` (roughness, window glow), drawn with one boatMaterial, so
// glossy hulls, matt decks, glass and lit cabin windows cost a single draw call. Levels: 0 normal, 1 far (G.lod: the same boat without rails,
// ropes and fittings, same outline, colours and size), 2 detailed (G.fine: moulded window frames, rounder small parts, ropes on the
// bollards, plus the equipment of ./boat-details.js), 3 between normal and far (G.few: every part of the normal boat, round ones with fewer sides).
const { hypot, sin, cos, PI, min, max, abs, round } = Math;

// surf values: [roughness, glow at night]. A glow below 0 is a surface inside a cabin: no direct sun, lit by the cabin lamps day and night
export const PAINT = [0.36, 0], DECK = [0.88, 0], STEEL = [0.42, 0], RUBBER = [0.95, 0], GLASS = [0.07, 0], CABIN = [0.07, 0.75], LAMP = [0.2, 1.6];
export const kit = (level = 0) => ({ p: [], n: [], c: [], s: [], i: [], lod: level === 1 ? 1 : 0, fine: level === 2, few: level === 3 });
// a kit that only notes where the windows, doors and bars of a house go (holes, bars): ./boat-cabin.js opens the walls there
export const openKit = level => ({ ...kit(level), holes: [], bars: [] });

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => { const l = hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
export const smooth = (a, b, v) => { const t = max(0, min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const vert = (G, p, n, col, m) => { G.p.push(p[0], p[1], p[2]); G.n.push(n[0], n[1], n[2]); G.c.push(col[0], col[1], col[2]); G.s.push(m[0], m[1]); return G.p.length / 3 - 1; };

// convex polygon, flat, facing `out`
export function poly(G, P, col, m, out) {
  let n = [0, 0, 0]; for (let k = 1; k + 1 < P.length; k++) { const q = cross(sub(P[k], P[0]), sub(P[k + 1], P[0])); n = [n[0] + q[0], n[1] + q[1], n[2] + q[2]]; }
  const flip = dot(n, out) < 0; n = unit(flip ? [-n[0], -n[1], -n[2]] : n);
  const o = G.p.length / 3; for (const p of P) vert(G, p, n, col, m);
  for (let k = 1; k + 1 < P.length; k++) flip ? G.i.push(o, o + k + 1, o + k) : G.i.push(o, o + k, o + k + 1);
}
// smooth surface over rows of points, facing away from `ref` (a point, or a function of the vertex); band(j) = [colour, surface] of the strip
// between rows j and j + 1. Strips of one colour share vertices, a colour change repeats the row so the line stays sharp.
export function grid(G, R, band, ref, { loop = false } = {}) {
  const nr = R.length, nc = R[0].length, N = R.map(r => r.map(() => [0, 0, 0])), cells = [];
  let side = 0;
  for (let j = 0; j + 1 < nr; j++) for (let i = 0; i < (loop ? nc : nc - 1); i++) {
    const k = (i + 1) % nc, a = R[j][i], b = R[j][k], c = R[j + 1][k], d = R[j + 1][i], q = cross(sub(c, a), sub(d, b));
    const mid = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, (a[2] + c[2]) / 2], o = typeof ref === 'function' ? ref(mid) : ref;
    side += dot(q, sub(mid, o)); cells.push([j, i, k]);
    for (const v of [N[j][i], N[j][k], N[j + 1][k], N[j + 1][i]]) { v[0] += q[0]; v[1] += q[1]; v[2] += q[2]; }
  }
  const f = side < 0 ? -1 : 1, B = typeof band === 'function' ? band : () => band;
  let last = null, lo = 0, hi = 0;
  const row = (j, [col, m]) => { const o = G.p.length / 3; R[j].forEach((p, i) => vert(G, p, unit([N[j][i][0] * f, N[j][i][1] * f, N[j][i][2] * f]), col, m)); return o; };
  let c = 0;
  for (let j = 0; j + 1 < nr; j++) {
    const b = B(j); lo = last && last[0] === b[0] && last[1] === b[1] ? hi : row(j, b); hi = row(j + 1, b); last = b;
    for (; c < cells.length && cells[c][0] === j; c++) { const [, i, k] = cells[c]; f > 0 ? G.i.push(lo + i, lo + k, hi + k, lo + i, hi + k, hi + i) : G.i.push(lo + i, hi + k, lo + k, lo + i, hi + i, hi + k); }
  }
}
// plain box, bottom centre. Small boxes stand on something: their underside is left out
export function block(G, x, y, z, sx, sy, sz, col, m = PAINT) {
  const v = (i, j, k) => [x + i * sx / 2, y + (j + 1) * sy / 2, z + k * sz / 2];
  for (const [a, b] of [[1, 2], [2, 0], [0, 1]]) for (const s of [-1, 1]) {
    if (s < 0 && a + b === 2 && min(sx, sz) < 0.5) continue;
    const ax = 3 - a - b, c = (p, q) => { const e = [0, 0, 0]; e[ax] = s; e[a] = p; e[b] = q; return v(...e); }, o = [0, 0, 0]; o[ax] = s;
    poly(G, [c(-1, -1), c(1, -1), c(1, 1), c(-1, 1)], col, m, o);
  }
}
// round bar through points (rails, masts, wires, pipes)
export function tube(G, P, r, col, m = STEEL, n = 6) {
  if (G.lod && r < 0.055) return;
  if (G.lod) n = 4; else if (G.few) n = 3; else if (r < 0.03) n = min(n, 4);
  const R = P.map((p, k) => {
    const t = unit(sub(P[min(k + 1, P.length - 1)], P[max(k - 1, 0)])), u = unit(cross(t, abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), w = cross(t, u);
    return Array.from({ length: n }, (_, i) => { const a = i / n * 2 * PI; return [0, 1, 2].map(e => p[e] + (u[e] * cos(a) + w[e] * sin(a)) * r); });
  });
  // outward: away from the nearest centre point of the bar
  const near = q => { let b = P[0], d = 1e9; for (let k = 0; k + 1 < P.length; k++) { const e = sub(P[k + 1], P[k]), t = max(0, min(1, dot(sub(q, P[k]), e) / (dot(e, e) || 1))), c = mix(P[k], P[k + 1], t), l = hypot(...sub(q, c)); if (l < d) { d = l; b = c; } } return b; };
  grid(G, R, [col, m], near, { loop: true });
  if (r >= 0.07) { poly(G, R[0], col, m, sub(P[0], P[1])); poly(G, R[R.length - 1], col, m, sub(P[P.length - 1], P[P.length - 2])); }
}
// flat section w x h swept along a path (rubbing strakes, cap rails); the path runs under its middle, the hidden underside is left out
export function sweep(G, P, w, h, col, m = PAINT) {
  const E = P.map((p, k) => { const a = P[max(k - 1, 0)], b = P[min(k + 1, P.length - 1)], l = hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (b[2] - a[2]) / l * w / 2, nz = -(b[0] - a[0]) / l * w / 2; return [[p[0] + nx, p[1], p[2] + nz], [p[0] - nx, p[1], p[2] - nz]]; });
  const up = q => [q[0], q[1] + h, q[2]], line = f => E.map(f), mid = q => { let b = P[0], d = 1e9; for (const p of P) { const l = hypot(p[0] - q[0], p[2] - q[2]); if (l < d) { d = l; b = p; } } return [b[0], b[1] + h / 2, b[2]]; };
  grid(G, [line(e => up(e[0])), line(e => up(e[1]))], [col, m], q => [q[0], q[1] - 1, q[2]]);
  // the sides face away from the path: offset the reference to the other edge
  grid(G, [line(e => e[0]), line(e => up(e[0]))], [col, m], q => { let k = 0, d = 1e9; E.forEach((e, i) => { const l = hypot(e[0][0] - q[0], e[0][2] - q[2]); if (l < d) { d = l; k = i; } }); return E[k][1]; });
  grid(G, [line(e => e[1]), line(e => up(e[1]))], [col, m], q => { let k = 0, d = 1e9; E.forEach((e, i) => { const l = hypot(e[1][0] - q[0], e[1][2] - q[2]); if (l < d) { d = l; k = i; } }); return E[k][0]; });
  for (const [e, o] of [[E[0], sub(P[0], P[1])], [E[E.length - 1], sub(P[P.length - 1], P[P.length - 2])]]) poly(G, [e[0], e[1], up(e[1]), up(e[0])], col, m, o);
}
// body of revolution round `axis` ('y' up, 'x', 'z') from profile [[radius, along], ...]; sharp = every step its own edge
export function lathe(G, c, prof, col, m = PAINT, { axis = 'y', n = 10, sharp = true, ends = true } = {}) {
  if (G.lod) n = 6; else if (G.few) n = min(n, 6); else if (G.fine) n = round(n * 1.4);
  const at = (r, h, i) => { const a = i / n * 2 * PI, u = r * cos(a), w = r * sin(a); return axis === 'y' ? [c[0] + u, c[1] + h, c[2] + w] : axis === 'x' ? [c[0] + h, c[1] + u, c[2] + w] : [c[0] + u, c[1] + w, c[2] + h]; };
  const R = prof.map(([r, h]) => Array.from({ length: n }, (_, i) => at(r, h, i)));
  const lo = prof[0][1], hi = prof[prof.length - 1][1], k = axis === 'y' ? 1 : axis === 'x' ? 0 : 2, mid = q => { const o = [...c]; o[k] = c[k] + (sharp ? max(min(lo, hi), min(max(lo, hi), q[k] - c[k])) : (lo + hi) / 2); return o; };
  if (sharp) for (let j = 0; j + 1 < R.length; j++) { if (hypot(prof[j][0] - prof[j + 1][0], prof[j][1] - prof[j + 1][1]) > 1e-6) grid(G, [R[j], R[j + 1]], [col, m], mid, { loop: true }); }
  else grid(G, R, [col, m], mid, { loop: true });
  if (!ends) return;
  const d = [0, 0, 0]; d[k] = hi > lo ? 1 : -1;
  if (prof[0][0] > 1e-3) poly(G, R[0], col, m, d.map(v => -v)); if (prof[prof.length - 1][0] > 1e-3) poly(G, R[R.length - 1], col, m, d);
}
// ring (life buoy, tyre fender): axis 'x' or 'z'; `alt` paints the four quarter bands of a life buoy
export function ring(G, c, R, r, axis, col, m = RUBBER, alt = null) {
  if (G.lod) return;
  const q3 = G.fine ? 4 : G.few ? 2 : 3, n = q3 * 4, k = G.fine ? 7 : G.few ? 3 : 5, P = [];
  for (let j = 0; j <= n; j++) { const a = j / n * 2 * PI; P.push(Array.from({ length: k }, (_, i) => { const b = i / k * 2 * PI, q = R + r * cos(b), u = q * cos(a), v = q * sin(a), w = r * sin(b); return axis === 'x' ? [c[0] + w, c[1] + v, c[2] + u] : [c[0] + u, c[1] + v, c[2] + w]; })); }
  const A = [col, m], B = [alt || col, m];
  grid(G, P, j => (j % q3 === 0 ? B : A), q => { const e = axis === 'x' ? [0, q[1] - c[1], q[2] - c[2]] : [q[0] - c[0], q[1] - c[1], 0], l = hypot(...e) || 1; return [c[0] + e[0] / l * R, c[1] + e[1] / l * R, c[2] + e[2] / l * R]; }, { loop: true });
}

// ── hull ──
// o: z0(y) stern, z1(y) stem, half(t) half breadth at the rail, keel(t), top(t) rail height, wl colour change, bands [[y or fraction of the
// topsides from wl to the rail, [colour, surface]], ...] upwards, bot = [colour, surface], vee(t) 0 round bilge .. 1 flared bow section
export function hull(G, o) {
  const x0 = o.cx || 0, nt = G.lod ? 12 : 22, nb = G.lod ? 2 : 4;
  const at = (t, y) => {
    const k = o.keel(t), v = max(0, min(1, (y - k) / (o.top(t) - k))), q = o.vee(t);
    const f = (1 - (1 - v) ** 3.2) ** 0.5 * (1 - q) + v ** 0.85 * (0.66 + 0.34 * v) * q;
    return [o.half(t) * f, y, o.z0(y) + (o.z1(y) - o.z0(y)) * t];
  };
  const T = Array.from({ length: nt + 1 }, (_, i) => { const u = i / nt; return 1 - (1 - u) ** 1.35; }); // finer towards the stem
  const lev = [], col = [];
  for (let j = 0; j < nb; j++) { lev.push(t => { const k = min(o.keel(t), o.wl); return k + (o.wl - k) * (j / nb) ** 1.5; }); col.push(o.bot); }
  let f0 = 0; lev.push(() => o.wl);
  for (const [f1, c] of o.bands) { const n = G.lod ? 1 : max(1, round((f1 - f0) * 4)); for (let j = 1; j <= n; j++) { const f = f0 + (f1 - f0) * j / n; lev.push(t => o.wl + (o.top(t) - o.wl) * f); col.push(c); } f0 = f1; }
  for (const s of [1, -1]) grid(G, lev.map(l => T.map(t => { const p = at(t, l(t)); return [x0 + p[0] * s, p[1], p[2]]; })), j => col[j], q => [x0, q[1] + 0.4, q[2]]);
  // transom
  for (let j = 0; j + 1 < lev.length; j++) { const a = at(0, lev[j](0)), b = at(0, lev[j + 1](0)); if (b[1] - a[1] > 1e-3) poly(G, [[x0 - a[0], a[1], a[2]], [x0 + a[0], a[1], a[2]], [x0 + b[0], b[1], b[2]], [x0 - b[0], b[1], b[2]]], ...col[j], [0, 0, -1]); }
  const line = (y, s, d = 0, t0 = 0, t1 = 1, n = nt) => Array.from({ length: n + 1 }, (_, i) => { const t = t0 + (t1 - t0) * (1 - (1 - i / n) ** 1.35), Y = typeof y === 'function' ? y(t) : y, p = at(t, Y); return [x0 + s * max(0, p[0] + d), Y, p[2]]; });
  return { at, line };
}
// deck inside the bulwark (inner bulwark faces, deck, cap rail)
export function deckIn(G, H, o, yd, { th = 0.09, t1 = 0.985, deck, inner, cap, capW = 0.16, capH = 0.07, stern = true }) {
  const Y = typeof yd === 'function' ? yd : () => yd, top = t => o.top(t), a = [1, -1].map(s => H.line(Y, s, -th, 0, t1)), b = [1, -1].map(s => H.line(top, s, -th, 0, t1));
  grid(G, a, deck, q => [q[0], q[1] - 1, q[2]]);
  a.forEach((l, k) => grid(G, [l, b[k]], inner, q => [q[0] + (k ? -5 : 5), q[1], q[2]]));
  if (stern) { const w = b[0][0][0], u = a[0][0][0], z = b[0][0][2] + th, y = Y(0); poly(G, [[-u, y, z], [u, y, z], [w, top(0), z], [-w, top(0), z]], ...inner, [0, 0, 1]); sweep(G, [[-w - th, top(0), z - th / 2], [w + th, top(0), z - th / 2]], capW, capH, ...cap); }
  for (const s of [1, -1]) sweep(G, H.line(top, s, -th / 2, 0, 1), capW, capH, ...cap);
}

// ── deckhouses ──
// rounded plan outline: half width hw, from zb to zf, corner radii rb (aft) and rf (forward), centre line cx
export function plan(G, hw, zb, zf, rb = 0.3, rf = rb, cx = 0) {
  const n = G.lod ? 2 : max(rb, rf) >= 0.8 ? G.few ? 4 : 6 : G.few ? 2 : 3, P = [], arc = (x, z, r, a0) => { for (let i = 0; i <= n; i++) { const a = a0 + i / n * PI / 2; P.push([cx + x + r * cos(a), z + r * sin(a)]); } };
  arc(hw - rf, zf - rf, rf, 0); arc(-hw + rf, zf - rf, rf, PI / 2); arc(-hw + rb, zb + rb, rb, PI); arc(hw - rb, zb + rb, rb, 1.5 * PI);
  return P;
}
const lift = (P, y) => P.map(([x, z]) => [x, y, z]);
const middle = P => { let x = 0, z = 0; for (const p of P) { x += p[0]; z += p[1]; } return [x / P.length, z / P.length]; };
// walls between two plans of the same corner counts; returns helpers for windows on it
// gap [x0, x1]: leaves a doorway open in the back wall
export function walls(G, A, y0, B, y1, col, m = PAINT, gap = null) {
  const c = middle(A), k = 3 * A.length / 4, open = P => [[gap[1], P[k][1]], ...P.slice(k), ...P.slice(0, k), [gap[0], P[k][1]]];
  grid(G, (gap ? [open(A), open(B)] : [A, B]).map((P, i) => lift(P, i ? y1 : y0)), [col, m], q => [c[0], q[1], c[1]], { loop: !gap });
  return { A, B, y0, y1, c };
}
export function cap(G, P, y, col, m = PAINT, up = 1) { poly(G, lift(P, y), col, m, [0, up, 0]); }
// roof or deck slab with a rounded edge
export function slab(G, P, y, th, col, m = PAINT, under = col) {
  const c = middle(P), inset = d => P.map(([x, z]) => { const l = hypot(x - c[0], z - c[1]) || 1; return [x - (x - c[0]) / l * d, z - (z - c[1]) / l * d]; }), r = min(th * 0.45, 0.12);
  grid(G, [lift(P, y), lift(P, y + th - r), lift(inset(r), y + th)], [col, m], q => [c[0], min(q[1], y + th / 2), c[1]], { loop: true });
  cap(G, inset(r), y + th, col, m); cap(G, P, y, under, m, -1);
}
// point on a wall at outline position q (index, may be fractional) and height y, pushed out by d
export const onWall = (W, q, y, d) => {
  const n = W.A.length, i = ((Math.floor(q) % n) + n) % n, k = (i + 1) % n, f = q - Math.floor(q), v = (y - W.y0) / (W.y1 - W.y0);
  const e = P => [P[i][0] + (P[k][0] - P[i][0]) * f, P[i][1] + (P[k][1] - P[i][1]) * f], a = e(W.A), b = e(W.B), x = a[0] + (b[0] - a[0]) * v, z = a[1] + (b[1] - a[1]) * v;
  const h = (n + i - 1) % n, nrm = (u, w) => { const dx = W.A[w][0] - W.A[u][0], dz = W.A[w][1] - W.A[u][1], L = hypot(dx, dz) || 1; return [dz / L, -dx / L]; };
  const n0 = f < 1e-6 ? nrm(h, k) : nrm(i, k), sgn = (x - W.c[0]) * n0[0] + (z - W.c[1]) * n0[1] < 0 ? -1 : 1;
  return [x + n0[0] * d * sgn, y, z + n0[1] * d * sgn];
};
// one glass sheet with a gasket frame between outline positions q0 and q1 (follows round corners); glass null draws the frame alone
export function pane(G, W, q0, q1, y0, y1, { frame = [0.08, 0.09, 0.1], glass = [0.05, 0.075, 0.1], m = CABIN, r = 0.1, bead = 0.05 } = {}) {
  if (q1 < q0) [q0, q1] = [q1, q0];
  if (G.holes) { G.holes.push({ W, q0, q1, y0, y1 }); return; }
  const Q = [q0]; for (let k = Math.floor(q0) + 1; k < q1 - 1e-6; k++) Q.push(k); Q.push(q1);
  const ref = q => [W.c[0], q[1], W.c[1]];
  if (G.lod) { grid(G, [y0, y1].map(y => Q.map(q => onWall(W, q, y, 0.05))), [glass, m], ref); return; }
  if (Q.length > 2) { // curved sheet: glass and a flat bead at the top and bottom
    if (glass) grid(G, [y0, y1].map(y => Q.map(q => onWall(W, q, y, 0.03))), [glass, m], ref);
    for (const [a, b] of [[y0 - bead, y0], [y1, y1 + bead]]) grid(G, [a, b].map(y => Q.map(q => onWall(W, q, y, 0.045))), [frame, PAINT], ref);
    for (const q of [q0, q1]) mullion(G, W, q, y0 - bead, y1 + bead, bead * 1.4, frame);
    return;
  }
  // flat sheet: rounded corners, raised gasket
  const C = [onWall(W, q0, y0, 0), onWall(W, q1, y0, 0), onWall(W, q1, y1, 0), onWall(W, q0, y1, 0)], w = hypot(...sub(C[1], C[0])), h = hypot(...sub(C[3], C[0]));
  let nn = unit(cross(sub(C[1], C[0]), sub(C[3], C[0]))); const mid = mix(C[0], C[2], 0.5); if (dot(nn, sub(mid, ref(mid))) < 0) nn = nn.map(v => -v);
  sheet(G, C, w, h, nn, { frame, glass, m, r, bead });
}
// framed sheet on any flat quad (corners round the edge), normal nn
export function sheet(G, C, w, h, nn, { frame = [0.08, 0.09, 0.1], glass = [0.05, 0.075, 0.1], m = CABIN, r = 0.1, bead = 0.05 } = {}) {
  const at = (u, v, d) => { const p = mix(mix(C[0], C[1], u / w), mix(C[3], C[2], u / w), v / h); return [p[0] + nn[0] * d, p[1] + nn[1] * d, p[2] + nn[2] * d]; };
  if (G.lod) { poly(G, [at(0, 0, 0.05), at(w, 0, 0.05), at(w, h, 0.05), at(0, h, 0.05)], glass, m, nn); return; }
  const nc = G.fine ? 3 : G.few ? 1 : 2, loop = (e, d) => { const o = [], R = max(0.01, min(r, w / 2.05, h / 2.05) + e); for (const [cx, cy, a0] of [[w - R + e, h - R + e, 0], [R - e, h - R + e, 1], [R - e, R - e, 2], [w - R + e, R - e, 3]]) for (let i = 0; i <= nc; i++) { const a = (a0 + i / nc) * PI / 2; o.push(at(cx + R * cos(a), cy + R * sin(a), d)); } return o; };
  if (glass) poly(G, loop(0, 0.035), glass, m, nn);
  const face = q => [q[0] - nn[0], q[1] - nn[1], q[2] - nn[2]];
  if (bead > 0) grid(G, G.fine ? [loop(0, 0.03), loop(0.012, 0.05), loop(bead * 0.8, 0.05), loop(bead, 0)] : [loop(0, 0.035), loop(bead, 0)], [frame, PAINT], face, { loop: true });
}
// upright strip on a wall
export function mullion(G, W, q, y0, y1, w, col, m = PAINT, d = 0.05) {
  if (G.holes) { G.bars.push([W, q, y0, y1, w, col]); return; }
  const e = 1e-3, t = unit(sub(onWall(W, q + e, y0, 0), onWall(W, q - e, y0, 0))), nn = unit(sub(onWall(W, q + e, y0, 1), onWall(W, q + e, y0, 0)));
  const v = (s, y, o) => { const p = onWall(W, q, y, 0); return [p[0] + t[0] * s * w / 2 + nn[0] * o, y, p[2] + t[2] * s * w / 2 + nn[2] * o]; };
  poly(G, [v(-1, y0, d), v(1, y0, d), v(1, y1, d), v(-1, y1, d)], col, m, nn);
  if (!G.lod) for (const s of [-1, 1]) poly(G, [v(s, y0, 0), v(s, y0, d), v(s, y1, d), v(s, y1, 0)], col, m, t.map(k => k * s));
}
// outline spans of the four straight sides: [q0, q1] for front (+z), right side (-x), back, left side (+x)
export const spans = W => { const n = W.A.length / 4; return { F: [n - 1, n], N: [2 * n - 1, 2 * n], B: [3 * n - 1, 3 * n], P: [4 * n - 1, 4 * n] }; };
// n equal windows on a straight side; pad = metres left at the ends, gap = metres between
export function windows(G, W, side, n, y0, y1, { pad = 0.2, gap = 0.16, skip = () => false, ...o } = {}) {
  const [a, b] = spans(W)[side], L = hypot(...sub(onWall(W, b - 1e-6, y0, 0), onWall(W, a, y0, 0))), w = (L - 2 * pad - gap * (n - 1)) / n;
  for (let k = 0; k < n; k++) { if (skip(k)) continue; const s = pad + k * (w + gap); pane(G, W, a + s / L, min(b - 1e-6, a + (s + w) / L), y0, y1, o); }
}
// door on a straight side at metres s from its start
export function door(G, W, side, s, y, { w = 0.8, h = 1.9, col = [0.85, 0.87, 0.88], port = true } = {}) {
  if (G.lod) return;
  const [a, b] = spans(W)[side], L = hypot(...sub(onWall(W, b - 1e-6, y, 0), onWall(W, a, y, 0))), q0 = a + s / L, q1 = a + (s + w) / L;
  if (G.holes) { G.holes.push({ W, q0, q1, y0: y, y1: y + h, door: true }); return; }
  pane(G, W, q0, q1, y + 0.12, y + h, { glass: col, m: PAINT, frame: [0.5, 0.53, 0.56], r: 0.12, bead: 0.06 });
  const p = onWall(W, (q0 + q1) / 2, y + h * 0.72, 0), n = unit(sub(onWall(W, (q0 + q1) / 2, y, 1), onWall(W, (q0 + q1) / 2, y, 0))), ax = abs(n[0]) > 0.5 ? 'x' : 'z', k = ax === 'x' ? n[0] : n[2];
  if (port) lathe(G, p, [[0.17, 0], [0.17, 0.05 * k], [0.13, 0.055 * k]], [0.05, 0.075, 0.1], CABIN, { axis: ax });
  const g = onWall(W, q0 + (q1 - q0) * 0.14, y + h * 0.5, 0.06); tube(G, [[g[0], g[1] - 0.1, g[2]], [g[0], g[1] + 0.1, g[2]]], 0.018, [0.6, 0.62, 0.64]);
  if (!G.fine) return;
  for (const v of [0.2, 0.5, 0.8]) { const e = onWall(W, q1, y + h * v, 0.05); tube(G, [[e[0], e[1] - 0.07, e[2]], [e[0], e[1] + 0.07, e[2]]], 0.028, [0.5, 0.53, 0.56]); } // hinges
  const l = onWall(W, (q0 + q1) / 2, y, 0.09); block(G, l[0], y + 0.02, l[2], ax === 'x' ? 0.18 : w * 1.1, 0.07, ax === 'x' ? w * 1.1 : 0.18, [0.5, 0.53, 0.56], STEEL); // sill
}

// ── fittings ──
// guard rail along a deck path: posts and bars
export function rail(G, P, h = 1.05, col = [0.86, 0.88, 0.89], { step = 1.5, bars = 3, r = 0.022 } = {}) {
  if (G.lod) return;
  const up = (p, d) => [p[0], p[1] + d, p[2]];
  for (let k = 1; k <= bars; k++) tube(G, P.map(p => up(p, h * k / bars)), k === bars ? r * 1.3 : r * 0.75, col, STEEL, k === bars ? 4 : 3);
  let acc = 0, next = 0;
  for (let k = 0; k + 1 < P.length; k++) { const l = hypot(...sub(P[k + 1], P[k])); while (next <= acc + l + 1e-6) { const p = mix(P[k], P[k + 1], (next - acc) / l); tube(G, [p, up(p, h)], r, col, STEEL, 3); if (G.fine) block(G, p[0], p[1], p[2], r * 5, 0.025, r * 5, col, STEEL); next += step; } acc += l; }
  const e = P[P.length - 1]; if (acc - (next - step) > 0.3) tube(G, [e, up(e, h)], r, col, STEEL, 3);
}
// part of a plan outline as a deck path (points i0..i1, wrapping), moved in by d
export const edge = (P, y, i0, i1, d = 0.12) => { const c = middle(P), n = P.length, o = []; for (let i = i0; i <= i1; i++) { const [x, z] = P[((i % n) + n) % n], l = hypot(x - c[0], z - c[1]); o.push([x - (x - c[0]) / l * d, y, z - (z - c[1]) / l * d]); } return o; };
export function bollard(G, x, y, z, s = 1, col = [0.1, 0.11, 0.12]) {
  if (G.lod) return;
  block(G, x, y, z, 0.26 * s, 0.05 * s, 0.7 * s, col, STEEL);
  for (const k of [-1, 1]) lathe(G, [x, y, z + k * 0.2 * s], [[0.075 * s, 0], [0.075 * s, 0.26 * s], [0.11 * s, 0.28 * s], [0.11 * s, 0.33 * s]], col, STEEL, { n: 8 });
  if (G.fine) { // mooring line in figure eights
    const L = []; for (let k = 0; k <= 40; k++) { const a = k / 40 * 6 * PI, u = sin(a), v = sin(a * 2); L.push([x + v * 0.1 * s, y + (0.09 + 0.14 * k / 40) * s, z + u * 0.3 * s]); }
    tube(G, L, 0.022 * s, [0.72, 0.66, 0.5], DECK, 4);
  }
}
export function buoy(G, x, y, z, axis, R = 0.34) { ring(G, [x, y, z], R, 0.075, axis, [0.92, 0.27, 0.06], PAINT, [0.95, 0.95, 0.93]); }
export function tyre(G, x, y, z, axis, R = 0.27) { ring(G, [x, y, z], R, 0.11, axis, [0.035, 0.035, 0.04], RUBBER); if (!G.lod) tube(G, [[x, y + R, z], [x, y + R + 0.45, z]], 0.015, [0.55, 0.5, 0.38], DECK, 4); }
// life raft canister on a cradle, lying along `axis`
export function raft(G, x, y, z, axis = 'z', L = 1.3, r = 0.31) {
  if (G.lod) return;
  const c = [x, y + r + 0.12, z], W = [0.93, 0.94, 0.94], S = [0.25, 0.27, 0.3];
  lathe(G, c, [[r * 0.6, -L / 2], [r, -L / 2 + 0.14], [r, L / 2 - 0.14], [r * 0.6, L / 2]], W, PAINT, { axis, sharp: false });
  for (const k of [-0.28, 0, 0.28]) lathe(G, axis === 'z' ? [c[0], c[1], c[2] + k * L] : [c[0] + k * L, c[1], c[2]], [[r + 0.012, -0.025], [r + 0.012, 0.025]], S, STEEL, { axis, ends: false });
  for (const k of [-0.28, 0.28]) axis === 'z' ? block(G, x, y, z + k * L, r * 1.7, 0.2, 0.08, S, STEEL) : block(G, x + k * L, y, z, 0.08, 0.2, r * 1.7, S, STEEL);
}
// open array radar on its pedestal
export function radar(G, x, y, z, w = 1.5) {
  if (G.lod) return;
  const W = [0.93, 0.94, 0.94]; lathe(G, [x, y, z], [[0.13, 0], [0.09, 0.08], [0.09, 0.2], [0.16, 0.22], [0.16, 0.38]], W); block(G, x, y + 0.4, z, w, 0.13, 0.11, W);
}
export function dome(G, x, y, z, r = 0.3) { if (!G.lod) lathe(G, [x, y, z], [[r * 0.45, 0], [r * 0.5, r * 0.3], [r, r * 0.5], [r, r * 1.05], [r * 0.86, r * 1.5], [r * 0.5, r * 1.82], [0.0005, r * 1.92]], [0.94, 0.95, 0.95], PAINT, { sharp: false }); }
export function lamp(G, x, y, z, col, r = 0.07) { if (G.lod) return; lathe(G, [x, y, z], [[r * 1.2, 0], [r * 1.2, 0.03], [r, 0.03], [r, r * 2.4], [r * 0.9, r * 3]], col, PAINT, { n: 6 }); }
// stair from (x, y0, z0) up to y1 along z towards z1, width w
export function stair(G, x, y0, z0, y1, z1, w, col = [0.7, 0.72, 0.74]) {
  if (G.lod) return;
  const n = max(3, round((y1 - y0) / 0.22)), S = [0.86, 0.88, 0.89];
  for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; block(G, x, y0 + (y1 - y0) * (k + 1) / n - 0.05, z0 + (z1 - z0) * f, w, 0.05, abs(z1 - z0) / n * 1.08, col, STEEL); }
  for (const s of [-1, 1]) { const X = x + s * w / 2; tube(G, [[X, y0 + 0.02, z0], [X, y1, z1]], 0.045, S); tube(G, [[X, y0, z0], [X, y0 + 0.95, z0], [X, y1 + 0.95, z1], [X, y1, z1]], 0.024, S); }
}

// geometry; `turn` puts the bow on +x (the Han river boats steer along +x)
export function boatGeo(THREE, G, turn = false) {
  const g = new THREE.BufferGeometry(), t = a => { if (!turn) return a; const o = new Array(a.length); for (let k = 0; k < a.length; k += 3) { o[k] = a[k + 2]; o[k + 1] = a[k + 1]; o[k + 2] = -a[k]; } return o; };
  g.setAttribute('position', new THREE.Float32BufferAttribute(t(G.p), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(t(G.n), 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); g.setAttribute('surf', new THREE.Float32BufferAttribute(G.s, 2));
  g.setIndex(G.i); g.computeBoundingSphere(); return g;
}
// one material for paint, deck, glass and lit windows. mat.userData.lit.value 0 day .. 1 night
export function boatMaterial(THREE) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0.04 }), lit = { value: 0 };
  mat.userData.lit = lit;
  mat.onBeforeCompile = s => {
    s.uniforms.boatLit = lit;
    s.vertexShader = 'attribute vec2 surf;\nvarying vec2 vSurf;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = surf;');
    s.fragmentShader = 'uniform float boatLit;\nvarying vec2 vSurf;\n' + s.fragmentShader
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vSurf.x;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.76, 0.44) * max(vSurf.y, 0.0) * boatLit;\nif (vSurf.y < 0.0) totalEmissiveRadiance -= diffuseColor.rgb * vSurf.y * mix(vec3(1.0), vec3(2.3, 2.0, 1.6), boatLit);')
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nif (vSurf.y < 0.0) { reflectedLight.directDiffuse *= 0.0; reflectedLight.directSpecular *= 0.0; }');
  };
  mat.customProgramCacheKey = () => 'boat-surf';
  return mat;
}
// graphics quality: the sun casts shadows at every setting but low. The detailed boats are used only then
export const fineOn = scene => !!scene.children.find(o => o.isDirectionalLight)?.castShadow;
export const litAt = tod => (tod === 'night' ? 1 : tod === 'sunset' ? 0.6 : 0);
