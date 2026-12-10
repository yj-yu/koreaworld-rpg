// [T63] 돌출 간판 — 절차적 추정(실측 아님: 상호,문자,실제 간판 위치 데이터 미사용)
// 대상 면: 워커가 이미 그린 1층 상가 띠(T53 규칙 적용 결과)가 붙은 외벽 면 = Near 청크 shop 메시의 사각형(정점 A,B,C,D 4개씩)
//   → 그 면 띠 위 2~4층 높이, 면 양끝 중 한쪽(해시) 모서리 0.9m 안쪽에 벽에서 수직으로 튀어나온 세로 간판
//   (벽에서 0.15m 띄운 위아래 철물 + 판 폭 0.6m,두께 0.25m,높이 1.5~3m, 색은 그 면 상가 띠의 SIGN 팔레트 색을 약간 어둡게)
// 생략: 저층 아님(지반~옥상 25m 초과), 간판 위가 옥상 0.5m 안, 판 바깥 끝이 차도(c≤5) 가장자리 0.3m 넘어 들어감
//      , 판 네 모서리,중심이 이웃 건물(간판 밑면보다 높은) 풋프린트 안, 면 해시 30%(전부 달면 과밀)
// 메시: 판+철물 병합 InstancedMesh 1개(DC +1), 기본 MeshLambertMaterial(vertexColors) + instanceColor, 커스텀 셰이더 0, 밤 발광 없음
// 워커 무수정: Near 청크의 shop 메시 정점,collider(byChunk),roadSegs만 읽음.
// [B7] 청크 캐시,상가 띠 메시 찾기,충돌체 색인,프레임당 1청크,InstancedMesh 관리는 공용 src/street-props.js — 여기엔 배치,지오메트리만
import * as THREE from './three-ns.js';
import { createStreetProps, pip, hash, run, mergeParts, ring, Mmax, Mmin, Mround, Mhypot, Matan2, Mfloor } from './street-props.js';

