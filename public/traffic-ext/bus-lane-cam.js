// 서울 중앙 버스전용차로 통행 위반 단속(플레이어 차만, 번들 밖: roadworks.js update가 부름).
//   버스차로인지는 노면에 그려진 '버스전용' 글자(structs/bus-words.js, 약 60 m마다)로 안다. 운전자가 보는 차로와 늘 같다.
//     도로 그래프의 차로 번호로는 알 수 없다: 정밀 차로가 있는 길은 버스차로를 빼고 세어 맨 왼쪽 번호가 옆의 일반 차로다.
//   시간(서울시 교통 안내): 중앙은 날마다 24시간, 경부고속도로(도로 등급 0)는 날마다 7~21시.
//     가로변 버스차로는 노면에 글자가 없어 운전자가 알 수 없으므로 단속하지 않음(단순화). 설, 추석 연휴에 고속도로를 새벽 1시까지 늘리는 것도 뺌.
//   과태료(도로교통법 시행령 별표 6, 일반도로 전용차로): 승용 5만, 이륜 4만 원. 바로 내면 20 % 감경(school-cam.js pay). 화물차도 승용 값(1톤 기준, 단순화).
//   버스와 긴급차는 다닐 수 있다. 택시는 손님을 태우고 내릴 때만 설 수 있어 달리면 단속 대상. 고속도로 9인승 이상 차 예외는 늘 혼자 탄 것으로 보아 뺌(단순화).
//   카메라: 고정식 46대(서울시, 2026-03 안내) / 전용차로 선 279 km(서울 열린데이터광장 OA-22396 길이 합) = 약 6.1 km에 한 대.
//     실제 위치는 싣지 않고 글자 자리마다 같은 확률로 고정해 둔다(추정 배치). 버스에 단 카메라와 이동 단속은 넣지 않음(단순화).
//     그래서 대개 안내만 뜨고 과태료는 드물다.
//   글자 하나만 밟은 것은 잠깐 들어온 것으로 보고 BCAM.join m 안에서 둘째 글자를 지날 때부터 센다(추정). 자동 주행 중에는 세지 않음.
import { roadVehicle } from '../lib/road-vehicle.js';
import { SCAM_EXEMPT, edgeHere } from './school-cam.js';
export const BCAM = { every: .25, side: 1.3, join: 150, gap: 60, spacing: 279000 / 46, again: 120, tell: 600, car: 50000, moto: 40000, hwy: [7, 21] };
export const BCAM_MSG = {
  mid: '🚌 중앙 버스전용차로예요(24시간). 단속 카메라에 찍히면 과태료 {w}원',
  hwy: '🚌 고속도로 버스전용차로예요(7~21시). 단속 카메라에 찍히면 과태료 {w}원',
  shot: '📸 버스전용차로 단속 카메라: 과태료 {w}원',
  spend: '버스전용차로 과태료',
};
const fnv = (a, b) => { let h = 2166136261; for (const v of [a, b]) h = Math.imul(h ^ Math.round(v), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
/** 그 글자 자리에 고정 카메라가 있는지(자리로 고정) */
export const busCamOn = w => fnv(w[0], w[1]) < BCAM.gap / BCAM.spacing;
/** (x0, z0)에서 (x1, z1)로 달린 사이에 밟고 지난 글자, 없으면 null. lists: 글자 [x, z, 진행 방향 u, v]의 목록들 */
export function wordPassed(lists, x0, z0, x1, z1) {
  const dx = x1 - x0, dz = z1 - z0, L = Math.hypot(dx, dz); if (!(L > 0)) return null;
  for (const list of lists || []) for (const w of list) {
    const rx = w[0] - x0, rz = w[1] - z0, s = (rx * dx + rz * dz) / L;
    if (s >= 0 && s < L && Math.abs(rx * dz - rz * dx) / L < BCAM.side && (w[2] * dx + w[3] * dz) / L > .9) return w;
  }
  return null;
}
export const hwyOn = h => { const q = ((h % 24) + 24) % 24; return q >= BCAM.hwy[0] && q < BCAM.hwy[1]; };
/** pay: school-cam.js createSchoolCam().pay */
export function createBusLaneCam(pay, words = (x, z) => globalThis.__game?.streamer?.collider?.busWords?.(x, z)) {
  let acc = 0, t = 0, x0 = NaN, z0 = NaN, n = 0, since = 0, told = -1e9;
  const seen = new Map(), stats = { words: 0, shots: 0, won: 0, told: 0 };
  return {
    stats,
    update(dt, x, z, h, ctx) {
      t += dt; acc += dt; if (acc < BCAM.every) return; const span = acc; acc = 0;
      const ax = x0, az = z0, d = Math.hypot(x - ax, z - az); x0 = x; z0 = z;
      const G = globalThis.__game, car = G?.st?.car, kind = G?.fleet?.currentSpec?.kind;
      if (!ctx?.drive?.() || !roadVehicle() || kind === 'bus' || SCAM_EXEMPT.has(car?.vid) || car?.ai || !(d / span <= 70) /* 순간이동 */) { n = 0; return; }
      if (!d) return;
      if ((since += d) > BCAM.join) n = 0;
      const w = wordPassed(words(x, z), ax, az, x, z); if (!w) return;
      since = 0; n++; stats.words++; if (n < 2) return;
      const hwy = edgeHere(ctx, x, z)?.c === 0; if (hwy && !hwyOn(h)) return;
      const won = kind === 'moto' ? BCAM.moto : BCAM.car, tr = s => globalThis.__i18n?.tr?.(s) ?? s, say = m => tr(m).replace('{w}', won.toLocaleString()), key = Math.round(w[0]) + ',' + Math.round(w[1]);
      if (busCamOn(w) && t - (seen.get(key) ?? -1e9) >= BCAM.again) {
        seen.set(key, t); told = t; stats.shots++; stats.won += won;
        pay(won, say(BCAM_MSG.shot), ctx, '📸', BCAM_MSG.spend);
      } else if (t - told > BCAM.tell) { told = t; stats.told++; ctx.toast?.(say(hwy ? BCAM_MSG.hwy : BCAM_MSG.mid)); }
    },
  };
}
