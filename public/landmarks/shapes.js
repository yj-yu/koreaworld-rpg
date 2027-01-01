// Shapes that only the near models of landmarks draw. They load with those models, not with the landmark core chunk,
// which has a size limit in tests/perf-budget.mjs.

export const make = ({ UV_METRIC, pointInLocalPoly }) => {
  // ── 공원 진입 상징 조형 공용 헬퍼 ─────────────────────────────────────
  // 원하는 법선 n 방향으로 정점 순서를 자동 정렬하는 사각형 (pushTri 권선 = 법선)
  function orientedQuad(g, a, b, c, d, n, r, gr, bl, u = 0, v = 0) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
    if (cx * n[0] + cy * n[1] + cz * n[2] >= 0) g.pushQuad(...a, ...b, ...c, ...d, r, gr, bl, u, v);
    else g.pushQuad(...b, ...a, ...d, ...c, r, gr, bl, u, v);
  }

  // 불규칙 로컬 지반 격자(xs × zs, 행 = z) 쌍선형 보간
  function gridGround(xs, zs, H) {
    const seek = (arr, v) => {
      let i = 0;
      while (i < arr.length - 2 && v > arr[i + 1]) i++;
      return [i, Math.max(0, Math.min(1, (v - arr[i]) / (arr[i + 1] - arr[i])))];
    };
    return (x, z) => {
      const [i, fx] = seek(xs, x), [j, fz] = seek(zs, z);
      const a = H[j][i] + (H[j][i + 1] - H[j][i]) * fx;
      const b = H[j + 1][i] + (H[j + 1][i + 1] - H[j + 1][i]) * fx;
      return a + (b - a) * fz;
    };
  }

  // 수면 테 화강석 호안 & 사전 삼각분할 수평면 (A09 석조전, 서울숲 공용)
  function poolRim(A, P, bot, top, w, hexIn = 0x8f8a80, hexTop = 0xcfc9bd, hexOut = 0xb4aea2, eps = 0.05) {
    const g = A.b.stone, [ir, ig, ib] = A.rgb(hexIn, 1.0), [tr, tg, tb] = A.rgb(hexTop, 1.0), [or, og, ob] = A.rgb(hexOut, 1.0);
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length];
      const ex = b[0] - a[0], ez = b[1] - a[1], L = Math.hypot(ex, ez);
      let nx = ez / L, nz = -ex / L;
      if (pointInLocalPoly((a[0] + b[0]) / 2 + nx * eps, (a[1] + b[1]) / 2 + nz * eps, P)) { nx = -nx; nz = -nz; }
      const uS = L / UV_METRIC, a2 = [a[0] + nx * w, a[1] + nz * w], b2 = [b[0] + nx * w, b[1] + nz * w];
      orientedQuad(g, [a[0], bot, a[1]], [b[0], bot, b[1]], [b[0], top, b[1]], [a[0], top, a[1]], [-nx, 0, -nz], ir, ig, ib, uS, 0.3);
      orientedQuad(g, [a[0], top, a[1]], [b[0], top, b[1]], [b2[0], top, b2[1]], [a2[0], top, a2[1]], [0, 1, 0], tr, tg, tb, uS, 0.1);
      orientedQuad(g, [a2[0], bot, a2[1]], [b2[0], bot, b2[1]], [b2[0], top, b2[1]], [a2[0], top, a2[1]], [nx, 0, nz], or, og, ob, uS, 0.3);
    }
  }

  function flatPoly(A, bucket, P, tri, y, hex, uv = null) {
    const g = A.b[bucket], [r, gr, bl] = A.rgb(hex, 1.0), T = i => P[tri.charCodeAt(i) - 48];
    for (let i = 0; i < tri.length; i += 3) {
      let a = T(i), b = T(i + 1), c = T(i + 2);
      if ((b[1] - a[1]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[1] - a[1]) < 0) [b, c] = [c, b];
      if (uv) g.pushTri(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], r, gr, bl, uv[0], uv[1], uv[0], uv[1], uv[0], uv[1]);
      else g.pushTri(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1], r, gr, bl, a[0] / UV_METRIC, a[1] / UV_METRIC, b[0] / UV_METRIC, b[1] / UV_METRIC, c[0] / UV_METRIC, c[1] / UV_METRIC);
    }
  }

  // The sign on local x mirrors both the relief and its face winding.
  function verticalDisc(A, V, bucket = 'accent') {
    return (x, y, z, r, start, end, n, hex, sign = 1) => {
      const center = V(sign * x, y, z), color = A.rgb(hex);
      const rim = i => {
        const a = start + (end - start) * (i / n);
        return V(sign * (x + Math.cos(a) * r), y + Math.sin(a) * r, z);
      };
      for (let i = 0; i < n; i++) {
        A.b[bucket].pushTri(...center, ...rim(i), ...rim(i + 1), ...color);
      }
    };
  }

  return { orientedQuad, gridGround, poolRim, flatPoly, verticalDisc };
};
