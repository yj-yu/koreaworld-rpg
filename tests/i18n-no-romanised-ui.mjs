// 영어 화면에 로마자로 읽힌 한국어 UI 낱말이 없음(shots-1212-x 3절: J 선반 '도장 2/5' 가 'Dojang 2/5').
// 여정 모듈(public/journey), J 창(quests.js), 지방 시민,말씨(npc)의 화면 글 조각(scripts/i18n-extract.mjs collect)을 실제 i18n.js 로 영어로 바꿔
// 한글이 남거나, UI 낱말(이름,곳 이름이 아닌 것)을 로마자로 읽은 글(Dojang, Haedoji 등)이 섞이면 실패.
// 함께: 추출기가 + 로 이은 글 안에 든 템플릿(`<span>도장 ${a}/${b}</span>`)도 줍는지(이번 빈틈), 그 키를 빼면 이 시험이 잡는지
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { collect } = await import('../scripts/i18n-extract.mjs');
const DICT = JSON.parse(rd('public/i18n/en.json'));
// 새 i18n 하나(캐시 따로). strict: 로마자로 바꾸지 않음
async function mkTr(dict, strict = false) {
  const win = { __i18nStrict: strict, __i18nNoLast: true, /* 17차: 마지막 수단(로마자 (한국어))은 끄고 사전 번역만 본다 */ __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
  const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
  vm.runInContext(rd('public/i18n/i18n.js'), ctx);
  await win.__i18n.enable();
  return s => win.__i18n.tr(s);
}
const HAN = /[가-힣]/;

// 1. 추출기: 이음 글 안 템플릿도 줍기
const map = collect();
assert.ok(map.has('도장 {0}/{1}') && [...map.get('도장 {0}/{1}')].includes('public/journey/city-discovery.js'), 'nested template inside a + chain is collected');
assert.ok(rd('scripts/i18n-extract.mjs').includes('return void inChain(n);'));

// 2. 대상 파일의 화면 글 조각
const FILES = [...fs.readdirSync(path.join(ROOT, 'public/journey')).filter(f => f.endsWith('.js')).map(f => 'public/journey/' + f), 'public/quests/quests.js', 'public/npc/dialect.js', 'public/npc/regional-citizen.js'];
const pieces = [...map].filter(([, fs2]) => [...fs2].some(f => FILES.includes(f))).map(([s]) => s);
assert.ok(pieces.length >= 800, 'pieces: ' + pieces.length);

// 이름(사람,곳) 낱말: 로마자가 맞음. 도시,지역,장소,명소,맛집,역 이름 자료에서 모음
const NAMES = new Set();
const addW = s => { for (const w of String(s).match(/[가-힣]+/g) || []) NAMES.add(w); };
const atlas = JSON.parse(rd('public/data/korea-atlas.json'));
for (const r of atlas.regions) { addW(r[0]); addW(r[1]); }
for (const p of atlas.places) { addW(p[0]); addW(p[1]); }
// 자료 파일의 짧은 글(14자까지: 명소,맛집,전망,이야기,역,노선,장,축제 이름; 긴 설명 글은 뺌)과 서울
const walkJ = v => { if (typeof v === 'string') { if (v.length <= 14) addW(v); } else if (v && typeof v === 'object') for (const q in v) walkJ(v[q]); };
for (const f of ['city-data', 'food-data', 'legend-data', 'photo-data', 'view-data', 'rail-data', 'metro-data', 'market-data', 'festival-data']) walkJ(await import(`../public/journey/${f}.js`));
NAMES.add('서울');
const { SUR, GIVEN } = await import('../public/npc/regional-citizen.js');
for (const w of [...SUR, ...GIVEN.f, ...GIVEN.m]) NAMES.add(w);

// 로마자로 읽힌 UI 낱말: 사전이 빈 i18n 이 이름처럼 로마자로 바꾸는 낱말 가운데 이름 자료에 없는 것
// 글 속 칸(part)처럼 억지로 로마자: 한 칸짜리 틀로 넣어 봄
const bareTr = await mkTr({ '로마자틀 {0}': '{0}' }), bare = w => bareTr('로마자틀 ' + w);
const ROM = new Map();
for (const s of pieces) for (const w of s.match(/[가-힣]+/g) || []) {
  if (NAMES.has(w) || ROM.has(w)) continue;
  const r = bare(w);
  // 곳 이름 끝(도,시,구,역,로 등)은 로마자가 '-do' '-si' 처럼 붙음: 그런 것은 곳 이름. UI 낱말은 한 덩어리(Dojang, Wanseong)
  if (r !== w && !HAN.test(r) && /^[A-Z][a-z']{2,}$/.test(r)) ROM.set(w, r);
}
// 영어 사전 값에 낱말로 쓰인 것(Market, Park, Jeolla 같은 영어 낱말,이미 쓰는 곳 이름)은 뺌
const EN_WORDS = new Set(Object.values(DICT).flatMap(v => String(v).match(/[A-Za-z']+/g) || []));
for (const [w, r] of ROM) if (EN_WORDS.has(r)) ROM.delete(w);
assert.equal(ROM.get('도장'), 'Dojang', 'the detector knows the reported word');
const romRe = new RegExp(`\\b(${[...new Set(ROM.values())].join('|')})\\b`);

// 3. 영어: 칸은 숫자와 곳 이름(실행 때처럼 한글, 이름이라 로마자)으로 채워 봄
// 셈 칸(곳,개,원,m 앞이나 +,/,(,~ 뒤)은 숫자, 다른 칸은 곳 이름
const smart = (m, off, s) => (/^[곳개원m일시세분명번%/:)]/.test(s[off + m.length] || '') || /[+/(~]$/.test(s.slice(0, off)) ? '12' : '부산');
const check = async dict => {
  const tr = await mkTr(dict), bad = [];
  for (const s of pieces) for (const f of [() => '12', smart]) {
    const e = tr(s.replace(/\{\w+\}/g, f)), m = romRe.exec(e);
    if (m) bad.push(`${s} > ${e} (${m[1]})`);
  }
  return bad;
};
const bad = await check(DICT);
assert.deepEqual(bad, [], 'romanised Korean UI words in English:\n' + bad.slice(0, 20).join('\n'));
// 이번 버그: '도장 {0}/{1}' 키가 없으면 잡힘
const { ['도장 {0}/{1}']: _drop, ...noKey } = DICT;
assert.ok((await check(noKey)).some(b => b.startsWith('도장 {0}/{1} > Dojang 12/12')), 'the test catches the reported bug');
const tr = await mkTr(DICT);
const { near } = JSON.parse(rd('public/data/city-interact.json'));
assert.equal(tr(near.dojo), 'Martial arts school', 'a nearby school and a travel stamp use separate keys');
assert.equal(tr('📍 연남동 경의선숲길 길안내'), '📍 Directions to Gyeongui Line Forest Park in Yeonnam');
assert.match(tr('홍대입구에 다녀오셨군요! 산책은 연남동 경의선숲길, 거리 구경은 홍대 걷고싶은거리 쪽이 어때요?'), /Gyeongui Line Forest Park.*Hongdae Walking Street/);
assert.equal(tr('도장 2/5'), 'Stamps 2/5');
assert.equal(tr('<span>도장 2/5</span>'.replace(/<[^>]+>/g, '')), 'Stamps 2/5');
// 글 전체를 위한 키가 '!' 나 ', ' 로 나눠 짧은 틀('🏆 {0}!')에 먹히던 것(i18n.js find0): 전체 키가 먼저
for (const [ko, en] of [
  ['🏆 부산 도시철도 역 수집 완성! +300 XP, 3,000원', '🏆 Busan metro station collection complete! +300 XP, 3,000 won'],
  ['🏆 해돋이, 해넘이 12곳 모두! +300 XP, 3,000원', '🏆 All 12 sunrise and sunset spots! +300 XP, 3,000 won'],
  ['KTX,SRT 주요 역 16곳 도장 완성 +500 XP, 5,000원', 'All 16 main KTX and SRT stops stamped +500 XP, 5,000 won'],
]) assert.equal(tr(ko), en);
assert.ok(rd('public/i18n/i18n.js').includes('w = hc && (lookOne(t, Math.ceil(hc * 0.6)) ?? look(t, Math.ceil(hc * 0.8)));'));

// 4. 18차 비평: 시민으로 살아보기 알림(public/npc/npc-ui.js lifeStep)은 틀 + 이미 합친 일과 이름 + 장소라 통째로 옮기면
//   'Ilgwa: Neighbor chat .. Swineun Jung (Notchin)', 'Missed: Kapeeseo Hyusik', 'Neighborhood Walk Jung done'이 되었다.
//   life-text.js trTpl(틀과 칸을 따로 옮김)로 모든 일과 이름 x 모든 알림 틀을 마지막 수단까지 켠 실제 i18n.js로 읽어 본다
{
  const win = { __i18nDict: Promise.resolve({ ok: true, json: async () => DICT }) };
  const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
  vm.runInContext(rd('public/i18n/i18n.js'), ctx);
  await win.__i18n.enable();
  const I = win.__i18n, { trTpl } = await import('../public/npc/life-text.js'), { slotReward, workPay, XP } = await import('../public/npc/life-pay.js');
  const BAD = /\b(Jung|Ilgwa|Hyusik|Swineun|Notchin|Dojang|Haesuyokjang|Junjunghyeong|Kapeeseo|Daehyeong|Gyeongcha)\b/;
  const T = JSON.parse(rd('public/data/npc/templates.json')).ui, src = rd('public/npc/npc-ui.js');
  const objOf = name => Object.values(new Function('return ' + new RegExp(`const ${name} = (\\{[\\s\\S]*?\\});`).exec(src)[1])());
  const vocab = [...new Set([...Object.values(T.ak), ...objOf('activityName'), ...objOf('HM_NAME'), '귀가', '쉬는 중', '카페에서 쉬기', '집에서 쉬는 중'])];
  const sugg = objOf('suggestions'), places = ['예술의전당', '서초구 방배동 오피스텔 4층', '서초구 방배동 동네', '키엘리커피'];
  const bad = [], chk = (s, w) => { if (HAN.test(s.replace(/\([^()]*\)/g, '')) || BAD.test(s)) bad.push(`${w} > ${s}`); };
  for (const ak of vocab) for (const pl of places) {
    chk(trTpl(T.lv.now, ['13:30', ak, pl], [2], I), 'now');
    for (const t of sugg) chk(trTpl(t, ['17:16', ak, pl], [2], I), t);
    chk(trTpl('놓친 일과: {0}', [ak], [], I) + '. ' + trTpl(T.lv.now, ['13:30', ak, pl], [2], I), 'miss');
    for (const act of Object.keys(XP)) for (const price of [0, 4500]) { const r = slotReward(act, { name: ak, place: pl, price }); chk(trTpl(r.t, r.a, r.a.length === 1 ? [0] : [1], I), act); }
  }
  const w = workPay({ occupation: '사무 보조원', age: 40, district: '서울-종로구' }, 6.5);
  chk(trTpl(w.t, [w.h, '종로구 혜화동 근무지', w.won.toLocaleString(), w.xp, w.rate.toLocaleString()], [1], I), 'wage');
  const day = trTpl('📋 {0}까지 하루: {1}. 근무 {4}시간에 번 돈 +{2}원, 쓴 돈 {3}원 (모형 추정)', ['15:00', vocab.slice(0, 3).map(x => I.tr(x)).join(', '), '61,920', '13,500', 6], [], I) + ' ' + trTpl('놓친 일과 {0}개', [1], [], I);
  chk(day, 'day');
  assert.match(day, /^📋 Day so far, to 15:00: .+\. Earned \+61,920 won for 6 h of work, spent 13,500 won \(model estimate\) 1 missed$/);
  assert.match(trTpl(T.lv.now, ['13:30', '귀가,쉬는 중', '서초구 방배동 오피스텔 4층'], [2], I), /^Home, resting \(13:30\)\. Shall we go to Seocho-gu Bangbae-dong Officetel/);
  // 차 이름, 검색 부제, 가족 문자 (같은 비평)
  for (const c of ['준중형 세단', '준중형 SUV', '중형 SUV', '대형 세단']) chk(I.tr(`🚙 ${c}: W 가속, S 브레이크, Space 핸드브레이크, Shift 부스트, V 차고`), c);
  chk(I.tr('부산 🎫 도시 도장'), 'stamp'); chk(I.tr('부산 해운대 해수욕장'), 'beach');
  assert.equal(I.tr('💬 Kwon Yunseo (eldest child)님의 새 문자'), '💬 New text from Kwon Yunseo (eldest child)');
  assert.deepEqual(bad, [], 'life toasts read badly in English:\n' + bad.slice(0, 12).join('\n'));
  // 이 시험이 그 버그를 잡는지: 예전처럼 합친 한국어 문장을 통째로 옮기면 한글이나 로마자 낱말이 남는다
  const old = I.tr('놓친 일과: 카페에서 휴식 ' + '17:16 동네 산책 중 시간, 예술의전당(으)로 가 볼까요?'), oldW = I.tr('놓친 일과: 이웃과 담소 13:30 귀가,쉬는 중 시간, 서초구 방배동 오피스텔 4층(으)로 가 볼까요?');
  assert.ok(!/^Missed: Café break/.test(old) && !/^Missed: Neighbor chat/.test(oldW), 'the composite path is the one that failed');
  console.log(`[PASS] life toasts: ${vocab.length} activity names x ${sugg.length + 2} templates x ${places.length} places read in English (trTpl), wage and day summary too`);
}
console.log(`[PASS] i18n no romanised UI: ${pieces.length} UI strings of the journey modules, J window and regional npc modules read in English with none of ${ROM.size} romanised Korean UI words (Dojang etc.); the extractor collects templates nested in + chains; '도장 2/5' reads 'Stamps 2/5'`);
