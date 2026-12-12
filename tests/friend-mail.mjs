// 친구 엽서(public/journey/friend-mail.js): 게임 주(KST ISO 주)마다 한 번, 게임을 90초 한 뒤 다른 광역시의 지어낸 친구(이름 없음)가 그 도시 명소 하나를 권하는 알림.
// 실제 0.5 s 폴로 돌려 알림 설정(모두,조용히,끔)을 따르는지 봄. J 카드 버튼은 그 명소로 순간이동. 안내, 영어
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const root = new URL('../', import.meta.url), rd = p => readFileSync(new URL(p, root), 'utf8');
const { MAIL_CITIES, MAIL_FRIENDS, MAIL_DELAY_S, pickMail, createFriendMail } = await import('../public/journey/friend-mail.js');
const { isoWeek } = await import('../public/journey/challenge-core.js');
const { isReward } = await import('../public/journey/toast-level.js');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];

// 1. 자료와 core
assert.deepEqual(MAIL_CITIES, ['부산', '대구', '인천', '광주', '대전', '울산']);
for (const c of MAIL_CITIES) {
  const [icon, msgs] = MAIL_FRIENDS[c];
  assert.equal([...new Intl.Segmenter().segment(icon)].length, 1);
  assert.equal(msgs.length, 2);
  for (const m of msgs) {
    assert.ok(!m.includes(','), 'no comma (English splits on ", "): ' + m);
    assert.ok(/요[!.]?$|요!$/.test(m) && m.length <= 40 && !/[A-Za-z0-9]/.test(m), 'short and polite: ' + m);
    for (const b of ['돈', '지갑', '해라', '하냐', '놈']) assert.ok(!m.includes(b), m);
  }
}
const cities = MAIL_CITIES.map(id => ({ id, spots: [1, 2, 3].map(i => ({ id: `${id}/s${i}`, name: `${id} 명소${i}`, x: i, z: 0 })) }));
{
  const a = pickMail(10, '부산', cities), b = pickMail(10, '부산', cities);
  assert.deepEqual(a, b, 'same week, same postcard');
  for (let w = 1; w <= 53; w++) assert.notEqual(pickMail(w, '대구', cities).city, '대구', 'never from the city you are in');
  assert.equal(new Set(Array.from({ length: 10 }, (_, w) => pickMail(w, null, cities).city)).size, 6, 'friends take turns');
  const p = pickMail(7, null, cities, id => id !== '대구/s2');
  assert.equal(p.city, '대구'); assert.equal(p.spot, '대구/s2', 'an unstamped sight first');
  assert.ok(pickMail(4, null, cities, () => true).spot, 'all stamped: still a sight');
  assert.equal(pickMail(1, '부산', [{ id: '부산', spots: cities[0].spots }]), null, 'no other city: none');
  assert.equal(pickMail(1, null, [{ id: '부산', spots: [] }, cities[1]]).city, '대구', 'cities without sights skipped');
  const sv = { mail: 'bad' }, m = createFriendMail(sv), wk = { key: '2026-W51', week: 51 };
  assert.equal(sv.mail, null);
  assert.equal(m.due(wk, MAIL_DELAY_S - 1, null, cities), null, 'not right at load');
  const d = m.due(wk, MAIL_DELAY_S, null, cities, () => false, 7);
  assert.ok(d && sv.mail.week === '2026-W51' && sv.mail.at === 7 && sv.mail.spot === d.spot);
  assert.equal(m.due(wk, 999, null, cities), null, 'once a week');
  assert.equal(m.due({ key: '2026-W52', week: 52 }, 999, null, cities).city, pickMail(52, null, cities).city, 'next week, next postcard');
}

