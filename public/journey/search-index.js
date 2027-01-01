// / 검색(src/search/index.js)에 지방 여행 발견을 넣는 행: 도시 도장 발견 지점, 맛 지도, 사진 명소, KTX,SRT 역 (Vite 번들 밖, 검색을 처음 열 때 받음)
// 행 = [이름, 부제, 종류(검색 탭: l 명소, s 역, p 산,바다,공원), x, z]. 가까운 동명 지점만 한 행에 부제를 합침.
// 검색 결과의 거리 기준(public/app-ext/search.js appendUnique)과 같게 400 m 밖의 동명 장소는 따로 둠.
// 부제에 '도장', '맛 지도', '사진 명소', 노선 이름을 넣어 그 말로도 찾게 함(검색은 이름 + 부제로 맞춤)
import { CITY_DATA } from './city-data.js';
import { FOOD_DATA, regionalMeals, tourMeals } from './food-data.js';
import { PHOTO_DATA } from './photo-data.js';
import { RAIL_DATA } from './rail-data.js';
import { eachRailPoint } from './rail-points.js';

const CAT = { s: 's', r: 's', p: 'p', l: 'l', a: 'l', m: 'l', f: 'l', v: 'p', h: 'p', c: 'p' };

export function journeyRows(toXZ) {
  const rows = new Map();
  function row(n, subtitle, kind, la, lo) {
    const [x, z] = toXZ(la, lo);
    // Keep the first source's pin when the same stop grants multiple stamps.
    // Only actual namesakes need a second key. Never add a suffix to a label
    // shown to players or let another county's subtitle leak into the first.
    let key = n;
    for (let i = 1; rows.has(key); i++) {
      const pin = rows.get(key);
      if (Math.hypot(pin[3] - x, pin[4] - z) < 400) {
        pin[1] += ', ' + subtitle;
        return;
      }
      key = n + '\0' + i;
    }
    rows.set(key, [n, subtitle, CAT[kind] || 'l', x, z]);
  }
  function group(spots, subtitle) {
    for (const [n, kind, lat, lon] of spots) row(n, subtitle, kind, lat, lon);
  }
  for (const p of PHOTO_DATA.cities) group(p.spots, p.id + ' 📸 사진 명소');
  for (const f of FOOD_DATA.cities) group(f.spots, f.id + ' 🍜 맛 지도');
  for (const c of CITY_DATA.cities) group(c.spots, c.id + ' 🎫 도시 도장');
  // These names are game dishes, not a restaurant listing. Use the dish as
  // the search title for exact and translated matches. The market address
  // is the same point used by on-foot tasting, even outside city circles.
  for (const [city, market, lat, lon, dish] of tourMeals(regionalMeals())) {
    row(dish, market + ', ' + city + ', 맛보기', 'm', lat, lon);
  }
  const lines = RAIL_DATA.stations.map(() => []);
  for (const [, ln, st] of RAIL_DATA.lines) for (const i of st) if (!lines[i].includes(ln)) lines[i].push(ln);
  eachRailPoint(RAIL_DATA, (n, la, lo, i) => {
    const label = /역$/.test(n) ? n : n + '역';
    const r = rows.get(label), subtitle = `🚄 ${lines[i].join(', ')}`;
    if (!r) return row(label, subtitle, 's', la, lo);
    const [x, z] = toXZ(la, lo);
    // A heritage listing such as Neungju Station can also be a live
    // station. Rail search needs the platform position and station tab.
    if (Math.hypot(x - r[3], z - r[4]) < 200) {
      r[1] += ', ' + subtitle;
      r[2] = 's'; r[3] = x; r[4] = z;
    } else {
      // Same label in a different area: keep both search destinations.
      rows.set(i, [label, subtitle, 's', x, z]);
    }
  });
  return [...rows.values()];
}
