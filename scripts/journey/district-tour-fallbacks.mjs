// A few towns have no viable circuit in the compact directories. Recheck
// individual KFS records against actual tree models, and use existing public
// transport hubs only where the city and playable service are confirmed.
import { readFileSync } from 'node:fs';
import { ORIGIN } from '../heritage-kr/ground.mjs';
import { readCsv } from '../heritage-kr/csv.mjs';
import { checkRegisterRow } from './tree-register.mjs';
import { decode } from '../../public/traffic-ext/bus-terminals-core.js';
import { RAIL_DATA } from '../../public/journey/rail-data.js';
import { provinces } from './rail-provinces.mjs';

const url = name => new URL('../../' + name, import.meta.url);
const read = name => JSON.parse(readFileSync(url('public/data/' + name + '.json')));

function renderedTree(site) {
  const { x, z } = site;
  const i = Math.floor(x / 16000), j = Math.floor(z / 16000);
  return read('heritage-kr/t_' + i + '_' + j).some(([, dx, dz, h, g, a, n, species, place, rank]) =>
    rank === -1 && n === 1 && species === site.species && place === site.district + ' ' + site.locality &&
    h === site.height && g === site.girth && a === site.age &&
    Math.hypot(x - i * 16000 - dx, z - j * 16000 - dz) < 0.072);
}

export function fallbackSites(add) {
  // KHS folk heritage no. 235: the whole Wanggok village, not a private
  // house. The compact local heritage directory omits this class.
  const khs = readCsv(url('data/heritage/khs-sites.csv'));
  const village = khs.find(r =>
    r.province === '강원' && r.county === '고성군' && r.kind_code === '18' &&
    r.number === '0002350000000' && r.name === '고성 왕곡마을');
  if (!village || +village.lat !== 38.33999 || +village.lon !== 128.500104) throw Error('Review Wanggok Village');
  add('강원 고성군', village.name, 'h', +village.lat, +village.lon, 'heritage');

  // Amtaedo only. Do not stitch together the county's disconnected islands.
  // Use the actual MOLIT stop coordinates and names, not the estimated order
  // or timetable of a rural line. Both stops have dry sightlines to the stele.
  const stele = khs.find(r => r.province_code === '36' && r.county === '신안군' &&
    r.kind_code === '23' && r.number === '0002230000000' && r.name === '신안 암태도 송곡리매향비');
  const bus = JSON.parse(readFileSync(url('data/bus/routes/jeolla/sinan.json')));
  if (!stele || bus.city !== '전남 신안군') throw Error('Review Amtaedo circuit');
  add(bus.city, stele.name, 'h', +stele.lat, +stele.lon, 'heritage');
  for (const [id, name] of [['TSB345000098', '기동삼거리'], ['TSB345000095', '송곡']]) {
    const index = bus.stops.findIndex(([key, label]) => key === id && label === name);
    if (index < 0 || !bus.routes.some(route => route.stops.includes(index))) throw Error('Unknown stop ' + id);
    const [, , lat, lon] = bus.stops[index];
    add(bus.city, '암태도 ' + name + ' 정류장', 'l', lat, lon, 'bus');
  }

  for (const record of readCsv(url('data/heritage/protected-trees.csv'))) {
    if (!(record.county === '정선군' && record.village === '봉양리' && record.species === '느릅나무') &&
        !(record.county === '의왕시' && ['포일동', '오전동'].includes(record.town) && record.species === '느티나무')) continue;
    // Uiwang labels the shade tree role with an additional city tree designation.
    const site = checkRegisterRow({ ...record, use: record.use === '정자목 (시나무)' ? '정자목' : record.use });
    if (typeof site === 'string' || !renderedTree(site)) continue;
    add(site.province + ' ' + site.district, [site.district, site.locality, site.species].join(' '),
      'tree', site.lat, site.lon, 'tree');
  }

  // Bus terminals: OSM contributors via iseohyun/transit (ODbL), MOLIT TAGO.
  const hubs = [
    ['gangwon', '강원', '양구군', '양구시외버스터미널'],
    ['gangwon', '강원', '화천군', '산양리 버스터미널'],
    ['gyeongbuk', '경북', '영덕군', '영덕버스터미널'],
  ];
  for (const [file, province, county, name] of hubs) {
    const terminal = decode(read('bus-terminals/' + file)).find(t =>
      t.name === name && t.county.split(' ')[0] === county && t.service !== 'none');
    if (!terminal) throw Error('Unverified terminal ' + name);
    const lat = ORIGIN.lat - terminal.z / ORIGIN.kz, lon = ORIGIN.lon + terminal.x / ORIGIN.kx;
    add(province + ' ' + county, name, 'l', +lat.toFixed(7), +lon.toFixed(7), 'terminal');
  }
  const index = RAIL_DATA.stations.findIndex(([name]) => name === '영덕');
  if (index < 0 || provinces.get('영덕') !== '경북' ||
      !RAIL_DATA.lines.some(([line, , stops]) => line === 'donghae' && stops.includes(index))) {
    throw Error('Review Yeongdeok station');
  }
  const [, lat, lon] = RAIL_DATA.stations[index];
  add('경북 영덕군', '영덕역', 'l', lat, lon, 'rail');
}