// [BLDG-A5j] 상수는 지역 const(최소화 때 숫자로 접힘), 객체는 도구,검사용 export(번들에서 안 쓰이면 제거됨)
// [BLDG-A19] 숫자 상수는 쓰는 곳에 같은 리터럴로 바꿈(번들 gzip 절감, 값,연산 순서 같아 결과 비트 동일) — 아래 객체가 이름,값 표(도구,문서용, 번들에선 tree-shake로 빠짐)
export const PSIGN = { SHOP_H: 4.2, W: 0.6, T: 0.25, GAP: 0.15, H0: 1.5, H1: 3, CORNER: 0.9, MAX_H: 25, ROAD_PAD: 0.3, P: 0.7 };
// 순수 배치(three 비의존, 노드 검사용)
//  faces: [{ ax, az, bx, bz, st, nx, nz, col:[r,g,b] }] (상가 띠 면), blds: 충돌체 건물({pts,x0,z0,x1,z1,top}), roads: roadSegs
//  반환: [{ x, y, z, yaw, h, col }] — 로컬 +X = 벽 바깥 법선, y = 간판 밑면
// [BLDG-A5j] 생성기(면 8개마다 yield — 공용 프레임 예산으로 분할). placeSigns = 끝까지 실행한 결과(같음)
export const placeSigns = o => run(placeSignsSteps(o));
// [BLDG-A5o] 인자 이름 = 공용 compute ctx 이름(coll,blds,H*ter) → compute에 함수 그대로
export function* placeSignsSteps({ shop, faces = facesFromShop(shop), blds, rd, bAt, H }) {
  // 차도 가장자리 안쪽으로 pad 넘게 들어간 점(중심선 거리 < 폭/2 − pad, 다리 제외)
  const overRoad = (x, z) => rd(x, z, -0.3, 5, 0, 1);
  const out = [];
  let k = 0;
  for (const f of faces) {
    if (++k % 8 === 0) yield;
    const L = Mhypot(f.bx - f.ax, f.bz - f.az);
    const ux = (f.bx - f.ax) / L, uz = (f.bz - f.az) / L, mx = (f.ax + f.bx) / 2, mz = (f.az + f.bz) / 2;
    const own = bAt(mx - f.nx * 0.3, mz - f.nz * 0.3).find(b => pip(mx - f.nx * 0.3, mz - f.nz * 0.3, b.pts));
    if (!own || own.k > 6 || own.top - f.st > 20.8) continue; // [B68b] 공공(k=7) 상가 띠 면(main 유리 1층 복원, B68)엔 창 간판,차양,돌출 간판 없음 — main(de625302)엔 이 소품 자체가 없었고 9dce는 k=7 띠 제외
    const T = own.top - 0.5 - (own.ridge ? own.ridge[4] : 0); // [BLDG-A5aa] A5y nit 2: 간판,창 간판 윗끝 한계 = 처마 −0.5m(모임,박공지붕 top = 용마루 — civic-props와 같은 처마 식)
    // [BLDG-A5w] 2,3층 창 간판(B21 3위): 면 해시 g<0.5(50%)면 상가 띠 위 첫 층에 가로 색 시트, g<0.2면 그 위 층에도. 폭 min(L−2.4, 2+8g)m(면 가운데 — 모서리 돌출 간판 자리 비킴),높이 1+g m
    //   층선은 실외기(wall-units)와 같은 격자(gc = 메인 스레드 H(꼭짓점 평균) — 워커 shop gc는 DEM 차이로 어긋남, 층고 = (옥상−0.9−gc)/round(÷3.1)) — 시트 밑면 = max(상가 띠 위 st+0.1, 시트 최대 높이 안의 가장 높은 층선 L+0.8) — L의 실외기 띠(L+0.05~0.65) 위, 다음 층선 L+층고(≥2.4) 아래(시트 ≤1.5m)라 안 겹침, 위층은 층고씩
    //   같은 판 메시를 로컬 Z=벽 법선으로 납작하게(깊이 0.4배 → 판 앞면 벽에서 3.5cm, 철물은 벽 속 — [BLDG-A54] 테두리 판면은 깜빡임 때문에 상자 하나로). 색 = 그 면 상가 띠 색. 양끝이 자기 건물 앞이고 더 높은 이웃 밖일 때만
    const g = hash(mx * 3, mz * 3), w = Mmin(L - 2.4, 2 + g * 8), sx = w / 0.6, [cx, cz] = ring(own.pts), gc = H(cx, cz), fa = own.top - 0.9 - gc, fh = fa / Mmax(1, Mround(fa / 3.1));
    // [BLDG-A39,A40] 워커 2~4층 가로 간판(A37, 충돌체 sg = 간판 단 변 번호) 면의 창 간판은 맨 아래 가로 간판 밑면(워커 지반 + 1.8층)보다 위로 올라가면 생략 — 가로 간판 우선, 간판끼리 겹침 0
    //   면 = 변 시작점(상가 띠 사각형 첫 정점 = 워커 P[i], Float32라 1cm 허용), 워커 지반 = 띠 윗끝 f.st − 4.2(워커 gc를 그대로 — 메인 gc는 표본점이 달라 같지 않음. [A44 정정] A40 때 적은 'DEM 차이 1m 넘게'는 빌드 밖 heightAt이 개요 지형만 읽은 측정 오류. 띠 윗끝이 옥상 상한에 걸린 면은 지반이 낮게 잡혀 더 보수적)
    //   층 높이 = 워커 식(옥상 − 코핑 − 지반) / round(÷3.1), 워커 detailFacade(코핑 0.9 유무)를 여기서 모르므로 두 경우 중 낮은 쪽 — A39(면 통째 생략) 대비 창 간판 9,123장 되살림
    for (let j = 0, y; g < 0.5 && w > 1.5 && j < 1 + (g < 0.2); j++)
      if ((y = Mmax(f.st + 0.1, gc + Mfloor((f.st - gc + 1.55) / fh) * fh + 0.8) + j * fh) + 1 + g < T && !([0, 0.9].some(c => y + 1 + g > f.st - 4.2 + 1.8 * (c = own.top - c - f.st + 4.2) / Mmax(1, Mround(c / 3.1))) && own.sg?.some(i => Mhypot(own.pts[i * 2] - f.ax, own.pts[i * 2 + 1] - f.az) < 0.01)) && [-w, w].every(e => { const x = mx + ux * e / 2, z = mz + uz * e / 2; return pip(x - f.nx * 0.3, z - f.nz * 0.3, own.pts) && !bAt(x, z).some(b => b !== own && b.top > y && pip(x + f.nx * 0.1, z + f.nz * 0.1, b.pts)); }))
        out.push({ x: mx - f.nz * 0.45 * sx - f.nx * 0.015, y, z: mz + f.nx * 0.45 * sx - f.nz * 0.015, yaw: Matan2(f.nx, f.nz), s: [sx, 1 + g, 0.4], col: f.col });
    // [B32] 상가 칸 차양(B31 4위, 절차적 추정): 띠 칸(워커 띠 무늬와 같은 칸 폭 w = L/round(L/4.5)) 칸 가운데 앞 1m 해시 < 0.4만, 칸 폭 −0.6m,깊이 1.02m(판 0.6 × 1.7),두께 0.4m 상자 차양을 띠 윗끝 −1.5m(윗면 = 간판대 바로 아래)에 — 얇은 판은 눈높이에서 선으로만 보여 두께를 줌
    //   색 = 0.6 − 0.5 × 띠 색(선형, 채널마다) — 늘 띠와 다른 보색 계열(빨강 띠 → 청록, 아이보리 → 짙은 남색, 노랑 → 파랑, 파랑 → 황갈, 짙은 회색 → 밝은 회색)
    //   워커 면 전체 차양(k=3)은 제거하고 이것으로 대체. 생략: 바깥 끝 가운데(X,Z)가 차도 안,어느 건물 안,지면 +2.3m가 차양 밑면보다 높음
    //   [BLDG-A5aj] 끝 검사(A5ai important 1 — 가운데 한 점만 보던 탓에 9.3%가 차도 위,건물 속): 가운데 + 양끝(실제 반폭 = 안쪽 면 상자 0.27 × z 배율 / 2 = 0.54w − 0.324, 명목보다 8% 넓음)의
    //     바깥 끝(벽 앞 1.025m),벽쪽 끝(벽 앞 0.1m) 4점 모두 차도 밖,어느 건물 밖일 때만(대체된 워커 차양의 [BLDG-A3],[A8] 끝선 검사와 같은 취지)
    //   같은 판 메시를 납작하게(로컬 X = 법선, 판 x 0.15~0.75 × 1.7 → 원점을 벽 안쪽 0.25m로(판 뒷면이 벽 앞 5mm) 옮겨 판 뒷면 = 벽, 철물은 벽 속)
    for (let w = L / Mround(L / 4.5), t = w / 2, X, Z; t < L; t += w)
      hash(X = f.ax + ux * t + f.nx, Z = f.az + uz * t + f.nz) < 0.4 && H(X, Z) < f.st - 3.8 && [[0, 0], [0.025, 1], [0.025, -1], [-0.9, 1], [-0.9, -1]].every(([o, e]) => { const x = X + f.nx * o + ux * e * (0.54 * w - 0.324), z = Z + f.nz * o + uz * e * (0.54 * w - 0.324); return !overRoad(x, z) && !bAt(x, z).some(b => pip(x, z, b.pts)); }) &&
        out.push({ x: X - f.nx * 1.25, y: f.st - 1.5, z: Z - f.nz * 1.25, yaw: Matan2(-f.nz, f.nx), s: [1.7, 0.4, w * 4 - 2.4], col: f.col.map(v => 0.6 - v * 0.5) });
    if (L < 2.5 || hash(f.ax * 3 + f.bx, f.az * 3 + f.bz) >= 0.7) continue;
    const hv = hash(mx, mz), h = 1.5 + (3 - 1.5) * hv, y = f.st + 0.4;
    if (y + h > T) continue;
    const a = hv < 0.5 ? 0.9 : L - 0.9, px = f.ax + ux * a, pz = f.az + uz * a;
    // 간판 자리 바로 안쪽도 같은 건물이어야 함(모서리 근처에서 맞벽 이웃으로 넘어가는 경우 생략)
    if (!pip(px - f.nx * 0.3, pz - f.nz * 0.3, own.pts)) continue;
    const corners = [[0.75, 0.125], [0.75, -0.125], [0.15, 0.125], [0.15, -0.125], [0.45, 0]].map(([o, t]) => [px + f.nx * o + ux * t, pz + f.nz * o + uz * t]);
    if (corners.slice(0, 2).some(([x, z]) => overRoad(x, z))) continue;
    if (corners.some(([x, z]) => bAt(x, z).some(b => b !== own && b.top > y && pip(x, z, b.pts)))) continue;
    out.push({ x: px, y, z: pz, yaw: Matan2(-f.nz, f.nx), h, s: [1, h, 1], col: f.col.map(c => c * 0.85) });
  }
  return out;
}

