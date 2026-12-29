import { readFileSync } from 'node:fs';
import { readCsv } from '../heritage-kr/csv.mjs';
import { meters, project } from './heritage-geo.mjs';

const root = new URL('../../', import.meta.url);
// Bundle names, coordinates and the public register reference only.
// No owner records, descriptions or images are derived from the catalogue.
const fixedSite = /사찰|농다리|계곡|[가-힣]+각$|마을$|석문$|석탑과석등|석련대|일원|향교|성터|성지|교량|사적비|고분|죽서루|정자|사당|비각|사지|돌담|담장|석탑|성당|우물|서원|산성|동헌|봉수대|지석묘|석등|등대|나무|정원|마애|폭포|정려|석불|당간지주|대웅전|산림|화석|유적|석빙고|마을|용암|수림|읍성|전적지|당산|면사무소|[정루림대교숲]$/;
// Individually identified buildings and monuments with names that do not
// indicate a site type reliably enough for a broad suffix match.
const namedSites = new Set([
  '태백산석장승', '구 태백등기소', '통영 세병관', '통영 충렬사',
  '구 목포 일본영사관', '구 호남은행 목포지점', '모원재', '염선재',
]);
const exclude = /홍서대|주택|생가|가옥|개인|소장품|주거지|고택|군사|민통|출입|번식지|서식지|해저|수중|유물|사리장엄|교도소|기록물|보호구역|문집|영정$|초상화|목판|교서/;
const validProvince = new Map([
  ['강원', 'Gangwon'], ['경남', 'Gyeongnam'], ['경북', 'Gyeongbuk'],
  ['전남', 'Jeonnam'], ['전북', 'Jeonbuk'], ['충남', 'Chungnam'],
  ['충북', 'Chungbuk'], ['제주', 'Jeju'],
]);

export function title(value, english = false) {
  if (typeof value !== 'string' || !value || value.length > 90 ||
      value !== value.trim() || /[<>\x00-\x1f\u00b7\u2013\u2014]/.test(value) ||
      (english ? !/^[a-zA-Z0-9 ,.'()-]+$/.test(value) : !/[가-힣]/.test(value))) {
    throw Error('Invalid display label: ' + value);
  }
  return value;
}

export function areaEnglish(area, city) {
  const region = validProvince.get(area.split(' ')[0]);
  if (!region) throw Error('Unexpected province ' + area);
  return title(city, true) + ', ' + region;
}

export function indexSites(rows) {
  const byRef = new Map();
  for (const row of rows) {
    const key = [row.kind_code, row.province_code, row.number].join('-');
    // Historic administrative code changes can leave repeated keys.
    // Disambiguate with the full area and original Korean label.
    if (!byRef.has(key)) byRef.set(key, []);
    byRef.get(key).push(row);
  }
  return byRef;
}

export function areaNames(units) {
  const regions = new Map();
  for (const unit of units) {
    const province = unit.short.slice(0, 2);
    if (!validProvince.has(province) || !/[시군]$/.test(unit.name)) continue;
    const key = province + ' ' + unit.name;
    if (regions.has(key)) throw Error('Duplicate area ' + key);
    regions.set(key, { lat: unit.lat, lon: unit.lon });
  }
  return regions;
}

export function loadSources() {
  const csv = new URL('data/heritage/khs-sites.csv', root);
  const government = new URL('public/data/gov/korea-gov.json', root);
  return {
    byRef: indexSites(readCsv(csv)),
    areas: areaNames(JSON.parse(readFileSync(government)).units),
  };
}

export function resolveStop(sources, area, [ref, name, en]) {
  if (!/^\d{2}-\d{2}-\d{13}$/.test(ref)) throw Error('Invalid register reference ' + ref);
  const matches = (sources.byRef.get(ref) || []).filter(row =>
    row.name === name && row.province.slice(0, 2) + ' ' + row.county === area);
  if (matches.length !== 1) throw Error('Ambiguous or missing site ' + area + ' ' + ref + ' ' + name);
  const row = matches[0];
  title(name);
  title(en, true);
  if ((!fixedSite.test(name) && !namedSites.has(name)) || exclude.test(name)) throw Error('Unexpected site type ' + name);
  const centre = sources.areas.get(area);
  if (!centre || !Number.isFinite(centre.lat + centre.lon)) throw Error('Unknown area ' + area);
  const position = project(Number(row.lat), Number(row.lon));
  // Heuksando is far offshore from the Sinan mainland reference point.
  // Restrict that exception to the selected island, never the county as a whole.
  const island = area === '전남 신안군' && position.lat >= 34.63 && position.lat < 34.71 &&
    position.lon > 125.39 && position.lon < 125.46;
  if (!island && meters(centre, position) > 32500) throw Error('Check municipality offset: ' + name);
  return { ...position, ref, name, en };
}
