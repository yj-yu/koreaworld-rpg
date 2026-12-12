// 어린이보호구역 30 km/h (도로교통법 제12조): 서울은 school-zones.json 사각형 안 좁은 차도, 지방은 학교 앞 길(school-runs.js e.szR)
import assert from 'node:assert/strict';
import fs from 'node:fs';

const src = fs.readFileSync('src/traffic/index.js', 'utf8'), sr = fs.readFileSync('public/traffic-ext/school-runs.js', 'utf8');
assert.match(src, /const SZ_V = 30 \/ 3\.6/);
assert.match(src, /fetch\(assetUrl\('data\/school-zones\.json'\)\)/);
assert.match(src, /function schoolZone\(e\) \{\n    if \(e\.szR\) return true;/);
assert.match(src, /if \(!\(e\.w >= 16\)\) for \(let sv = 0; sv <= e\.L; sv \+= 10\)/, 'narrow carriageways only, like the red paint');
assert.match(src, /if \(!ag\.pursuit && !ag\.sr && !ag\.emg && !ag\.police && schoolZone\(e\)\) sp = Mmin\(sp, SZ_V\);/);
assert.match(src, /schoolZones: \{ cells: szG\.size, edges: szN \}/);
assert.match(sr, /for \(const e of pathTo\(g, ctx\)\) e\.szR = 1;/);
// 사각형 판정과 같은 식: 긴 축과 짧은 축 반길이 안
const Z = JSON.parse(fs.readFileSync('public/data/school-zones.json', 'utf8')), q = Z[0];
const inR = (x, z) => { const dx = x - q[0], dz = z - q[1]; return Math.abs(dx * q[2] + dz * q[3]) <= q[4] && Math.abs(dz * q[2] - dx * q[3]) <= q[5]; };
assert.ok(inR(q[0], q[1]) && inR(q[0] + q[2] * (q[4] - 1), q[1] + q[3] * (q[4] - 1)) && !inR(q[0] + q[2] * (q[4] + 5), q[1] + q[3] * (q[4] + 5)));
assert.ok(Z.length > 500, 'Seoul zones');
console.log('[PASS] school zones 30 km/h');
