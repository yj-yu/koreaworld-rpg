// R06 따릉이(서울 공공자전거) 대여소 배치 — three.js 비의존 순수 함수.
// 앵커 = 지하철역 출구(subway.js 가 차도,건물 밖으로 스냅한 exitX/Z, 50역) + 한강공원 진입로(아래 HANGANG_GATES).
// 각 앵커에서 가장 가까운 간선(c1/c2) 보도 리본으로 스냅해 연석 쪽 시설대(furniture zone)에 거치대 열을 세운다.
// 실제 대여소 번호,위치(서울 열린데이터광장 공공자전거 대여소 정보)를 반영한 것이 아니라 "역 출구,공원 진입로 인근 보도"
// 규칙에 따른 근사 배치이며, 거치대 수,대여 중 빈 거치대도 결정적 해시로 정한 예시값이다(실측 아님).
import { SIDEWALK_W, SIDEWALK_LIFT, carriagewayIndex, circleIndex, runSampler, ribbonHeight, inSidewalk, hash } from './sidewalk-props-placement.js';

// 한강공원 진입로 근사 좌표 [lat, lon] — 11개 한강공원 대표 진입부(역 출구,나들목 인근). approx: 공원 단위 대표점이며
// 개별 나들목 실측 좌표가 아니므로 반경 250m 안 가장 가까운 간선 보도로 스냅한다.
// 광나루,잠실,뚝섬,잠원,반포,이촌,여의도,망원,양화,난지,강서
export const HANGANG_GATES = [
  [37.5492, 127.1197], [37.5170, 127.0830], [37.5313, 127.0667], [37.5205, 127.0150], [37.5105, 126.9960],
  [37.5205, 126.9725], [37.5271, 126.9326], [37.5550, 126.8975], [37.5393, 126.9015], [37.5665, 126.8770],
  [37.5864, 126.8175],
];
export const BIKE_LEN = 1.75, DOCK_V = 0.3;
export const REAR_WHEEL = -0.52, FRONT_WHEEL = 0.55;
const ROAD_PAD = 0.12, GRADE = 0.25;
// 거치대 열 미끄럼(m): 출구 캐노피,가로수 보호판,버스 쉘터 사이 빈 시설대를 찾는다
const SLIDE = [0, ...Array.from({ length: 14 }, (_, i) => [(i + 1) * 2.5, -(i + 1) * 2.5]).flat()];

