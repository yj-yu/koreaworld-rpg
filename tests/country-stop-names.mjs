// Which bus stops mean a hot spring or a public cemetery, on real names of the national list, and how the stops of one place come together
import assert from 'node:assert/strict';
import { cemeteries, linked, springs } from '../scripts/lib/country-stops/clusters.mjs';
import { bare, cemeteryOf, partsOf, springOf } from '../scripts/lib/country-stops/names.mjs';
import { koreaStops } from '../scripts/lib/country-stops/stops.mjs';

assert.deepEqual(partsOf('금암4리(대구시립묘지)'), ['금암4리', '대구시립묘지']);
assert.deepEqual(partsOf('꽃밭.식염온천'), ['꽃밭', '식염온천']);
assert.equal(bare('학일온천 건너'), '학일온천');
assert.equal(bare('추모공원입구건너'), '추모공원');

// ---- springs ----

for (const [stop, name] of [
  ['덕구온천', '덕구온천'], ['덕둔1리.신북온천', '신북온천'], ['도곡온천단지입구', '도곡온천단지'], ['백송온천호텔건너', '백송온천호텔'], ['유심천온천(유캐슬호텔)', '유심천온천'],
  ['장안말(온천스파)', '온천스파'], ['온천장입구', '온천장'], ['단양온천(회차)', '단양온천'], ['영광해수온천랜드', '영광해수온천랜드'], ['사일온천입구(경산방향)', '사일온천'],
]) assert.equal(springOf(stop)?.name, name, stop);
for (const stop of [
  '온천동', '온천동[동]', '온천리', '온천리(온천방면)', '온천리회관앞', '온천1동주민센터', '온천교', '유성온천역3번출구', '온양온천역', '온양온천초교 건너', '온천초등학교', '온천시장',
  '온천마을', '북면온천마을회관', '아산축협온천지점', '우리은행온천점', '온천예식장', '(구)온천극장', '강정-온천병원', '한독온천어린이집', '해운대온천사거리', '온천장역', '온천장아스타아파트',
  '부곡4동주민센터(온천장역)', '앙성온천역[마을버스전용]',
]) assert.equal(springOf(stop), null, stop);
assert.equal(springOf('온천').said, false, 'the bare word may be a village');
assert.equal(springOf('온천앞').said, true, 'something stands there');

// ---- cemeteries ----

for (const [stop, name, memorial] of [
  ['시립공원묘지건너', '시립공원묘지', false], ['대전공원묘역입구', '대전공원묘역', false], ['창원공원묘원1단지', '창원공원묘원', false], ['구리시립묘지관리사무소', '구리시립묘지', false],
  ['창대1리.양평성당공원묘지', '양평성당공원묘지', false], ['길명1리.평화묘원입구', '평화묘원', false], ['금암4리(대구시립묘지)', '대구시립묘지', false], ['제주시 공동묘지관리소[북]', '제주시 공동묘지', false],
  ['대전추모공원입구', '대전추모공원', true], ['추모공원하늘문', '추모공원', true], ['영락공원2단지', '영락공원', true], ['효원납골공원', '효원납골공원', true], ['메모리얼파크(마을)', '메모리얼파크', true],
]) assert.deepEqual(cemeteryOf(stop), { name, memorial }, stop);
for (const stop of [
  '국립5.18민주묘지', '충혼묘지', '표선면 충혼묘지[남]', '묘원1리', '봉안리(다름고개)', '능내리봉안마을.봉안교회', '영락교회', '영락리[서]', '영락3교차로[동]', '영락원', '만화리영락동산', '하늘공원입구',
  '정죽1리.납골터입구', '서씨묘역입구',
]) assert.equal(cemeteryOf(stop), null, stop);

// ---- stops of one place ----

const at = (x, z = 0) => ({ x, z });
assert.deepEqual(linked([at(0), at(900), at(400), at(3000)], 500).map(g => g.length).sort(), [1, 3], 'a stop between two groups joins them');
const lone = [{ x: 0, z: 0, name: '온천' }];
assert.equal(springs(lone).places.length, 0);
assert.equal(springs([...lone, { x: 700, z: 0, name: '앙성온천역' }]).places.length, 1, 'a bare 온천 counts beside something named after a spring');
assert.equal(springs([...lone, { x: 700, z: 0, name: '온천리' }]).places.length, 0, 'but not beside the village of that name');

const stops = koreaStops();
assert(stops.length > 1e5);
for (const [find, few, many] of [[springs, 45, 60], [cemeteries, 50, 70]]) {
  const { places, dropped } = find(stops);
  assert(places.length > few && places.length < many, `${places.length} places`);
  assert(dropped.length > 40);
  for (const [i, p] of places.entries()) for (const q of places.slice(i + 1)) assert(p.stops.every(a => q.stops.every(b => Math.hypot(a.x - b.x, a.z - b.z) > 450)), `${p.name} and ${q.name} are one place`);
}
const dongnae = springs(stops).places.find(p => p.name === '온천장');
assert(dongnae.stops.length >= 10, 'the stops of the quarter in Dongnae are one place');
assert.equal(cemeteries(stops).places.filter(p => /부산추모공원/.test(p.name)).length, 1, 'both sides of the road are one place');
console.log('[OK] names and groups of stops');
