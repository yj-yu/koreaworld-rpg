// [B11] 상가 앞 보도 A형 입간판 — 절차적 추정(실측 아님: 상호·문자 없음, 실제 위치 데이터 없음)
// 상가 띠 면(T53 결과, projecting-signs facesFromShop) 중 해시 30%: 면 위 해시 지점, 벽에서 1.1m 앞 보도에 길 쪽을 보게 세움
// 생략: 간판 바닥 네 모서리(±0.3·±0.25m)·중심이 차도(c≤5, 다리 제외) 노면 + 0.3m 안 · 어느 건물 안 · 지형 미로딩. 색 = 그 면 상가 띠 색(instanceColor)
// 공용 street-props(target 'shop'). InstancedMesh 1개, Lambert, 셰이더 0
// [BLDG-A5k] 통합본 공용부에 맞춤(civic b3b6cd66과 같은 규칙): 공용 roadIndex(pad 0.3 — 상자 ±(폭/2+0.3)으로 civic 판 격자와 같음)·mergeParts·기본 write·공용 프레임 예산(생성기, 면 8개마다 yield)
import * as THREE from './three-ns.js';
import { createStreetProps, pip, hash, run, roadIndex, mergeParts, groundIndex } from './street-props.js';
import { facesFromShop } from './projecting-signs.js';

export const placeBoards = o => run(placeBoardsSteps(o));
// [BLDG-A5o] 인자 이름 = 공용 compute ctx 이름(coll·blds·H·ter) → compute에 함수 그대로
export function* placeBoardsSteps({ shop, faces = facesFromShop(shop), roads, bAt, H: heightAt, ter: hasTerrain, rm, tx, tz }) {
  const on = yield* roadIndex(roads, 5, undefined, 0.3), gy = yield* groundIndex(rm, heightAt, tx, tz), out = []; // [B17] gy: 바닥 네 점 노면·보도 보정 최저값
  let k = 0;
  for (const f of faces) {
    if (++k % 8 === 0) yield;
    const h = hash(f.ax + f.bx * 3, f.az + f.bz * 3);
    if (h > 0.3) continue;
    const t = 0.2 + h * 2, x = f.ax + (f.bx - f.ax) * t + f.nx * 1.1, z = f.az + (f.bz - f.az) * t + f.nz * 1.1;
    const P = [[-.3, -.25], [.3, -.25], [-.3, .25], [.3, .25], [0, 0]].map(([o, w]) => [x - f.nz * o + f.nx * w, z + f.nx * o + f.nz * w]), y = gy(P);
    if (P.some(([px, pz]) => on(px, pz, 0.3, 5, 0, 1) || bAt(px, pz).some(b => pip(px, pz, b.pts))) || !hasTerrain(x, z) || y !== y) continue; // [B17] 네 점 바닥 차 > 0.25m(경사)면 생략
    out.push({ x, y, z, yaw: Math.atan2(f.nx, f.nz), col: f.col });
  }
  return out;
}

export function createSidewalkBoards(o) {
  const panel = s => [new THREE.BoxGeometry(0.5, 0.85, 0.03).rotateX(-s * 0.2).translate(0, 0.42, s * 0.08), [1, 1, 1]]; // A형: 앞뒤 판 위에서 맞닿음
  const props = createStreetProps({
    ...o, name: 'sidewalk-boards', geometry: mergeParts([panel(1), panel(-1)]), alias: 'boards',
    maxCount: 1200, radius: [260, 160], move: 80, target: 'shop', ground: true,
    compute: placeBoardsSteps,
  });
  props.mesh.setColorAt(0, new THREE.Color()); // instanceColor 버퍼 maxCount로 미리 할당
  return props;
}
