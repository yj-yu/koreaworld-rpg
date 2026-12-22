// 돌출 간판, 절차적 추정(실측 아님: 상호,문자,실제 간판 위치 데이터 미사용)
// 대상 면: 워커가 이미 그린 1층 상가 띠(T53 규칙 적용 결과)가 붙은 외벽 면 = Near 청크 shop 메시의 사각형(정점 A,B,C,D 4개씩)
//   → 그 면 띠 위 2~4층 높이, 면 양끝 중 한쪽(해시) 모서리 0.9m 안쪽에 벽에서 수직으로 튀어나온 세로 간판
//   (벽에서 0.15m 띄운 위아래 철물 + 판 폭 0.6m,두께 0.25m,높이 1.5~3m, 색은 그 면 상가 띠의 SIGN 팔레트 색을 약간 어둡게)
// 생략: 저층 아님(지반~옥상 25m 초과), 간판 위가 옥상 0.5m 안, 판 바깥 끝이 차도(c≤5) 가장자리 0.3m 넘어 들어감
//      , 판 네 모서리,중심이 이웃 건물(간판 밑면보다 높은) 풋프린트 안, 면 해시 30%(전부 달면 과밀)
// 메시: 판+철물 병합 InstancedMesh 1개(DC +1), 기본 MeshLambertMaterial(vertexColors) + instanceColor, 커스텀 셰이더 0, 밤 발광 없음
// 워커 무수정: Near 청크의 shop 메시 정점,collider(byChunk),roadSegs만 읽음.
// 청크 캐시,상가 띠 메시 찾기,충돌체 색인,프레임당 1청크,InstancedMesh 관리는 공용 src/street-props.js, 여기엔 배치,지오메트리만
import * as THREE from './three-ns.js';
import { createStreetProps, dress, atPorch, pip, hash, run, mergeParts, ring, Mmax, Mmin, Mround, Mhypot, Matan2, Mfloor } from './street-props.js';
import { getSh } from './streamer.js';

// 상수는 지역 const(최소화 때 숫자로 접힘), 객체는 도구,검사용 export(번들에서 안 쓰이면 제거됨)
// 숫자 상수는 쓰는 곳에 같은 리터럴로 바꿈(번들 gzip 절감, 값,연산 순서 같아 결과 비트 동일), 아래 객체가 이름,값 표(도구,문서용, 번들에선 tree-shake로 빠짐)
export const PSIGN = { SHOP_H: 4.2, W: 0.6, T: 0.25, GAP: 0.15, H0: 1.5, H1: 3, CORNER: 0.9, MAX_H: 25, ROAD_PAD: 0.3, P: 0.7 };
// 한국 동네 상가 돌출 간판 일반 업종 12종 [업종명, 바탕색, 글자색, 주층(1=1층, 2=2~4층), 심야 점등] (실제 개별 상호 아님, 추정)
export const SIGN_CATEGORIES = [
  ['약국', '#ffffff', '#1b7a3d', 1, 1],
  ['치과', '#f5f8fc', '#1a4f8b', 2, 0],
  ['한의원', '#f7f2e8', '#4a3520', 2, 0],
  ['미용실', '#242933', '#f5f0e6', 2, 0],
  ['부동산', '#1e4e8c', '#ffffff', 1, 0],
  ['카페', '#2b2420', '#f6e7c8', 1, 1],
  ['분식', '#d94826', '#fff9eb', 1, 1],
  ['세탁', '#e8f3fb', '#1d5b96', 1, 0],
  ['학원', '#1b3556', '#ffd659', 2, 1],
  ['호프', '#1f1c24', '#ffbe3d', 2, 1],
  ['당구장', '#14523a', '#ffffff', 2, 1],
  ['노래방', '#29173b', '#ff6eb4', 2, 1],
];
export function pickSignCategory(x, z, floor = 2) {
  const pool = SIGN_CATEGORIES.filter(c => c[3] === (floor <= 1 ? 1 : 2));
  const list = pool.length ? pool : SIGN_CATEGORIES;
  return list[(hash(x * 0.73, z * 0.91) * list.length | 0) % list.length];
}
// 야간 발광 세기: 낮(0.04) -> 0.006, 노을(0.52) -> 1.08, 밤(1.15) -> 5.29 (상가 shopGlow 제곱 비례)
export const signNightGlow = s => { const v = Math.max(0, Number(s) || 0); return v * v * 4; };