// anchors = [{ x, z, snap }], avoid = [{ x, z, r }] (가로등,쉘터,출구,R04 보도 소품). 반환 { docks, bikes, signs, stations }
// dock/sign = { x, y, z, yaw } (로컬 +X = 자전거 쪽), bike = { x, y, z, yaw } (로컬 +X = 앞바퀴 → 거치대)
export function placeDdareungi({ roads, anchors, cx, cz, R, heightAt, coverAt, isBlocked, avoid = [], max = { docks: 420, bikes: 420, signs: 60 } }) {
  const near = Array.from(roads);
  const onCarriageway = carriagewayIndex(near, cx, cz, R, 7);
  const arterials = near.filter(r => (r.c === 1 || r.c === 2) && !r.bridge && r.sidewalkRuns?.length);
  const avoided = circleIndex(avoid), taken = circleIndex();
  const out = { docks: [], bikes: [], signs: [], stations: 0 };
  const R2 = R * R;
  // 발자국 점 전부 반경 안,차도 밖,보도 리본 위,수면/건물/기존 시설 밖 → 보도 상면 높이, 아니면 NaN
  const surfaceAt = (x, z, r, sample) => {
    if ((x - cx) ** 2 + (z - cz) ** 2 > R2 || onCarriageway(x, z, ROAD_PAD) || coverAt(x, z) === 3 ||
        avoided.hits(x, z, r) || taken.hits(x, z, r) || isBlocked(x, z)) return NaN;
    return sample(x, z);
  };

  for (const a of anchors) {
    if ((a.x - cx) ** 2 + (a.z - cz) ** 2 > (R + a.snap) ** 2) continue;
    // 후보: 앵커에서 각 보도 run,측면 중심선까지 최근접 호장 s0
    const cands = [];
    for (const road of arterials) {
      const W = SIDEWALK_W[road.c];
      road.sidewalkRuns.forEach((run, ri) => {
        const S = runSampler(run);
        if (S.len < 8) return;
        let best = Infinity, bs = 0;
        for (let s = 0; s <= S.len; s += 2) {
          const p = S.at(s), d = (p.x - a.x) ** 2 + (p.z - a.z) ** 2;
          if (d < best) { best = d; bs = s; }
        }
        for (const side of road.sidewalkSide ? [road.sidewalkSide] : [1, -1]) {
          const p = S.at(bs), off = road.w / 2 + W / 2;
          const d = Math.hypot(p.x - p.tz * side * off - a.x, p.z + p.tx * side * off - a.z);
          if (d < a.snap) cands.push({ road, run, surface: road.sidewalkSurfaces?.[ri], S, side, s0: bs, d });
        }
      });
    }
    cands.sort((u, v) => u.d - v.d);
    const n = 5 + Math.floor(hash(a.x, a.z) * 4);
    let done = false;
    for (const { road, run, surface, S, side, s0: base } of cands.slice(0, 6)) {
      const { c, w } = road;
      const sample = surface ? (x, z) => ribbonHeight(x, z, surface, side, road.sidewalkSide) :
        (x, z) => inSidewalk(x, z, road, run) ? heightAt(x, z) + SIDEWALK_LIFT[c] : NaN;
      // c1(보도 4m) 직각 주차 0.8m 간격, c2(3m) 50° 사선 주차 1.0m 간격 → 보행 유효폭 1.5m 이상 확보
      const ang = c === 1 ? Math.PI / 2 : 0.87, gap = c === 1 ? 0.8 : 1.0;
      const P = (s, v) => {
        const p = S.at(s), nx = -p.tz * side, nz = p.tx * side;
        return { x: p.x + nx * (w / 2 + v), z: p.z + nz * (w / 2 + v), tx: p.tx, tz: p.tz, nx, nz };
      };
      for (const ds of SLIDE) {
        const s0 = base + ds;
        const half = (n - 1) * gap / 2 + 1.2;
        if (s0 - half < 1 || s0 + half > S.len - 1) continue;
        const items = [];
        let ok = true, lo = Infinity, hi = -Infinity;
        const put = (list, x, z, yaw, foot, r, wheelHeights) => {
          let y = -Infinity;
          for (const [fx, fz] of foot) {
            const h = surfaceAt(fx, fz, r, sample);
            if (!Number.isFinite(h)) return (ok = false);
            y = Math.max(y, h);
            lo = Math.min(lo, h);
            hi = Math.max(hi, h);
          }
          let pitch = 0;
          if (wheelHeights) {
            const [rear, front] = wheelHeights.map(([fx, fz]) => sample(fx, fz));
            const grade = (front - rear) / (FRONT_WHEEL - REAR_WHEEL);
            pitch = Math.atan(grade);
            y = rear - REAR_WHEEL * grade;
          }
          items.push([list, { x, z, y, yaw, pitch }, foot, r]);
          return true;
        };
        const center = P(s0, DOCK_V);
        if (Math.hypot(center.x - a.x, center.z - a.z) > a.snap) continue;
        for (let k = 0; k < n && ok; k++) {
          const d = P(s0 + (k - (n - 1) / 2) * gap, DOCK_V);
          // 자전거 전진축 f: 앞바퀴가 연석 쪽 거치대에 물림(−n), c2 는 진행 방향으로 기울인 사선
          const fx = -d.nx * Math.sin(ang) + d.tx * Math.cos(ang), fz = -d.nz * Math.sin(ang) + d.tz * Math.cos(ang);
          const dockFoot = [0, 0.21].map(u => [d.x - fx * u, d.z - fz * u]);
          put(out.docks, d.x, d.z, Math.atan2(fz, -fx), dockFoot, 0.15);
          if (hash(d.x + 7, d.z) < 0.78) {
            const bxc = d.x - fx * (0.12 + BIKE_LEN / 2), bzc = d.z - fz * (0.12 + BIKE_LEN / 2);
            const at = (u, v = 0) => [bxc + fx * u + fz * v, bzc + fz * u - fx * v];
            const wheels = [at(REAR_WHEEL), at(FRONT_WHEEL)];
            const foot = [at(-0.86), ...wheels, at(0), at(0.88), at(0.28, -0.3), at(0.28, 0.3)];
            put(out.bikes, bxc, bzc, Math.atan2(-fz, fx), foot, 0.15, wheels);
          }
        }
        const sg = P(s0 + half - 0.4, DOCK_V);
        const signFoot = [-0.33, 0, 0.33].map(u => [sg.x + sg.tx * u, sg.z + sg.tz * u]);
        if (ok) put(out.signs, sg.x, sg.z, Math.atan2(-sg.tz, sg.tx), signFoot, 0.12);
        if (!ok || hi - lo > GRADE || out.docks.length + n > max.docks || out.bikes.length + n > max.bikes || out.signs.length >= max.signs) continue;
        for (const [list, it, foot, r] of items) {
          list.push(it);
          for (const [x, z] of foot) taken.add(x, z, r);
        }
        out.stations++;
        done = true;
        break;
      }
      if (done) break;
    }
  }
  return out;
}
