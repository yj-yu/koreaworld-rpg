// 오일장(닷새마다 서는 장) 데이터 굽기 (public/journey/market-data.js)
// 원본: public/data/news/korea.json 의 o5(장소, 시도, 위경도, 장날 끝자리)와 mkt.h(장 서는 시각). 뉴스 앱(public/news/news.js)이 쓰는 같은 목록.
// korea.json about: 기존 20곳은 헤럴드K, 청송 위치와 추가 시장은 소상공인시장진흥공단 장날과 좌표(import-county-markets.mjs).
// 사용: node scripts/bake-market-days.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';

import { CITY_DATA } from '../public/journey/city-data.js';
import { loadAreas } from './regional-services/areas.mjs';
import { xz } from './lib/korea-cells.mjs';

const root = new URL('../', import.meta.url);
const KR = JSON.parse(readFileSync(new URL('public/data/news/korea.json', root), 'utf8'));
const OUT = new URL('public/journey/market-data.js', root);
if (!Array.isArray(KR.o5) || !KR.o5.length || !Array.isArray(KR.mkt?.h)) throw Error('korea.json o5 / mkt.h missing');
// Names form news keys and saved haggle IDs. An alias collision can silently hide an event.
const seen = new Set();
const markets = KR.o5.map(([name, sd, la, lo, ds]) => {
  if (typeof name !== 'string' || !name.trim() || seen.has(name) || /[<>:]/.test(name))
    throw Error('bad or duplicate market name ' + name);
  seen.add(name);
  if (!Object.hasOwn(KR.sido, sd) || !Number.isFinite(la) || !Number.isFinite(lo)
      || la <= 33 || la >= 38.68 || lo <= 124.48 || lo >= 131.97)
    throw Error('bad market location ' + name);
  if (!Array.isArray(ds) || ds.length !== 2 || !ds.every(d => Number.isInteger(d) && d >= 0 && d < 10)
      || Math.abs(ds[1] - ds[0]) !== 5)
    throw Error('bad market days ' + name);
  return [name, sd, la, lo, ds];
});

// Join once offline. A municipal centre's arrival circles can exclude a
// rural market or overlap a nearby city across a river or provincial border.
const areas = loadAreas();
const cityIndices = markets.map(([name, province, lat, lon]) => {
  const area = areas.names[areas.at(...xz(lon, lat))];
  const district = area.replace(/^전남광주 /, province + ' ');
  const index = CITY_DATA.cities.findIndex(({ id }) => district === id || district.startsWith(id + ' '));
  if (index < 0 || CITY_DATA.cities[index].id.split(' ')[0] !== province) {
    throw Error('Check the district of ' + name + ': ' + area);
  }
  return index;
});

const body = `// 자동 생성: node scripts/bake-market-days.mjs (손으로 고치지 말 것)
// 원본: public/data/news/korea.json o5, mkt.h. 기존 위치와 전체 영업 시각, 노점 배치는 추정. 추가 위치는 전국전통시장표준데이터 좌표.
// cityIndices: CITY_DATA.cities index per market, SGIS (docs/REGIONAL-AREAS.md)
// markets: [이름, 시도, 위도, 경도, [장날 끝자리 둘]], hours: [여는 시, 닫는 시]
export const MARKET_DATA = ${JSON.stringify({ version: 1, estimated: true, source: 'Herald K 2025-01-24 (first 20), SEMAS 2026-11-09 (Cheongsong coordinates and additions) https://www.data.go.kr/data/15012894/standard.do', hours: KR.mkt.h, markets, cityIndices })};
`;
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(OUT, 'utf8').replace(/\r\n/g, '\n'); } catch {}
  if (cur !== body) { console.error('market-data.js 가 굽기 결과와 다름: node scripts/bake-market-days.mjs'); process.exit(1); }
  console.log(`market-data.js OK (${markets.length} markets)`);
} else {
  writeFileSync(OUT, body);
  console.log(markets.map(m => `${m[0]} ${m[4].join(',')}`).join(', '));
}