// 순수 배치(three 비의존, 노드 검사용)
//  faces: [{ ax, az, bx, bz, st, nx, nz, col:[r,g,b] }] (상가 띠 면), blds: 충돌체 건물({pts,x0,z0,x1,z1,top}), roads: roadSegs
//  반환: [{ x, y, z, yaw, h, col }], 로컬 +X = 벽 바깥 법선, y = 간판 밑면
// 생성기(면 8개마다 yield, 공용 프레임 예산으로 분할). placeSigns = 끝까지 실행한 결과(같음)
export const placeSigns = o => run(placeSignsSteps(o));
// 인자 이름 = 공용 compute ctx 이름(coll,blds,H*ter) → compute에 함수 그대로
export function* placeSignsSteps({ shop, faces = facesFromShop(shop), blds, rd, bAt, H }) {
  // 차도 가장자리 안쪽으로 pad 넘게 들어간 점(중심선 거리 < 폭/2 − pad, 다리 제외)
  const overRoad = (x, z) => rd(x, z, -0.3, 5, 0, 1);
  const out = [];
  let k = 0;
  for (const f of faces) {
    if (++k % 8 === 0) yield;
    const L = Mhypot(f.bx - f.ax, f.bz - f.az);
    if (L < 0.5) continue;
    const ux = (f.bx - f.ax) / L, uz = (f.bz - f.az) / L, mx = (f.ax + f.bx) / 2, mz = (f.az + f.bz) / 2;
    const own = bAt(mx - f.nx * 0.3, mz - f.nz * 0.3).find(b => pip(mx - f.nx * 0.3, mz - f.nz * 0.3, b.pts));
    if (!own || own.k > 6 || own.top - f.st > 20.8) continue; // 공공(k=7) 상가 띠 면(main 유리 1층 복원, B68)엔 창 간판,차양,돌출 간판 없음, main(de625302)엔 이 소품 자체가 없었고 9dce는 k=7 띠 제외
    const T = own.top - 0.5 - (own.ridge ? own.ridge[4] : 0); // A5y nit 2: 간판,창 간판 윗끝 한계 = 처마 −0.5m(모임,박공지붕 top = 용마루, civic-props와 같은 처마 식)
    // 2,3층 창 간판(B21 3위): 면 해시 g<0.5(50%)면 상가 띠 위 첫 층에 가로 색 시트, g<0.2면 그 위 층에도. 폭 min(L−2.4, 2+8g)m(면 가운데, 모서리 돌출 간판 자리 비킴),높이 1+g m
    //   층선은 실외기(wall-units)와 같은 격자(gc = 메인 스레드 H(꼭짓점 평균), 워커 shop gc는 DEM 차이로 어긋남, 층고 = (옥상−0.9−gc)/round(÷3.1)), 시트 밑면 = max(상가 띠 위 st+0.1, 시트 최대 높이 안의 가장 높은 층선 L+0.8), L의 실외기 띠(L+0.05~0.65) 위, 다음 층선 L+층고(≥2.4) 아래(시트 ≤1.5m)라 안 겹침, 위층은 층고씩
    // 같은 판 메시를 로컬 Z=벽 법선으로 납작하게(깊이 0.4배 → 판 앞면 벽에서 3.5cm, 철물은 벽 속, 테두리 판면은 깜빡임 때문에 상자 하나로). 색 = 그 면 상가 띠 색. 양끝이 자기 건물 앞이고 더 높은 이웃 밖일 때만
    const g = hash(mx * 3, mz * 3), w = Mmin(L - 2.4, 2 + g * 8), sx = w / 0.6, [cx, cz] = ring(own.pts), gc = H(cx, cz), fa = own.top - 0.9 - gc, fh = fa / Mmax(1, Mround(fa / 3.1));
    // 워커 2~4층 가로 간판(, 충돌체 sg = 간판 단 변 번호) 면의 창 간판은 맨 아래 가로 간판 밑면(워커 지반 + 1.8층)보다 위로 올라가면 생략, 가로 간판 우선, 간판끼리 겹침 0
    // 면 = 변 시작점(상가 띠 사각형 첫 정점 = 워커 P[i], Float32라 1cm 허용), 워커 지반 = 띠 윗끝 f.st − 4.2(워커 gc를 그대로, 메인 gc는 표본점이 달라 같지 않음. [A44 정정] 때 적은 'DEM 차이 1m 넘게'는 빌드 밖 heightAt이 개요 지형만 읽은 측정 오류. 띠 윗끝이 옥상 상한에 걸린 면은 지반이 낮게 잡혀 더 보수적)
    // 층 높이 = 워커 식(옥상 − 코핑 − 지반) / round(÷3.1), 워커 detailFacade(코핑 0.9 유무)를 여기서 모르므로 두 경우 중 낮은 쪽, (면 통째 생략) 대비 창 간판 9,123장 되살림
    for (let j = 0, y; g < 0.5 && w > 1.5 && j < 1 + (g < 0.2); j++)
      if ((y = Mmax(f.st + 0.1, gc + Mfloor((f.st - gc + 1.55) / fh) * fh + 0.8) + j * fh) + 1 + g < T && !([0, 0.9].some(c => y + 1 + g > f.st - 4.2 + 1.8 * (c = own.top - c - f.st + 4.2) / Mmax(1, Mround(c / 3.1))) && own.sg?.some(i => Mhypot(own.pts[i * 2] - f.ax, own.pts[i * 2 + 1] - f.az) < 0.01)) && [-w, w].every(e => { const x = mx + ux * e / 2, z = mz + uz * e / 2; return pip(x - f.nx * 0.3, z - f.nz * 0.3, own.pts) && !bAt(x, z).some(b => b !== own && b.top > y && pip(x + f.nx * 0.1, z + f.nz * 0.1, b.pts)); }))
        out.push({ x: mx - f.nz * 0.45 * sx - f.nx * 0.015, y, z: mz + f.nx * 0.45 * sx - f.nz * 0.015, yaw: Matan2(f.nx, f.nz), s: [sx, 1 + g, 0.4], col: f.col });
    // 상가 칸 차양(B31 4위, 절차적 추정): 띠 칸(워커 띠 무늬와 같은 칸 폭 w = L/round(L/4.5)) 칸 가운데 앞 1m 해시 < 0.4만, 칸 폭 −0.6m,깊이 1.02m(판 0.6 × 1.7),두께 0.4m 상자 차양을 띠 윗끝 −1.5m(윗면 = 간판대 바로 아래)에, 얇은 판은 눈높이에서 선으로만 보여 두께를 줌
    //   색 = 0.6 − 0.5 × 띠 색(선형, 채널마다), 늘 띠와 다른 보색 계열(빨강 띠 → 청록, 아이보리 → 짙은 남색, 노랑 → 파랑, 파랑 → 황갈, 짙은 회색 → 밝은 회색)
    //   워커 면 전체 차양(k=3)은 제거하고 이것으로 대체. 생략: 바깥 끝 가운데(X,Z)가 차도 안,어느 건물 안,지면 +2.3m가 차양 밑면보다 높음
    // 끝 검사(A5ai important 1, 가운데 한 점만 보던 탓에 9.3%가 차도 위,건물 속): 가운데 + 양끝(실제 반폭 = 안쪽 면 상자 0.27 × z 배율 / 2 = 0.54w − 0.324, 명목보다 8% 넓음)의
    // 바깥 끝(벽 앞 1.025m),벽쪽 끝(벽 앞 0.1m) 4점 모두 차도 밖,어느 건물 밖일 때만(대체된 워커 차양의 끝선 검사와 같은 취지)
    //   같은 판 메시를 납작하게(로컬 X = 법선, 판 x 0.15~0.75 × 1.7 → 원점을 벽 안쪽 0.25m로(판 뒷면이 벽 앞 5mm) 옮겨 판 뒷면 = 벽, 철물은 벽 속)
    for (let w = L / Mmax(1, Mround(L / 4.5)), t = w / 2, X, Z; t < L; t += w)
      hash(X = f.ax + ux * t + f.nx, Z = f.az + uz * t + f.nz) < 0.4 && !atPorch(own, X, Z, w / 2) && H(X, Z) < f.st - 3.8 && [[0, 0], [0.025, 1], [0.025, -1], [-0.9, 1], [-0.9, -1]].every(([o, e]) => { const x = X + f.nx * o + ux * e * (0.54 * w - 0.324), z = Z + f.nz * o + uz * e * (0.54 * w - 0.324); return !overRoad(x, z) && !bAt(x, z).some(b => pip(x, z, b.pts)); }) &&
        out.push({ x: X - f.nx * 1.25, y: f.st - 1.5, z: Z - f.nz * 1.25, yaw: Matan2(-f.nz, f.nx), s: [1.7, 0.4, w * 4 - 2.4], col: f.col.map(v => 0.6 - v * 0.5) });
    // [SIGN-V] 글자 없는 추정 돌출 판은 뺌: 실제 상호가 적힌 돌출 세로 간판을 src/signs.js(fl 5)가 상가 자료로 그림
  }
  return out;
}

