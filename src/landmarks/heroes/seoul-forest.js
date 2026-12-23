// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더, seoul-forest ([JS-DIET-8] 스펙,호안/수면 공용화)
import { UV_METRIC, WATER_UV, SEOUL_FOREST_SPEC } from '../index.js';
import { orientedQuad, poolRim, flatPoly } from '../shapes.js';
export { SEOUL_FOREST_SPEC };

export function buildFootbridge(A, br, segs, yAt, under, withLamps = true) {
  const [ax, az] = br.a, [bx, bz] = br.b;
  const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
  const nx = -dz, nz = dx, hw = br.w / 2;
  const at = (t, s, y) => [ax + dx * L * t + nx * s, y, az + dz * L * t + nz * s];
  const wood = A.b.accent, fas = A.b.stone, und = A.b.dark;
  const [fr, fg, fb] = A.rgb(0xb3b0a8, 1.0), [ur, ug, ub] = A.rgb(0x3a3936, 1.0);
  const PL = 4, N = segs * PL, uStep = (L / N) / UV_METRIC;
  for (let i = 0; i < N; i++) {
    const t0 = i / N, t1 = (i + 1) / N, y0 = yAt(t0), y1 = yAt(t1);
    const [r, gr, bl] = A.rgb(0x8d6a48, i % 2 ? 0.9 : 1.0);
    orientedQuad(wood, at(t0, -hw, y0), at(t1, -hw, y1), at(t1, hw, y1), at(t0, hw, y0), [0, 1, 0], r, gr, bl, br.w / UV_METRIC, uStep);
    for (const s of [-1, 1]) {
      orientedQuad(fas, at(t0, s * (hw + 0.08), y0 + 0.08), at(t1, s * (hw + 0.08), y1 + 0.08), at(t1, s * (hw + 0.08), y1 - 0.62), at(t0, s * (hw + 0.08), y0 - 0.62), [nx * s, 0, nz * s], fr, fg, fb, uStep, 0.12);
    }
    if (under) orientedQuad(und, at(t0, -hw - 0.08, y0 - 0.62), at(t1, -hw - 0.08, y1 - 0.62), at(t1, hw + 0.08, y1 - 0.62), at(t0, hw + 0.08, y0 - 0.62), [0, -1, 0], ur, ug, ub);
  }
  const posts = Math.max(2, Math.round(L / 2.3));
  for (const s of [-1, 1]) {
    for (let i = 0; i <= posts; i++) {
      const t = i / posts, y = yAt(t), p = at(t, s * (hw - 0.04), y);
      A.beam('metal', p[0], y, p[2], p[0], y + 1.1, p[2], 0.045, 0x5b636c);
    }
    for (let i = 0; i < posts; i++) {
      const t0 = i / posts, t1 = (i + 1) / posts, ya = yAt(t0), yb = yAt(t1);
      for (const [b, o, dy, th, c] of [['accent', 0.04, 1.12, 0.055, 0x7a5a3c], ['metal', 0.04, 0.55, 0.02, 0x6d757e], ['glow', 0.1, 1.04, 0.018, 0xfff0d2]]) {
        A.beam(b, ...at(t0, s * (hw - o), ya + dy), ...at(t1, s * (hw - o), yb + dy), th, c);
      }
    }
  }
  const lamps = withLamps ? Math.max(1, Math.round(L / 18)) : -1;
  for (let i = 0; i <= lamps; i++) {
    const t = Math.min(0.97, Math.max(0.03, i / lamps)), s = i % 2 ? 1 : -1, y = yAt(t), p = at(t, s * (hw + 0.25), y);
    A.frustum('metal', p[0], y - 0.3, p[2], 0.09, 0.09, 0.06, 0.06, 4.5, 8, 0, 0x3c4248, 0, 0, true, false);
    const q = at(t, s * (hw - 0.35), y + 4.15);
    A.beam('metal', p[0], y + 4.2, p[2], q[0], q[1], q[2], 0.04, 0x3c4248);
    A.box('glow', q[0], q[1] - 0.22, q[2], 0.34, 0.22, 0.34, Math.atan2(dx, dz), 0xffe2b0);
  }
  return { at, L, dx, dz, nx, nz, hw };
}

export function buildSeoulForest(A) {
  const o = SEOUL_FOREST_SPEC;
  flatPoly(A, 'glass', o.lake, o.lakeTri, o.waterY, 0x48686c, WATER_UV);
  poolRim(A, o.lake, o.floorY, o.waterY + o.rimTop, o.rimW, 0x8f8a80, 0xcfc9bd, 0xb4aea2, 0.2);
  const p1 = o.b1.prof, n1 = p1.length - 1;
  const y1 = t => { const f = t * n1, i = Math.min(n1 - 1, Math.floor(f)); return p1[i] + (p1[i + 1] - p1[i]) * (f - i) + 0.22; };
  const B1 = buildFootbridge(A, o.b1, n1, y1, false);
  for (const t of [0, 1]) {
    const p = B1.at(t, 0, y1(t));
    A.box('stone', p[0], y1(t) - 1.2, p[2], o.b1.w + 0.9, 1.15, 1.4, Math.atan2(B1.dx, B1.dz), 0xc4beb2);
  }
  const c2 = o.b2, y2 = t => c2.y0 + (c2.y1 - c2.y0) * t + c2.rise * Math.sin(Math.PI * t) + 0.22;
  const B2 = buildFootbridge(A, c2, c2.segs, y2, true, false), ry2 = Math.atan2(B2.dx, B2.dz);
  for (const s of [-1, 1]) {
    for (let i = 0; i < c2.segs; i++) {
      const t0 = i / c2.segs, t1 = (i + 1) / c2.segs;
      const ya = y2(t0) + c2.arch * Math.sin(Math.PI * t0), yb = y2(t1) + c2.arch * Math.sin(Math.PI * t1);
      A.beam('metal', ...B2.at(t0, s * (B2.hw + 0.3), ya), ...B2.at(t1, s * (B2.hw + 0.3), yb), 0.2, 0xe9edf1);
      A.beam('glow', ...B2.at(t0, s * (B2.hw + 0.3), ya - 0.22), ...B2.at(t1, s * (B2.hw + 0.3), yb - 0.22), 0.03, 0xd8ecff);
      A.beam('metal', ...B2.at(t0, s * (B2.hw - 0.3), y2(t0) - 0.85), ...B2.at(t1, s * (B2.hw - 0.3), y2(t1) - 0.85), 0.24, 0x7d868f);
      if (i > 0) { const p = B2.at(t0, s * (B2.hw + 0.3), y2(t0)); A.beam('metal', p[0], y2(t0) + 0.05, p[2], p[0], ya, p[2], 0.03, 0xb8c0c8); }
    }
  }
  for (const t of [0, 1]) {
    const p = B2.at(t, 0, y2(t)), top = y2(t) - 0.62;
    A.box('stone', p[0], o.floorY - 0.3, p[2], c2.w + 1.6, top - o.floorY + 0.3, 2.4, ry2, 0xbdb7ab);
  }
}
