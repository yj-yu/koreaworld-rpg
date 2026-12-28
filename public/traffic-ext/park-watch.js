// 플레이어가 세워 두고 내린 차를 지켜본다(번들 밖: roadworks.js update가 부름). 구역과 값은 park-fines.js.
//   WATCH.away m 넘게 떨어진 채 WATCH.wait초가 지나면 주민신고가 들어온 것으로 보고 한 자리에서 한 번 과태료
//   (신고는 1분 간격 사진 2장, 행정안전부 2023-08 통일. 신고하는 사람이 오기까지의 시간은 추정)
//   전기차 충전구역 1시간은 떨어져 있지 않아도 세워 둔 시간으로 센다
import { PARK, PARK_MSG, parkClass, parkZones, worstZone } from './park-fines.js';
export const WATCH = { every: .25, wait: 300, away: 20, moved: 1, evHour: 3600 };
/** pay: school-cam.js createSchoolCam().pay */
export function createParkWatch(pay) {
  let acc = 0, spot = null;
  const stats = { checks: 0, fined: 0, won: 0 };
  function fine(key, w, ctx) {
    const tr = s => globalThis.__i18n?.tr?.(s) ?? s; stats.fined++; stats.won += w;
    pay(w, tr(PARK_MSG[key]).replace('{w}', w.toLocaleString()), ctx, key.startsWith('ev') ? '🔌' : '🚫', PARK_MSG.spend);
  }
  return {
    stats,
    update(dt, x, z, h, ctx) {
      acc += dt; if (acc < WATCH.every) return; const span = acc; acc = 0;
      const g = globalThis.__game, c = g?.st?.car;
      if (ctx?.drive?.()) { spot = null; return; }
      const spec = g?.fleet?.currentSpec, cls = parkClass(spec?.kind, c?.vid);
      if (!c?.pos || g.st.mode !== 'walk' || !cls) return;
      const car = { x: c.pos.x, z: c.pos.z, yaw: c.yaw, len: spec?.length }, zones = () => parkZones(ctx, g.traffic?.graph, car);
      if (!spot || Math.hypot(car.x - spot.x, car.z - spot.z) > WATCH.moved)
        spot = { x: car.x, z: car.z, t: 0, all: 0, left: false, done: false, zones: zones(), bay: !!g.fuelStationsOsm?.evNear?.(car.x, car.z, PARK.ev) };
      if (spot.done) return;
      if (spot.bay && c.ev && (spot.all += span) >= WATCH.evHour) { spot.done = true; return fine('evLong', PARK.evFine, ctx); }
      if (Math.hypot(x - car.x, z - car.z) < WATCH.away) return;
      // 구역은 차에서 막 멀어질 때 정한다: 더 가면 그 둘레의 소화전과 보도 면이 내려간다
      if (!spot.left) { spot.left = true; const now = zones(); if (now.length) spot.zones = now; }
      if ((spot.t += span) < WATCH.wait || spot.bay && c.ev) return;
      spot.done = true; stats.checks++;
      if (spot.bay) return fine('evBay', PARK.evFine, ctx);
      const worst = worstZone(spot.zones, h, cls); if (worst) fine(...worst, ctx);
    },
  };
}
