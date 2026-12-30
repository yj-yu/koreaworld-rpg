// What only one beach of the east coast has: the sea walk and the pine wood of Sokcho, the jet ski pontoon of Naksan, the flags and the row
//   of pines of Jukdo, the plank bridge and the painted promenade of Maengbang, the reef of rock off Anmok, the floating walk, sea pools and slide
//   of Gyeongpo. Each is one site-kit.js place, fetched near its beach (east-places.js).
//   Outlines were read by eye from satellite pictures (Esri World Imagery, looked at only) to about 2 m; places are metres east and north of a point.
//   Gyeongpo's 150 m walk to Oribawi, its three pools and the slide: the city's notice of June 2026, their places, sizes and colours are estimates.
//   Estimates everywhere: heights, colours, sizes of small parts, single trees and rocks. The ground is always the live one.
import { rnd, walk, X, Z } from './site-kit.js';
import { stand } from '../nature/lake-woods.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { min, max, hypot, atan2, sin, cos, PI, round, ceil, abs } = Math;

/** Bathing seasons as the cities announced them for 2026, month and day. __beachOpen (true or false) forces one for a look */
export const SEASON = { gyeongpo: ['07-04', '08-23'], naksan: ['07-10', '08-23'] };
export const isOpen = (id, now = Date.now()) => { const d = new Date(now + 324e5).toISOString().slice(5, 10); return globalThis.__beachOpen ?? (d >= SEASON[id][0] && d <= SEASON[id][1]); };

