// Shared parts of the Everland and Caribbean Bay models: ground under a site, steel track, flumes, striped tents, pools.
// Local frame of every site: x east, z south, y up from the ground at the anchor, metres. No site is turned (ry 0).
import fs from 'node:fs';
import path from 'node:path';
import { CatmullRomCurve3, Vector3 } from 'three';
import { createHeritageBuilder, latLonToXZ } from '../../lib/heritage-park-kit.mjs';
import { WALL, GLASS, LIT, flat, prism, tube, lathe, rect, outward } from '../../lib/modern-kit.mjs';

export const { min, max, sin, cos, PI, hypot, round, abs, floor, ceil } = Math;
export const V = p => new Vector3(...p);
export const builder = seed => createHeritageBuilder({ seed, emissive: [.95, .74, .42], waterOpts: { rough: .1, metal: .2 } });
export const box = (b, x0, x1, y0, y1, z0, z1, hex, o = {}) => prism(b, rect(x0, x1, z0, z1), y0, y1, hex, { bottom: true, ...o });

// ---- ground ---------------------------------------------------------------------------------------------------------
let G;
export function heightAt(x, z) {
  G ||= JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'ground.json'), 'utf8'));
  const u = (x - G.x0) / G.step, v = (z - G.z0) / G.step, i = floor(u), j = floor(v), a = u - i, c = v - j;
  if (i < 0 || j < 0 || i + 1 >= G.nx || j + 1 >= G.nz) throw new Error(`no ground at ${x}, ${z}`);
  const h = (p, q) => G.h[q * G.nx + p] / 10;
  return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - c) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * c;
}
// Ground around an anchor, relative to the ground at the anchor itself.
export function groundOf(lat, lon) {
  const [X, Z] = latLonToXZ(lat, lon), h0 = heightAt(X, Z);
  return (x, z) => heightAt(X + x, Z + z) - h0;
}

// Ground levelled for a pool or a plaza: nodes of the 10 m terrain grid inside an outline (register-bespoke.mjs writes them into the
// terrain tiles). y is relative to the anchor. The game seats a model on the ground at its anchor, so a level that covers the anchor stays at 0.
// margin also takes the nodes up to that many metres outside. A cell of the grid is 14.1 m across.
export function levelled(lat, lon, outline, y = 0, margin = 0) {
  const [X, Z] = latLonToXZ(lat, lon), xs = outline.map(p => p[0] + X), zs = outline.map(p => p[1] + Z), nodes = [];
  for (let x = ceil((min(...xs) - margin) / 10) * 10; x <= max(...xs) + margin; x += 10) for (let z = ceil((min(...zs) - margin) / 10) * 10; z <= max(...zs) + margin; z += 10) if (insideOf(outline, x - X, z - Z) || margin && offEdge(outline, x - X, z - Z) <= margin) nodes.push([x, z]);
  if (!nodes.length) throw new Error('no terrain node inside the outline');
  return [{ level: round((heightAt(X, Z) + y) * 10) / 10, nodes }];
}
// Distance of a point from the edge of an outline.
export const offEdge = (P, x, z) => min(...P.map(([ax, az], i) => { const [bx, bz] = P[(i + 1) % P.length], dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - ax - dx * t, z - az - dz * t); }));
export const insideOf = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };

// ---- lines ----------------------------------------------------------------------------------------------------------
// Even points along a smooth line through knots [x, y, z].
export function smooth(knots, step, closed = false) {
  const c = new CatmullRomCurve3(knots.map(k => V(k)), closed, 'centripetal');
  c.arcLengthDivisions = knots.length * 40;
  const n = max(4, round(c.getLength() / step)), p = c.getSpacedPoints(n).map(q => q.toArray());
  return closed ? p.slice(0, -1) : p;
}
export const lineLength = (P, closed = false) => P.reduce((s, p, i) => (i + 1 < P.length || closed ? s + V(p).distanceTo(V(P[(i + 1) % P.length])) : s), 0);
// Beam with a square section, drawn as one shell. Good for posts, braces and ties.
export function bar(b, p, q, r, hex, { bucket = WALL, r2 = r, caps = false } = {}) {
  const a = V(p), c = V(q), d = c.clone().sub(a);
  if (d.lengthSq() < 1e-6) return;
  d.normalize();
  const u = d.clone().cross(abs(d.y) > .95 ? V([0, 0, 1]) : V([0, 1, 0])).normalize(), w = d.clone().cross(u);
  const ring = o => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => o.clone().addScaledVector(u, s * r).addScaledVector(w, t * r2).toArray());
  const A = ring(a), B = ring(c);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.pushQuad(bucket, A[i], A[j], B[j], B[i], hex); }
  if (caps) b.pushQuad(bucket, ...B, hex);
  if (caps && caps !== 'end') b.pushQuad(bucket, ...A.reverse(), hex);
}