// 상가 띠 메시 정점 → 면 목록 (정점 4개 = A(xi,base) B(xj,base) C(xj,st) D(xi,st), 법선 수평)
export function facesFromShop(geo) {
  const P = geo.attributes.position.array, N = geo.attributes.normal.array, C = geo.attributes.color.array, out = [];
  for (let v = 0; v + 3 < P.length / 3; v += 4) {
    const a = v * 3, d = (v + 3) * 3;
    // [B87] Removed the gc field (−6B): the B68b filter used to test top − gc > 25 with gc = st − 4.2; it now tests top − st > 20.8 directly. The note below explains why gc was only an approximation.
    // [BLDG-A5ax] gc = st − 4.2는 근사: 워커 st = min(gc + 4.2, top − 0.6, facadeTop)(B38)라 상한 걸린 저층 면은 실제 gc보다 최대 약 3.7m 낮음 — 지금은 top − gc > 25 거르기에만 써서 영향 없음, 지반 높이로 쓰지 말 것(A5aw nit 1)
    out.push({ ax: P[a], az: P[a + 2], bx: P[a + 3], bz: P[a + 5], st: P[d + 1], nx: N[a], nz: N[a + 2], col: [C[a], C[a + 1], C[a + 2]] });
  }
  return out;
}

// 로컬: +X 벽 바깥, y 0~1(인스턴스 y 배율 = 판 높이), 판은 x 0.15~0.75, z ±0.125, 위아래 철물은 벽(x 0)~판
function buildSignGeometry() {
  // [BLDG-A19] 부품 목록을 mergeParts 형식([geo, rgb, x, y, z]) 리터럴로(add 도우미 제거, 순서 같음)
  return mergeParts([
    // [BLDG-A54] 판(0.6×1×0.25, 색 1)과 앞뒤 밝은 판면(0.552×0.94×0.27, 색 1.12)을 두 상자의 합집합인 상자 하나(0.6×1×0.27, 색 1.12)로 — A44 깜빡임(창 간판 147,067,돌출 간판 138,449:
    //   판 앞면과 판면 앞면 간격 1cm,창 간판 4mm로 겹쳐 z-fighting) 제거. 외곽(x 0.15~0.75,y 0~1,z ±0.135)은 그대로라 배치,끝 검사(A5aj 차양 반폭 0.27 × z 배율) 불변, 잃는 것은 2~3cm 테두리 밝기 차(12%)
    [new THREE.BoxGeometry(0.6, 1, 0.27), [1.12, 1.12, 1.12], 0.15 + 0.6 / 2, 0.5, 0],
    ...[0.05, 0.95].map(y => [new THREE.BoxGeometry(0.15 + 0.2, 0.04, 0.05), [0.16, 0.16, 0.17], (0.15 + 0.2) / 2, y, 0]), // 철물
  ]);
}

