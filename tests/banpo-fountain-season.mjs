// 반포 달빛무지개분수는 3월 15일 ~ 10월 31일에 하루 다섯 번 (6 ~ 9월 여섯 번) 20분씩만 뿜는다.
// 출처: 서울시 미래한강본부 "반포 달빛무지개분수 소개" (2026-12 확인). 예전에는 한겨울 밤에도 매일 켜졌다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/hanriver.js', import.meta.url), 'utf8');
const body = src.match(/export function fountainOn\(now, hour, wet\) \{[\s\S]*?\n\}/);
assert.ok(body, 'fountainOn found');
const fountainOn = new Function(body[0].replace('export function fountainOn', 'return function fountainOn'))();
const at = (mo, d) => Date.UTC(2026, mo - 1, d, 3);
assert.equal(fountainOn(at(12, 19), 20, false), 0, 'off in December');
assert.equal(fountainOn(at(1, 10), NaN, false), 0, 'off in January even without a clock');
assert.equal(fountainOn(at(3, 14), 20, false), 0); assert.equal(fountainOn(at(3, 15), 20, false), 1);
assert.equal(fountainOn(at(10, 31), 21.2, false), 1); assert.equal(fountainOn(at(11, 1), 21.2, false), 0);
const day = (mo) => { let n = 0, on = 0; for (let m = 0; m < 1440; m++) { const v = fountainOn(at(mo, 20), m / 60, false); n += v && !on ? 1 : 0; on = v; } return n; };
assert.equal(day(5), 5, 'five shows a day in May'); assert.equal(day(7), 6, 'six shows a day in July'); assert.equal(day(10), 5);
let minutes = 0; for (let m = 0; m < 1440; m++) minutes += fountainOn(at(5, 20), m / 60, false); assert.equal(minutes, 100, 'twenty minutes a show');
assert.equal(fountainOn(at(7, 20), 12.1, false), 1); assert.equal(fountainOn(at(7, 20), 12.4, false), 0); assert.equal(fountainOn(at(7, 20), 15, false), 0);
assert.equal(fountainOn(at(7, 20), 20.1, true), 0, 'rests in rain or snow');
assert.equal(fountainOn(at(7, 20), undefined, false), -1, 'in season with no clock: fall back to dusk and night');
assert.match(readFileSync(new URL('../public/app-ext/han-river.js', import.meta.url), 'utf8'), /fountainMesh\.visible = !lowSpec && \(on < 0 \? lv > 0 : on > 0\)/);
console.log('PASS banpo-fountain-season');
