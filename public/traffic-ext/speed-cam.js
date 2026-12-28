// 신호 교차로 과속 단속 카메라(플레이어 차만, 번들 밖: roadworks.js update가 부름). 신호위반 카메라(red-light-cam.js)와 같은 기계로 보아 같은 자리에 있다.
//   신호 색과 상관없이 정지선을 넘는 순간 시속이 제한 + SCAM.tol(11 km/h)을 넘으면 한 번. 제한은 속도 표지(e.vl)와 같은 값이고,
//     제한 VCAM.minLim km/h 이상 길만 본다. 어린이보호구역 길의 과속은 school-cam.js가 맡는다. 신호도 어겼으면 신호위반은 따로 나온다(단순화).
//   과태료(도로교통법 시행령 별표 6): 초과 20 이하, 40 이하, 60 이하, 그 위 km/h. 바로 내면 20 % 감경(school-cam.js pay).
//   모든 신호위반 카메라가 과속도 본다고 둔 것과 카메라 자리는 추정이다. 허용 폭 11 km/h를 제한 60이 넘는 길에도 쓰는 것은 단순화.
//   실제 카메라 앞에는 안내 표지가 있으므로 VCAM.warn m 앞에서 한 번 알림(신호, 과속 함께). 카메라 기둥은 그리지 않음. 자동 주행, 긴급자동차는 뺀다.
import { roadVehicle } from '../lib/road-vehicle.js';
import { SCAM, SCAM_EXEMPT, edgeHere } from './school-cam.js';
import { redCamOn } from './red-light-cam.js';
export const VCAM = { every: .25, look: 1, warn: 120, tell: 600, again: 60, minLim: 50, over: [20, 40, 60, Infinity],
  fine: { car: [40000, 70000, 100000, 130000], bus: [40000, 80000, 110000, 140000], moto: [30000, 50000, 70000, 90000] } };
export const VCAM_MSG = { near: '📷 앞 교차로에 신호, 과속 단속 카메라가 있어요 (제한 {l} km/h)', shot: '📸 과속 단속 카메라: 시속 {v} km(제한 {l}), 과태료 {w}원', spend: '과속 과태료' };
export const limitOf = e => !e || e.szR || e.sz ? 0 : Math.round((e.vl || 0) * 3.6);
export function speedFine(kmh, lim, kind) {
  if (!(lim > 0) || !(kmh > lim + SCAM.tol)) return 0;
  return (VCAM.fine[kind] || VCAM.fine.car)[VCAM.over.findIndex(o => kmh - lim <= o)];
}
/** (x, z)에서 (u, v) 쪽으로 a ~ b m의 표본 [거리, x, z, 방위] (ctx.stopLines는 정지선 1.5 m 안에 표본이 있어야 찾음) */
const ray = (x, z, u, v, a, b) => { const n = Math.ceil((b - a) / 2), yaw = Math.atan2(u, v); return Array.from({ length: n + 1 }, (_, i) => { const s = a + (b - a) * i / n; return [s, x + u * s, z + v * s, yaw]; }); };
/** pay: school-cam.js createSchoolCam().pay. ctx.stopLines(P), ctx.flash(L): src/traffic/index.js rwCtx.
 *  real: enforcement/packs.js. 실제 카메라 자료가 있는 곳은 enforcement/fixed-cam.js가 본다 */
export function createSpeedCam(pay, real) {
  let acc = 0, t = 0, x0 = NaN, z0 = NaN, lookT = 0;
  const seen = new Map(), told = new Map(), stats = { lines: 0, cams: 0, shots: 0, won: 0, told: 0 };
  const old = (M, k, s) => t - (M.get(k) ?? -1e9) >= s, keyOf = L => Math.round(L[0]) + ',' + Math.round(L[1]), tr = s => globalThis.__i18n?.tr?.(s) ?? s;
  return {
    stats,
    update(dt, x, z, h, ctx) {
      t += dt; acc += dt; if (acc < VCAM.every) return; const span = acc; acc = 0;
      const ax = x0, az = z0, d = Math.hypot(x - ax, z - az), v = d / span; x0 = x; z0 = z;
      const G = globalThis.__game, car = G?.st?.car, kind = G?.fleet?.currentSpec?.kind;
      if (!(d >= .3) || !(v <= 90) /* 순간이동 */ || !ctx?.drive?.() || !ctx.stopLines || !roadVehicle() || SCAM_EXEMPT.has(car?.vid) || car?.ai) return;
      if (real?.known(x, z)) return;
      const look = t - lookT >= VCAM.look; if (!look && v * 3.6 <= VCAM.minLim + SCAM.tol) return; // 느리면 알림만
      const lim = limitOf(edgeHere(ctx, ax, az)); if (lim < VCAM.minLim) return;
      const ux = (x - ax) / d, uz = (z - az) / d, kmh = Math.round(v * 3.6), w = speedFine(kmh, lim, kind);
      if (w) for (const [s, L] of ctx.stopLines(ray(ax, az, ux, uz, 0, d))) {
        if (s < 0 || s >= d) continue;
        stats.lines++; if (ctx.flash?.(L) || !redCamOn(L)) continue;
        stats.cams++; if (!old(seen, keyOf(L), VCAM.again)) continue;
        seen.set(keyOf(L), t); stats.shots++; stats.won += w;
        pay(w, tr(VCAM_MSG.shot).replace('{v}', kmh).replace('{l}', lim).replace('{w}', w.toLocaleString()), ctx, '📸', VCAM_MSG.spend);
      }
      if (!look) return; lookT = t;
      const next = ctx.stopLines(ray(x, z, ux, uz, 5, VCAM.warn))[0]?.[1];
      if (next && !ctx.flash?.(next) && redCamOn(next) && old(told, keyOf(next), VCAM.tell)) { told.set(keyOf(next), t); stats.told++; ctx.toast?.(tr(VCAM_MSG.near).replace('{l}', lim)); }
    },
  };
}
