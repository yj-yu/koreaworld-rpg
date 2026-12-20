// 시뮬레이션의 날짜, 시각은 한국 시각으로 (브라우저 시간대에 따라 달, 날, 시각이 바뀌지 않게).
// 로컬 시간대 메서드(getHours, getDay, getMonth, getDate)는 화면 표시용 몇 곳만 허용
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
// Use slash-separated repository paths for the allowlist on every host.
import { join } from 'node:path/posix';
const ALLOW = new Set(['public/ui/menu.js', 'public/gov/gov.js', 'public/space/space.js', 'public/phone/phone.js']);
const DIRS = ['src', 'public/npc', 'public/traffic-ext', 'public/app-ext', 'public/lib', 'public/news', 'public/god', 'public/ui', 'public/gov', 'public/phone', 'public/economy', 'public/interact'];
const bad = [];
function walk(dir) {
  // An unreadable source directory must fail the check, not drop coverage.
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) walk(file);
    else if (file.endsWith('.js') && !ALLOW.has(file)) {
      if (/\.get(Hours|Day|Month|Date)\(\)/.test(readFileSync(file, 'utf8'))) bad.push(file);
    }
  }
}
for (const d of DIRS) walk(d);
assert.deepEqual(bad, [], 'local-time date methods in simulation code: ' + bad.join(', '));
// 지방 도시철도 날씨, 택시 날씨의 달 기본값은 한국 시각
for (const p of ['public/npc/regional-crowd.js', 'public/traffic-ext/regional.js']) assert.match(readFileSync(p, 'utf8'), /mon = new Date\(Date\.now\(\) \+ 9 \* 36e5\)\.getUTCMonth\(\) \+ 1\)/, p);
console.log('kst-dates OK');
