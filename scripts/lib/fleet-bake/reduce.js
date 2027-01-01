// 밖에서 절대 보이지 않는 면 찾기. 면을 성기게 하는 일은 ../craft/mesh-reduce.mjs가 한다.
const { sin, cos, PI, abs, min, max, floor, ceil, hypot } = Math;

const VIEWS = []; for (const [el, k] of [[-10, 16], [4, 16], [20, 16], [42, 12], [66, 8], [90, 1]]) for (let i = 0; i < k; i++) { const a = (i + (k === 12 ? .5 : 0)) / k * 2 * PI, e = el * PI / 180; VIEWS.push([sin(a) * cos(e), sin(e), cos(a) * cos(e)]); }
// 여러 방향의 깊이 그림에 견주어 삼각형마다 한 번이라도 밖에서 보이는지 본다.
// solid: 가리는 면(앞면만 가린다). test: 판정할 삼각형 배열. 보이면 1
export function visible(solid, test) {
  const seen = test.map(t => new Uint8Array(t.length / 9)), S = solid.length / 9; let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < solid.length; i++) { lo[i % 3] = min(lo[i % 3], solid[i]); hi[i % 3] = max(hi[i % 3], solid[i]); }
  const mid = lo.map((v, k) => (v + hi[k]) / 2), R = hypot(...lo.map((v, k) => hi[k] - v)) / 2 + .02, px = max(.006, R / 520), W = ceil(2 * R / px), Z = new Float32Array(W * W), X = new Float32Array(S * 3), Y = new Float32Array(S * 3), D = new Float32Array(S * 3);
  for (const d of VIEWS) {
    const u = abs(d[1]) > .99 ? [1, 0, 0] : (l => [d[2] / l, 0, -d[0] / l])(hypot(d[0], d[2])), v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    const [ux, uy, uz] = u, [vx, vy, vz] = v, [dx, dy, dz] = d, ox = R / px - (mid[0] * ux + mid[1] * uy + mid[2] * uz) / px, oy = R / px - (mid[0] * vx + mid[1] * vy + mid[2] * vz) / px;
    const PX = (A, i) => (A[i] * ux + A[i + 1] * uy + A[i + 2] * uz) / px + ox, PY = (A, i) => (A[i] * vx + A[i + 1] * vy + A[i + 2] * vz) / px + oy, PZ = (A, i) => A[i] * dx + A[i + 1] * dy + A[i + 2] * dz;
    Z.fill(-1e9); for (let i = 0; i < S * 3; i++) { X[i] = PX(solid, i * 3); Y[i] = PY(solid, i * 3); D[i] = PZ(solid, i * 3); }
    for (let t = 0; t < S * 3; t += 3) {
      const x0 = X[t], y0 = Y[t], x1 = X[t + 1], y1 = Y[t + 1], x2 = X[t + 2], y2 = Y[t + 2], ar = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0); if (ar <= 1e-6) continue;
      const e = max(0, ceil(min(y0, y1, y2) - .5)), f = min(W - 1, floor(max(y0, y1, y2) - .5)), gx = ((D[t + 1] - D[t]) * (y2 - y0) - (D[t + 2] - D[t]) * (y1 - y0)) / ar, gy = ((D[t + 2] - D[t]) * (x1 - x0) - (D[t + 1] - D[t]) * (x2 - x0)) / ar;
      // 줄마다 세 변 사이의 칸만 채운다
      for (let j = e; j <= f; j++) {
        const y = j + .5; let l = -1e9, r = 1e9;
        for (let k = 0; k < 3; k++) { const ax = X[t + k], ay = Y[t + k], q = t + (k + 1) % 3, h = Y[q] - ay; if (abs(h) < 1e-9) continue; const at = ax + (X[q] - ax) * (y - ay) / h; if (h < 0) l = max(l, at); else r = min(r, at); }
        const a = max(0, ceil(l - .5)), b = min(W - 1, floor(r - .5)); let z = D[t] + gx * (a + .5 - x0) + gy * (y - y0), k = j * W + a;
        for (let i = a; i <= b; i++, k++, z += gx) if (z > Z[k]) Z[k] = z;
      }
    }
    test.forEach((T, m) => { const s = seen[m]; for (let t = 0; t < s.length; t++) { if (s[t]) continue; const o = t * 9, ax = PX(T, o), ay = PY(T, o), az = PZ(T, o), bx = PX(T, o + 3), by = PY(T, o + 3), bz = PZ(T, o + 3), cx = PX(T, o + 6), cy = PY(T, o + 6), cz = PZ(T, o + 6), ar = abs((bx - ax) * (cy - ay) - (cx - ax) * (by - ay)), n = ar > 4000 ? 12 : ar > 200 ? 6 : 3;
      for (let i = 0; i <= n && !s[t]; i++) for (let j = 0; j <= n - i; j++) { const p = (i + .12) / (n + .36), q = (j + .12) / (n + .36), r = 1 - p - q, x = floor(ax * r + bx * p + cx * q), y = floor(ay * r + by * p + cy * q); if (az * r + bz * p + cz * q >= Z[y * W + x] - .012) { s[t] = 1; break; } } } });
  }
  return seen;
}
