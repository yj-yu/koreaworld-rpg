import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { xz } from '../lib/korea-cells.mjs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { edgeDistance } from './area-distance.mjs';

const read = path => readFileSync(new URL('../../data/places/' + path, import.meta.url));
const unpack = path => JSON.parse(gunzipSync(read(path), { maxOutputLength: 16 << 20 }));

// The 2026-03-05 Pohang register and 2026-11-11 ministry directory both
// locate this library in Singwang-myeon, but give different street numbers.
// Withhold the crossed pin. Neither address justifies choosing a replacement.
export function rejectedLibrary(rows) {
  const data = unpack('regional-areas.json.gz');
  const labels = unpack('regional-town-parts.json.gz');
  const townAt = boundaryTowns(data, labels);
  const source = JSON.parse(read('portal-regions.json')).groups.library;
  const matches = source.rows.filter(([name]) => name === '신광면/비학산 작은도서관');
  const [name, lat, lon] = matches[0] ?? [];
  if (source.url !== 'https://www.data.go.kr/data/15013109/standard.do' ||
      source.license !== '이용허락범위 제한 없음' || matches.length !== 1 ||
      lat !== 36.006779 || lon !== 129.355179) throw Error('Review the Pohang library source');
  const [x, z] = xz(lon, lat);
  const [u, v] = [Math.round(x), Math.round(z)];
  const actual = townAt(x, z);
  if (actual !== '경북|포항시 남구|상대동' || actual !== townAt(u, v)) throw Error('Review Pohang boundaries');
  const [code,, polygons] = data.districts.find(([, area]) => area === '경북 포항시 북구');
  let offset = 0, expected;
  for (const [town, count] of labels.parts[code]) {
    if (town === '신광면') {
      if (expected) throw Error('Ambiguous township');
      expected = polygons.slice(offset, offset + count);
    }
    offset += count;
  }
  if (!expected) throw Error('Missing township');
  const gap = edgeDistance(x, z, expected);
  const found = rows.filter(r => r[0] === name && r[1] === u && r[2] === v && r[3] === 'library');
  if (!Number.isFinite(gap) || gap <= 2000 || found.length !== 1) throw Error('Review Singwang library');
  return found[0];
}
