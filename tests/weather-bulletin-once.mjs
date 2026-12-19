// 날씨 특보 한 번(public/news/news.js, gpu-a shots-1213-h 2절): 날씨를 한 번 바꾸면 '게임 날씨: 많은 눈, ... 결빙 주의'가 제목 알림(6차: 뉴스 띠 대신 알림 한 칸, 5분에 하나까지)과 '지금 여기' 카드에 한 번씩만.
// 실제 뉴스 루프(createNews, requestAnimationFrame 0.5 s 묶음)를 가짜 시계로 돌림: 특보 반경(380 m)을 드나들기, 가까운 다른 소식과 1등 바뀜, 같은 시도 안 다른 구로 옮기기에도
// 다시 안 뜸. 날씨가 정말 바뀌면(눈 > 맑음 > 눈, 비) 그때마다 한 번. 덤: 날씨 도장 알림 아이콘은 눈 ❄️, 비 🌧️
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const root = new URL('../', import.meta.url), R = root.pathname.replace(/\/$/, ''), rd = p => readFileSync(new URL(p, root), 'utf8');
const NEWS = process.env.NEWS_JS || '../public/news/news.js';

// 2. 실제 루프
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
let PT = 5e6, T = Date.parse('2026-12-13T14:00:00+09:00');
globalThis.performance = { now: () => PT }; Date.now = () => T;
const mkEl = () => { const cl = new Set(); return { cl, classList: { add: c => cl.add(c), remove: c => cl.delete(c), toggle: (c, v) => ((v ?? !cl.has(c)) ? cl.add(c) : cl.delete(c)), contains: c => cl.has(c) }, style: {}, innerHTML: '', setAttribute() {}, addEventListener() {}, appendChild() {}, append() {}, querySelector: () => null, querySelectorAll: () => [], getContext: () => new Proxy({}, { get: () => () => ({}) }) }; };
globalThis.document = { baseURI: 'file://' + R + '/public/', createElement: mkEl, head: { appendChild() {} }, body: { kids: [], append(...a) { this.kids.push(...a); }, appendChild() {}, classList: { contains: () => false } }, addEventListener() {}, getElementById: () => null };
globalThis.location = { search: '' };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.fetch = async u => ({ ok: true, json: async () => JSON.parse(readFileSync(new URL(u), 'utf8')) });
let raf = null; globalThis.requestAnimationFrame = f => { raf = f; };
globalThis.addEventListener = () => {};
const timers = []; globalThis.setTimeout = () => 0; globalThis.setInterval = () => 0;
const { wxGen, wxId } = await import(NEWS);
// 1. 정체: 날씨 종류가 바뀔 때만 새 특보
{
  const st = { k: null, gen: 0 };
  assert.equal(wxGen(st, 'wxSnow'), 1); assert.equal(wxGen(st, 'wxSnow'), 1, 'same weather, same bulletin');
  assert.equal(wxGen(st, null), 1); assert.equal(wxGen(st, 'wxSnow'), 2, 'snow again after a clear spell is a new bulletin');
  assert.equal(wxGen(st, 'wxRain'), 3);
  assert.equal(wxId('wxSnow', '2026-12-13', '부산', 2), 'wxSnow:2026-12-13:부산:2', 'no district in the id');
}