/** Metres east and north of a point to game metres */
export const from = (lat, lon) => (e, n) => [X(lon) + e * .9975, Z(lat) - n];
const pip = (P, a, b) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > b) !== (P[j + 1] > b) && a < (P[j] - P[i]) * (b - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
// 1 when the houses are there, 2 when the streets are: a place is made again once they have come
const known = (x, z, r) => ({ streamer }) => (streamer.collider?.byChunk?.size ? 1 : 0) + ((streamer.roadSegsAround?.(x, z, r, 4) || []).length ? 2 : 0);

/** Pines on an outline, about `gap` metres apart, clear of houses and streets. Listed in K.pines, planted by plant() */
function* pines(K, { ground, streamer }, ring, { gap = 6.5, h = [8, 12], miss = .06 } = {}) {
  const P = ring.flat(), xs = ring.map(p => p[0]), zs = ring.map(p => p[1]), x0 = min(...xs), x1 = max(...xs), z0 = min(...zs), z1 = max(...zs), out = K.pines ||= [], H = [], S = new Set();
  for (const l of streamer.collider?.byChunk?.values?.() || []) for (const b of l) if (b.pts?.length > 5 && b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1) H.push(b.pts);
  for (let x = x0; x <= x1 + 60; x += 60) for (let z = z0; z <= z1 + 60; z += 60) for (const q of streamer.roadSegsAround?.(x, z, 45, 8) || []) S.add(q);
  yield;
  const clear = (x, z) => ![...S].some(q => { const u = q.bx - q.ax, v = q.bz - q.az, t = max(0, min(1, ((x - q.ax) * u + (z - q.az) * v) / (u * u + v * v || 1))); return hypot(x - q.ax - u * t, z - q.az - v * t) < q.w / 2 + 1.1; })
    && !H.some(p => [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]].some(([a, b]) => pip(p, x + a, z + b)));
  for (let i = Math.floor(x0 / gap); i * gap < x1; i++) { if (i % 6 === 0) yield; for (let j = Math.floor(z0 / gap); j * gap < z1; j++) {
    const x = (i + .5 + (rnd(i, j) - .5) * .75) * gap, z = (j + .5 + (rnd(j, i + 7) - .5) * .75) * gap;
    if (rnd(i + 3, j + 5) < miss || !pip(P, x, z) || !clear(x, z)) continue;
    const y = ground(x, z); if (y > .7) out.push([x, y - .05, z, h[0] + (h[1] - h[0]) * rnd(i * 3, j)]);
  } }
}
/** Floor of a walk, four corners. A roof of site-kit.js only carries people a metre above the ground, these walks lie lower over shallow water */
const floor = (K, pts, top, thick) => (K.floors ||= []).push({ pts, top, low: top - thick });
function lay(mesh, THREE, mat, K) {
  const S = K.floors?.length && solidsOf(); if (!S) return;
  const x = mesh.position.x, z = mesh.position.z, b = S.add(K.floors.map(f => { const pts = f.pts.map(q => [q[0] - x, q[1] - z]), area = pts.reduce((t, q, i) => { const o = pts.at(i - 1); return t + o[0] * q[1] - q[0] * o[1]; }, 0); return { ...f, pts: area < 0 ? pts.reverse() : pts }; })); S.move(b, x, 0, z, 0, 1);
  mesh.addEventListener?.('removed', () => S.remove(b));
}
const ready = (...a) => { plant(...a); lay(...a); };
/** Into the shared pool of trees, and out of it again when the place is given back */
function plant(mesh, THREE, mat, K) {
  const st = globalThis.__game?.streamer; if (!st?.addTrees || !K.pines?.length) return;
  const cells = new Map(); for (const t of K.pines) { const k = Math.floor(t[0] / 60) + ',' + Math.floor(t[2] / 60); cells.has(k) ? cells.get(k).push(t) : cells.set(k, [t]); }
  const free = [...cells.values()].map(L => { const s = stand(L); return st.addTrees('pine', s.m, s.ball, 26); });
  mesh.addEventListener?.('removed', () => { for (const f of free.splice(0)) f(); });
}
/** Thin paint or paving that follows the ground, in squares of about `step` metres. poly: convex, game metres */
function carpet(K, ground, a, b, c, d, step, col, lift = .07) {
  const n = max(1, ceil(hypot(b[0] - a[0], b[1] - a[1]) / step)), m = max(1, ceil(hypot(d[0] - a[0], d[1] - a[1]) / step));
  const at = (i, j) => { const u = i / n, v = j / m, x = (a[0] * (1 - u) + b[0] * u) * (1 - v) + (d[0] * (1 - u) + c[0] * u) * v, z = (a[1] * (1 - u) + b[1] * u) * (1 - v) + (d[1] * (1 - u) + c[1] * u) * v; return [x, ground(x, z) + lift, z]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)], up = (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) - (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) < 0; K.quad(...(up ? q : q.reverse()), typeof col === 'function' ? col(i, j) : col, 0, [0, 1, 0]); }
}
/** The first point of a line moved back, at most `far` metres, to where the ground is `y` high: a walk has to start on the sand */
function footing(ground, [a, b, ...rest], y, far = 16) {
  const l = hypot(a[0] - b[0], a[1] - b[1]), u = (a[0] - b[0]) / l, v = (a[1] - b[1]) / l;
  for (let s = 0; s <= far; s += .5) { const q = [a[0] + u * s, a[1] + v * s]; if (ground(...q) >= y) return [q, b, ...rest]; }
  return [a, b, ...rest];
}
/** A walk on its own structure along a line. top(s): height, w: width. paint(s, side): colour of the left and right part. */
function deck(K, line, w, top, { step = 3, depth = 1.2, paint, side = 0xb7b2a7, rail = 0, post = 1 } = {}) {
  const R = walk(line, step), last = line.at(-1), e = R.at(-1); if (hypot(last[0] - e[0], last[1] - e[1]) > .3) R.push([...last, e[2], e[3], e[4] + hypot(last[0] - e[0], last[1] - e[1])]);
  const N = R.map((r, i) => { const a = R[max(0, i - 1)], b = R[min(R.length - 1, i + 1)], u = b[0] - a[0], v = b[1] - a[1], l = hypot(u, v) || 1; return [-v / l, u / l]; });
  const p = (i, o, y) => [R[i][0] + N[i][0] * o, y, R[i][1] + N[i][1] * o], Y = R.map(r => top(r[4], r[0], r[1])), h = w / 2;
  for (let i = 1; i < R.length; i++) {
    const a = i - 1, y0 = Y[a], y1 = Y[i], s = (R[a][4] + R[i][4]) / 2, up = [0, 1, 0];
    const edge = t => -h + w * t, from = paint(R[a][4]), to = paint(R[i][4]), same = from.length === to.length; let l0 = 0, l1 = 0; // edges of the colours run through where both ends have as many
    (same ? from : paint(s)).forEach(([t, c], k) => { const t0 = l0, t1 = l1; l0 = t; l1 = same ? to[k][0] : t; K.tone(.95 + .1 * rnd(i, k * 3), () => K.quad(p(a, edge(t0), y0), p(a, edge(l0), y0), p(i, edge(l1), y1), p(i, edge(t1), y1), c, 0, up)); });
    K.quad(p(a, h, y0), p(a, h, y0 - depth), p(i, h, y1 - depth), p(i, h, y1), side); K.quad(p(i, -h, y1), p(i, -h, y1 - depth), p(a, -h, y0 - depth), p(a, -h, y0), side);
    floor(K, [p(a, -h, 0), p(a, h, 0), p(i, h, 0), p(i, -h, 0)].map(q => [q[0], q[2]]), max(y0, y1), depth);
    if (rail) for (const o of [-h + .15, h - .15]) K.near(() => {
      for (const k of [.55, 1.08]) { const at = (i, c, y) => p(i, o + c * .025, (i === a ? y0 : y1) + k + y); // both faces of a flat rail, 5 cm apart
        K.quad(at(a, 1, -.035), at(i, 1, -.035), at(i, 1, .035), at(a, 1, .035), rail, 0, [0, 1, 0]); K.quad(at(a, -1, .035), at(i, -1, .035), at(i, -1, -.035), at(a, -1, -.035), rail, 0, [0, 1, 0]); }
      if (i % post === 0) { const q = p(i, o, y1); K.box(q[0], q[1], q[2], .07, 1.1, .07, rail, { skip: 'bt' }); }
    });
  }
  for (const i of [0, R.length - 1]) { const q = [p(i, -h, Y[i]), p(i, h, Y[i]), p(i, h, Y[i] - depth), p(i, -h, Y[i] - depth)]; K.quad(...(i ? q : q.reverse()), side); }
  return { R, N, Y, p };
}
const boulder = (K, x, y, z, r, k) => K.rock(x, y, z, r, [0x969082, 0x868072, 0xa39c8c, 0x77726a][k % 4], { h: .82, n: 5, m: 3, seed: k % 97 });

