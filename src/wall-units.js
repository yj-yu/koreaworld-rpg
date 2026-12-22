// 다세대 외벽 걸이형 에어컨 실외기, 절차적 추정(실측 아님: 세대별 실외기 위치,유무 데이터 없음)
// 원본: feat/bldg-house 1d2e14cb src/wall-units.js(BLDG-C, 같은 저장소), 배치 규칙,지오메트리는 그대로, 청크 캐시,색인,분산,메시 관리는 공용 src/street-props.js로 이관
// 배치: 렌더된 Near 청크 충돌체(coll.byChunk) 중 다세대로 보이는 건물(옥상 높이 − 중심 지반 9~20m, 풋프린트 60~600㎡,
//   물탱크,파라펫 띠 등 보조 충돌체 제외, 워커가 유형 k를 충돌체에 싣지 않아 높이,면적만 씀)의 외벽 변을 따라
//   층마다 창 아래(층 바닥 + 0.05m부터 0.6m 높이) 창 칸 중앙에 건다.
//   층,창 칸은 워커 외벽과 같은 격자를 근사: 층 높이 = (옥상 − 코핑 0.9m − 중심 지반) / round(그 값 / 유형별 층고), 창 칸 = 변 길이 / round(L / 유형별 창 폭). 예전엔 모든 유형을 3.1 x 3.3m로 봐서 실외기가 창 한가운데 떠 있었다
//   도로 쪽 면 우선: 변 바깥 4,8m 지점이 길(c≤6) 위면 창 칸의 55%, 아니면 20%(해시). 1층 제외, 도로 쪽 면은 상가 띠(4.5m) 위부터.
//   다음 경우 생략: 실외기 앞 0.45m 선(양끝,중앙)이 차도,골목(c≤5, 교량 제외) 위, 다른 건물 풋프린트(그 높이까지 올라오는) 안, 지형 미로딩,
//     (방범창도 벽 앞 0.02,0.2m 선으로 같은 검사) 그 선이나 벽 앞 0.02,0.2m 선(양끝,중앙)이 낮은 k 2 이웃(옥상 − 지반 ≤ 8.5m) 풋프린트 안이고 실외기 바닥이 그 옥상 + 3.3m(곡선 기와 지붕 몫) 아래
// 메시: 본체(0.8×0.6×0.3m) + 팬 그릴 판 + 철제 삼각 받침 2장 병합 InstancedMesh 1개(DC +1), 기본 MeshLambertMaterial(vertexColors), 셰이더 0
// 워커 바이트 0. 배치는 생성기(건물마다 yield), 공용부가 프레임당 3ms(저사양 2ms)까지만 진행해 큰 청크(원본 최대 13~15ms)도 여러 프레임에 나눔
import * as THREE from './three-ns.js';
import { createStreetProps, pip, hash, run, isBldg as isBuilding, ring, edge, mergeParts, Mmax, Mround, Mabs, Matan2, Mmin } from './street-props.js';
import { rnd } from './rooftop-props.js'; // 워커 건물 해시(hr)와 같은 정수 해시
import { assetUrl } from './streamer.js';
import { loadGlbGeometries } from './glb-lite.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// 상수는 지역 const(최소화 때 숫자로 접힘), 객체는 도구,검사용 export(번들에서 안 쓰이면 제거됨)
// 숫자 상수는 쓰는 곳에 같은 리터럴로 바꿈(번들 gzip 절감, 값,연산 순서 같아 결과 비트 동일), 아래 객체가 이름,값 표(도구,문서용, 번들에선 tree-shake로 빠짐)
export const UNIT = { W: 0.8, H: 0.6, D: 0.3, GAP: 0.05, FLOOR: 3.1, BAY: 3.3, COPING: 0.9, SHOP: 4.5, HMIN: 9, HMAX: 20, AMIN: 60, AMAX: 600, P_ROAD: 0.55, P_SIDE: 0.2, MIN_EDGE: 2.5 };

