// 길게 뻗은 큰 메시(선로)를 그리기 1번 그대로 두고 화면에 드는 구간만 그린다.
// 삼각형을 그 메시가 가장 길게 뻗은 방향으로 늘어놓고 BINS 토막마다 상자를 잡아 둔다. 그릴 때 카메라에 드는 첫 토막부터 마지막 토막까지만 그린다.
// 보이는 그림은 같다. 토막 상자가 화면에 조금이라도 걸치면 그리므로 빠지는 삼각형이 없다. 그림자나 반사 카메라도 저마다 제 화면으로 고른다.
const BINS = 48;

// 색인을 새 순서로 바꾸고 토막 표를 돌려준다. 프레임을 나눠 쉬도록 제너레이터로 돈다
export function* axisOrder(P, I) {
  const n = I.length / 3;
  let sx = 0, sz = 0, xx = 0, zz = 0, xz = 0;
  for (let t = 0; t < n; t++) { const o = I[3 * t] * 3; sx += P[o]; sz += P[o + 2]; }
  sx /= n; sz /= n;
  yield;
  for (let t = 0; t < n; t++) { const o = I[3 * t] * 3, a = P[o] - sx, b = P[o + 2] - sz; xx += a * a; zz += b * b; xz += a * b; }
  const a = Math.atan2(2 * xz, xx - zz) / 2, ux = Math.cos(a), uz = Math.sin(a);
  yield;
  let lo = Infinity, hi = -Infinity;
  for (let t = 0; t < n; t++) { const o = I[3 * t] * 3, s = (P[o] - sx) * ux + (P[o + 2] - sz) * uz; if (s < lo) lo = s; if (s > hi) hi = s; }
  const k = BINS / (hi - lo + 1e-3), bin = new Uint8Array(n), start = new Uint32Array(BINS + 1), box = new Float32Array(BINS * 6);
  for (let b = 0; b < BINS; b++) box.set([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], b * 6);
  yield;
  for (let t = 0; t < n; t++) {
    const o = I[3 * t] * 3, b = bin[t] = Math.floor(((P[o] - sx) * ux + (P[o + 2] - sz) * uz - lo) * k), q = b * 6;
    start[b + 1]++;
    for (let c = 0; c < 3; c++) { const v = I[3 * t + c] * 3; for (let d = 0; d < 3; d++) { const w = P[v + d]; if (w < box[q + d]) box[q + d] = w; if (w > box[q + 3 + d]) box[q + 3 + d] = w; } }
  }
  for (let b = 0; b < BINS; b++) start[b + 1] += start[b];
  yield;
  const at = start.slice(), out = new I.constructor(I.length);
  for (let t = 0; t < n; t++) { const o = at[bin[t]]++ * 3; out[o] = I[3 * t]; out[o + 1] = I[3 * t + 1]; out[o + 2] = I[3 * t + 2]; }
  return { index: out, start, box };
}

// m: 투영 x 보기 행렬(열 우선 16칸). 화면에 드는 [첫 삼각형, 수]
export function visibleRange({ start, box }, m) {
  let a = -1, z = -1;
  bin: for (let b = 0; b < BINS; b++) {
    if (start[b] === start[b + 1]) continue;
    // 네 옆면: w + x, w - x, w + y, w - y >= 0. 상자에서 가장 안쪽인 귀퉁이도 밖이면 안 보인다
    for (let r = 0; r < 2; r++) for (let s = -1; s < 2; s += 2) {
      let d = m[15] + s * m[12 + r];
      for (let c = 0; c < 3; c++) { const v = m[4 * c + 3] + s * m[4 * c + r]; d += v * box[b * 6 + c + (v > 0 ? 3 : 0)]; }
      if (d < 0) continue bin;
    }
    if (a < 0) a = b;
    z = b + 1;
  }
  return a < 0 ? [0, 0] : [start[a], start[z] - start[a]];
}

export function cullAlong(T, mesh, order) {
  const pv = new T.Matrix4();
  mesh.onBeforeRender = (_r, _s, cam) => {
    const [a, n] = visibleRange(order, pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse).multiply(mesh.matrixWorld).elements);
    mesh.geometry.setDrawRange(a * 3, n * 3);
  };
}
