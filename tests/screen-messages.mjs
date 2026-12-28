// 화면 메시지 거르기와 접히는 카드(public/ui/messages.js): 받는 정도마다 보일 것, 경찰과 부상은 늘 보임, 되풀이와 1분 한도, 지난 메시지, 3초 뒤 접힘.
// Message levels, the repeat and per-minute limits, the list of past messages and cards that fold after 3 s.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createMessages, folding, kindOf, steady, readMs, KEY, BUDGET, REPEAT, LEVELS, plain, pieces, spokenOf } from '../public/ui/messages.js';
import { tuckIcon, OF, SIDE, DRAW } from '../public/ui/line-icons.js';
import { readLevel, sceneLevel } from '../public/journey/toast-level.js';
import { PARCELS } from '../public/journey/errand-core.js';

const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: k => m.delete(k) }; };
let t = 1e6; const now = () => t, make = level => { const s = mem(); if (level) s.setItem(KEY, level); return createMessages({ store: s, now }); };

// 경찰, 테이저, 특공대, 정지 명령, 사고, 폭발: 글 원본에서 뽑아 어느 정도에서도 보인다
const life = JSON.parse(fs.readFileSync('data/shaders/traffic-meta/index.json', 'utf8')).toast ?? {};
const vital = ['wanted', 'busted', 'heli', 'block', 'foot', 'swat', 'swatFoot', 'stopCall1', 'stopCall2', 'stopCall3', 'stopRefused', 'tased', 'taserWarn', 'copStop', 'baton', 'swatHit', 'smoke', 'fire', 'boom'].map(k => life[k]);
assert.ok(vital.every(Boolean), 'police and vehicle lines found');
vital.push('💥 접촉사고가 났어요. 차를 세우면 상대 운전자와 처리할 수 있어요', '😵 차에 치였습니다!', '⛽ 연료가 떨어졌어요.', '🛞 연석에 부딪혀 타이어가 터졌어요.', '🚑 구급대원이 응급처치를 하고 있습니다', '🔌 함께하기 연결이 끊겼어요.');
for (const level of LEVELS) { const M = make(level); for (const m of vital) for (let i = 0; i < 2; i++) assert.ok(M.gate(m), `${level}: ${m}`); assert.ok(M.gate('🚕 택시가 도착했어요', 'must')); assert.ok(M.gate('📻 라디오', undefined, true), '누른 일의 답'); assert.ok(M.gate('🦾 변신!', true)); }

// 정도마다
const news = '📰 강남대로 정체', mood = '😣 기분이 지쳤어요', step = '🛵 픽업 완료! 역삼동에 배달하세요', pay = '🛵 배달 완료! ₩4,000 + 40 XP', fail = '가게 정보를 불러오지 못했어요. 다시 시도해 주세요.';
const seen = level => { const M = make(level); return [M.gate(news), M.gate(mood, 'tip'), M.gate(step), M.gate(pay), M.gate(fail)]; };
assert.deepEqual(seen('all'), [true, true, true, true, true]); assert.deepEqual(seen(), [false, false, true, true, true]); assert.deepEqual(seen('min'), [false, false, false, false, true]);
assert.equal(make('garbage').level, 'normal');
assert.equal(kindOf('⚡ 졸려요', 'info'), 'info');

// 보통: 숫자만 다른 같은 말은 한 번, 1분 한도, 지난 메시지에는 모두
{ const M = make(); assert.ok(M.gate('🚏 1번 정류장')); t += 6e4; assert.ok(!M.gate('🚏 2번 정류장')); t += REPEAT; assert.ok(M.gate('🚏 3번 정류장')); t += 7e4;
  const n = ['가', '나', '다', '라', '마', '바'].map(c => M.gate('🧺 ' + c)).filter(Boolean).length; assert.equal(n, BUDGET); assert.ok(M.gate(vital[0]), '한도와 상관없이'); t += 61e3; assert.ok(M.gate('🧺 사'));
  assert.equal(M.log[0].msg, '🧺 사'); assert.ok(M.log.some(q => q.msg === '🧺 바' && !q.shown)); for (let i = 0; i < 90; i++) M.gate('📰 ' + 'ㄱ'.repeat(i + 1)); assert.equal(M.log.length, 40); }

// 저장, 전국 여정이 따라간다
{ const s = mem(), M = createMessages({ store: s, now }); s.setItem('koreaJourneyToasts', 'all'); assert.ok(M.setLevel('min')); assert.equal(s.getItem(KEY), 'min'); assert.equal(s.getItem('koreaJourneyToasts'), null); assert.ok(!M.setLevel('loud'));
  globalThis.__koopMsg = M; assert.equal(readLevel(s), 'off'); M.setLevel('normal'); assert.equal(readLevel(s), 'quiet'); s.setItem('koreaJourneyToasts', 'all'); assert.equal(readLevel(s), 'all'); delete globalThis.__koopMsg; }

