// 지방 도시 도착,발견,도장 데이터 굽기 (public/journey/city-data.js)
// 입력: public/data/korea-atlas.json(regions, places), research/nationsim/data/regional_rail.json(역 이름,순서는 사실, 위치는 OSM 근사)
// 도시 = 광역,특별자치시는 시도 하나, 도는 시군 하나(첫 낱말: "성남시 분당구" → 성남시). 지역 중심은 아틀라스 regions 그대로.
// 발견 = 아틀라스 장소(손으로 고른 명소) 전부 + 지방 철도역 중 KTX, 환승역, 버스 정류장 많은 역(평범한 역은 2곳까지) 순으로 도시당 최대 6곳.
// 사용: node scripts/bake-city-discovery.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const atlas = JSON.parse(readFileSync(new URL('public/data/korea-atlas.json', root)));
const rail = JSON.parse(readFileSync(new URL('research/nationsim/data/regional_rail.json', root)));
const OUT = new URL('public/journey/city-data.js', root);
const METRO = new Set(['부산', '대구', '인천', '광주', '대전', '울산', '세종']);
const FULL = { 부산: '부산광역시', 대구: '대구광역시', 인천: '인천광역시', 광주: '광주광역시', 대전: '대전광역시', 울산: '울산광역시', 세종: '세종특별자치시', 경기: '경기도', 강원: '강원특별자치도', 충북: '충청북도', 충남: '충청남도', 전북: '전북특별자치도', 전남: '전라남도', 경북: '경상북도', 경남: '경상남도', 제주: '제주특별자치도' };
const MAX_SPOTS = 6;
const r5 = v => Math.round(v * 1e5) / 1e5;
// 위경도 → 미터(작은 거리, 위도 보정 평면)
const dM = (la1, lo1, la2, lo2) => Math.hypot((lo2 - lo1) * 111320 * Math.cos((la1 + la2) / 2 * Math.PI / 180), (la2 - la1) * 110540);

const cityOf = (sido, sigungu) => METRO.has(sido) ? sido : `${sido} ${sigungu.split(/[\s,]/)[0]}`;
const short = (sido, sigungu) => METRO.has(sido) ? sido : sigungu.split(/[\s,]/)[0].replace(/(.{2,})[시군]$/, '$1');

const cities = new Map();
const regions = atlas.regions.map(([sido, sigungu, lat, lon, rKm]) => {
  const id = cityOf(sido, sigungu);
  if (!cities.has(id)) cities.set(id, { id, name: short(sido, sigungu), full: METRO.has(sido) ? FULL[sido] : `${FULL[sido] || sido} ${sigungu.split(/[\s,]/)[0]}`, regions: [], spots: [] });
  const reg = { city: cities.get(id), lat, lon, rM: (rKm || 8) * 1e3 };
  reg.city.regions.push([lat, lon, rKm || 8]);
  return reg;
});
const nearestRegion = (lat, lon) => {
  let best = null, bd = Infinity;
  for (const r of regions) { const d = dM(lat, lon, r.lat, r.lon); if (d < bd) { bd = d; best = r; } }
  return [best, bd];
};