// 2. 게임: 실제 0.5 s 폴로 (5초씩 건너뜀)
const MON = Date.UTC(2026, 11, 14, 1); // KST 월요일 10시
let T = MON; Date.now = () => T;
const el = () => ({ classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {} });
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {};
let tick = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) tick = fn; return { unref() {} }; };
globalThis.addEventListener = () => {}; globalThis.removeEventListener = () => {};
const all = [], tps = [];
const G = { st: { pos: { x: 0, z: 0 }, mode: 'walk' }, env: { tod: 'noon' }, heightAt: () => 0 };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const mk = () => createCityDiscovery({ toast: m => all.push(m), toXZ, G, reward: () => {}, teleport: (x, z, l) => tps.push([x, z, l]) });
let cd = mk();
assert.ok(tick, 'the 0.5 s poll');
const mails = () => all.filter(m => m.startsWith('💌'));
const play = s => { for (let i = 0; i < s; i += 5) { T += 5e3; tick(); } };
assert.ok(rd('public/journey/city-discovery.js').includes('safe.checkWx(G.st.pos.x, G.st.pos.z); safe.checkMail(G.st.pos.x, G.st.pos.z);'), 'polled');
const bs = cd.core.cities.find(c => c.name === '부산'), BS = bs.regions[0];
G.st.pos = { x: BS.x, z: BS.z };
// 처음 85초: 없음
assert.equal(cd.mailCard().title, '💌 친구 엽서');
play(85); assert.deepEqual(mails(), []);
// 90초 뒤: 부산이 아닌 광역시 친구의 엽서 하나
play(10);
const wk = isoWeek(T), exp = pickMail(wk.week, '부산', cd.core.cities, id => !!cd.core.saved.spots?.[id]);
assert.ok(exp.city !== '부산');
assert.deepEqual(mails(), [`💌 ${exp.city} 친구의 엽서: ${exp.msg} ➡️ ${exp.name} (J 창에서 바로 가기)`]); assert.ok(!isReward(mails()[0]), 'an ambient notice');
play(600); assert.equal(mails().length, 1, 'once a week');
assert.equal(JSON.parse(mem.get('koreaCityStamps')).mail.week, wk.key, 'saved');
// J 카드: 이 주 엽서, 버튼은 그 명소로
let card = cd.mailCard(T);
assert.equal(card.title, `💌 ${exp.city} 친구의 엽서`); assert.equal(card.got, false);
assert.equal(card.desc, `${MAIL_FRIENDS[exp.city][0]} <span>${exp.msg}</span><br>➡️ <span>${exp.name}</span>`);
card.go(); assert.deepEqual(tps[0], [exp.x, exp.z, exp.name]);
cd.core.saved.spots[exp.spot] = T; card = cd.mailCard(T);
assert.ok(card.got && card.desc.endsWith(' ✅'), 'visited');
// 다시 불러와도(같은 주) 안 옴
all.length = 0; cd = mk(); play(200); assert.deepEqual(mails(), []);
// 다음 주, 알림 '조용히': 알림은 숨고 엽서는 옴(카드). 90초 전에는 지난 엽서
T = MON + 7 * 864e5; cd = mk(); cd.setToastLevel('quiet'); all.length = 0;
assert.equal(cd.mailCard(T).title, `💌 ${exp.city} 친구의 지난 엽서`);
play(95);
assert.deepEqual(mails(), []); assert.equal(cd.mail.last.week, isoWeek(T).key, 'delivered quietly');
assert.equal(cd.mailCard(T).title, `💌 ${cd.mail.last.city} 친구의 엽서`);
// 그다음 주, '끔': 숨김, 카드에는 있음
T = MON + 14 * 864e5; cd = mk(); cd.setToastLevel('off'); all.length = 0; play(95);
assert.deepEqual(mails(), []); assert.equal(cd.mail.last.week, isoWeek(T).key);
cd.setToastLevel('all');
// 연결
assert.ok(rd('public/quests/quests.js').includes("if (cd.mailCard) { const v = cd.mailCard(); addCard(v.got, v.title, v.desc, v.go ? [['✉️ 엽서 명소로'"));
assert.ok(rd('public/journey/guide-core.js').includes("add('mail', '💌 친구 엽서', ["));

// 3. 영어
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
const lines = ['💌 친구 엽서', '<span>게임 한 주에 한 번 다른 광역시 친구가 엽서로 명소 하나를 알려 줘요</span>'.replace(/<\/?span>/g, ''), '✉️ 엽서 명소로'];
for (const c of MAIL_CITIES) {
  const city = cd.core.cities.find(q => q.id === c);
  lines.push(`💌 ${c} 친구의 엽서`, `💌 ${c} 친구의 지난 엽서`);
  for (const msg of MAIL_FRIENDS[c][1]) for (const s of city.spots) lines.push(`💌 ${c} 친구의 엽서: ${msg} ➡️ ${s.name} (J 창에서 바로 가기)`);
}
for (const s of lines) assert.ok(!/[가-힣]/.test(tr(s)), s + ' > ' + tr(s));
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/friend-mail.js')));

console.log(`[PASS] friend mail: ${MAIL_CITIES.length} made-up friends (no names) in the metro cities, one postcard per game week (KST ISO week) after ${MAIL_DELAY_S} s of play, never from the city you are in, an unstamped sight first, same week same card; real 0.5 s poll: notice follows the toast setting (all / quiet and off deliver to the card only), no repeat after reload; J card with last week's postcard and a jump to the sight; guide; English for every city, message and sight (${lines.length} lines)`);
