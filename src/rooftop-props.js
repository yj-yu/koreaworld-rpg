// [BLDG-A5h] 옥상 화분 줄·고무 대야 텃밭·평상 — 절차적 추정(실측 아님). 원래 워커 T61 블록(commercial aac33040)을 메인 스레드 공용 API(street-props.js)로 이관
// 규칙(원래 T61 그대로): 평지붕 다세대 중 건물 해시 g<0.2인 약 20%가 지붕 변 하나(e=⌊g·5·n⌋)를 따라 0.9m 안쪽에 1.1m 간격 최대 5개 화분(4번째는 붉은 고무 대야),
//   g<0.1이면 그 변 가운데 2.4m 안쪽에 평상(1.8×1.2×0.45m). 각 소품은 지붕 변에서 자기 반경+0.25m 안(파라펫 여유)·다른 건물 밖(±r 3×3점)·점유 원 밖일 때만
// 옥상 정보는 Near 충돌체만 읽음(워커 무수정):
//   건물 항목(bx·tank 없음, ridge 없음 = 평지붕): pts·x0~z1·top → 중심(꼭짓점 평균)·부호 면적·건물 해시(워커 hr과 같은 식)는 그대로 복원
//   옥상 부속(bx/bz = 소속 건물 x0/z0): 물탱크(tank) → 점유 원 [중심, 한 변], 옥탑방(top = 옥상+2.4) → [중심, 2.6], 파라펫 띠(top = 옥상+1)
// 근사(워커에만 있는 정보): 용도 k=2(다세대)·높이 h·채움/기와 여부 → 평지붕(ridge 없음)·높이 6~20m(옥상 − min(꼭짓점 지반 평균, 중심 지반) = 워커 h 복원)·면적 40㎡+이고
//   (a) 옥상 부속(물탱크·옥탑방·파라펫 띠)이 하나 이상 있거나 — 워커가 다세대·저층 아파트 평지붕에만 만듦
//   (b) 부속이 없지만 건물 해시 hv(워커 hr(11,13)) ≥ 0.7(워커가 물탱크를 시도 안 함) 또는 hv < 0.7이어도 워커의 물탱크 검사가 실패하는 자리
//       — 둘 다 "다세대인데 부속이 없을 수 있는" 경우라 포함(구분 불가). 물탱크가 들어갈 자리인데 없으면 대상 아님
//   대표 12청크 검증(.agent-shots/a5h-check.mjs, 실제 k·h·채움·기와 조건과 비교): 원래 배치 100% 재현, 근사 배치의 78.5%가 원래 규칙과 일치(나머지는 다세대 아닌 평지붕에 놓인 것).
//   빗나감(남는 21.5%): 6~20m 평지붕 상가·공공 등(b에서 섞임), 저층 아파트(k=1, h<15, a에서 섞임)
//   실외기 점유 원: 충돌체가 없어 워커와 같은 해시 규칙으로 다시 계산. 다른 건물 판정은 같은 청크가 아니라 이웃 3×3 충돌체 건물로(경계 근처에서 조금 더 엄격)
// 메시: 단위 상자(밑면 없음, 윗면 0.8배 — 워커 box와 같은 음영) InstancedMesh 1개(DC +1) + instanceColor, 반경 450m(저사양 300m)
import * as THREE from './three-ns.js';
import { createStreetProps, pip, run, ring, edge } from './street-props.js';

