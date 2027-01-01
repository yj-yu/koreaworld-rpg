import { readFileSync } from 'node:fs';
import { xz } from '../lib/korea-cells.mjs';

const source = file => JSON.parse(readFileSync(new URL('../../data/places/' + file, import.meta.url)));
const point = (lon, lat) => xz(lon, lat).map(Math.round);
const name = '보석사';

function single(rows, test) {
  const found = rows.filter(test);
  if (found.length !== 1) throw Error('Review Boseoksa source or duplicate');
  return found[0];
}

// Geumsan lists the temple at 30, Boseoksa 1-gil, Nam-myeon. The tourism
// register supplies a site reference point, not a gate or a route origin.
// Match the original ID before changing the derived pin. Leave unrelated
// namesakes and both upstream snapshots untouched.
export function reviewBoseoksa(groups, areas) {
  const wiki = source('wikidata-culture.json');
  const portal = source('portal-attractions.json');
  const [, title, lon, lat, type] = single(wiki.items, row => row[0] === 'Q12598374');
  const [, north, east] = single(portal.rows, row => row[0] === name);
  if (title !== name || type !== 'Q5393308' || lon !== 127.456111 || lat !== 36.130278 ||
      portal.url !== 'https://www.data.go.kr/data/15021141/standard.do' ||
      portal.license !== '이용허락범위 제한 없음' || north !== 36.054757 || east !== 127.475397) {
    throw Error('Review Boseoksa coordinates');
  }

  function pin(kind, [x, z]) {
    const row = single(groups.get(kind), r => r[0] === name && r[1] === x && r[2] === z);
    if (row[3] !== kind || row[4] !== areas.at(x, z) || areas.names[row[4]] !== '충남 금산군') {
      throw Error('Review Boseoksa district');
    }
    return row;
  }
  const temple = pin('temple', point(lon, lat));
  const other = pin('attraction', point(east, north));
  if (groups.get('temple').some(r => r[1] === other[1] && r[2] === other[2])) {
    throw Error('Occupied Boseoksa coordinate');
  }
  temple[1] = other[1];
  temple[2] = other[2];
  return other;
}
