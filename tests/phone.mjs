// 인게임 스마트폰 계약: phone.json 문구 키, 앱 목록, 요금표가 src/phone/index.js와 맞는지 확인
import assert from 'node:assert/strict';
import fs from 'node:fs';

const J = JSON.parse(fs.readFileSync('public/data/phone.json', 'utf8'));
const src = fs.readFileSync('src/phone/index.js', 'utf8');
const used = new Set([...src.matchAll(/\bT\.(\w+)/g)].map(m => m[1]).concat([...src.matchAll(/\bf\('(\w+)'/g)].map(m => m[1])));
for (const k of used) assert.ok(k in J.t, `phone.json t.${k} missing`);
const appIds = J.apps.map(a => a[0]);
const block = src.slice(src.indexOf('const APPS = {'), src.indexOf('function render()'));
const defined = [...block.matchAll(/^ {4}(\w+): \[/gm)].map(m => m[1]);
assert.deepEqual([...appIds].sort(), [...defined].sort(), 'phone.json apps and APPS must match');
for (const k of ['sub', 'bus', 'bike', 'taxi', 'gift']) assert.ok(Number.isInteger(J.fare[k]) && J.fare[k] > 0, `fare.${k}`);
assert.equal(J.dir.length, 8);
for (const [k] of J.t.jobs) assert.ok(['taxi', 'delivery', 'bus'].includes(k), `job kind ${k}`);
// 메인 진입 코드에는 폰 지연 로드 한 줄만 있어야 한다 (부팅 JS 예산)
const main = fs.readFileSync('src/main.js', 'utf8');
assert.ok(/import\('\.\/phone\/index\.js'\)/.test(main), 'phone must stay a lazy import');
assert.ok(!/from '\.\/phone\//.test(main), 'phone must not be statically imported');
console.log(`[PASS] phone: ${appIds.length} apps, ${used.size} text keys`);
