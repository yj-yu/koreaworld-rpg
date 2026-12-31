import { readFileSync } from 'node:fs';
import { xz } from '../lib/korea-cells.mjs';

const read = file => JSON.parse(readFileSync(new URL('../../data/places/' + file, import.meta.url)));

// Keep both source archives. Require the exact reviewed name, source
// position, and district before correcting the game destination.
const review = [
  ['Q18016003', '익산보석박물관', 127.615, 35.5931, '경남 함양군',
    '익산 보석박물관', 35.990614, 127.102548, '전북 익산시'],
  ['Q18015972', '고창고인돌박물관', 126.6153976, 35.4415639, '전북 고창군',
    '고창고인돌박물관', 35.441698, 126.652497, '전북 고창군'],
  ['Q18013181', '감귤박물관', 126.578055555, 33.257527777, '제주 서귀포시',
    '감귤박물관', 33.271593, 126.607428, '제주 서귀포시'],
];

function one(rows, match) {
  const found = rows.filter(match);
  if (found.length !== 1) throw Error('Review museum location evidence');
  return found[0];
}

export function reviewMuseums(groups, areas) {
  const raw = read('wikidata-culture.json');
  const { museum } = read('portal-leisure.json').groups;
  if (raw.license !== 'CC0' || museum.license !== '이용허락범위 제한 없음' ||
      museum.url !== 'https://www.data.go.kr/data/15017323/standard.do') throw Error('Review museum source');
  const pins = groups.get('museum');
  function pin(kind, name, x, z, district) {
    return one(groups.get(kind), row => row[0] === name && row[1] === x && row[2] === z &&
      row[3] === kind && areas.names[row[4]] === district);
  }
  let duplicate;
  for (const [id,label,lng,lat,oldArea,name,y,x,district] of review) {
    one(raw.items, r => r[0] === id && r[1] === label && r[2] === lng && r[3] === lat && r[4] === 'Q33506');
    one(museum.rows, r => r[0] === name && r[1] === y && r[2] === x);
    const old = pin('museum', label, ...xz(lng, lat).map(Math.round), oldArea);
    const [east, south] = xz(x, y).map(Math.round);
    if (areas.names[areas.at(east, south)] !== district) throw Error('Unexpected museum district');
    if (id === 'Q18016003') {
      pin('museum', name, east, south, district);
      duplicate = old;
      continue;
    }
    if (pins.some(row => row[1] === east && row[2] === south)) throw Error('Occupied museum coordinate');
    if (id === 'Q18015972') {
      pin('touristinfo', '고인돌박물관 관광안내소', east, south, district);
    } else {
      // Both categories remain selectable. Hide only the secondary
      // listing in an unqualified name search.
      const other = pin('attraction', name, east, south, district);
      if (other.length !== 5) throw Error('Unexpected destination metadata');
      other.push({ alsoMuseum: true });
    }
    old[1] = east;
    old[2] = south;
  }
  return duplicate;
}
