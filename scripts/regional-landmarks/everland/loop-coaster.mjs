// Rolling X-Train, the steel coaster of 1988: chain lift, first drop, two vertical loops, double corkscrew, low turns, helix.
// Plan follows the mapped track (OpenStreetMap ways 614535258, 1215935700 to 1215935702) moved to the satellite picture.
import { V, PI, sin, cos, round, WALL, LIT, builder, groundOf, smooth, frames, banked, steelTrack, posts, bar, flat } from './kit.mjs';

export const id = 'everland-loop-coaster', lat = 37.29318, lon = 127.20135, STEP = 2;
const g = groundOf(lat, lon);
const TRACK = '#eef0ef', SPINE = '#dfe3e3', POST = '#c9cfd0', ROOF = '#a8604f';

// Straight run of the inversions: from the turn at the top of the lift towards the south-west.
const A = [41, -21.5], DIR = [-.886, .463], SIDE = [.463, .886];
const on = (s, y, d = 0) => [A[0] + DIR[0] * s + SIDE[0] * d, y, A[1] + DIR[1] * s + SIDE[1] * d];
const lean = (f, u) => [DIR[0] * f, u, DIR[1] * f];
// Vertical loop: rounder at the top than at the foot, shifted sideways so that the way out clears the way in.
function loop(s0, y0, r, d0, d1) {
  return Array.from({ length: 81 }, (_, i) => {
    const t = i / 80, a = t * 2 * PI, e = t - sin(2 * PI * t) / (2 * PI), k = 1 + .16 * (1 - cos(a)) / 2;
    return { p: on(s0 + r * sin(a) * (1.12 - .12 * (1 - cos(a)) / 2), y0 + r * (1 - cos(a)) * k, d0 + (d1 - d0) * e), up: lean(-sin(a), cos(a)) };
  });
}
// Double corkscrew: two turns around a level axis. The turning eases in and out, so the run joins the straight track.
function corkscrew(s0, y0, r, length, turns, d0) {
  return Array.from({ length: 161 }, (_, i) => {
    const t = i / 160, a = 2 * PI * turns * (t - sin(2 * PI * t) / (2 * PI)), c = [DIR[0], 0, DIR[1]];
    const p = on(s0 + length * t, y0 + r * (1 - cos(a)), d0 + r * sin(a));
    return { p, up: [-SIDE[0] * sin(a), cos(a), -SIDE[1] * sin(a)], c };
  });
}
const base = [
  // station under the roof, the turn at the west end, the lift, the turn at the top
  [[36, 3.4, -2], [28, 2.6, 6], [14, 2.5, 14.5], [-4, 2.5, 23], [-20, 2.5, 30], [-36, 2.5, 36.6], [-43.5, 2.5, 37.2], [-46.8, 2.6, 33], [-43.5, 3, 29], [-34, 5, 25.4], [-2, 14.6, 13.4], [38, 26.4, -5.2], [45, 27.6, -9], [49.3, 27.7, -14], [49, 27.3, -19.8], [45.4, 26.6, -22.6], [41, 25.2, -21.5], [36.6, 22, -19.2]],
];
export function route() {
  const drop = [on(5, 21.6), on(10, 16.8), on(16, 10.4), on(22, 5.4), on(28, 3), on(34, 2.6)];
  const L1 = loop(37, 2.6, 5.9, 0, 2.4), L2 = loop(53, 2, 5.4, 2.4, 0), C = corkscrew(63, 1.6, 2.7, 32, 2, 0);
  const tail = [[-45.5, 1.4, 23.6], [-53, .7, 25.4], [-61.5, .2, 21.6], [-66.6, .6, 12], [-65.6, 1.6, 3], [-60, 2.6, -2], [-52, 2.7, -1], [-45.8, 2.8, 0], [-41, 3.4, -3], [-39, 4, -10], [-34, 4.4, -14.6], [-27, 4.4, -14], [-20, 4.4, -12.4], [-15, 4.8, -17], [-11, 5.2, -27], [-5, 5.2, -36], [4, 5, -41.8], [12, 5, -42.6], [20, 5, -40.8], [26.6, 5.2, -36.4], [29, 5.6, -30.4], [26.6, 6.3, -24.4], [20, 7, -21.4], [13, 7.7, -24], [9.4, 8.4, -30.6], [11, 9.2, -38], [17, 9.8, -44], [26, 10, -46.2], [34, 9.6, -43.4], [40, 8.8, -36.4], [41.6, 7.4, -25], [40, 5.2, -11]];
  const free = P => P.map(p => ({ p }));
  const raw = [
    ...free(smooth([...base[0].slice(0), ...drop], .4)), ...L1, ...free(smooth([L1.at(-1).p, on(43, 2.3, 2.4), on(48, 2, 2.4), L2[0].p], .4)).slice(1, -1), ...L2,
    ...free(smooth([L2.at(-1).p, on(58, 1.8), C[0].p], .4)).slice(1, -1), ...C, ...free(smooth([C.at(-1).p, ...tail, base[0][0]], .4)).slice(1, -1),
  ];
  // Even steps along the whole circuit.
  const D = [0]; raw.forEach((q, i) => D.push(D[i] + V(q.p).distanceTo(V(raw[(i + 1) % raw.length].p))));
  const total = D.at(-1), n = round(total / STEP), out = []; let k = 0;
  for (let i = 0; i < n; i++) {
    const s = total * i / n; while (D[k + 1] < s) k++;
    const a = raw[k], c = raw[(k + 1) % raw.length], t = (s - D[k]) / (D[k + 1] - D[k] || 1), mix = (u, v) => u.map((x, j) => x + (v[j] - x) * t);
    out.push({ p: mix(a.p, c.p), up: a.up && c.up ? mix(a.up, c.up) : null });
  }
  const P = out.map(o => o.p), lift = P.map(p => p[0]), up = banked(P, { lean: 7, most: 1 });
  // Upright on the straight run and in the station, where the bends of the plan are only sampling noise.
  return { P, ups: out.map((o, i) => o.up || (inStation(P[i]) ? [0, 1, 0] : up[i])), upright: out.map(o => !o.up), total, lift };
}
const inStation = ([x, y, z]) => y < 3 && x > -38 && x < 30 && z > 3 && z < 38;

