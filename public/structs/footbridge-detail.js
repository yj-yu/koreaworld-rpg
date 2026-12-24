// Steel footbridges over streets: two plate girders with stiffeners, brackets and cross beams under a slab, open railings,
// round piers with bearings, stairs between stringers. road-structs.js decides where they stand and what can be walked on.
// Sizes follow common Seoul girder footbridges by eye. Every size and paint colour here is an estimate, not a survey of one bridge.
const { min, max, hypot, ceil, abs, round, floor, PI, cos, sin } = Math;
// Normals of upright faces lean up: the collider takes a tall face with a level normal for a wall (src/streamer.js _rb), and
// these thin parts must not be walls. The walls stay the plain ones that shells() keeps.
const LEAN = .48, LEVEL = .87;
const RAIL_H = 1.2, STAIR_H = 1.02;
// Paint of girders and stairs, then of railings, in linear light
const PAINTS = [[[.30, .315, .315], [.40, .42, .42]], [[.235, .30, .265], [.40, .425, .40]], [[.375, .345, .28], [.27, .28, .28]], [[.19, .245, .285], [.41, .43, .44]]];
const DARK = [.045, .046, .05], PLATE = [.30, .305, .31], CONC = [.42, .415, .39], EDGE = [.46, .455, .43], GRIP = [.10, .10, .10], WARN = [.55, .36, .035];

export const paintOf = ([x, z]) => PAINTS[abs(round(x * 7.3) + round(z * 3.1)) % PAINTS.length];

// The closed boxes the bridge used to be drawn as still stop people, cars and flyers. Same faces, never seen: a detail between 0
// and .5 with a wide u is a path beyond its frayed edge, which the road shader discards. The collider reads the first corner only,
// and calls it a wall when that is below zero. Pixels next to that corner are drawn, so it sits inside a kerb or a slab.
export function shells(B, high) {
  const V = [];
  const emit = c => {
    const m = c.map((p, i) => B.v(p[0], p[1], p[2], p[3], p[4], p[5], DARK, i ? .49 : -1e-6, 200, 200));
    B.q(m[0], m[1], m[2], m[3]);
  };
  return {
    v: (...a) => V.push(a) - 1,
    q(a, b, e, f) {
      const c = [V[a], V[b], V[e], V[f]];
      if (c.some(p => abs(p[4]) > .45)) return;
      if (hypot(c[0][0] - c[1][0], c[0][2] - c[1][2]) > .01) c.push(c.shift());
      if (max(abs(c[0][1] - c[1][1]), abs(c[2][1] - c[3][1])) < .44) return;
      const n = ceil(hypot(c[0][0] - c[3][0], c[0][2] - c[3][2]) / 5), at = (p, q, t) => p.map((v, k) => k < 6 ? v + (q[k] - v) * t : v);
      for (let k = 0; k < n; k++) {
        const s = [at(c[0], c[3], k / n), at(c[1], c[2], k / n), at(c[1], c[2], (k + 1) / n), at(c[0], c[3], (k + 1) / n)];
        if ((s[0][1] > s[1][1]) !== !!high) s.push(s.shift());
        emit(s);
      }
    },
  };
}

