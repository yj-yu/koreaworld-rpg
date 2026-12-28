export const labels = {
  attraction: '관광지', library: '도서관', village: '농어촌 체험마을', forest: '휴양림', touristinfo: '관광안내소', traditional: '전통시장',
  sport: '생활체육시설', civic: '주민문화시설',
  mountain: '산', island: '섬', waterfall: '폭포', lighthouse: '등대',
  temple: '사찰', museum: '박물관', heritage: '유적', park: '공원',
  bus: '버스 정류장', school: '학교', market: '지역 장터', bookstore: '서점',
  pharmacy: '약국', clinic: '의원',
  rail: '기차역', monument: '국가유산', tree: '보호수',
  board: '읍면 안내판', machinery: '농기계 임대소',
  hamlet: '마을 어귀', mill: '떡방앗간과 정미소 간판', fuel: '주유소 간판', grocer: '동네 슈퍼 간판',
  homestay: '민박 간판', garage: '자동차 정비 간판',
  fishery: '낚시터 (2017~2020 자료)', restroom: '공중화장실 (2017~2020 자료)'
};

// The English index stores the romanized Korean name, including the
// building type. Translate a complete type only after a named stem.
const endings = {
  'elementary school': '초등학교', 'primary school': '초등학교',
  'middle school': '중학교', 'high school': '고등학교',
  'art museum': '미술관', museum: '박물관', library: '도서관',
  waterfall: '폭포', lighthouse: '등대', 'bus terminal': '버스터미널',
  'health center': '보건소', 'health centre': '보건소'
};

export function englishLandmark(text, romanize) {
  if (!romanize || text.length > 100 || !/^[a-z0-9][-a-z0-9 ]* [a-z]+$/i.test(text)) return;
  const words = text.toLowerCase().split(/ +/);
  for (let size = Math.min(2, words.length - 1); size > 0; size--) {
    const ending = words.slice(-size).join(' ');
    if (!Object.hasOwn(endings, ending)) continue;
    const stem = words.slice(0, -size).join('').replaceAll('-', '');
    return stem + romanize(endings[ending]);
  }
}

// Optional fifth field indexes an area label. The same place must keep
// its category, provenance and area in discovery, previews and recents.
export function toRow([name, x, z, kind, id, walk], sources, areas) {
  // Some KFS village addresses share a registry coordinate. The KHS
  // natural monuments in the same rendering layer have separate titles.
  const modeled = ['semas', 'busStops', 'kfs', 'townProps', 'villageGates'].includes(sources[kind]);
  const detail = [labels[kind]];
  if (Number.isSafeInteger(id) && id >= 0 && areas != null && Object.hasOwn(areas, id)) {
    const area = areas[id];
    if (typeof area === 'string' && area.length <= 60 && !/[<>\p{Cc}\p{Cf}]/u.test(area) && area.trim()) {
      detail.push(area.trim());
    }
  }
  if (modeled) detail.push('추정 위치');
  // Gate pins stay on the monument. Only walking uses the checked front
  // of the gate, within its three-metre circle, not the shoreline grid.
  if (kind === 'hamlet' && Number.isSafeInteger(id) && id > 0 &&
      Number.isInteger(walk) && walk >= 0 && walk < 49 && walk !== 24) {
    const dx = walk % 7 - 3, dz = Math.floor(walk / 7) - 3;
    if (dx * dx + dz * dz <= 9) return [name, detail.join(', '), 'p', x, z, '', { gate: [dx, dz] }];
  }
  const island = kind === 'island';
  if (island && walk === 0) detail.push('게임 수면 위 위치');
  const offset = island ? walk : walk?.shore;
  if (Array.isArray(offset) && offset.length === 2 && offset.every(Number.isSafeInteger)) {
    const metres = Math.hypot(...offset);
    if (metres > 0 && metres <= (island ? 120 : 50) &&
        (island || (kind !== 'bus' && id > 0 && !((x + offset[0]) % 10) && !((z + offset[1]) % 10)))) {
      detail.push('도보 도착점 약 ' + Math.round(metres) + ' m 이동');
      return [name, detail.join(', '), 'p', x, z, '', { [island ? 'island' : 'shore']: offset.slice() }];
    }
  }
  return [name, detail.join(', '), 'p', x, z];
}