export function build() {
  const b = builder(1988), { P, ups, upright } = route(), F = frames(P, ups);
  steelTrack(b, F, { gauge: 1.15, rail: .085, spine: .2, hex: TRACK, spineHex: SPINE, tieEvery: 2 });
  const roofZone = (x, y, z) => inStation([x, y, z]);
  posts(b, P, g, { gap: 7.6, r: .15, hex: POST, drop: .5, spread: 1.7, skip: (x, y, z) => roofZone(x, y, z) || !upright[P.findIndex(p => p[0] === x && p[2] === z)] });
  // Walkway and rail beside the chain lift, cross braces between its trestles.
  const lift = F.filter(({ c: [x, y, z] }) => y > 5 && y < 26.6 && z > -6 && x < 40 && x > -36 && z < 27);
  for (let i = 0; i + 1 < lift.length; i++) {
    bar(b, lift[i].at(1.25, -.3), lift[i + 1].at(1.25, -.3), .32, '#8b9294', { r2: .05 });
    bar(b, lift[i].at(1.6, .75), lift[i + 1].at(1.6, .75), .035, POST);
    if (i % 3 === 0) bar(b, lift[i].at(1.6, -.3), lift[i].at(1.6, .75), .035, POST);
    if (i % 5 === 0) b.pushQuad(LIT, lift[i].at(1.72, .5), lift[i].at(1.72, .5, .5), lift[i].at(1.72, .8, .5), lift[i].at(1.72, .8), '#ffe7b0');
  }
  // The loops and the corkscrew hang from portal frames.
  for (const [s, h, d] of [[31, 13.6, 1.2], [43.4, 13.6, 1.2], [47, 12.6, 1.2], [58.6, 12.6, 1.2], [69, 7.6, 0], [79, 7.6, 0], [89, 7.6, 0]]) {
    const foot = k => { const p = on(s, 0, d + k * 5.4); return [p[0], g(p[0], p[2]) - 1.2, p[2]]; };
    for (const k of [-1, 1]) bar(b, foot(k), on(s, h, d + k * (h > 9 ? 3.4 : 4.2)), .2, POST);
    bar(b, on(s, h, d - (h > 9 ? 3.4 : 4.2)), on(s, h, d + (h > 9 ? 3.4 : 4.2)), .2, POST);
  }
  station(b);
  return b;
}
// Long open hall along the straight track, a low tiled roof in two parts.
function station(b) {
  const c = [4, 19.6], ax = [.893, -.45], az = [.45, .893], P = (u, y, w) => [c[0] + ax[0] * u + az[0] * w, y, c[1] + ax[1] * u + az[1] * w];
  const slab = (u0, u1, w0, w1, y0, y1, hex) => {
    const q = [[u0, w0], [u1, w0], [u1, w1], [u0, w1]].map(([u, w]) => { const p = P(u, 0, w); return [p[0], p[2]]; });
    for (let i = 0; i < 4; i++) { const a = q[i], e = q[(i + 1) % 4]; b.pushQuad(WALL, [e[0], y0, e[1]], [a[0], y0, a[1]], [a[0], y1, a[1]], [e[0], y1, e[1]], hex); }
    flat(b, q, y1, hex); flat(b, q, y0, hex, { up: false });
  };
  slab(-24, 22, 1.3, 6.4, -9, 2.35, '#b9ab97'); slab(-24, 22, -5, -1.4, -9, 2.35, '#b9ab97');
  for (const [u0, u1, y] of [[-24, -1, 6.4], [-1.4, 23, 7.1]]) {
    const e = 7.6, r = y + 1.5, m = .6, q = [P(u0, y, -e + 1), P(u1, y, -e + 1), P(u1, r, m), P(u0, r, m)], o = [P(u0, r, m), P(u1, r, m), P(u1, y, e), P(u0, y, e)];
    for (const s of [q, o]) { b.pushQuad(WALL, ...[...s].reverse(), ROOF); b.pushQuad(WALL, ...s.map(([x, h, z]) => [x, h - .22, z]), '#5b4437'); }
    for (let u = u0; u <= u1 + .1; u += (u1 - u0) / 14) { bar(b, P(u, y + .05, -e + 1), P(u, r + .05, m), .07, '#94503f'); bar(b, P(u, r + .05, m), P(u, y + .05, e), .07, '#94503f'); }
    for (const w of [-e + 1, e]) { bar(b, P(u0, y - .1, w), P(u1, y - .1, w), .16, '#5b4437'); }
    for (let u = u0 + 1; u < u1; u += 4.4) for (const w of [-4.6, 6]) bar(b, P(u, 2.3, w), P(u, y + .5, w), .16, '#6c5142');
    for (let u = u0 + 2; u < u1 - 1; u += 4.4) bar(b, P(u, y + .1, 3.4), P(u + 1.4, y + .1, 3.4), .1, '#ffe2a6', { bucket: LIT });
  }
  for (const w of [1.5, 6.3, -1.6, -4.9]) { bar(b, P(-24, 3.35, w), P(22, 3.35, w), .05, '#d8d2c4'); for (let u = -24; u <= 22; u += 2.3) bar(b, P(u, 2.35, w), P(u, 3.35, w), .04, '#d8d2c4'); }
}
export const site = () => ({
  id, name: '에버랜드 롤링 엑스 트레인', en: 'Everland Rolling X-Train', lat, lon, lines: true, maxTris: 20000,
  footprint: [[-70, 2], [-62, -8], [-42, -20], [-20, -26], [-6, -44], [12, -50], [34, -50], [46, -40], [60, -20], [56, -6], [30, 12], [-14, 38], [-44, 42], [-60, 30], [-70, 20]],
  coll: [{ pts: [[-19, 24.6], [25, 2.5], [29, 10], [-14.5, 32]], h: 6.4 }],
  notes: 'Original procedural model by scripts/regional-landmarks/everland/loop-coaster.mjs, the train by movers.mjs in the same folder. Plan of the lift, helix, low turns and station: OpenStreetMap contributors (ODbL), ways 614535258, 614535259 and 1215935700 to 1215935702, moved about 5 m to the satellite picture (Esri World Imagery, viewed only). Height 30 m, length 700 m, two loops and a double corkscrew as listed at https://coaster.cloud/en/attractions/21bbdb6b-rolling-x-train-lolling-egseu-teulein and https://coasterpedia.net/wiki/Rolling_X-Train. Estimates: the vertical profile, place and size of the four inversions along the straight run, banking, supports, station hall, lights. No logos or lettering.',
});