// Rows that matter: a straight run of any length is one span.
export function straight(P, Y, tol = .005) {
  const Q = [P[0]], H = [Y[0]], n = P.length - 1;
  for (let i = 0; i < n;) {
    let j = i + 1;
    for (; j < n; j++) {
      const a = P[i], b = P[j + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = hypot(dx, dz) || 1;
      let ok = true;
      for (let k = i + 1; k <= j && ok; k++) {
        const x = P[k][0] - a[0], z = P[k][1] - a[1], t = (x * dx + z * dz) / (L * L);
        ok = abs(x * dz - z * dx) / L < tol && abs(Y[i] + (Y[j + 1] - Y[i]) * t - Y[k]) < tol;
      }
      if (!ok) break;
    }
    Q.push(P[j]); H.push(Y[j]); i = j;
  }
  return [Q, H];
}

export function kit(B, { along, plen }) {
  // One strip per profile edge, tall faces leaning (see LEAN). det -1 is the plain structure finish.
  const skin = (P, Y, prof, col) => {
    const S = P.map((p, i) => { const a = P[i ? i - 1 : 0], b = P[i + 1 < P.length ? i + 1 : i], L = hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; });
    for (let e = 0; e + 1 < prof.length; e++) {
      const [oa, ya] = prof[e], [ob, yb] = prof[e + 1], L = hypot(ob - oa, yb - ya), up = (ob - oa) / L, side = -(yb - ya) / L;
      const ny = abs(up) < .3 ? LEAN : up, no = abs(up) < .3 ? side * LEVEL : side, k = .82 + .1 * up, c = col.map(v => v * k);
      let arc = 0;
      for (let i = 0; i < P.length; i++) {
        if (i) arc += hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
        const [nx, nz] = S[i], v = (o, y, u) => B.v(P[i][0] + nx * o, Y[i] + y, P[i][1] + nz * o, nx * no, ny, nz * no, c, -1, u, arc);
        const a = v(oa, ya, .4); v(ob, yb, .7);
        if (i) B.q(a - 2, a - 1, a + 1, a);
      }
    }
  };
  // Both sides at once: the profile of the right side, mirrored for the left
  const pair = (P, Y, prof, col) => { skin(P, Y, prof, col); skin(P, Y, prof.map(([o, y]) => [-o, y]).reverse(), col); };
  // Flat plate across the way at s, seen from both sides. pts: [offset, height], a fan from the first
  const plate = ([x, z, y, ux, uz], pts, sd, col) => {
    for (const f of [1, -1]) {
      const v = pts.map(([o, h]) => B.v(x - uz * o * sd, y + h, z + ux * o * sd, ux * f * LEVEL, LEAN, uz * f * LEVEL, col, -1, .5, 0));
      for (let i = 1; i + 1 < v.length; i++) B.t(v[0], v[i], v[i + 1]);
    }
  };
  // Upright tube of n sides
  const tube = (x, z, r, y0, y1, n, col, turn = 0) => {
    const P = []; for (let k = 0; k < n; k++) { const a = turn + 2 * PI * k / n; P.push([cos(a), sin(a)]); }
    const row = y => P.map(([a, b]) => B.v(x + a * r, y, z + b * r, a * LEVEL, LEAN, b * LEVEL, col, -1, .5, y - y0));
    const a = row(y0), b = row(y1);
    for (let k = 0; k < n; k++) { const m = (k + 1) % n; B.q(a[k], a[m], b[m], b[k]); }
  };
  const flat = (x, z, y, ux, uz, a, w, col, up = 1) => {
    const v = (s, o) => B.v(x + ux * s - uz * o, y, z + uz * s + ux * o, 0, up, 0, col, -1, .5, 0);
    B.q(v(-a, -w), v(a, -w), v(a, w), v(-a, w));
  };
  // Open railing on one side: posts, two rails, upright bars at 16 cm (18 cm on long decks), on stairs also a hand rail inside
  const railing = (P, Y, sd, o, h, col, foot, hand) => {
    const [Q, H] = straight(P, Y), L = plen(Q), S = (prof, c) => skin(Q, H, sd > 0 ? prof : prof.map(([a, y]) => [-a, y]).reverse(), c);
    S([[o - .03, h - .06], [o - .035, h], [o + .035, h], [o + .03, h - .06], [o - .03, h - .06]], col);
    S([[o - .015, foot], [o - .015, foot + .04]], col); S([[o + .015, foot + .04], [o + .015, foot]], col);
    if (hand) S([[o - .12, hand - .045], [o - .12, hand], [o - .075, hand], [o - .075, hand - .045]], PLATE);
    const m = max(1, round(L / (L > 50 ? 2.2 : 1.8))), n = max(1, round(L / m / (L > 50 ? .18 : .16)));
    for (let k = 0; k <= m; k++) {
      const s = .04 + (L - .08) * k / m, [x, z, y, ux, uz] = along(Q, H, s), X = x - uz * o * sd, Z = z + ux * o * sd;
      tube(X, Z, .042, y - .05, y + h - .03, 4, col, Math.atan2(uz, ux) + PI / 4);
      if (k < m) for (let i = 1; i < n; i++) {
        const [x, z, y, ux, uz] = along(Q, H, s + (L - .08) / m * i / n), X = x - uz * o * sd, Z = z + ux * o * sd;
        // One face a bar, turned outward and inward by turns: each side sees every other bar, for half the triangles
        const f = i % 2 ? 1 : -1, v = (a, b) => B.v(X + ux * a, y + b, Z + uz * a, -uz * f * LEVEL, LEAN, ux * f * LEVEL, col, -1, .5, 0);
        B.q(v(-.016, foot), v(.016, foot), v(.016, h - .05), v(-.016, h - .05));
      }
    }
  };
  return { skin, pair, plate, tube, flat, railing };
}

// Slab, girders, joints. Everything stays inside the old box: 1 m deep, full width.
export function deck(B, K, P, Y, hw, col, { along, plen }) {
  const [Q, H] = straight(P, Y), L = plen(Q), web = hw - .5;
  K.pair(Q, H, [[hw + .01, .1], [hw + .01, -.24], [web, -.24]], EDGE);
  K.pair(Q, H, [[hw - .13, 0], [hw - .13, .1], [hw + .01, .1]], EDGE);
  K.skin(Q, H, [[web, -.24], [-web, -.24]], EDGE);
  K.pair(Q, H, [[web - .15, -.94], [web - .15, -1], [web + .15, -1], [web + .15, -.94]].reverse(), col);
  K.pair(Q, H, [[web + .15, -.94], [web, -.94], [web, -.24]].reverse(), col);
  K.pair(Q, H, [[web - .012, -.24], [web - .012, -1]].reverse(), col);
  const n = max(2, round(L / (L > 50 ? 2.4 : 1.8))), bracket = [[0, -.94], [.1, -.94], [.1, -.62], [.44, -.36], [.44, -.24], [0, -.24]].map(([o, h]) => [web + o, h]), rib = col.map(v => v * .92);
  for (let k = 0; k <= n; k++) {
    const at = along(Q, H, .12 + (L - .24) * k / n);
    for (const sd of [1, -1]) K.plate(at, bracket, sd, rib);
    if (k % 2 || k === n) K.plate(at, [[-web, -.44], [web, -.44], [web, -.24], [-web, -.24]], 1, rib);
  }
  for (const s of [.22, L - .22]) {
    const [x, z, y, ux, uz] = along(Q, H, s);
    K.flat(x, z, y + .012, ux, uz, .16, hw - .14, PLATE); K.flat(x, z, y + .02, ux, uz, .025, hw - .14, DARK);
  }
}

// Pier under the deck at [x, z, y, ux, uz]: tapered cross head on round columns, bearings under the girders, a drain down one side
export function pier(B, K, [x, z, y, ux, uz], g, hw, cols, paint, prism, drain) {
  const web = hw - .5, W = cols.length > 1 ? hw - .1 : hw - .3, b = cols.length > 1 ? hw - .1 : .45;
  prism(B, x, z, ux, uz, y - 1.45, [[-W, .38], [-W, .2], [-b, 0], [b, 0], [W, .2], [W, .38]].reverse(), .6, paint);
  for (const o of [-web, web]) K.tube(x - uz * o, z + ux * o, .17, y - 1.08, y - .99, 4, DARK, Math.atan2(uz, ux) + PI / 4);
  for (const o of cols) {
    const X = x - uz * o, Z = z + ux * o;
    K.tube(X, Z, .26, g + .22, y - 1.4, 10, paint);
    K.tube(X, Z, .37, g + .22, g + .27, 8, paint.map(v => v * .8)); K.tube(X, Z, .46, g - .3, g + .22, 8, CONC);
    for (const [r, h, c] of [[.37, .27, paint], [.46, .22, CONC]]) {
      const v = []; for (let k = 0; k < 8; k++) v.push(B.v(X + cos(k * PI / 4) * r, g + h, Z + sin(k * PI / 4) * r, 0, 1, 0, c, -1, .5, 0));
      for (let k = 1; k < 7; k++) B.t(v[0], v[k], v[k + 1]);
    }
  }
  if (drain) { const o = cols[0], X = x - uz * o + ux * .34, Z = z + ux * o + uz * .34; K.tube(X, Z, .055, g + .05, y - .25, 6, PLATE.map(v => v * .7)); }
}

// One flight down the line P: treads and risers between two stringers with a closed soffit
export function flight(B, K, P, Y, w, ht, col, { along, plen }, treads) {
  const hw = w / 2, [Q, H] = straight(P, Y), L = plen(P), tw = hw - .05;
  K.pair(Q, H, [[hw, .14], [hw, -.44], [hw - .14, -.44]], col);
  K.pair(Q, H, [[hw - .05, -.1], [hw - .05, .14], [hw, .14]], col);
  K.skin(Q, H, [[hw - .02, -.34], [.02 - hw, -.34]], col.map(v => v * .92));
  if (treads) {
    const up = [];
    for (let s = .15; s < L; s += .3) { const a = along(P, Y, s); if (a[2] - ht(a[0], a[1]) > .1) up.push([s, a]); }
    up.forEach(([s, [x, z, y, ux, uz]], i) => {
      const nx = -uz, nz = ux, next = up[i + 1]?.[1][2] ?? y - .2, end = i < 1 || i > up.length - 2;
      const v = (d, o, h, r) => B.v(x + ux * d + nx * o, y + h, z + uz * d + nz * o, r ? ux * LEVEL : 0, r ? LEAN : 1, r ? uz * LEVEL : 0, r ? CONC.map(c => c * .8) : r === 0 ? end ? WARN : GRIP : CONC, -1, .5, 0);
      B.q(v(-.16, -tw, .02), v(.1, -tw, .02), v(.1, tw, .02), v(-.16, tw, .02));
      B.q(v(.1, -tw, .02, 0), v(.15, -tw, .02, 0), v(.15, tw, .02, 0), v(.1, tw, .02, 0));
      B.q(v(.15, -tw, next - y - .02, 1), v(.15, tw, next - y - .02, 1), v(.15, tw, .02, 1), v(.15, -tw, .02, 1));
    });
  }
}
// Post under the middle of a flight, with a beam across from stringer to stringer
export function stairPost(B, K, at, g, hw, paint) {
  const [x, z, y] = at;
  K.plate(at, [[.12 - hw, -.62], [hw - .12, -.62], [hw - .12, -.4], [.12 - hw, -.4]], 1, paint);
  K.tube(x, z, .2, g + .15, y - .4, 10, paint); K.tube(x, z, .34, g - .3, g + .15, 8, CONC);
  const v = []; for (let k = 0; k < 8; k++) v.push(B.v(x + cos(k * PI / 4) * .34, g + .15, z + sin(k * PI / 4) * .34, 0, 1, 0, CONC, -1, .5, 0));
  for (let k = 1; k < 7; k++) B.t(v[0], v[k], v[k + 1]);
}
export { RAIL_H, STAIR_H };
