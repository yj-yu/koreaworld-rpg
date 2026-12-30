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
    if (!Object.prototype.hasOwnProperty.call(endings, ending)) continue;
    const stem = words.slice(0, -size).join('').replaceAll('-', '');
    return stem + romanize(endings[ending]);
  }
}

// The same ending appears in names of stops, schools and shops. Only
// accept a translated facility when the indexed kind and full name agree.
const facilities = {
  pharmacy: ['pharmacy', '약국'],
  clinic: ['clinic', '의원'],
  'dental clinic': ['clinic', '치과의원'],
  'korean medicine clinic': ['clinic', '한의원'],
  bookstore: ['bookstore', '서점'],
  'gas station': ['fuel', '주유소'],
  'petrol station': ['fuel', '주유소'],
  'rice cake mill': ['mill', '떡방앗간'],
  'farm machinery rental': ['machinery', '농기계임대소'],
  village: ['village', '마을'],
  homestay: ['homestay', '민박'],
  'grocery store': ['grocer', '슈퍼'],
  'fishing spot': ['fishery', '낚시터'],
  'public restroom': ['restroom', '공중화장실'],
  'public toilet': ['restroom', '공중화장실'],
  'auto repair shop': ['garage', '자동차공업사'],
  park: ['park', '공원'],
  'neighborhood park': ['park', '근린공원'],
  'childrens park': ['park', '어린이공원'],
  'pocket park': ['park', '소공원'],
  'sports park': ['park', '체육공원'],
  'waterfront park': ['park', '수변공원'],
  'history park': ['park', '역사공원'],
  'culture park': ['park', '문화공원'],
  'tourist information center': ['touristinfo', '관광안내소'],
  'tourist information office': ['touristinfo', '관광안내센터'],
  'recreational forest': ['forest', '자연휴양림'],
  'traditional market': ['traditional', '전통시장'],
  market: ['traditional', '시장'],
  gymnasium: ['sport', '체육관'],
  'sports ground': ['sport', '운동장'],
  'sports center': ['sport', '체육센터'],
  'public sports center': ['sport', '국민체육센터'],
  'tennis court': ['sport', '테니스장'],
  'gateball court': ['sport', '게이트볼장'],
  'swimming pool': ['sport', '수영장'],
  'park golf course': ['sport', '파크골프장'],
  'soccer field': ['sport', '축구장'],
  'baseball field': ['sport', '야구장'],
  'administrative welfare center': ['civic', '행정복지센터'],
  'cultural hall': ['civic', '문화회관'],
  'cultural center': ['civic', '문화센터'],
  station: ['rail', '역'],
  'village hall': ['civic', '마을회관'],
  'welfare center': ['civic', '복지관']
};

export function englishFacility(text, romanize) {
  if (!romanize || text.length > 100) return;
  const raw = text.toLowerCase().replace(/ +/g, ' ');
  const value = raw.endsWith(' station') ? raw : raw.replace(/children['’]s park$/, 'childrens park')
    .replace(/neighbourhood park$/, 'neighborhood park').replace(/ centre$/, ' center')
    .replace(/\b(?:natural )?recreation forest$/, 'recreational forest')
    .replace(/\bcommunity service center$/, 'administrative welfare center');
  if (!/^[a-z0-9][-a-z0-9 ]* [a-z]+$/.test(value) || Object.prototype.hasOwnProperty.call(facilities, value)) return;
  const words = value.split(' ');
  for (let size = Math.min(3, words.length - 1); size > 0; size--) {
    const ending = words.slice(-size).join(' ');
    if (!Object.prototype.hasOwnProperty.call(facilities, ending)) continue;
    const stem = words.slice(0, -size).join('').replaceAll('-', '');
    if (stem.length < 3 || !/[a-z]/.test(stem)) return;
    const [kind, suffix] = facilities[ending];
    // Longer facility endings win first. Never reinterpret another service as a train stop.
    if (kind === 'rail' && ' gas petrol fuel charging police fire bus subway metro train railway rail power station '.includes(' ' + words[words.length - 2] + ' ')) return;
    return { kind, suffix, name: stem + romanize(suffix) };
  }
}

// Optional fifth field indexes an area label. The same place must keep
// its category, provenance and area in discovery, previews and recents.
export function toRow([name, x, z, kind, id, walk], sources, areas) {
  // Some KFS village addresses share a registry coordinate. The KHS
  // natural monuments in the same rendering layer have separate titles.
  const modeled = ['semas', 'busStops', 'kfs', 'townProps', 'villageGates'].includes(sources[kind]);
  const detail = [labels[kind]];
  if (Number.isSafeInteger(id) && id >= 0 && areas != null && Object.prototype.hasOwnProperty.call(areas, id)) {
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
