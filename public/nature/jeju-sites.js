// What visitors walk on and past at Jeju's famous rocks, drawn with the shared mesh of kit.js: the stairs up and down Seongsan Ilchulbong,
//   the stepped sunrise deck on its rim, the ticket gate, the shore of the divers below it, the terrace that looks at Yongduam.
// Places and lines: OpenStreetMap (ODbL; steps 238167048 with 525 steps up, 372804812 with 572 down, 238167042 to the Umutgae shore, viewpoint and
//   toll booth nodes). ESTIMATED: widths, rails, the deck's size and tiers, the booth, all stones, floats and nets.
import { hash, tint } from './kit.js';
import { DECK, IL, YD } from './jeju-ground.js';
export const id = 'jeju-sites', R = 420, FINE = 75;
const { hypot, atan2, sin, cos, PI, max, min, floor, ceil } = Math;
const BAS = [.33, .325, .32], BAS2 = [.42, .41, .4], STEP = [.62, .59, .53], WOOD = [.58, .48, .37], WOOD2 = [.46, .37, .28], POST = [.42, .34, .26], ROPE = [.62, .56, .44], WHITE = [.86, .85, .81], INK = [.1, .1, .1], GLASS = [.16, .2, .23];
const UP = [[-3517.8, 455501.4], [-3516.3, 455506], [-3509, 455537.3], [-3504.2, 455557.9], [-3501.4, 455569.9], [-3496.2, 455592.8], [-3489.2, 455604.6], [-3461.7, 455619], [-3449.6, 455617.4], [-3438, 455623.6], [-3430.1, 455621.5], [-3419.3, 455625.1], [-3411.6, 455624.3], [-3404.7, 455633.7], [-3398.7, 455628.2], [-3395.8, 455642], [-3386.7, 455639.5], [-3383.9, 455640.8], [-3382.5, 455656]];
const DOWN = [[-3378, 455678], [-3381.4, 455705.7], [-3385.2, 455714.5], [-3398.5, 455748.8], [-3406.8, 455742.3], [-3415.2, 455752.5], [-3424.5, 455730.6], [-3440.3, 455732], [-3448.5, 455721.5], [-3463.9, 455728.2], [-3476.2, 455728.7], [-3478, 455709], [-3486.4, 455703.1], [-3501.7, 455692.7], [-3510.8, 455659.9], [-3534.5, 455610.7], [-3532.8, 455581.2], [-3520.8, 455552], [-3518.7, 455533.3], [-3521.9, 455517.9], [-3516.3, 455506]];
const SHORE = [[-3536.4, 455336], [-3508.9, 455306], [-3496.8, 455298.3], [-3492.6, 455305], [-3489.8, 455317.5], [-3477.7, 455306.1], [-3473.4, 455313.8]];
// a way cut into runs of about 45 m, so that only the steps beside the walker are drawn in full
function runs(k, L, o) { const out = []; let a = 0, len = 0; for (let i = 1; i < L.length; i++) { len += hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (len > 40 || i === L.length - 1) { const P = L.slice(a, i + 1), xs = P.map(p => p[0]), zs = P.map(p => p[1]), x = (min(...xs) + max(...xs)) / 2, z = (min(...zs) + max(...zs)) / 2; out.push({ k: k + a, x, z, r: hypot(max(...xs) - x, max(...zs) - z), P, t: 'steps', ...o }); a = i; len = 0; } } return out; }
const SITES = [...runs('up', UP, { w: 1.5, wood: 0 }), ...runs('down', DOWN, { w: 1.15, wood: 1 }), ...runs('shore', SHORE, { w: 1.1, wood: 0 }),
  { k: 'deck', t: 'deck', x: DECK.x, z: DECK.z, r: 14 }, { k: 'gate', t: 'gate', x: -3638, z: 455352, r: 12 }, { k: 'umutgae', t: 'umutgae', x: -3476, z: 455345, r: 40 }, { k: 'yongdu', t: 'look', x: -41150, z: 449437, r: 7 }, { k: 'canola', t: 'canola', x: -4712, z: 456160, r: 24 }];
