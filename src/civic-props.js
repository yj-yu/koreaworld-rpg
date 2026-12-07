// [BLDG-A5i] 교회 첨탑·학교/공공 현관 캐노피·국기 게양대 — 절차적 추정(실측 아님). 워커 [BLDG-B]·[BLDG-B3]·[BLDG-A5c] 블록(c2a5ce63, 워커 가드로 제거)을 메인 스레드 공용 API로 되살림
// 규칙(원래 그대로):
//   첨탑: 종교(k=5)·비채움·비유리·h 6~25m·해시 r2<0.6 → 중심~꼭짓점0 중간에 첫 변 방향 3.2m각 탑(높이 4+0.3h, 외벽 팔레트 색) + 십자가(세로 0.3×3.4, 가로 1.7×0.3)
//        탑 자리는 지붕 변에서 2.3m 안(insideWithMargin). 원래 탑 충돌체(착지)는 생략 — 공용 API가 충돌체를 추가하지 않음(보고 참고)
//   캐노피: 학교·공공(k=4·7) 정면 — 외벽 루프 순서로 12m+ 변 중 처음으로 (변 중점 바깥 4.5m가 길 폭+2m 안) & 판 사각형(바깥 0.05m·반폭 2.5·반깊이 1.45)이
//        도로·건물에 안 걸리는 변 중앙, 1층 층고선(지면 2.6m 이상)에 5×0.3×3m 판(밑면 포함). 비채움·h≥6·옥상−(최저 지반−1.2)>6일 때만(워커 detailFacade)
//   게양대: 공공(k=7) 캐노피 옆(변 방향 3.3/4.4/5.5m, 외벽 3m 앞) 0.15m×9m 기둥 3본, 네 모서리가 도로·건물 밖일 때만, 밑면은 네 모서리 지반 최고점
// 입력: Near 충돌체 건물 항목(워커가 [BLDG-A5i]로 싣는 용도 k) + 이 청크 roadSegs. 길·건물 판정은 워커처럼 이 청크 것만(25m 격자, 도로 경계 상자 ±폭/2 — 같은 식)
// 근사: 채움·유리 플래그(BFLAG)는 충돌체에 없음 → 채움 아님, 유리는 높이·해시 규칙만(플래그 유리 빠짐). h는 옥상 − min(꼭짓점 지반 평균, 중심 지반)으로 복원(A5h와 같음)
// 메시: 단위 상자(rooftop-props와 같은 지오메트리, 밑면 포함) InstancedMesh 1개(DC +1) + instanceColor, 반경 850m(저사양 520m, Near 반경)
import * as THREE from './three-ns.js';
import { createStreetProps, pip } from './street-props.js';
import { rnd, lin, insideWithMargin, buildGeometry } from './rooftop-props.js';

const AC = lin([0.86, 0.86, 0.82]), W5 = [[0.88, 0.86, 0.82], [0.74, 0.53, 0.44]].map(lin);
const rect4 = (x, z, a, b, ux, uz) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([s, t]) => [x + s * a * ux - t * b * uz, z + s * a * uz + t * b * ux]);
// 워커 grid25: 25m 칸에 경계 상자 등록, 칸 조회
function grid25() {
  const m = {}, K = (x, z) => Math.floor(x / 25) * 100003 + Math.floor(z / 25);
  return { add(x0, z0, x1, z1, o) { for (let i = Math.floor(x0 / 25); i <= Math.floor(x1 / 25); i++) for (let j = Math.floor(z0 / 25); j <= Math.floor(z1 / 25); j++) (m[i * 100003 + j] ||= []).push(o); }, at: (x, z) => m[K(x, z)] || [] };
}

