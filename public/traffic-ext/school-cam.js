// 어린이보호구역 무인 단속 카메라(플레이어 차만, 번들 밖: roadworks.js update가 부름). 전국 같은 규칙:
//   보호구역 길(지방 school-runs e.szR, 서울 school-zones.json 근사 사각형 e.sz; src/traffic/index.js schoolZone)에서
//   제한 30 km/h에 SCAM.tol(11 km/h, 제한 60 이하 길의 실제 허용 폭으로 흔히 알려진 값)을 넘겨 달리면 한 번 찍힌다.
//   카메라가 있는 보호구역 몫 SCAM.share: 전국 어린이보호구역 약 16,500곳 중 무인단속장비 없는 곳 4,445곳(2024, 세계일보 2025-09-01)이라 0.73
//   (서울은 미설치율 32.1 %, 서울시의회 2026-11-05 보도; 시도별로 나누지 않음, 단순화),
//   어느 길에 있는지는 길 첫 점 해시로 고정(추정 배치).
//   과태료(승용, 도로교통법 시행령 별표 6): 보호구역 오전 8시~오후 8시는 초과 20 km/h 이하 7만, 40 이하 10만, 60 이하 13만, 넘으면 16만 원,
//   그 밖의 시간은 일반 도로 값 4만, 7만, 10만, 13만 원. 지갑(__game.ensureQuests() addWon)에서 빼고 모자라면 알림만(고지서는 단순화)
import { logSpend } from '../lib/spend-log.js';
import { roadVehicle } from '../lib/road-vehicle.js';
export const SCAM = { lim: 30, tol: 11, share: .73, day: [8, 20], every: .25, again: 120, sz: [[20, 70000], [40, 100000], [60, 130000], [Infinity, 160000]], gen: [[20, 40000], [40, 70000], [60, 100000], [Infinity, 130000]] };
// 긴급자동차(구급차, 소방차, 순찰차)는 속도 제한 특례(도로교통법 30조)라 찍혀도 과태료 없음(단순화: 늘 출동 중으로 봄)
// 사전 납부 감경: 의견 제출 기한 안에 스스로 내면 과태료의 20 %를 줄여 줌(질서위반행위규제법 18조, 시행령 5조). 지갑에서 바로 내므로 늘 감경(단순화)
export const SCAM_EARLY = .2, earlyPay = w => Math.round(w * (1 - SCAM_EARLY) / 10) * 10;
export const SCAM_EXEMPT = new Set(['ambulance', 'firetruck', 'police_ev', 'swat']);
export const SCAM_MSG = { day: '📸 어린이보호구역 단속 카메라: 시속 {v} km(제한 30), 과태료 {w}원', night: '📸 어린이보호구역 단속 카메라: 시속 {v} km(제한 30), 밤이라 일반 도로 과태료 {w}원', short: ' (지갑이 모자라 나중에 내요)', early: ', 바로 내서 20 % 감경된 {p}원을 냈어요', spend: '어린이보호구역 과태료' };
const fnv = (a, b) => { let h = 2166136261; for (const v of [a, b]) { h = Math.imul(h ^ (Math.round(v * 10) | 0), 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
/** 그 보호구역 길에 카메라가 있는지(길 첫 점으로 고정) */
export const camOn = e => !!e?.pts && fnv(e.pts[0], e.pts[1]) < SCAM.share;
/** 시속 kmh로 찍혔을 때 과태료(원). 허용 폭 안이면 0. h는 게임 시각 */
export function fineFor(kmh, h) {
  const x = kmh - SCAM.lim; if (!(kmh > SCAM.lim + SCAM.tol)) return 0;
  const T = ((h % 24) + 24) % 24 >= SCAM.day[0] && ((h % 24) + 24) % 24 < SCAM.day[1] ? SCAM.sz : SCAM.gen;
  return T.find(([a]) => x <= a)[1];
}
const segD2 = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz, t = L > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)) : 0, ex = ax + t * dx - x, ez = az + t * dz - z; return ex * ex + ez * ez; };
/** 플레이어가 선 차도(반폭 + 1.5 m 안 가장 가까운 길) */
export function edgeHere(ctx, x, z) {
  let be = null, bd = Infinity;
  for (const e of ctx.edgesNear?.(x, z, 60) || []) {
    const P = e.pts; if (!P || e.dead) continue;
    for (let j = 0; j + 3 < P.length; j += 2) { const d = segD2(x, z, P[j], P[j + 1], P[j + 2], P[j + 3]); if (d < bd && d < ((e.w || 6) / 2 + 1.5) ** 2) { bd = d; be = e; } }
  }
  return be;
}
/** real: enforcement/packs.js. 실제 카메라 자료가 있는 곳은 이 추정 대신 enforcement/fixed-cam.js가 본다 */
export function createSchoolCam(real) {
  let acc = 0, px0 = NaN, pz0 = NaN, t = 0;
  const seen = new Map(), stats = { checks: 0, inZone: 0, shots: 0, won: 0 };
  const pay = (w, msg, ctx, ic, spend) => Promise.resolve().then(() => globalThis.__game?.ensureQuests?.()).then(q => {
    const tr = s => globalThis.__i18n?.tr?.(s) ?? s, p = earlyPay(w), bal = q?.stats?.().won ?? 0, ok = q?.addWon && bal >= p && q.addWon(-p) !== false;
    if (ok) { logSpend(ic, spend, p); stats.paid = (stats.paid || 0) + p; }
    ctx.toast?.(msg + (ok ? tr(SCAM_MSG.early).replace('{p}', p.toLocaleString()) : q?.addWon ? tr(SCAM_MSG.short) : ''));
  }, () => ctx.toast?.(msg));
  return {
    stats, pay, // pay: 다른 단속(bus-lane-cam.js, park-watch.js 등)도 씀
    update(dt, x, z, h, ctx) {
      t += dt; acc += dt; if (acc < SCAM.every) return; const span = acc; acc = 0;
      const pv = Number.isFinite(px0) ? Math.hypot(x - px0, z - pz0) / span : 0; px0 = x; pz0 = z;
      if (!ctx?.drive?.() || !roadVehicle() || pv > 40 /* 순간이동 */ || SCAM_EXEMPT.has(globalThis.__game?.st?.car?.vid)) return;
      stats.checks++;
      const e = edgeHere(ctx, x, z); if (!e || !(e.szR || e.sz)) return;
      stats.inZone++;
      if (real?.known(x, z)) return;
      if (!camOn(e) || t - (seen.get(e) ?? -1e9) < SCAM.again) return;
      const kmh = Math.round(pv * 3.6), w = fineFor(kmh, h); if (!w) return;
      seen.set(e, t); stats.shots++; stats.won += w;
      const day = SCAM.sz.some(r => r[1] === w) && (((h % 24) + 24) % 24) >= SCAM.day[0] && (((h % 24) + 24) % 24) < SCAM.day[1], tr = s => globalThis.__i18n?.tr?.(s) ?? s;
      const msg = tr(day ? SCAM_MSG.day : SCAM_MSG.night).replace('{v}', kmh).replace('{w}', w.toLocaleString());
      pay(w, msg, ctx, '📸', SCAM_MSG.spend);
    },
  };
}