export const sites = (d, x, z, r) => z < 43e4 ? [] : SITES.filter(s => hypot(s.x - x, s.z - z) < r + s.r);
const T = {
  // stone or timber steps on the slope, side beams, posts with a rope
  *steps(s, env, out) {
    const { far, near } = out, { P, w, wood } = s, S = []; let L = 0;
    for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]], l = hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l, n = max(1, Math.round(l / 2)); for (let j = i > 1 ? 1 : 0; j <= n; j++) { const x = a[0] + (b[0] - a[0]) * j / n, z = a[1] + (b[1] - a[1]) * j / n; let nx = -uz, nz = ux; if (j === n && P[i + 1]) { const c = P[i + 1], m = hypot(c[0] - b[0], c[1] - b[1]); nx -= (c[1] - b[1]) / m; nz += (c[0] - b[0]) / m; const q = hypot(nx, nz) || 1, k = 1 / max(.55, q / 2); nx = nx / q * k; nz = nz / q * k; } S.push({ x, z, nx, nz, l: L + l * j / n }); } L += l; yield; }
    for (const p of S) { p.y = max(...[-1, 0, 1].map(e => env.H(p.x + p.nx * w * e, p.z + p.nz * w * e))) + .14; } yield;
    for (let i = 1; i < S.length - 1; i++) S[i].y = max(S[i].y, (S[i - 1].y + S[i + 1].y) / 2);
    const at = (p, e, h) => [p.x + p.nx * w * e - s.x, p.y + h - 0, p.z + p.nz * w * e - s.z]; far.at(s.x, 0, s.z); near.at(s.x, 0, s.z);
    const C = wood ? WOOD : STEP;
    for (let i = 1; i < S.length; i++) {
      const a = S[i - 1], b = S[i], q = (h, e0, e1, c, o = far) => o.quad(at(a, e1, h), at(b, e1, h), at(b, e0, h), at(a, e0, h), c); q(0, -1, 1, tint(C, .86)); // the tread bed; z axis points right of the way
      for (const e of [-1, 1]) { const o = e * 1.09, u = [at(a, e, .06), at(b, e, .06)], v = [at(a, o, .06), at(b, o, .06)], d = [at(a, o, -1.3), at(b, o, -1.3)]; e > 0 ? far.quad(v[0], v[1], u[1], u[0], tint(C, .85)).quad(d[0], d[1], v[1], v[0], tint(C, .6)) : far.quad(u[0], u[1], v[1], v[0], tint(C, .85)).quad(v[0], v[1], d[1], d[0], tint(C, .6)); }
      const dy = b.y - a.y, n = max(1, min(14, Math.round(Math.abs(dy) / .17)));
      for (let k = 0; k < n; k++) { const m = t => ({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, y: a.y + dy * t, nx: a.nx + (b.nx - a.nx) * t, nz: a.nz + (b.nz - a.nz) * t }), c = tint(C, .92 + .16 * hash(i * 17 + k, s.x | 0, 3)), t0 = m(k / n), t1 = m((k + 1) / n), y = max(t0.y, t1.y) + .02; t0.y = t1.y = y; near.quad(at(t0, 1, 0), at(t1, 1, 0), at(t1, -1, 0), at(t0, -1, 0), c); const lowEnd = dy > 0 ? t0 : t1, r = Math.abs(dy) / n + .02; dy > 0 ? near.quad(at(lowEnd, 1, -r), at(lowEnd, 1, 0), at(lowEnd, -1, 0), at(lowEnd, -1, -r), tint(c, .82)) : near.quad(at(lowEnd, -1, -r), at(lowEnd, -1, 0), at(lowEnd, 1, 0), at(lowEnd, 1, -r), tint(c, .82)); }
      for (const e of [-1.05, 1.05]) { if (i % 2) far.bar(at(a, e, 0), at(a, e, 1.05), .05, .045, 4, POST); const j = min(S.length - 1, i + 1); if (i % 2) for (const h of [.95, .5]) near.bar(at(a, e, h), at(S[j], e, h), .022, .022, 3, ROPE); }
      if (i % 6 === 5) yield;
    }
    let a = 0; for (let i = 1; i < P.length; i++) { const p = P[i - 1], b = P[i], l = hypot(b[0] - p[0], b[1] - p[1]), Q = S.filter(q => q.l >= a - .01 && q.l <= a + l + .01).map(q => [q.l - a, q.y]); if (Q.length > 1) out.path(p[0], p[1], 0, atan2(-(b[1] - p[1]), b[0] - p[0]), Q, w); a += l; yield; }
  },
  // timber tiers that look into the bowl and at the sunrise beyond it
  *deck(s, env, out) {
    const { far, near } = out, yaw = atan2(IL.x - s.x, IL.z - s.z), y = DECK.y, W = 11; far.at(s.x, y, s.z, yaw); near.at(s.x, y, s.z, yaw);
    const Z = [-9, -7, -5.4, -3.8, -2.2, -.6, 1], H = i => .25 + (Z.length - 1 - i) * .42;
    for (let i = 0; i < Z.length; i++) { const z1 = Z[i + 1] ?? 9, d = z1 - Z[i], h = H(i); far.box(0, -2.4, Z[i] + d / 2, W * 2, h + 2.4, d, tint(WOOD, .8), { top: tint(WOOD, .92 + .1 * (i & 1)) }); for (let k = 1; k * .28 < d; k++) near.box(0, h, Z[i] + k * .28, W * 2, .006, .018, tint(WOOD2, .55)); near.box(0, h - .05, z1 + .01, W * 2, .07, .04, tint(ROPE, .9)); yield; }
    const rail = (ax, az, bx, bz, h0, h1) => { const l = hypot(bx - ax, bz - az), n = ceil(l / 1.8); for (let i = 0; i <= n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t, h = h0 + (h1 - h0) * t; far.box(x, h, z, .1, 1.15, .1, POST); } for (const h of [1.12, .75, .4]) far.bar([ax, h0 + h, az], [bx, h1 + h, bz], h > 1 ? .05 : .025, h > 1 ? .05 : .025, 4, h > 1 ? WOOD2 : POST); };
    rail(-W, 9, W, 9, .25, .25); rail(-W, 1, -W, 9, .25, .25); rail(W, 1, W, 9, .25, .25); rail(-W, -8.6, -W, 1, H(0), .25); rail(W, -8.6, W, 1, H(0), .25); yield;
    far.box(-7.5, .25, 8.3, .5, 1.05, .4, BAS2); near.box(-7.5, 1.28, 8.25, 1.5, .05, .8, STEP); // view board on a stone foot
    far.box(8.3, .25, 7.6, 1.3, 2.3, .42, BAS, { taper: .82 }); const fx = sin(yaw), fz = cos(yaw), q = [s.x + 8.3 * cos(yaw) + 7.6 * sin(yaw), s.z - 8.3 * sin(yaw) + 7.6 * cos(yaw)];
    for (const [t, h, u] of [['성산일출봉', 1.75, .5], ['정상 182m', 1.25, .4]]) out.text(t, q[0] - fx * .22, q[1] - fz * .22, -fx, -fz, u, y + .25 + h, .24, [.9, .89, .84]);
    const dx = fx, dz = fz, P = Z.map((z, i) => [z + 9, H(i)]); const Q = []; P.forEach(([t, h], i) => { if (i) Q.push([t - .05, P[i - 1][1]]); Q.push([t + .05, h]); }); Q.push([18, .25]); out.path(s.x - dx * 9, s.z - dz * 9, y, atan2(-dz, dx), Q, W - .1);
    // the way from the head of the stairs along the back, and on to the way down
  },
  // Yongduam: a railed stone terrace over the lava shore, the dragon's head beyond it, the name stone
  *look(s, env, out) {
    const { far, near } = out, yaw = atan2(YD.x - s.x, YD.z - s.z), c = cos(yaw), si = sin(yaw), W = (u, v) => [s.x + c * u + si * v, s.z - si * u + c * v]; let y = -9; for (const u of [-3.5, 0, 3.5]) for (const v of [-2.5, 0]) y = max(y, env.H(...W(u, v))); y += .12;
    far.at(s.x, y, s.z, yaw); near.at(s.x, y, s.z, yaw); far.box(0, -6, 0, 8, 6, 5, tint(BAS, .8), { top: STEP }); for (let i = 1; i < 4; i++) near.box(-4 + i * 2, 0, 0, .025, .006, 5, tint(STEP, .6)); for (const v of [-.8, .9]) near.box(0, 0, v, 8, .006, .025, tint(STEP, .6)); yield;
    for (const [a, b, d, e] of [[-3.9, 2.4, 3.9, 2.4], [-3.9, -1.4, -3.9, 2.4], [3.9, -1.4, 3.9, 2.4]]) { const n = ceil(hypot(d - a, e - b) / 1.75); for (let i = 0; i <= n; i++) far.box(a + (d - a) * i / n, 0, b + (e - b) * i / n, .16, 1.08, .16, BAS2); for (const h of [1, .62, .28]) far.bar([a, h, b], [d, h, e], h > .9 ? .055 : .03, h > .9 ? .055 : .03, 5, h > .9 ? WOOD2 : ROPE); } yield;
    far.box(-5.2, -.4, -1.8, 2, .35, .9, BAS2).rock(-5.2, -.1, -1.8, .85, 1.7, .4, BAS, { seed: 5, sides: 11, rows: 6, sunk: .1, rough: .14, smooth: true }).box(-5.2, .35, -2.06, 1, 1.05, .16, tint(BAS, .85)); const [tx, tz] = W(-5.2, -2.16); out.text('용두암', tx, tz, -si, -c, .8, y + .92, .36, [.92, .91, .86]); out.solid(...W(-5.2, -1.8), .9, y + 2);
    out.path(...W(0, -2.5), y, atan2(-c, si), [[0, 0], [5, 0]], 4);
  },
  // the canola plot: a low wall of loose basalt along the car park, the gap where people step in, the owner's painted board
  *canola(s, env, out) {
    const { far } = out, L = [[-4728, 456137], [-4726, 456145], [-4715, 456163], [-4704, 456169], [-4688, 456178], [-4676, 456182]]; let k = 0; far.at(s.x, 0, s.z);
    for (let i = 1; i < L.length; i++) { if (i === 3) continue; const [a, b] = [L[i - 1], L[i]], n = ceil(hypot(b[0] - a[0], b[1] - a[1]) / .7); for (let j = 0; j < n; j++) for (let r = 0; r < 2; r++, k++) { const t = (j + .5 + r * .4) / n, x = a[0] + (b[0] - a[0]) * t + 1.3, z = a[1] + (b[1] - a[1]) * t - 1.3; if (!env.free(x, z, .3)) continue; far.rock(x - s.x, env.H(x, z) + r * .36, z - s.z, .54, .32, .4, tint(BAS, .7 + .5 * hash(k, 2, 5)), { seed: k, sides: 5, rows: 2, sunk: .15, rough: .32 }); if (k % 8 === 7) yield; } }
    const x = -4709, z = 456162, y = env.H(x, z), yaw = 1.05, c = cos(yaw), si = sin(yaw); far.at(x, y, z, yaw); for (const e of [-.85, .85]) far.box(e, -.3, 0, .09, 2.1, .09, WOOD2); far.box(0, .75, .06, 2, 1, .05, [.9, .78, .2]); out.text('유채꽃밭', x + si * .1, z + c * .1, si, c, .9, y + 1.45, .36, INK); out.text('사진 촬영 1인 1,000원', x + si * .1, z + c * .1, si, c, .9, y + 1, .17, INK);
  },
  // basalt walls, the booth where tickets are sold, the name stone
  *gate(s, env, out) {
    const { far, near } = out, y = env.H(s.x, s.z), yaw = atan2(-3678 - s.x, 455341 - s.z), c = cos(yaw), si = sin(yaw), W = (u, v) => [s.x + c * u + si * v, s.z - si * u + c * v], g = (u, v) => env.H(...W(u, v)) - y; far.at(s.x, y, s.z, yaw); near.at(s.x, y, s.z, yaw);
    const wall = function* (u0, u1, v) { const n = ceil(Math.abs(u1 - u0) / .62); for (let i = 0; i < n; i++) for (let r = 0; r < 3; r++) { const u = u0 + (u1 - u0) * (i + .5 + (r & 1) * .4) / n; far.rock(u, g(u, v) + r * .4, v + (hash(i, r, 4) - .5) * .1, .38, .27, .3, tint(BAS, .8 + .5 * hash(i, r, 5)), { seed: i * 7 + r, sides: 5, rows: 2, sunk: .15, rough: .3 }); if (i % 5 === 4) yield; } };
    if (env.free(...W(-7.5, 0), 2.2)) { const b = g(-7.5, 0); far.box(-7.5, b - .5, 0, 5.2, 3.5, 3.2, WHITE).box(-7.5, b + 3, 0, 6.4, .28, 4.4, tint(BAS2, .9)).box(-7.5, b - .5, 1.64, 5.3, 1.45, .12, BAS); near.box(-7.5, b + 1.05, 1.62, 4.2, 1.2, .06, GLASS); for (const e of [-2.1, -.7, .7, 2.1]) near.box(-7.5 + e, b + 1.05, 1.66, .07, 1.2, .06, STEP); near.box(-7.5, b + .95, 1.8, 4.6, .06, .4, STEP); const [tx, tz] = W(-7.5, 1.66); out.text('매표소', tx, tz, si, c, .75, y + b + 2.42, .42, INK); out.solid(...W(-7.5, 0), 2.4, y + b + 3.2); } yield;
    if (env.free(...W(6.6, 0), 1.4)) { const b = g(6.6, 0); far.box(6.6, b - .4, 0, 3.6, .8, 1.5, BAS2).rock(6.6, b + .3, 0, 1.7, 1.45, .55, BAS, { seed: 12, sides: 12, rows: 6, sunk: .12, rough: .12, smooth: true }).box(6.6, b + .8, .36, 2.3, 1.1, .16, tint(BAS, .85)); const [tx, tz] = W(6.6, .46); out.text('성산일출봉', tx, tz, si, c, 1, y + b + 1.4, .4, [.92, .91, .86]); out.text('세계자연유산', tx, tz, si, c, .7, y + b + .98, .22, [.92, .91, .86]); out.solid(...W(6.6, 0), 1.5, y + b + 2.4); yield; }
    yield* wall(-14, -10.6, 0); yield* wall(8.8, 13, 0);
  },
  // the cove under the north wall: black lava shelf and boulders, floats and nets of the divers
  *umutgae(s, env, out) {
    const { far, near } = out; for (let i = 0; i < 90; i++) { const a = hash(i, 1, 61), x = -3506 + a * 80, z = 455318 + hash(i, 2, 61) * 130, h = env.H(x, z); if (h > 3.4 || h < -.6 || !env.free(x, z, .8) && env.cover(x, z) !== 3) continue; const r = .5 + 1.9 * hash(i, 3, 61) ** 2.4; (r > .9 ? far : near).at(x, max(h, -.3), z, a * 9).rock(0, 0, 0, r * 1.3, r * .7, r, tint(BAS, .55 + .5 * hash(i, 4, 61)), { seed: i, sides: 7, rows: 3, sunk: .35, rough: .38 }); if (i % 6 === 5) yield; }
    for (let i = 0; i < 9; i++) { const x = -3480 + (i % 3) * 1.1 + hash(i, 1, 62) * .4, z = 455322 + floor(i / 3) * 1.2 + hash(i, 2, 62) * .4, y = env.H(x, z); near.at(x, y, z, i).rock(0, 0, 0, .19, .17, .19, [.93, .4, .1], { seed: 3, sides: 8, rows: 4, sunk: .02, rough: .02, smooth: true }).rock(.1, 0, .32, .33, .12, .3, [.2, .32, .28], { seed: i, sides: 7, rows: 2, sunk: .2, rough: .3 }); } yield;
  },
};
export const build = (s, env, out) => T[s.t](s, env, out);
