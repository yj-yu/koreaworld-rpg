// node scripts/journey/rail-audit.mjs [stations.json aliases.json]
// Optional WDQS exports use the two queries from import-rail-stations.mjs.
// Errors are offline regression failures. Warnings need manual review,
// particularly at city borders and in underground or Seoul corridors.
import { readFileSync } from 'node:fs';
import { RAIL_DATA } from '../../public/journey/rail-data.js';
import { createRailCore } from '../../public/journey/rail-core.js';
import { stationUpdates, extraStops } from '../lib/rail-services.mjs';
import { regionalStops } from '../lib/rail-stations-regional.mjs';
import { inspectGround } from './rail-ground.mjs';
import { provinces } from './rail-provinces.mjs';

const read = file => JSON.parse(readFileSync(file));
const O = read(new URL('../../public/chunks/manifest.json', import.meta.url)).origin;
const project = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];
const { stations, lines } = createRailCore(RAIL_DATA, project, {});
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const errors = [], review = [];
const rows = [...regionalStops, ...extraStops, ...stationUpdates];
const sources = new Map(rows.map(row => [row[0], row]));
if (sources.size !== rows.length || new Set(rows.map(r => r[3])).size !== rows.length) {
  errors.push('Duplicate station alias or entity');
}
const raw = process.argv.slice(2).flatMap(f => read(f).results.bindings);
for (const [name, lat, lon, id] of rows) {
  const station = stations.find(s => s.name === name);
  const [x, z] = project(lat, lon);
  if (!station || distance(station, { x, z }) > 1) errors.push(name + ': stale bake');
  if (!raw.length) continue;
  const expected = name.split('(')[0].replace(/역$/, '') + '역';
  const matches = raw.some(row => {
    if (!row.station.value.endsWith('/' + id) || row.name.value.split(' ')[0] !== expected) return false;
    const [lo, la] = row.coord.value.slice(6, -1).split(' ').map(Number);
    const [rx, rz] = project(la, lo);
    return Math.hypot(x - rx, z - rz) < 2;
  });
  if (!matches) errors.push(name + ': review name or coordinate of ' + id);
}

// Coarse province screen, not point-in-polygon. A municipality centre in
// the expected province should be nearby even if another province is closer.
const units = read(new URL('../../public/data/gov/korea-gov.json', import.meta.url)).units.map(u => {
  const [x, z] = project(u.lat, u.lon);
  const province = u.short === '전남광주' ? (u.name.endsWith('구') ? '광주' : '전남') : u.short;
  return { x, z, province };
});
for (const s of stations) {
  const province = provinces.get(s.name);
  const near = Math.min(...units.filter(u => u.province === province).map(u => distance(s, u)));
  if (!province || near > 45000) errors.push(s.name + ': check province ' + province);
  for (const other of stations) if (s.i < other.i && distance(s, other) < 500) {
    errors.push(s.name + ': overlapping stamps with ' + other.name);
  }
}
// Check long branch points independently of station IDs and the bake order.
// The east coast changes direction in the two operator route lists.
const checkpoints = {
  'ktx-coast': ['강릉', '삼척', '울진', '포항', '태화강', '부전'],
  'ktx-jungbunaeryuk': ['판교', '부발', '충주', '연풍', '문경'],
  seohae: ['서화성', '안중', '합덕', '홍성'],
  chungbuk: ['대전역', '오송', '증평', '충주', '제천'],
  gyeongbuk: ['김천', '상주', '점촌', '예천', '영주'],
  yeongdong: ['강릉', '동해', '철암', '분천', '영주'],
  taebaek: ['제천', '영월', '태백', '도계', '동해'],
  janghang: ['천안', '예산역', '홍성', '대천', '장항', '군산', '익산'],
  'gyeongjeon-east': ['부전', '삼랑진', '창원', '진주', '하동', '순천'],
  'gyeongjeon-west': ['순천', '벌교', '보성', '화순', '광주송정역'],
  gyeongbu: ['천안', '대전역', '김천', '구미', '동대구역', '밀양', '부산역'],
  honam: ['서대전', '논산', '익산', '광주송정역', '목포'],
  jeolla: ['익산', '전주', '남원', '순천', '여수엑스포'],
  donghae: ['부전', '태화강', '포항', '영덕', '울진', '삼척', '강릉'],
};
for (const [id, order] of Object.entries(checkpoints)) {
  const path = lines.find(route => route.id === id)?.st || [];
  const actual = path.map(s => s.name).filter(name => order.includes(name));
  if (actual.join('/') !== order.join('/')) errors.push(id + ': wrong corridor order');
}
for (const route of lines) {
  const st = route.st;
  for (let i = 1; i < st.length; i++) {
    const a = st[i - 1], b = st[i], c = st[i + 1];
    const gap = distance(a, b);
    if (gap > 90000) review.push(route.id + ': long segment ' + a.name + ' to ' + b.name);
    if (c && (gap + distance(b, c)) > 1.9 * distance(a, c)) {
      review.push(route.id + ': possible reversal ' + [a.name, b.name, c.name].join(' / '));
    }
  }
}
const points = inspectGround(stations);
for (const p of points) {
  if (p.water !== false) errors.push(p.name + ': water or missing land tile');
  const updated = stationUpdates.some(r => r[0] === p.name);
  if (updated && p.track > 50) errors.push(p.name + ': relocated point away from track');
  if (p.track > 150) {
    const priority = sources.has(p.name) && p.bus > 250 ? errors : review;
    priority.push(p.name + ': no mapped track within 150 m, ' +
      (p.stop ? p.stop + ' at ' + Math.round(p.bus) + ' m' : 'no matching bus stop'));
  }
}
console.log('Rail audit:', points.length, 'stations,', points.filter(p => p.track <= 150).length,
  'near tracks,', points.filter(p => p.bus <= 500).length, 'near namesake bus stops,',
  raw.length ? rows.length : 0, 'WDQS comparisons');
for (const msg of review) console.warn('Review:', msg);
for (const msg of errors) console.error('Error:', msg);
if (errors.length) process.exitCode = 1;