// ---- roller coasters ------------------------------------------------------------------------------------------------
// Frames along a closed line. ups[i] is where the head of a rider points. It is made square to the track.
export function frames(P, ups) {
  const n = P.length;
  return P.map((p, i) => {
    const t = V(P[(i + 1) % n]).sub(V(P[(i + n - 1) % n])).normalize(), up = V(ups[i]);
    up.addScaledVector(t, -up.dot(t)).normalize();
    const right = t.clone().cross(up).normalize();
    return { c: p, t: t.toArray(), up: up.toArray(), right: right.toArray(), at: (r, u, f = 0) => V(p).addScaledVector(right, r).addScaledVector(up, u).addScaledVector(t, f).toArray() };
  });
}
// Lean into bends: up vectors for a line without inversions. lean is radians for each 1/m of curvature, most is the limit.
export function banked(P, { lean = 9, most = .9 } = {}) {
  const n = P.length, flatDir = (i, j) => { const v = [P[j][0] - P[i][0], P[j][2] - P[i][2]], l = hypot(...v) || 1; return [v[0] / l, v[1] / l, l]; };
  const k = P.map((_, i) => { const a = flatDir((i + n - 3) % n, i), c = flatDir(i, (i + 3) % n); return (a[0] * c[1] - a[1] * c[0]) / ((a[2] + c[2]) / 2); });
  return P.map((_, i) => {
    let s = 0; for (let d = -3; d <= 3; d++) s += k[(i + d + n) % n] / 7;
    const [x, z] = flatDir((i + n - 1) % n, (i + 1) % n), a = max(-most, min(most, s * lean));
    return [-z * sin(a), cos(a), x * sin(a)];
  });
}
// Two rails, ties and the round spine under them.
export function steelTrack(b, F, { gauge = 1.1, rail = .075, spine = .2, drop = .42, hex = '#e9ecec', spineHex = hex, tieEvery = 2 } = {}) {
  const loop = i => F[i % F.length], n = F.length;
  // Tubes carry their frame along the line, so rails stay unbroken through a loop. Four sides are enough at this size.
  for (const s of [-1, 1]) tube(b, Array.from({ length: n + 1 }, (_, i) => loop(i).at(s * gauge / 2, 0)), rail, hex, { sides: 3 });
  if (spine) tube(b, Array.from({ length: n + 1 }, (_, i) => loop(i).at(0, -drop)), spine, spineHex, { sides: 5 });
  for (let i = 0; i < n; i += tieEvery) for (const s of spine ? [-1, 1] : [1]) {
    if (spine) bar(b, F[i].at(0, -drop), F[i].at(s * gauge / 2, 0), .05, spineHex);
    else bar(b, F[i].at(-gauge / 2, -.06), F[i].at(gauge / 2, -.06), .06, spineHex);
  }
}
// Cars standing on frames from index `start` backwards.
export function train(b, F, { start, cars = 7, length = 2.6, hex = '#c4342b', seat = '#2b2d31', width = .62 }) {
  const step = V(F[1].c).distanceTo(V(F[0].c)), n = F.length;
  for (let k = 0; k < cars; k++) {
    const f = F[((start - round(k * length / step)) % n + n) % n], L = length * .44, q = (r, u, d) => f.at(r, u, d);
    const S = [[-width, .12], [-width, .72], [-width * .8, .86], [width * .8, .86], [width, .72], [width, .12]];
    for (let i = 0; i + 1 < S.length; i++) b.pushQuad(WALL, q(...S[i], -L), q(...S[i], L), q(...S[i + 1], L), q(...S[i + 1], -L), i === 2 ? seat : hex);
    for (const d of [-L, L]) { const c = S.map(s => q(...s, d)); if (d > 0) c.reverse(); b.pushQuad(WALL, c[0], c[1], c[4], c[5], hex); b.pushQuad(WALL, c[1], c[2], c[3], c[4], hex); }
    for (const row of [-.5, .35]) for (const s of [-1, 1]) bar(b, q(s * width * .46, .8, row * L), q(s * width * .46, 1.5, row * L - .16), .2, seat, { r2: .09, caps: true });
  }
}

