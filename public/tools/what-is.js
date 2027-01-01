// 화면 가운데에 무엇이 있나(gpu-a 촬영용, 번들 밖, 콘솔에서만 불러 씀): 카메라 앞 원뿔(cone 도) 안, maxD m 안의 메시,인스턴스를 각도 순으로
//   이름(메시 이름, 없으면 이름 있는 부모), 인스턴스 번호, 거리, 화면 가운데에서 각도, 크기(도형 상자 x 인스턴스,메시 크기, m), 기울기(로컬 위축과 세계 위의 각, 도),
//   표시: tilt(20도 넘게 기움), plank(높이 1.2 m 넘고 바닥 한 변 0.15 m 아래: 세워진 판)
// 쓰기: (await import(new URL('tools/what-is.js', document.baseURI))).whatIs(__game) -> console.table 과 배열
//   옵션 { maxD = 40, cone = 15, top = 25, all = false(지형,하늘 같은 큰 메시도) }
// [gpu-a shots-1214-n 진주 3] 세워진 벤치 같은 것을 어느 소품 층이 그렸는지 이름으로 바로 알려고 만듦
export function whatIs(G, { maxD = 40, cone = 15, top = 25, all = false } = {}) {
  const T = G?.THREE, scene = G?.scene, cam = G?.camera;
  if (!T || !scene || !cam) return [];
  cam.updateMatrixWorld?.();
  const eye = new T.Vector3().setFromMatrixPosition(cam.matrixWorld), fwd = new T.Vector3(0, 0, -1).transformDirection(cam.matrixWorld);
  const M = new T.Matrix4(), W = new T.Matrix4(), P = new T.Vector3(), Q = new T.Quaternion(), S = new T.Vector3(), U = new T.Vector3(), D = new T.Vector3(), SZ = new T.Vector3();
  const cosC = Math.cos(cone * Math.PI / 180), out = [];
  const nameOf = o => { for (let p = o; p; p = p.parent) if (p.name) return p.name; return o.type; };
  const add = (o, i, mw) => {
    mw.decompose(P, Q, S);
    D.subVectors(P, eye); const d = D.length(); if (d > maxD || d < 0.05) return;
    const c = D.dot(fwd) / d; if (c < cosC) return;
    const bb = o.geometry?.boundingBox; if (!bb) return;
    bb.getSize(SZ); const w = SZ.x * Math.abs(S.x), h = SZ.y * Math.abs(S.y), dp = SZ.z * Math.abs(S.z);
    if (!all && Math.max(w, h, dp) > 60) return;
    U.set(0, 1, 0).applyQuaternion(Q); const tilt = Math.acos(Math.max(-1, Math.min(1, U.y))) * 180 / Math.PI;
    const flags = [tilt > 20 && 'tilt', h > 1.2 && Math.min(w, dp) < 0.15 && Math.max(w, dp) < 0.8 && 'plank'].filter(Boolean).join(' ');
    out.push({ name: nameOf(o), i, d: +d.toFixed(1), ang: +(Math.acos(Math.min(1, c)) * 180 / Math.PI).toFixed(1), size: `${w.toFixed(2)} x ${h.toFixed(2)} x ${dp.toFixed(2)}`, tilt: +tilt.toFixed(0), flags });
  };
  scene.updateMatrixWorld?.();
  scene.traverse(o => {
    if (!o.isMesh || o.visible === false || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    if (o.isInstancedMesh) { for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, M); add(o, i, W.multiplyMatrices(o.matrixWorld, M)); } }
    else add(o, -1, o.matrixWorld);
  });
  out.sort((a, b) => a.ang - b.ang || a.d - b.d);
  const res = out.slice(0, top);
  globalThis.console?.table?.(res);
  return res;
}
