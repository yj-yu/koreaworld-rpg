// The 108 steps of Huam-dong with the inclined lift between their two flights: shape, colliders and the moving cabin.
//   Facts: steps 6 m wide and 53 m long, lift for 15 persons at 60 m a minute with four stops, opened 19 November 2018 (sedaily.com 1S79I1N7VV).
//   The lift stands in the former flower bed in the middle. Line: OpenStreetMap ways 985860008 (lift), 985860011 and 985860012 (steps), ODbL.
//   Built 1943 as the way up to a shrine of the occupation time, which was taken down after 1945 (common local history).
//   Estimates: landings (40 + 37 + 31 steps), step height (from the ground of the game, flatter than the real hill), painted risers, railing,
//   cabin, stops, windows, pots, colours.
// Local frame: x across (+ is the north side), z up the hill from the foot, y world height.
import { shapes } from './shapes.js';
import { C, OW, OH, uvOf, cellNum } from './haebangchon-art.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { hypot, max, min, abs, sin, cos, atan2, PI } = Math;
const A = [353.8, 2231.3], B = [399.6, 2255.5], LEN = hypot(B[0] - A[0], B[1] - A[1]);
export const U = [(B[0] - A[0]) / LEN, (B[1] - A[1]) / LEN], YAW = atan2(U[0], U[1]);
export const toW = (x, z) => [A[0] + U[0] * z + U[1] * x, A[1] + U[1] * z - U[0] * x];
export const toL = (wx, wz) => { const dx = wx - A[0], dz = wz - A[1]; return [dx * U[1] - dz * U[0], dx * U[0] + dz * U[1]]; };
const uv = uvOf(OW, OH), INN = 1.14, OUT = 3.08, CURB = .2;
const FL = [[-3.5, 12.5, 40], [15, 29.8, 37], [33, 45.4, 31]], TOP = 52.6; // flights: z from, z to, steps
export const STOPZ = [-4.45, 13.75, 31.4, 47];

/** Heights: H(z) of the walking line, step(z) steps climbed so far */
export function profile(ground) {
  const g = (x, z) => ground(...toW(x, z)), y0 = max(g(-2, -3.6), g(2, -3.6)) + .02, y1 = max(g(-3, TOP), g(0, TOP), g(3, TOP), g(3, 48)) + .05, r = (y1 - y0) / 108;
  const steps = z => { let n = 0; for (const [a, b, k] of FL) n += max(0, min(k, (z - a) / (b - a) * k)); return n; };
  const H = z => y0 + steps(z) * r, stopY = STOPZ.map((z, i) => i ? H(z) : max(g(0, z), g(1.2, z), g(-1.2, z)) + .06);
  const track = z => { let i = 0; while (i < 2 && z > STOPZ[i + 1]) i++; const k = (z - STOPZ[i]) / (STOPZ[i + 1] - STOPZ[i]); return stopY[i] + (stopY[i + 1] - stopY[i]) * k; };
  return { g, H, steps, r, y0, y1, stopY, track };
}

