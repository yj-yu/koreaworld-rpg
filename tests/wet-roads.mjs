// 비, 눈 오는 날 차가 20/100 줄인 속도로 달린다 (도로교통법 시행규칙 제19조; traffic-ext/regional.js wetSpeed, src/traffic 배선)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { wetSpeed } from '../public/traffic-ext/regional.js';

assert.equal(wetSpeed('rain'), 0.8); assert.equal(wetSpeed('snow'), 0.8);
for (const m of ['clear', 'haze', 'wind', undefined]) assert.equal(wetSpeed(m), 1, String(m));
const src = fs.readFileSync('src/traffic/index.js', 'utf8');
assert.match(src, /wetK = RX\?\.wetSpeed \? RX\.wetSpeed\(globalThis\.__game\?\.weather\?\.mode\) : 1;/);
assert.match(src, /if \(wetK < 1 && !ag\.pursuit && !ag\.sr && !ag\.emg && !ag\.police\) sp \*= wetK;/);
console.log('[PASS] wet and snowy roads: 20/100 slower');
