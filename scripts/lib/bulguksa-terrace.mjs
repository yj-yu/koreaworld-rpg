// The stone terrace in front of Bulguksa: Baegungyo and Cheongungyo up to Jahamun, Yeonhwagyo and Chilbogyo up to Anyangmun,
// boulder courses below, a framed ashlar tier with projecting beam heads above, coping and stone rail.
// Upper and lower counts follow Gyeongju City (chaNo=323) and AKS E0024946.
// Horizontal runs and landing heights fit the existing gate, court and player slopes. Estimated:
// stone sizes, post spacing, rail, colours. Frame: bulguksa-court (x east along the front, z out of the front, y world height).
export const BASE_Y = 246.18, FRONT = 22.4, YARD = { east: 240.4, west: 239.4 };
export const STAIRS = [
  { x: .4, w: 5.1, top: 247.05, mid: 243.6, yard: YARD.east, steps: [16, 18], runs: [4.59, 4.32] },
  { x: -45.2, w: 3.9, top: 243.38, mid: 241.45, yard: YARD.west, steps: [8, 10], runs: [2.7, 2.7], lotus: true },
];
const LAND = 2.7;
// [x0, x1, top, z of the face, where the return walls end (z), from which side a return wall is needed]
const PIECES = [
  [-27.2, 5.6, 247.05, FRONT, 9.4, 'w', YARD.east, true],
  [5.6, 21.4, 249.62, FRONT + .35, 9.4, 'w', YARD.east, false],
  [21.4, 28.3, 250.88, FRONT + .1, 0, 'e', YARD.east + .6, false],
  [-49.9, -27.2, 243.38, FRONT, 9.4, '', YARD.west, true],
  [-59.3, -49.9, 246.32, FRONT + .35, 9.4, 'e', YARD.west, false],
  [-65.6, -59.3, 246.1, FRONT + .1, -19, 'w', YARD.west, false],
];
const GRAN = [0xa79c8a, 0x9a8f7e, 0xb3a997, 0x8f877a, 0xaea08a, 0x9d9484], ROUGH = [0x8b8272, 0x998c77, 0x7f776b, 0xa3937c, 0x8a7f73, 0x94866f], CAP = 0xb9b09f, POST = 0xb0a694, DARK = 0x4a443b;

