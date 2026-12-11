// Every Korean string the game can show must have English (public/i18n/en.json), so new content ships in both languages.
// Proper names (people, places, facilities) don't need keys: the runtime translator romanizes them.
// Fix a failure by adding the Korean string and its English to en.json, or a proper name to public/i18n/keep-ko.json.
import assert from 'node:assert/strict';
import { collect, translator } from '../scripts/i18n-extract.mjs';
import fs from 'node:fs';
import vm from 'node:vm';

const map = collect();
const ok = await translator();
const miss = [...map.keys()].filter(s => !ok(s));
if (miss.length) {
  console.error(miss.slice(0, 40).map(s => '  ' + s + '  (' + [...map.get(s)][0] + ')').join('\n'));
  console.error(`${miss.length} Korean strings have no English. Add them to public/i18n/en.json (node scripts/i18n-extract.mjs --missing lists them).`);
  process.exit(1);
}

// Runtime rules: number units, sentence splitting, romanized names.
const dict = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
const bad = new RegExp('[' + String.fromCharCode(0x2014, 0x2013, 0xb7) + ']');
for (const [k, v] of Object.entries(dict)) assert.ok(!bad.test(v), 'forbidden punctuation in en.json value for ' + k);
const win = { __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'ko', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync('public/i18n/i18n.js', 'utf8'), ctx);
await win.__i18n.enable();
const tr = win.__i18n.tr;
assert.equal(tr('강남구'), 'Gangnam-gu');
assert.equal(tr('종로구 가회동'), 'Jongno-gu Gahoe-dong');
assert.equal(tr('김민준'), 'Kim Minjun');
assert.equal(tr('3,000원'), '3,000 won');
assert.equal(tr('강남구 개포동 6층 아파트'), '6-story apartment, Gangnam-gu Gaepo-dong');
assert.ok(!/[가-힣]/.test(tr('오늘은 괜찮아. 마음이 가벼워. 너는 오늘 어땠어?')), 'multi-sentence talk is translated sentence by sentence');
console.log(`i18n coverage ok: ${map.size} Korean strings, ${Object.keys(dict).length} dictionary keys`);
