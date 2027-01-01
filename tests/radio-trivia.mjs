// 라디오 지역 상식(public/journey/trivia-core.js, city-discovery.js songBreak, music/player.js 곡 사이 koop:song-break):
// 폰 음악이 곡 사이(음원 재생 완료)에 신호를 보내면 광역시 안일 때 그 도시의 출처 있는 사실 한 가지를 라디오 칸에(12 s), 알림 설정 '모두'일 때만.
// 사실마다 출처 기관과 주소, 확인 날짜. 도시마다 차례로 돌며 저장. 영어 화면은 문장별 번역
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const TC = await import('../public/journey/trivia-core.js');
const { TRIVIA, TRIVIA_CITIES, SOURCES, createTrivia, card } = TC;

// 1. 자료: 도시마다 3개 넘게, 출처 주소와 확인 날짜, 쉼표 없는 한국어 문장, 회사 이름 없음
assert.deepEqual(TRIVIA_CITIES, ['부산', '대구', '인천', '광주', '대전', '울산']);
for (const c of TRIVIA_CITIES) assert.ok(TRIVIA.filter(f => f.city === c).length >= 3, c);
const srcNames = new Set(Object.values(SOURCES).map(s => s[0]));
for (const f of TRIVIA) {
  assert.ok(TRIVIA_CITIES.includes(f.city));
  assert.ok(srcNames.has(f.src), f.text);
  assert.match(f.url, /^https:\/\/[a-z0-9.-]+\.(go\.kr|or\.kr|aks\.ac\.kr|kr|org|com)\//, f.url);
  assert.equal(f.checked, '2026-12-13');
  assert.ok(!f.text.includes(','), 'no comma in Korean UI text: ' + f.text);
  assert.ok(/\d/.test(f.text), 'each fact carries a checkable year or number: ' + f.text);
  assert.ok(/요\.$/.test(f.text));
}
assert.equal(new Set(TRIVIA.map(f => f.text)).size, TRIVIA.length, 'no duplicates');
for (const [, url] of Object.values(SOURCES)) assert.ok(url.startsWith('https://'));

// 2. 차례: 도시마다 돌고(저장), 망가진 저장은 새로
{
  const sv = { trivia: [1] }, t = createTrivia(sv), L = t.of('부산');
  assert.deepEqual(sv.trivia, {});
  const got = Array.from({ length: L.length + 1 }, () => t.next('부산'));
  assert.deepEqual(got.slice(0, L.length), L); assert.equal(got[L.length], L[0], 'wraps around');
  assert.equal(sv.trivia.부산, 1);
  assert.equal(t.next('서울'), null); assert.equal(t.next('강릉'), null);
  assert.equal(createTrivia({ trivia: { 부산: 2 } }).next('부산'), L[2], 'resumes from save');
  assert.equal(createTrivia({ trivia: { 부산: -4 } }).next('부산'), L[0]);
  const c = card('부산', L[0]);
  assert.equal(c.title, '📻 부산 이야기'); assert.deepEqual(c.lines.map(l => l.icon), ['💡', '📚']); assert.equal(c.lines[1].text, `출처: ${L[0].src}`);
}

// 3. 게임: city-discovery 가 koop:song-break 를 받아 라디오 칸에
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const els = [], timers = [], ls = {};
const el = () => { const cl = new Set(), e = { classList: { add: c => cl.add(c), remove: c => cl.delete(c), toggle() {}, contains: c => cl.has(c) }, cl, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {} }; els.push(e); return e; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = (fn, ms) => (timers.push([fn, ms]), timers.length); globalThis.clearTimeout = () => {};
globalThis.setInterval = () => ({ unref() {} });
globalThis.addEventListener = (t, f) => { (ls[t] ||= []).push(f); }; globalThis.removeEventListener = () => {};
const [bx, bz] = toXZ(35.1577, 129.0596);
const G = { st: { pos: { x: bx, z: bz }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: () => 0 };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: () => {}, toXZ, G, reward: () => {}, teleport: () => {} });
const radio = els.find(e => e.id === 'journey-radio');
assert.ok(radio && ls['koop:song-break']?.length === 1, 'listens for the phone song break');
const brk = () => ls['koop:song-break'][0]({ detail: { song: 'x' } });
const busan = TRIVIA.filter(f => f.city === '부산');
cd.setToastLevel('all'); brk();
assert.ok(radio.cl.has('on'));
assert.ok(radio.innerHTML.includes('📻 부산 이야기') && radio.innerHTML.includes(busan[0].text) && radio.innerHTML.includes(`출처: ${busan[0].src}`), radio.innerHTML);
assert.ok(timers.some(([, ms]) => ms === TC.SHOW_MS), 'shown for 12 s');
brk(); assert.ok(radio.innerHTML.includes(busan[1].text), 'next fact at the next break');
assert.equal(JSON.parse(mem.get([...mem.keys()].find(k => mem.get(k).includes('"trivia"')))).trivia.부산, 2, 'order saved');
// 알림 정도: 조용히,끔이면 안 보이고 차례도 그대로
for (const lv of ['quiet', 'off']) { cd.setToastLevel(lv); radio.cl.delete('on'); assert.equal(cd.songBreak(bx, bz), null); assert.ok(!radio.cl.has('on'), lv); }
cd.setToastLevel('all');
// 서울, 광역시 아닌 지방 도시는 없음
assert.equal(cd.songBreak(0, 0), null);
const [gx, gz] = toXZ(37.7519, 128.8761);
assert.equal(cd.songBreak(gx, gz), null, 'Gangneung is not a metro city');
// 대전 사실은 대전에서
const [dx, dz] = toXZ(36.3504, 127.3845);
assert.equal(cd.songBreak(dx, dz)?.city, '대전');

// 4. 폰: 곡이 끝날 때, 지역 상식 켜짐(기본)일 때만 신호, 소리를 잠깐 줄임, 음악 화면에 스위치
const ph = rd('public/phone/phone.js'), J = JSON.parse(rd('public/data/phone.json'));
const { createPlayer, tracks } = await import('../public/music/player.js');
let media, breakCount = 0, restore;
class Recording extends EventTarget {
  constructor() { super(); media = this; }
  play() { this.paused = this.ended = false; this.dispatchEvent(new Event('playing')); }
  pause() { this.paused = true; this.dispatchEvent(new Event('pause')); }
  end() { this.ended = true; this.dispatchEvent(new Event('ended')); }
}
const sound = createPlayer({
  document: Object.assign(new EventTarget(), {baseURI:'https://localhost/game/'}),
  localStorage, Audio:Recording, CustomEvent, addEventListener(){},
  dispatchEvent(e) { assert.equal(e.type,'koop:song-break'); breakCount++; brkWithDetail(e); },
  setTimeout(fn, ms) { assert.equal(ms,9000); restore = fn; return 1; },
  clearTimeout() { restore = null; },
});
function brkWithDetail(e) { ls['koop:song-break'][0](e); }
assert.equal(media,undefined,'no download before first play');
sound.start(0);
assert.equal(media.src,'https://localhost/game/music/spring.mp3');
media.currentTime=151;
media.dispatchEvent(new Event('timeupdate'));
assert.equal(breakCount,0,'do not interrupt a recording after an arbitrary 150 seconds');
media.end();
assert.equal(breakCount,1);
assert.equal(sound.state().index,1);
assert.equal(media.volume,.15,'duck only when a local fact was shown');
restore();
assert.equal(media.volume,.5,'nine second break');
cd.setToastLevel('quiet');
media.end();
assert.equal(breakCount,2);
assert.equal(media.volume,.5,'nothing displayed');
cd.setToastLevel('all');
mem.set('seoulworld-rpg.phone.v1','{"triv":0}');
media.end();
assert.equal(breakCount,2,'phone opt-out');
mem.delete('seoulworld-rpg.phone.v1');
sound.start(tracks.length-1,'radio');
media.end();
assert.equal(breakCount,2,'the dashboard does not show the phone trivia card');
assert.equal(sound.state().index,0);
sound.start(1);
sound.repeat();
media.end();
assert.equal(breakCount,3);
assert.equal(sound.state().index,1);
sound.pause();
assert.equal(media.volume,.5,'pause restores gain even in the middle of a break');
assert.equal(restore,null);
assert.ok(ph.includes('sv.triv = sv.triv === 0 ? 1 : 0; save(); refresh();') && ph.includes("role=switch aria-checked=${sv.triv !== 0}"));
assert.equal(J.t.triv, '📻 곡 사이 지역 상식'); assert.ok(J.t.trivNote.includes('출처'));
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/trivia-core.js') + ph));

// 5. 영어 화면
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
for (const f of TRIVIA) {
  const en = tr(f.text);
  assert.ok(en !== f.text && !/[가-힣]/.test(en), 'English fact: ' + f.text + ' -> ' + en);
  // 같은 해,수치: 달(N월)은 영어 달 이름, 그 밖의 수는 그대로(2층은 double-deck, 5.18 은 May 18)
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  for (const [, n, mo] of f.text.matchAll(/(\d+(?:\.\d+)?)(월)?/g)) {
    const want = mo ? MON[+n - 1] : ({ 2: 'double-deck', '5.18': 'May 18' })[n] || n;
    assert.ok(en.includes(want), `same number ${n}${mo || ''} (${want}): ${en}`);
  }
  const s = tr(`출처: ${f.src}`); assert.ok(s.startsWith('Source: ') && !/[가-힣]/.test(s), s);
}
for (const c of TRIVIA_CITIES) { const t = tr(`📻 ${c} 이야기`); assert.ok(/trivia$/.test(t) && !/[가-힣]/.test(t), t); }
assert.equal(tr(J.t.triv), '📻 City trivia between songs');

console.log(`[PASS] radio trivia: ${TRIVIA.length} sourced facts (${TRIVIA_CITIES.length} metro cities, ${srcNames.size} sources, checked ${TRIVIA[0].checked}); the phone's song break (ended, ducks the music 9 s for visible notices, on by default with a switch) shows one fact plus its source in the radio box for 12 s in a metro city when notices are 'all'; facts rotate per city and the order is saved; Seoul and non-metro cities stay quiet; English shows each fact with the same numbers`);
process.exit(0);