// 순수 배치 생성기(three 비의존). own: 이 청크 충돌체, near: 이웃 3×3 충돌체(침범 판정), roads: 이웃 3×3 roadSegs,
// bAt: near 격자 조회(공용부가 줌, 없으면 만듦). return [{ x, y, z, yaw }], y = 실외기 바닥, 로컬 +Z = 외벽 바깥 법선
// 인자 이름 = 공용 compute ctx 이름(coll,blds,H*ter) → compute에 함수 그대로
export function* placeUnitsSteps({ coll: own, rd: on, bAt, H: heightAt, ter: hasTerrain, maxCount = 4000 }) {
  // on = 공용 길 색인(ctx.rd, 조회마다 hi 5,6,다리 제외, 전 roadIndex(roads, 6)과 결과 같음)
  const roadAt = (x, z, pad, maxC) => on(x, z, pad, maxC, 0, 1);
  const inAny = (x, z) => bAt(x, z).some(b => isBuilding(b) && pip(x, z, b.pts)); // 워커 inB(자기 포함 모든 건물 풋프린트)와 같은 판정
  const inOther = (x, z, y, self) => bAt(x, z).some(b => b !== self && isBuilding(b) && b.top > y && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pip(x, z, b.pts));
  // 낮은 다세대,단독(k 2, 옥상 − 지반 ≤ 8.5 m: public/props/hanok-roofs.js 곡선 기와 지붕 대상 높이)은 지붕 몫 3.3 m(그 지붕 최고 높이 3.2 + 0.1)까지 찬 것으로 봄
  //   (regional-hanok-ridge: 이웃 벽 실외기가 한옥 곡선 지붕을 뚫음, 80c0ff142 실측 기반 높이 추정 뒤 드러남)
  const inRoof = (x, z, y, self) => bAt(x, z).some(b => b !== self && isBuilding(b) && b.k === 2 && b.top - heightAt(x, z) <= 8.5 && b.top + 3.3 > y && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && pip(x, z, b.pts));

  const out = [], bars = []; // 방범창은 따로 모아 끝에 붙임, 실외기 순서,청크 상한(maxCount, 실외기만 셈) 그대로
  for (const b of own) {
    if (!isBuilding(b) || out.length >= maxCount) continue;
    yield;
    const P = b.pts, [cx, cz, s, n] = ring(P), D = s < 0 ? -1 : 1;
    if (Mabs(s) < 120 || Mabs(s) > 1200 || // 면적 = |s|/2 비교를 2배로(÷2는 정확, 같은 판정)
        !hasTerrain(cx, cz)) continue;
    // 저층 방범창(B31 3위, 절차적 추정, 실제 설치 여부 데이터 없음): Q = 다세대(k=2)면 워커 창 칸 목표 폭 3.3,(0.8 + 0.35,hr(13,13)), 아니면 false
    //   (false면 L / Q = Infinity라 아래 칸 수 비교가 항상 거짓, 따로 k 검사 안 함)
    const gc = heightAt(cx, cz), hh = b.top - gc, Q = b.k === 2, j = .8 + .35 * rnd(Mround(cx * 13), Mround(cz * 13)),
      // 워커 창 격자(PROFILE[3], [12]): 아파트 2.9 x 3, 학교 등 k 4 3.6 x 3.3, 공장 k 6 폭 1.6(12 m 이상), 나머지 폭은 건물마다 다름
      W = b.k === 1 ? 3 : b.k === 4 ? 3.3 : b.k === 6 && hh >= 12 ? 1.6 : (b.k === 3 ? 3.6 : 3.3) * j, FL = b.k === 1 ? 2.9 : b.k === 4 || b.k === 7 ? 3.6 : 3.1;
    if (!(hh >= 9 && hh < 20) || b.fl === false) continue; // fl = 워커가 정한 층 수, 유리 커튼월은 false (벽걸이 실외기 없음)
    const facadeH = b.top - 0.9 - gc, rows = b.fl || Mmax(1, Mround(facadeH / FL)), fh = facadeH / rows;
    if (fh < 2.4) continue;
    for (let i = 0; i < n && out.length < maxCount; i++) {
      const [xi, zi, dx, dz, L] = edge(P, i, n);
      if (L < 2.5) continue;
      const ux = dx / L, uz = dz / L;
      const nx = D * uz, nz = -D * ux; // 워커와 같은 바깥 법선
      const mx = xi + dx / 2, mz = zi + dz / 2;
      const facing = [4, 8].some(e => roadAt(mx + nx * e, mz + nz * e, 0, 6));
      const p = facing ? 0.55 : 0.2, bays = Mmax(1, Mround(L / W));
      // 워커 면 역할과 같은 판정: 다세대 면 25,75% 두 점 바깥 2m 또는 4m가 건물 안이면 워커가 무창 측벽으로 그림 → 그 면엔 방범창 생략(빈 벽에 뜬 창살 방지). 실외기는 측벽에도 흔해 그대로. 이 판정은 청크 경계 너머 이웃도 봐 워커(같은 청크 건물만)보다 넓음, 창 있는 면에서 방범창이 빠질 수는 있어도 빈 벽에 남지는 않음
      const pw = Q && [2, 4].some(o => [.25, .75].every(t => inAny(xi + dx * t + nx * o, zi + dz * t + nz * o)));
      const yaw = Matan2(nx, nz);
      // 워커가 상가 층띠와 간판에 남긴 면(b.sg)은 중앙 최대 12m, 변 끝 1.6m 안쪽에 실외기 반폭 0.45m 여유를 둔다.
      // 워커 층 격자와 최대 1.1m 어긋나는 동이 있어 2~5층선까지 비운다.
      const sw = b.sg?.includes(i) && Mmin(6, L / 2 - 1.6) + 0.45;
      for (let f = 1; f < rows; f++) {
        const y = gc + f * fh + 0.05; // 본체 0.05~0.65m: 창 아래를 거의 가리지 않음
        if (facing && y < gc + 4.5) continue; // 도로 쪽 1층 상가 띠,차양 높이 피함
        for (let k = 0; k < bays && out.length < maxCount; k++) {
          const t = (k + 0.5) / bays * L, x = xi + ux * t, z = zi + uz * t;
          // 2층(f=1) 창마다 세로 창살 판, 실외기 해시,검사 전에(실외기 유무와 무관). 조건:
          //  , 워커 창 칸 수 = 실외기 칸 수(round(L/3.3))인 변만 → 칸 중심 = 워커 창 중심(창 폭 = 칸 × 0.656, 판 0.68배). 다르면 창과 어긋나므로 생략(정렬 96%, 표본 검사)
          // , 도로 쪽 면(facing) 제외 + 워커 상가 띠 판정과 같은 거리(앞 4,10,16m, c≤4, 여유 2m)에 길이 있으면 제외 → 상가 띠,창 간판 면을 피함
          //  , 높이: 실외기 층선(y = 층 바닥 + 0.05) + 층고 0.22 = 창 아래(유리 v 0.28~0.77), 판 높이 층고 × 0.5. 1층은 필로티(워커 50%) 판정 바이트 때문에 이번엔 제외
          //  , s z = −1(거울): 이 항목에선 실외기 부품이 벽 속으로 접혀 안 보이고 창살(벽 뒤 −0.09 → 앞 +0.09)만 보임. 실외기 항목(s 없음)에선 창살이 벽 속
          if (f < 2 && Q && !facing && !pw && ![4, 10, 16].some(e => roadAt(mx + nx * e, mz + nz * e, 2, 4)) && ![0.02, 0.2].some(d => [0, -0.4, 0.4].some(e => inRoof(x + nx * d + ux * e, z + nz * d + uz * e, y + fh * 0.22, b)))) bars.push({ x, y: y + fh * 0.22, z, yaw, s: [L / bays * 0.68, fh * 0.5, -1] }); //
          if (hash(x * 1.7 + f, z * 1.3 - f) >= p || f > 1 && f < 6 && Mabs(t - L / 2) < sw) continue;
          // 실외기 앞면 선(벽에서 0.45m)의 양끝,중앙: 차도 위,다른 건물 안이면 생략
          const fx = x + nx * 0.45, fz = z + nz * 0.45, hw = 0.8 / 2 + 0.05;
          const pts = [0, -hw, hw].map(e => [fx + ux * e, fz + uz * e]);
          if (pts.some(([qx, qz]) => roadAt(qx, qz, 0, 5) || inOther(qx, qz, y, b)) || [0.02, 0.2].flatMap(d => [0, -hw, hw].map(e => [x + nx * d + ux * e, z + nz * d + uz * e])).concat(pts).some(([qx, qz]) => inRoof(qx, qz, y, b))) continue;
          out.push({ x, y, z, yaw });
        }
      }
    }
  }
  return out.concat(bars);
}
// 한 번에 끝까지(노드 검사용)
export const placeUnits = opts => run(placeUnitsSteps(opts));

