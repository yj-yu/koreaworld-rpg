// 송도 트라이보울의 폭 3m 진입교 두 구간만 받친다. 연못과 유리 현관은 제외한다.
// 설계 중심선으로 다시 계산하면 꺾이는 점(-9, 9.5)에서 멈출 때 틈이 생긴다.
// songdo-tri-bowl.glb에 저장된 상판 모서리를 모델 기준 미터로 읽은 값이다.
const spans = [
  [[-11.29989, 49.9711], [-10.49969, 9.4706], [-7.50034, 9.52919], [-8.30053, 50.02969]],
  [[-8.2749, 8.18699], [5.32293, 15.68722], [3.87635, 18.31303], [-9.72514, 10.8128]],
];

export function support(entry) {
  if (!entry?.nearLoaded || !entry.nearGroup?.visible) return [];
  const { x, y, z } = entry.nearGroup.position;
  return spans.map(span => ({
    pts: span.map(([u, v]) => [x + u, z + v]),
    bottom: y + .1, top: y + .42, walkableRoof: true,
  }));
}
