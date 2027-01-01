// 실제 과속 단속 카메라(플레이어 차만, 번들 밖: roadworks.js update가 부름). 자리, 제한속도, 보호구역은 전국무인교통단속카메라표준데이터의 값이다.
//   카메라 밑을 지나는 순간 시속이 그 카메라의 제한 + SCAM.tol(11 km/h)을 넘으면 한 번. VCAM.warn m 앞에서 한 번 알린다.
//   신호 카메라(제한속도가 적힌 것)도 과속을 본다. 신호위반은 red-light-cam.js가 같은 자료로 본다. 바로 내면 20 % 감경(school-cam.js pay).
//   단순화: 자료에 방향이 없어 양방향을 본다. 카메라 기둥은 그리지 않는다. 자동 주행, 긴급자동차는 뺀다.
import { roadVehicle } from '../../lib/road-vehicle.js';
import { SCAM_EXEMPT } from '../school-cam.js';
import { VCAM, VCAM_MSG } from '../speed-cam.js';
import { ahead, fixedFine, onItsRoad, passes } from './core.js';

export const FIXED_MSG = { near: '📷 앞에 과속 단속 카메라가 있어요 (제한 {l} km/h)' };

/** pay: school-cam.js createSchoolCam().pay. packs: ./packs.js. ctx.edgesNear, ctx.yAt, ctx.drive, ctx.toast: src/traffic/index.js rwCtx */
export function createFixedCam(pay, packs) {
  let acc = 0, t = 0, x0 = NaN, z0 = NaN, lookT = -1e9;
  const seen = new Map(), told = new Map(), stats = { passed: 0, shots: 0, won: 0, told: 0 }, tr = s => globalThis.__i18n?.tr?.(s) ?? s;
  const again = (M, c, s) => { const k = c.x + ',' + c.z; if (t - (M.get(k) ?? -1e9) < s) return false; M.set(k, t); return true; };
  return {
    stats,
    update(dt, x, z, h, ctx) {
      t += dt; acc += dt; if (acc < VCAM.every) return; const span = acc; acc = 0;
      const ax = x0, az = z0, d = Math.hypot(x - ax, z - az), v = d / span; x0 = x; z0 = z;
      const G = globalThis.__game, car = G?.st?.car;
      if (!(d >= .3) || !(v <= 90) /* 순간이동 */ || !ctx?.drive?.() || !roadVehicle() || SCAM_EXEMPT.has(car?.vid) || car?.ai) return;
      const cams = packs.near(x, z); if (!cams.length) return;
      const kmh = Math.round(v * 3.6), its = c => onItsRoad(c, ctx.edgesNear?.(x, z, 60), x, z, car?.pos?.y, ctx.yAt?.(null, x, z));
      for (const c of cams) {
        if (passes(c, ax, az, x, z) < 0) continue;
        stats.passed++;
        const w = fixedFine(c, kmh, G?.fleet?.currentSpec?.kind, h);
        if (!w || !its(c) || !again(seen, c, VCAM.again)) continue;
        stats.shots++; stats.won += w;
        pay(w, tr(VCAM_MSG.shot).replace('{v}', kmh).replace('{l}', c.limit).replace('{w}', w.toLocaleString()), ctx, '📸', VCAM_MSG.spend);
      }
      if (t - lookT < VCAM.look) return; lookT = t;
      const next = ahead(cams, x, z, (x - ax) / d, (z - az) / d);
      if (next && its(next) && again(told, next, VCAM.tell)) { stats.told++; ctx.toast?.(tr(next.signal ? VCAM_MSG.near : FIXED_MSG.near).replace('{l}', next.limit)); }
    },
  };
}
