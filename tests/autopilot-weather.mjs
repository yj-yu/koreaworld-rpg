// 자동 주행(public/traffic-ext/autopilot.js)의 날씨 감속이 다른 차와 같은 법정 값(regional.js wetSpeed, 다리 bridgeSpeed)인지
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync('public/traffic-ext/autopilot.js', 'utf8');
assert.match(src, /import \{ wetSpeed, bridgeSpeed \} from '\.\/regional\.js';/);
assert.match(src, /wf = wetSpeed\(wx\?\.mode, wL, !!wx\?\.foggy\), bf = bridgeSpeed\(wx\?\.mode, wL, !!wx\?\.foggy\)/);
assert.match(src, /\* \(ed\.bridge \? bf : ed\.tun \? 1 : wf\);/);
assert.doesNotMatch(src, /wm === 'rain' \? 0\.88/, '예전 자체 값(비 0.88, 눈 0.7) 없음');
assert.match(src, /const lim = ed => min\(ed\.szR \|\| ed\.sz \? SZ_LIM : ed\.vl/, '어린이보호구역 30 km/h');
const AP = await import('../public/traffic-ext/autopilot.js'); assert.ok(Math.abs(AP.SZ_LIM * 3.6 - 30) < 1e-9); 
// 음주단속 검문: 경로 옆 경찰관 앞에서 선다, 검사 끝나면(told) 지나간다
{ const rx = [0, 2.5, 5, 7.5, 10, 12.5], rz = [0, 0, 0, 0, 0, 0], zn = { chk: 1, told: 0, ox: 10, oz: 3 }, Z = new Map([['a', zn]]);
  assert.equal(AP.chkStop(Z, rx, rz, 6, 2.5), 7.5);
  zn.oz = 6; assert.equal(AP.chkStop(Z, rx, rz, 6, 2.5), null, '경로에서 먼 경찰관');
  zn.oz = 3; zn.told = 1; assert.equal(AP.chkStop(Z, rx, rz, 6, 2.5), null, '검사 끝');
  zn.told = 0; zn.chk = 0; assert.equal(AP.chkStop(Z, rx, rz, 6, 2.5), null, '공사 구역');
  assert.equal(AP.chkStop(undefined, rx, rz, 6, 2.5), null);
  assert.match(src, /chkStop\(globalThis\.__game\?\.traffic\?\.roadworks\?\.zones, rx, rz, ns, STEP\)/); }
// 이륜차 자동 주행은 고속도로(등급 0) 간선으로 길을 찾지 않는다(도로교통법 63조)
assert.match(src, /const NO_MW = new Set\(\['scooter_125'\]\)/); assert.match(src, /noMw && c\.c === 0 && c !== e0/); assert.match(src, /const noMw = NO_MW\.has\(globalThis\.__game\?\.st\?\.car\?\.vid\)/);
console.log('[PASS] autopilot-weather');
