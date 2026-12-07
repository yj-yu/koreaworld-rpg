// [SENTINEL-08] 히어로 랜드마크 근접 지연 로드 빌더 — seoul-forest (src/landmarks/index.js에서 무변경 이전)
import { orientedQuad, UV_METRIC, WATER_UV, pointInLocalPoly } from '../index.js';

// ── A10-2 서울숲 거울연못·보행교 (성동구 성수동1가 · 서울숲 남산길) ─────────────
// 보행교: OSM man_made=bridge #1079985295 (93m × 3.05m, 지반 추종 저상 데크) · #1079985291 (39m × 4.25m, 호수 목 횡단 아치교) 중심선.
// 거울연못: OSM way #154806809 "서울숲호수" (natural=water, 42점) 외곽에 정지 수면(HDEM 호수 바닥 10.6m → 수위 11.3m 추정)과
// 화강석 호안 갓돌을 배치. 수위·데크 높이·아치 라이즈·난간/가로등 간격은 추정치(approxDims). 원점 = 큐 좌표(보행교 중심선 위 0.3m).
// 지반 프로파일은 HDEM 타일을 중심선 따라 사전 샘플(중심 17.96m 기준 상대 m) — 근접 시 heightAt() 중심 동기화와 동일 원천.
export const SEOUL_FOREST_SPEC = {
  b1: { a: [-53.6, 26.6], b: [39.1, -19.35], w: 3.05,
    prof: [-1.18, -0.53, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.02, 0, -0.01, -0.07, -0.19, -0.73, -1.55, -1.89, -2.09, -2.31] },
  b2: { a: [70.0, -25.3], b: [104.6, -43.1], w: 4.25, y0: -4.57, y1: -3.40, rise: 1.5, arch: 3.6, segs: 12 },
  waterY: 11.3 - 17.96, rimTop: 0.26, rimW: 0.55, floorY: -7.9,
  // 호수 외곽 earcut 3.0.2 사전 삼각분할 인덱스 40면 (문자코드 − 48 · 런타임 earcut 번들 0B)
  lakeTri: '10YVUTTSRRQPONMMLKKJIGFEEDCCBAA@??>==<;;:998765443221YWVTTRPOMKGECCA??=;6422YXWTPPOKGC??;97622XWWPKHG??9772WWKIIH??7WWI?',
  lake: [[39.6,-125.4],[32.2,-125.6],[22.7,-114.7],[18.0,-97.7],[15.2,-86.8],[31.7,-67.0],[47.4,-61.8],[60.6,-47.2],[66.3,-34.0],[75.8,-18.9],[76.7,-4.7],[78.6,9.4],[81.9,16.0],[91.4,16.0],[98.0,20.3],[105.6,23.1],[115.1,28.3],[124.5,31.1],[133.0,33.5],[143.4,29.2],[146.8,29.2],[149.6,23.6],[140.1,23.6],[131.6,26.0],[125.5,23.6],[120.3,14.1],[124.5,7.1],[124.5,1.9],[124.5,-8.0],[119.8,-18.9],[114.1,-27.8],[107.0,-34.9],[101.8,-45.3],[103.2,-54.7],[99.5,-66.8],[97.7,-76.4],[91.4,-86.9],[85.2,-94.4],[77.2,-97.7],[63.5,-104.3],[55.9,-110.9],[45.1,-123.3]],
};

