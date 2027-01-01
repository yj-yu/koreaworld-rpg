// '오늘의 도시' 카드 (DOM 없음, node 테스트 가능): 지금 있는 지방 도시(서울이면 가장 가까운 도시)의 오늘 날짜, 날씨와 계절, 해돋이,해넘이(계산),
// 장날(오늘 또는 다음), 축제(지금 또는 다음, 추정), 오늘 밤 야시장, 오늘의 맛. 값은 모두 다른 놀이의 데이터,계산에서 받음(s).
// 문장마다 한 줄(<span> 하나), 칸에는 숫자나 이름만, 문장 안에 ', ' 없음(번역기가 쉼표 조각을 먼저 맞추지 않게).
import { WEATHER_LINE, SEASON_LINE, seasonOf } from './radio-core.js';

export const DOWS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
export const NEXT_MARKET_DAYS = 10, NEXT_FEST_DAYS = 120;
export const kstYMD = (now = Date.now()) => { const d = new Date(now + 9 * 36e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay() }; };

// s: { m, d, dow, weather, month, sun: { rise, set } | null, markets: [이름], nextMarket: { m, d, name } | null, fest: 이름 | null,
//      nextFest: { m, d, name } | null, nearFest: { name, km } | null(도시 밖 축제가 가까이에서 지금), night: { name, from, to } | null, dish: 이름 | null }
export function todayLines(s) {
  const L = [], add = (icon, text) => text && L.push({ icon, text });
  add('📅', `오늘은 ${s.m}월 ${s.d}일 ${DOWS[s.dow]}이에요`);
  add('🌤️', WEATHER_LINE[s.weather] || '');
  add('🍂', SEASON_LINE[seasonOf(s.month)]);
  if (s.sun) add('🌅', `해돋이 ${s.sun.rise} 해넘이 ${s.sun.set} (오늘 계산)`);
  if (s.markets?.length === 1) add('🧺', `오늘 ${s.markets[0]} 장날이에요 (추정)`);
  else if (s.markets?.length > 1) add('🧺', `오늘 ${s.markets[0]} 등 ${s.markets.length}곳 장날이에요 (추정)`);
  else if (s.nextMarket) add('🧺', `오늘은 장이 안 서요. 다음 장날은 ${s.nextMarket.m}월 ${s.nextMarket.d}일 ${s.nextMarket.name}이에요 (추정)`);
  if (s.fest) add('🎉', `지금 ${s.fest} 기간이에요 (추정)`);
  else {
    // 도시 밖 축제 자리(화천,태백,함평 같은 곳)가 도시 중심 45 km(NEAR_FEST_M) 안이면 '가까운 곳' 한 줄
    if (s.nearFest) add('🎉', `가까운 곳에서 ${s.nearFest.name} 기간이에요 (약 ${s.nearFest.km}km 추정)`);
    if (s.nextFest) add('🎉', `다음 축제는 ${s.nextFest.name}이고 ${s.nextFest.m}월 ${s.nextFest.d}일쯤 시작해요 (추정)`);
  }
  if (s.night) add('🏮', `오늘 밤 ${s.night.name}이 열려요 (${s.night.from}~${s.night.to})`);
  if (s.dish) add('😋', `오늘의 맛: ${s.dish}`);
  return L;
}
