// 서울 열린데이터광장 수집기: 버스정류소 위치정보(busStopLocationXyInfo) + 따릉이 대여소(tbCycleStationInfo)
// → raw/seoul/street-furniture.json
// 사용: node scripts/fetch-seoul-open.mjs [--bbox=S,W,N,E] [--all-seoul]
// 필요 환경변수: SEOUL_OPEN_API_KEY
import fs from 'node:fs';
import path from 'node:path';

if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const KEY = process.env.SEOUL_OPEN_API_KEY;
if (!KEY) {
  console.error('Missing SEOUL_OPEN_API_KEY. 시크릿 카드 또는 .env에 키를 설정하세요 (docs/PUBLIC-API-GUIDE.md).');
  process.exit(1);
}

const arg = (name, def) => {
  const f = process.argv.find(a => a.startsWith(`--${name}=`));
  return f ? f.slice(name.length + 3) : def;
};
const ALL = process.argv.includes('--all-seoul');
const BBOX = ALL ? null : arg('bbox', '37.432,126.894,37.498,126.993').split(',').map(Number);
const OUT = arg('out', 'raw/seoul/street-furniture.json');

const inBox = (lat, lon) => !BBOX || (lat >= BBOX[0] && lat <= BBOX[2] && lon >= BBOX[1] && lon <= BBOX[3]);

async function fetchAll(service, maxRows = 30000) {
  const rows = [];
  for (let start = 1; start <= maxRows; start += 1000) {
    const end = start + 999;
    const url = `http://openapi.seoul.go.kr:8088/${KEY}/json/${service}/${start}/${end}/`;
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`${service} HTTP ${res.status}`);
    const json = await res.json();
    const block = json[service];
    if (!block) {
      const code = json?.RESULT?.CODE;
      if (code === 'INFO-200') break; // 데이터 없음
      throw new Error(`${service} error: ${json?.RESULT?.MESSAGE || JSON.stringify(json).slice(0, 120)}`);
    }
    const items = block.row || [];
    rows.push(...items);
    const total = Number(block.list_total_count || 0);
    if (end >= total || items.length < 1000) break;
    await new Promise(r => setTimeout(r, 150));
  }
  return rows;
}

console.log('서울 열린데이터광장 수집 시작...');
const busRaw = await fetchAll('busStopLocationXyInfo', 20000);
const busStops = busRaw
  .map(r => ({
    id: String(r.STOPS_NO || r.NODE_ID || '').trim(),
    name: String(r.STOPS_NM || '').trim(),
    type: String(r.STOPS_TYPE || '').trim(),
    lon: Number(r.XCODE),
    lat: Number(r.YCODE),
  }))
  .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon) && inBox(p.lat, p.lon));

const bikeRaw = await fetchAll('tbCycleStationInfo', 5000);
const bikeStations = bikeRaw
  .map(r => ({
    id: String(r.RENT_ID || '').trim(),
    name: String(r.RENT_NM || '').trim(),
    racks: Number(r.HOLD_NUM || 10) || 10,
    lon: Number(r.STA_LONG),
    lat: Number(r.STA_LAT),
  }))
  .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lon) && inBox(p.lat, p.lon));

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({
  source: '서울 열린데이터광장 (busStopLocationXyInfo + tbCycleStationInfo)',
  bbox: BBOX,
  fetched: new Date().toISOString(),
  counts: { busStops: busStops.length, bikeStations: bikeStations.length },
  busStops,
  bikeStations,
}));
console.log(`Saved ${busStops.length} bus stops + ${bikeStations.length} Ttareungyi bike stations → ${OUT}`);