// ---- water slides ---------------------------------------------------------------------------------------------------
// Open trough along a line: U section of radius r, wall share 0..1 (1 a full tube). The inside shows the water film.
export function flume(b, P, { r = 1.4, wall = .5, hex, inner = hex, sides = 8, closed = false, floorHex = '#7cc6d8', lipHex = hex } = {}) {
  const n = P.length, end = closed ? n : n - 1, idx = i => (closed ? (i + n) % n : min(n - 1, max(0, i)));
  const rings = P.map((p, i) => {
    const t = V(P[idx(i + 1)]).sub(V(P[idx(i - 1)])).normalize(), right = t.clone().cross(V([0, 1, 0])).normalize(), up = right.clone().cross(t);
    const a = PI * wall; // half angle of the section, measured from the lowest point
    return Array.from({ length: sides + 1 }, (_, k) => { const g = -a + 2 * a * k / sides, d = right.clone().multiplyScalar(sin(g)).addScaledVector(up, -cos(g)); return { o: V(p).addScaledVector(d, r).toArray(), i: V(p).addScaledVector(d, r - .1).toArray(), low: abs(g) < .55 }; });
  });
  for (let i = 0; i < end; i++) {
    const A = rings[i], B = rings[idx(i + 1)];
    for (let k = 0; k < sides; k++) {
      b.pushQuad(WALL, A[k].o, A[k + 1].o, B[k + 1].o, B[k].o, hex);
      if (wall < .98) { const wet = A[k].low || A[k + 1].low; b.pushQuad(wet ? GLASS : WALL, A[k + 1].i, A[k].i, B[k].i, B[k + 1].i, wet ? floorHex : inner); }
    }
    if (wall < .98) { b.pushQuad(WALL, A[0].i, A[0].o, B[0].o, B[0].i, lipHex); b.pushQuad(WALL, A[sides].o, A[sides].i, B[sides].i, B[sides].o, lipHex); }
  }
}
// Posts from a line down to the ground. gap in metres, spread turns a post into an A frame when it is taller than 9 m.
export function posts(b, P, g, { gap = 7, r = .16, hex = '#6d7478', drop = .5, spread = 0, skip = () => false, from = 0 } = {}) {
  let run = gap / 2, count = 0;
  for (let i = 1; i < P.length - 1; i++) {
    run += V(P[i]).distanceTo(V(P[i - 1]));
    if (run < gap || i < from) continue;
    const [x, y, z] = P[i], floorY = g(x, z), top = y - drop;
    if (top - floorY < .6 || skip(x, y, z)) continue;
    // Never through a lower stretch of the same line.
    if (P.some(q => q[1] < y - 2.2 && hypot(q[0] - x, q[2] - z) < 1.9)) continue;
    run = 0; count++;
    const d = V(P[i + 1]).sub(V(P[i - 1])), l = hypot(d.x, d.z) || 1, s = spread * max(0, top - floorY - 3) / 10;
    if (s) for (const k of [-1, 1]) bar(b, [x - d.z / l * s * k, floorY - 1.2, z + d.x / l * s * k], [x, top, z], r, hex);
    else bar(b, [x, floorY - 1.2, z], [x, top, z], r, hex);
  }
  return count;
}