export function terrace(b, { addQuad, addBox, addStrut, addTri }) {
  let seed = 91; const rnd = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296, pick = a => a[Math.floor(rnd() * a.length)];
  const y = h => h - BASE_Y;
  const tone = (hex, k) => [16, 8, 0].reduce((v, s) => v | Math.min(255, Math.round((hex >> s & 255) * k)) << s, 0);
  const box = (x0, x1, y0, y1, z0, z1, c, o = {}) => addBox(b, x0, x1, y(y0), y(y1), z0, z1, c, 0, o);
  // A wall face: u along it, out of it by d. o + u*t + n*d; quads are turned to face n.
  function face(o, u, n) {
    const flip = u[1] * n[0] - u[0] * n[1] > 0 ? 1 : 0;
    const P = (t, h, d) => [o[0] + u[0] * t + n[0] * d, y(h), o[1] + u[1] * t + n[1] * d];
    const quad = (A, B, C, D, c) => flip ? addQuad(b, B, A, D, C, c) : addQuad(b, A, B, C, D, c);
    return { P, quad };
  }
  // pillow of one rough stone from four corners [t, h]
  function boulder(F, c4, c, out) {
    const m = [0, 1].map(k => c4.reduce((s, q) => s + q[k], 0) / 4), inn = c4.map(q => q.map((v, k) => v + (m[k] - v) * (.2 + rnd() * .12)));
    const D = inn.map(() => out * (.7 + rnd() * .5));
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; F.quad(F.P(...c4[i], .02), F.P(...c4[j], .02), F.P(...inn[j], D[j]), F.P(...inn[i], D[i]), tone(c, i ? .94 : .78)); }
    F.quad(...inn.map((q, i) => F.P(...q, D[i])), c);
  }
  function ashlar(F, t0, t1, h0, h1, c, out = .06) {
    const e = .035; F.quad(F.P(t0 + e, h0 + e, out), F.P(t1 - e, h0 + e, out), F.P(t1 - e, h1 - e, out), F.P(t0 + e, h1 - e, out), c);
    F.quad(F.P(t0, h0, 0), F.P(t1, h0, 0), F.P(t1 - e, h0 + e, out), F.P(t0 + e, h0 + e, out), tone(c, .7));
  }
  const bar = (F, t0, t1, h0, h1, d0, d1, c) => {
    F.quad(F.P(t0, h0, d1), F.P(t1, h0, d1), F.P(t1, h1, d1), F.P(t0, h1, d1), c); F.quad(F.P(t0, h1, d1), F.P(t1, h1, d1), F.P(t1, h1, d0), F.P(t0, h1, d0), tone(c, 1.06)); F.quad(F.P(t0, h0, d0), F.P(t1, h0, d0), F.P(t1, h0, d1), F.P(t0, h0, d1), tone(c, .6));
    F.quad(F.P(t0, h0, d0), F.P(t0, h0, d1), F.P(t0, h1, d1), F.P(t0, h1, d0), tone(c, .9)); F.quad(F.P(t1, h0, d1), F.P(t1, h0, d0), F.P(t1, h1, d0), F.P(t1, h1, d1), tone(c, .9));
  };
  function wall(o, u, n, len, ground, top, gaps = [], fine = true) {
    const F = face(o, u, n), rise = top - ground, split = ground + rise * (rise > 5 ? .46 : .42), low = ground - .9;
    F.quad(F.P(0, low, 0), F.P(len, low, 0), F.P(len, top, 0), F.P(0, top, 0), DARK);
    const cut = (a, c) => gaps.some(([g0, g1]) => a > g0 && c < g1);
    // Boulders on a shaken grid that shares its corners, so joints stay thin
    const nt = Math.max(1, Math.round(len / 1.25)), nh = Math.max(2, Math.round((split - low) / .85)), G = [];
    for (let j = 0; j <= nh; j++) for (let i = 0; i <= nt; i++) { const a = i && i < nt ? (rnd() - .5) * .62 : 0, h = j && j < nh ? (rnd() - .5) * .42 : 0; G.push([len * i / nt + a + (j % 2 && i && i < nt ? .3 : 0), low + (split - low) * j / nh + h]); }
    for (let j = 0; j < nh; j++) for (let i = 0; i < nt; i++) {
      const c4 = [G[j * (nt + 1) + i], G[j * (nt + 1) + i + 1], G[(j + 1) * (nt + 1) + i + 1], G[(j + 1) * (nt + 1) + i]].map(([t, h]) => [t, h]), g = .025;
      if (cut(c4[0][0], c4[1][0])) continue;
      boulder(F, [[c4[0][0] + g, c4[0][1] + g], [c4[1][0] - g, c4[1][1] + g], [c4[2][0] - g, c4[2][1] - g], [c4[3][0] + g, c4[3][1] - g]], tone(pick(ROUGH), .9 + rnd() * .22), .1 + rnd() * .14);
    }
    // Framed tiers: post, beam, beam heads, small squared stones inside
    const tiers = rise > 5 ? 2 : 1, np = Math.max(1, Math.round(len / 2.75)), H = (top - .3 - split) / tiers;
    for (let k = 0; k < tiers; k++) {
      const h0 = split + H * k, h1 = h0 + H;
      for (let i = 0; i < np; i++) {
        const a = len * i / np, c = len * (i + 1) / np; if (cut(a, c)) continue;
        const rows = Math.max(2, Math.round((H - .24) / (fine ? .5 : .62)));
        for (let r = 0; r < rows; r++) { const y0 = h0 + .24 + (H - .24) * r / rows, y1 = h0 + .24 + (H - .24) * (r + 1) / rows, m = fine ? 3 + (r + i) % 2 : 3, js = [0, ...Array.from({ length: m - 1 }, (_, q) => (q + 1 + (rnd() - .5) * .5) / m), 1]; for (let q = 0; q < m; q++) ashlar(F, a + .17 + (c - a - .34) * js[q], a + .17 + (c - a - .34) * js[q + 1], y0, y1, tone(pick(GRAN), .88 + rnd() * .2), .05 + rnd() * .03); }
        bar(F, a + .17, c - .17, h0, h0 + .24, 0, .17, POST);
      }
      for (let i = 0; i <= np; i++) {
        const t = Math.min(len - .17, Math.max(.17, len * i / np)); if (cut(t - .05, t + .05)) continue;
        bar(F, t - .17, t + .17, h0, h1, 0, .2, tone(POST, .94 + rnd() * .1));
        bar(F, t - .15, t + .15, h0 + .0, h0 + .27, .1, .5, CAP);
      }
    }
    for (let i = 0, m = Math.max(1, Math.round(len / 2.4)); i < m; i++) if (!cut(len * i / m, len * (i + 1) / m)) bar(F, len * i / m + .01, len * (i + 1) / m - .01, top - .3, top + .02, 0, .38, tone(CAP, .95 + rnd() * .08));
    return F;
  }
  // Low stone rail: square posts with a cap, two round rails
  function rail(x0, x1, z, top) {
    const n = Math.max(1, Math.round((x1 - x0) / 2.2));
    for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; box(x - .11, x + .11, top, top + .92, z - .11, z + .11, POST); box(x - .15, x + .15, top + .92, top + 1.06, z - .15, z + .15, CAP); }
    for (const h of [.42, .78]) addStrut(b, [x0, y(top + h), z], [x1, y(top + h), z], h > .6 ? .09 : .06, CAP);
  }
  for (const [x0, x1, top, zf, zb, ret, ground, rails] of PIECES) {
    const st = STAIRS.find(s => s.x > x0 && s.x < x1), gaps = st ? [[st.x - st.w / 2 - .5 - x0, st.x + st.w / 2 + .5 - x0]] : [];
    wall([x0, zf], [1, 0], [0, 1], x1 - x0, ground, top, gaps);
    box(x0, x1, top - .5, top, zb, zf + .02, 0xb7ab97);
    for (let i = 1, m = Math.round((x1 - x0) / 1.6); i < m; i++) box(x0 + (x1 - x0) * i / m - .012, x0 + (x1 - x0) * i / m + .012, top, top + .004, zb, zf, 0x857c6d);
    if (ret.includes('w')) wall([x0, zf], [0, -1], [-1, 0], zf - zb, ground + (x0 > 0 ? 6 : 1.6), top, [], false);
    if (ret.includes('e')) wall([x1, zf], [0, -1], [1, 0], zf - zb, ground + (x0 > 0 ? 3.4 : 3.6), top, [], false);
    if (rails) { const g = st ? [st.x - st.w / 2 - .45, st.x + st.w / 2 + .45] : [x1, x1]; rail(x0 + .3, g[0], zf + .02, top); if (st) rail(g[1], x1 - .3, zf + .02, top); }
  }
  // Two flights with a landing between them, an arched way through under the landing
  for (const s of STAIRS) {
    const [upper, lower] = s.runs, w = s.w / 2, z1 = FRONT + upper, z2 = z1 + LAND, sw = .42;
    // Worn, pointed petals on the lower west treads only. Two facets suggest
    // each carved fold without adding a texture or a separate material.
    function lotus(cx, h, z, width, depth) {
      const point = (u, v, lift) => [cx + u * width, y(h + lift), z + v * depth];
      const root = point(0, .43, .005);
      for (let i = -2; i <= 2; i++) {
        const tip = point(.205 * i, -.44 + .16 * Math.abs(i), .006);
        const left = point(.132 * i - .072, -.02, .007);
        const right = point(.132 * i + .072, -.02, .007);

        addTri(b, root, tip, left, 0x887e6c);
        addTri(b, root, right, tip, 0xc5bca9);
      }
    }
    const flight = (za, ytop, ybot, n, L, carved = false) => {
      const r = (ytop - ybot) / n, tread = L / n;
      for (let i = 0; i < n; i++) for (const q of [-1, 1]) {
        const a = q < 0 ? s.x - w : s.x + .16, c = q < 0 ? s.x - .16 : s.x + w;
        const h = ytop - r * i, z = za + (i + 1) * tread;
        const F = face([a, z], [1, 0], [0, 1]);
        F.quad(F.P(0, h - r, 0), F.P(c - a, h - r, 0), F.P(c - a, h, 0), F.P(0, h, 0), tone(POST, .84));
        addQuad(b, [a, y(h), z + .02], [c, y(h), z + .02], [c, y(h), z - tread], [a, y(h), z - tread],
          tone(CAP, .93 + (i * 7 % 5) * .025));
        if (carved) lotus((a + c) / 2, h, z - tread / 2, c - a, tread);
      }
      // Extend the foot below the uneven plaza instead of ending at nominal grade.
      if (ybot === s.yard) {
        const F = face([s.x - w, za + L], [1, 0], [0, 1]);
        F.quad(F.P(0, ybot - .6, 0), F.P(2*w, ybot - .6, 0),
          F.P(2*w, ybot, 0), F.P(0, ybot, 0), 0x938775);
      }
      // sloping side slabs and the middle strip
      const slab = (a, c, up, side) => {
        const A = [a, y(ytop + up), za - .02], B = [c, y(ytop + up), za - .02], C = [c, y(ybot + up), za + L], D = [a, y(ybot + up), za + L];
        addQuad(b, D, C, B, A, CAP); addQuad(b, [a, y(ybot - .6), za + L], [c, y(ybot - .6), za + L], C, D, POST);
        if (side) { const F = side < 0 ? face([a, za], [0, 1], [-1, 0]) : face([c, za], [0, 1], [1, 0]);
          F.quad(F.P(0, ybot - .6, 0), F.P(L, ybot - .6, 0), F.P(L, ybot + up, 0), F.P(0, ytop + up, 0), tone(POST, .86));
          // squared courses on the cheek
          for (let h = ybot; h < ytop - .4; h += .5) { const end = L * (1 - (h + .5 - ybot) / (ytop - ybot)); for (let t = 0, i = 0; t < end - .15; i++) { const e = Math.min(end, t + (i ? .95 : .55 + (Math.round(h * 2) % 2) * .4)); ashlar(F, t, e, h, h + .5, tone(pick(GRAN), .9 + rnd() * .18), .04); t = e; } } }
        else { addQuad(b, [a, y(ytop), za], [a, y(ybot), za + L], [a, y(ybot + up), za + L], [a, y(ytop + up), za], POST); addQuad(b, [c, y(ybot), za + L], [c, y(ytop), za], [c, y(ytop + up), za], [c, y(ybot + up), za + L], POST); }
      };
      slab(s.x - w - sw, s.x - w, .2, -1); slab(s.x + w, s.x + w + sw, .2, 1); slab(s.x - .16, s.x + .16, .1, 0);
      for (const q of [-1, 1]) {
        const x = s.x + q * (w + sw / 2);
        for (const t of [0, .5, 1]) {
          const h = ytop + (ybot - ytop) * t, z = za + L * t;
          const half = t === .5 ? .09 : .145;
          box(x - half, x + half, h, h + .97, z - half, z + half, POST);
          if (t === .5) continue;
          box(x - .18, x + .18, h + .92, h + 1.02, z - .18, z + .18, CAP);
          box(x - .12, x + .12, h + 1.02, h + 1.14, z - .12, z + .12, POST);
        }
        addStrut(b, [x, y(ytop + .86), za], [x, y(ybot + .86), za + L], .105, CAP);
      }
    };
    flight(FRONT, s.top, s.mid, s.steps[0], upper);
    flight(z2, s.mid, s.yard, s.steps[1], lower, s.lotus);
    // Landing: slab, two piers, barrel arch along x
    for (const q of [-1, 1]) {
      const x = s.x + q * (w + sw / 2);
      addStrut(b, [x, y(s.mid + .86), z1], [x, y(s.mid + .86), z2], .105, CAP);
    }
    // The east arch has two concentric courses. The west opening
    // rises more gently across the span (AKS E0024948 and E0024946).
    const X0 = s.x - w - sw, X1 = s.x + w + sw, zc = (z1 + z2) / 2;
    const r = .95, rise = s.lotus ? .54 : r, spring = s.mid - .68 - rise, K = 11;
    const arc = (k, offset = 0) => [
      zc - Math.cos(Math.PI * k / K) * (r + offset),
      spring + Math.sin(Math.PI * k / K) * (rise + offset)
    ];
    box(X0 - .12, X1 + .12, s.mid - .26, s.mid, z1 - .02, z2 + .02, CAP);
    for (const [q, x] of [[-1, X0], [1, X1]]) {
      const F = face([x, z1], [0, 1], [q, 0]), lo = s.yard - .6, T = s.mid - .26;
      for (const [a, c] of [[0, zc - r - z1], [zc + r - z1, LAND]]) { F.quad(F.P(a, lo, 0), F.P(c, lo, 0), F.P(c, T, 0), F.P(a, T, 0), DARK); for (let h = s.yard - .3, i = 0; h < T - .1; h += .46, i++) ashlar(F, a, c, h, Math.min(T, h + .46), tone(pick(GRAN), .95 + rnd() * .12), .05); }
      const stone = (k, offset, d) => {
        const [z, h] = arc(k, offset);
        return F.P(z - z1, h, d);
      };
      for (let k = 0; k < K; k++) {
        const a = arc(k)[0] - z1, c = arc(k + 1)[0] - z1;
        F.quad(stone(k, 0, 0), stone(k + 1, 0, 0), F.P(c, T, 0), F.P(a, T, 0), DARK);
        const rings = s.lotus ? 1 : 2;
        for (let j = 0; j < rings; j++) {
          const inner = .4 * j / rings, outer = .4 * (j + 1) / rings - .015, d = .09 - j * .025;
          const u = k + .02, v = k + .98;
          F.quad(stone(u, inner, d), stone(v, inner, d), stone(v, outer, d), stone(u, outer, d),
            (k + j) % 2 ? CAP : POST);
          F.quad(stone(u, inner, 0), stone(v, inner, 0), stone(v, inner, d), stone(u, inner, d), 0x726759);
        }
      }
    }
    for (let k = 0; k < K; k++) { const [za, ha] = arc(k), [zb, hb] = arc(k + 1); addQuad(b, [X0, y(ha), za], [X0, y(hb), zb], [X1, y(hb), zb], [X1, y(ha), za], 0x7d7466); }
    for (const [z, d] of [[zc - r, 1], [zc + r, -1]]) { const F = face([X0, z], [1, 0], [0, d]); F.quad(F.P(0, s.yard - .6, 0), F.P(X1 - X0, s.yard - .6, 0), F.P(X1 - X0, spring, 0), F.P(0, spring, 0), 0x857b6c); }
    for (const [z, d] of [[z1, -1], [z2, 1]]) if (d < 0) { const F = face([X0, z], [1, 0], [0, d]); F.quad(F.P(0, s.yard - .6, 0), F.P(X1 - X0, s.yard - .6, 0), F.P(X1 - X0, s.mid, 0), F.P(0, s.mid, 0), DARK); }
  }
}

