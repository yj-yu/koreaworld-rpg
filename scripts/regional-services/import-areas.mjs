// Compile the national boundaries once. The snapshot is an offline build
// input only. See docs/REGIONAL-AREAS.md for licensing and refresh details.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync, gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';

const upstream = 'https://raw.githubusercontent.com/vuski/admdongkor/';
const revision = '3bc00489b76696db864bdbea4b19985cdfa8b403';
const file = 'ver20261001/HangJeongDong_ver20261001.geojson';
const digest = '843ece3a0b3429742cd4a1b699cc13987a88b5e5401f382e7fdaaa194ea5e605';
const source = upstream + revision + '/' + file;
const destination = new URL('../../data/places/regional-areas.json.gz', import.meta.url);
const attribution = 'This data is derived from administrative-dong boundaries released by Statistics Korea SGIS (https://sgis.kostat.go.kr) under KOGL Type 1, modified by vuski/admdongkor (https://github.com/vuski/admdongkor), distributed under CC BY 4.0.';

const province = new Map(Object.entries({
  부산광역시: '부산', 대구광역시: '대구', 인천광역시: '인천',
  전남광주통합특별시: '전남광주', 대전광역시: '대전', 울산광역시: '울산',
  세종특별자치시: '세종', 경기도: '경기', 강원특별자치도: '강원',
  충청북도: '충북', 충청남도: '충남', 전북특별자치도: '전북',
  경상북도: '경북', 경상남도: '경남', 제주특별자치도: '제주'
}));

function encodeRing(points) {
  if (!Array.isArray(points) || points.length < 4 ||
      points[0][0] !== points.at(-1)[0] || points[0][1] !== points.at(-1)[1]) {
    throw Error('Open or incomplete administrative polygon');
  }
  const deltas = [];
  let x = 0, y = 0;
  // Microdegrees keep sub-metre precision. Omit the closing point, which
  // would otherwise repeat the first vertex on every island and hole.
  for (let i = 0; i < points.length - 1; i++) {
    const [lon, lat] = points[i];
    if (!Number.isFinite(lon) || !Number.isFinite(lat) ||
        lon < 124 || lon > 132 || lat < 33 || lat > 39) throw Error('Expected Korean WGS84 coordinates');
    const a = Math.round(lon * 1e6), b = Math.round(lat * 1e6);
    if (a !== x || b !== y) deltas.push(a - x, b - y);
    x = a;
    y = b;
  }
  if (deltas.length < 6) throw Error('Administrative ring collapsed after rounding');
  return deltas;
}

export function compactAreas(features) {
  const districts = new Map();
  for (const { properties: p, geometry } of features) {
    if (p.sidonm === '서울특별시') continue;
    const prefix = province.get(p.sidonm);
    if (!prefix || !/^[0-9]{5}$/.test(p.sgg) || !/^[가-힣]+$/.test(p.sggnm)) {
      throw Error('Unexpected administrative metadata');
    }
    const name = p.sggnm === '세종시' ? p.sggnm : prefix + ' ' + p.sggnm.replace(/시(?=.+구$)/, '시 ');
    if (!districts.has(p.sgg)) districts.set(p.sgg, [p.sgg, name, []]);
    const district = districts.get(p.sgg);
    if (name !== district[1]) throw Error('Inconsistent district name for ' + p.sgg);
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] :
      geometry.type === 'MultiPolygon' ? geometry.coordinates : null;
    if (!polygons?.length) throw Error('Missing polygon for ' + p.sgg);
    for (const rings of polygons) {
      if (!rings.length) throw Error('Empty polygon for ' + p.sgg);
      district[2].push(rings.map(encodeRing));
    }
  }
  return [...districts.values()].sort((a, b) => Number(a[0]) - Number(b[0]));
}

async function download() {
  const response = await fetch(source, { signal: AbortSignal.timeout(90000) });
  if (!response.ok) throw Error('Boundary download HTTP ' + response.status);
  return Buffer.from(await response.arrayBuffer());
}

if (import.meta.main) {
  const [path, flag] = process.argv.slice(2);
  if (!path || (flag && flag !== '--check')) {
    throw Error('Expected --download or a GeoJSON path, optionally followed by --check');
  }
  const bytes = path === '--download' ? await download() : readFileSync(path);
  if (createHash('sha256').update(bytes).digest('hex') !== digest) throw Error('Unexpected boundary release');
  const districts = compactAreas(JSON.parse(bytes).features);
  if (districts.length !== 231) throw Error('Incomplete regional district set');
  const text = JSON.stringify({ version: 1, source, digest, attribution, districts });
  // Compression details can vary by zlib release. Verify the decoded data.
  if (flag === '--check') {
    if (gunzipSync(readFileSync(destination)).toString() !== text) throw Error('Stale regional boundaries');
  } else writeFileSync(destination, gzipSync(text, { level: 9 }));
  console.log(districts.length, 'regional districts');
}