// 로컬: 벽면 z=0, +Z 바깥, y=0 = 본체 바닥
// glb(있으면): CC0 실외기 메시(public/models/wall-ac-unit-polyhaven.glb, Poly Haven exterior_aircon_unit 299 tris, 정점색, 같은 로컬 틀)를 본체,그릴,받침 대신 쓰고
//   방범창 살만 절차로 붙임. 같은 InstancedMesh 지오메트리 교체라 DC 그대로, 받기 전,실패 땐 아래 절차 상자
export function buildUnitGeometry(glb) {
  const body = [0.72, 0.72, 0.66], grille = [0.16, 0.17, 0.18], steel = [0.22, 0.23, 0.24]; // 선형 색(lin(0.86..) 근사)
  const parts = [], add = (g, rgb) => glb && rgb != steel || parts.push([g, rgb]);
  add(new THREE.BoxGeometry(0.8, 0.6, 0.3).translate(0, 0.3, 0.2), body);
  add(new THREE.PlaneGeometry(0.42, 0.42).translate(-0.13, 0.3, 0.354), grille); // 팬 그릴(앞면 왼쪽)
  // 철제 삼각 받침: 벽(z=0) 위 0.35m 아래 꼭짓점 → 본체 밑면 앞끝, 양면(±X 법선) 각 1장
  for (const x of [-0.32, 0.32]) {
    // 법선은 감기 방향으로 계산(+X 면,−X 면, 저장 값 ±1,0 비트 동일, 정적 해시로 확인)
    const tri = v => { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals(); return g; };
    glb || add(tri([x, 0, 0, x, 0, 0.35, x, -0.35, 0]), steel), glb || add(tri([x, 0, 0, x, -0.35, 0, x, 0, 0.35]), steel);
  }
  // 방범창 세로 창살 12개(로컬 폭 1 × 높이 1, 인스턴스 크기로 창 크기). 벽 뒤 z = −0.09, 법선 −Z(scale z −1: 감기 방향은 +Z 그대로),
  //   방범창 항목의 거울 행렬(s z −1)이 위치를 벽 앞 +0.09로, 법선을 바깥으로 돌림(거울은 감기를 뒤집으므로 앞면이 바깥을 향함). 실외기와 한 메시라 DC 0
  for (let i = 0; i < 12; i++) add(new THREE.PlaneGeometry(0.012, 1).scale(1, 1, -1).translate(i / 11 - 0.5, 0.5, -0.09), steel); //
  const bars = mergeParts(parts);
  if (!glb) return bars;
  const g = mergeGeometries([glb.toNonIndexed(), bars.toNonIndexed()]); // 살만 남으면 색인 지오메트리
  bars.dispose(); glb.dispose();
  return g;
}

