// 상가 앞 보도 A형 입간판, 절차적 추정(실측 아님: 일반 업종 문구, 실제 상호,위치 데이터 없음)
// 상가 띠 면(T53 결과, projecting-signs facesFromShop) 중 해시 30%: 면 위 해시 지점, 벽에서 1.1m 앞 보도에 길 쪽을 보게 세움
// 생략: 간판 바닥 네 모서리(±0.3,±0.25m),중심이 차도(c≤5, 다리 제외) 노면 + 0.3m 안, 어느 건물 안, 지형 미로딩
// 공용 street-props(target 'shop'). InstancedMesh 1개, 런타임 캔버스 아틀라스 + 인스턴스 색으로 그림 고르기
import * as THREE from './three-ns.js';
import { createStreetProps, dress, stub, atPorch, pip, hash, run, groundIndex, Matan2 } from './street-props.js';
import { facesFromShop } from './projecting-signs.js';

// 일반 업종 한국어 문구 [윗줄, 아랫줄, 바탕색, 글자색, 강조 띠 색] (실제 상호 아님, 추정)
export const BOARD_TEXTS = [
  ['아메리카노', '영업중', '#24292e', '#f8f5ee', '#d9a441'],
  ['오늘의 빵', '갓 구운', '#f4ead8', '#3c2a1e', '#b56733'],
  ['점심특선', '백반 정식', '#fffdf8', '#222222', '#b83227'],
  ['컷트 펌', '예약 환영', '#f2f4f7', '#1f2d3d', '#4a6b8a'],
  ['계절 과일', '산지 직송', '#f5f8f0', '#1f3a24', '#4d8b31'],
  ['생맥주', '포장 가능', '#2b211a', '#fff4d6', '#d4822a'],
  ['수선 세탁', '당일 완료', '#eef5fb', '#1b3a57', '#2b6cb0'],
  ['꽃다발', '주문 제작', '#fdf6f6', '#4a2c32', '#c06c84'],
];

export const placeBoards = o => run(placeBoardsSteps(o));
// 인자 이름 = 공용 compute ctx 이름(coll,blds,H*ter) → compute에 함수 그대로
export function* placeBoardsSteps({ shop, faces = facesFromShop(shop), rd: on, bAt, H: heightAt, ter: hasTerrain, rm, tx, tz }) {
  const gy = yield* groundIndex(rm, heightAt, tx, tz), out = []; // gy: 바닥 네 점 노면,보도 보정 최저값
  let k = 0;
  for (const f of faces) {
    if (++k % 8 === 0) yield;
    const h = hash(f.ax + f.bx * 3, f.az + f.bz * 3);
    if (h > 0.3) continue;
    const t = 0.2 + h * 2, x = f.ax + (f.bx - f.ax) * t + f.nx * 1.1, z = f.az + (f.bz - f.az) * t + f.nz * 1.1;
    if (bAt(x - f.nx * 1.4, z - f.nz * 1.4).some(b => atPorch(b, x, z, .4))) continue;
    const P = [[-.3, -.25], [.3, -.25], [-.3, .25], [.3, .25], [0, 0]].map(([o, w]) => [x - f.nz * o + f.nx * w, z + f.nx * o + f.nz * w]), y = gy(P);
    if (P.some(([px, pz]) => on(px, pz, 0.3, 5, 0, 1) || bAt(px, pz).some(b => pip(px, pz, b.pts))) || !hasTerrain(x, z) || y !== y) continue; // 네 점 바닥 차 > 0.25m(경사)면 생략
    out.push({ x, y, z, yaw: Matan2(f.nx, f.nz), col: f.col, kind: ((h / 0.3) * BOARD_TEXTS.length | 0) % BOARD_TEXTS.length });
  }
  return out;
}

const m = new THREE.Matrix4(), col = new THREE.Color();
export function createSidewalkBoards(o) {
  // 그림 8장(한 장 192 × 320)과 틀 모양은 public/props/shop-alley-dress.js boards가 채운다. 인스턴스 색 r = 그림 번호
  const K = BOARD_TEXTS.length, cv = document.createElement('canvas');
  cv.width = 192 * K; cv.height = 320;
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  return dress(createStreetProps({
    ...o, geometry: stub(), material: new THREE.MeshLambertMaterial({ map: tex, vertexColors: true }), col: true,
    maxCount: 1200, radius: [260, 160], move: 80, target: 'shop', ground: true,
    compute: placeBoardsSteps,
    write: (q, i, mesh) => { mesh.setMatrixAt(i, m.makeRotationY(q.yaw).setPosition(q.x, q.y, q.z)); mesh.setColorAt(i, col.setRGB(((q.kind || 0) + .5) / K, 1, 1)); },
  }), 'boards', o, BOARD_TEXTS);
}
