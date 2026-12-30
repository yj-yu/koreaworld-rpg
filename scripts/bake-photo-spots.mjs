// 광역시 사진 명소(전망대, 언덕 위 공원) 데이터 굽기 (public/journey/photo-data.js)
// 고른 곳마다 저장소 데이터에서 근거를 찾아야 함(없으면 실패): data/bus/official/osm-stops.tsv.gz 버스 정류장 이름(OSM via Overture, ODbL).
// 근거 정규식이 여럿이면 모두 1 km 안에서 맞아야 함. 위치 = 근거 정류장들의 중앙값(정류장은 입구 쪽이라 전망 지점과 몇백 m 다를 수 있음: 추정).
// 저장소에 OSM tourism=viewpoint 같은 태그가 없어 정류장 이름으로 확인함. 랜드마크 모형은 만들지 않음.
// 사용: node scripts/bake-photo-spots.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { osmStops } from './lib/osm-stops.mjs';
import { scenicSource } from './journey/scenic-sources.mjs';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const O = JSON.parse(read('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
const { CITY_DATA } = await import(new URL('public/journey/city-data.js', root));
const OUT = new URL('public/journey/photo-data.js', root);

// [도시 id, [[이름, 종류(v 전망대, h 언덕 위 공원, c 바닷가 공원), [근거 이름 정규식...], 근거 메모]]]
const PICKS = [
  ['부산', [['영도 전망대', 'v', [/^전망대$/, /^영도등대$/], '정류장 전망대, 영도등대'], ['이기대', 'c', [/^이기대입구/], '정류장 이기대입구']]],
  ['대구', [['두류공원', 'h', [/^두류도서관$/], '정류장 두류도서관(공원 안 도서관)']]],
  ['인천', [['월미공원', 'h', [/^월미공원$/], '정류장 월미공원'], ['수봉공원', 'h', [/^수봉공원/], '정류장 수봉공원']]],
  ['광주', [['사직공원', 'h', [/^사직공원앞$/], '정류장 사직공원앞']]],
  ['대전', [['보문산공원', 'h', [/^보문산공원$/], '정류장 보문산공원']]],
  ['울산', [['태화강전망대', 'v', [/^태화강전망대$/], '정류장 태화강전망대'], ['대왕암공원', 'c', [/^대왕암공원/], '정류장 대왕암공원, 대왕암공원입구']]],
];

const ev = [];
// The OSM stops as they were before public/bus replaced the stop tiles of whole cities. A sight stands where it stands, whichever stops are drawn.
for (const [x, z, name] of osmStops()) { const [la, lo] = toLL(x, z); ev.push({ name, la, lo }); }

const dM = (a, b) => { const [x1, z1] = toXZ(a.la, a.lo), [x2, z2] = toXZ(b.la, b.lo); return Math.hypot(x1 - x2, z1 - z2); };
const med = a => { const s = a.slice().sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const r5 = v => Math.round(v * 1e5) / 1e5;
const cities = [];
for (const [id, picks] of PICKS) {
  const city = CITY_DATA.cities.find(c => c.id === id);
  if (!city) throw Error('no city ' + id);
  const inCity = e => city.regions.some(([la, lo, k]) => dM(e, { la, lo }) < k * 1e3 * 1.6);
  const spots = picks.map(([name, kind, res, note]) => {
    const first = ev.filter(e => res[0].test(e.name) && inCity(e));
    if (!first.length) throw Error(`no repo evidence for ${id} ${name} (${res[0]})`);
    const a = first[0], near = first.filter(e => dM(e, a) < 1000);
    for (const re of res.slice(1)) {
      const m = ev.filter(e => re.test(e.name) && dM(e, a) < 1000);
      if (!m.length) throw Error(`no repo evidence for ${id} ${name} near ${a.name} (${re})`);
      near.push(...m);
    }
    return [name, kind, r5(med(near.map(e => e.la))), r5(med(near.map(e => e.lo))), near.length];
  });
  cities.push({ id, spots });
}

const body = `// 자동 생성: node scripts/bake-photo-spots.mjs (손으로 고치지 말 것)
// 근거: data/bus/official/osm-stops.tsv.gz 정류장 이름(OSM via Overture, ODbL). 위치는 근거 정류장 중앙값(추정, 전망 지점과 몇백 m 다를 수 있음).
// spots: [이름, 종류(v 전망대, h 언덕 위 공원, c 바닷가 공원), 위도, 경도, 근거 정류장 수] (근거 메모는 scripts/bake-photo-spots.mjs PICKS)
export const PHOTO_DATA = ${JSON.stringify({ version: 1, estimated: true, cities })};
` + scenicSource(CITY_DATA.cities, cities, toXZ);
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(OUT, 'utf8'); } catch {}
  if (cur !== body) { console.error('photo-data.js 가 굽기 결과와 다름: node scripts/bake-photo-spots.mjs'); process.exit(1); }
  console.log(`photo-data.js OK (${cities.length} cities, ${cities.reduce((n, c) => n + c.spots.length, 0)} spots)`);
} else {
  writeFileSync(OUT, body);
  for (const c of cities) console.log(c.id, c.spots.map(s => `${s[0]} ${s[2]},${s[3]} (${s[4]})`).join(', '));
}
