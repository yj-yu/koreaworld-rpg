// 24절기(lib/sun-times.js solarTerm, termDay): 태양 황경 15도 눈금. 한국천문연구원 달력과 맞춰 봄. 삼복(kr-holidays boknal)이 하지, 입추를 씀
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { solarTerm, termDay, TERMS } = await import('../public/lib/sun-times.js');
const { boknal } = await import('../public/lib/kr-holidays.js');
assert.equal(TERMS.length, 24);
const want = { 2025: { 입춘: '0203' }, 2026: { 입춘: '0204', 춘분: '0320', 하지: '0621', 입추: '0807', 동지: '1222' }, 2027: { 춘분: '0321', 입추: '0808' } };
for (const [y, o] of Object.entries(want)) for (const [n, d] of Object.entries(o)) assert.equal(termDay(+y, n), d, y + ' ' + n);
assert.equal(solarTerm(Date.parse('2026-12-22T03:00:00Z')), '동지'); assert.equal(solarTerm(Date.parse('2026-12-23T03:00:00Z')), null);
for (let y = 2025; y <= 2030; y++) { let n = 0; for (let ms = Date.UTC(y, 0, 1, 3); ms < Date.UTC(y + 1, 0, 1); ms += 864e5) if (solarTerm(ms)) n++; assert.equal(n, 24, y + ' has 24 terms'); }
assert.deepEqual(boknal(2027), { cho: '0720', jung: '0730', mal: '0809' });
const J = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8')), en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
for (const n of TERMS) { assert.ok(J.t.terms[n], n); assert.ok(en[J.t.terms[n]], n + ' en'); }
assert.ok(fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8').includes("T.terms?.[n] ? note(T.terms[n]) : '')(sunTerm?.(Date.now()))"));
console.log('solar-terms ok');