export function buildStairs(K, mats, wallAt) {
  const T = K.THREE, P = profile(K.ground), { g, H, r, stopY, track } = P, S = shapes(T), M = new T.Matrix4().makeRotationY(YAW).setPosition(A[0], 0, A[1]); S.at(M);
  const cut = (c, u0, v0, u1, v1) => { const q = uv(c); return [q[0] + (q[2] - q[0]) * u0, q[1] + (q[3] - q[1]) * v0, q[0] + (q[2] - q[0]) * u1, q[1] + (q[3] - q[1]) * v1]; };
  const front = (x0, x1, y0, y1, z, col, c) => S.quad([x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z], col, c); // seen from below the hill
  const flat = (x0, x1, z0, z1, y, col, c) => S.quad([x1, y, z0], [x0, y, z0], [x0, y, z1], [x1, y, z1], col, c);
  const side = (x, s, z0, z1, b0, b1, t0, t1, col, c) => s > 0 ? S.quad([x, b1, z1], [x, b0, z0], [x, t0, z0], [x, t1, z1], col, c) : S.quad([x, b0, z0], [x, b1, z1], [x, t1, z1], [x, t0, z0], col, c);
  const kill = [], conc = '#d9d5cc', steel = '#a9adae', dark = '#4c5256';

  // ---- steps
  let n = 0; FL.forEach(([a, b, k], fi) => {
    const t = (b - a) / k; for (let i = 0; i < k; i++, n++) {
      const y = P.y0 + n * r, z = a + i * t, w = .9 + (i * 37 % 11) / 100, tone = [w, w * .985, w * .955], lit = fi && i < 3 || i > k - 4;
      for (const s of [1, -1]) {
        const x0 = s > 0 ? INN : -OUT, x1 = s > 0 ? OUT : -INN, m = [C.mur0, C.mur1, C.mur2][(fi + (s < 0 ? 1 : 0)) % 3];
        front(x0, x1, y, y + r, z, tone, cut(m, 0, i / k, 1, (i + 1) / k)); flat(x0, x1, z, z + t, y + r, tone, uv(lit ? C.concLit : C.conc));
        flat(x0, x1, z + .012, z + .052, y + r + .003, i ? '#6d675d' : '#c39a34');
        if ((n + 1) % 10 === 0 || n === 107) S.quad([s > 0 ? x0 + .3 : x1 - .04, y + .005, z - .004], [s > 0 ? x0 + .04 : x1 - .3, y + .005, z - .004], [s > 0 ? x0 + .04 : x1 - .3, y + r - .003, z - .004], [s > 0 ? x0 + .3 : x1 - .04, y + r - .003, z - .004], '#fff', uv(cellNum(n === 107 ? 10 : (n + 1) / 10 - 1)));
      }
    }
  });
  // ---- landings and the little square at the top
  const land = (z0, z1, x0, x1, y) => { for (let z = z0; z < z1 - .01; z += 1.7) for (let x = x0; x < x1 - .01; x += 1.94) flat(x, min(x1, x + 1.94), z, min(z1, z + 1.7), y, conc, uv(C.concLit)); };
  for (const [a, b] of [[12.5, 15], [29.8, 33], [45.4, 48.3]]) for (const s of [1, -1]) land(a, b, s > 0 ? INN : -OUT, s > 0 ? OUT : -INN, H(a + .1));
  land(48.3, TOP, -OUT, OUT, P.y1);
  S.quad([-OUT, P.y1 - .5, TOP], [OUT, P.y1 - .5, TOP], [OUT, P.y1, TOP], [-OUT, P.y1, TOP], conc);
  // yellow bumps before each flight
  for (const [a, b] of FL) for (const s of [1, -1]) { const x0 = s > 0 ? INN + .1 : -OUT + .1; flat(x0, x0 + OUT - INN - .2, a - .42, a - .12, a < 0 ? max(g(x0 + 1, a - .1), g(x0 + 1, a - .45)) + .02 : H(a) + .006, '#c2a24a'); }
  // ---- side walls with a kerb on top, down to the ground
  const cuts = []; for (let z = -3.5; z < TOP; z += 1.7) cuts.push(z); cuts.push(TOP);
  const open = z => z > 12.4 && z < 15.2 || z > 29.7 && z < 33.2 || z > 45.3; // landings: no kerb where the ground meets them
  for (const s of [1, -1]) for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i], x = s * (OUT + CURB), k0 = .1, ba = min(g(x, a), H(a)) - .45, bb = min(g(x, b), H(b)) - .45, ta = H(a) + r + k0, tb = H(b) + r + k0, hi = max(H(a) - g(x, a), H(b) - g(x, b));
    side(x, s, a, b, ba, bb, ta, tb, [.86, .85, .82], uv(C.wall)); S.quad([max(s * OUT, x), ta, a], [min(s * OUT, x), ta, a], [min(s * OUT, x), tb, b], [max(s * OUT, x), tb, b], '#c9c4ba', uv(C.conc)); side(s * OUT, -s, a, b, H(a) - .05, H(b) - .05, ta, tb, '#c9c4ba');
    if (hi > .55 && !open((a + b) / 2) || hi > .8) kill.push({ ...part(s > 0 ? OUT : -OUT - CURB, s > 0 ? OUT + CURB : -OUT, a, b, H(b) + 1.05), see: true, in: true, low: ba - 1, rise: [a, H(a) + 1.05, b, H(b) + 1.05] });
  }
  // ---- the lift's bed between the flights
  const bz = []; for (let z = -5.6; z < 48.3; z += 2.2) bz.push(z); bz.push(48.3);
  for (let i = 1; i < bz.length; i++) {
    const a = bz[i - 1], b = bz[i], ya = track(a) - .42, yb = track(b) - .42;
    S.quad([INN, ya, a], [-INN, ya, a], [-INN, yb, b], [INN, yb, b], '#8e8a82', uv(C.conc));
    for (const s of [1, -1]) { side(s * INN, -s, a, b, ya, yb, H(a) + .02, H(b) + .02, '#a8a49b', uv(C.wall)); S.bar([s * .62, ya + .26, a], [s * .62, yb + .26, b], .055, '#5b6165', 4); }
    S.bar([.05, ya + .2, a], [.05, yb + .2, b], .018, '#33373a', 4); if (track(a) > g(0, a) + .5) S.box(0, ya + .08, a + 1.1, 1.5, .12, .12, dark);
  }
  front(-INN, INN, g(0, -5.6) - .3, track(-5.6) - .1, -5.6, '#8e8a82', uv(C.conc)); S.quad([-INN, track(48.3) - .6, 48.3], [INN, track(48.3) - .6, 48.3], [INN, P.y1, 48.3], [-INN, P.y1, 48.3], '#8e8a82');
  // ---- railings: posts and long bars, along the lift and on the outer side
  const gap = z => STOPZ.some(q => abs(z - q) < 1.02);
  const zs = []; for (let z = -5.5; z <= 48.4; z += 1.35) zs.push(z);
  for (const s of [1, -1]) {
    const x = s * (INN - .03), yf = z => max(H(z), track(z) - .02) + r * .5; let last = null;
    const run = (a, b) => { if (b - a < .1) return; const m = [a]; for (const [p, q] of FL) for (const e of [p, q]) if (e > a + .05 && e < b - .05) m.push(e); m.push(b); for (let i = 1; i < m.length; i++) { const p = m[i - 1], q = m[i]; for (const [h, R, c] of [[1.12, .027, steel], [.9, .012, steel], [.7, .012, steel], [.5, .012, steel], [.3, .012, steel], [.12, .02, steel]]) S.bar([x, yf(p) + h, p], [x, yf(q) + h, q], R, c, 5); kill.push({ ...part(x - .04, x + .04, p, q, max(yf(p), yf(q)) + 1.12), low: min(yf(p), yf(q)) - 1.5, rise: [p, yf(p) + 1.12, q, yf(q) + 1.12], in: true, see: true }); } };
    for (let i = 0, a = -5.5; i <= STOPZ.length; i++) { const b = i < STOPZ.length ? STOPZ[i] - 1.02 : 48.3; run(a, b); a = (STOPZ[i] ?? 0) + 1.02; }
    for (const z of zs) if (!gap(z)) { S.box(x, yf(z) - .1, z, .05, 1.2, .05, dark); last = z; }
    // outer handrail, only beside the flights
    const hx = s * (OUT - .06); for (const [a, b] of FL) { const p = a + .25, q = b - .1; for (const [h, R] of [[.88, .024], [.5, .014]]) S.bar([hx, H(p) + h + r * .5, p], [hx, H(q) + h + r * .5, q], R, steel, 6); for (let z = p; z <= q + .01; z += (q - p) / 8) S.tube(hx, H(z) - .02, z, .02, .02, .9, steel, 6); }
    // small lights low on the rail
    for (const z of zs) if (!gap(z) && z > -3 && z < 45) side(x + s * .034, s, z - .04, z + .04, yf(z) + .24, yf(z) + .26, yf(z) + .3, yf(z) + .32, '#fff', uv(C.lamp));
    if (s > 0) kill.push({ ...part(-INN, INN, -5.6, -5.52, track(-5.5) + 1.1), low: 0, in: true, see: true }, { ...part(-INN, INN, 48.2, 48.3, P.y1 + 1.1), low: 0, in: true, see: true });
  }
  for (const [z, y] of [[-5.55, track(-5.5)], [48.25, P.y1]]) for (const h of [.12, .3, .5, .7, .9, 1.12]) S.bar([-INN, y + h, z], [INN, y + h, z], h > 1 ? .027 : .012, steel, 5);
  // ---- the four stops: slim portals with a flat roof
  STOPZ.forEach((z, i) => {
    const y = stopY[i], h = 2.75, x = INN + .06; for (const s of [1, -1]) for (const e of [-1.08, 1.08]) S.box(s * x, y - .1, z + e, .09, h + .1, .09, dark);
    S.box(0, y + h, z, 2.9, .1, 2.6, '#5b6165'); S.box(0, y + h - .035, z, 2.6, .035, 2.3, '#8f8474'); for (const s of [1, -1]) { S.quad([s * x + .5, y + h - .04, z - .7], [s * x + .5, y + h - .04, z + .7], [s * x + .38, y + h - .04, z + .7], [s * x + .38, y + h - .04, z - .7], '#fff', uv(C.lamp)); flat(min(s * INN, s * (INN + .5)), max(s * INN, s * (INN + .5)), z - .95, z + .95, y + .012, '#fff', uv(C.hazard)); }
    for (const s of [1, -1]) S.face(s * 1.46, y + h - .28, z, 1.3, .3, s * PI / 2, uv(C.liftSmall));
    S.box(INN + .07, y + 1, z + 1.18, .1, .26, .14, '#8d9296'); S.face(INN + .125, y + 1.0, z + 1.18, .12, .2, PI / 2, uv(C.panel)); S.box(-INN - .07, y + 1, z + 1.18, .1, .26, .14, '#8d9296'); S.face(-INN - .125, y + 1.0, z + 1.18, .12, .2, -PI / 2, uv(C.panel));
  });
  S.box(0, stopY[0] + 2.86, -5.72, 2.9, .5, .1, dark).face(0, stopY[0] + 2.89, -5.78, 2.7, .42, PI, uv(C.lift));

  // ---- things of the neighbours
  const rnd = (() => { let s = 91; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  const pot = (x, z, y, k, kind) => {
    const R = .13 * k, col = ['#8a5742', '#7a7468', '#4f6772', '#a49a88', '#6a4a40'][rnd() * 5 | 0];
    if (rnd() > .6) S.box(x, y, z, R * 3, R * 1.6, R * 2.4, rnd() > .5 ? '#c9c6bd' : col); else S.tube(x, y, z, R * .72, R, R * 1.7, col, 9).tube(x, y + R * 1.55, z, R * 1.09, R * 1.09, R * .22, col, 9);
    S.tube(x, y + R * 1.6, z, R * .9, R * .9, .012, '#40352a', 8); const c = [C.leaf, C.leaf, C.dry, C.kale][kind], h = kind === 3 ? .2 * k : (.34 + rnd() * .3) * k, a = rnd() * 3;
    for (let i = 0; i < (kind === 3 ? 2 : 3); i++) for (const q of [0, PI]) S.face(x, y + R * 1.5, z, h * (kind === 2 ? .7 : 1.15), h, a + i * PI / 3 + q, uv(c), kind === 0 ? '#e6e8dc' : '#fff');
  };
  for (let z = -2.6; z < 47; z += .8 + rnd() * 1.5) { const x = 3.52 + rnd() * .14; if (open(z) && rnd() > .3 || (wallAt(1, z) ?? 9) < 3.95) continue; const y = g(x, z); if (y < H(z) + 1) pot(x, z, y - .02, .8 + rnd() * .7, rnd() * 4 | 0); }
  for (const [x, z, k] of [[2.75, 49.2, 0], [2.7, 49.75, 3], [2.78, 50.3, 1], [-2.8, 49.4, 0], [-2.75, 50, 2], [-2.8, 50.5, 0]]) pot(x, z, P.y1, 1.35, k);
  // half-basement windows on the walls beside the steps, their light at foot height
  let wins = 0; for (const s of [1, -1]) for (let z = -1; z < 46; z += 3.1) {
    const a = wallAt(s, z - .5), b = wallAt(s, z + .5), m = wallAt(s, z); if (a == null || b == null || abs(a - b) > .16 || abs(m - (a + b) / 2) > .06 || m > 6) continue;
    const x = s * (m - .012), y = max(g(s * (m - .15), z), abs(m) < 3.4 ? H(z) + r : -1e9) + .1, tilt = atan2(b - a, 1) * s; if (abs(tilt) > .16) continue;
    S.face(x, y, z, .98, .46, -s * PI / 2 + tilt, uv(wins++ % 3 === 1 ? C.half : C.halfLit)); S.box(x - s * .05, y + .47, z, .14, .05, 1.12, '#b9b3a7', tilt).box(x - s * .05, y - .07, z, .16, .07, 1.12, '#b9b3a7', tilt);
  }
  // in the retaining wall on the open south side
  for (const z of [25.4, 28.2, 37.6, 40.6]) { const h = H(z) - g(-3.4, z); if (h > .95 && (wallAt(-1, z) ?? 9) > 3.9) S.face(-3.29, g(-3.4, z) + .22, z, .98, .46, -PI / 2, uv(C.halfLit)).box(-3.33, g(-3.4, z) + .7, z, .14, .05, 1.12, '#b9b3a7'); }
  // village map board at the foot and on the square
  const board = (x, z, y, yaw) => { const c = cos(yaw), q = sin(yaw), at = d => [x + c * d, z - q * d]; for (const d of [-.98, .98]) S.tube(at(d)[0], y - .1, at(d)[1], .045, .045, 2.25, '#5c4632', 8); S.box(x, y + .72, z, 1.86, 1.3, .07, '#5c4632', yaw).face(x + q * .04, y + .76, z + c * .04, 1.76, 1.2, yaw, uv(C.map)); const m = new T.Matrix4().makeRotationY(yaw).setPosition(x, y + 2.13, z), G = new T.BoxGeometry(2.3, .05, .5); S.geo(G, '#4d4a45', m); G.dispose(); };
  const b0 = [3.75, -4.4], y0 = g(...b0); board(...b0, y0, PI + .35); board(-2.2, 51.9, P.y1, PI);
  // name post at the foot
  S.box(-3.5, g(-3.5, -3.9) - .1, -3.9, .16, 1.75, .16, '#74706a').face(-3.5, g(-3.5, -3.9) + 1.1, -3.985, .15, .5, PI, uv(C.red)).box(-3.5, g(-3.5, -3.9) + 1.64, -3.92, .9, .24, .05, '#6d3b2b').face(-3.5, g(-3.5, -3.9) + 1.65, -3.95, .84, .21, PI, uv(C.stairs));
  // the grandmother's gate, on the wall north of the square
  let gate = null; for (const z of [50, 49, 48.4, 47.6, 51, 46.6, 43.5, 42]) { const a = wallAt(1, z - .8), m = wallAt(1, z), b = wallAt(1, z + .8); if (m != null && a != null && b != null && abs(a - b) < .3 && m < 8) { const t = atan2(b - a, 1.6), y = g(m - .3, z); gate = { x: m - .75, z, y }; const x = m - .03; S.face(x, y + .06, z, 1.5, 2.05, -PI / 2 + t, uv(C.gate)); for (const e of [-.86, .86]) S.box(x + .02, y - .1, z + e, .28, 2.45, .24, '#b7a68c', t); S.box(x + .02, y + 2.3, z, .5, .1, 2.1, '#6b5a4a', t).box(x + .04, y + 2.4, z, .34, .08, 2.0, '#4d5a60', t).box(x - .12, y - .06, z, .5, .13, 1.5, '#aaa49a', t); S.box(x - .16, y + 1.72, z + .86, .1, .2, .12, '#3c3a36').face(x - .22, y + 1.74, z + .86, .1, .14, -PI / 2, uv(C.warm)); break; } }

  const mesh = S.mesh(mats.still, 'place-haebangchon-levels'); mesh.userData.place = 'haebangchon'; K.add(mesh);

  // ---- what one walks on
  const parts = []; for (const s of [1, -1]) { const x0 = s > 0 ? INN - .04 : -OUT - CURB, x1 = s > 0 ? OUT + CURB : -INN + .04; let z = -3.5; FL.forEach(([a, b], i) => { parts.push({ ...part(x0, x1, a, b, H(b) + r * .5), low: 0, rise: [a, H(a) + r * .3, b, H(b)] }); const e = FL[i + 1]?.[0] ?? 48.3; parts.push({ ...part(x0, x1, b, e, H(b)), low: 0 }); }); }
  parts.push({ ...part(-OUT - CURB, OUT + CURB, 48.3, TOP, P.y1), low: 0 });
  for (const [a, b] of [[-5.6, -5.42], [-3.48, 12.7], [14.8, 30.35], [32.45, 45.95]]) parts.push({ ...part(-INN, INN, a, b, max(track(a), track(b))), low: 0, rise: [a, track(a) - .42, b, track(b) - .42] }); // the bed, so that nobody sinks into it
  const R = solidsOf(K.coll()), still = [], put = list => { const b = R.add(list); R.move(b, A[0], 0, A[1], U[0], U[1]); still.push(b); return b; };
  for (const q of kill) q.air = true; // nobody stands on a rail
  put(parts); put(kill);
  // barriers of the stops while the cabin is elsewhere
  const bars = STOPZ.map((z, i) => put([1, -1].map(s => ({ ...part(s * INN - .06, s * INN + .06, z - 1.02, z + 1.02, stopY[i] + 1.3), low: stopY[i] - 1, in: true, see: true, air: true }))));
  K.solid([[...b0, .9, y0 + 2], [-2.2, 51.9, .9, P.y1 + 2]].map(([x, z, w, top]) => { const q = [[-w, -.1], [w, -.1], [w, .1], [-w, .1]].map(([a, b]) => toW(x + a, z + b)); return { pts: q.flat(), x0: min(...q.map(p => p[0])), x1: max(...q.map(p => p[0])), z0: min(...q.map(p => p[1])), z1: max(...q.map(p => p[1])), top, low: top - 3 }; }));
  return { ...P, mesh, gate, bars, S: R, triangles: S.triangles, board0: b0, dispose() { for (const b of still) R.remove(b); } };
}
const part = (x0, x1, z0, z1, top) => ({ low: -9, top, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]] });

