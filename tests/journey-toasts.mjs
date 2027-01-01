// 여정 알림 정도: 모두 / 조용히(도장,보상만) / 끔. 저절로 뜨는 것(0.5 s 폴, tick, 그 안에서 걸어 둔 타이머)만 거르고 버튼 대답은 늘 보임,
// 보상은 그대로, 라디오 칸,도시 퀴즈,도시 배너, 코드 안 모든 알림 틀 분류(도장이 조용히에서 숨지 않게), localStorage 저장, J 창 카드, 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { allow, isReward, readLevel, writeLevel, TOAST_KEY, LEVELS } = await import('../public/journey/toast-level.js');

// 1. 규칙
assert.deepEqual(LEVELS, ['all', 'quiet', 'off']);
for (const lv of LEVELS) assert.equal(allow(lv, '아무 말', false), true, 'button replies always show');
assert.equal(allow('all', '🧺 오늘은 구포시장 장날', true), true);
assert.equal(allow('quiet', '🧺 오늘은 구포시장 장날', true), false); assert.equal(allow('quiet', '📍 숨은 명소 발견: x (1/5) +15 XP', true), true);
assert.equal(allow('off', '📍 숨은 명소 발견: x (1/5) +15 XP', true), false);
// 코드 안 모든 알림 틀: 조용히에서 보일 것(도장,보상)과 숨길 것(안내)을 손으로 나눈 표와 맞아야 함. 틀이 새로 생기면 이 표에 넣어야 함
const src = fs.readFileSync(path.join(ROOT, 'public/journey/city-discovery.js'), 'utf8');
const tpl = [...src.matchAll(/toast\??\.?\((?:[^`'()]*\?\s*)?[`']([^`']+)[`']/g)].map(m => m[1]);
const asX = t => t.replace(/\$\{[^}]*\}?/g, 'X'), as1 = t => t.replace(/\$\{[^}]*\}?/g, '1');
assert.ok(tpl.length >= 40, 'found toast templates: ' + tpl.length);
const HINT = [/^지금은 자리를 양보할 수 없어요\.$/,
  /^📸 사진 명소 X: F2/, /\(계절 연출\)$/, /^🧺 오늘은 X 장날/, /지금 축제 기간/, /^🏮 X 열렸어요/, /^🧭 /, /^📋 /, /^🧠 /, /^🏔️ X: 높은 곳/, /^🚌 X 시티 투어 출발/, /^🚌 X 시티 투어 그만둠/, /^🚌 X 투어 이어가기 X\/X, 다음 X$/, /^⏸ X 투어 저장, X\/X곳 방문$/,
  /^📮 X: Shift\+P/, /^📮 엽서/, /^🌅 X: 해돋이 명소/, /^🌇 X: 해넘이 명소/, /^📤 /, /^📥 /, /^🔔 |^🔕 |^🚫 /, /^X$/,
  /^X X: Shift\+T 로 X (맛보기|한 그릇 더)$/, /^😋 맛보기는 /, /^X X 한 그릇 더 \(맛보기 기록은 그대로예요\)$/,
  /^진행 중인 투어를 먼저 마치거나 중단하세요\.$/,
  /^X X, 전국 도시에서 X 맛보기$/, /^시장이나 골목 가까이에서 걸을 때 맛볼 수 있어요\.$/, /^이 도시에 돌아오면 길을 안내할게요\.$/,
  /^🖼️ X: F2 사진 모드로 구도 잡기$/, /^🖼️ X 구도를 잡았어요 \(앨범에 있어요\)$/,
  /^🧺 X 노점: Shift\+H 로 흥정해 보기$/, /^🤝 흥정은 장날 노점 가까이에서 걸을 때 Shift\+H$/, /^🙋 X$/, /^🧑‍🌾 X$/, /^🤝 흥정: X X X원 > X원 \(X원 깎음\)$/,
  /^🦸 X: Shift\+R 로 말 걸기$/, /^🗨️ X의 말: X$/, /^📝 X 부탁 \((1|X)\/X\): X$/, /^🦸 동네 영웅은 광역시 /,
  /^🌙 X 밤참 길: 노점 X곳을 차례로 들르면 밤참 도장 \(미니맵 점선\)$/, /^➡️ 다음 노점: X X$/,
  /^💌 X 친구의 엽서: X ➡️ X \(J 창에서 바로 가기\)$/];
const unknown = [];
for (const t of tpl) {
  const hint = HINT.some(r => r.test(asX(t))), rew = isReward(as1(t));
  if (rew && hint) unknown.push('both: ' + asX(t));
  if (!rew && !hint) unknown.push('unclassified: ' + asX(t));
}
assert.deepEqual(unknown, [], 'every toast template is a stamp/reward or a known hint');
assert.ok(isReward('🚇 역 수집: 연산 (부산 1호선 2/40)') && isReward('🚌 부산 시티 투어 2/4: 광안리 도착! 다음 해운대 1.2km'), 'stamp toasts without XP');
// 저장
{ const m = new Map(), st = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  assert.equal(readLevel(st), 'all'); assert.equal(writeLevel('loud', st), false); assert.equal(writeLevel('quiet', st), true); assert.equal(m.get(TOAST_KEY), 'quiet'); assert.equal(readLevel(st), 'quiet');
  m.set(TOAST_KEY, 'garbage'); assert.equal(readLevel(st), 'all'); assert.equal(readLevel({ getItem() { throw new Error('blocked'); } }), 'all'); }

// 2. 게임
const made = [];
const el = tag => { const cls = new Set(), e = { tag, classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {}, querySelector: () => null, addEventListener() {} }; made.push(e); return e; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
// 타이머는 모아 두었다가 폴 밖에서 돌림(걸 때 ambient 를 기억하는지 봄)
const timers = []; globalThis.setTimeout = (fn, ms) => { timers.push([fn, ms]); return timers.length; }; globalThis.clearTimeout = () => {};
const flush = () => { while (timers.length) timers.shift()[0](); };
let poll = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
const env = { tod: 'noon' }, st = { mode: 'walk', onGround: true, camYaw: 0, pos: { x: 0, z: 0 } };
const mkG = () => { const G = { st, env, map: { dest: null }, heightAt: () => 0 }; Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) }); Object.defineProperty(G, 'weather', { get: () => ({}) }); return G; };
const toasts = [], rewards = [];
const { createCityDiscovery, REWARD } = await import('../public/journey/city-discovery.js');
const G1 = mkG();
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G: G1, reward: (x, w) => rewards.push([x, w]) });
assert.equal(cd.toastLevel, 'all');
const ij = cd.sun.spots.find(s => s.name === '이기대'), jd = cd.sun.spots.find(s => s.name === '정동진');
const at = (s, dx = 20) => { st.pos.x = s.x + dx; st.pos.z = s.z; };
// 모두: 이기대 안내 알림(사진, 해돋이, 엽서)이 보임
at(ij); poll(); flush();
assert.ok(toasts.some(t => t.startsWith('🌅 이기대: 해돋이 명소')) && toasts.some(t => t.startsWith('📮 이기대')), 'all: hints show');
// 조용히: 버튼 대답은 보이고, 안내는 숨고, 도장은 보임
cd.setToastLevel('quiet'); assert.equal(toasts.at(-1), '🔕 여정 알림: 도장과 보상만 보여요 (라디오, 퀴즈, 안내 숨김)'); assert.equal(mem.get(TOAST_KEY), 'quiet');
st.pos.x = 0; st.pos.z = 0; poll(); flush();
let n0 = toasts.length;
at(jd); poll(); flush();
assert.equal(toasts.slice(n0).filter(t => t.startsWith('🌅 정동진: 해돋이 명소')).length, 0, 'quiet: sunrise hint hidden');
env.tod = 'morning'; st.camYaw = -Math.PI / 2; poll(); poll(); poll(); flush();
assert.ok(toasts.slice(n0).some(t => t.startsWith('🌅 해돋이 도장: 정동진')), 'quiet: the stamp shows'); assert.deepEqual(rewards.at(-1), REWARD.sun);
// 조용히: 완성 알림(폴에서 걸어 둔 타이머, 폴 밖에서 돎)도 보임
for (const s of cd.sun.spots) if (s.name !== '경포대') cd.sun.saved[s.id] = cd.sun.saved[s.id] || 1;
const gp = cd.sun.spots.find(s => s.name === '경포대'); n0 = toasts.length;
at(gp, 0); poll(); poll(); poll(); flush();
assert.ok(toasts.slice(n0).some(t => t.startsWith('🏆 해돋이, 해넘이 8곳 모두!')), 'quiet: completion from a poll timer shows');
// 조용히: 지역 라디오 칸 안 뜸, 도시 퀴즈 안 물음(물은 것으로 치지 않음)
const radio = made.find(e => e.id === 'journey-radio');
const { CITY_DATA } = await import('../public/journey/city-data.js');
const bs = CITY_DATA.cities.find(c => c.id === '부산'), [bx, bz] = toXZ(bs.lat, bs.lon);
st.pos.x = bx; st.pos.z = bz; env.tod = 'noon'; poll(); cd.tick(bx, bz); flush();
assert.ok(!radio.classList.contains('on'), 'quiet: no radio box');
const qel = made.find(e => e.id === 'city-quiz'), banner = made.find(e => e.id === 'city-banner'); assert.ok(qel && banner);
assert.ok(!/qz-q/.test(qel.innerHTML), 'quiet: no quiz');
assert.ok(banner.innerHTML.includes('부산'), 'quiet: the arrival banner (a stamp) still shows');
assert.equal(JSON.parse(mem.get('koreaCityStamps') || '{}').quiz?.['부산'], undefined, 'quiz stays due');
// 끔: 저절로 뜨는 것 모두 숨김(도장 알림, 도시 배너), 보상은 그대로, 버튼 대답은 보임
cd.setToastLevel('off'); assert.equal(toasts.at(-1), '🚫 여정 알림: 끔 (도장과 보상은 그대로 받아요)');
const dg = CITY_DATA.cities.find(c => c.id === '대구'), [gx, gz] = toXZ(dg.lat, dg.lon);
const bHtml = banner.innerHTML;
n0 = toasts.length; const r0 = rewards.length;
st.pos.x = gx; st.pos.z = gz; cd.tick(gx, gz); poll(); flush();
assert.ok(rewards.length > r0, 'off: arrival reward still granted'); assert.ok(JSON.parse(mem.get('koreaCityStamps')).cities['대구'], 'off: stamp saved');
assert.equal(banner.innerHTML, bHtml, 'off: no city banner');
const lp = cd.legends.pins.find(p => p.city === '대구'); st.pos.x = lp.x; st.pos.z = lp.z; poll(); flush();
assert.ok(cd.legends.saved[lp.id], 'off: legend found'); assert.deepEqual(toasts.slice(n0), [], 'off: nothing automatic shown');
cd.legendCard(lp.x, lp.z).btns[0][1](); assert.ok(toasts.at(-1).startsWith('🧭 '), 'off: button replies still show');
// 모두로 되돌리면 배너와 퀴즈가 다시(같은 조건의 대조군): 광주 도착
cd.setToastLevel('all');
const gj = CITY_DATA.cities.find(c => c.id === '광주'), [jx, jz] = toXZ(gj.lat, gj.lon);
st.pos.x = jx; st.pos.z = jz; cd.tick(jx, jz); flush();
assert.ok(banner.innerHTML.includes('광주'), 'all: banner'); assert.ok(/qz-q/.test(qel.innerHTML), 'all: quiz asked');
cd.setToastLevel('off');
// 저장: 새로 열어도(새 G) 끔
const toasts2 = [];
const cd2 = createCityDiscovery({ toast: m => toasts2.push(m), toXZ, G: mkG() });
assert.equal(cd2.toastLevel, 'off', 'persisted');
// 카드
const card = cd.toastCard();
assert.equal(card.title, '🚫 여정 알림: 끔'); assert.deepEqual(card.btns.map(b => b[0]), ['🔔 모두', '🔕 조용히 (도장만)']);
card.btns[0][1](); assert.equal(cd.toastLevel, 'all'); assert.equal(cd.toastCard().title, '🔔 여정 알림: 모두');
assert.equal(cd.setToastLevel('loud'), false);
assert.deepEqual(warns, []); console.warn = cw;
assert.ok(fs.readFileSync(path.join(ROOT, 'public/quests/quests.js'), 'utf8').includes('if (cd.toastCard) {'));

// 3. 영어
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ictx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ictx);
await win.__i18n.enable();
const tr = s => win.__i18n.tr(s);
const cards = LEVELS.map(v => { cd.setToastLevel(v); return cd.toastCard(); });
for (const x of [...toasts.filter(t => /^🔔|^🔕|^🚫/.test(t)), ...cards.flatMap(c => [c.title, ...c.btns.map(b => b[0]), ...c.desc.split('<br>')])]) assert.ok(!/[가-힣]/.test(tr(x)), `${x} => ${tr(x)}`);
console.log(`[PASS] journey toasts: all / quiet (stamps and rewards) / off filter only automatic notices (poll, tick and timers set from them), button replies always show, rewards still granted, radio box, quiz and city banner gated, all ${tpl.length} toast templates classified, persisted, card, English ("${tr('🔕 여정 알림: 조용히 (도장만)')}")`);