// 접힘: 3초 뒤, 남은 거리만 바뀌면 그대로, 글이 바뀌면 다시 펼침, 누르면 8초
{ const f = folding(), ride = d => `경찰서로 연행 중서울종로경찰서, ${d} 남음건너뛰기`; let c = 0; assert.ok(readMs(ride('900m')) === 3000 && readMs('가'.repeat(200)) === 6000);
  assert.equal(f.see(true, ride('1.2km'), c), 'open'); assert.equal(f.see(true, ride('990m'), c = 2900), 'open'); assert.equal(f.see(true, ride('980m'), c = 3100), 'tucked'); assert.equal(f.see(true, ride('40m'), c = 9e4), 'tucked');
  f.touch(c); assert.equal(f.see(true, ride('30m'), c += 7000), 'open'); assert.equal(f.see(true, ride('20m'), c += 1100), 'tucked');
  assert.equal(f.see(true, '경찰서에 도착했습니다', c), 'open'); assert.equal(f.see(false, '', c), ''); assert.equal(f.see(true, '경찰서에 도착했습니다', c += 9e4), 'open');
  assert.notEqual(steady('143번 버스 문이 열렸어요'), steady('150번 버스 문이 열렸어요')); assert.equal(steady('30초 뒤에 풀려납니다'), steady('9초 뒤에 풀려납니다')); }

// 놀이 칸: 만진 뒤 글이 움직이는 동안은 접지 않는다
{ const f = folding(true); let c = 0; f.see(true, '연 1 m', c); assert.equal(f.see(true, '연 1 m', c = 4000), 'tucked'); f.touch(c); for (let i = 0; i < 40; i++) assert.equal(f.see(true, `연 ${i} m`, c += 1000), 'open'); assert.equal(f.see(true, '연 39 m', c += 8100), 'tucked'); }

// 답을 기다리는 카드는 한 줄로 바뀌지 않는다
{ const el = () => { const e = { dataset: {}, style: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, addEventListener() {}, append() {}, set innerHTML(v) {}, q: {}, querySelector(s) { return this.q[s] ||= el(); } }; return e; }, made = [];
  globalThis.document = { createElement: () => { const e = el(); made.push(e); return e; }, head: { append() {} }, body: { append() {}, classList: { toggle() {} } } }; globalThis.addEventListener = () => {};
  const { card } = await import('../public/life/carried.js'), run = () => {}; card.show({ title: '유치장', onPress: run }); const box = made.find(e => e.id === 'carried'), fold = () => !!box.dataset.fold;
  assert.ok(fold(), '건너뛰기'); card.show({ title: '택시가 기다리고 있어요', button: '뒷문 열고 타기', onPress: run }); assert.ok(!fold()); card.show({ title: '출동', onPress: run, alt: { button: '넘기기', run } }); assert.ok(!fold(), '둘 가운데 고르기'); card.show({ title: '체포되었습니다' }); assert.ok(fold(), '알려 주기만 하는 글'); }
// 도시 첫 도착 장면: 보통에서도 보이고, 최소이거나 여정에서 따로 줄였으면 쉰다
{ const s = mem(), M = globalThis.__koopMsg = createMessages({ store: s, now }); assert.equal(sceneLevel(s), 'all'); M.setLevel('min'); assert.equal(sceneLevel(s), 'off'); M.setLevel('normal'); s.setItem('koreaJourneyToasts', 'quiet'); assert.equal(sceneLevel(s), 'quiet'); delete globalThis.__koopMsg; }

// 접힌 단추마다 제 그림이 있고, 이모지는 쓰지 않는다
{ const src = fs.readFileSync(new URL('../public/ui/messages.js', import.meta.url), 'utf8'), keys = ['info', ...[...src.match(/const FOLDS = \[([^\]]+)/)[1].matchAll(/'(\w+)'/g)].map(m => m[1])];
  assert.equal(new Set(keys.map(tuckIcon)).size, keys.length); for (const k of keys) assert.ok(!/\p{Extended_Pictographic}/u.test(decodeURIComponent(tuckIcon(k)))); }
