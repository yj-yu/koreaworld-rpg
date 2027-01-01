// 터널 입구의 물리와 워커의 벽이 같은 진입로를 사용한다.
// 좌표를 데시미터로 저장할 때 양 끝의 이웃 점이 겹치면 다음 점으로 방향을 잰다.
export function insidePoint(P, end) {
  const i = end ? P.length - 1 : 0, p = P[i], step = end ? -1 : 1;
  for (let j = i + step; P[j]; j += step) {
    if (P[j][0] !== p[0] || P[j][1] !== p[1]) return P[j];
  }
  return p;
}

// 같은 끝점에 여러 램프가 붙으면 터널 안쪽과 방향이 가장 가까운 램프를 선택한다.
export function portalRamp(items, p, q) {
  let best = null, score = 0;
  for (const r of items) {
    if (r.t !== 3 || r.P.at(-1)[0] !== p[0] || r.P.at(-1)[1] !== p[1]) continue;
    const v = insidePoint(r.P, true), dx = v[0] - p[0], dz = v[1] - p[1];
    const dot = (dx * (q[0] - p[0]) + dz * (q[1] - p[1])) / (Math.hypot(dx, dz) || 1);
    if (dot > score) { best = r; score = dot; }
  }
  return best;
}
