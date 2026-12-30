// Municipal heritage inventory: data/journey/heritage.json, Korea Heritage
// Service. Use fixed outdoor sites only. Exclude portable objects, private
// dwellings and underwater sites. Do not change city stamp completion goals.
import { readFileSync } from 'node:fs';
import { VIEW_DATA } from '../../public/journey/view-data.js';
import { VIEW_TOP } from '../../public/journey/view-top.js';

// Named hills for two municipalities with no eligible heritage entries.
// OpenStreetMap contributors (ODbL 1.0), https://www.openstreetmap.org/copyright
// Overpass natural=peak, December 2026. Node IDs retain the source link.
const hills = {
  '경기 부천시': [10252985035, '원미산', 37.49517, 126.79995],
  '경기 성남시': [10252973545, '종지봉', 37.39882, 127.14315],
};
const excluded = /보살|석불|불상|여래|시왕상|십왕도|고택|수중|마애불|석조|진원지나주역사/;

export function supplementalPhotos(cities, metro, toXZ) {
  const sites = JSON.parse(readFileSync(new URL('../../data/journey/heritage.json', import.meta.url)));
  // The photo-only register stays separate so adding an album target cannot
  // change a city stamp goal. KHS ccbaCpno and catalogue points, WGS84.
  // https://www.khs.go.kr/cha/SearchKindOpenapiList.do?pageUnit=20000&pageIndex=1
  const photos = JSON.parse(readFileSync(new URL('../../data/journey/photo-heritage.json', import.meta.url)));
  const rows = [];
  const used = new Set();
  // Reserve summit destinations as well as city stamps before assigning
  // photo rewards. Yudalsan in Mokpo now has a dedicated summit stamp.
  const occupied = VIEW_DATA.views.map(([, , lat, lon]) => toXZ(lat, lon));
  for (const top of Object.values(VIEW_TOP)) if (top) occupied.push(toXZ(top[0], top[1]));
  for (const c of cities.concat(metro)) {
    for (const [name, , lat, lon] of c.spots) {
      used.add(name);
      occupied.push(toXZ(lat, lon));
    }
  }
  for (const c of cities) {
    if (metro.some(m => m.id === c.id)) continue;
    const candidates = (sites[c.id] || []).slice();
    if (hills[c.id]) candidates.push(hills[c.id]);
    candidates.push(...(photos[c.id] || []));
    // Protected village trees, Korea Forest Service. The stable IDs are
    // independent of CSV line numbers and changes to the display spelling.
    if (c.id === '충남 계룡시') candidates.push(
      ['tree-gyeryong-gwangseok', '계룡 광석리 느티나무', 36.26032, 127.22939],
      ['tree-gyeryong-ibam', '계룡 입암리 느티나무', 36.25216, 127.26844],
    );
    for (const [ref, name, lat, lon] of candidates) {
      const osm = typeof ref === 'number', tree = /^tree-gyeryong-[a-z]+$/.test(ref);
      if (!(osm ? Number.isSafeInteger(ref) : tree || /^\d{13}$/.test(ref)) ||
          !(lat >= 33 && lat <= 39 && lon >= 124 && lon <= 132)) throw Error(c.id + ': ' + ref);
      if (excluded.test(name) || used.has(name)) continue;
      // Keep the full 350 m photo radius disjoint from every existing
      // destination, including municipal locations owned by adjacent counties.
      const [x, z] = toXZ(lat, lon);
      if (occupied.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 800 ** 2)) continue;
      const kind = osm || tree || /^13[56]/.test(ref) ? 'p' : 'l';
      rows.push([c.id, tree ? ref : (osm ? 'o' : 'h') + ref, name, kind, lat, lon]);
      occupied.push([x, z]);
      used.add(name);
    }
  }
  return rows;
}

// Return transient rows so only the projected objects are retained at runtime.
export function scenicSource(cities, metro, toXZ) {
  const rows = supplementalPhotos(cities, metro, toXZ);
  return `// 지방 사진 명소: 국가유산청(h), 산림청 보호수(tree), OpenStreetMap contributors ODbL(o), scripts/journey/scenic-sources.mjs
// [시군, 출처 ID, 이름, 종류, 위도, 경도]
export const regionalPhotoRows = () => ${JSON.stringify(rows)};
`;
}
