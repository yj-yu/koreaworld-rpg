// 최근 결제 내역(카드 앱의 이용 내역처럼): 지갑에서 돈이 나간 곳과 금액을 실제 시각과 함께 최근 SPEND.max건 남긴다.
// 가게(city-interact pay: 가게 이름), 휴대폰 앱 결제(택시, 지하철, 배달 등), 고속도로 통행료, 단속 과태료가 적는다.
// 휴대폰 지갑 앱(phone.js pay)이 보여 준다. 저장: localStorage SPEND.key, [[실제 시각 ms, 아이콘, 이름, 원]]
export const SPEND = { key: 'seoulworld-rpg.spend.v1', max: 20, monthKey: 'seoulworld-rpg.spend-month.v1' };
// 이번 달(한국 날짜) 아이콘별 합계: 카드 앱의 월별 이용 금액처럼. { m: 'YYYY-MM', by: { 아이콘: 원 }, n: 건수 }. 달이 바뀌면 새로
const kstMonth = t => new Date(t + 9 * 36e5).toISOString().slice(0, 7);
export function monthSpend(t = Date.now(), L = ls()) {
  // 달이 바뀌면 지난달 합계만 prev {m, won, n}로 남긴다(바로 앞 달일 때만)
  const m = kstMonth(t), pm = kstMonth(Date.parse(m + '-01T00:00:00+09:00') - 864e5), sum = o => Object.values(o.by).reduce((a, w) => a + (w > 0 ? w : 0), 0);
  try { const o = JSON.parse(L?.getItem(SPEND.monthKey) || 'null'); if (!o || !o.by || typeof o.by !== 'object') return { m, by: {}, n: 0 }; if (o.m === m) return o;
    return { m, by: {}, n: 0, ...(o.m === pm ? { prev: { m: pm, won: sum(o), n: o.n || 0 } } : {}) }; } catch { return { m, by: {}, n: 0 }; }
}
const ls = () => { try { return globalThis.localStorage; } catch { return null; } };
export function recentSpend(n = SPEND.max, L = ls()) {
  try { const a = JSON.parse(L?.getItem(SPEND.key) || '[]'); return Array.isArray(a) ? a.filter(r => Array.isArray(r) && r[3] > 0).slice(0, n) : []; } catch { return []; }
}
export function logSpend(icon, name, won, t = Date.now(), L = ls()) {
  if (!(won > 0) || !L) return false;
  const a = recentSpend(SPEND.max, L); a.unshift([t, String(icon || '💳').slice(0, 4), String(name || '').slice(0, 40), Math.round(won)]);
  try { const M = monthSpend(t, L), ic = a[0][1]; M.by[ic] = (M.by[ic] || 0) + a[0][3]; M.n = (M.n || 0) + 1; L.setItem(SPEND.monthKey, JSON.stringify(M)); } catch {}
  try { L.setItem(SPEND.key, JSON.stringify(a.slice(0, SPEND.max))); return true; } catch { return false; }
}