/** Walls and floors for people and cars, for the meta entry of palace-kr-bulguksa: world axes from its origin, heights over its ground. */
export function solids({ ry = .16, dx = 72.738, dz = -6.8, y0 = 243.27 } = {}) {
  const c = Math.cos(ry), s = Math.sin(ry), r2 = v => +v.toFixed(2), R = (x, z) => [r2(x * c + z * s + dx), r2(-x * s + z * c + dz)];
  const rect = (x0, x1, z0, z1) => [R(x0, z0), R(x1, z0), R(x1, z1), R(x0, z1)], coll = [], plat = [];
  for (const [x0, x1, top, zf, zb] of PIECES) { coll.push({ pts: rect(x0, x1, zf - .5, zf + .3), h: r2(top + 1 - y0) }); plat.push({ pts: rect(x0, x1, zb, zf), h: r2(top - y0) }); }
  // The real flights are closed to visitors, so their cheeks and foot block; whoever lands on them from above stands on the slope.
  for (const q of STAIRS) {
    const w = q.w / 2 + .45, z1 = FRONT + q.runs[0], z2 = z1 + LAND, z3 = z2 + q.runs[1];
    coll.push({ pts: rect(q.x - w, q.x + w, FRONT, z3), h: r2(q.top + 1 - y0) });
    plat.push({ pts: rect(q.x - w, q.x + w, z1, z2), h: r2(q.mid - y0) });
    for (const [a, b, ha, hb] of [[FRONT, z1, q.top, q.mid], [z2, z3, q.mid, q.yard]]) { const k = (hb - ha) / (b - a), [ox, oz] = R(q.x, a); plat.push({ pts: rect(q.x - w, q.x + w, a, b), slope: [r2(ha - y0), +(k * c).toFixed(4), -oz, +(k * s).toFixed(4), -ox] }); }
  }
  return { coll, plat };
}