// ---- pavilions and pools --------------------------------------------------------------------------------------------
// Round ride under a striped canopy: ring floor on a skirt, posts, scalloped edge with lamps, finial. colours alternate by panel.
export function tent(b, cx, cz, y, r, { panels = 20, eave = 4.2, rise = 2.6, colours = ['#3d74b8', '#a9cdea'], trim = '#f4efe2', floorHex = '#cfc6b6', vent = .16, scallop = .55, curve = .18, posts: np = 10 } = {}) {
  lathe(b, cx, cz, [[r * .97, y - 3], [r * .97, y + .28]], '#a79d90', { sides: 24 });
  flat(b, Array.from({ length: 24 }, (_, i) => [cx + r * .97 * cos(i / 12 * PI), cz + r * .97 * sin(i / 12 * PI)]), y + .28, floorHex);
  const prof = Array.from({ length: 5 }, (_, i) => { const t = i / 4; return [r * 1.04 * (1 - t) + r * vent * t, y + eave + rise * (t - curve * sin(PI * t))]; });
  lathe(b, cx, cz, prof, (_, i) => colours[i % colours.length], { sides: panels });
  lathe(b, cx, cz, [...prof].reverse().map(([q, h]) => [q - .02, h - .1]), () => '#e8e0cf', { sides: panels });
  for (let i = 0; i < panels; i++) {
    const a0 = i / panels * 2 * PI, a1 = (i + 1) / panels * 2 * PI, am = (a0 + a1) / 2, R = r * 1.045, e = (a, h) => [cx + R * cos(a), h, cz + R * sin(a)], c = colours[i % colours.length];
    b.pushQuad(WALL, e(a1, y + eave - scallop), e(a0, y + eave - scallop), e(a0, y + eave + .05), e(a1, y + eave + .05), c);
    b.pushTri(WALL, e(a1, y + eave - scallop), e(am, y + eave - scallop * 1.7), e(a0, y + eave - scallop), c);
    if (i % 2 === 0) lathe(b, cx + R * cos(am), cz + R * sin(am), [[.02, y + eave - scallop * 1.7 - .32], [.13, y + eave - scallop * 1.7 - .18], [.02, y + eave - scallop * 1.7]], '#ffe2a0', { sides: 5, bucket: LIT });
  }
  for (let i = 0; i < np; i++) { const a = (i + .5) / np * 2 * PI; bar(b, [cx + r * .92 * cos(a), y + .2, cz + r * .92 * sin(a)], [cx + r * .92 * cos(a), y + eave - .1, cz + r * .92 * sin(a)], .11, trim); }
  const topY = y + eave + rise;
  lathe(b, cx, cz, [[r * vent, topY - .05], [r * vent * 1.15, topY + .3], [r * vent * .5, topY + .85], [.12, topY + 1.2], [.2, topY + 1.45], [.02, topY + 1.75]], [trim, colours[0], trim, '#d9b24c', '#d9b24c'], { sides: 12 });
  lathe(b, cx, cz, [[r * .2, y + .28], [r * .2, y + eave + rise * .4]], '#ded5c2', { sides: 12 });
}
// Water surface with a rim: outline of the pool, y of the water, height of the rim above it.
export function pool(b, P, y, { hex = '#58c4d4', rim = .35, rimHex = '#e6dcc4', w = .7, depth = 3, rimLit = false } = {}) {
  const Q = outward(P), n = Q.length;
  flat(b, Q, y, hex, { bucket: GLASS });
  const nrm = i => { const a = Q[(i + n - 1) % n], c = Q[(i + 1) % n], dx = c[0] - a[0], dz = c[1] - a[1], l = hypot(dx, dz) || 1; return [dz / l, -dx / l]; };
  const O = Q.map((p, i) => { const m = nrm(i); return [p[0] + m[0] * w, p[1] + m[1] * w]; });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, [p, q, u, v] = [Q[i], Q[j], O[i], O[j]], h = y + rim;
    b.pushQuad(WALL, [p[0], y - .4, p[1]], [q[0], y - .4, q[1]], [q[0], h, q[1]], [p[0], h, p[1]], rimHex);
    b.pushQuad(rimLit ? LIT : WALL, [p[0], h, p[1]], [q[0], h, q[1]], [v[0], h, v[1]], [u[0], h, u[1]], rimHex);
    b.pushQuad(WALL, [v[0], y - depth, v[1]], [u[0], y - depth, u[1]], [u[0], h, u[1]], [v[0], h, v[1]], rimHex);
  }
}
// Hall with a tiled gable roof. The ridge runs along the longer side. open: a track or a channel runs through, so both ends stand open. at y, walls go down by skirt.
export function gabled(b, cx, cz, w, d, y, wallH, { rise = 2.2, turn = 0, wallHex = '#e2d6bf', roofHex = '#b5574a', over = .7, door = true, beam = '#6d4a36', skirt = 4, open = false } = {}) {
  const R = (x, z) => [cx + x * cos(turn) - z * sin(turn), cz + x * sin(turn) + z * cos(turn)], P = (x, h, z) => { const [a, c] = R(x, z); return [a, h, c]; };
  const x = w / 2, z = d / 2, e = y + wallH, X = x + over, Z = z + over, lift = rise / z * over;
  prism(b, [R(-x, -z), R(x, -z), R(x, z), R(-x, z)], y - skirt, open ? y : e, wallHex, { top: false });
  if (open) for (const s of [-1, 1]) {
    const q = [P(-x, y, s * z), P(x, y, s * z), P(x, e, s * z), P(-x, e, s * z)]; b.pushQuad(WALL, ...q, wallHex); b.pushQuad(WALL, ...q.reverse(), wallHex);
    for (const t of [-1, 1]) bar(b, P(s * x, y, t * z), P(s * x, e, t * z), .22, beam);
  }
  for (const s of [-1, 1]) {
    const tri = [P(s * x, e, -z), P(s * x, e, z), P(s * x, e + rise, 0)]; if (s > 0) tri.reverse(); b.pushTri(WALL, ...tri, wallHex);
    const roof = [P(-X, e - lift, s * Z), P(X, e - lift, s * Z), P(X, e + rise, 0), P(-X, e + rise, 0)]; if (s < 0) roof.reverse();
    b.pushQuad(WALL, ...roof, roofHex); b.pushQuad(WALL, ...roof.map(([a, h, c]) => [a, h - .16, c]).reverse(), beam);
    for (let i = 0, n = max(3, round(w / 1.6)); i <= n; i++) { const u = -X + 2 * X * i / n; bar(b, P(u, e - lift + .04, s * Z), P(u, e + rise + .04, 0), .06, roofHex); }
    bar(b, P(-X, e - lift - .06, s * Z), P(X, e - lift - .06, s * Z), .1, beam);
  }
  bar(b, P(-X, e + rise + .08, 0), P(X, e + rise + .08, 0), .14, beam, { caps: true });
  for (const s of [-1, 1]) for (let i = 0, n = max(1, floor(w / 3.4)); i < n; i++) {
    const u = -x + w * (i + .5) / n, q = (a, h) => P(u + a * s, h, s * (z + .05)), gate = door && s > 0 && i === floor(n / 2);
    const [hw, lo, hi] = gate ? [1.1, y + .05, y + 2.5] : [.75, y + 1, y + 2.4];
    if (hi > e - .1) continue;
    b.pushQuad(gate || b.rng() < .5 ? LIT : GLASS, q(-hw, lo), q(hw, lo), q(hw, hi), q(-hw, hi), gate ? '#8a6a48' : '#c9b98c');
    for (const t of [-hw, hw]) bar(b, q(t, lo), q(t, hi), .07, beam);
    bar(b, q(-hw - .1, hi), q(hw + .1, hi), .08, beam);
  }
}
export { WALL, GLASS, LIT, flat, prism, tube, lathe, rect };
// Steel tower with a floor and a tiled pyramid roof, the start of the water slides. y0 ground, y floor.
export function startTower(b, cx, cz, w, d, y0, y, { hex = '#8a7f72', roofHex = '#c08a78', deckHex = '#c9b99c', roofH = 3 } = {}) {
  const x = w / 2, z = d / 2, C = [[-x, -z], [x, -z], [x, z], [-x, z]], n = max(2, round((y - y0) / 5));
  for (const [a, c] of [...C, [0, -z], [0, z]]) bar(b, [cx + a, y0 - 4, cz + c], [cx + a, y + 3, cz + c], .24, hex);
  for (let k = 0; k < n; k++) for (let i = 0; i < 4; i++) {
    const p = C[i], q = C[(i + 1) % 4], h0 = y0 + (y - y0) * k / n, h1 = y0 + (y - y0) * (k + 1) / n, f = k % 2 ? [p, q] : [q, p];
    bar(b, [cx + f[0][0], h0, cz + f[0][1]], [cx + f[1][0], h1, cz + f[1][1]], .11, hex); bar(b, [cx + p[0], h1, cz + p[1]], [cx + q[0], h1, cz + q[1]], .16, hex);
  }
  // Stairs zigzag inside the frame.
  for (let k = 0; k < n * 2; k++) { const s = k % 2 ? 1 : -1, h0 = y0 + (y - y0) * k / n / 2, h1 = y0 + (y - y0) * (k + 1) / n / 2; bar(b, [cx - s * (x - 1.2), h0, cz + s * z * .35], [cx + s * (x - 1.2), h1, cz + s * z * .35], .7, deckHex, { r2: .1 }); }
  box(b, cx - x - .8, cx + x + .8, y - .3, y, cz - z - .8, cz + z + .8, deckHex);
  for (let i = 0; i < 4; i++) { const p = C[i], q = C[(i + 1) % 4]; bar(b, [cx + p[0], y + 1.1, cz + p[1]], [cx + q[0], y + 1.1, cz + q[1]], .06, '#e8e2d2'); }
  const E = C.map(([a, c]) => [cx + a * 1.22, y + 3, cz + c * 1.22]), top = [cx, y + 3 + roofH, cz];
  for (let i = 0; i < 4; i++) { const p = E[i], q = E[(i + 1) % 4]; b.pushTri(WALL, q, p, top, i % 2 ? roofHex : '#ab7766'); b.pushTri(WALL, p, q, [cx, y + 2.9 + roofH, cz], '#6b5346'); bar(b, [p[0], p[1] - .1, p[2]], [q[0], q[1] - .1, q[2]], .14, '#e9dfca'); }
  for (const s of [-1, 1]) bar(b, [cx + s * x * .5, y + 2.7, cz - z * .8], [cx + s * x * .5, y + 2.7, cz + z * .8], .1, '#ffe2a6', { bucket: LIT });
}
