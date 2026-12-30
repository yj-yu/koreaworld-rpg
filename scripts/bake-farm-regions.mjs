// What grows where in South Korea, for public/nature/farmland.js -> public/data/nature/farmland.json
// In: data/farm/regions.json (published hectares by province, known specialities of counties; shares estimated, see data/farm/README.md)
//     data/gov/korea-sigungu-2025.json (names and middles of the counties)
//     data/overture-korea-cores.json (the demarcation line: farms of the North have their own modules)
// Usage: node scripts/bake-farm-regions.mjs [--check]
import fs from 'node:fs';

const OUT = 'public/data/nature/farmland.json';
const ORIGIN = { lat: 37.5665, lon: 126.978 };
const KX = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const KZ = 110950;
export const FRUITS = ['apple', 'pear', 'peach', 'persimmon', 'grape'];
// the big cities take the farming of the province round them
const AROUND = {
  서울특별시: '경기도', 인천광역시: '경기도', 대전광역시: '충청남도', 세종특별자치시: '충청남도',
  부산광역시: '경상남도', 울산광역시: '경상남도', 대구광역시: '경상북도',
};

const json = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const round = (v, n = 3) => Math.round(v * 10 ** n) / 10 ** n;
export const toXZ = (lat, lon) => [(lon - ORIGIN.lon) * KX, (ORIGIN.lat - lat) * KZ];

/** Share of farm blocks for a county that is known for nothing in particular, from the hectares of its province */
export function usual(sido, R) {
  const province = AROUND[sido] || sido;
  const land = R.croplandHa[province];
  const listed = Object.values(R.greenhouseHa).reduce((a, b) => a + b, 0);
  const others = Object.keys(R.croplandHa).filter(p => !(p in R.greenhouseHa));
  const othersLand = others.reduce((sum, p) => sum + R.croplandHa[p], 0);
  const plastic = R.greenhouseHa[province] ?? (R.greenhouseNationHa - listed) * land / othersLand;
  // half of the hectares stand in the counties with an entry of their own
  return {
    g: round(plastic / land * .5),
    v: .004,
    o: .04,
    fruit: { 경상남도: 'persimmon', 전남광주통합특별시: 'persimmon', 충청남도: 'pear', 경기도: 'pear', 강원특별자치도: 'peach' }[province] || 'apple',
    n: round((R.ginsengHa[province] || 0) / land * .5),
    m: .08,
    b: .05,
    straw: R.straw[province],
    glow: 0,
  };
}

export function bake() {
  const R = json('data/farm/regions.json');
  const { rows } = json('data/gov/korea-sigungu-2025.json');
  const at = [];
  const names = [];
  for (const [name, sido, , , , , [lat, lon]] of rows) {
    if (sido === '제주특별자치도') continue; // public/nature/jeju-fields.js
    const own = R.counties[name] || {};
    const f = { ...usual(sido, R), ...own };
    const [x, z] = toXZ(lat, lon);
    at.push(Math.round(x), Math.round(z), f.g, f.v, f.o, FRUITS.indexOf(f.fruit), f.n, f.m, f.b, f.straw, f.glow);
    names.push(name);
  }
  const line = json('data/overture-korea-cores.json').region.mdl.map(([lon, lat]) => toXZ(lat, lon).map(Math.round));
  return {
    source: 'Statistics Korea and Ministry of Agriculture by province, known specialities by county. Shares estimated: data/farm/README.md',
    cols: ['x', 'z', 'tunnels', 'spans', 'orchard', 'fruit', 'ginseng', 'film rows', 'cattle', 'straw bales', 'lit at night'],
    fruits: FRUITS,
    line,
    names,
    at,
  };
}

if (import.meta.main) {
  const doc = bake();
  const text = JSON.stringify(doc) + '\n';
  if (process.argv.includes('--check')) {
    if (fs.readFileSync(OUT, 'utf8').replaceAll('\r\n', '\n') !== text) {
      console.error('[STALE] node scripts/bake-farm-regions.mjs');
      process.exit(1);
    }
  } else {
    fs.writeFileSync(OUT, text);
  }
  console.log(`${doc.names.length} counties, ${text.length} bytes`);
}
