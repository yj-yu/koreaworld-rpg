export const labels = {
  attraction: '관광지', library: '도서관', village: '농어촌 체험마을', forest: '휴양림', touristinfo: '관광안내소', traditional: '전통시장',
  mountain: '산', island: '섬', waterfall: '폭포', lighthouse: '등대',
  temple: '사찰', museum: '박물관', heritage: '유적', park: '공원',
  bus: '버스 정류장', school: '학교', market: '지역 장터', bookstore: '서점',
  pharmacy: '약국', clinic: '의원',
  rail: '기차역', monument: '국가유산', tree: '보호수',
  board: '읍면 안내판', machinery: '농기계 임대소',
  hamlet: '마을 어귀', mill: '떡방앗간과 정미소 간판', fuel: '주유소 간판',
  fishery: '낚시터 (2017~2020 자료)', restroom: '공중화장실 (2017~2020 자료)'
};

// Optional fifth field indexes an area label. The same place must keep
// its category, provenance and area in discovery, previews and recents.
export function toRow([name, x, z, kind, id], sources, areas) {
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
  return [name, detail.join(', '), 'p', x, z];
}