/** Everything that moves, in one mesh: cabin, its doors, the gates of the stops, the bundle that is carried. set(name, x, y, z, yaw) places a part (local frame of its own) */
export function buildMovers(K, mats, P) {
  const T = K.THREE, S = shapes(T), list = {}, uvc = uv; let from = 0;
  const part = (name, f) => { f(); const g = S.geometry(), n = g.attributes.position.count; g.dispose(); list[name] = { a: from, b: n }; from = n; };
  const dark = '#454b50', lite = '#c9ccca', W = .84, L = 1.02, HH = 2.3, gl = uvc(C.glass);
  part('cab', () => {
    S.box(0, -.12, 0, W * 2, .12, L * 2, '#6d7276').box(0, .001, 0, W * 2 - .1, .006, L * 2 - .1, '#8b8a86').box(0, -.3, 0, 1.1, .18, 1.7, '#33373a');
    for (const x of [-W + .035, W - .035]) for (const z of [-L + .035, L - .035]) S.box(x, 0, z, .07, HH, .07, dark);
    S.box(0, HH, 0, W * 2 + .06, .12, L * 2 + .06, '#d5d6d2').box(0, HH - .02, 0, W * 2 - .16, .02, L * 2 - .16, lite); S.quad([-.12, HH - .025, .7], [-.12, HH - .025, -.7], [.12, HH - .025, -.7], [.12, HH - .025, .7], '#fff', uvc(C.lamp));
    for (const z of [-L + .03, L - .03]) { S.box(0, 0, z, W * 2 - .14, .1, .04, dark).box(0, .98, z, W * 2 - .14, .05, .05, '#a9adae'); }
    S.box(W - .09, 1.0, L - .28, .04, .34, .2, '#b9bdc0').face(W - .115, 1.02, L - .28, .18, .3, -PI / 2, uvc(C.panel));
    for (const z of [-L + .03, L - .03]) S.face(0, .1, z, W * 2 - .14, HH - .1, z > 0 ? PI : 0, gl);
  });
  for (const [n, z] of [['doorA', -1], ['doorB', 1]]) part(n, () => { for (const s of [1, -1]) { const x = s * (W + .005), q = L / 2 - .02; S.box(x, .02, z * .02, .03, .07, q * 2, dark).box(x, HH - .1, 0, .03, .07, q * 2, dark).box(x, .02, -q + .02, .03, HH - .06, .04, dark).box(x, .02, q - .02, .03, HH - .06, .04, dark); S.face(x, .06, 0, q * 2, HH - .14, s * PI / 2, gl); } });
  STOPZ.forEach((_, i) => { for (const [n, z] of [['a', -1], ['b', 1]]) part('gate' + i + n, () => { for (const s of [1, -1]) { const x = s * INN; S.box(x, .1, 0, .03, .05, .94, '#a9adae').box(x, 1.1, 0, .03, .05, .94, '#a9adae').box(x, .1, -.46, .03, 1.05, .03, '#a9adae').box(x, .1, .46, .03, 1.05, .03, '#a9adae').face(x, .15, 0, .9, .95, s * PI / 2, gl); } }); });
  part('bundle', () => { const c = uvc(C.cloth), G = new T.BoxGeometry(.4, .24, .32); S.geo(G, '#fff', new T.Matrix4().makeTranslation(0, .12, 0), c); G.dispose(); S.ball(0, .25, 0, .05, '#7c4b56', 8, .8); for (const a of [.7, 2.4, 3.9, 5.5]) S.bar([0, .25, 0], [cos(a) * .13, .31, sin(a) * .1], .022, '#8a5a60', 5); });
  const g = S.geometry(), p = g.attributes.position, q = g.attributes.normal, P0 = p.array.slice(), N0 = q.array.slice(); p.setUsage(T.DynamicDrawUsage); q.setUsage(T.DynamicDrawUsage);
  const m = new T.Mesh(g, mats.move); m.name = 'place-haebangchon-move'; m.userData.place = 'haebangchon'; m.frustumCulled = false; m.renderOrder = 2;
  const c0 = toW(0, 22); m.position.set(c0[0], P.stopY[1], c0[1]); K.add(m); // near the origin of the numbers, for precision
  m.matrixAutoUpdate = true;
  return {
    mesh: m,
    set(name, x, y, z, yaw) { const { a, b } = list[name], c = cos(yaw), s = sin(yaw), X = x - m.position.x, Y = y - m.position.y, Z = z - m.position.z, A = p.array, N = q.array; for (let i = a * 3, e = b * 3; i < e; i += 3) { const u = P0[i], w = P0[i + 2], n = N0[i], k = N0[i + 2]; A[i] = X + u * c + w * s; A[i + 1] = Y + P0[i + 1]; A[i + 2] = Z - u * s + w * c; N[i] = n * c + k * s; N[i + 1] = N0[i + 1]; N[i + 2] = -n * s + k * c; } p.needsUpdate = q.needsUpdate = true; },
  };
}

