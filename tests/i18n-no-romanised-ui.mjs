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
  const win = { __i18nStrict: strict, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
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
assert.equal(tr('도장 2/5'), 'Stamps 2/5');
assert.equal(tr('<span>도장 2/5</span>'.replace(/<[^>]+>/g, '')), 'Stamps 2/5');
// 글 전체를 위한 키가 '!' 나 ', ' 로 나눠 짧은 틀('🏆 {0}!')에 먹히던 것(i18n.js find0): 전체 키가 먼저
for (const [ko, en] of [
  ['🏆 부산 도시철도 역 수집 완성! +300 XP, 3,000원', '🏆 Busan metro station collection complete! +300 XP, 3,000 won'],
  ['🏆 해돋이, 해넘이 12곳 모두! +300 XP, 3,000원', '🏆 All 12 sunrise and sunset spots! +300 XP, 3,000 won'],
  ['KTX,SRT 주요 역 16곳 도장 완성 +500 XP, 5,000원', 'All 16 main KTX and SRT stops stamped +500 XP, 5,000 won'],
]) assert.equal(tr(ko), en);
assert.ok(rd('public/i18n/i18n.js').includes('w = hc && look(t, Math.ceil(hc * 0.6));'));

console.log(`[PASS] i18n no romanised UI: ${pieces.length} UI strings of the journey modules, J window and regional npc modules read in English with none of ${ROM.size} romanised Korean UI words (Dojang etc.); the extractor collects templates nested in + chains; '도장 2/5' reads 'Stamps 2/5'`);