// ---------------------------------------------------------------- Sokcho
const S = from(38.19195, 128.6042), SB = from(38.1955, 128.599), sb = (px, py) => SB(px * .938, -py * .938);
export const sokcho = {
  id: 'beach-sokcho-walk', x: S(-10, -150)[0], z: S(-10, -150)[1], show: 900, near: 420, sign: known(...S(-90, -120), 120), shadow: false,
  probes: [S(-80, -18), S(-45, 14), S(60, 82), S(75, 80), S(-60, -160), sb(480, 760), sb(590, 910)],
  after: ready,
  *build(K, ctx) {
    const { ground } = ctx, SALMON = 0xbb7f60, PALE = 0xc79276, BLUE = 0x3c86b4, FOAM = 0xe6eff2, H = 2.9;
    // ramp from the sand, the long deck, the bar across its head
    const line = [S(-87, -23), S(-60, 2), S(-45, 16), S(-14, 41), S(66, 85)], len = walk(line, 1).length, foot = ground(...line[0]) + .1;
    const top = (s, x, z) => max(foot + (H - foot) * min(1, s / 62), ground(x, z) + .22);
    // a painted wave runs along the northern edge of the deck and over both arms of the head
    const wave = (s, f) => .34 + .1 * sin(s * .21 + f) + .06 * sin(s * .53);
    deck(K, line, 7.6, top, { rail: 0xdfe3e4, depth: 3.4, paint: s => s < 66 || s > len - 34 ? [[.5, SALMON], [1, PALE]] : [[wave(s, 0), BLUE], [wave(s, 0) + .07, FOAM], [1, SALMON]] });
    yield;
    const bar = [S(51, 128), S(92, 45)];
    deck(K, bar, 12, () => H + .02, { rail: 0xdfe3e4, depth: 4.2, paint: s => abs(s - 44) < 8 ? [[1, SALMON]] : s < 44 ? [[.3, SALMON], [.36, FOAM], [.36 + wave(s, 1), BLUE], [1, SALMON]] : [[wave(s, 2), SALMON], [wave(s, 2) + .06, FOAM], [1, BLUE]] });
    yield;
    // rock armour round the head, lower towards the water, and along the foot of the deck
    const [ax, az] = bar[0], [bx, bz] = bar[1], L = hypot(bx - ax, bz - az), u = (bx - ax) / L, v = (bz - az) / L; let k = 0;
    const gate = walk(line, 2);
    for (const [r, y, w] of [[8.4, 1.5, 1.9], [11.4, 1.0, 2.1], [14.6, .45, 2.1], [17.8, -.15, 2.2]]) {
      const round2 = 2 * L + 2 * PI * r;
      for (let s = 0; s < round2; s += w * 1.85) {
        k++; let x, z; if (s < L) { x = ax + u * s - v * r; z = az + v * s + u * r; } else if (s < L + PI * r) { const a = (s - L) / r; x = bx - v * r * cos(a) + u * r * sin(a); z = bz + u * r * cos(a) + v * r * sin(a); } else if (s < 2 * L + PI * r) { const t = s - L - PI * r; x = bx - u * t + v * r; z = bz - v * t - u * r; } else { const a = (s - 2 * L - PI * r) / r; x = ax + v * r * cos(a) - u * r * sin(a); z = az - u * r * cos(a) - v * r * sin(a); }
        x += (rnd(k, 1) - .5) * 1.6; z += (rnd(k, 2) - .5) * 1.6; if (gate.some(q => hypot(q[0] - x, q[1] - z) < 5.6)) continue;
        boulder(K, x, y - .3 + rnd(k, 3) * .7, z, w * (.8 + .45 * rnd(k, 4)), k);
      }
      yield;
    }
    for (const q of walk(line, 3.4)) if (q[4] > 48) for (const o of [-1, 1]) { k++; if (q[4] > 118 && rnd(k, 9) < .75) continue; boulder(K, q[0] - q[3] * o * 5.3 + rnd(k, 5) - .5, -.1 + .5 * rnd(k, 6), q[1] + q[2] * o * 5.3 + rnd(k, 7) - .5, 1.1 + .6 * rnd(k, 8), k); }
    // lamp posts on the landward edge, a dark spiral of steel half way
    for (const q of walk(line, 24)) if (q[4] > 60) K.at(q[0] + q[3] * 3.4, top(q[4], q[0], q[1]), q[1] - q[2] * 3.4, atan2(q[2], q[3]), () => { K.box(0, 0, 0, .14, 4.4, .14, 0xe9ebec); K.box(.0, 4.4, .35, .22, .1, .9, 0xfff1d2, { g: 1, skip: '' }); });
    { const [x, z] = S(35, 70); K.at(x, H + .05, z, .5, () => { const P = []; for (let i = 0; i <= 22; i++) { const a = i / 22 * PI * 3.2, r = 1.5 - i * .05; P.push([cos(a) * r, .1 + i * .13, sin(a) * r]); } K.tube(P, t => .13 - t * .06, 0x4b5258, { n: 5 }); K.block(0, 0, 2.6, 2.6, 2.2); }); }
    yield;
    // the pine wood behind the sand
    yield* pines(K, ctx, [[345, 605], [405, 604], [434, 630], [452, 668], [484, 694], [502, 712], [530, 772], [560, 812], [582, 852], [603, 884], [616, 925], [637, 985], [603, 958], [560, 916], [528, 868], [498, 818], [450, 768], [418, 722], [383, 676]].map(p => sb(...p)), { gap: 7.6, h: [9, 13.5] });
  },
};

