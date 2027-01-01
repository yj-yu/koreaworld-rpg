// 가로변 버스전용차로 시간제(public/traffic-ext/autopilot.js busRush): 평일 출퇴근 시간대만, 토, 일, 공휴일은 쉼 (lib/shop-hours.js dayType)
// Run: node tests/bus-lane-days.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync('public/traffic-ext/autopilot.js', 'utf8');
assert.match(src, /const busRush = \(\) => \{ const t = globalThis\.__game\?\.env\?\.tod; return \(t === 'morning' \|\| t === 'sunset'\) && dayType\(\) === 'wd'; \};/);
assert.match(src, /^import \{ dayType \} from '\.\.\/lib\/shop-hours\.js';$/m);
const { dayType } = await import('../public/lib/shop-hours.js');
globalThis.__game = { weekday: 3 }; assert.equal(dayType(), 'wd'); globalThis.__game = { weekday: 0 }; assert.equal(dayType(), 'rest'); delete globalThis.__game;
console.log('[PASS] bus-lane-days');