// 직선 보행교 데크 + 난간 + 가로등 (yAt(t) = 데크 상면 로컬 높이, under = 하부 노출 여부)
export function buildFootbridge(A, br, segs, yAt, under, withLamps = true) {
  const [ax, az] = br.a, [bx, bz] = br.b;
  const L = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / L, dz = (bz - az) / L;
  const nx = -dz, nz = dx, hw = br.w / 2;
  const at = (t, s, y) => [ax + dx * L * t + nx * s, y, az + dz * L * t + nz * s];
  const wood = A.b.accent, fas = A.b.stone, und = A.b.dark;
  const [fr, fg, fb] = A.rgb(0xb3b0a8, 1.0), [ur, ug, ub] = A.rgb(0x3a3936, 1.0);
  const PL = 4; // 세그먼트당 판재 띠 수
  for (let i = 0; i < segs * PL; i++) {
    const t0 = i / (segs * PL), t1 = (i + 1) / (segs * PL);
    const y0 = yAt(t0), y1 = yAt(t1);
    const [r, gr, bl] = A.rgb(0x8d6a48, i % 2 ? 0.9 : 1.0);
    orientedQuad(wood, at(t0, -hw, y0), at(t1, -hw, y1), at(t1, hw, y1), at(t0, hw, y0), [0, 1, 0], r, gr, bl, br.w / UV_METRIC, (L / (segs * PL)) / UV_METRIC);
    for (const s of [-1, 1]) {
      orientedQuad(fas, at(t0, s * (hw + 0.08), y0 + 0.08), at(t1, s * (hw + 0.08), y1 + 0.08), at(t1, s * (hw + 0.08), y1 - 0.62), at(t0, s * (hw + 0.08), y0 - 0.62),
        [nx * s, 0, nz * s], fr, fg, fb, (L / (segs * PL)) / UV_METRIC, 0.12);
    }
    if (under) orientedQuad(und, at(t0, -hw - 0.08, y0 - 0.62), at(t1, -hw - 0.08, y1 - 0.62), at(t1, hw + 0.08, y1 - 0.62), at(t0, hw + 0.08, y0 - 0.62), [0, -1, 0], ur, ug, ub);
  }
  // 난간: 2.3m 간격 강재 지주 + 목재 손스침 + 중간 레일 + 손스침 하부 LED 띠
  const posts = Math.max(2, Math.round(L / 2.3));
  for (const s of [-1, 1]) {
    for (let i = 0; i <= posts; i++) {
      const t = i / posts, y = yAt(t), p = at(t, s * (hw - 0.04), y);
      A.beam('metal', p[0], y, p[2], p[0], y + 1.1, p[2], 0.045, 0x5b636c);
    }
    for (let i = 0; i < posts; i++) {
      const t0 = i / posts, t1 = (i + 1) / posts, ya = yAt(t0), yb = yAt(t1);
      A.beam('accent', ...at(t0, s * (hw - 0.04), ya + 1.12), ...at(t1, s * (hw - 0.04), yb + 1.12), 0.055, 0x7a5a3c);
      A.beam('metal', ...at(t0, s * (hw - 0.04), ya + 0.55), ...at(t1, s * (hw - 0.04), yb + 0.55), 0.02, 0x6d757e);
      A.beam('glow', ...at(t0, s * (hw - 0.1), ya + 1.04), ...at(t1, s * (hw - 0.1), yb + 1.04), 0.018, 0xfff0d2);
    }
  }
  // 가로등: ~18m 간격 좌우 교대 (주철 톤 기둥 + 등기구 발광)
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
  // 1) 거울연못 정지 수면 (사전 삼각분할 · glass 버킷 소등 패널 고정 UV → 하늘·수목 반사)
  {
    const g = A.b.glass, T = i => o.lake[o.lakeTri.charCodeAt(i) - 48];
    const [r, gr, bl] = A.rgb(0x48686c, 1.0), [u, v] = WATER_UV, y = o.waterY;
    for (let i = 0; i < o.lakeTri.length; i += 3) {
      let a = T(i), b = T(i + 1), c = T(i + 2);
      if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b]; // 상향 법선
      g.pushTri(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], r, gr, bl, u, v, u, v, u, v);
    }
  }
  // 2) 화강석 호안: 내측 벽(수면 쪽) + 갓돌 상면 + 외측 벽 — 지반이 높은 구간은 지형에 자연 매입
  {
    const g = A.b.stone, P = o.lake, top = o.waterY + o.rimTop, bot = o.floorY;
    const [ir, ig, ib] = A.rgb(0x8f8a80, 1.0), [tr, tg, tb] = A.rgb(0xcfc9bd, 1.0), [or, og, ob] = A.rgb(0xb4aea2, 1.0);
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez);
      let nx = ez / L, nz = -ex / L;
      if (pointInLocalPoly((a[0] + b[0]) / 2 + nx * 0.2, (a[1] + b[1]) / 2 + nz * 0.2, P)) { nx = -nx; nz = -nz; } // 외향
      const w = o.rimW, uS = L / UV_METRIC;
      const a2 = [a[0] + nx * w, a[1] + nz * w], b2 = [b[0] + nx * w, b[1] + nz * w];
      orientedQuad(g, [a[0], bot, a[1]], [b[0], bot, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], [-nx, 0, -nz], ir, ig, ib, uS, 0.3);
      orientedQuad(g, [a[0], top, a[1]], [b[0], top, b[1]], [b2[0], top, b2[1]], [a2[0], top, a2[1]], [0, 1, 0], tr, tg, tb, uS, 0.1);
      orientedQuad(g, [a2[0], bot, a2[1]], [b2[0], bot, b2[1]], [b2[0], top, b2[1]], [a2[0], top, a2[1]], [nx, 0, nz], or, og, ob, uS, 0.3);
    }
  }
  // 3) 보행교 1 (93m 저상 데크, HDEM 중심선 프로파일 + 0.22m)
  const p1 = o.b1.prof, n1 = p1.length - 1;
  const y1 = t => { const f = t * n1, i = Math.min(n1 - 1, Math.floor(f)); return p1[i] + (p1[i + 1] - p1[i]) * (f - i) + 0.22; };
  const B1 = buildFootbridge(A, o.b1, n1, y1, false);
  for (const t of [0, 1]) { // 양단 화강석 교대
    const p = B1.at(t, 0, y1(t));
    A.box('stone', p[0], y1(t) - 1.2, p[2], o.b1.w + 0.9, 1.15, 1.4, Math.atan2(B1.dx, B1.dz), 0xc4beb2);
  }
  // 4) 보행교 2 (39m 호수 목 횡단: 처짐 없는 상향 곡선 데크 + 양측 보우스트링 강관 아치 + 행어 + 교대)
  const c2 = o.b2;
  const y2 = t => c2.y0 + (c2.y1 - c2.y0) * t + c2.rise * Math.sin(Math.PI * t) + 0.22;
  const B2 = buildFootbridge(A, c2, c2.segs, y2, true, false); // 아치 리브·행어가 조명 지지 → 가로등 생략
  const ry2 = Math.atan2(B2.dx, B2.dz);
  for (const s of [-1, 1]) {
    for (let i = 0; i < c2.segs; i++) {
      const t0 = i / c2.segs, t1 = (i + 1) / c2.segs;
      const ya = y2(t0) + c2.arch * Math.sin(Math.PI * t0), yb = y2(t1) + c2.arch * Math.sin(Math.PI * t1);
      A.beam('metal', ...B2.at(t0, s * (B2.hw + 0.3), ya), ...B2.at(t1, s * (B2.hw + 0.3), yb), 0.2, 0xe9edf1);
      A.beam('glow', ...B2.at(t0, s * (B2.hw + 0.3), ya - 0.22), ...B2.at(t1, s * (B2.hw + 0.3), yb - 0.22), 0.03, 0xd8ecff);
      // 하부 강재 거더
      A.beam('metal', ...B2.at(t0, s * (B2.hw - 0.3), y2(t0) - 0.85), ...B2.at(t1, s * (B2.hw - 0.3), y2(t1) - 0.85), 0.24, 0x7d868f);
      if (i > 0) {
        const p = B2.at(t0, s * (B2.hw + 0.3), y2(t0));
        A.beam('metal', p[0], y2(t0) + 0.05, p[2], p[0], ya, p[2], 0.03, 0xb8c0c8);
      }
    }
  }
  for (const t of [0, 1]) {
    const p = B2.at(t, 0, y2(t)), top = y2(t) - 0.62;
    A.box('stone', p[0], o.floorY - 0.3, p[2], c2.w + 1.6, top - o.floorY + 0.3, 2.4, ry2, 0xbdb7ab);
  }
}