// ---------------------------------------------------------------- Naksan
const N1 = from(38.1185, 128.6328);
function jetski(K, col) {
  K.box(0, 0, 0, 1.05, .34, 2.9, 0xf0efe9, { top: .86 }); K.box(0, .3, .85, .8, .34, 1.1, col, { top: .6 }); K.box(0, .32, -.45, .46, .38, 1.5, 0x2c2f33, { top: .85 }); K.box(0, .62, .62, .8, .07, .07, 0x33373b, { skip: '' });
}
export const naksan = {
  id: 'beach-naksan-pontoon', x: N1(60, -40)[0], z: N1(60, -40)[1], show: 800, near: 380, shadow: false,
  sign: c => known(...N1(-60, 0), 90)(c) + (isOpen('naksan') ? 4 : 0),
  probes: [N1(84, -12), N1(76, -16), N1(72, -18.5), N1(60, 0), N1(-50, 35), N1(8, -60)],
  after: ready,
  *build(K, ctx) {
    // Only in the bathing season: a floating walk for the water sports, jet skis tied up on both sides
    if (isOpen('naksan')) {
      const y = .5, line = footing(ctx.ground, [N1(76, -16), N1(122, 12)], y - .12), PINK = 0xd59a8c, C = [0xd2452f, 0x2f6fb5, 0xe2b32d, 0x2f9a86];
      deck(K, line, 3.6, (s, x, z) => max(y, ground0(ctx, x, z) + .12), { step: 2, depth: .55, side: 0x8c9296, paint: s => s < 3 ? [[1, 0xe2c23a]] : [[.5, PINK], [1, 0xcd9184]] });
      let k = 0; for (const q of walk(line, 6)) if (q[4] > 16) for (const o of [-1, 1]) { if (rnd(++k, 3) < .25) continue; K.at(q[0] - q[3] * o * 3.6, .12, q[1] + q[2] * o * 3.6, atan2(q[2], q[3]) + (o > 0 ? .5 : -.5), () => jetski(K, C[k % 4])); }
      for (const q of walk(line, 7)) if (q[4] > 4) for (const o of [-1.6, 1.6]) K.box(q[0] - q[3] * o, y, q[1] + q[2] * o, .16, .5, .16, 0xe9ebec);
      const [bx, bz] = N1(66, -22); K.at(bx, ctx.ground(bx, bz) - .02, bz, .55, () => { for (const [a, b] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) K.box(a, 0, b, .06, 2.1, .06, 0xd6d9da, { skip: 'bt' }); K.box(0, 2.1, 0, 3.1, .9, 3.1, 0x2f6fb5, { top: .08, skip: '' }); K.box(0, 0, .9, 2, .75, .6, 0xf2f1ec); });
      for (let i = 0; i < 9; i++) { const [x, z] = N1(58 + i * 1.1, -27 - i * .8); K.at(x, ctx.ground(x, z), z, 0, () => K.box(0, 0, 0, .42, .5 + .1 * (i % 2), .3, [0xe2662c, 0xd9d34a][i % 2], { top: .8 })); } // life vests on the sand
    }
    yield;
    // the narrow row of pines between the beach road and the sand
    const mid = [[-92, 118], [-80, 90], [-66, 66], [-54, 40], [-40, 14], [-24, -10], [-8, -36], [6, -60], [24, -82]], side = d => mid.map(([e, n]) => N1(e + d * .89, n + d * .45));
    yield* pines(K, ctx, [...side(-6), ...side(6).reverse()], { gap: 5.4, h: [5.5, 9] });
    // the gap in the wood farther south, where the map has bare ground
    const N2 = from(38.1150, 128.6352); yield* pines(K, ctx, [[-70, 142], [-46, 150], [-10, 92], [-6, 70], [20, 40], [58, -6], [100, -56], [84, -70], [40, -20], [-10, 30], [-40, 62]].map(p => N2(...p)), { gap: 8.4, h: [7, 11], miss: .2 });
    if (!K.lists.far.I.length) K.box(...[X(128.6328), -60, Z(38.1185)], .1, .1, .1, 0x888888); // a mesh is needed to hold the trees
  },
};
const ground0 = (ctx, x, z) => { const y = ctx.ground(x, z); return y > .05 ? y : -9; };

