// 하차한 역까지의 거리로 시민 시계를 갱신한다. 열차 이동은 월드 좌표를 따라간다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../src/lazy-entry.js', import.meta.url), 'utf8');
const callback=src.slice(src.indexOf('onJourney:')+'onJourney:'.length,src.indexOf('}, onToast: toast, stationsRaw')+1);
const times=[];
const travel=Function('Mh','R','return '+callback)(Math.hypot,{npc:{advClock:m=>times.push(m)}});
const from={x:-100,z:500};
travel(from,from);
assert.deepEqual(times,[]);
travel(from,{x:5900,z:8500});
assert.deepEqual(times,[28]);
travel(from,{x:5900,z:8500},'ktx',52);
travel(from,{x:5900,z:8500},'srt',52);
travel(from,{x:5900,z:8500},'mugunghwa',95);
assert.deepEqual(times,[28,6,6,7]);
const npc = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(npc, /advClock\(m\) \{/);
// 10 km 직선이면 5 + 12 / 32 x 60 = 27.5 -> 28분 (추정)
assert.equal(Math.round(5 + 10 * 1.2 / 32 * 60), 28);
console.log('subway-clock ok');
