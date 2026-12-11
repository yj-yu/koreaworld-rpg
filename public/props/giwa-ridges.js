// 지방 워커 기와 우진각(충돌체 gw) 용마루 덮개: 먹색 기와 단 하나로 워커의 회백 용마루 상자를 감쌈
// 까닭: 워커는 기와 우진각 용마루에 회백 상자(PALETTE[0], 길이 2hl + 0.3, 폭 0.3, 용마루 −0.1 ~ +0.2, 밑면 원점)와 그 위 어두운 띠(길이 2hl + 0.4, 폭 0.22, +0.2 ~ +0.32)를 그림.
//   gpu-a 촬영(shots-1211-m 2, 전주 한옥마을 35.8150,127.1530)에서 이것이 지붕보다 긴 넓고 평평한 흰 판으로 보임. 워커는 바이트 예산이 차서 못 고침
// 덮개: 충돌체 ridge(용마루 양끝 x,z)와 top(= 용마루 높이 = 워커 top + hipRise)으로 길이 = 용마루 + 0.44, 폭 0.34, 용마루 −0.12 ~ +0.36 상자(먹기와 × 0.78)
//   실제 한옥 용마루도 짙은 기와를 쌓은 단. 서울 청크(manifest에 있는 청크)는 그대로(이 모듈은 지방 청크만)
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
// 메시 1개(DC +1): 단위 상자(Lambert, 단색), 이름 giwa-ridges. 충돌체 없음
export function make(L) {
  const { THREE, createStreetProps, run, mergeParts } = L;
  const { hypot: Mhypot, atan2: Matan2 } = Math;
  const RIDGE = [0.196, 0.212, 0.235].map(v => (v * 0.78) ** 2.2);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 반환 [{ x, y, z, yaw, s }]
  function* placeSteps({ coll: list }) {
    const out = [];
    let k = 0;
    for (const b of list) {
      if (++k % 256 === 0) yield;
      if (!b.gw || !(b.ridge?.length >= 4)) continue;
      const [x0, z0, x1, z1] = b.ridge, l = Mhypot(x1 - x0, z1 - z0), ex = l > 1e-6 ? (x1 - x0) / l : 1, ez = l > 1e-6 ? (z1 - z0) / l : 0;
      out.push({ x: (x0 + x1) / 2, y: b.top + 0.12, z: (z0 + z1) / 2, yaw: Matan2(-ez, ex), s: [l + 0.44, 0.48, 0.34] });
    }
    return out;
  }
  const MAX = 6000;
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3();
    const api = createStreetProps({
      ...o, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), RIDGE]]), maxCount: MAX, radius: [450, 280], move: 60, target: 'coll',
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps(ctx) : []; },
      write: (it, i, m) => m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s))),
    });
    api.mesh.name = 'giwa-ridges';
    return api;
  };
  return { placeSteps, place: o => run(placeSteps(o)), RIDGE, create };
}
