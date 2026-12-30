// Yeongju station: the covered way over the tracks (opened 3 March 2026), the older transfer bridge it continues,
// the four platform roofs and the paved station square.
// Published (press of March 2026, Korea National Railway): 190 m long, 3 m wide, from the station to the road in Hyucheon 3-dong.
// Looks from press photographs of the city and the railway authority (www.imaeil.com, www.kyongbuk.co.kr, www.newscj.com, for
// reference only, not stored): white enclosed truss, twin round piers, blue glass lift tower and folded stair at the east end, blue
// platform roofs, white stairs down to both sides of every platform, a wide pale square without trees.
// Plan: platforms and tracks from OpenStreetMap (ODbL), the line of the way from the photographs against the same map.
// ESTIMATED: all heights, the exact line, pier places (kept between the tracks of the map), bay lengths, colours, taxi shelter and bollards.
// Frame while building: x along the way to the east (s), z along the tracks to the south (t), y = 0 at the ground (141.9 m).
import { createLeveled, addBox, addPolyFrustum, ribbon } from '../leveled-kit.mjs';
import { place, tone } from './hanok.mjs';

export const RY = Math.atan2(.3939, .9193), S0 = 60, T0 = 11.1;
/** Origin in world metres of the national map */
export const AT = { x: 145326.97 + .9193 * S0 + .3939 * T0, z: 83844.91 - .3939 * S0 + .9193 * T0 };
const C = Math.cos(RY), S = Math.sin(RY), r2 = v => +v.toFixed(2);
/** (s, t) to metres east and south of the origin */
export const out = (s, t) => { const x = s - S0, z = t - T0; return [r2(x * C + z * S), r2(-x * S + z * C)]; };
const HALF = 1.95, IN = 1.6, TOP = 2.6, SILL = 1.05, STOP = 1.8;
export const D1 = 8.2, D2 = 7.7, END = 278;
/** Lift at the east end: shaft from s to s + 2.9, doors 1.5 m wide, floors at the street and the bridge (public/places/yeongju-station.js runs the car). */
export const LIFT = { s0: END + 3.9, s1: END + 6.8, t: T0, half: 1.5, door: .75, low: .1, high: D2, head: 2.2, lobby: 2 };
/** Platforms: middle at t, half width of the roof, first and last t of roof */
export const PLATFORMS = [[32.7, .0150, 2.3, -26, 105], [52.8, .0230, 3.2, -30, 105], [69.4, .0210, 3.2, -53, 105], [85.2, .0197, 3.6, -51, 105]];
const mid = (p, t) => p[0] + p[1] * (t - 11);
const PIERS = [[95, D2 + .4], [123.6, D2], [152.8, D2], [185.9, D2], [216.4, D2], [247.5, D2], [276.6, D2]];
const FOOT = 11.6; // run of a platform stair
// Covered ways: [from, to] as [s, t, deck], doors = [side, from, to] along the run (side 1 is to the right of the walk), open ends
const WAYS = () => {
  const N = T0 - HALF, U = T0 + HALF, W = [];
  const doors = PLATFORMS.flatMap(p => [[1, mid(p, 13) - IN - 12, mid(p, 13) + IN - 12], [-1, mid(p, 9) - IN - 12, mid(p, 9) + IN - 12]]);
  W.push({ a: [12, T0, D1], b: [92, T0, D1], doors, shut: 1 }, { a: [92, T0, D1], b: [104, T0, D2] }, { a: [104, T0, D2], b: [END, T0, D2] });
  for (const p of PLATFORMS) W.push({ a: [mid(p, 13), U, D1], b: [mid(p, 13), U + FOOT, STOP], stair: 1 }, { a: [mid(p, 9), N, D1], b: [mid(p, 9), N - FOOT, STOP], stair: 1 });
  // East end: a landing in front of the lift, one flight north, a turn, one flight back to the street
  W.push({ a: [END, T0, D2], b: [END + 3.9, T0, D2], doors: [[-1, 0, 3.55]], shut: 2, lift: 1 });
  const L1 = N - 9, y = 3.3, x1 = END + HALF, x2 = x1 + 3.9;
  W.push({ a: [x1, N, D2], b: [x1, L1, y], stair: 1 }, { a: [x1 - HALF, L1 - HALF, y], b: [x2 + HALF, L1 - HALF, y], doors: [[1, .35, 3.55], [1, 4.25, 7.45]], shut: 3 }, { a: [x2, L1, y], b: [x2, N - 2.6, .1], stair: 1 });
  return W;
};
/** Floors, walls and piers for landmarks-meta.json */
export function solids() {
  const plat = [], coll = [], poly = Q => Q.map(q => out(...q));
  const wall = (p, q, low, h) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l * .08, nz = (q[0] - p[0]) / l * .08; if (l > .15) coll.push({ pts: poly([[p[0] + nx, p[1] + nz], [q[0] + nx, q[1] + nz], [q[0] - nx, q[1] - nz], [p[0] - nx, p[1] - nz]]), h: r2(h), low: r2(low), lift: false }); };
  for (const w of WAYS()) {
    const [a, b] = [w.a, w.b], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, g = (b[2] - a[2]) / l, at = (u, v) => [a[0] + ux * u - uz * v, a[1] + uz * u + ux * v];
    const o = .12, pts = poly([at(-o, -HALF), at(l + o, -HALF), at(l + o, HALF), at(-o, HALF)]), [x, z] = out(...at(0, 0)), [p, q] = [out(...at(1000, 0))].map(e => [(e[0] - x) / 1000, (e[1] - z) / 1000])[0];
    plat.push(g ? { pts, slope: [r2(a[2]), +(g * q).toFixed(5), r2(-z), +(g * p).toFixed(5), r2(-x)] } : { pts, h: r2(a[2]) });
    for (const v of [1, -1]) {
      const D = (w.doors || []).filter(d => d[0] === v).sort((m, n) => m[1] - n[1]); let u = 0;
      const seg = (u0, u1) => { const n = g && w.stair ? 5 : 1; for (let i = 0; i < n; i++) { const m = u0 + (u1 - u0) * i / n, k = u0 + (u1 - u0) * (i + 1) / n, y0 = a[2] + g * m, y1 = a[2] + g * k; wall(at(m, v * (HALF - .08)), at(k, v * (HALF - .08)), Math.min(y0, y1) - .3, Math.max(y0, y1) + TOP); } };
      for (const d of D) { seg(u, d[1]); u = d[2]; } seg(u, l);
    }
    if (w.shut & 1) wall(at(.08, -HALF), at(.08, HALF), a[2] - .3, a[2] + TOP); if (w.lift) for (const v of [-1, 1]) wall(at(l - .08, v * HALF), at(l - .08, v * LIFT.door), b[2] - .3, b[2] + TOP); else if (w.shut & 2) wall(at(l - .08, -HALF), at(l - .08, HALF), b[2] - .3, b[2] + TOP);
    // the roof carries whoever lands on it
    if (!g) coll.push({ pts, h: r2(a[2] + TOP + .3), low: r2(a[2] + TOP), lift: false });
  }
  for (const [s] of PIERS) for (const t of [-1.15, 1.15]) coll.push({ pts: poly([[s - .42, T0 + t - .42], [s + .42, T0 + t - .42], [s + .42, T0 + t + .42], [s - .42, T0 + t + .42]]), h: 6.9, lift: false });
  // lift shaft and its low lobby: walls with a door to the bridge in the west and to the street in the east
  { const { s0, s1, t: m, half: h, door: g, low, high, head, lobby } = LIFT, box = (a, b, c, d, y0, y1) => coll.push({ pts: poly([[a, c], [b, c], [b, d], [a, d]]), h: y1, low: y0, lift: false });
    for (const v of [-1, 1]) { const [c, d] = [m + v * h, m + v * (h - .12)].sort((p, q) => p - q), [e, f] = [m + v * g, m + v * h].sort((p, q) => p - q); box(s0, s1, c, d, -1, 12.1); box(s0, s0 + .12, e, f, -1, 12.1); box(s1 - .12, s1, e, f, -1, 12.1); box(s1, s1 + lobby, m + v * (h - .2) - .06, m + v * (h - .2) + .06, -1, 2.7); box(s1 + lobby - .1, s1 + lobby, Math.min(e, m + v * (h - .2)), Math.max(e, m + v * (h - .2)), -1, 2.7); }
    box(s0, s0 + .12, m - g, m + g, -1, high - .02); box(s0, s0 + .12, m - g, m + g, high + head, 12.1); box(s1 - .12, s1, m - g, m + g, low + head, 12.1); box(s0, s1, m - h, m + h, 12, 12.4); box(s1, s1 + lobby, m - h + .2, m + h - .2, 2.6, 2.75);
    plat.push({ pts: poly([[s0, m - h], [s1 + lobby + .6, m - h], [s1 + lobby + .6, m + h], [s0, m + h]]), h: low }); }
  // the tops of the platforms, which the railway layer only draws
  for (const p of PLATFORMS) { const w = p === PLATFORMS[0] ? 2.4 : 3.95, n = p === PLATFORMS[1] ? 4.6 : w; plat.push({ pts: poly([[mid(p, p[3]) - n, p[3]], [mid(p, p[3]) + n, p[3]], [mid(p, p[4]) + n, p[4]], [mid(p, p[4]) - n, p[4]]]), h: STOP }); }
  return { plat, coll };
}
/** Ground of the square over y = 0, read from the national terrain every 10 m from s = -60, for t = -70, -40, 10 (metres) */
const GROUND = [[-60, -.88, -.85, -.8], [-50, -.8, -.72, -.62], [-40, -.72, -.6, -.45], [-30, -.55, -.45, -.28], [-20, -.42, -.35, -.18], [-10, -.32, -.27, -.1], [0, -.2, -.17, -.08]];
export const square = (s, t) => { const f = Math.max(0, Math.min(5.999, (s + 60) / 10)), i = Math.floor(f), k = f - i, v = t < -40 ? [1, (t + 70) / 30] : [2, (t + 40) / 50], q = j => GROUND[j][v[0]] + (GROUND[j][v[0] + 1] - GROUND[j][v[0]]) * Math.max(0, Math.min(1, v[1])); return q(i) * (1 - k) + q(i + 1) * k; };
export const SQUARE = { s0: -50.5, s1: -4.6, t0: -66, t1: 9.5 };

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .55, metal: .08 }, emissive: [1, .95, .85], seed: 9 }), { b, d } = L;
  const WH = 0xdfe2e4, ST = 0x8f979d, FL = 0xa9aba9, BL = 0x2456b8, GLA = 0x1a3f86, DK = 0x3d444a;
  place(L, { ry: RY }, () => place(L, { x: -S0, z: -T0 }, () => {
    for (const w of WAYS()) {
      const [a, e] = [w.a, w.b], l = Math.hypot(e[0] - a[0], e[1] - a[1]), ux = (e[0] - a[0]) / l, uz = (e[1] - a[1]) / l, g = (e[2] - a[2]) / l;
      const P = (u, v, y) => [a[0] + ux * u - uz * v, a[2] + g * u + y, a[1] + uz * u + ux * v], q = (k, m, hex, n) => k.pushQuad(0, ...m, hex, n);
      q(b, [P(0, -HALF, 0), P(l, -HALF, 0), P(l, HALF, 0), P(0, HALF, 0)], FL, [0, 1, 0]); q(b, [P(0, -HALF, -.45), P(l, -HALF, -.45), P(l, HALF, -.45), P(0, HALF, -.45)], ST, [0, -1, 0]);
      q(b, [P(0, -HALF, TOP), P(l, -HALF, TOP), P(l, HALF, TOP), P(0, HALF, TOP)], tone(WH, .96), [0, -1, 0]); for (const v of [-1, 1]) q(b, [P(0, v * (HALF + .12), TOP + .12), P(l, v * (HALF + .12), TOP + .12), P(l, 0, TOP + .34), P(0, 0, TOP + .34)], WH, [0, 1, 0]);
      q(d, [P(.2, -.16, .012), P(l - .2, -.16, .012), P(l - .2, .16, .012), P(.2, .16, .012)], 0xc9a53a, [0, 1, 0]);
      if (w.stair) for (let i = 1, n = Math.round(Math.abs(e[2] - a[2]) / .17); i < n; i++) q(d, [P(l * i / n - .03, -HALF + .1, .015), P(l * i / n + .03, -HALF + .1, .015), P(l * i / n + .03, HALF - .1, .015), P(l * i / n - .03, HALF - .1, .015)], 0x6f7475, [0, 1, 0]);
      for (const v of [-1, 1]) {
        const N = [-uz * v, 0, ux * v], D = (w.doors || []).filter(k => k[0] === v).sort((m, n) => m[1] - n[1]), Q = (k, u0, u1, y0, y1, o, hex) => q(k, [P(u0, v * (HALF + o), y0), P(u1, v * (HALF + o), y0), P(u1, v * (HALF + o), y1), P(u0, v * (HALF + o), y1)], hex, N);
        Q(b, 0, l, -.45, 0, 0, tone(WH, .8)); Q(b, 0, l, TOP - .22, TOP + .12, .12, WH);
        const run = (u0, u1) => { if (u1 - u0 < .2) return; Q(b, u0, u1, 0, SILL, 0, WH); const n = Math.max(1, Math.round((u1 - u0) / 3)), s = (u1 - u0) / n; for (let i = 0; i <= n; i++) { const u = u0 + s * i, o = i ? i === n ? -.07 : 0 : .07; Q(b, u + o - .07, u + o + .07, SILL, TOP - .2, 0, WH); if (i === n) break;
          // one diagonal a bay, turning every bay, inside the panes; rails and the middle mullion close up
          const [y0, y1] = i % 2 ? [SILL, TOP - .2] : [TOP - .2, SILL]; if (!w.stair) q(b, [P(u + .05, v * (HALF - .2), y0), P(u + .33, v * (HALF - .2), y0), P(u + s - .05, v * (HALF - .2), y1), P(u + s - .33, v * (HALF - .2), y1)], tone(WH, .9), N);
          Q(d, u, u + s, 1.72, 1.78, 0, WH); Q(d, u + s / 2 - .025, u + s / 2 + .025, SILL, TOP - .2, 0, WH); Q(d, u + s - .02, u + s + .02, 0, SILL, .005, tone(WH, .8)); }
          const y = .88, z = v * (HALF - .1); ribbon(d, [P(u0, z, y), P(u1, z, y)], .05, ST); };
        let u = 0; for (const k of D) { run(u, k[1]); Q(b, k[1], k[2], 2.2, TOP, 0, WH); u = k[2]; } run(u, l);
      }
      for (const [k, u] of [[1, 0], [2, l]]) if (w.shut & k && !(w.lift && k === 2)) q(b, [P(u, -HALF, -.45), P(u, HALF, -.45), P(u, HALF, TOP + .2), P(u, -HALF, TOP + .2)], WH, [ux * (u ? 1 : -1), 0, uz * (u ? 1 : -1)]);
    }
    // Twin piers with a crosshead, and shorter pairs that carry the transfer bridge on the platforms
    const pier = (s, y, base = -1.2) => { for (const t of [-1.15, 1.15]) addPolyFrustum(b, { cx: s, cz: T0 + t, y0: base, y1: y - .85, r0: .42, r1: .42, sides: 8, hex: ST, capTop: false }); addBox(b, s - .5, s + .5, y - .95, y - .45, T0 - 1.9, T0 + 1.9, tone(ST, 1.05), 0, { bottom: true }); };
    for (const [s, y] of PIERS) pier(s, y); for (const p of PLATFORMS) pier(mid(p, 11), D1, STOP);
    addBox(b, 21.2, 22, -.5, D1 - .45, T0 - 1.6, T0 + 1.6, tone(ST, 1.05)); for (const [x, z, y] of [[END + 5.85, -1.8, 3.3], [END + 1.95, -1.8, 3.3]]) addPolyFrustum(b, { cx: x, cz: z, y0: -1, y1: y - .45, r0: .3, r1: .3, sides: 8, hex: ST, capTop: false });
    // Lift tower: white frame, blue panes, its low lobby toward the street
    { const { s0: x0, s1: x1, half: h, door: g, low, high, head, lobby } = LIFT, z0 = T0 - h, z1 = T0 + h, IN = 0xc8ccd0;
      const both = (Q, n, hex) => { b.pushQuad(0, ...Q, hex, n); b.pushQuad(0, ...Q.map(q => [q[0] - n[0] * .1, q[1], q[2] - n[2] * .1]), IN, n.map(v => -v)); }; // pane outside, pale lining inside
      const sideZ = (z, n) => both([[x0, -.6, z], [x1, -.6, z], [x1, 12.1, z], [x0, 12.1, z]], [0, 0, n], GLA); sideZ(z0, -1); sideZ(z1, 1);
      // east and west walls round the two doors
      for (const [x, n, y] of [[x0, -1, high], [x1, 1, low]]) { const w = (a, c, u, v) => both([[x, u, a], [x, u, c], [x, v, c], [x, v, a]], [n, 0, 0], GLA); w(z0, T0 - g, -.6, 12.1); w(T0 + g, z1, -.6, 12.1); if (y > 1) w(T0 - g, T0 + g, -.6, y); w(T0 - g, T0 + g, y + head, 12.1); for (const v of [-1, 1]) addBox(b, x - .07, x + .07, y, y + head + .08, T0 + v * (g + .04) - .04, T0 + v * (g + .04) + .04, WH); addBox(b, x - .07, x + .07, y + head, y + head + .1, T0 - g, T0 + g, WH, 0, { bottom: true }); }
      addBox(b, x0 - .12, x1 + .12, 12, 12.4, z0 - .12, z1 + .12, WH, 0, { bottom: true }); b.pushQuad(0, [x0, low, z0], [x1, low, z0], [x1, low, z1], [x0, low, z1], DK, [0, 1, 0]);
      for (const x of [x0, x1]) for (const z of [z0, z1]) addBox(b, x - .13, x + .13, -.6, 12, z - .13, z + .13, WH);
      for (let i = 1; i < 10; i++) { const y = i * 1.2; for (const z of [z0, z1]) addBox(b, x0, x1, y - .05, y + .05, z - .05, z + .05, WH); for (const [x, d0] of [[x0, high], [x1, low]]) if (y < d0 - .1 || y > d0 + head + .1) addBox(b, x - .05, x + .05, y - .05, y + .05, z0, z1, WH); }
      for (const k of [1, 2]) { const x = x0 + 2.9 * k / 3; for (const z of [z0, z1]) addBox(d, x - .04, x + .04, 0, 12, z - .05, z + .05, WH); }
      // lobby: white walls, a flat roof, an open door to the street
      const q0 = z0 + .2, q1 = z1 - .2, x2 = x1 + lobby; for (const [a, c] of [[q0, q0 + .1], [q1 - .1, q1]]) addBox(b, x1, x2, -.5, 2.7, a, c, WH); for (const v of [-1, 1]) addBox(b, x2 - .1, x2, -.5, 2.7, Math.min(T0 + v * g, T0 + v * (h - .2)), Math.max(T0 + v * g, T0 + v * (h - .2)), WH);
      addBox(b, x1, x2 + .5, 2.6, 2.78, q0 - .1, q1 + .1, WH, 0, { bottom: true }); addBox(b, x1, x2 + .6, -.4, low, z0, z1, 0xb3b1aa); }
    // Platform roofs: two blue slopes to a pale gutter, single row of posts. The stairs come down through the gap round the transfer bridge
    for (const p of PLATFORMS) for (const [t0, t1] of [[p[3], T0 - HALF - 6.4], [T0 + HALF + 6.4, p[4]]]) {
      const w = p[2], c0 = mid(p, t0), c1 = mid(p, t1); for (const v of [-1, 1]) { b.pushQuad(0, [c0, 5.55, t0], [c1, 5.55, t1], [c1 + v * w, 5.95, t1], [c0 + v * w, 5.95, t0], BL, [0, 1, 0]); b.pushQuad(0, [c0 + v * w, 5.75, t0], [c1 + v * w, 5.75, t1], [c1 + v * w, 5.97, t1], [c0 + v * w, 5.97, t0], WH, [v, 0, 0]); b.pushQuad(0, [c0, 5.4, t0], [c1, 5.4, t1], [c1 + v * w, 5.75, t1], [c0 + v * w, 5.75, t0], tone(WH, .85), [0, -1, 0]); }
      ribbon(b, [[c0, 5.6, t0], [c1, 5.6, t1]], .35, WH, { across: [1, 0, 0] }); const n = Math.max(1, Math.round((t1 - t0) / 9)); for (let i = 0; i <= n; i++) { const t = t0 + .6 + (t1 - t0 - 1.2) * i / n, c = mid(p, t); if (Math.abs(t - T0) > HALF + FOOT + .5) addBox(b, c - .12, c + .12, STOP, 5.45, t - .12, t + .12, ST); } }
    // The square: pale slabs that follow the ground, fine joints every 5 to 6 m, a guiding line from the road to the doors
    const { s0, s1, t0, t1 } = SQUARE, ns = 9, nt = 12, Y = (s, t, y) => [s, square(s, t) + y, t], sl = (k, a, c, z, e, y, hex) => k.pushQuad(0, Y(a, z, y), Y(c, z, y), Y(c, e, y), Y(a, e, y), hex, [0, 1, 0]);
    for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) { const [a, c, z, e] = [s0 + (s1 - s0) * i / ns, s0 + (s1 - s0) * (i + 1) / ns, t0 + (t1 - t0) * j / nt, t0 + (t1 - t0) * (j + 1) / nt]; sl(b, a, c, z, e, .14, (i + j) % 2 ? 0xb9b7b0 : 0xb3b1aa); sl(d, a, a + .1, z, e, .15, 0x9f9d97); sl(d, a, c, z, z + .1, .15, 0x9f9d97); }
    for (let i = 0; i < ns; i++) for (const z of [t0, t1]) { const a = s0 + (s1 - s0) * i / ns, c = s0 + (s1 - s0) * (i + 1) / ns; b.pushQuad(0, Y(a, z, -.4), Y(c, z, -.4), Y(c, z, .14), Y(a, z, .14), 0x9a988f, [0, 0, z === t0 ? -1 : 1]); }
    for (let j = 0; j < nt; j++) { const z = t0 + (t1 - t0) * j / nt, e = t0 + (t1 - t0) * (j + 1) / nt; b.pushQuad(0, Y(s0, z, -.4), Y(s0, e, -.4), Y(s0, e, .14), Y(s0, z, .14), 0x9a988f, [-1, 0, 0]); }
    for (let i = 0; i < ns; i++) sl(b, s0 + (s1 - s0) * i / ns, s0 + (s1 - s0) * (i + 1) / ns, -32.3, -31.7, .16, 0xc3a243);
    // Taxi shelter at the kerb, benches and bollards (estimated)
    const g = square(-47.5, -46) + .14; for (const t of [-53, -49, -45, -41]) addBox(b, -47.1, -46.95, g - .1, g + 2.5, t - .07, t + .07, DK); addBox(b, -49.2, -46.7, g + 2.5, g + 2.68, -53.6, -40.4, WH, 0, { bottom: true }); addBox(b, -49.24, -49.2, g + 2.42, g + 2.74, -53.6, -40.4, 0xd3a21c); for (const t of [-51, -43]) addBox(b, -47.8, -47.25, g + .38, g + .46, t - 1, t + 1, 0x8b6b46, 0, { bottom: true });
    for (const s of [-14, -26]) for (const t of [-52, -44, -20, -12]) { const y = square(s, t) + .14; addBox(b, s - .25, s + .25, y + .38, y + .46, t - .9, t + .9, 0x8b6b46, 0, { bottom: true }); for (const k of [-.7, .7]) addBox(d, s - .2, s + .2, y, y + .38, t + k - .04, t + k + .04, DK); }
    for (let t = t0 + 1; t < t1; t += 2.5) if (Math.abs(t + 47) > 7) { const y = square(s0 + .5, t) + .14; addPolyFrustum(b, { cx: s0 + .5, cz: t, y0: y, y1: y + .8, r0: .09, r1: .08, sides: 6, hex: DK }); }
  }));
  return L;
}