// ---------------------------------------------------------------- Jukdo
const J = from(37.9740, 128.7598);
export const jukdo = {
  id: 'beach-jukdo-surf', x: J(0, 40)[0], z: J(0, 40)[1], show: 760, near: 330, sign: known(...J(-30, -60), 90), shadow: false,
  probes: [J(-15, 40), J(-5, -30), J(10, -80), J(0, 130)],
  after: ready,
  *build(K, ctx) {
    const { ground } = ctx, put = (e, n, yaw, f) => { const [x, z] = J(e, n), y = ground(x, z); if (y > .5) K.at(x, y - .03, z, yaw, f); };
    // three flags on the way to the water. Racks and lesson boards belong to the general beach furniture, not here
    for (const [e, n, c] of [[6, 74, 0xd9483b], [22, -6, 0x2f8f9c], [33, -62, 0xe3b23a]]) put(e, n, .6, () => { K.tube([[0, 0, 0], [0, 2.6, 0], [.12, 3.5, 0], [.5, 4.1, 0]], .03, 0xe2e4e4, { n: 4 }); K.quad([.02, 1.1, 0], [.62, 1.3, .05], [.78, 3.6, .05], [.1, 3.4, 0], c); K.quad([.1, 3.4, 0], [.78, 3.6, .05], [.62, 1.3, .05], [.02, 1.1, 0], c); });
    yield;
    // the row of pines along the lane behind the beach
    const row = [[-46, 158], [-40, 122], [-34, 92], [-22, 52], [-15, 18], [-9, -14], [-2, -44], [6, -76], [14, -98]], side = d => row.map(([e, n]) => J(e + d, n));
    yield* pines(K, ctx, [...side(-6), ...side(3).reverse()], { gap: 4.8, h: [6, 9.5] });
  },
};
// ---------------------------------------------------------------- Maengbang
const M = from(37.3893, 129.2331), MB = from(37.3872, 129.2367);
function ringSeat(K, r) { // low round wall with a seat, a post and a thin round roof
  K.lathe(0, 0, [[r, -.3], [r, .62], [r - .42, .62], [r - .42, .42], [r - .9, .42], [r - .9, .02]], 0xe6e4dc, { n: 20 }); K.lathe(0, 0, [[.14, 0], [.12, 3.1]], 0xd9dcdc, { n: 8 });
  K.lathe(0, 0, [[r * .62, 2.95], [r * .64, 3.06], [.2, 3.5], [0, 3.52]], 0xf1f1ec, { n: 16 }); K.lathe(0, 0, [[0, 2.96], [r * .62, 2.95]], 0xcfd2cf, { n: 16 });
}
export const maengbang = {
  id: 'beach-maengbang-front', x: M(90, 20)[0], z: M(90, 20)[1], show: 820, near: 420, shadow: false,
  sign: known(...M(0, 10), 90), after: ready, probes: [M(-120, 85), M(20, 10), M(100, -40), MB(30, 102), MB(72, 104)],
  *build(K, ctx) {
    const { ground } = ctx, GREEN = 0x9fc7b0, G2 = 0x94bda6, SAND = 0xd9c9a4, soft = (i, j) => rnd(i, j) < .12 ? SAND : (i + j) % 2 ? GREEN : G2;
    // squares painted pale green on both sides of the shore lane
    for (const q of [[[-150, 116], [-112, 96], [-104, 74], [-150, 90]], [[-2, 26], [44, 0], [30, -18], [-4, 0]], [[88, -28], [150, -66], [142, -78], [80, -40]]]) { carpet(K, ground, ...q.map(p => M(...p)), 3, soft, .05); yield; }
    for (const [e, n, r] of [[-113, 80, 4.4], [38, -18, 4.1]]) { const [x, z] = M(e, n); K.at(x, ground(x, z), z, 0, () => { ringSeat(K, r); for (let i = 0; i < 10; i++) { const a = i / 10 * 2 * PI; K.at(cos(a) * (r - .4), 0, sin(a) * (r - .4), -a, () => K.block(0, 0, .9, r * .56, .44)); } }); }
    yield;
    // the plank bridge over the mouth of the stream to Deokbongsan: one line of planks on short posts, no rail
    const y = 1.05, line = footing(ground, footing(ground, [MB(26, 102), MB(48, 103.5), MB(75, 105)], y - .05).reverse(), y - .05).reverse(), R = walk(line, .32), n = R.length;
    // level just over the water, planks laid on the sand where that is higher
    const at = s => { const q = R[min(n - 1, round(s / .32))]; return ground(q[0], q[1]); }, h = s => max(y, at(s), (at(s - 1.3 < 0 ? 0 : s - 1.3) + at(s + 1.3)) / 2) + .12;
    for (const q of R) { const g = h(q[4]); K.at(q[0], g - .07, q[1], atan2(q[2], q[3]), () => K.tone(.85 + .3 * rnd(q[4], 1), () => K.box(0, 0, 0, 1.15 + .08 * rnd(q[4], 2), .07, .27, 0xa58a66, { skip: '' }))); }
    for (const q of walk(line, 3.2)) { const g = h(q[4]); for (const o of [-.5, .5]) { const x = q[0] - q[3] * o, z = q[1] + q[2] * o; K.box(x, min(ground(x, z), -.2) - .4, z, .15, g - .07 - min(ground(x, z), -.2) + .4, .15, 0x6e5a43, { skip: 'bt' }); } }
    const E = walk(line, 1.6); for (let i = 1; i < E.length; i++) { const p = E[i - 1], q = E[i], u = q[3] * .57, v = q[2] * .57; floor(K, [[p[0] - u, p[1] + v], [q[0] - u, q[1] + v], [q[0] + u, q[1] - v], [p[0] + u, p[1] - v]], max(h(p[4]), h(q[4])), .2); }
  },
};