// 순수 배치(three 비의존). list: 이 청크 충돌체, own: 이 청크 roadSegs — 검증: .agent-shots/a5i-check.mjs(원래 워커 계측 사본과 위치 비교)
// 반환 [{ x, y, z, yaw, s:[w,h,d], col }]
export function placeCivic(o) { const it = placeCivicSteps(o); let r; while (!(r = it.next()).done); return r.value; }
export function* placeCivicSteps({ list, own, heightAt }) {
  const rg = grid25(), bg = grid25(), out = [], B = list.filter(b => b.k !== undefined);
  for (const r of own) if (r.c <= 7) { const hw = r.w * 0.5; for (let i = 1; i < r.pts.length; i++) { const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i]; rg.add(Math.min(ax, bx) - hw, Math.min(az, bz) - hw, Math.max(ax, bx) + hw, Math.max(az, bz) + hw, [ax, az, bx, bz, hw]); } }
  for (const b of B) bg.add(b.x0, b.z0, b.x1, b.z1, b.pts);
  const onRoad = (x, z, pad = 0) => rg.at(x, z).some(([ax, az, bx, bz, hw]) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, L ? ((x - ax) * dx + (z - az) * dz) / L : 0)); return Math.hypot(x - ax - t * dx, z - az - t * dz) < hw + pad; });
  const free = R => !R.some((x, i) => !(i & 1) && (onRoad(x, R[i + 1]) || bg.at(x, R[i + 1]).some(Q => pip(x, R[i + 1], Q))));
  const add = (x, y, z, w, h, d, col, ux = 1, uz = 0) => out.push({ x, y, z, yaw: Math.atan2(-uz, ux), s: [w, h, d], col });
  let nb = 0;
  for (const b of B) {
    const k = b.k;
    if (k !== 4 && k !== 5 && k !== 7) continue;
    if (++nb % 4 === 0) yield;
    const P = b.pts, n = P.length >> 1;
    let cx = 0, cz = 0, s = 0, gs = 0, gmin = Infinity;
    for (let i = 0; i < n; i++) { const x = P[i * 2], z = P[i * 2 + 1], j = (i + 1) % n, g = heightAt(x, z); cx += x; cz += z; gs += g; gmin = Math.min(gmin, g); s += x * P[j * 2 + 1] - P[j * 2] * z; }
    cx /= n; cz /= n;
    const top = b.top - (b.ridge ? b.ridge[4] : 0), gc = heightAt(cx, cz), r2 = rnd(Math.round(cz * 5), Math.round(cx * 2));
    const h = top - Math.min(gs / n, gc), glass = (k === 7 && h >= 20 && r2 < 0.3) || (h >= 40 && r2 < 0.6);
    if (k === 5) {
      if (glass || h < 6 || h >= 25 || r2 >= 0.6) continue;
      const tx = (cx + P[0]) / 2, tz = (cz + P[1]) / 2, th = 4 + h * 0.3, el = Math.hypot(P[2] - P[0], P[3] - P[1]) || 1, ux = (P[2] - P[0]) / el, uz = (P[3] - P[1]) / el;
      if (!insideWithMargin(P, n, tx, tz, 2.3)) continue;
      add(tx, top, tz, 3.2, th, 3.2, W5[Math.floor(rnd(Math.round(cx * 3), Math.round(cz * 3)) * 2)], ux, uz);
      add(tx, top + th, tz, 0.3, 3.4, 0.3, AC); add(tx, top + th + 2.1, tz, 1.7, 0.3, 0.3, AC, ux, uz);
      continue;
    }
    if (h < 6 || top - (gmin - 1.2) <= 6) continue; // 워커 detailFacade
    const floor = glass ? 3.8 : 3.6, fh = top - 0.9 - gc, fA = fh > floor * 0.6 ? fh / Math.max(1, Math.round(fh / floor)) : floor;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1], dx = xj - xi, dz = zj - zi, L = Math.hypot(dx, dz);
      if (L < 12) continue;
      const ux = dx / L, uz = dz / L, sg = s < 0 ? -1 : 1, nx = sg * dz / L, nz = -sg * dx / L, qx = (xi + xj) / 2 + nx * 1.5, qz = (zi + zj) / 2 + nz * 1.5;
      if (!onRoad(qx + nx * 3, qz + nz * 3, 2) || !free(rect4(qx + nx * 0.05, qz + nz * 0.05, 2.5, 1.45, ux, uz))) continue;
      add(qx, Math.max(gc + fA, heightAt(qx, qz) + 2.6), qz, 5, 0.3, 3, AC, ux, uz);
      if (k > 4) for (let f = 3; f < 6; f++) { const px = qx + ux * f * 1.1 + nx * 1.5, pz = qz + uz * f * 1.1 + nz * 1.5, R = rect4(px, pz, 0.075, 0.075, 1, 0); if (free(R)) add(px, Math.max(...[0, 2, 4, 6].map(i => heightAt(R[i], R[i + 1]))), pz, 0.15, 9, 0.15, AC); }
      break;
    }
  }
  return out;
}

export function createCivicProps({ scene, streamer, coll, heightAt, isLowSpec }) {
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), sc = new THREE.Vector3(), c = new THREE.Color();
  return createStreetProps({
    scene, streamer, coll, isLowSpec, name: 'civic-props', geometry: buildGeometry(true),
    material: new THREE.MeshLambertMaterial({ vertexColors: true }), maxCount: 600, radius: [850, 520], move: 80, target: 'coll',
    compute: ({ coll: list, own }) => placeCivicSteps({ list, own, heightAt }),
    write(it, i, mesh) {
      mesh.setMatrixAt(i, m4.compose(v.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.yaw), sc.set(...it.s)));
      mesh.setColorAt(i, c.setRGB(...it.col));
    },
  });
}
