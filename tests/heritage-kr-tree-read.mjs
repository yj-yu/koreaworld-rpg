#!/usr/bin/env node
// The notice a visitor reads at the plate of a protected tree (public/heritage-kr/trees/notes.js through read.js): the values of the register,
// an account of the species for most trees, what the class means, English for every sentence, and the plate offered only within reach.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { CLASS } from '../public/heritage-kr/notes.js';
import { bindReader, nearest } from '../public/heritage-kr/read.js';
import { PROTECTED, SOURCE, SPECIES, accountOf, reading, speciesName } from '../public/heritage-kr/trees/notes.js';
import { build, siteOf } from '../public/heritage-kr/trees/index.js';
import { speciesOf } from '../public/heritage-kr/trees/species.js';
import { sculpt } from '../public/nature/kit.js';

const ROOT = path.resolve(import.meta.dirname, '..'), DIR = path.join(ROOT, 'public/data/heritage-kr');
const index = JSON.parse(fs.readFileSync(path.join(DIR, 'index.json'), 'utf8'));
const en = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const PROMPT = '보호수 안내판 읽기', KEYS = ['수종 {0}', '수종 {0}, 수령 약 {1}년', '높이 {0}m, 둘레 {1}m', '높이 {0}m', '둘레 {0}m', '이 자리에 {0}주가 함께 등록되어 있습니다.', '소재지 {0}'];

assert(PROTECTED.startsWith('보호수: '));
for (const text of [...SPECIES.map(f => f[1]), PROTECTED, SOURCE, PROMPT, '보호수', ...KEYS]) {
  assert(en[text] && !/[가-힣]/.test(en[text]), 'no English for: ' + text);
  assert(!/[\u2014\u2013\u00B7]/.test(text + en[text]));
}
const source = fs.readFileSync(path.join(ROOT, 'public/heritage-kr/trees/index.js'), 'utf8');
assert(source.includes(`prompt: '${PROMPT}'`) && source.includes("import('./notes.js')") && !/^import .*\/notes\.js/m.test(source), 'the sentences load on the first read');

// the runtime translator, as the card meets it: every line of every tree must come out without Korean outside brackets
const win = { __i18nStrict: false };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: async () => ({ ok: true, json: async () => en }) });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ctx);
await win.__i18n.enable();
const bare = t => /[가-힣]/.test(t.replace(/\([^()]*\)/g, ''));

let trees = 0, told = 0, left = 0;
const seen = new Set(), used = new Set();
for (const key of index.t) for (const row of JSON.parse(fs.readFileSync(path.join(DIR, `t_${key}.json`), 'utf8'))) {
  const s = siteOf(row, row[1], row[2], key, index.classes), F = speciesOf(s.form, s.species), lines = reading(s, F), name = speciesName(s, F), account = accountOf(name);
  trees++;
  assert(lines.length >= 2 && lines.length <= 7 && lines.at(-1) === SOURCE && lines.at(-2) === (s.rank ? CLASS[s.rank] : PROTECTED), s.label);
  assert.equal(lines.includes(account), !!account);
  if (account) { told++; used.add(account); }
  // only what the register holds: an empty size, age or count is not told
  const all = lines.join('\n');
  assert.equal(/높이 [\d.]+m/.test(all), !!s.height, s.label); assert.equal(/둘레 [\d.]+m/.test(all), !!s.girth, s.label);
  assert.equal(/수령 약 \d+년/.test(all), !!(s.age && name), s.label); assert.equal(/\d주가 함께/.test(all), s.count > 1, s.label);
  if (s.height) assert(all.includes(`높이 ${Math.round(s.height * 10) / 10}m`));
  if (s.girth) assert(all.includes(`둘레 ${Math.round(s.girth / 10) / 10}m`));
  if (!s.rank) assert(lines.includes(`소재지 ${s.label}`) && lines[0].startsWith(`수종 ${name}`));
  else assert(!name || s.label.includes(name), 'a species the name of the monument does not hold: ' + s.label);
  for (const line of lines.slice(0, -2)) if (!seen.has(line) && seen.add(line)) {
    const t = win.__i18n.tr(line);
    if (bare(t)) { left++; if (left < 6) console.log('left in Korean:', line, '=>', t); }
  }
}
assert(trees > 8000 && told / trees > .9, `only ${told} of ${trees} trees have an account of their species`);
assert.equal(used.size, SPECIES.length, 'an account no tree of the tiles uses');
assert(left / seen.size < .01, `${left} of ${seen.size} lines stay Korean in English`);
for (const text of [PROTECTED, SOURCE, ...SPECIES.map(f => f[1])]) assert(!bare(win.__i18n.tr(text)), text);
assert.equal(win.__i18n.tr('수종 느티나무, 수령 약 300년'), 'Species: Zelkova, about 300 years old');
assert.match(win.__i18n.tr('수종 반송, 수령 약 150년'), /red pine \(bansong\), about 150 years/); // not the word for a return shipment

