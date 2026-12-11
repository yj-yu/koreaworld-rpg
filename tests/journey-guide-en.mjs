// 여정 안내(J 창 '📖 여정 안내' 탭) 영어: 카드마다 제목과 모든 문장, 키 설명이 en.json 의 한 문장 항목 그대로(숫자만 채워) 번역되는지.
// 게임 번역기(public/i18n/i18n.js)를 vm 에서 영어 화면처럼(이름 로마자 바꾸기 켜짐) 돌림. 문장 안 ', ' 로 쪼개 조각마다 번역하다
// 로마자 조각이 섞이는 일(shots-1212-k 4번: 'KTX,SRT 8 Noseon Stn. 39 p...')을 잡음: 결과가 한 문장 항목을 채운 것과 글자 하나까지 같아야 함.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout, clearTimeout, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const HAN = /[가-힣]/;

// 한 문장 항목: 그대로이거나, 칸이 숫자뿐인 틀({0} 등)
const sq = s => s.replace(/\s+/g, ' ').trim();
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tpls = Object.keys(dict).filter(k => /\{\d+\}/.test(k) && HAN.test(k)).map(k => {
  const names = [], re = sq(k).split(/(\{\d+\})/).map(p => { const m = /^\{(\d+)\}$/.exec(p); if (m) { names.push(m[1]); return '([+\\-]?\\d[\\d,.]*)'; } return esc(p); }).join('');
  return { k, names, re: new RegExp('^' + re + '$') };
});
const expected = piece => {
  const t = sq(piece);
  if (dict[t] != null) return dict[t];
  const hits = tpls.map(p => ({ p, m: p.re.exec(t) })).filter(h => h.m);
  if (!hits.length) return null;
  const { p, m } = hits.sort((a, b) => b.p.k.length - a.p.k.length)[0];
  let v = dict[p.k];
  p.names.forEach((n, i) => { v = v.split('{' + n + '}').join(m[i + 1]); });
  return v.replace(/ {2,}/g, ' ').replace(/ ([,.)])/g, '$1').trim();
};

// 게임의 안내 카드
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
globalThis.document = { createElement: () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }), getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setInterval = () => ({ unref() {} }); globalThis.setTimeout = () => 0;
const G = { st: { mode: 'walk', pos: { x: 0, z: 0 } }, env: {}, map: { dest: null } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const guide = createCityDiscovery({ toast() {}, toXZ, G }).guide();
assert.ok(guide.length >= 16, 'cards ' + guide.length);

const bad = [];
let n = 0;
for (const g of guide) {
  const pieces = [g.title, ...g.desc.split(/<[^>]+>/)].filter(p => HAN.test(p));
  assert.ok(pieces.length >= 2, g.id + ' has text');
  for (const p of pieces) {
    n++;
    const want = expected(p), got = win.__i18n.tr(p);
    if (want == null) bad.push(`${g.id}: no whole-sentence entry for "${p}"`);
    else if (got !== want) bad.push(`${g.id}: "${p}" -> "${got}" (want "${want}")`);
    else if (HAN.test(got) || !/[A-Za-z]/.test(got)) bad.push(`${g.id}: not English "${got}"`);
  }
}
assert.deepEqual(bad, [], 'every guide card renders complete English sentences');
// 안내 문장에 ', ' 를 넣지 않음(번역기가 쉼표 조각을 먼저 맞춰 보는 길을 타지 않게)
const gsrc = rd('public/journey/guide-core.js'), body = gsrc.slice(gsrc.indexOf('export function buildGuide'), gsrc.indexOf('const esc = ')).split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
const commas = [...body.matchAll(/`([^`]*[가-힣][^`]*)`|'([^'\n]*[가-힣][^'\n]*)'/g)].map(m => m[1] ?? m[2]).filter(s => s.includes(', '));
assert.deepEqual(commas, [], 'no ", " inside guide sentences');
assert.ok(win.__i18n.tr('KTX,SRT 8개 노선 역 39곳: 역으로 순간이동하면 여행 카드가 뜨고 역 근처(250m)에서 도장').startsWith('KTX and SRT, 8 lines and 39 stations'), 'rail line (shots-1212-k row 4)');

console.log(`[PASS] journey guide English: ${guide.length} cards, ${n} pieces each equal to its whole en.json sentence (numbers filled) through the game's translator with romanizing on; no ", " in guide sentences; rail card fixed`);
