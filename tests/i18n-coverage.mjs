// Every Korean string the game can show must have English (public/i18n/en.json), so new content ships in both languages.
// Proper names (people, places, facilities) don't need keys: the runtime translator romanizes them.
// Fix a failure by adding the Korean string and its English to en.json, or a proper name to public/i18n/keep-ko.json.
import assert from 'node:assert/strict';
import './i18n-dictionary.mjs';
import { collect, translator } from '../scripts/i18n-extract.mjs';
import fs from 'node:fs';
import vm from 'node:vm';

const map = collect();
// 22차 비평: 역할 표시('w|', 'f1|')가 붙은 시민 이야기 문장을 정규식으로 잘못 보고 건너뛰어 36문장이 영어 없이 지나갔다. 이제 검사 대상이다
assert.ok(map.has('혼자 살아요. 편하긴 한데 가끔은 좀 적적해요.') && map.has('{o} 일이 쉽진 않은데 그래도 할 만해.'), 'tagged npc-story lines are collected');
const ok = await translator();
const miss = [...map.keys()].filter(s => !ok(s));
if (miss.length) {
  console.error(miss.slice(0, 40).map(s => '  ' + s + '  (' + [...map.get(s)][0] + ')').join('\n'));
  console.error(`${miss.length} Korean strings have no English. Add them to public/i18n/en.json (node scripts/i18n-extract.mjs --missing lists them).`);
  process.exit(1);
}

// Runtime rules: number units, sentence splitting, romanized names.
const dict = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
// A caption used by an optional bilingual model may be omitted from the
// shared download. A second use on a normal screen must bring it back.
{
  const { embeddedCaptions } = await import('../scripts/north/gallery-labels.mjs');
  const root = new URL('../', import.meta.url);
  const captions = embeddedCaptions(dict, map, root);
  assert.ok(captions.size > 0);
  const [sample] = captions;
  const other = new Set([...map.get(sample), 'src/main.js']);
  assert.equal(embeddedCaptions(dict, new Map([[sample, other]]), root).size, 0);
  assert.equal(embeddedCaptions({ [sample]: 'Changed translation' }, new Map([[sample, map.get(sample)]]), root).size, 0);
}
const bad = new RegExp('[' + String.fromCharCode(0x2014, 0x2013, 0xb7) + ']');
for (const [k, v] of Object.entries(dict)) assert.ok(!bad.test(v), 'forbidden punctuation in en.json value for ' + k);
const win = { __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'ko', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync('public/i18n/i18n.js', 'utf8'), ctx);
await win.__i18n.enable();
const tr = win.__i18n.tr;
assert.equal(tr('첫 문장을 바꿨습니다. 다시 읽어 보니 이게 더 나 같습니다.'), 'I changed the first sentence. Reading it back, it sounds more like me now.');
assert.equal(tr('강남구'), 'Gangnam-gu');
assert.equal(tr('종로구 가회동'), 'Jongno-gu Gahoe-dong');
assert.equal(tr('김민준'), 'Kim Minjun');
assert.equal(tr('3,000원'), '3,000 won');
assert.equal(tr('강남구 개포동 6층 아파트'), '6-story apartment, Gangnam-gu Gaepo-dong');
assert.ok(!/[가-힣]/.test(tr('오늘은 괜찮아. 마음이 가벼워. 너는 오늘 어땠어?')), 'multi-sentence talk is translated sentence by sentence');
assert.equal(tr('🌅 07:28 명동, 중구'), '🌅 07:28 Myeong-dong, Jung-gu'); // 숫자 단위 '명' 뒤 한글은 낱말 ('peopleDong')
assert.equal(tr('혼자 살아요. 편하긴 한데 가끔은 좀 적적해요.  보통 아침 9시 반에 시작해서 저녁 6시에 끝나요. 끝나면 진이 좀 빠져요.'), "I live alone. It's comfortable, but it gets a bit lonely sometimes. I usually start at 9:30 and finish at 18:00. I'm a bit drained by the end.");
console.log(`i18n coverage ok: ${map.size} Korean strings, ${Object.keys(dict).length} dictionary keys`);
