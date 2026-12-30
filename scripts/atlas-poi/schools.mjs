import { schoolPlaces } from '../regional-services/schools.mjs';
import { fillGaps } from './gaps.mjs';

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

// Fill county gaps first, then only large gaps in cities without wards.
export function fillSchoolGaps(sheets, baseline, {counties, cities}) {
  return fillGaps(sheets, baseline, [[counties, 750], [cities, 1500]]);
}