// 장소: 가장 가까운 지역 중심의 도시, 지역 반경 1.5배 밖이면 버림
// 장소의 sub("경기 광명시")가 도시 하나를 가리키면 그 도시, 아니면("경남 산청,전북 남원" 등) 가장 가까운 지역 중심의 도시
for (const [name, sub, kind, lat, lon] of atlas.places) {
  const [sido, ...rest] = sub.split(' '), named = rest.length && !/,/.test(sub) && cities.get(cityOf(sido, rest.join(' ')));
  const [r, d] = nearestRegion(lat, lon), c = named || (r && d < r.rM * 1.5 && r.city);
  if (c) c.spots.push({ name: name.split(',')[0].trim(), kind, lat, lon, rank: 0 });
}
// 역: 지역 반경 안. 노선이 모두 한 광역시 노선(부산 1호선 등)이면 그 광역시 지역 반경 1.5배 안일 때 그 광역시로(시 경계 근처 역이 이웃 시로 새지 않게).
// 어느 도시든 장소 400 m 안이면 겹침으로 보고 뺌(광명역 KTX 장소와 광명역)
const kinds = rail.lines.reduce((m, l) => (m[l.id] = l.kind, m), {}), lineCity = rail.lines.reduce((m, l) => (m[l.id] = l.city, m), {});
const placeLL = [...cities.values()].flatMap(c => c.spots);
for (const s of rail.stations) {
  const [r, d] = nearestRegion(s.lat, s.lon);
  if (!r || d > r.rM) continue;
  const lc = new Set(s.lines.map(id => lineCity[id])), metro = lc.size === 1 && cities.get([...lc][0]);
  let c = r.city, dc = d;
  if (metro && metro !== c) {
    const near = regions.filter(g => g.city === metro).map(g => [g, dM(s.lat, s.lon, g.lat, g.lon)]).sort((a, b) => a[1] - b[1])[0];
    if (near && near[1] < near[0].rM * 1.5) [c, dc] = [metro, near[1]];
  }
  const name = /역$/.test(s.name) ? s.name : s.name + '역';
  if (c.spots.some(p => p.name === name) || placeLL.some(p => dM(p.lat, p.lon, s.lat, s.lon) < 400)) continue;
  const ktx = s.lines.some(id => kinds[id] === 'ktx'), xfer = s.lines.length > 1;
  // 순위: KTX(1) < 환승(2) < 나머지(3), 같은 순위면 정류장 많은 역, 그다음 지역 중심 가까운 역
  c.spots.push({ name, kind: 'r', lat: s.lat, lon: s.lon, rank: ktx ? 1 : xfer ? 2 : 3, stops: s.stops || 0, dc });
}

const out = [];
for (const c of cities.values()) {
  // 평범한 역(순위 3)은 도시당 2곳까지: 짧은 목록이 이름 없는 경전철 역으로 차지 않게
  let plain = 0;
  const spots = c.spots.sort((a, b) => a.rank - b.rank || (b.stops || 0) - (a.stops || 0) || (a.dc || 0) - (b.dc || 0)).filter(p => p.rank < 3 || plain++ < 2).slice(0, MAX_SPOTS);
  if (!spots.length) continue;
  const n = c.regions.length, lat = c.regions.reduce((s, r) => s + r[0], 0) / n, lon = c.regions.reduce((s, r) => s + r[1], 0) / n;
  out.push({ id: c.id, name: c.name, full: c.full, lat: r5(lat), lon: r5(lon), regions: c.regions.map(([a, b, k]) => [r5(a), r5(b), k]), spots: spots.map(p => [p.name, p.kind, r5(p.lat), r5(p.lon)]) });
}
out.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

const body = `// 자동 생성: node scripts/bake-city-discovery.mjs (손으로 고치지 말 것)
// 출처: public/data/korea-atlas.json(regions, places), research/nationsim/data/regional_rail.json(역 위치 OSM 근사, ODbL-1.0)
// spots: [이름, 종류(l 명소, p 공원, s 역 명소, a 주거지, r 철도역), 위도, 경도]
export const CITY_DATA = ${JSON.stringify({ version: 1, maxSpots: MAX_SPOTS, cities: out })};
`;
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(OUT, 'utf8'); } catch {}
  if (cur !== body) { console.error('city-data.js 가 굽기 결과와 다름: node scripts/bake-city-discovery.mjs'); process.exit(1); }
  console.log(`city-data.js OK (${out.length} cities)`);
} else {
  writeFileSync(OUT, body);
  const sp = out.reduce((s, c) => s + c.spots.length, 0);
  console.log(`cities ${out.length}, spots ${sp}, bytes ${Buffer.byteLength(body)}`);
}