export const createWallUnits = o => {
  // [SIGN-AC] 실제 상호 간판(1~3층 띠, 꼭대기) 판 위에 걸린 실외기는 숨김(크기 0). 간판 메시 userData.rects = [x, z, yB, yT, 반폭, nx, nz] 묶음
  const wr = (it, i, m) => {
    if (!i) { G.clear(); for (const g of o.streamer.root?.children || []) for (const c of g.children) { const r = c.userData.rects; if (r) for (let k = 0; k < r.length; k += 7) { const key = (r[k] >> 3) * 65536 + (r[k + 1] >> 3); (G.get(key) || G.set(key, []).get(key)).push(r.slice(k, k + 7)); } } }
    let hide = 0;
    for (let dx = -1; dx <= 1 && !hide; dx++) for (let dz = -1; dz <= 1 && !hide; dz++) for (const [x, z, yB, yT, hw, nx, nz] of G.get(((it.x >> 3) + dx) * 65536 + (it.z >> 3) + dz) || []) {
      const ex = it.x - x, ez = it.z - z;
      if (Mabs(ex * nx + ez * nz) < 1.2 && Mabs(ex * nz - ez * nx) < hw + .5 && it.y < yT + .15 && it.y + .65 > yB - .15) { hide = 1; break; }
    }
    const s = it.s;
    M4.makeRotationY(it.yaw).setPosition(it.x, it.y, it.z);
    if (hide) M4.scale(V3.setScalar(0));
    else if (s) M4.scale(V3.set(s[0], s[1], s[2]));
    m.setMatrixAt(i, M4);
  };
  const api = createStreetProps({ // o = { scene, heightAt, streamer, coll, isLowSpec } 그대로 공용부에
    ...o, geometry: buildUnitGeometry(), maxCount: 4800, // 방범창 몫(장면 최대 약 600개 관측)까지 2배
    radius: [170, 110], move: 50, target: 'coll', shadow: false, // 원본과 같음(receiveShadow), 실외기는 작아 원거리 이득이 적음 → Near 디테일보다 좁게
    compute: placeUnitsSteps,
    write: wr,
  }), up = api.update;
  let rev = 0, w = api.mesh, dead, mine;
  // CC0 실외기 메시로 교체(실패,노드 검사에선 절차 상자 유지). 절차 상자는 createStreetProps 정리가 한 번 지운다(여기서 또 지우면 두 번)
  loadGlbGeometries(assetUrl('models/wall-ac-unit-polyhaven.glb')).then(l => {
    const geos = Object.values(l), g = geos[0];
    if (dead) { geos.forEach(x => x.dispose()); return; }
    for (let k = 1; k < geos.length; k++) geos[k].dispose();
    if (g) w.geometry = mine = buildUnitGeometry(g);
  }, () => {});
  const dp = api.dispose; api.dispose = e => { dead = 1; dp(e); if (mine) { mine.dispose(); mine = null; } };
  // 간판 메시가 새로 붙으면(배치는 그대로) 이미 놓인 실외기만 다시 검사
  api.update = (dt, p) => { up(dt, p); const r = o.streamer.signRev; if (r !== rev && api.items.length) { rev = r; api.items.forEach((it, i) => wr(it, i, w)); w.instanceMatrix.needsUpdate = true; } };
  return api;
};
const G = new Map(), M4 = new THREE.Matrix4(), V3 = new THREE.Vector3();