// [B29] 밤 발광(돌출 간판,창 시트): 상가 재질 map을 lightMap으로 — Lambert에서 lightMap 조도는 diffuse(인스턴스 색 포함)에 곱해져 자기 색으로 빛남(셰이더 패치 0, DC 0, 새 텍스처 0)
//   [BLDG-A5aj] 전제(A5ai nit 3): uv 배열이 없으면 three는 Lambert에 기본값을 안 넣어 GPU 범용 attribute 마지막 값을 읽음 — 장면 ShaderMaterial(가로등,정류장,한강)이 남기는 값은 0,1뿐이고
//     상가 텍스처가 RepeatWrapping(streamer.js shopTexture)이라 어느 쪽이든 같은 모서리 텍셀. 이 텍스처를 clamp로 바꾸거나 소수 기본값을 쓰는 재질을 넣으면 밤 간판 색이 바뀜
//   간판 지오메트리에 uv가 없어 모든 화소가 uv(0,0)을 읽음 = 반복 감싸기 모서리 4텍셀 평균(위 흰 띠 2 + 아래 #3b4148 2 → 선형 약 0.52 중성 회색)
//   세기 = 4s², s = 상가 재질 emissiveIntensity(environment가 프리셋 shopGlow로 설정: 낮 0.04 → 0.006(한 화소 단계 미만), 새벽 0.12, 노을 0.52, 밤 1.15 → 5.3)
// [BLDG-A68] 돌출 간판,창 간판 글자(절차적 가짜 한글 — 실제 상호 아님, `estimated`): 예전엔 판이 글자 없는 색 상자. 셰이더 패치(같은 InstancedMesh, DC 0)가 인스턴스 배율로 종류를 가름
//   — 돌출 간판(배율 x,z = 1, y = 높이 h): 판 양면(로컬 ±Z)에 세로 글자 floor(h / 0.6)자, 창 간판(z 배율 0.4): 앞면에 가로 글자 한 줄(글자 칸 0.62 × 판 높이, 판 폭 85% 안, 가운데), 차양(그 밖): 없음
//   획은 A63,A64 상가 띠 글자와 같은 6종 조합(세로획 최소 1, A65), 해시 = 인스턴스 위치 + 글자 번호. 글자색: 판이 어두우면(휘도 < 0.2) 흰색, 밝으면 짙은 색 — 밤엔 lightMap 발광이 diffuse에 곱해져 밝은 글자가 더 빛남
//   멀리서는(글자 칸 화면 미분 > 0.15) 사라져 판 색만(깜빡임 방지). 인스턴스 배율,해시는 flat varying(위치 수천 m 상수를 보간하면 해시가 화소마다 흔들려 획이 점 잡음)
const PSG = ['varying vec3 vPs,vPv;flat varying vec3 vPk;flat varying float vPh;float pH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}float pG(float u,float v,float h){return step(0.,u)*step(u,1.)*step(0.,v)*step(v,1.)*max(max(max(step(v,.2)*step(.45,fract(h*2.)),step(.8,v)*step(.4,fract(h*4.))),max(step(abs(v-.5),.1)*step(.5,fract(h*8.)),step(u,.2)*max(step(.25,fract(h*16.)),step(fract(h*32.),.5)))),max(step(.8,u)*step(.5,fract(h*32.)),step(abs(u-.5),.1)*step(.55,fract(h*64.))));}'];
const psGlyph = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + PSG[0]).replace('#include <begin_vertex>', '#include <begin_vertex>\nvPs=position;vPv=vec3(0.,0.,1.);\n#ifdef USE_INSTANCING\nvPk=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));vPh=pH(instanceMatrix[3].xz*.37);vec3 pWd=cameraPosition-(instanceMatrix*vec4(position,1.)).xyz;vPv=vec3(dot(pWd,instanceMatrix[0].xyz)/vPk.x,dot(pWd,instanceMatrix[1].xyz)/vPk.y,dot(pWd,instanceMatrix[2].xyz)/vPk.z);\n#endif');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + PSG[0]).replace('#include <color_fragment>', '#include <color_fragment>\n'
    + 'vec3 psEm=vec3(0.);{float pr=step(.5,vPk.z)*step(vPk.z,1.05)*step(vPk.x,1.05),u,v,n,ci;if(pr>.5){n=max(1.,floor(vPk.y/.6));v=vPs.y*n;ci=floor(v);u=(vPs.x-.2)/.5;v=(fract(v)-.12)/.76;}'
    + 'else{float W=vPk.x*.6,c=.62*vPk.y;n=max(1.,floor(W*.85/c));float t=((vPs.x-.15)/.6-.5)*W/(n*c)+.5;u=t*n;ci=floor(u);u=(fract(u)-.1)/.8;v=(vPs.y-.22)/.56;u=t<0.||t>1.?-1.:u;}'
    + 'float hc=pH(vec2(vPh*91.7,ci*.37)),ms=step(.12,abs(vPs.z))*max(pr,step(vPk.z,.5))*(1.-smoothstep(.15,.5,fwidth(u)+fwidth(v)));'
    + 'vec3 vn=normalize(vPv);vec2 po=clamp(vec2(-vn.x,-vn.y)/max(vn.z*sign(vPs.z),.38),vec2(-1.4),vec2(1.4))*.065;'
    + 'float g=pG(u,v,hc)*ms,ge=max(pG(u+po.x*.5,v+po.y*.5,hc),pG(u+po.x,v+po.y,hc))*ms*(1.-g),gd=pG(u-.08,v+.08,hc)*ms*(1.-max(g,ge));'
    + 'bool dk=dot(diffuseColor.rgb,vec3(.3,.59,.11))<.2;vec3 lc=dk?vec3(.92,.90,.85):vec3(.04),ec=dk?vec3(.42,.45,.50):vec3(.16,.18,.21);'
    + 'diffuseColor.rgb=mix(mix(diffuseColor.rgb*(1.-gd*.36),ec,ge),lc,g);if(dk)psEm=lc*g;}')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_LIGHTMAP\ntotalEmissiveRadiance+=psEm*clamp(lightMapIntensity*.18,0.,.95);\n#endif');
};
export const createProjectingSigns = o => createStreetProps({
    ...o, material: Object.assign(Object.defineProperty(new THREE.MeshLambertMaterial({ vertexColors: true, lightMap: o.streamer.mats.shop.map }), 'lightMapIntensity', { get: () => o.streamer.mats.shop.emissiveIntensity ** 2 * 4 }), { onBeforeCompile: psGlyph, customProgramCacheKey: () => 'psg2' }), geometry: buildSignGeometry(), maxCount: 3000, /* [BLDG-A5w] 창 간판 포함 */ radius: [260, 180], move: 80, target: 'shop', col: 1,
    compute: placeSignsSteps, // 항목 s = [1, h, 1](기본 write)
  });