const site = (o = {}) => siteOf([o.form ?? 3, 0, 0, o.height ?? 17, o.girth ?? 436, o.age ?? 300, o.count ?? 1, o.species ?? '느티나무', o.label ?? '시험군 시험면 시험리', o.rank ?? -1], 500, 700, 'test', index.classes);
const read = o => { const s = site(o); return reading(s, speciesOf(s.form, s.species)); };
assert.deepEqual(read().slice(0, 3), ['수종 느티나무, 수령 약 300년', '높이 17m, 둘레 4.4m', '소재지 시험군 시험면 시험리']);
assert.match(read()[3], /^느티나무는.*정자나무.*당산나무/);
assert.deepEqual(read({ height: 0, girth: 0, age: 0 }).slice(0, 2), ['수종 느티나무', '소재지 시험군 시험면 시험리']);
assert.equal(read({ height: 0 })[1], '둘레 4.4m'); assert.equal(read({ girth: 0 })[1], '높이 17m');
assert.equal(read({ count: 3 })[2], '이 자리에 3주가 함께 등록되어 있습니다.');
assert.match(read({ species: '왕버들' })[3], /^왕버들은/); assert.match(read({ species: '버드나무' })[3], /^버드나무 무리는/);
assert.match(read({ species: '은행나무' })[3], /향교와 서원/); assert.match(read({ species: '회화나무' })[3], /학자나무/);
assert.match(read({ species: '굴참나무' })[3], /도토리/); assert.match(read({ species: '반송' })[3], /^소나무는/);
assert.equal(read({ species: '꾸지뽕나무' }).length, 5); assert.equal(read({ species: '눈향나무' }).length, 5); // no account: relatives in name only
// a natural monument: the species only when its name holds it, then the class of the register
const monument = read({ species: '느티나무', label: '장성 단전리 느티나무', rank: 4, height: 0, girth: 0, age: 0 });
assert.deepEqual([monument[0], monument.at(-2)], ['수종 느티나무', CLASS.천연기념물]);
assert.deepEqual(read({ species: '느티나무', label: '어느 마을 숲', rank: 4, height: 0, girth: 0, age: 0 }), [CLASS.천연기념물, SOURCE]);

// the plate of a built tree is a marker of read.js with its own prompt and lines
const env = { H: () => 20, free: () => true, road: () => null, bare: true };
const out = { far: sculpt(), near: sculpt(), text() {}, solid() {}, crown() {} };
for (const _ of build(site(), env, out)); // every step
const m = out.marker;
assert(m && m.heritage === '보호수' && m.prompt === PROMPT && m.y === 20 && Math.hypot(m.x - 500, m.z - 700) < 12);
assert.deepEqual(await m.read(), read());
const markers = new Map([['tree', m], ['far', { ...m, x: m.x + 30 }]]);
assert.equal(nearest(markers, m.x + 1.5, 20, m.z).key, 'tree');
assert.equal(nearest(markers, m.x + 9, 20, m.z), null);

// one registry slot offers the tree with its prompt and shows its lines; a heritage board keeps its own
const shown = [], slots = [], st = { mode: 'walk', pos: { x: m.x + 1.5, y: 20, z: m.z } };
globalThis.__game = { st, interact: { register: s => slots.push(s), show: (...a) => shown.push(a) } };
const world = { markers, signal: null };
bindReader(world); bindReader(world);
assert.equal(slots.length, 1);
const offers = [];
slots[0].near(st.pos.x, st.pos.z, offers);
assert(offers.length === 1 && offers[0].label === PROMPT);
await offers[0].run();
assert.deepEqual(shown[0], ['보호수', read(), []]);
markers.set('board', { heritage: '시험 석탑', rank: '보물', x: st.pos.x, z: st.pos.z + 1, y: 20 });
offers.length = 0; slots[0].near(st.pos.x, st.pos.z, offers);
assert.equal(offers[0].label, '국가유산 안내판 읽기');
await offers[0].run();
assert(shown[1][0] === '시험 석탑' && shown[1][1][0] === CLASS.보물);
delete globalThis.__game;
console.log(`tree notices: ${told} of ${trees} trees tell of their species, ${SPECIES.length} accounts, ${seen.size} different lines read in English`);
