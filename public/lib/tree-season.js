// 가로수 철 계산을 소식(public/news/news.js) 같은 번들 밖 모듈도 쓰도록 옮긴 순수 함수. 값은 src/season.js treeSeason, cherryBloom과 같다
// (tests/tree-season-news.mjs가 맞춰 봄). 위도가 남쪽일수록 봄이 약 3일/도 이르고 단풍이 늦다(추정)
const doy = t => { const k = new Date(t + 9 * 36e5); return (k - Date.UTC(k.getUTCFullYear(), 0, 1)) / 864e5 + 1; };
export const BLOOM_DOY = 98, BLOOM_LAT = 3.7; /* 벚꽃 위도 기울기(src/season.js와 같은 값, 평년 개화일 열 곳에 맞춤) */
// 위도 직선에서 벗어난 만큼(일, 이르면 +): 평년 개화일 열 곳의 남은 차(대구 분지 3.8일, 강릉 바닷가 4.7일 이르고 춘천 내륙 1.8일 늦음).
//   경도를 주면 거리 제곱 역수로 섞음(BLOOM_ST, 추정), 안 주면 위도 직선만
export const BLOOM_ST = [[33.25, 126.57, -1.0], [35.1, 129.03, 1.9], [35.88, 128.62, 3.8], [35.17, 126.89, -0.9], [35.82, 127.15, -1.5], [36.37, 127.37, -0.4], [36.64, 127.44, -1.4], [37.75, 128.89, 4.7], [37.9, 127.74, -1.8], [37.57, 126.97, 0]];
export function bloomRes(lat, lon) { if (!Number.isFinite(lat) || !Number.isFinite(lon)) return 0; let w = 0, v = 0; for (const [a, b, r] of BLOOM_ST) { const q = 1 / ((lat - a) ** 2 + ((lon - b) * .82) ** 2 + .05); w += q; v += q * r; } return v / w; }
export function bloomAt(t, lat = 37.5665, lon = NaN) {
  const s = (Number.isFinite(lat) ? Math.max(-6, Math.min(17, (37.5665 - lat) * BLOOM_LAT)) : 0) + bloomRes(lat, lon), x = doy(t) - (BLOOM_DOY - s);
  return x < 0 || x >= 14 ? 0 : x < 4 ? x / 4 : x < 9 ? 1 : (14 - x) / 5;
}
// 단풍 짙기 0~1 (잎 없는 철, 여름은 0)
export function foliageAt(t, lat = 37.5665) {
  const d = Math.floor(doy(t)), s = Number.isFinite(lat) ? Math.max(-6, Math.min(14, Math.round((37.5665 - lat) * 3))) : 0;
  if (d >= 335 + s || d < 288 + s) return 0;
  return Math.min(1, (d - (288 + s)) / 21);
}
// 활엽수 잎이 없는 철인가(서울 12/1~4/4, src/season.js treeSeason의 'bare'와 같은 날짜, 높이 보정은 뺌). 화분, 텃밭 같은 소품용. 확인용 ?season=bare
export function bareAt(t = Date.now(), lat = 37.5665) {
  const q = typeof location < 'u' ? new URLSearchParams(location.search).get('season') : null; if (q) return q === 'bare';
  const d = Math.floor(doy(t)), s = Number.isFinite(lat) ? Math.max(-6, Math.min(14, Math.round((37.5665 - lat) * 3))) : 0;
  return d >= 335 + s || d < 95 - s;
}
// 그날 그 위도 벚꽃 만개(첫날부터 사흘 안) 또는 단풍 절정(짙기 1이 된 날부터 열흘)인가: 'bloom' | 'foliage' | null
export function treePeak(t, lat, lon = NaN) {
  const s0 = (Number.isFinite(lat) ? Math.max(-6, Math.min(17, (37.5665 - lat) * BLOOM_LAT)) : 0) + bloomRes(lat, lon), x = Math.floor(doy(t)) - (BLOOM_DOY - s0);
  if (x >= 4 && x < 7) return 'bloom';
  const d = Math.floor(doy(t)), s = Number.isFinite(lat) ? Math.max(-6, Math.min(14, Math.round((37.5665 - lat) * 3))) : 0;
  return d >= 309 + s && d < 319 + s ? 'foliage' : null;
}
