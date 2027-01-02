// 일하기 셈 (퀘스트 택시, 배달, 버스, 길거리 택시, 119): 연속, 팁, 등급, 순간이동 몫. DOM 없음, node로 시험한다(tests/levels-jobs.mjs).
//   요금(base)은 실제 요금 규칙 그대로 두고, 여기서 더하는 돈은 모두 팁이나 게임 보너스로 따로 이름을 붙여 보인다.
import { REGIONS, calcTaxiFare, detectRegion } from '../lib/kr-life-economy.js';
// ===== 숫자는 이 표에서만 고친다 =====
export const JOB = {
  windowMin: 10,                      // 앞일을 마치고 이 시간(실제 분) 안에 다음 일을 마치면 연속 (선물 '식지 않는 손'이 늘린다)
  comboStep: .1, comboMax: 5,         // 연속 하나마다 보수와 경험치 +10%, 최대 +50%
  jump: .25,                          // 손님이나 물건을 싣고 순간이동으로 가면 보수와 경험치 25%, 팁과 연속은 없음
  ranks: [0, 5, 15, 35, 70, 120],     // 종류마다 직접 마친 횟수
  names: ['초보', '견습', '일반', '숙련', '베테랑', '달인'],
  rankPay: .1, rankTrip: .1,          // 등급마다 보수 +10%, 일의 거리 +10%
  tipMin: 1000, tipMax: 4000,         // 시간 안에 도착한 팁: 바로 도착할수록 크다
  careful: 1000,                      // 몰고 가면서 한 번도 부딪히지 않음. 부딪히면 팁이 절반
  xp: { street: 150, amb: 220, fire: 200 },
};
// 출근해서 하는 근무(public/jobs/roles.js). 구급과 소방은 차만 몰아도 신고가 들어오던 119 일과 횟수를 함께 센다
export const DUTY = ['police', 'amb', 'fire', 'doctor', 'bus', 'metro', 'pilot', 'ktx', 'air', 'tow', 'fish', 'sanitation', 'snow', 'aquaculture', 'baseball', 'football'];
export const KINDS = ['taxi', 'delivery', 'street', ...DUTY];
// 모는 사람이 받는 요금도 탈 때 내는 요금(lib/kr-life-economy.js calcTaxiFare)과 같은 셈: 손님이 탄 시도의 중형택시 요금표와 심야 할증, 직선거리 x 1.3(추정).
//   할증은 손님이 탄 시각 하나로 정하고, 짧은 거리라 시도 밖으로 나가는 시계외 할증은 넣지 않음(단순화)
export const taxiFare = (straight, region, hour = null) => calcTaxiFare({ distM: straight, region, hour }).fare;
/** 손님이 탄 자리(x, z)의 요금 지역: __game.areaAt(서울 구 경계, 서울 밖은 동), 동 자료를 받기 전이면 지도의 시군구, 그것도 없으면 위경도 어림 */
export function taxiRegion(G, x, z) {
  const O = G?.manifest?.origin; if (!O) return REGIONS.seoul;
  const lat = O.lat - z / O.kz, lon = O.lon + x / O.kx, sido = (G.areaAt?.(x, z) ?? G.streamer?.korea?.detectRegion?.(lat, lon))?.sido;
  return sido && Object.values(REGIONS).find(r => r.label === sido) || detectRegion({ lat, lon });
}
/** 지금 게임 시각에 (x, z)에서 탄 손님의 요금(원) */
export const taxiMeter = (G, x, z, straight) => taxiFare(straight, taxiRegion(G, x, z), G?.clockH?.() ?? null);
const cent = w => Math.round(w / 100) * 100;

export const rankOf = n => JOB.ranks.reduce((r, v, i) => n >= v ? i : r, 0);
/** 등급 줄에 쓸 것: 지금 등급, 이름, 보수 %, 다음 등급까지 남은 횟수 */
export function rankInfo(n) {
  const r = rankOf(n), next = JOB.ranks[r + 1];
  return { r, name: JOB.names[r], pay: Math.round(r * JOB.rankPay * 100), left: next ? next - n : 0, nextName: JOB.names[r + 1] || '', nextPay: Math.round((r + 1) * JOB.rankPay * 100) };
}
export const tripScale = r => 1 + r * JOB.rankTrip;
export const windowMs = (giftMin = 0) => (JOB.windowMin + giftMin) * 6e4;
/** 연속 상태 { n: 이어진 일 수, at: 마지막으로 마친 시각 }에서 지금 살아 있는 수 */
export const alive = (s, now, giftMin = 0) => s?.n > 0 && now >= s.at - 6e4 && now - s.at < windowMs(giftMin) ? s.n : 0;
export const comboPct = n => Math.round(Math.min(JOB.comboMax, Math.max(0, n)) * JOB.comboStep * 100);
/** 남은 시간에 따른 팁 (limit 초 안에 t 초 만에 도착) */
export const quickTip = (t, limit, route = 0) => t < limit ? cent((JOB.tipMin + (JOB.tipMax - JOB.tipMin) * (1 - t / limit)) * longer(route)) : 0;
/** 보통 거리(950 m)보다 먼 일은 그만큼 경험치와 팁이 크다. 기본요금 안의 먼 길이 손해가 되지 않게 */
export const longer = route => Math.max(1, (route || 0) / 950);
/** 일의 제한 시간(초): 직접 갈 때 넉넉히 되는 만큼. 배달은 걷거나 뛰어도 되게 길다 */
export const limitOf = (kind, route) => Math.round(kind === 'delivery' ? 60 + route / 3 : 45 + route / 6);

/** 일 하나 마치기. base 요금, xp, tip 시간 팁, jumped 순간이동, drove 몰고 감, hurt 부딪힘, shift, done 지금까지 직접 마친 횟수, giftTip %, giftMin 분 */
export function settle({ base, xp, tip = 0, jumped = false, drove = false, hurt = false, shift, done = 0, now = 0, giftTip = 0, giftMin = 0 }) {
  if (jumped) return { jumped, base: cent(base * JOB.jump), tip: 0, careful: 0, combo: 0, rank: 0, pct: 0, n: alive(shift, now, giftMin), won: cent(base * JOB.jump), xp: Math.round(xp * JOB.jump), shift, done, up: false };
  const was = alive(shift, now, giftMin), pct = comboPct(was), r = rankOf(done);
  const careful = drove && !hurt ? JOB.careful : 0;
  tip = cent(Math.min(base, hurt ? tip / 2 : tip) * // 팁은 요금을 넘지 않는다 (선물 몫은 그 위에)
    (1 + giftTip / 100));
  const combo = cent(base * pct / 100), rank = cent(base * r * JOB.rankPay);
  return { jumped, hurt, base, tip, careful, combo, rank, pct, n: was + 1, won: base + tip + careful + combo + rank, xp: Math.round(xp * (1 + pct / 100)),
    shift: { n: was + 1, at: now }, done: done + 1, up: rankOf(done + 1) > r };
}
