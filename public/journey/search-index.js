// / 검색(src/search/index.js)에 지방 여행 발견을 넣는 행: 도시 도장 발견 지점, 맛 지도, 사진 명소, KTX,SRT 역 (Vite 번들 밖, 검색을 처음 열 때 받음)
// 행 = [이름, 부제, 종류(검색 탭: l 명소, s 역, p 산,바다,공원), x, z]. 같은 이름이 여기서 겹치면(도시 도장 역 = 철도 역) 한 행에 부제를 합침.
// 지도 장소와 이름이 같으면 검색 쪽(pushDb)이 먼저 들어온 것만 둠
// 부제에 '도장', '맛 지도', '사진 명소', 노선 이름을 넣어 그 말로도 찾게 함(검색은 이름 + 부제로 맞춤)
import { CITY_DATA } from './city-data.js';
import { FOOD_DATA } from './food-data.js';
import { PHOTO_DATA } from './photo-data.js';
import { RAIL_DATA } from './rail-data.js';

const CAT = { s: 's', r: 's', p: 'p', l: 'l', a: 'l', m: 'l', f: 'l', v: 'p', h: 'p', c: 'p' };

export function journeyRows(toXZ) {
  const rows = new Map(), name = new Map(CITY_DATA.cities.map(c => [c.id, c.name]));
  const row = (n, s, kind, la, lo) => { const r = rows.get(n); if (r) r[1] += ', ' + s; else rows.set(n, [n, s, CAT[kind] || 'l', ...toXZ(la, lo)]); };
  for (const p of PHOTO_DATA.cities) for (const [n, k, la, lo] of p.spots) row(n, `${name.get(p.id) || p.id} 📸 사진 명소`, k, la, lo);
  for (const f of FOOD_DATA.cities) for (const [n, k, la, lo] of f.spots) row(n, `${name.get(f.id) || f.id} 🍜 맛 지도`, k, la, lo);
  for (const c of CITY_DATA.cities) for (const [n, k, la, lo] of c.spots) row(n, `${c.name} 🎫 도시 도장`, k, la, lo);
  const lines = RAIL_DATA.stations.map(() => []);
  for (const [, ln, st] of RAIL_DATA.lines) for (const i of st) if (!lines[i].includes(ln)) lines[i].push(ln);
  RAIL_DATA.stations.forEach(([n, la, lo], i) => row(/역$/.test(n) ? n : n + '역', `🚄 ${lines[i].join(', ')}`, 's', la, lo));
  return [...rows.values()];
}
