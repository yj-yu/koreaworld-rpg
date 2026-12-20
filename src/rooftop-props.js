// 옥상 화분 줄,고무 대야 텃밭,평상, 절차적 추정(실측 아님). 원래 워커 블록(commercial aac33040)을 메인 스레드 공용 API(street-props.js)로 이관
// 규칙(원래 그대로): 평지붕 다세대 중 건물 해시 g<0.2인 약 20%가 지붕 변 하나(e=⌊g,5,n⌋)를 따라 0.9m 안쪽에 1.1m 간격 최대 5개 화분(4번째는 붉은 고무 대야),
//   g<0.1이면 그 변 가운데 2.4m 안쪽에 평상(1.8×1.2×0.45m). 각 소품은 지붕 변에서 자기 반경+0.25m 안(파라펫 여유),다른 건물 밖(±r 3×3점),점유 원 밖일 때만
// 옥상 정보는 Near 충돌체만 읽음(워커 무수정):
//   건물 항목(bx*tank 없음, ridge 없음 = 평지붕): pts,x0~z1,top → 중심(꼭짓점 평균),부호 면적,건물 해시(워커 hr과 같은 식)는 그대로 복원
//   옥상 부속(bx/bz = 소속 건물 x0/z0): 물탱크(tank) → 점유 원 [중심, 한 변], 옥탑방(top = 옥상+2.4) → [중심, 2.6], 파라펫 띠(top = 옥상+1)
// 대상: 충돌체 용도 k=2(다세대, 워커 [BLDG-A5i]가 실음),평지붕(ridge 없음),높이 6~20m(옥상 − min(꼭짓점 지반 평균, 중심 지반) = 워커 h 복원),면적 40㎡+
//   [재리뷰 important 4] 이전의 용도 추론(옥상 부속 유무,물탱크 시도 실패) 폴백은 제거. 남은 근사: 채움 플래그(충돌체에 없음)
//   실외기 점유 원: 충돌체가 없어 워커와 같은 해시 규칙으로 다시 계산. 다른 건물 판정은 같은 청크가 아니라 이웃 3×3 충돌체 건물로(경계 근처에서 조금 더 엄격)
// 메시: 단위 상자(밑면 없음, 윗면 0.8배, 워커 box와 같은 음영) InstancedMesh 1개(DC +1) + instanceColor, 반경 450m(저사양 300m)
import * as THREE from './three-ns.js';
import { createStreetProps, pip, run, ring, edge, segD, Mhypot, Matan2, Mfloor, Mabs, Mmin, Mround } from './street-props.js';

export const lin = c => c.map(v => Math.pow(v, 2.2)); // civic-props와 공용
// 겨울(가로수 잎 없는 철, season.js)에는 옥상 화분의 채소가 걷혀 흙 담긴 낮은 화분만 남는다(POT_W, 추정)
const POT = [0.45, 0.45, 0.45, lin([0.25, 0.5, 0.2])], POT_W = [0.45, 0.3, 0.45, lin([0.4, 0.29, 0.2])], TUB = [0.7, 0.3, 0.7, lin([0.55, 0.1, 0.08])], BENCH = [1.8, 0.45, 1.2, lin([0.6, 0.42, 0.25])];
const CR = lin([0.76, 0.75, 0.72]); // 크라운 색
// 워커 rnd와 같은 정수 해시
import { treeSeason } from './season.js';
import { rnd } from './streamer.js'; export { rnd }; // streamer rnd와 같은 함수(본문 동일), 중복 제거
// 워커 insideWithMargin: 다각형 안이고 모든 변에서 m 이상
export const insideWithMargin = (P, n, x, z, m) => [...Array(n)].every((_, i) => segD(x, z, P[i * 2], P[i * 2 + 1], P[(i || n) * 2 - 2], P[(i || n) * 2 - 1]) >= m) && pip(x, z, P); // 공용 segD로