// ---------------------------------------------------------------- Anmok
const A = from(37.7790, 128.9430), am = (px, py) => A(px * .944, -py * .944);
export const anmok = {
  id: 'beach-anmok-reef', x: am(430, 640)[0], z: am(430, 640)[1], show: 760, near: 420, shadow: false,
  sign: known(...am(380, 720), 90), probes: [am(260, 600), am(380, 700), am(520, 850), am(200, 540)],
  after: ready,
  *build(K, ctx) {
    // the breakwater off the beach: its crest lies at the water, waves break on it
    const line = [[372, 508], [430, 566], [500, 622], [560, 668], [645, 760]].map(p => am(...p)); let k = 0;
    for (const q of walk(line, 3)) for (const o of [-3.4, 0, 3.4]) { k++; const r = 1.5 + rnd(k, 1) * 1.1; K.rock(q[0] - q[3] * o + (rnd(k, 2) - .5) * 2, -.95 + rnd(k, 3) * .75 - abs(o) * .1, q[1] + q[2] * o + (rnd(k, 4) - .5) * 2, r, [0x5c5a50, 0x6b685d, 0x504f47][k % 3], { h: .75, n: 5, m: 3, seed: k % 89 }); }
    yield;
    yield* pines(K, ctx, [[95, 470], [130, 500], [168, 545], [212, 580], [262, 625], [250, 640], [205, 600], [160, 562], [120, 518], [86, 486]].map(p => am(...p)), { gap: 5.2, h: [6, 10] });
    yield* pines(K, ctx, [[600, 905], [640, 905], [644, 945], [604, 950]].map(p => am(...p)), { gap: 5.6, h: [6, 9.5] });
  },
};

