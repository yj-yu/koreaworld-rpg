// 골목 화분은 가로수와 같은 철을 따른다: 잎 없는 철(12/1~4/4)에는 마른 풀과 흙만 남은 텃밭 상자.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { treeSeason } from '../src/season.js';

const src = readFileSync(new URL('../src/alley-pots.js', import.meta.url), 'utf8');
assert.match(src, /const dry = treeSeason\(\)\.k === 'bare'/, 'pots read the shared tree season');
assert.match(src, /dry \? soil : leaf2/, 'the vegetable box shows soil in winter');
assert.match(src, /leaf = dry \? \[[\d., ]+\] : \[0\.16, 0\.36, 0\.1\]/, 'summer leaf colour is unchanged');
const at = (m, d) => treeSeason(Date.UTC(2026, m - 1, d, 3)).k;
assert.equal(at(12, 19), 'bare'); assert.equal(at(1, 20), 'bare'); assert.equal(at(7, 1), 'summer'); assert.equal(at(10, 1), 'summer');
// 마른 풀 색은 초록이 아니다 (R > G), 사철나무는 초록으로 남는다
const dryRgb = src.match(/leaf = dry \? \[([\d., ]+)\]/)[1].split(',').map(Number);
assert.ok(dryRgb[0] > dryRgb[1] && dryRgb[1] > dryRgb[2], 'dry stalks are brown');
console.log('PASS alley-pots-winter');

// 번들 밖 소품(옥상 텃밭, 창 화분대)이 쓰는 bareAt은 가로수의 잎 없는 철과 같은 날짜다
const { bareAt } = await import('../public/lib/tree-season.js');
for (let day = 0; day < 366; day++) {
  const t = Date.UTC(2026, 0, 1 + day, 3);
  for (const lat of [37.5665, 35.1, 33.25]) assert.equal(bareAt(t, lat), treeSeason(t, lat).k === 'bare', `bareAt day ${day} lat ${lat}`);
}
for (const f of ['roof-life.js', 'villa-windows.js']) assert.match(readFileSync(new URL('../public/props/' + f, import.meta.url), 'utf8'), /dry = bareAt\(\)/, f + ' reads the season');
console.log('PASS winter roof beds and window pots');

// 옥상 화분 줄(src/rooftop-props.js)도 같은 철: 겨울에는 초록 상자 대신 흙 담긴 낮은 갈색 화분, 대야와 평상은 그대로
const rs = readFileSync(new URL('../src/rooftop-props.js', import.meta.url), 'utf8');
assert.match(rs, /const pot = treeSeason\(\)\.k === 'bare' \? POT_W : POT;/, 'rooftop pots read the shared tree season');
assert.match(rs, /const POT = \[0\.45, 0\.45, 0\.45, lin\(\[0\.25, 0\.5, 0\.2\]\)\]/, 'summer rooftop pot is unchanged');
const pw = rs.match(/POT_W = \[([\d., ]+), lin\(\[([\d., ]+)\]\)\]/);
const [pwW, pwH] = pw[1].split(',').map(Number), pwC = pw[2].split(',').map(Number);
assert.ok(pwW === 0.45 && pwH < 0.45 && pwC[0] > pwC[1] && pwC[1] > pwC[2], 'winter rooftop pot is a lower brown pot on the same footprint');
console.log('PASS winter rooftop pots');
// 옥상 화분은 메인 스레드 소품 층만 그린다: 워커가 같은 자리에 또 그리면 철 따라 바뀌지 않는 초록 상자가 겹쳐 보인다
const wk = readFileSync(new URL('../src/chunk-worker.js', import.meta.url), 'utf8');
assert.ok(!/PROFILE\[15\]/.test(wk), 'the worker no longer draws rooftop pots');
console.log('PASS rooftop pots are drawn once');
// 창 화분대는 건물 난간색(검정, 고동)으로 물들지 않는다: 물들면 화분과 풀이 검은 덩어리가 된다
const vw = readFileSync(new URL('../public/props/villa-windows.js', import.meta.url), 'utf8');
assert.match(vw, /col: v === 2 \? ONE : col/, 'window racks keep their own colours');
assert.match(vw, /const rack = \[\[bx\(1, 0\.008, 0\.3, 0, 0\.25, 0\.16\), steel\]/, 'rack shelf has its own steel colour');
console.log('PASS window racks are not tinted by the rail colour');