export const lin = c => c.map(v => Math.pow(v, 2.2)); // [BLDG-A5i] civic-props와 공용
const POT = [0.45, 0.45, 0.45, lin([0.25, 0.5, 0.2])], TUB = [0.7, 0.3, 0.7, lin([0.55, 0.1, 0.08])], BENCH = [1.8, 0.45, 1.2, lin([0.6, 0.42, 0.25])];
const AC_P = 0.35; // 워커 ROOFTOP_AC_P
// 워커 rnd와 같은 정수 해시
export function rnd(a, b) {
  let h = Math.imul((a * 73856093) ^ (b * 19349663), 2654435761);
  h ^= h >>> 13; h = Math.imul(h, 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
// 워커 insideWithMargin: 다각형 안이고 모든 변에서 m 이상
export function insideWithMargin(P, n, x, z, m) {
  const m2 = m * m;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = dx * dx + dz * dz;
    const t = L ? Math.max(0, Math.min(1, ((x - xi) * dx + (z - zi) * dz) / L)) : 0;
    const ex = xi + t * dx - x, ez = zi + t * dz - z;
    if (ex * ex + ez * ez < m2) return false;
  }
  return pip(x, z, P);
}

// 순수 배치(three 비의존, 노드 검사용)
//  list: 이 청크 충돌체 배열 · bAt(x,z): 이웃 3×3 건물 항목 격자 조회 · heightAt
//  info(b): 선택 — 검증용 실제 {k, h, fill, giwa}(주면 근사 대신 원래 조건 사용)
//  반환: [{ x, y, z, yaw, s:[w,h,d], col }] · 생성기(건물 4동마다 yield — 공용부 시간 분할), placeRooftop은 끝까지 돌린 동기판
export const placeRooftop = o => run(placeRooftopSteps(o));
export function* placeRooftopSteps({ list, bAt, heightAt, info }) {
  const parts = new Map();
  for (const b of list) if (b.bx !== undefined) { const k = b.bx + ',' + b.bz; (parts.get(k) || parts.set(k, []).get(k)).push(b); }
  const out = [];
  let nb = 0;
  for (const b of list) {
    if (b.bx !== undefined || b.tank || b.ridge) continue;
    if (++nb % 4 === 0) yield;
    const P = b.pts;
    if (P.length < 6) continue;
    const [cx, cz, s, n, gs] = ring(P, heightAt);
    const hr = (a, c) => rnd(Math.round(cx * a), Math.round(cz * c)), g = hr(41, 43);
    if (g >= 0.2 || Math.abs(s) * 0.5 < 40) continue;
    const top = b.top, own = parts.get(b.x0 + ',' + b.z0) || [];
    const inR = (x, z, r) => [-r, 0, r].some(a => [-r, 0, r].some(c => bAt(x + a, z + c).some(o => o !== b && o.pts !== P && pip(x + a, z + c, o.pts))));
    if (info) { const I = info(b); if (!I || I.k !== 2 || I.fill || I.giwa || I.h < 6 || I.h >= 20) continue; }
    else {
      const h = top - Math.min(gs / n, heightAt(cx, cz)), hv = hr(11, 13);
      if (h < 6 || h >= 20) continue;
      if (!own.length && hv < 0.7) { // 워커가 물탱크를 시도했는데 없음 → 그 시도가 실패하는 자리면 다세대일 수 있음(포함), 성공할 자리면 대상 아님(워커 T33 물탱크 검사 그대로)
        const vi = Math.floor(rnd(Math.round(cz * 17), Math.round(cx * 19)) * n), px = cx + (P[vi * 2] - cx) * 0.45, pz = cz + (P[vi * 2 + 1] - cz) * 0.45, sz = 1.2 + hv * 0.8;
        if (insideWithMargin(P, n, px, pz, sz * 0.5 + 0.4) && [-1, 1].every(a => [-1, 1].every(c => insideWithMargin(P, n, px + a * sz / 2, pz + c * sz / 2, 0.25))) && !inR(px, pz, sz * 0.5)) continue;
      }
    }
    // 점유 원: 중앙 코어 근사 · 물탱크 · 옥탑방 · 실외기(워커와 같은 순서)
    const O = [[cx, cz, Math.min(b.x1 - b.x0, b.z1 - b.z0) * 0.16 + 1]], fr = (x, z, r) => O.every(([a, c, q]) => Math.hypot(x - a, z - c) > q + r);
    for (const p of own) if (p.tank) O.push([(p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2, p.x1 - p.x0]);
    for (const p of own) if (!p.tank && Math.abs(p.top - top - 2.4) < 1e-6) O.push([p.x0 + 2.6, p.z0 + 2.6, 2.6]);
    if (hr(23, 29) < AC_P) {
      const vj = Math.floor(hr(31, 37) * n), qx = cx + (P[vj * 2] - cx) * 0.7, qz = cz + (P[vj * 2 + 1] - cz) * 0.7;
      if (insideWithMargin(P, n, qx, qz, 0.8) && !inR(qx, qz, 0.45) && fr(qx, qz, 0.6)) O.push([qx, qz, 0.6]);
    }
    const [ax, az, dx, dz, L] = edge(P, Math.floor(g * 5 * n), n), ux = dx / L, uz = dz / L;
    const D = s < 0 ? -1 : 1, yaw = Math.atan2(-uz, ux);
    const ok = (t, d, r) => { const x = ax + ux * t - uz * D * d, z = az + uz * t + ux * D * d; return insideWithMargin(P, n, x, z, r + 0.25) && !inR(x, z, r) && fr(x, z, r) && [x, z]; };
    for (let t = 1, i = 0, q; t < Math.min(L - 0.6, 6); t += 1.1, i++) if ((q = ok(t, 0.9, 0.5))) { const [w, h, d, col] = i === 3 ? TUB : POT; out.push({ x: q[0], y: top, z: q[1], yaw, s: [w, h, d], col }); }
    const q = g < 0.1 && ok(L / 2, 2.4, 1.1);
    if (q) out.push({ x: q[0], y: top, z: q[1], yaw, s: BENCH.slice(0, 3), col: BENCH[3] });
  }
  return out;
}

// 단위 상자 y 0~1, 밑면 없음, 윗면 색 0.8(워커 box 음영)
export function buildGeometry(bottom) { // [BLDG-A5i] bottom: 밑면 포함(캐노피 밑면, civic-props)
  // BoxGeometry 면 순서 +x,−x,+y,−y,+z,−z, 면당 정점 6(비색인) → 밑면(−y) = 실수 54~71, 윗면(+y, 색 0.8) = 36~53
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0).toNonIndexed(), out = new THREE.BufferGeometry(), cut = a => bottom ? a : [...a.slice(0, 54), ...a.slice(72)];
  for (const k of ['position', 'normal']) out.setAttribute(k, new THREE.Float32BufferAttribute(cut([...g.attributes[k].array]), 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(cut([...Array(108)].map((_, i) => i >= 36 && i < 54 ? 0.8 : 1)), 3));
  g.dispose();
  return out;
}

export const createRooftopProps = o => createStreetProps({ // castShadow는 기본 false(원래 명시하던 줄 제거)
  ...o, name: 'rooftop-props', geometry: buildGeometry(), maxCount: 2500, radius: [450, 300], move: 60, target: 'coll',
  compute: ({ coll: list, bAt, H }) => placeRooftopSteps({ list, bAt, heightAt: H }),
});
