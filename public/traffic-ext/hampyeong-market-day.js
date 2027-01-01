// 함평 농촌버스 장날 임시 정류장과 우회 운행 상태.
// Calendar is injected by the game when available; Date is only the browser fallback.
const MARKET_DAYS = new Set([2, 7, 12, 17, 22, 27]);
const ROUTE = 'hampyeong:49';
const STORAGE = 'koop:hampyeong-market-day:v1';
const DEFAULT = Object.freeze({ closedStop: '문암', alternateStop: '문암(장날 임시)', walkMeters: 320, lastConnectionMinute: 20 });
const dayKey = d => d.toISOString().slice(0, 10);
function asDate(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return new Date(value.getTime());
  const d = new Date(value || Date.now());
  return Number.isNaN(d.getTime()) ? new Date() : d;
}
function parseSaved(storage) {
  try { const v = JSON.parse(storage?.getItem(STORAGE) || 'null'); return v && typeof v === 'object' ? v : null; } catch { return null; }
}
export function isHampyeongMarketDay(value) { return MARKET_DAYS.has(asDate(value).getDate()); }
export function nextHampyeongMarketDay(value) {
  const d = asDate(value);
  for (let i = 0; i <= 31; i++) { const n = new Date(d); n.setDate(d.getDate() + i); if (MARKET_DAYS.has(n.getDate())) return n; }
  return d;
}
export function createHampyeongMarketDay({ storage = globalThis.localStorage, date = () => globalThis.__game?.calendar?.date ?? globalThis.__game?.date ?? new Date(), routeId = ROUTE } = {}) {
  let chosen = parseSaved(storage);
  let current = asDate(typeof date === 'function' ? date() : date);
  const state = () => {
    const active = routeId === ROUTE && isHampyeongMarketDay(current);
    const saved = chosen?.date === dayKey(current) ? chosen : null;
    return { active, routeId, date: dayKey(current), label: current.toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'short' }), nextMarketDay: dayKey(nextHampyeongMarketDay(current)), ...DEFAULT, ...(saved || {}) };
  };
  const save = value => { chosen = { ...value, date: dayKey(current) }; try { storage?.setItem(STORAGE, JSON.stringify(chosen)); } catch {} return state(); };
  return {
    get state() { return state(); },
    setDate(value) { current = asDate(value); return state(); },
    chooseAlternate() { return save({ alternate: true }); },
    chooseNormal() { return save({ alternate: false }); },
    toggle() { return save({ alternate: !state().alternate }); },
    clear() { chosen = null; try { storage?.removeItem(STORAGE); } catch {} return state(); },
    routeApplies(id) { return id === ROUTE && state().active; },
    notice(stopName) { const s = state(); return s.active && (!stopName || stopName === s.closedStop) ? s : null; },\n    replacement(stopName) { const s = state(); if (!s.active || !s.alternate || (stopName && stopName !== s.closedStop)) return null; return { ...s, walkUntil: s.lastConnectionMinute, normalStop: s.closedStop }; },
    shouldResume(minute) { const s = state(); return !s.active || Number(minute) >= s.lastConnectionMinute; },
  };
}
export const HAMPYEONG_MARKET_DAYS = MARKET_DAYS;
export const HAMPYEONG_MARKET_ROUTE = ROUTE;
