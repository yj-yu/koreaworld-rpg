import { readFileSync } from 'node:fs';

const read = f => JSON.parse(readFileSync(new URL('../../' + f, import.meta.url)));

// The portal includes school reading rooms, apartment collections and
// automated kiosks. A suffix alone is not enough for a comparable library.
// Use administrative names only as spelling evidence after polygon lookup.
export function localNames(table) {
  if (table?.v !== 1 || !Array.isArray(table.names) || !Array.isArray(table.sido)) {
    throw Error('Missing local place names');
  }
  const labels = new Map();
  for (const key of table.names) {
    const [index, city, town] = key.split('|');
    const province = table.sido[Number(index)];
    if (!city || !town || !province) throw Error('Invalid local place name');
    const short = province === '전남' || province === '광주' ? '전남광주' : province;
    const id = short + ' ' + city;
    if (!labels.has(id)) labels.set(id, new Set());
    if (/[읍면동]$/.test(town)) labels.get(id).add(town.slice(0, -1));
  }
  return labels;
}

export function libraryName(name, district, labels) {
  if (!name.endsWith('도서관') ||
      /작은|마을|문고|미니|이동식|스마트|장난감|교회|성당|학교|대학|유치원|어린이집|병원|아파트|단지|복지|LH/.test(name)) return false;
  if (/시립|군립|구립|도립|국립|공공|교육청|교육지원청|교육도서관/.test(name)) return true;
  const place = name.replace(/(?:어린이|중앙)?도서관$/, '');
  const city = district.split(' ')[1];
  return place.length >= 2 && (place === city || place === city.slice(0, -1) || labels.get(district)?.has(place));
}

export function readDirectories() {
  const schools = read('data/places/koies-schools.json');
  const portal = read('data/places/portal-regions.json'), libraries = portal.groups?.library;
  if (schools.url !== 'https://www.data.go.kr/data/15159184/fileData.do' ||
      libraries?.url !== 'https://www.data.go.kr/data/15013109/standard.do' ||
      schools.fields?.join(',') !== 'name,lat,lon' || portal.fields?.join(',') !== 'name,lat,lon' ||
      portal.version !== 1 || !schools.rows?.length || !libraries.rows?.length) {
    throw Error('Unexpected national school or library directory');
  }
  return { school: schools.rows, library: libraries.rows, labels: localNames(read('public/data/kr-dong-points.json')) };
}