// ---------------------------------------------------------------- Gyeongpo
const G = from(37.8060, 128.9073);
export const gyeongpo = {
  id: 'beach-gyeongpo-summer', x: G(130, 30)[0], z: G(130, 30)[1], show: 900, near: 460, shadow: false,
  sign: () => (isOpen('gyeongpo') ? 4 : 0), after: ready, probes: [G(80, -60), G(60, -40), G(100, -90), G(145, -52), G(143, -56), G(148, -47)],
  *build(K, ctx) {
    if (!isOpen('gyeongpo')) { K.box(X(128.9073), -60, Z(37.8060), .1, .1, .1, 0x888888); return; }
    const { ground } = ctx, C = [0x2a6ea6, 0xd8b43c, 0xd06c30, 0x2f8d84];
    // the floating walk from the sand towards Oribawi, blocks in bands of colour, a platform at its end
    const rock = [X(128.91023), Z(37.80739)], shore = [X(128.90895), Z(37.80553)], L = hypot(rock[0] - shore[0], rock[1] - shore[1]), u = (rock[0] - shore[0]) / L, v = (rock[1] - shore[1]) / L, p = (s, o = 0) => [shore[0] + u * s - v * o, shore[1] + v * s + u * o], y = .55;
    const lift = (s, x, z) => max(y, ground0(ctx, x, z) + .1);
    deck(K, footing(ground, [p(-6), p(144)], y - .12), 3, lift, { step: 2, depth: .5, side: 0x3d6f97, rail: 0xf0f0ea, post: 1, paint: s => [[1, C[(s / 14 | 0) % 4]]] });
    yield;
    deck(K, [p(144), p(156)], 12, () => y + .03, { step: 2, depth: .55, side: 0x3d6f97, paint: s => [[.5, 0x4a93c9], [1, 0x5aa3d6]] });
    { const [x, z] = p(152, 2); K.at(x, y, z, atan2(u, v), () => { K.box(0, 0, 0, 3, 1.8, 3, 0xe9ebec); K.box(0, 1.8, 0, 3, .06, 3, 0xef7f3a); for (let i = 0; i < 6; i++) { K.box(0, 0, -1.5 - (5 - i) * .3 - .15, 1.1, .3 * (i + 1), .3, 0xcfd3d4); K.solid([[-.55, -1.8 - (5 - i) * .3], [.55, -1.8 - (5 - i) * .3], [.55, -1.5 - (5 - i) * .3], [-.55, -1.5 - (5 - i) * .3]], .3 * (i + 1), true); } K.solid([[-1.5, -1.5], [1.5, -1.5], [1.5, 1.5], [-1.5, 1.5]], 1.86, true); for (const s of [-1.45, 1.45]) { K.box(s, 1.86, 0, .06, 1, .06, 0xf0f0ea); K.box(s, 2.8, -.7, .06, .06, 1.5, 0xf0f0ea, { skip: '' }); } }); }
    yield;
    // three sea water pools and the slide on the wide sand south of the square
    const put = (e, n, yaw, f) => { const [x, z] = G(e, n); K.at(x, ground(x, z), z, yaw, f); }, YAW = -.86;
    const pool = (w, d, col) => { K.box(0, -.7, 0, w, .7 + 1.05, d, col, { skip: 'bt' }); for (const [x, z, a, b] of [[0, -d / 2, w + .5, .5], [0, d / 2, w + .5, .5], [-w / 2, 0, .5, d], [w / 2, 0, .5, d]]) { K.box(x, .9, z, a, .28, b, 0xf2f3f0, { skip: '' }); K.block(x, z, a, b, 1.18); } K.quad([-w / 2, .86, d / 2], [w / 2, .86, d / 2], [w / 2, .86, -d / 2], [-w / 2, .86, -d / 2], 0x6cc4d8); for (let i = 0; i < w / 2.5; i++) for (const s of [-1, 1]) K.box(-w / 2 + 1.2 + i * 2.5, -.5, s * (d / 2 + .14), .12, 1.4, .12, 0xdfe2e2); };
    put(98, -104, YAW, () => pool(22, 12, 0x2d7fc1)); put(118, -128, YAW, () => pool(12, 8, 0x38a89d)); put(128, -141, YAW, () => pool(7, 6, 0xf3b84a));
    yield;
    put(78, -82, YAW, () => { // blown up slide, two lanes, a run-out of water at its foot
      const P = [[-9, 6.2], [-6.4, 6.1], [-2, 3.5], [2.6, 1.5], [6, .7], [11, .55]];
      for (let i = 1; i < P.length; i++) { const [a, h] = P[i - 1], [b, q] = P[i]; for (const [z0, z1, c] of [[-2.6, 0, 0x49a8dd], [0, 2.6, 0x8fd0ee]]) K.quad([a, h, z1], [b, q, z1], [b, q, z0], [a, h, z0], c); for (const s of [-1, 1]) K.tube([[a, h + .3, s * 2.9], [b, q + .3, s * 2.9]], .42, C[1], { n: 6 }); K.tube([[a, h + .15, 0], [b, q + .15, 0]], .2, 0xf4f4f0, { n: 5 }); for (const s of [-1, 1]) { const w = [[a, -.2, s * 3.1], [b, -.2, s * 3.1], [b, q, s * 3.1], [a, h, s * 3.1]]; K.quad(...(s > 0 ? w : w.reverse()), i % 2 ? C[0] : 0x3b8fd0); } }
      K.quad([-9, -.2, -3.1], [-9, -.2, 3.1], [-9, 6.2, 3.1], [-9, 6.2, -3.1], C[0]); for (const s of [-1, 1]) K.lathe(-8.4, s * 2.9, [[.5, 0], [.55, 7.6], [0, 8.4]], C[2], { n: 8 }); for (let i = 0; i < 12; i++) K.box(-9.35, .3 + i * .5, 0, .3, .18, 1.6, C[1], { skip: '' });
      K.block(-3.5, 0, 11, 6.4, 5); K.block(6.5, 0, 9, 6.4, .7);
    });
    // shade sails over the children's sand
    for (let i = 0; i < 4; i++) put(140 + i * 6, -156 - i * 7, YAW, () => { const c = [0xf4efe2, 0x7ec3d6][i % 2]; for (const [a, b] of [[-3, -3], [3, -3], [3, 3], [-3, 3]]) K.box(a, -.3, b, .09, a * b > 0 ? 3.3 : 2.7, .09, 0xe4e6e6, { skip: 'bt' }); K.tri([-3, 2.4, 3], [3, 3, 3], [3, 2.4, -3], c); K.tri([-3, 2.4, 3], [3, 2.4, -3], [-3, 3, -3], c); });
  },
};