// 순수 배치(three 비의존, 노드 검사용)
//  list: 이 청크 충돌체 배열, bAt(x,z): 이웃 3×3 건물 항목 격자 조회, heightAt
// 도구 전용 info(b) 인자(검증용 실제 {k, h, fill, giwa}) 제거, 공용부는 넘기지 않음(번들 바이트)
//  반환: [{ x, y, z, yaw, s:[w,h,d], col }], 생성기(건물 4동마다 yield, 공용부 시간 분할), placeRooftop은 끝까지 돌린 동기판
export const placeRooftop = o => run(placeRooftopSteps(o));
// 인자 이름 = 공용 compute ctx 이름(coll,blds,H*ter) → compute에 함수 그대로
export function* placeRooftopSteps({ coll: list, bAt, H: heightAt, hk }) {
  const pot = treeSeason().k === 'bare' ? POT_W : POT;
  const parts = new Map();
  for (const b of list) if (b.bx !== undefined) { const k = b.bx + ',' + b.bz; (parts.get(k) || parts.set(k, []).get(k)).push(b); }
  const out = [];
  let nb = 0;
  for (const b of list) {
    if (b.fittedRoof || b.bx !== undefined || b.tank || b.ridge) continue;
    if (++nb % 4 === 0) yield;
    const P = b.pts;
    if (P.length < 6) continue;
    const [cx, cz, s, n, gs] = ring(P, heightAt), D = s < 0 ? -1 : 1;
    const hr = (a, c) => rnd(Mround(cx * a), Mround(cz * c)), g = hr(41, 43);
    const top = b.top, own = parts.get(b.x0 + ',' + b.z0) || [], h = top - Mmin(gs / n, heightAt(cx, cz));
    const inR = (x, z, r) => [-r, 0, r].some(a => [-r, 0, r].some(c => bAt(x + a, z + c).some(o => o !== b && o.pts !== P && pip(x + a, z + c, o.pts))));
    // 고층 아파트(k=1, 평지붕, 옥상 − 지반 ≥ 60m ≈ 20층+) 옥상 크라운, 절차적 추정: 변마다 지붕 변 0.4m 안쪽, 양끝 0.4m 줄인 높이 2.5m,두께 0.25m 루버 띠(외벽 k=1 팔레트보다 약간 어두운 단색)
    //   워커 옥상 코어(판상 장축 24m 간격 6m×폭 0.55배, 박스 옥탑 = bbox 짧은 변 0.22배 정사각, 높이 3~3.2m)는 충돌체,데이터가 없어 피하지 않음, 큰,기운 풋프린트에선 코어가 변까지 닿아 띠가 코어 상자 속을 지남(보고 참고), 고층 k=1은 파라펫 없음(워커 para는 h<15), 충돌체 없음(옥상 착지,보행 판정 불변, 띠는 보행 통과)
    //   띠 가운데 점이 풋프린트 0.1m 안, 다른 건물 밖일 때만
    if (b.k === 1 && h >= 60) for (let i = 0; i < n; i++) {
      const [ax, az, dx, dz, L] = edge(P, i, n), x = ax + dx / 2 - dz / L * D * 0.4, z = az + dz / 2 + dx / L * D * 0.4;
      if (L > 2 && insideWithMargin(P, n, x, z, 0.1) && !inR(x, z, 0)) out.push({ x, y: top, z, yaw: Matan2(-dz, dx), s: [L - 0.8, 2.5, 0.25], col: CR });
    }
    if (g >= 0.2 || Mabs(s) < 80) continue; // 크라운 뒤로 옮김(앞 const들은 부수효과 없음 → 기존 출력 같음)
    if (b.k !== 2 || h < 6 || h >= 20) continue; // [재리뷰 important 4] 충돌체 용도 k=2(다세대)만, 물탱크 시도 추론 폴백 제거
    // 지방 한옥 구역(public/props/hanok-roofs.js isHanokHouse와 같은 식, 물탱크 없는 집)은 곡선 기와지붕이 덮으므로 화분,대야,평상이 기와를 뚫음(shots-1211-m 2): 건너뜀
    if (hk?.length && h <= 8.5 && P.length >= 8 && !b.ledge && !own.some(p => p.tank) && hk.some(([x, z, r2]) => (cx - x) ** 2 + (cz - z) ** 2 <= r2)) continue;
    // 점유 원: 중앙 코어 근사, 물탱크, 옥탑방, 실외기(워커와 같은 순서)
    const O = [[cx, cz, Mmin(b.x1 - b.x0, b.z1 - b.z0) * 0.16 + 1]], fr = (x, z, r) => O.every(([a, c, q]) => Mhypot(x - a, z - c) > q + r);
    for (const p of own) p.tank ? O.push([(p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2, p.x1 - p.x0]) : Mabs(p.top - top - 2.4) < 1e-6 && O.push([p.x0 + 2.6, p.z0 + 2.6, 2.6]);
    if (hr(23, 29) < 0.35) { // 0.35 = 워커 ROOFTOP_AC_P(리터럴로)
      const vj = Mfloor(hr(31, 37) * n), qx = cx + (P[vj * 2] - cx) * 0.7, qz = cz + (P[vj * 2 + 1] - cz) * 0.7;
      if (insideWithMargin(P, n, qx, qz, 0.8) && !inR(qx, qz, 0.45) && fr(qx, qz, 0.6)) O.push([qx, qz, 0.6]);
    }
    const [ax, az, dx, dz, L] = edge(P, Mfloor(g * 5 * n), n), ux = dx / L, uz = dz / L;
    const yaw = Matan2(-uz, ux);
    const ok = (t, d, r) => { const x = ax + ux * t - uz * D * d, z = az + uz * t + ux * D * d; return insideWithMargin(P, n, x, z, r + 0.25) && !inR(x, z, r) && fr(x, z, r) && [x, z]; };
    // 화분,대야,평상 공용 push(q = ok 결과 또는 false)
    const put = (q, [w, h, d, col]) => q && out.push({ x: q[0], y: top, z: q[1], yaw, s: [w, h, d], col });
    for (let t = 1, i = 0; t < Mmin(L - 0.6, 6); t += 1.1, i++) put(ok(t, 0.9, 0.5), i === 3 ? TUB : pot);
    put(g < 0.1 && ok(L / 2, 2.4, 1.1), BENCH);
  }
  return out;
}

// 단위 상자 y 0~1, 밑면 없음, 윗면 색 0.8(워커 box 음영)
export function buildGeometry(bottom) { // bottom: 밑면 포함(캐노피 밑면, civic-props)
  // BoxGeometry 면 순서 +x,−x,+y,−y,+z,−z, 면당 정점 6(비색인) → 밑면(−y) = 실수 54~71, 윗면(+y, 색 0.8) = 36~53
  const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0).toNonIndexed(), out = new THREE.BufferGeometry(), cut = a => bottom ? a : [...a.slice(0, 54), ...a.slice(72)];
  for (const k of ['position', 'normal']) out.setAttribute(k, new THREE.Float32BufferAttribute(cut([...g.attributes[k].array]), 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(cut([...Array(108)].map((_, i) => i >= 36 && i < 54 ? 0.8 : 1)), 3));
  g.dispose();
  return out;
}

export const createRooftopProps = o => createStreetProps({ // castShadow는 기본 false(원래 명시하던 줄 제거)
  ...o, geometry: buildGeometry(), maxCount: 2500, radius: [450, 300], move: 60, target: 'coll',
  // 지방 청크만 한옥 구역 원(atlas cfg.hanok [lat, lon, r] → [x, z, r²])
  compute: ctx => {
    const C = o.streamer?.korea?.atlas?.cfg?.hanok, O = o.manifest?.origin, kr = !!o.manifest?.chunks && !o.manifest.chunks[ctx.tx + ',' + ctx.tz];
    return placeRooftopSteps({ ...ctx, hk: kr && C && O ? C.map(([la, lo, r]) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz, r * r]) : null });
  },
});