// 상가 띠 메시 정점 → 면 목록 (정점 4개 = A(xi,base) B(xj,base) C(xj,st) D(xi,st), 법선 수평)
export function facesFromShop(geo) {
  const P = geo.attributes.position.array, N = geo.attributes.normal.array, C = geo.userData?.tint || geo.attributes.color.array, out = [];
  for (let v = 0; v + 3 < P.length / 3; v += 4) {
    const a = v * 3, d = (v + 3) * 3;
    // Removed the gc field (−6B): the B68b filter used to test top − gc > 25 with gc = st − 4.2; it now tests top − st > 20.8 directly. The note below explains why gc was only an approximation.
    // gc = st − 4.2는 근사: 워커 st = min(gc + 4.2, top − 0.6, facadeTop)라 상한 걸린 저층 면은 실제 gc보다 최대 약 3.7m 낮음, 지금은 top − gc > 25 거르기에만 써서 영향 없음, 지반 높이로 쓰지 말 것(A5aw nit 1)
    out.push({ ax: P[a], az: P[a + 2], bx: P[a + 3], bz: P[a + 5], st: P[d + 1], nx: N[a], nz: N[a + 2], col: [C[a], C[a + 1], C[a + 2]] });
  }
  return out;
}

// 로컬: +X 벽 바깥, y 0~1(인스턴스 y 배율 = 판 높이), 판은 x 0.15~0.75, z ±0.125, 위아래 철물은 벽(x 0)~판
function buildSignGeometry() {
  // 부품 목록을 mergeParts 형식([geo, rgb, x, y, z]) 리터럴로(add 도우미 제거, 순서 같음)
  return mergeParts([
    // 판(0.6×1×0.25, 색 1)과 앞뒤 밝은 판면(0.552×0.94×0.27, 색 1.12)을 두 상자의 합집합인 상자 하나(0.6×1×0.27, 색 1.12)로, 깜빡임(창 간판 147,067,돌출 간판 138,449:
    //   판 앞면과 판면 앞면 간격 1cm,창 간판 4mm로 겹쳐 z-fighting) 제거. 외곽(x 0.15~0.75,y 0~1,z ±0.135)은 그대로라 배치,끝 검사(A5aj 차양 반폭 0.27 × z 배율) 불변, 잃는 것은 2~3cm 테두리 밝기 차(12%)
    [new THREE.BoxGeometry(0.6, 1, 0.27), [1.12, 1.12, 1.12], 0.15 + 0.6 / 2, 0.5, 0],
    ...[0.05, 0.95].map(y => [new THREE.BoxGeometry(0.15 + 0.2, 0.04, 0.05), [0.16, 0.16, 0.17], (0.15 + 0.2) / 2, y, 0]), // 철물
  ]);
}

