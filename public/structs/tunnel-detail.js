import { hypot } from '../lib/hyp.js';
import { borePair } from './tunnel-pairs.js';
// Close-up finish of road tunnels and underpasses: portal face, arched lining, wall panels, inspection walkway,
// lamps, jet fans, safety equipment and lane signals. One mesh (one draw call) around the player only; the chunk
// worker (road-structs.js) still owns the shell, the collision and everything seen from farther away.
// Sizes follow common Korean road tunnel practice (extinguishers every 50 m, emergency phones every 200 m, exit
// signs every 50 m, wall panels to 3 m). None of them is surveyed for the individual tunnel: all are estimates.
const { min, max, abs, floor, ceil, sin, cos, PI } = Math;
const VMAX = 30000, IMAX = 45000;             // 15,000 triangles at most
const NEAR = 230, INSIDE = 190, MOUTH = 90, STEP = 45;

// Names the road-structures file does not carry. Portal position (either end, x, z in metres) and the public name.
const NAMES = [
  ['남산3호터널', 439.5, 1212.8, 462.1, 1179.1], ['남산1호터널', 2056.3, 2637.8, 2030.2, 2648.3],
  ['남산2호터널', 1052.9, 2445.9, 1050.1, 2442.6], ['홍지문터널', -533.1, -4384.6, -514, -4361.6],
  ['정릉터널', 1243.9, -4815.3, 1249.6, -4787.3], ['북악터널', 212.3, -5010.1, 228.5, -5034],
  ['구기터널', -2043.9, -4689.2, -2054.4, -4671.1], ['자하문터널', -1242.9, -2946, -1233.7, -2948.9],
  ['금화터널', -2566.4, -259.8, -2577.2, -275.9], ['상도터널', -2195.3, 6174.4, -2177.4, 6183.1],
  ['삼청터널', 377.6, -2988.1], ['우면산터널', 3019.2, 9305.9, 3011.2, 9308.9],
];
export function tunnelName(P) {
  for (const [nm, ...q] of NAMES) for (let i = 0; i < q.length; i += 2)
    for (const p of [P[0], P[P.length - 1]]) if (abs(p[0] - q[i]) < .3 && abs(p[1] - q[i + 1]) < .3) return nm;
}

// Linear colours
const TILE = [.43, .43, .395], TILE2 = [.38, .385, .355], BAND = [.06, .17, .23], LINE = [.50, .50, .47], CONC = [.19, .19, .18],
  LEDGE = [.21, .21, .20], DARK = [.015, .015, .017], STEEL = [.21, .225, .23], LAMP = [1, .93, .78], RED = [.42, .02, .015],
  GREEN = [.015, .42, .15], WHITE = [.62, .62, .60], YEL = [.62, .36, .02], BLACK = [.02, .02, .022], STONE = [.225, .212, .192],
  CAP = [.25, .245, .23], LEAF = [.038, .06, .024], ORANGE = [.70, .19, .02];
const mul = (c, f) => [c[0] * f, c[1] * f, c[2] * f];
const rnd = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };
// Ceiling height over the road, the same rule as tH() in road-structs.js
const cover = (d, top) => min(top, max(2.9, d - .7));

