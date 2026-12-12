// 활엽 가로수(느티, 은행, 버즘)의 철: 서울 기준 한국 시각 날짜로. 잎 나기 4/5~4/25 연두, 단풍 10/15~11/25 (11/5 무렵 가장 짙음),
// 12/1~4/4 잎 없음. 기상청 단풍, 개화 관측의 서울 평년 시기를 어림한 추정이며 해마다 열흘쯤 앞뒤로 다르다. 소나무는 늘 푸르다.
// 확인용: 주소에 ?season=spring|summer|autumn|bare
export function treeSeason(now = Date.now()) {
  const q = typeof location < 'u' ? new URLSearchParams(location.search).get('season') : null;
  if (q === 'spring') return { k: 'spring', a: 0 }; if (q === 'summer') return { k: 'summer', a: 0 }; if (q === 'autumn') return { k: 'autumn', a: 1 }; if (q === 'bare') return { k: 'bare', a: 0 };
  const k = new Date(now + 9 * 36e5), d = Math.floor((k - Date.UTC(k.getUTCFullYear(), 0, 1)) / 864e5) + 1; // 1월 1일 = 1
  if (d >= 335 || d < 95) return { k: 'bare', a: 0 };
  if (d < 115) return { k: 'spring', a: 0 };
  if (d < 288) return { k: 'summer', a: 0 };
  return { k: 'autumn', a: Math.min(1, (d - 288) / 21) }; // 10/15부터 3주에 걸쳐 짙어진다
}
// 철에 맞춘 활엽 수관 색 배율 (수관 꼭짓점 색과 잎 텍스처에 곱한다). 여름은 그대로, 봄은 연두, 단풍은 은행 노랑과 느티 주황 사이 금빛, 겨울은 회갈색 잔가지
const SEASON_TINT = { summer: [1, 1, 1], spring: [1.5, 1.25, .8], autumn: [5.3, 1.25, .52], bare: [1.5, .7, 1.5] };
export const seasonTint = s => { const t = SEASON_TINT[s.k] || SEASON_TINT.summer; if (s.k !== 'autumn') return t; const a = s.a; return t.map(v => 1 + (v - 1) * a); };

// 낮(시간대 noon, 12:30~17시)의 해 높이: 서울(북위 37.57도) 오후 두 시 무렵(시간각 22도)의 실제 태양 고도. 춘분, 추분 약 47도(예전 고정값 44도와 비슷),
// 하지 약 66도, 동지 약 26도. ?season= 확인용이면 그 철의 대표 날짜(봄 4/15, 여름 6/21, 단풍 10/30, 겨울 12/21)로 계산한다.
export function noonSunElevation(now = Date.now()) {
  const q = typeof location < 'u' ? new URLSearchParams(location.search).get('season') : null;
  const k = new Date(now + 9 * 36e5), doy = { spring: 105, summer: 172, autumn: 303, bare: 355 }[q] ?? Math.floor((k - Date.UTC(k.getUTCFullYear(), 0, 1)) / 864e5) + 1;
  const r = Math.PI / 180, dec = 23.44 * Math.sin(2 * Math.PI * (doy - 81) / 365) * r, lat = 37.57 * r, H = 22 * r;
  return Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H)) / r;
}