/** The lift: call(i) brings it to stop i. inside(p): somebody stands in it */
export function createLift(K, P, mv) {
  const R = P.S, W = .84, L = 1.02, V = 1, th = .035;
  const box = (x0, x1, z0, z1, low, top) => ({ low, top, pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], in: true, see: true, air: true });
  const cab = R.add([{ low: -.35, top: 0, pts: [[-W - .28, -L], [W + .28, -L], [W + .28, L], [-W - .28, L]], see: true }, box(-W, W, -L, -L + .06, -.1, 2.3), box(-W, W, L - .06, L, -.1, 2.3)]);
  const doors = R.add([box(-W - th, -W + th, -L, L, -.1, 2.3), box(W - th, W + th, -L, L, -.1, 2.3)]);
  let z = STOPZ[0], v = 0, at = 0, to = 0, open = 1, wait = 0, shown = -1; const q = [0, 0];
  const spot = zz => { q[0] = A[0] + U[0] * zz; q[1] = A[1] + U[1] * zz; return q; };
  const put = () => { const y = P.track(z), [x, w] = spot(z); R.move(cab, x, y, w, U[0], U[1]); const d = doors.on; if (at < 0 || open < .5) { R.move(doors, x, y, w, U[0], U[1]); } else doors.on = false; };
  const draw = () => {
    const y = P.track(z), [x, w] = spot(z), k = open * .92; mv.set('cab', x, y, w, YAW); // each leaf slides away over the end wall's side
    for (const [n, s] of [['doorA', -1], ['doorB', 1]]) { const d = s * (L / 2 + k * .5); mv.set(n, x + U[0] * d, y, w + U[1] * d, YAW); }
    STOPZ.forEach((Z, i) => { const o = at === i ? k * .5 : 0; if (i === at || i === shown || shown < 0) for (const [n, s] of [['a', -1], ['b', 1]]) { const d = Z + s * (.48 + o); mv.set('gate' + i + n, A[0] + U[0] * d, P.stopY[i] , A[1] + U[1] * d, YAW); } }); shown = at;
  };
  const api = {
    get at() { return at; }, get open() { return open; }, get z() { return z; }, get to() { return to; }, get moving() { return at < 0; }, get y() { return P.track(z); },
    call(i) { if (to === i && (at < 0 || at === i)) { if (at === i) wait = 0; return; } to = i; },
    inside: p => { const l = toL(p.x, p.z); return abs(l[0]) < W + .05 && abs(l[1] - z) < L && abs(p.y - P.track(z)) < .7; },
    hold(s) { wait = -s; },
    tick(dt, blocked) {
      let dirty = shown < 0; wait += dt;
      if (at >= 0) {
        const go = to !== at && wait > 1.2;
        if (go && blocked) wait = .4; else { const o = open; open = max(0, min(1, open + (go ? -dt : dt) / 1.1)); dirty ||= o !== open; if (go && open === 0) { P.bars[at].on = true; at = -1; shown = -1; v = 0; dirty = true; K.cue('switch', .3, ...spot(z)); } }
      } else {
        const d = STOPZ[to] - z, s = Math.sign(d); v = min(V, v + dt * .5, Math.sqrt(2 * .5 * abs(d)) + .03); z += s * min(abs(d), v * dt); dirty = true;
        if (abs(STOPZ[to] - z) < .004) { z = STOPZ[to]; at = to; wait = 0; v = 0; K.cue('lift_ding', .5, ...spot(z)); }
      }
      if (dirty) { put(); draw(); if (at >= 0) P.bars[at].on = open < .5; }
    },
    dispose() { R.remove(cab); R.remove(doors); },
  };
  draw(); put(); P.bars[0].on = false; return api;
}