export function createTunnelDetail({ THREE, scene, streamer }) {
  let mesh, pos, nor, col, idx, nv = 0, ni = 0, ox = 0, oy = 0, oz = 0;
  let job = null, at = null, wasIn = null, cd = 0;
  const ground = (x, z) => streamer.terrainHeightAt?.(x, z) ?? 0;

  // ---- writer: positions relative to the build centre ----
  const vert = (x, y, z, nx, ny, nz, c, glow) => {
    const k = nv * 3, q = nv * 4;
    pos[k] = x - ox; pos[k + 1] = y - oy; pos[k + 2] = z - oz;
    nor[q] = nx * 127; nor[q + 1] = ny * 127; nor[q + 2] = nz * 127;
    col[q] = min(1, c[0]) * 255; col[q + 1] = min(1, c[1]) * 255; col[q + 2] = min(1, c[2]) * 255; col[q + 3] = 255 * (1 - glow);
    return nv++;
  };
  const room = (v, i) => nv + v <= VMAX && ni + i <= IMAX;
  // Four corners in order, facing the side of (fx, fy, fz)
  const quad = (a, b, c, d, fx, fy, fz, cl, glow = 0, cl2 = cl) => {
    let ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * nx + ny * ny + nz * nz < 1e-14) { vx = d[0] - a[0]; vy = d[1] - a[1]; vz = d[2] - a[2]; nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; }
    const L = Math.sqrt(nx * nx + ny * ny + nz * nz); if (L < 1e-9 || !room(4, 6)) return;
    const s = nx * fx + ny * fy + nz * fz < 0 ? -1 : 1; nx *= s / L; ny *= s / L; nz *= s / L;
    const i = vert(a[0], a[1], a[2], nx, ny, nz, cl, glow); vert(b[0], b[1], b[2], nx, ny, nz, cl, glow); vert(c[0], c[1], c[2], nx, ny, nz, cl2, glow); vert(d[0], d[1], d[2], nx, ny, nz, cl2, glow);
    const p = s > 0 ? 1 : 2, q = 3 - p;
    idx[ni] = i; idx[ni + 1] = i + p; idx[ni + 2] = i + q; idx[ni + 3] = i; idx[ni + 4] = i + p + 1; idx[ni + 5] = i + q + 1; ni += 6;
  };
  // Local frame: s along the road inward, o to the right of it, y up
  const frame = (x, z, y, ux, uz) => (s, o, h) => [x + ux * s - uz * o, y + h, z + uz * s + ux * o];
  // Box in a local frame. skip: letters of the faces left out (b bottom, t top, i inner end, f front end, l, r)
  const box = (F, ux, uz, s0, s1, o0, o1, h0, h1, c, skip = '', glow = 0) => {
    const has = k => !skip.includes(k);
    if (has('f')) quad(F(s0, o0, h0), F(s0, o1, h0), F(s0, o1, h1), F(s0, o0, h1), -ux, 0, -uz, c, glow);
    if (has('i')) quad(F(s1, o0, h0), F(s1, o1, h0), F(s1, o1, h1), F(s1, o0, h1), ux, 0, uz, c, glow);
    if (has('l')) quad(F(s0, o0, h0), F(s1, o0, h0), F(s1, o0, h1), F(s0, o0, h1), uz, 0, -ux, c, glow);
    if (has('r')) quad(F(s0, o1, h0), F(s1, o1, h0), F(s1, o1, h1), F(s0, o1, h1), -uz, 0, ux, c, glow);
    if (has('t')) quad(F(s0, o0, h1), F(s1, o0, h1), F(s1, o1, h1), F(s0, o1, h1), 0, 1, 0, c, glow);
    if (has('b')) quad(F(s0, o0, h0), F(s1, o0, h0), F(s1, o1, h0), F(s0, o1, h0), 0, -1, 0, mul(c, .7), glow);
  };

  // ---- cross section ----
  // Arch between the springing line and the crown: a flattened curve that keeps lorry height over the lanes
  const archPts = (h2, H, n, hl = h2) => {
    const rise = min(2.05, max(.25, H - 3.6)), sp = H - rise, A = [];
    for (let i = 0; i <= n; i++) {
      const a = PI * i / n, c = cos(a), t = abs(c) ** (2 / 2.7) * (c < 0 ? -1 : 1), y = sin(a) ** (2 / 2.7);
      A.push([(c < 0 ? hl : h2) * t, sp + rise * y]);
    }
    return [A, sp];
  };

  function info(tu) {
    if (tu.D) return tu.D;
    const D = [0]; for (let i = 1; i < tu.P.length; i++) D.push(D[i - 1] + hypot(tu.P[i][0] - tu.P[i - 1][0], tu.P[i][1] - tu.P[i - 1][1]));
    return tu.D = D;
  }
  const along = (tu, s) => {
    const D = info(tu), P = tu.P; let i = 1; while (i < D.length - 1 && D[i] < s) i++;
    const l = D[i] - D[i - 1] || 1, t = (s - D[i - 1]) / l;
    return { x: P[i - 1][0] + (P[i][0] - P[i - 1][0]) * t, z: P[i - 1][1] + (P[i][1] - P[i - 1][1]) * t, y: tu.Y[i - 1] + (tu.Y[i] - tu.Y[i - 1]) * t,
      ux: (P[i][0] - P[i - 1][0]) / l, uz: (P[i][1] - P[i - 1][1]) / l, s };
  };
  const nearS = (tu, x, z) => {
    const D = info(tu), P = tu.P; let best = 0, bd = 1e18;
    for (let i = 1; i < P.length; i++) {
      const dx = P[i][0] - P[i - 1][0], dz = P[i][1] - P[i - 1][1], l2 = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - P[i - 1][0]) * dx + (z - P[i - 1][1]) * dz) / l2));
      const d = (x - P[i - 1][0] - dx * t) ** 2 + (z - P[i - 1][1] - dz * t) ** 2; if (d < bd) { bd = d; best = D[i - 1] + (D[i] - D[i - 1]) * t; }
    }
    return best;
  };
  const len = tu => info(tu)[tu.P.length - 1];

  // ---- interior from sa to sb of one bore ----
  function* interior(tu, sa, sb, eye) {
    const mt = tu.t === 2, h2 = tu.w / 2 - .06, L = len(tu), top = mt ? 6.1 : 4.9;
    const hood = tu.hood ??= [0, 1].map(e => { // as hoodLength() in road-structs.js
      if (tu.ends[e].op || tu.ends[e].fit) return 0;
      let n = 13.4; for (; n < min(46, L / 2); n += 3) { const f = along(tu, e ? L - n : n); if (ground(f.x, f.z) - f.y >= 6.8) break; }
      return n;
    });
    const pair = tu.pair, open = pair?.open ? pair.side : 0;
    // half width on side sd: less where a neighbouring bore runs closer than one bore is wide
    const half = (f, sd) => pair && sd === pair.side ? max(.4, min(h2, pair.near(f.x, f.z) - (open ? .03 : .15))) : h2;
    const hAt = f => mt && (f.s < hood[0] && f.s >= tu.ends[0].s - .1 || L - f.s < hood[1]) ? top : cover(ground(f.x, f.z) - f.y, top);
    // Rings: joints and bends of the axis together
    const S = []; { const st = 6; for (let s = sa; s < sb - 2; s = floor(s / st + 1.0001) * st) S.push(s); S.push(sb); }
    const R = S.map(s => { const f = along(tu, s); f.H = min(hAt(f), hAt(along(tu, max(0, s - 3))), hAt(along(tu, min(L, s + 3)))) - .1; f.F = frame(f.x, f.z, f.y, f.ux, f.uz); f.r = half(f, 1); f.l = half(f, -1); return f; });
    // Smooth directions so neighbouring rings meet at a bend
    const N = mt ? 10 : 2, lw = .75, lr = .95, ll = .32;   // ledge width, height right (with rail) and left
    const wall = R.map(r => { const A = mt ? archPts(r.r, r.H, N, r.l) : [[[h2, r.H], [0, r.H], [-h2, r.H]], r.H];
      if (open) A[0].forEach((p, k) => { if ((p[0] * open > .01)) p[1] = r.H; if (k === (open > 0 ? 0 : N)) p[1] = r.H; });
      return { A: A[0], sp: A[1] }; });
    for (let i = 1; i < R.length; i++) {
      if (i % 2 === 0) yield;
      const a = R[i - 1], b = R[i], wa = wall[i - 1], wb = wall[i], n = floor(a.s / 6), far = abs(a.s - eye) > 100;
      const seg = (oa, ha, ob, hb, oc, hc, od, hd, fx, c, g, c2) => quad(a.F(0, oa, ha), b.F(0, ob, hb), b.F(0, oc, hc), a.F(0, od, hd), ...fx, c, g, c2);
      if (open) { // one tube carrying both directions: close the step where the two halves differ in height
        const da = a.y - pair.level(a.x, a.z), db = b.y - pair.level(b.x, b.z), o = open * ((open > 0 ? a.r : a.l) - .1), O = open * ((open > 0 ? b.r : b.l) - .1);
        if (max(da, db) > .02) {
          seg(o, a.H, O, b.H, O, b.H - max(0, db) - .25, o, a.H - max(0, da) - .25, [a.uz * open, 0, -a.ux * open], mul(CONC, .5), .08);
          seg(o, .02, O, .02, O, -max(0, db) - .1, o, -max(0, da) - .1, [-a.uz * open, 0, a.ux * open], mul(CONC, .8), .06);
        }
      }
      for (const sd of [1, -1]) {
        if (sd === open) continue;
        const o = sd * (sd > 0 ? a.r : a.l), O = sd * (sd > 0 ? b.r : b.l), j0 = O - sd * lw, inn = [a.uz * sd, 0, -a.ux * sd], up = [0, 1, 0], lh = sd > 0 ? lr : ll, i0 = o - sd * lw;
        const pt = min(3, wa.sp, wb.sp), sh = .94 + .1 * rnd(n * 2 + sd);
        // ledge: face, painted edge, top
        seg(i0, 0, j0, 0, j0, lh, i0, lh, inn, mul(LEDGE, .72), .10, LEDGE);
        seg(i0, lh, j0, lh, O, lh, o, lh, up, mul(LEDGE, 1.05), .12);
        seg(i0 - sd * .34, .03, j0 - sd * .34, .03, j0 - sd * .04, .03, i0 - sd * .04, .03, up, [.05, .05, .055], 0);   // gutter
        // panels: road film low down, clean above, coloured band and trim at 3 m
        seg(o, lh, O, lh, O, 1.5, o, 1.5, inn, mul(TILE, .74 * sh), .20, mul(TILE, sh));
        seg(o, 1.5, O, 1.5, O, pt - .32, o, pt - .32, inn, mul(TILE, sh), .30, mul(TILE2, sh));
        seg(o, pt - .32, O, pt - .32, O, pt - .1, o, pt - .1, inn, BAND, .30);
        seg(o - sd * .05, pt - .1, O - sd * .05, pt - .1, O - sd * .05, pt, o - sd * .05, pt, inn, LINE, .25);
        if (wa.sp > pt + .02 || wb.sp > pt + .02) seg(o, pt, O, pt, O, wb.sp, o, wa.sp, inn, mul(CONC, .85), .13, mul(CONC, .8));
        // panel joints, every 3 m close by
        if (!far) for (const t of [0, .5]) {
          const f = t ? along(tu, (a.s + b.s) / 2) : a, G = t ? frame(f.x, f.z, f.y, f.ux, f.uz) : a.F, q = (t ? (o + O) / 2 : o) - sd * .02;
          quad(G(-.025, q, lh), G(.025, q, lh), G(.025, q, pt - .1), G(-.025, q, pt - .1), ...inn, mul(TILE, .35), .08);
        }
        // handrail along the higher ledge
        if (sd > 0) {
          const r = i0 + .06, r1 = j0 + .06;
          for (const h of far ? [1.95] : [1.95, 1.5]) { seg(r, h - .04, r1, h - .04, r1, h + .02, r, h + .02, inn, STEEL, .12); seg(r, h + .02, r1, h + .02, r1 + .05, h + .02, r + .05, h + .02, up, STEEL, .12); }
          if (!far) for (const t of [0, .333, .667]) { const f = along(tu, a.s + (b.s - a.s) * t), G = frame(f.x, f.z, f.y, f.ux, f.uz); const q = r + (r1 - r) * t; box(G, f.ux, f.uz, -.025, .025, q, q + .05, lr, 1.95, STEEL, 'btr', .1); }
          else { box(a.F, a.ux, a.uz, -.03, .03, r, r + .05, lr, 1.95, STEEL, 'btr', .1); }
        }
      }
      // Lining. Soot darkens the crown; the haunches catch the lamps
      const A = wa.A, B = wb.A, M = A.length - 1;
      for (let k = 0; k < M; k++) {
        const f = q => { const t = abs(q / M * 2 - 1); return mt ? .42 + .5 * t * t : .55 + .25 * t; }, g = mt ? .05 + .09 * abs((k + .5) / M * 2 - 1) : .09;
        const m = (A[k][0] + A[k + 1][0]) / 2, sh = 1 - .1 * rnd(n + k * 7);
        seg(A[k][0], A[k][1], B[k][0], B[k][1], B[k + 1][0], B[k + 1][1], A[k + 1][0], A[k + 1][1], [a.uz * m * .1, -1, -a.ux * m * .1], mul(CONC, f(k) * sh), g, mul(CONC, f(k + 1) * sh));
        // construction joint
        if (!far && mt && i % 2) { const j = (p, s) => a.F(s, p[0] * .996, p[1] - .02); quad(j(A[k], -.04), j(A[k], .04), j(A[k + 1], .04), j(A[k + 1], -.04), a.uz * m * .1, -1, -a.ux * m * .1, mul(CONC, .16), .02); }
      }
    }
    yield;
    for (const [r, e, q] of [[R[0], 0, -1], [R[R.length - 1], 1, 1]]) if (abs(r.s - tu.ends[e].s) < .1) for (const sd of [1, -1]) if (sd !== open) {
      const h = sd > 0 ? lr : ll, o = sd * (sd > 0 ? r.r : r.l), i = o - sd * lw; quad(r.F(0, i, 0), r.F(0, o, 0), r.F(0, o, h), r.F(0, i, h), r.ux * q, 0, r.uz * q, LEDGE);
    }
    // Lamps: one continuous row on each side of the crown, closer together behind the mouth
    const lo = mt ? h2 * .5 : h2 * .62;
    for (let s = ceil(sa / 4) * 4 + .5, n = 0; s < sb; n++) {
      const f = along(tu, s), H = hAt(f) - .1, G = frame(f.x, f.z, f.y, f.ux, f.uz), mouth = min(s - tu.ends[0].s, tu.ends[1].s - s) < 36, far = abs(s - eye) > 110;
      const h = mt ? archPts(h2, H, 2)[1] + min(2.05, max(.25, H - 3.6)) * (1 - .5 ** 2.7) ** (1 / 2.7) : H;
      for (const o of [lo, -lo]) if (abs(o) < half(f, o > 0 ? 1 : -1) - .3) box(G, f.ux, f.uz, 0, far ? 2.2 : 1.5, o - .17, o + .17, h - .2, h - .06, LAMP, far ? 'tfi' : 't', .97);
      s += mouth ? 2 : 4; if (n % 24 === 23) yield;
    }
    const each = (d, off, fn) => { for (let s = ceil((sa - off) / d) * d + off; s < sb; s += d) if (s > tu.ends[0].s + 6 && s < tu.ends[1].s - 6 && abs(s - eye) < 170) { const f = along(tu, s); fn(frame(f.x, f.z, f.y, f.ux, f.uz), f, hAt(f) - .1); } };
    const right = open !== 1, left = open !== -1;
    // Extinguisher and hydrant cabinet (right), every 50 m: steel frame round a dark recess, red door, lit sign above
    if (right) each(50, 18, (G, f) => {
      const o = half(f, 1) - .02, x = [f.uz, 0, -f.ux];
      const p = (s0, s1, y0, y1, d, c, g) => quad(G(s0, o - d, y0), G(s1, o - d, y0), G(s1, o - d, y1), G(s0, o - d, y1), ...x, c, g);
      p(-.95, .95, 1.05, 2.2, .03, STEEL, .15); p(-.87, -.02, 1.12, 2.13, .05, RED, .35); p(.05, .87, 1.12, 2.13, .05, mul(RED, .8), .3);
      p(-.62, -.3, 1.55, 1.85, .07, WHITE, .5); p(.12, .3, 1.55, 1.7, .07, WHITE, .3);
      box(G, f.ux, f.uz, -.5, .5, o - .22, o, 2.32, 2.62, RED, 'r', .85);
    });
    // Emergency phone booth every 200 m
    if (right) each(200, 43, (G, f) => {
      const o = half(f, 1) - .02;
      box(G, f.ux, f.uz, -.55, .55, o - .3, o, .95, 2.55, ORANGE, 'rb', .3);
      box(G, f.ux, f.uz, -.4, .4, o - .33, o - .3, 1.15, 2.1, [.05, .06, .07], 'rb', .1);
      box(G, f.ux, f.uz, -.16, .16, o - .45, o - .33, 1.45, 1.85, YEL, 'r', .4);
      box(G, f.ux, f.uz, -.6, .6, o - .5, o - .1, 2.65, 2.95, ORANGE, 'r', .9);
    });
    // Exit sign every 50 m (left): green box, white arrow towards the nearer mouth
    if (left) each(50, 31, (G, f) => {
      const o = .02 - half(f, -1), way = f.s < L / 2 ? -1 : 1, x = [-f.uz, 0, f.ux], p = (a, b, c, d, cl) => quad(G(a[0], o + .1, a[1]), G(b[0], o + .1, b[1]), G(c[0], o + .1, c[1]), G(d[0], o + .1, d[1]), ...x, cl, .95);
      box(G, f.ux, f.uz, -.6, .6, o, o + .08, 1.5, 1.95, GREEN, 'l', .9);
      p([-.42 * way, 1.68], [.12 * way, 1.68], [.12 * way, 1.77], [-.42 * way, 1.77], WHITE);
      p([.1 * way, 1.57], [.45 * way, 1.725], [.45 * way, 1.725], [.1 * way, 1.88], WHITE);
    });
    yield;
    // Jet fans in pairs under the crown of the long bores
    if (mt && L > 700) each(120, 70, (G, f, H) => {
      if (H < 5.8) return;
      for (const o of [-1.15, 1.15]) {
        const r = .52, y = H - .28 - r, n = 10, ring = (s, q) => k => G(s, o + cos(2 * PI * k / n) * q, y + sin(2 * PI * k / n) * q), A = ring(-1.9, r), B = ring(1.9, r), a = ring(-1.9, r * .8), b = ring(1.9, r * .8);
        for (let k = 0; k < n; k++) {
          const c = cos(2 * PI * (k + .5) / n), v = sin(2 * PI * (k + .5) / n), d = [-f.uz * c, v, f.ux * c];
          quad(A(k), B(k), B(k + 1), A(k + 1), ...d, STEEL, .10);
          quad(A(k), A(k + 1), a(k + 1), a(k), -f.ux, 0, -f.uz, mul(STEEL, 1.2), .12); quad(B(k), B(k + 1), b(k + 1), b(k), f.ux, 0, f.uz, mul(STEEL, 1.2), .12);
          quad(a(k), a(k + 1), G(-1.8, o, y), G(-1.8, o, y), -f.ux, 0, -f.uz, DARK); quad(b(k), b(k + 1), G(1.8, o, y), G(1.8, o, y), f.ux, 0, f.uz, DARK);
        }
        for (const s of [-1.2, 1.2]) box(G, f.ux, f.uz, s - .05, s + .05, o - .3, o + .3, y + r * .8, H - .02, STEEL, 'tb', .05);
      }
    });
    // Lane signals inside, shown to both directions of view
    each(200, 100, (G, f, H) => { if (H > 5.6 && !open) signals(G, f, tu.w / 2, H - .95, tu.ends[0].out ? 1 : 0, 0); });
  }

  // Lane control signals: black housings, a green arrow over open lanes, a red cross over closed ones.
  // out: 1 when the bore leads out towards this viewer (red cross from outside), 0 when it is entered here, 2 two-way
  function signals(G, f, half, y, out, s) {
    let n = max(2, Math.round((half * 2 - 2.6) / 3.5)); if (out === 2) n += n % 2;
    const lw = 3.45, x = [-f.ux, 0, -f.uz];
    for (let k = 0; k < n; k++) {
      const o = (k - (n - 1) / 2) * lw, stop = out === 2 ? o < 0 : out;
      box(G, f.ux, f.uz, s, s + .22, o - .4, o + .4, y, y + .72, BLACK, '', .02);
      const p = (a, b, c, d) => quad(G(s - .02, o + a[0], y + .36 + a[1]), G(s - .02, o + b[0], y + .36 + b[1]), G(s - .02, o + c[0], y + .36 + c[1]), G(s - .02, o + d[0], y + .36 + d[1]), ...x, stop ? [1, .05, .03] : [.08, 1, .3], 1);
      if (stop) { p([-.27, -.21], [-.21, -.27], [.27, .21], [.21, .27]); p([.27, -.21], [.21, -.27], [-.27, .21], [-.21, .27]); }
      else { p([-.05, .27], [.05, .27], [.05, -.1], [-.05, -.1]); p([-.24, -.04], [.24, -.04], [0, -.28], [0, -.28]); }
    }
  }

  // ---- portal ----
  function* portal(a, all) {
    const tu = a.tu, mt = tu.t === 2, g = ground(a.x, a.z), { ux, uz } = a, out = [-ux, 0, -uz], m2 = a.wide || 0, mid = m2 / 2;
    // two bores closer than their width share one wide face, centred between them
    const G = frame(a.x - uz * mid, a.z + ux * mid, a.y, ux, uz);
    const w = a.w + abs(m2), W = tu.w + abs(m2), H = mt && !a.op ? 6.1 : cover(g - a.y, mt ? 6.1 : 4.9);
    // face: half width, top, front plane; opening: half width
    const boxy = !mt || a.op, fh = boxy ? w / 2 + (mt ? .25 : .6) : W / 2 + 4.5, top = boxy ? max(H + .6, g + 1 - a.y) : 10, s0 = boxy ? -.8 : -1, h2 = boxy ? w / 2 - (mt ? .02 : -.2) : W / 2 - .1;
    const seed = a.x * .37 + a.z * .11, stone = mt && L(tu) < 2200 && !/^(홍지문|정릉|우면산|월드컵)/.test(tu.nm || '');
    const face = (o0, o1, y0, y1, s, c, gl = 0, c2) => quad(G(s, o0, y0), G(s, o1, y0), G(s, o1, y1), G(s, o0, y1), ...out, c, gl, c2);
    const base = stone ? STONE : CAP;
    if (mt) {
      const N = 14, [A, sp] = archPts(h2, H - .1, N), back = s0 - .04, rw = min(.75, max(.3, top - H - .1)), sr = s0 - .3;
      // backing sheet from the arch to the top of the face (dark joints between the stones)
      for (let k = 0; k < N; k++) quad(G(back, A[k][0], A[k][1]), G(back, A[k + 1][0], A[k + 1][1]), G(back, A[k + 1][0], top), G(back, A[k][0], top), ...out, mul(base, stone ? .42 : .9));
      if (fh > h2 + .1) for (const sd of [1, -1]) face(sd * h2, sd * fh, -1.9, top, back, mul(base, stone ? .42 : .9));
      // courses of stone, or cast panels with a wide joint
      const bw = stone ? 1.35 : 3, bh = stone ? .62 : 1.9, vr = stone ? .3 : .07, j = stone ? .025 : .03;
      const inArch = (o, y) => { if (abs(o) >= h2 + rw) return false; if (y <= sp) return true; const t = min(1, abs(o) / (h2 + rw * .6)); return y < sp + (H - .1 - sp + rw * .7) * max(0, 1 - t ** 2.7) ** (1 / 2.7); };
      for (let r = boxy ? 0 : -ceil(1.8 / bh), y = r * bh; y < top - .3; r++, y += bh) {
        if (r % 3 === 0) yield;
        const sh = stone && r % 2 ? bw / 2 : 0;
        for (let o = -ceil(fh / bw) * bw - sh; o < fh; o += bw) {
          let o0 = max(-fh, o + j), o1 = min(fh, o + bw - j); const y1 = min(top, y + bh - j), leg = h2 + rw;
          if (y1 <= sp + .3) { if (o0 + o1 > 0) o0 = max(o0, leg); else o1 = min(o1, -leg); } // beside the legs of the ring
          if (o1 - o0 < .12 || inArch(o0, y) && inArch(o1, y) && inArch((o0 + o1) / 2, y1)) continue;
          // stones cut by the arch end at the ring: keep their part above or beside it
          if (inArch(o0, y) || inArch(o1, y) || inArch((o0 + o1) / 2, y)) {
            for (let q = 0; q < 2; q++) { const b0 = o0 + (o1 - o0) * q / 2, b1 = o0 + (o1 - o0) * (q + 1) / 2; let yy = y; while (yy < y1 - .08 && (inArch(b0, yy) || inArch(b1, yy))) yy += .08; if (yy < y1 - .08) face(b0, b1, yy, y1, s0 - .1, mul(base, 1 - vr * .55 + vr * rnd(seed + r * 13 + o))); }
            continue;
          }
          const v = 1 - vr * .55 + vr * rnd(seed + r * 13.7 + o * 3.1), drip = y > top - 2.2 ? .82 : y < 1 ? .72 : 1;
          face(o0, o1, y, y1, s0 - .1, mul(base, v * (y < 1 ? .8 : 1)), 0, mul(base, v * drip));
        }
      }
      yield;
      // ring: wedge stones with a proud face, soffit back to the lining, keystone
      const ringPt = (k, d) => { const p = A[k], c = PI * k / N, n = [cos(c), max(0, sin(c)) * 1.15], l = hypot(n[0], n[1]) || 1; return [p[0] + n[0] / l * d, p[1] + n[1] / l * d]; };
      for (let k = 0; k < N; k++) {
        const key = k === N / 2 || k === N / 2 - 1, d = rw * (key ? 1.18 : 1), s = sr - (key ? .1 : 0), p0 = ringPt(k, 0), p1 = ringPt(k + 1, 0), q0 = ringPt(k, d), q1 = ringPt(k + 1, d);
        if (!stone && key) { q0[1] = min(q0[1], top); q1[1] = min(q1[1], top); }
        const c = mul(CAP, stone ? .92 + .16 * (k % 2) : 1), m = (p0[0] + p1[0]) / 2;
        quad(G(s, ...p0), G(s, ...p1), G(s, ...q1), G(s, ...q0), ...out, c);
        quad(G(s, ...p0), G(s, ...p1), G(.4, ...p1), G(.4, ...p0), uz * m * .2, -1, -ux * m * .2, mul(CAP, .6), .03);
        quad(G(s, ...q0), G(s, ...q1), G(s0, ...q1), G(s0, ...q0), -uz * m * .2, 1, ux * m * .2, mul(CAP, .95));
      }
      // legs of the ring down to the kerb, chevron boards on them
      for (const sd of [1, -1]) {
        const o0 = sd * h2, o1 = sd * (boxy ? min(fh + .3, h2 + rw) : h2 + rw);
        face(o0, o1, boxy ? -.6 : -1.9, sp, sr, mul(CAP, .7), 0, CAP);
        quad(G(sr, o0, -.6), G(.4, o0, -.6), G(.4, o0, sp), G(sr, o0, sp), uz * sd, 0, -ux * sd, mul(CAP, .7));
        if (!boxy) quad(G(sr, o1, -.6), G(s0, o1, -.6), G(s0, o1, sp), G(sr, o1, sp), -uz * sd, 0, ux * sd, mul(CAP, .8));
        chevrons(sd * (h2 + .02), sd * (h2 + min(.5, rw - .06) * (boxy ? .55 : 1)), .7, 2.3, sr - .03, sd);
      }
      yield;
    } else {
      // underpass: beam over the opening with a hazard edge, joints, chevrons on the abutments
      face(-fh, fh, H, top, s0 - .03, mul(CAP, .8), 0, mul(CAP, .95));
      for (const sd of [1, -1]) face(sd * (W / 2 - .1), sd * (w / 2 + .66), -.3, H, -.02, mul(CAP, .7), 0, mul(CAP, .85));
      for (let o = -fh + 2.4; o < fh; o += 2.4) face(o - .02, o + .02, H + .5, top, s0 - .05, mul(CAP, .3));
      const n = ceil(fh * 2 / .9); for (let k = 0; k < n; k++) { const b = -fh + k * fh * 2 / n, e = fh * 2 / n, t = min(.35, e); quad(G(s0 - .06, b, H + .02), G(s0 - .06, min(fh, b + e), H + .02), G(s0 - .06, min(fh, b + e + (k < n - 1 ? t : 0)), H + .42), G(s0 - .06, b + (k ? t : 0), H + .42), ...out, k % 2 ? YEL : BLACK, .1); }
    }
    function chevrons(o0, o1, y0, y1, s, sd) {
      const n = 6, h = (y1 - y0) / n; for (let k = 0; k < n; k++) { const b = y0 + k * h; quad(G(s, o0, b), G(s, o1, b + .12), G(s, o1, b + h + .12), G(s, o0, b + h), ...out, k % 2 ? YEL : BLACK, .08); }
    }
    // coping with a drip edge, low steel fence on it
    const cw = fh + (boxy ? .75 : .35);
    box(G, ux, uz, s0 - .32, boxy ? .1 : .7, -cw, cw, top - .02, top + .3, CAP);
    box(G, ux, uz, s0 - .2, s0, -cw + .1, cw - .1, top - .24, top - .02, mul(CAP, .75), 'ti');
    const n = ceil(cw / 1.1), st = cw * 2 / n / 1;
    for (let k = 0; k <= n; k++) box(G, ux, uz, s0 + .1, s0 + .15, -cw + .1 + k * (st - .2 / n), -cw + .15 + k * (st - .2 / n), top + .3, top + 1.35, [.10, .22, .14], 'tb');
    for (const y of [.75, 1.3]) box(G, ux, uz, s0 + .1, s0 + .15, -cw + .1, cw - .1, top + y, top + y + .05, [.10, .22, .14], 'lr');
    yield;
    // twin bore: from outside, the bore on the right is the one to enter (right-hand traffic)
    let twin = null, td = 60; for (const b of all) if (b !== a && b.t === a.t && b.tu !== tu && b.tu !== a.mate?.tu) { const d = hypot(b.x - a.x, b.z - a.z); if (d < td && b.ux * ux + b.uz * uz > .8) { td = d; twin = b; } }
    const side = twin ? (twin.x - a.x) * -uz + (twin.z - a.z) * ux : 0, exit = twin ? (side > 0 ? 1 : 0) : 2;
    a.exit = exit;
    if (mt && H > 5.4 && top > H + (boxy && tu.nm ? 2.3 : 1)) { box(G, ux, uz, s0 - .62, s0 - .5, -h2 * .8, h2 * .8, H + .98, H + 1.06, STEEL, ''); signals(G, a, W / 2, H + .22, m2 ? 2 : exit, s0 - .72); }
    // planted top, only over the natural ground behind the face
    const m = mt ? Math.round(cw * 1.5) : 0; // a street runs over an underpass
    for (let k = 0; k < m; k++) {
      const o = -cw + (k + .5) * cw * 2 / m, q = rnd(seed + k), s = (boxy ? .9 : 1.5) + q * 1.5, h = boxy ? ground(...(p => [p[0], p[2]])(G(s, o, 0))) - a.y : max(7.6, top - .9), r = .55 + .5 * rnd(seed - k), c = mul(LEAF, .8 + .7 * rnd(seed + k * 3));
      if (boxy) { const e = G(s, o, 0), r0 = streamer.nearestRoad?.(e[0], e[2], 9); if (h < H + .5 || r0 && hypot(r0.x - e[0], r0.z - e[2]) < 8) continue; }
      const T = G(s, o, max(h, top - 1) + r * 1.5), K = 6, rg = e => G(s + cos(2 * PI * e / K) * r * (.8 + .4 * rnd(e % K + k)), o + sin(2 * PI * e / K) * r * 1.2, max(h, top - 1) + .35 * r), lo = e => { const p = rg(e); p[1] -= r + .3; return p; };
      for (let e = 0; e < K; e++) { const x = cos(2 * PI * (e + .5) / K), z = sin(2 * PI * (e + .5) / K), d = [ux * x - uz * z, .5, uz * x + ux * z]; quad(rg(e), rg(e + 1), T, T, ...d, c, 0, mul(c, 1.7)); quad(lo(e), lo(e + 1), rg(e + 1), rg(e), ...d, mul(c, .5), 0, c); }
    }
    // wing walls of a face in the open hillside: stepped down and away, clear of the twin bore and of any street
    if (!boxy) for (const sd of [1, -1]) {
      if (twin && side * sd > 0 && td < 60) {
        // the wall between two bores
        const gap = abs(side) / 1 - fh * 2, ds = (twin.x - a.x) * ux + (twin.z - a.z) * uz;
        if (sd > 0 && gap > .3 && gap < 12 && abs(ds) < 3) box(G, ux, uz, s0 + .05 + max(0, ds), .4 + max(0, ds), fh, fh + gap, -1.2, top - .6, mul(base, .8), 'lrb');
        continue;
      }
      const K = 4, len = 8, pt = k => { const s = s0 - len * k / K, o = sd * (fh + 1.1 * k); return [s, o]; };
      const e = G(...pt(K), 0), road = streamer.nearestRoad?.(e[0], e[2], 9);
      if (road && hypot(road.x - e[0], road.z - e[2]) < 7) continue;
      for (let k = 0; k < K; k++) {
        const [sa, oa] = pt(k), [sb, ob] = pt(k + 1), h = top - .4 - k * 1.9, h1 = h - 1.9, q = G(sb, ob, 0), low = min(-.3, ground(q[0], q[2]) - a.y - .4), t = .45 * sd, i = [uz * sd, 0, -ux * sd];
        quad(G(sa, oa, low), G(sb, ob, low), G(sb, ob, h1), G(sa, oa, h), ...i, mul(base, .7), 0, base);
        quad(G(sa, oa + t, low), G(sb, ob + t, low), G(sb, ob + t, h1), G(sa, oa + t, h), -i[0], 0, -i[2], mul(base, .8));
        quad(G(sa, oa - t * .3, h), G(sb, ob - t * .3, h1), G(sb, ob + t * 1.3, h1), G(sa, oa + t * 1.3, h), 0, 1, 0, CAP);
        if (k === K - 1) quad(G(sb, ob, low), G(sb, ob + t, low), G(sb, ob + t, h1), G(sb, ob, h1), ...out, base);
      }
    }
  }
  const L = tu => len(tu);

  // ---- build: portals first, then the bores, spread over frames ----
  function* build(P, inT, portals) {
    nv = ni = 0; ox = floor(P.x); oy = floor(P.y); oz = floor(P.z);
    const list = portals.filter(a => a.d < NEAR && !a.plain && !a.tu.bare).sort((a, b) => a.d - b.d).slice(0, 6), done = new Set();
    const lined = function* (tu, sa, sb, eye) { sa = max(sa, tu.ends[0].s); sb = min(sb, tu.ends[1].s); if (sb - sa > 6) yield* interior(tu, sa, sb, eye); };
    if (inT) { const s = nearS(inT, P.x, P.z); done.add(inT); yield* lined(inT, s - INSIDE, s + INSIDE, s); }
    for (const a of list) {
      if (a.face !== false) yield* portal(a, portals);
      yield;
      if (done.has(a.tu)) continue;
      const first = a === a.tu.ends[0].a, m = a.d < 110 ? MOUTH : 40, e = a.tu.ends[first ? 0 : 1].s;
      yield* lined(a.tu, first ? e : e - m, first ? e + m : e, e);
      yield;
    }
  }
  function material() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: .02 });
    // the alpha channel carries how much of the colour is lamp light (baked), not transparency
    m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\nfloat tunGlow=1.-vColor.a;totalEmissiveRadiance+=vColor.rgb*(1.5*tunGlow+1.7*smoothstep(.8,1.,tunGlow));diffuseColor.a=1.;'); };
    m.customProgramCacheKey = () => 'tunnel-detail-1';
    return m;
  }
  function init() {
    pos = new Float32Array(VMAX * 3); nor = new Int8Array(VMAX * 4); col = new Uint8Array(VMAX * 4); idx = new Uint16Array(IMAX);
    const g = new THREE.BufferGeometry(), at = (a, n, z) => new THREE.BufferAttribute(new a.constructor(a.length), n, z);
    g.setAttribute('position', at(pos, 3)); g.setAttribute('normal', at(nor, 4, true)); g.setAttribute('color', at(col, 4, true)); g.setIndex(at(idx, 1));
    g.setDrawRange(0, 0); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
    mesh = new THREE.Mesh(g, material()); mesh.name = 'tunnel-detail'; mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.visible = false;
    mesh.userData.ownMat = true; scene.add(mesh);
  }
  function show() {
    const g = mesh.geometry, put = (a, b, n) => { a.array.set(b.subarray(0, n)); a.clearUpdateRanges?.(); a.addUpdateRange?.(0, n); a.needsUpdate = true; };
    put(g.attributes.position, pos, nv * 3); put(g.attributes.normal, nor, nv * 4); put(g.attributes.color, col, nv * 4); put(g.index, idx, ni);
    g.setDrawRange(0, ni); let r = 0; for (let i = 0; i < nv * 3; i += 3) r = max(r, pos[i] ** 2 + pos[i + 1] ** 2 + pos[i + 2] ** 2);
    g.boundingSphere.radius = r ** .5; mesh.position.set(ox, oy, oz); mesh.updateMatrix(); mesh.matrixWorldNeedsUpdate = true; mesh.visible = ni > 0;
  }

  let ready = false, more = null;
  function* prepare(portals, tunnels, special) {
    const tubes = tunnels.filter(t => t.t === 2);
    for (const tu of tunnels) if (tu.t !== 8) tu.ends = [null, null];
    for (const a of portals) {
      const tu = a.tu; if (tu.t === 8) continue;
      const end = hypot(a.x - tu.P[0][0], a.z - tu.P[0][1]) > hypot(a.x - tu.P.at(-1)[0], a.z - tu.P.at(-1)[1]) ? 1 : 0;
      yield;
      tu.ends[end] = { a, op: a.op, s: a.op ? nearS(tu, a.x, a.z) : end ? len(tu) : 0 };
    }
    for (const a of portals) {
      yield;
      if (a.tu.t === 8 || !a.tu.ends[0] || !a.tu.ends[1]) { a.plain = true; continue; }
      // two bores joined under ground: no face between them
      a.face = !portals.some(b => abs(b.x - a.x) < 4 && b !== a && b.tu !== a.tu && hypot(b.x - a.x, b.z - a.z) < 4 && b.ux * a.ux + b.uz * a.uz < -.5);
    }
    for (const tu of tunnels) { if (tu.ends) tu.pair = tu.t === 2 ? borePair(tubes, tu) : null; yield; }
    for (const a of portals) {
      const d = a.tu.ends && special(a); if (!d) continue;
      a.plain = true; if (d === Infinity) a.tu.bare = true; else { const e = a.tu.ends.find(q => q?.a === a); e.s += e === a.tu.ends[0] ? d : -d; e.fit = true; }
    }
    for (const a of portals) if (!a.plain && a.tu.pair && !a.mate) for (const b of portals) {
      if (b.plain || b.tu.P !== a.tu.pair.P || b.ux * a.ux + b.uz * a.uz < .8) continue;
      const dx = b.x - a.x, dz = b.z - a.z, o = -dx * a.uz + dz * a.ux, s = dx * a.ux + dz * a.uz;
      if (abs(o) > a.tu.w + 1 || abs(s) > 14) continue;
      a.mate = b; b.mate = a; const front = s >= 0 ? a : b, back = s >= 0 ? b : a;
      front.wide = front === a ? o : -((a.x - b.x) * b.uz - (a.z - b.z) * b.ux); back.face = false;
    }
  }
  return {
    get mesh() { return mesh; }, get busy() { return !!job; }, get ready() { return ready && !job?.first; },
    // special(a): metres of bore to leave alone behind a hand-fitted mouth, Infinity for the whole bore, 0 elsewhere
    // Tunnels that come and go with the country around the player. Give all of them each time: pairs are found among them.
    add(portals, tunnels) { more = [portals, tunnels]; },
    relevel() { at = null; },
    update(dt, P, inT, portals, tunnels, special) {
      if (!ready) { ready = true; job = prepare(portals, tunnels, special); job.first = true; }
      if (job) {
        const t0 = performance.now(); let r; do r = job.next(); while (!r.done && performance.now() - t0 < .8);
        if (r.done) { if (!job.first && !job.more) show(); job = null; }
        return;
      }
      if (more) { job = prepare(...more, special); job.more = true; more = at = null; return; }
      if ((cd -= dt) > 0) return; cd = .25;
      if (inT && (inT.t === 8 || inT.bare || !inT.ends[0] || !inT.ends[1])) inT = null;
      if (at && inT === wasIn && hypot(P.x - at[0], P.z - at[1]) < STEP) return;
      let any = !!inT; for (const a of portals) { a.d = hypot(a.x - P.x, a.z - P.z); if (a.d < NEAR && !a.plain && !a.tu.bare) any = true; }
      at = [P.x, P.z]; wasIn = inT;
      if (!any) { if (mesh) mesh.visible = false; return; }
      if (!mesh) init();
      job = build({ x: P.x, y: P.y, z: P.z }, inT, portals);
    },
  };
}
