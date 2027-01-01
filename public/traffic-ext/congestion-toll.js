// 남산 1, 3호 터널 혼잡통행료(플레이어 차만, structs/tunnels.js가 터널을 끝까지 지났을 때 부름).
//   서울시: 2024-01-15부터 도심으로 들어가는 방향만, 평일 7~21시 2,000원. 토요일, 일요일, 공휴일은 없음.
//   운전자까지 두 명 이하가 탄 승용차와 10인승 이하 승합차가 내고, 셋 이상이면 면제. 놀이에서는 늘 혼자 탄 것으로 봄(단순화).
//   전기차(저공해 1종), 영업용 택시, 화물차, 버스, 긴급차는 면제, 이륜차는 대상이 아님. 경차(1,000 cc 이하)는 반값.
//   중구 주민 차 반값(2025-06-02부터)과 다자녀, 장애인 차 면제는 차 주인을 따지지 않아 넣지 않음(단순화).
//   요금소 건물은 그리지 않고, 도심 쪽 입구로 나올 때 받음(단순화). 지갑이 모자라면 알림에 미납
import { isRestDay } from '../lib/kr-holidays.js';
import { gameNow } from '../lib/game-day.js';
import { logSpend } from '../lib/spend-log.js';
import { TOLL_EV, TOLL_FREE_V } from './toll-plazas.js';
export const CTOLL = { won: 2000, h: [7, 21], tunnels: new Set(['남산1호터널', '남산3호터널']), small: 'kcar_box',
  freeKind: new Set(['bus', 'moto']), freeId: new Set(['truck_1t', 'sedan_mid' /* LPG 택시 */, 'scooter_125']) };
export const CTOLL_MSG = {
  paid: '🛣️ {n} 혼잡통행료 {w}원을 냈어요 (평일 7~21시, 도심으로 들어갈 때만)',
  short: '🛣️ {n} 혼잡통행료 {w}원, 지갑이 모자라 미납이에요. 나중에 고지서가 와요',
  free: '🛣️ {n} 혼잡통행료 면제 차량이에요',
  spend: '남산터널 혼잡통행료',
};
/** 이 차가 낼 혼잡통행료(원). 면제면 0 */
export const carToll = (id, kind = 'car') => CTOLL.freeKind.has(kind) || CTOLL.freeId.has(id) || TOLL_EV.has(id) || TOLL_FREE_V.has(id) ? 0 : id === CTOLL.small ? CTOLL.won / 2 : CTOLL.won;
/** 터널 이름, 들어간 끝과 나온 끝 [x, z](z는 남쪽이 큼), 게임 시각 h, 쉬는 날인지로 요금을 받는 통과인가 */
export const tollTime = (name, from, to, h, rest) => CTOLL.tunnels.has(name) && to[1] < from[1] && !rest && h >= CTOLL.h[0] && h < CTOLL.h[1];
export async function passTunnel(name, from, to, now = gameNow()) {
  const G = globalThis.__game, ch = +G?.clockH?.(), h = ch >= 0 ? ch % 24 : (now / 36e5 + 9) % 24;
  const rest = Number.isInteger(G?.weekday) ? G.weekday % 6 === 0 : isRestDay(now);
  if (!tollTime(name, from, to, h, rest)) return 0;
  const tr = s => globalThis.__i18n?.tr?.(s) ?? s, w = carToll(G?.st?.car?.vid, G?.fleet?.currentSpec?.kind);
  const say = m => G?.toast?.(tr(m).replace('{n}', tr(name)).replace('{w}', w.toLocaleString()));
  if (!w) { say(CTOLL_MSG.free); return 0; }
  const q = await Promise.resolve(G?.ensureQuests?.()).catch(() => null);
  if (!q?.addWon) return 0;
  const ok = (q.stats?.().won ?? 0) >= w && q.addWon(-w) !== false;
  if (ok) logSpend('🛣️', CTOLL_MSG.spend, w);
  say(ok ? CTOLL_MSG.paid : CTOLL_MSG.short);
  return ok ? w : 0;
}
