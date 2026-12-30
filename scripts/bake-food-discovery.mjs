// 광역시 먹거리 골목,전통시장 발견 데이터 굽기 (public/journey/food-data.js)
// 칠성시장은 이름만 붙은 정류장이 1 km 에 걸쳐 있어 입구 쪽(앞, 건너, 역)만 센다.
// 자리가 바뀌면 node scripts/bake-rest-vehicles.mjs --bikes 로 배달 오토바이도 옮긴다.
// 고른 곳마다 저장소 데이터에서 근거를 찾아야 함(없으면 실패): public/korea/bs_*.json 버스 정류장 이름(OSM via Overture, ODbL)과
// research/nationsim/data/regional_rail.json 역 이름. 위치 = 그 도시 안 근거 지점들의 중앙값(정류장은 시장 입구 근처라 근사).
// 소개 글은 사실 주장 없이 일반적으로 쓴 것(한국어, 영어). 영어는 public/i18n/en.json 에도 같은 글이 있어야 함(테스트가 확인).
// 맛보기(public/journey/taste-core.js)용 대표 요리: 그 고장에 흔히 알려진 요리를 일반 이름으로 적은 것(가게,상표,특정 상품 없음, 사실 주장 아닌 놀이용).
// 영어 이름은 public/i18n/en.json 에도 같아야 함(tests/food-tasting.mjs 가 확인).
// 사용: node scripts/bake-food-discovery.mjs [--check]
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { bakeTourMeals } from './journey/tour-meals.mjs';
import { bakeMeals } from './journey/regional-meals.mjs';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root), 'utf8');
const O = JSON.parse(read('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz], toLL = (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx];
const { CITY_DATA } = await import(new URL('public/journey/city-data.js', root));
const OUT = new URL('public/journey/food-data.js', root);

// [도시 id, 소개(한국어), 소개(영어), [[이름, 종류(m 전통시장, f 먹거리 골목), 근거 이름 정규식]]]
const PICKS = [
  ['부산', '바다와 가까운 큰 시장들이 많은 도시예요. 해산물과 따뜻한 국물 요리를 파는 가게가 골목마다 이어져요.', 'A city of big markets close to the sea. Stalls with seafood and warm soups line every alley.',
    [['못골시장', 'm', /^못골시장/], ['동래시장', 'm', /^동래시장/], ['구포시장', 'm', /^구포시장/]]],
  ['대구', '오래된 큰 시장과 이름난 먹거리 골목이 시내 가까이에 모여 있어요. 매콤한 음식을 좋아한다면 들러 볼 만해요.', 'Old big markets and well known food alleys sit close to downtown. Worth a stop if you like spicy food.',
    [['서문시장', 'm', /^서문시장$/], ['칠성시장', 'm', /^칠성시장(앞|건너|역)/], ['동인동 찜갈비 골목', 'f', /동인찜갈비골목/]]],
  ['인천', '항구와 옛 도심을 따라 시장이 자리 잡은 도시예요. 수산물 가게와 오래된 분식집 골목을 찾아보세요.', 'Markets follow the harbour and the old town. Look for fish stalls and old snack alleys.',
    [['신포시장', 'm', /^신포시장$/], ['연안부두 어시장', 'm', /연안부두어시장/], ['부평시장', 'm', /^부평시장/]]],
  ['광주', '시내 곳곳에 동네 시장이 살아 있는 도시예요. 시장 안 밥집에서 푸짐한 한 상을 만나 보세요.', 'Neighbourhood markets are still busy all over town. Try a generous meal at a market diner.',
    [['대인시장', 'm', /^대인시장/], ['남광주시장', 'm', /남광주시장/], ['말바우시장', 'm', /^말바우시장/]]],
  ['대전', '기차역 가까이와 온천 동네에 오래된 시장이 있어요. 오가는 길에 들러 간식을 사기 좋아요.', 'Old markets sit near the train station and in the hot spring district. Good for a snack on the way.',
    [['대전 중앙시장', 'm', /^(대전역\/)?중앙시장$/], ['유성시장', 'm', /^유성시장$/]]],
  ['울산', '강을 따라 옛 시가지에 전통시장이 이어져요. 동네 사람들이 장을 보는 모습을 가까이에서 볼 수 있어요.', 'Traditional markets run through the old town along the river. You can watch locals doing their shopping up close.',
    [['울산 중앙전통시장', 'm', /^중앙전통시장$/], ['태화시장', 'm', /^태화시장/]]],
];

// [도시 id, [[요리 이름, 영어, 아이콘]]]
const DISHES = {
  부산: [['돼지국밥', 'pork and rice soup', '🍲'], ['밀면', 'cold wheat noodles', '🍜'], ['어묵', 'fish cakes', '🍢']],
  대구: [['찜갈비', 'spicy braised short ribs', '🍖'], ['납작만두', 'flat dumplings', '🥟'], ['막창구이', 'grilled tripe', '🔥']],
  인천: [['짜장면', 'black bean noodles', '🍜'], ['쫄면', 'chewy spicy noodles', '🍜'], ['닭강정', 'sweet crispy chicken', '🍗']],
  광주: [['떡갈비', 'grilled short rib patties', '🍖'], ['오리탕', 'duck soup', '🍲'], ['상추튀김', 'fried snacks in lettuce', '🥬']],
  대전: [['칼국수', 'knife cut noodle soup', '🍜'], ['두부두루치기', 'spicy stir fried tofu', '🍳']],
  울산: [['언양식 불고기', 'grilled marinated beef', '🥩'], ['물회', 'cold raw fish soup', '🐟']],
};

// 근거 지점: 버스 정류장(이름, 위경도), 철도역
const ev = [];
for (const f of readdirSync(new URL('public/korea/', root)).filter(f => /^bs_.*\.json$/.test(f)).sort())
  for (const s of JSON.parse(read('public/korea/' + f))) { const [la, lo] = toLL(s[0] / 10, s[1] / 10); ev.push({ name: s[4], la, lo, src: 'bus stop' }); }
for (const s of JSON.parse(read('research/nationsim/data/regional_rail.json')).stations) ev.push({ name: s.name, la: s.lat, lo: s.lon, src: 'rail station' });

const dM = (la1, lo1, la2, lo2) => { const [x1, z1] = toXZ(la1, lo1), [x2, z2] = toXZ(la2, lo2); return Math.hypot(x1 - x2, z1 - z2); };
const med = a => { const s = a.slice().sort((p, q) => p - q), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const r5 = v => Math.round(v * 1e5) / 1e5;
const cities = [];
for (const [id, ko, en, picks] of PICKS) {
  const city = CITY_DATA.cities.find(c => c.id === id);
  if (!city) throw Error('no city ' + id);
  const inCity = e => city.regions.some(([la, lo, k]) => dM(e.la, e.lo, la, lo) < k * 1e3 * 1.6);
  const spots = picks.map(([name, kind, re]) => {
    const m = ev.filter(e => re.test(e.name) && inCity(e));
    if (!m.length) throw Error(`no repo evidence for ${id} ${name} (${re})`);
    // 같은 이름이 멀리 떨어져 두 곳이면(다른 시장) 가장 많이 모인 무리만: 첫 근거에서 1.5 km 안
    const near = m.filter(e => dM(e.la, e.lo, m[0].la, m[0].lo) < 1500);
    return [name, kind, r5(med(near.map(e => e.la))), r5(med(near.map(e => e.lo))), near.length, [...new Set(near.map(e => e.src))].join('+')];
  });
  if (!DISHES[id]?.length) throw Error('no dishes for ' + id);
  cities.push({ id, blurb: [ko, en], spots, dishes: DISHES[id] });
}

const body = `// 자동 생성: node scripts/bake-food-discovery.mjs (손으로 고치지 말 것)
// 근거: public/korea/bs_*.json 정류장 이름(OSM via Overture, ODbL), research/nationsim/data/regional_rail.json 역 이름. 위치는 근거 지점 중앙값(근사).
// spots: [이름, 종류(m 전통시장, f 먹거리 골목), 위도, 경도, 근거 지점 수, 근거 종류]
// dishes: [요리 이름, 영어, 아이콘] 그 고장에 흔히 알려진 요리의 일반 이름(놀이용, 가게,상표 없음)
export const FOOD_DATA = ${JSON.stringify({ version: 1, cities })};
` + bakeMeals(JSON.parse(read('public/data/market-directory.json')).rows, CITY_DATA.cities)
  + bakeTourMeals(read, toLL);
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(OUT, 'utf8'); } catch {}
  if (cur !== body) { console.error('food-data.js 가 굽기 결과와 다름: node scripts/bake-food-discovery.mjs'); process.exit(1); }
  console.log(`food-data.js OK (${cities.length} cities)`);
} else {
  writeFileSync(OUT, body);
  for (const c of cities) console.log(c.id, c.spots.map(s => `${s[0]}(${s[4]} ${s[5]})`).join(', '));
}
