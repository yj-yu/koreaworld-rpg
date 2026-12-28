import { schoolPlaces } from '../regional-services/schools.mjs';
import { limit, size, unique } from './select.mjs';

// KOIES public facility locations, data.go.kr 15159184. Use the regional
// directory's coordinate validation and grade-band name deduplication.
// These are map references only, not claims of public entry or operation.
export function schoolRows(source, areas) {
  if (source.url !== 'https://www.data.go.kr/data/15159184/fileData.do' ||
      source.license !== '이용허락범위 제한 없음' ||
      source.fields?.join() !== 'name,lat,lon' || !source.rows?.length) {
    throw Error('Check the KOIES school source and terms');
  }
  const counties = [], cities = [];
  for (const {name, x, z} of schoolPlaces(source.rows)) {
    if (name.length > 26 || !/^[가-힣0-9]+(?:초등학교|중학교|고등학교)(?:[가-힣]+분교장?)?$/.test(name) ||
        /폐교|휴교|폐쇄|이전예정/.test(name)) continue;
    const row = [name, 'school', Math.round(x), Math.round(z)];
    // KOIES 2026-09-20 lists 영광군 대마면 for this point, but the SGIS
    // polygon places it in 고창군. Reconsider if the source moves or the
    // boundary is corrected, never shift the marker to a guessed position.
    const district = areas.names[areas.at(row[2], row[3])];
    if (name === '대마초등학교' && row[2] === -34982 && row[3] === 251170 && district === '전북 고창군') continue;
    if (district?.endsWith('군')) counties.push(row);
    else if (district?.endsWith('시')) cities.push(row);
  }
  return { counties, cities };
}

// Prefer places far from existing destinations. The index includes neighbours
// across sheet boundaries. Append only, preserving all existing label priority.
export function fillSchoolGaps(sheets, baseline, {counties, cities}) {
  const existing = [...sheets.values()].flat();
  const spacing = 1500;
  const grid = new Map();
  const key = (a, b) => a + '_' + b;
  function mark([,,x,z]) {
    const id = key(Math.floor(x / spacing), Math.floor(z / spacing));
    if (!grid.has(id)) grid.set(id, []);
    grid.get(id).push([x,z]);
  }
  function near([,,x,z], radius) {
    const i = Math.floor(x / spacing), j = Math.floor(z / spacing);
    for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
      if (grid.get(key(a,b))?.some(([u,v]) => Math.hypot(x-u,z-v) < radius)) return true;
    }
    return false;
  }
  existing.forEach(mark);
  for (const row of baseline) if (!['city','rail','metro','bus','s','r'].includes(row[1])) mark(row);
  let added = 0;
  // Fill county gaps first, then only large gaps in cities without wards.
  for (const [group, radius] of [[counties, 750], [cities, spacing]]) {
    for (const row of unique([...baseline, ...existing], group)) {
      const [,,x,z] = row;
      const tile = sheets.get(key(Math.floor(x / size), Math.floor(z / size)));
      if (!tile || tile.length >= limit || near(row, radius)) continue;
      // No new requests, and leave dense tiles below the existing high-water mark.
      if (Buffer.byteLength(JSON.stringify([...tile, row])) + 1 > 6656) continue;
      tile.push(row);
      existing.push(row);
      mark(row);
      added++;
    }
  }
  return added;
}
