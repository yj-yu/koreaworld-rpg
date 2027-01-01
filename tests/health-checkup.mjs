// 국가건강검진 (city-interact J.checkup): 만 20세 이상, 출생 연도 짝홀이 그해와 같으면 병원 메뉴에 무료 검진, 그해 받으면 다시 안 보임
import assert from 'node:assert/strict';
import fs from 'node:fs';
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
assert.equal(J.checkup.minAge, 20);
assert.ok(J.menu.hosp.some(([n, p]) => n === J.checkup.name && p === 0));
const ci = fs.readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
assert.match(ci, /return \(yNow\(\) - a\) % 2 === yNow\(\) % 2 && d\?\.\[g\.npc\?\.\(\)\?\.life\?\.n\?\.uuid\] !== yNow\(\);/);
assert.match(ci, /filter\(\(\[name\]\) => inSeason\(name\) && wxOk\(name\) && noDrink\(name\) && checkOk\(name\) && otcOk\(name, id\)\)/);
assert.match(ci, /if \(ok\) \{ checkDone\(name\); drank\(name\); \}/);
// 2026년(짝수 해): 1990년생(36세) 대상, 1991년생(35세) 아님
const elig = (y, a) => (y - a) % 2 === y % 2;
assert.equal(elig(2026, 36), true); assert.equal(elig(2026, 35), false); assert.equal(elig(2027, 36), true);
assert.ok(JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'))[J.checkup.name]);
console.log('health-checkup ok');
// 12월 안내 문자(phone.js): 대상자이고 올해 안 받았으면 한 번
{
  const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
  assert.match(ph, /d\.getUTCMonth\(\) === 11 && a >= 20 && \(y - a\) % 2 === y % 2 && ck\[me\.uuid\] !== y && \(sv\.ckN \|\|= \{\}\)\[me\.uuid\] !== y/);
  const T = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')).t;
  assert.ok(T.ckFrom && T.ckRemind);
  console.log('checkup remind ok');
}
