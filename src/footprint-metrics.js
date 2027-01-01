// [SENTINEL-11] 건물 풋프린트 형상 지표 (three 무의존, 빌드/감사 스크립트,HLOD 공용)
// 평탄 좌표 배열 P = [x0, z0, x1, z1, ...] (닫힘 정점 중복 없음)

export function polygonArea(P) {
  if (!P || P.length < 6) return 0;
  let s = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) s += P[j] * P[i + 1] - P[i] * P[j + 1];
  return Number.isFinite(s) ? Math.abs(s * 0.5) : 0;
}

export function polygonPerimeter(P) {
  if (!P || P.length < 4) return 0;
  let s = 0;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) s += Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1]);
  return Number.isFinite(s) ? s : 0;
}

function convexHull(P) {
  if (!P || P.length < 2) return [];
  const pts = [];
  for (let i = 0; i + 1 < P.length; i += 2) {
    if (Number.isFinite(P[i]) && Number.isFinite(P[i + 1])) pts.push([P[i], P[i + 1]]);
  }
  pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], up = [];
  for (const p of pts) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); }
  for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
  lo.pop(); up.pop();
  return lo.concat(up);
}

// 최소 면적 외접 사각형 (회전 캘리퍼스): { cx, cz, w(축 방향 길이), d(직교 폭), yaw(라디안, w축이 +X에서 회전한 각), minWidth }
export function minAreaRect(P) {
  const H = convexHull(P);
  if (!H.length) return { cx: 0, cz: 0, w: 0, d: 0, yaw: 0, minWidth: 0 };
  if (H.length === 1) return { cx: H[0][0], cz: H[0][1], w: 0, d: 0, yaw: 0, minWidth: 0 };
  if (H.length === 2) {
    const dx = H[1][0] - H[0][0], dz = H[1][1] - H[0][1];
    return { cx: (H[0][0] + H[1][0]) / 2, cz: (H[0][1] + H[1][1]) / 2, w: Math.hypot(dx, dz), d: 0, yaw: Math.atan2(dz, dx), minWidth: 0 };
  }
  let best = null, minWidth = Infinity;
  for (let i = 0; i < H.length; i++) {
    const a = H[i], b = H[(i + 1) % H.length];
    let ux = b[0] - a[0], uz = b[1] - a[1];
    const L = Math.hypot(ux, uz);
    if (L < 1e-6) continue;
    ux /= L; uz /= L;
    let s0 = Infinity, s1 = -Infinity, t0 = Infinity, t1 = -Infinity;
    for (const p of H) {
      const s = p[0] * ux + p[1] * uz, t = -p[0] * uz + p[1] * ux;
      if (s < s0) s0 = s; if (s > s1) s1 = s; if (t < t0) t0 = t; if (t > t1) t1 = t;
    }
    const w = s1 - s0, d = t1 - t0;
    if (Math.min(w, d) < minWidth) minWidth = Math.min(w, d);
    if (!best || w * d < best.w * best.d) {
      const sc = (s0 + s1) / 2, tc = (t0 + t1) / 2;
      best = { cx: sc * ux - tc * uz, cz: sc * uz + tc * ux, w, d, yaw: Math.atan2(uz, ux) };
    }
  }
  if (!best) return { cx: H[0][0], cz: H[0][1], w: 0, d: 0, yaw: 0, minWidth: 0 };
  best.minWidth = minWidth;
  return best;
}

// 퇴화 슬리버 판정 기준 (TASKS): 최소 폭 < 2.5m, 극소 면적 < 12㎡, 유효 두께(2A/P) < 1.25m, 고세장비(h ≥ 10m & h/폭 > 12)
export const SLIVER_RULES = { minWidth: 2.5, minArea: 12, minThickness: 1.25, slenderH: 10, slenderRatio: 12 };

export function sliverReason(P, h, R = SLIVER_RULES) {
  if (!P || P.length < 6 || P.length % 2 !== 0) return 'degenerate';
  for (let i = 0; i < P.length; i++) if (!Number.isFinite(P[i])) return 'degenerate';
  if (h != null && !Number.isFinite(h)) return 'degenerate';
  const A = polygonArea(P);
  if (A < R.minArea) return 'area';
  const { minWidth } = minAreaRect(P);
  if (minWidth < R.minWidth) return 'width';
  if ((2 * A) / Math.max(polygonPerimeter(P), 1e-6) < R.minThickness) return 'thickness';
  if (h >= R.slenderH && h / Math.max(minWidth, 0.1) > R.slenderRatio) return 'slender';
  return null;
}