// 밤 발광(돌출 간판,창 시트): 상가 재질 map을 lightMap으로, Lambert에서 lightMap 조도는 diffuse(인스턴스 색 포함)에 곱해져 자기 색으로 빛남(셰이더 패치 0, DC 0, 새 텍스처 0)
// 전제(A5ai nit 3): uv 배열이 없으면 three는 Lambert에 기본값을 안 넣어 GPU 범용 attribute 마지막 값을 읽음, 장면 ShaderMaterial(가로등,정류장,한강)이 남기는 값은 0,1뿐이고
//     상가 텍스처가 RepeatWrapping(streamer.js shopTexture)이라 어느 쪽이든 같은 모서리 텍셀. 이 텍스처를 clamp로 바꾸거나 소수 기본값을 쓰는 재질을 넣으면 밤 간판 색이 바뀜
//   간판 지오메트리에 uv가 없어 모든 화소가 uv(0,0)을 읽음 = 반복 감싸기 모서리 4텍셀 평균(위 흰 띠 2 + 아래 #3b4148 2 → 선형 약 0.52 중성 회색)
//   세기 = 4s², s = 상가 재질 emissiveIntensity(environment가 프리셋 shopGlow로 설정: 낮 0.04 → 0.006(한 화소 단계 미만), 새벽 0.12, 노을 0.52, 밤 1.15 → 5.3)
// 돌출 간판,2~4층 가로 간판 실존형 한글 상호 32종 SDF 3D 채널 문자(추정 배치, 실제 개별 업소 DB 아님, `estimated`) GLSL은 public/data/streamer-shaders.json(`projSign`)에서 로드
const psGlyph = s => {
  const p = getSh()?.projSign;
  if (!p) return;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + p[0]).replace('#include <begin_vertex>', '#include <begin_vertex>\n' + p[1]);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + p[2]).replace('#include <color_fragment>', '#include <color_fragment>\n' + p[3])
    .replace('#include <lights_fragment_maps>', '').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + p[4]);
};
// 칸 차양(s[0] = 1.7)은 public/props/shop-alley-dress.js awnings가 접이 차양 모양으로 따로 그리고 여기 판은 접는다(skin)
export const createProjectingSigns = o => { const api = createStreetProps({
    ...o, material: Object.assign(Object.defineProperty(new THREE.MeshLambertMaterial({ vertexColors: true, lightMap: o.streamer?.mats?.shop?.map || null }), 'lightMapIntensity', { get: () => signNightGlow(o.streamer?.mats?.shop?.emissiveIntensity) }), { onBeforeCompile: psGlyph, customProgramCacheKey: () => getSh()?.projSign ? 'psg3' : 'psg0' }), geometry: buildSignGeometry(), maxCount: 3000, /* [BLDG-A5w] 창 간판 포함 */ radius: [260, 180], move: 80, target: 'shop', col: 1,
    compute: placeSignsSteps, // 항목 s = [1, h, 1](기본 write)
    onRebuild: p => api.skin?.(p),
  }); return dress(api, 'awnings', o); };
