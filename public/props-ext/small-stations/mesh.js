// 상자, 판, 지붕을 한 메시로 모으는 작은 도구. 색은 꼭짓점 색, 글자판만 그림을 쓰고 나머지는 그림의 흰 칸을 가리킨다.
export const WHITE_UV = [.5, .02];
export function builder() {
  const p = [], c = [], uv = [], ix = [];
  /** 바깥에서 보아 반시계로 도는 네 점. t: 글자판이면 [u, v] 네 개 */
  const quad = (A, B, C, D, col, t) => { const o = p.length / 3; p.push(...A, ...B, ...C, ...D); for (let k = 0; k < 4; k++) { c.push(...col); uv.push(...(t ? t[k] : WHITE_UV)); } ix.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const tri = (A, B, C, col) => { const o = p.length / 3; p.push(...A, ...B, ...C); for (let k = 0; k < 3; k++) { c.push(...col); uv.push(...WHITE_UV); } ix.push(o, o + 1, o + 2); };
  /** 틀 f 안의 상자: 가로 a, 앞으로 b, 높이 y의 처음과 끝 */
  const box = (f, a0, a1, b0, b1, y0, y1, col) => {
    const q = (a, b, y) => f(a, b, y);
    quad(q(a0, b1, y0), q(a1, b1, y0), q(a1, b1, y1), q(a0, b1, y1), col); quad(q(a1, b0, y0), q(a0, b0, y0), q(a0, b0, y1), q(a1, b0, y1), col);
    quad(q(a1, b1, y0), q(a1, b0, y0), q(a1, b0, y1), q(a1, b1, y1), col); quad(q(a0, b0, y0), q(a0, b1, y0), q(a0, b1, y1), q(a0, b0, y1), col);
    quad(q(a0, b1, y1), q(a1, b1, y1), q(a1, b0, y1), q(a0, b0, y1), col); quad(q(a0, b0, y0), q(a1, b0, y0), q(a1, b1, y0), q(a0, b1, y0), col);
  };
  return { quad, tri, box, data: () => ({ p, c, uv, ix }) };
}
/** 벽의 틀: 변 a-b의 가운데가 원점, 바깥(nx, nz)에서 볼 때 가로가 오른쪽. (가로, 앞으로, 높이) -> [x, y, z] */
export function wallFrame(ax, az, bx, bz, nx, nz, y) { const mx = (ax + bx) / 2, mz = (az + bz) / 2, rx = nz, rz = -nx; return (a, b, h) => [mx + rx * a + nx * b, y + h, mz + rz * a + nz * b]; }
/** 다각형의 변 i: 끝점, 길이, 바깥 방향 */
export function edge(P, i) {
  const n = P.length / 2, j = (i + 1) % n, ax = P[2 * i], az = P[2 * i + 1], bx = P[2 * j], bz = P[2 * j + 1], L = Math.hypot(bx - ax, bz - az) || 1; let A = 0; for (let k = 0, q = n - 1; k < n; q = k++) A += P[2 * q] * P[2 * k + 1] - P[2 * k] * P[2 * q + 1];
  const s = A > 0 ? 1 : -1; return { ax, az, bx, bz, L, nx: (bz - az) / L * s, nz: -(bx - ax) / L * s };
}
