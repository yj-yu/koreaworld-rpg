// 신호위반 무인 단속 카메라(플레이어 차만, 번들 밖: roadworks.js update가 부름).
//   적색에 정지선을 넘고 교차로를 지나가면 한 번 찍힌다. 황색에 넘은 것, 선만 조금 넘고 선 것은 찍히지 않는다(실제 카메라도 교차로를 지난 차만 단속).
//   적색에 우회전한 차는 세지 않는다(일시정지를 안 한 것은 이 카메라의 단속 대상이 아님). 좌회전 화살표에 좌회전한 차는 정상, 직진한 차는 위반.
//   과태료: 도로교통법 시행령 별표 6(2025-03-18 개정) 승용 7만, 승합 8만, 이륜 5만 원. 어린이보호구역 8~20시는 별표 7 승용 13만, 승합 14만, 이륜 9만 원.
//     바로 내면 20 % 감경(school-cam.js pay). 화물차는 4톤 이하로 보아 승용 값(단순화).
//   카메라가 있는 교차로 몫 share(추정, 근거가 약함): 전국 단속카메라 30,248대 중 13,563대가 어린이보호구역(경찰청, 2026-04 말, 티데일리 2026-06-22).
//     그 밖의 16,685대에는 이동식과 과속만 보는 것도 들어 있고 전국 신호 교차로 수는 찾지 못해, 다섯 곳에 하나로 둔다.
//     보호구역은 과속 카메라와 같은 몫(SCAM.share). 어느 교차로인지는 자리로 고정(추정 배치, 실제 위치 아님).
//   적색이 켜진 직후 grace초에 넘은 것은 봐준다(추정). 야간 점멸 교차로, 자동 주행, 긴급자동차는 뺀다.
import { roadVehicle } from '../lib/road-vehicle.js';
import { SCAM, SCAM_EXEMPT, edgeHere } from './school-cam.js';
export const RCAM = { every: .25, share: .2, grace: .5, again: 60, lose: 90, fine: { car: 70000, bus: 80000, moto: 50000 }, sz: { car: 130000, bus: 140000, moto: 90000 } };
export const RCAM_MSG = { shot: '📸 신호위반 단속 카메라: 과태료 {w}원', zone: '📸 어린이보호구역 신호위반 단속 카메라: 과태료 {w}원', spend: '신호위반 과태료' };
const fnv = (a, b) => { let h = 2166136261; for (const v of [a, b]) h = Math.imul(h ^ Math.round(v), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
/** 그 신호에 카메라가 있는지(신호 자리로 고정) */
export const redCamOn = (L, zone) => fnv(L[0], L[1]) < (zone ? SCAM.share : RCAM.share);
export function redFine(kind, zone, h) { const q = ((h % 24) + 24) % 24, T = zone && q >= SCAM.day[0] && q < SCAM.day[1] ? RCAM.sz : RCAM.fine; return T[kind] || T.car; }
/** 적색(veh .75는 좌회전 화살표가 켜진 적색)에 선을 넘은 차 p { x, z, u, v, L, veh }가 이제 (x, z)에서 (du, dv)로 달릴 때:
 *  1 위반, 0 위반 아님(우회전, 화살표 좌회전), null 아직 모름 */
export function judge(p, x, z, du, dv) {
  const dot = p.u * du + p.v * dv, right = p.u * dv - p.v * du;
  if (dot < .7) return right > 0 || p.veh < 1 ? 0 : 1;
  const mid = Math.max(0, (p.L[0] - p.x) * p.u + (p.L[1] - p.z) * p.v);
  return (x - p.x) * p.u + (z - p.z) * p.v > mid + (p.L[7] || 12) * .6 ? 1 : null; // 곧게 교차로 너머까지
}
/** pay: school-cam.js createSchoolCam().pay. ctx.stopLines(P), ctx.sig(L, ax, ahead), ctx.flash(L): src/traffic/index.js rwCtx.
 *  real: enforcement/packs.js. 실제 카메라 자료가 있는 곳은 share 대신 그 교차로에 신호 카메라가 있는지 본다 */
export function createRedLightCam(pay, real) {
  let acc = 0, t = 0, x0 = NaN, z0 = NaN, p = null;
  const seen = new Map(), stats = { lines: 0, red: 0, ran: 0, shots: 0, won: 0 };
  return {
    stats,
    update(dt, x, z, h, ctx) {
      t += dt; acc += dt; if (acc < RCAM.every) return; const span = acc; acc = 0;
      const ax = x0, az = z0, d = Math.hypot(x - ax, z - az); if (d < .3) return; // 서 있거나 기어감: 움직인 만큼은 다음에 이어서
      x0 = x; z0 = z;
      const G = globalThis.__game, car = G?.st?.car;
      if (!ctx?.drive?.() || !ctx.stopLines || !roadVehicle() || SCAM_EXEMPT.has(car?.vid) || car?.ai || !(d / span <= 70) /* 순간이동 */) { p = null; return; }
      const u = (x - ax) / d, v = (z - az) / d;
      if (p) {
        if (ctx.sig(p.L, p.a) < .45) { p = null; return; } // 선을 넘어 서 있다가 녹색에 떠남
        const r = judge(p, x, z, u, v);
        if (r === 1) shot(p, h, ctx, G?.fleet?.currentSpec?.kind);
        if (r !== null || Math.hypot(x - p.x, z - p.z) > RCAM.lose) p = null;
        return;
      }
      const n = Math.ceil(d / 2), yaw = Math.atan2(u, v), P = [];
      for (let i = 0; i <= n; i++) P.push([d * i / n, ax + (x - ax) * i / n, az + (z - az) * i / n, yaw]);
      for (const [s, L, a] of ctx.stopLines(P)) {
        if (s < 0 || s >= d || ctx.flash(L)) continue;
        stats.lines++;
        const veh = ctx.sig(L, a); if (veh < .7 || ctx.sig(L, a, -RCAM.grace) < .7) continue;
        const e = edgeHere(ctx, ax, az);
        stats.red++; p = { x: ax + u * s, z: az + v * s, u, v, L, a, veh, zone: !!(e && (e.szR || e.sz)) }; break;
      }
    },
  };
  function shot(p, h, ctx, kind) {
    const key = Math.round(p.L[0]) + ',' + Math.round(p.L[1]);
    stats.ran++; if (!(real?.known(p.x, p.z) ? real.signalAt(p.L, p.u, p.v) : redCamOn(p.L, p.zone)) || t - (seen.get(key) ?? -1e9) < RCAM.again) return;
    const w = redFine(kind, p.zone, h), tr = s => globalThis.__i18n?.tr?.(s) ?? s;
    seen.set(key, t); stats.shots++; stats.won += w;
    pay(w, tr(p.zone ? RCAM_MSG.zone : RCAM_MSG.shot).replace('{w}', w.toLocaleString()), ctx, '📸', RCAM_MSG.spend);
  }
}
