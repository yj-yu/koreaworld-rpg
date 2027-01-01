// 하루 일기 (public/god/night.js) 줄 만들기와 영어 키
import assert from 'node:assert/strict';
import fs from 'node:fs';
const N = await import('../public/god/night.js');
const need = new Set(['lonely', 'low', 'st_money']), dy = '2026-12-19';
assert.ok(N.isNight(22.5) && N.isNight(1) && !N.isNight(21.9) && !N.isNight(4));
const names = { a: '김하나', b: '이두리', c: '박세나' };
const base = { uuid: 'me', dy, need, name: u => names[u] };
// 소원을 이루고 마음이 가벼워진 날
let d = N.diary({ ...base, s: { w: { me: dy }, t: { me: [dy, '좋은 날을 사진으로 남겼습니다'] }, vt: { a: [dy, 'open', 'me'], b: [dy, 'note', 'other'], c: ['2026-12-18', 'open', 'me'] } }, sit0: 'lonely', sit: 'ok', log: [['08:00', '깃들었다'], ['12:00', '😋 맛있는 한 끼'], ['13:00', '😋 맛있는 한 끼']], tom: ['7:30', '출퇴근길'] });
assert.deepEqual(d.lines.map(l => l[0]), ['wish', 'open', 'log'], 'wish, this body visit only, one log line once');
assert.equal(d.mind, 'eased'); assert.equal(d.end, 'e1'); assert.deepEqual(d.tom, ['7:30', '출퇴근길']);
// 아무것도 못 하고 여전히 힘든 날
d = N.diary({ ...base, s: {}, sit0: 'low', sit: 'low', log: [] });
assert.equal(d.mind, 'still'); assert.equal(d.end, 'e3'); assert.equal(d.lines.length, 0);
// 남을 찾아가기만 한 평범한 날
d = N.diary({ ...base, s: { vt: { a: [dy, 'note', 'me'] } }, sit0: 'ok', sit: 'ok', log: [] });
assert.equal(d.end, 'e5'); assert.equal(d.mind, '');
d = N.diary({ ...base, s: {}, sit0: 'ok', sit: 'ok', log: [] }); assert.equal(d.end, 'e4');
// 줄은 넷까지
d = N.diary({ ...base, s: {}, sit0: 'ok', sit: 'ok', log: ['a', 'b', 'c', 'd', 'e', 'f'].map(x => ['1', x]) }); assert.equal(d.lines.length, 4);
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
for (const v of Object.values(N.T)) assert.ok(en[v], 'en key ' + v);
d = N.diary({ ...base, s: {}, sit0: 'low', sit: 'low', mood: 75, log: [] }); assert.equal(d.mind, 'still2'); assert.equal(d.end, 'e6', 'fine day but heavy heart is not a hard day');
// 소원 답장 (wish.js w.rp): 사람에게 연락하는 소원에만, 영어 있음
const W = JSON.parse(fs.readFileSync(new URL('../public/data/god/wishes.json', import.meta.url)));
const rps = Object.values(W.w).flat().filter(x => x?.rp);
assert.ok(rps.length >= 5); for (const x of rps) { assert.ok(['f', 'nb', 'c'].includes(x.to) && x.k === 'meet', x.t); assert.ok(en[x.rp], 'en ' + x.rp); }
console.log('[PASS] night diary lines, ends, en keys');
