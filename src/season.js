// 활엽 가로수(느티, 은행, 버즘)의 철: 서울 기준 한국 시각 날짜로. 잎 나기 4/5~4/25 연두, 단풍 10/15~11/25 (11/5 무렵 가장 짙음),
// 12/1~4/4 잎 없음. 위도(lat)를 주면 남쪽일수록 봄이 약 3일/도 이르고 단풍,낙엽이 늦어지는 평년 경향을 어림해 반영한다(추정). 소나무는 늘 푸르다.
// 확인용: 주소에 ?season=spring|summer|autumn|bare
// 높이(y, 해발 m)를 주면 높은 곳일수록 봄이 늦고 단풍, 낙엽이 이르다: 100 m에 약 3.3일(Hopkins 생물기후 법칙 400피트 4일, 추정), 50 m 기준, 2 km에서 멈춤
export const ALT_DAYS = .033;
const altS = y => Number.isFinite(y) ? (Math.min(2000, Math.max(50, y)) - 50) * ALT_DAYS : 0;
export function treeSeason(now = Date.now(), lat = 37.5665, y = NaN) {
  const q = typeof location < 'u' ? new URLSearchParams(location.search).get('season') : null;
  if (q === 'spring' || q === 'blossom') return { k: 'spring', a: 0 }; if (q === 'summer') return { k: 'summer', a: 0 }; if (q === 'autumn') return { k: 'autumn', a: 1 }; if (q === 'bare') return { k: 'bare', a: 0 };
  const k = new Date(now + 9 * 36e5), d = Math.floor((k - Date.UTC(k.getUTCFullYear(), 0, 1)) / 864e5) + 1; // 1월 1일 = 1
  const s = (Number.isFinite(lat) ? Math.max(-6, Math.min(14, Math.round((37.5665 - lat) * 3))) : 0) - Math.round(altS(y));
  if (d >= 335 + s || d < 95 - s) return { k: 'bare', a: 0 };
  if (d < 115 - s) return { k: 'spring', a: 0 };
  if (d < 288 + s) return { k: 'summer', a: 0 };
  return { k: 'autumn', a: Math.min(1, (d - (288 + s)) / 21) }; // 10/15(서울 기준)부터 3주에 걸쳐 짙어진다
}
// 철에 맞춘 활엽 수관 색 배율 (수관 꼭짓점 색과 잎 텍스처에 곱한다). 여름은 그대로, 봄은 연두, 단풍은 은행 노랑과 느티 주황 사이 금빛, 겨울은 회갈색 잔가지
const SEASON_TINT = { summer: [1, 1, 1], spring: [1.5, 1.25, .8], autumn: [5.3, 1.25, .52], bare: [1.5, .7, 1.5] };
export const seasonTint = s => { const t = SEASON_TINT[s.k] || SEASON_TINT.summer; if (s.k !== 'autumn') return t; const a = s.a; return t.map(v => 1 + (v - 1) * a); };

// 벚꽃(추정): 왕벚나무는 가로수 가운데 가장 흔한 축이라 활엽 수관의 CHERRY_SHARE를 벚나무로 본다(산림청 가로수 현황 경향, 비율은 추정).
// 서울 평년 개화 4월 8일(기상청 벚꽃 관측 평년), 남쪽일수록 BLOOM_LAT 3.7일/도 이르게: 평년 개화일 열 곳(서귀포 3/24, 부산 3/28, 대구 3/29,
//   광주 3/31, 전주 4/3, 대전 4/4, 강릉 4/4, 청주 4/6, 서울 4/8, 춘천 4/11; 웨더아이 2026 봄꽃 자료)을 서울 기준 위도 직선에 맞춘 값(전엔 3일/도).
// 개화부터 4일에 걸쳐 피고 9일까지 만개, 14일이면 다 진다. 0~1. 확인용 ?season=blossom
export const CHERRY_SHARE = 0.18, BLOOM_DOY = 98, BLOOM_LAT = 3.7;
// (public/lib/tree-season.js와 같은 표) 위도 직선에서 벗어난 만큼(일, 이르면 +): 평년 개화일 열 곳의 남은 차(대구 분지 3.8일, 강릉 바닷가 4.7일 이르고 춘천 내륙 1.8일 늦음).
//   경도를 주면 거리 제곱 역수로 섞음(BLOOM_ST, 추정), 안 주면 위도 직선만
export const BLOOM_ST = [[33.25, 126.57, -1.0], [35.1, 129.03, 1.9], [35.88, 128.62, 3.8], [35.17, 126.89, -0.9], [35.82, 127.15, -1.5], [36.37, 127.37, -0.4], [36.64, 127.44, -1.4], [37.75, 128.89, 4.7], [37.9, 127.74, -1.8], [37.57, 126.97, 0]];
export function bloomRes(lat, lon) { if (!Number.isFinite(lat) || !Number.isFinite(lon)) return 0; let w = 0, v = 0; for (const [a, b, r] of BLOOM_ST) { const q = 1 / ((lat - a) ** 2 + ((lon - b) * .82) ** 2 + .05); w += q; v += q * r; } return v / w; }
export function cherryBloom(now = Date.now(), lat = 37.5665, y = NaN, lon = NaN) {
  const q = typeof location < 'u' ? new URLSearchParams(location.search).get('season') : null;
  if (q === 'blossom') return 1; if (q) return 0;
  const k = new Date(now + 9 * 36e5), d = (k - Date.UTC(k.getUTCFullYear(), 0, 1)) / 864e5 + 1;
  const s = (Number.isFinite(lat) ? Math.max(-6, Math.min(17, (37.5665 - lat) * BLOOM_LAT)) : 0) + bloomRes(lat, lon) - altS(y), x = d - (BLOOM_DOY - s);
  return x < 0 || x >= 14 ? 0 : x < 4 ? x / 4 : x < 9 ? 1 : (14 - x) / 5;
}