const W = { mode: 'clear', liveData: { source: 'seoul-offline-fallback' }, setWeather(m) { W.mode = m; } };
const [sx, sz] = toXZ(35.1577, 129.0596), [hx, hz] = toXZ(35.1631, 129.1635);
const G = { st: { pos: { x: sx, z: sz }, mode: 'walk' }, weather: W, heightAt: () => 0 };
const { createNews } = await import(NEWS);
const toasts = [];
await createNews({ G, toXZ, toast: m => toasts.push(m) });
const [tk, here] = document.body.kids;
const skip = ms => { PT += ms; T += ms; }; // 제목 알림은 시작 1분 뒤부터, 5분에 하나까지
skip(6e4);
// 화면에 '새로 뜬' 횟수: 띠는 켜질 때, 카드는 켜질 때나 켜진 채 날씨 특보로 글이 바뀔 때
const shows = { tk: [], here: [] };
let tkN = 0, hereH = '';
const txt = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
const run = (s, step) => {
  for (let i = 0; i < s * 2; i++) {
    PT += 500; T += 500; step?.(i); raf?.();
    const b = here.cl.has('on') ? here.innerHTML : '';
    for (; tkN < toasts.length; tkN++) if (/게임 날씨/.test(toasts[tkN])) shows.tk.push(toasts[tkN]);
    if (b && b !== hereH && /게임 날씨/.test(b)) shows.here.push(txt(b));
    hereH = b;
  }
};
const at = (x, z) => { G.st.pos.x = x; G.st.pos.z = z; };
// 지방 특보 자리는 가까운 구 중심(korea.json reg): 그 안(380 m)에 서야 '지금 여기' 카드
const atWx = () => { const e = G.news.active.find(q => q.k === 'wx'); at(e.x, e.z); };
// 눈으로 한 번: 띠 한 번, 카드 한 번
W.mode = 'snow'; run(20);
assert.equal(shows.tk.length, 1); assert.equal(shows.here.length, 1);
assert.match(shows.tk[0], /^📰 게임 날씨: 많은 눈, 부산 부산진구 서면 결빙 주의/);
// 특보 반경 밖(600 m)으로 나갔다 돌아오기 세 번(약 20초마다, gpu-a 가 본 간격)
for (let k = 0; k < 3; k++) { at(sx + 600, sz); run(10); at(sx, sz); run(10); }
// 가까운 다른 소식(반경 600 m)이 있어 밖에서는 그것이 1등, 안에 들어오면 특보가 다시 1등
G.news.post({ n: '시험 소식', b: '근처 행사', x: sx + 450, z: sz, r: 600 });
for (let k = 0; k < 3; k++) { at(sx + 500, sz); run(10); at(sx, sz); run(10); }
// 같은 시도의 다른 구(해운대)로 옮겨도 같은 눈 특보
at(hx, hz); run(20);
assert.equal(shows.tk.length, 1, 'headline once per weather change: ' + JSON.stringify(shows.tk));
assert.equal(shows.here.length, 1, 'here card once per weather change: ' + JSON.stringify(shows.here));
// 날씨가 정말 바뀌면: 맑음 > 눈(새 특보 한 번), 비(한 번)
W.mode = 'clear'; run(10); skip(3e5); W.mode = 'snow'; run(2); atWx(); run(18);
assert.equal(shows.tk.length, 2); assert.equal(shows.here.length, 2);
skip(3e5); W.mode = 'rain'; run(2); atWx(); run(18);
assert.equal(shows.tk.length, 3); assert.match(shows.tk[2], /📰 게임 날씨: 큰비/); assert.equal(shows.here.length, 3);
{ const e = G.news.active.find(q => q.k === 'wx'); for (let k = 0; k < 2; k++) { at(e.x + 600, e.z); run(10); at(e.x, e.z); run(10); } }
assert.equal(shows.tk.length, 3); assert.equal(shows.here.length, 3, 'still once after the change');

// 3. 날씨 도장 아이콘(city-discovery.js): 눈 ❄️, 비 🌧️, ☔ 는 카드 제목에만
const cd = rd('public/journey/city-discovery.js');
assert.ok(cd.includes('`❄️ ${name} 날씨 도장: 눈 속을 1분 걸었어요!') && cd.includes('`🌧️ ${name} 날씨 도장: 빗속을 1분 걸었어요!'));
assert.ok(!/`☔ \$\{name\} 날씨 도장/.test(cd));
const en = JSON.parse(rd('public/i18n/en.json'));
assert.equal(en['❄️ {0} 날씨 도장: 눈 속을 1분 걸었어요! +{1} XP, {2}원'], '❄️ {0} weather stamp: you walked 1 minute in the snow! +{1} XP, {2} won');
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/news/news.js')));

console.log(`[PASS] weather bulletin once: real news loop (0.5 s), Busan snow shows the headline (one notice, no ticker) and the 'here' card once; walking out of the 380 m radius and back (3x), a nearby event taking first place (3x) and moving to another Busan district do not repeat it; clear > snow and rain each give exactly one new bulletin; snow stamp toast icon is ❄️ (rain 🌧️)`);
process.exit(0);