// 놀이 카드의 글에 쓰는 그림 글자는 모두 선 그림이 있다 (새 놀이를 넣을 때 ui/line-icons.js에 함께 그린다)
{ const lines = ['city-discovery.js', 'clam-card.js'].flatMap(f => fs.readFileSync(new URL('../public/journey/' + f, import.meta.url), 'utf8').split('\n')), from = lines.findIndex(l => l.includes("skBox.id = 'journey-skip'")), to = lines.findIndex(l => l.includes('function echoCard()'));
  assert.ok(from > 0 && to > from); const html = [...lines.slice(from, to), ...lines.slice(lines.findIndex(l => l.startsWith('// What the fishing card says')))].filter(l => /<(b|div|small|button)\b/.test(l) && !/toast\?*\.*\(|Card\(|title:|desc|✅|cities\(|\? '🏆'/.test(l)).join('\n').replace(/\/\/ .*/g, '');
  const used = [...new Set(html.match(/\p{Extended_Pictographic}/gu))]; used.push(...PARCELS.map(p => p.icon)); assert.ok(used.length > 25, String(used.length));
  for (const e of used) assert.ok(OF[e.replace('\uFE0F', '')] || SIDE[e], `no line icon for ${e}`); for (const k of Object.values(OF)) assert.ok(DRAW[k], k); }
// 위쪽 한 줄: 이모지 없이, ★과 숫자는 남기고, 긴 글은 마디로 나눠도 낱말이 빠지지 않는다
{ assert.equal(plain('🚨 경찰을 따돌렸습니다! 최고 ★3, +50,000원'), '경찰을 따돌렸습니다! 최고 ★3, +50,000원'); assert.equal(plain('집에 갔어요 (🚇 30분) ⚠️ 1️⃣'), '집에 갔어요 (30분)'); assert.equal(plain('☂ 비 🇰🇷'), '비');
  const long = '🔥 엔진에서 불이 났습니다. 지금 바로 차에서 내려 멀리 떨어지세요, 곧 폭발할 수 있습니다', fits = s => s.length <= 20, rows = pieces(plain(long), fits), words = s => s.replace(/[.,]/g, '').split(' ').filter(Boolean);
  assert.ok(rows.length > 1 && rows.every(fits)); assert.deepEqual(words(rows.join(' ')), words(plain(long))); assert.deepEqual(pieces('신호를 위반했습니다.', fits), ['신호를 위반했습니다']);
  assert.ok(pieces('+50,000원을 벌고 3.5초 기록을 세웠어요 오늘도', fits).join(' ').includes('50,000')); for (const m of vital) for (const x of pieces(plain(m), fits)) assert.ok(!/\p{Extended_Pictographic}/u.test(x.replace(/[★☆]/g, '')), x); }

// 말풍선에는 말만, 뒤에 붙은 사실은 따로
{ assert.deepEqual(spokenOf('운전자: "빨리 안 내려와요?"'), { say: '빨리 안 내려와요?', rest: '' }); assert.deepEqual(spokenOf(plain('👮 "협조해 주셔서 감사합니다." 벌금 50,000원을 냈습니다')), { say: '협조해 주셔서 감사합니다.', rest: '벌금 50,000원을 냈습니다' });
  assert.deepEqual(spokenOf('김민지 씨 “내릴 때예요! 조심히 가세요.”'), { say: '내릴 때예요! 조심히 가세요.', rest: '' }); assert.deepEqual(spokenOf('사장님: 그럼 9,000원만 주세요.'), { say: '그럼 9,000원만 주세요.', rest: '' }); }

// 화면 안의 사람이면 말풍선, 밖이면 위쪽 한 줄
{ const { createSpeech, sayAt } = await import('../public/npc/speech-bubble.js'), I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], S = createSpeech(() => ({ camera: { matrixWorldInverse: { elements: I }, projectionMatrix: { elements: I } } }));
  assert.ok(S.sees({ x: 0, y: 0, z: -5 }) && S.sees(() => ({ x: 1, y: 1, z: -5 }))); assert.ok(!S.sees({ x: 0, y: 0, z: 5 }) && !S.sees({ x: 9, y: 0, z: -5 }) && !S.sees({ x: 0, y: 0, z: -90 }) && !S.sees(() => null));
  const got = [], put = (m, t) => got.push([m, t]); globalThis.__koopMsg = { speak: () => false }; sayAt('가', null, put, 'must'); globalThis.__koopMsg = { speak: () => ({ rest: '벌금' }) }; sayAt('나', {}, put); globalThis.__koopMsg = { speak: () => ({ rest: '' }) }; sayAt('다', {}, put); delete globalThis.__koopMsg; sayAt('라', {}, put);
  assert.deepEqual(got.map(x => x[0]), ['가', '벌금', '라']); }
console.log('screen-messages ok');
