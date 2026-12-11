// 업적 카드 줄 배치(gpu-a shots-1212-d 4: 칸 약 207 px 에서 'Five-day markets visited'가 줄바꿈되어 0/20 이 막대 위로 밀림):
// 배지, 아이콘, 이름, 숫자가 한 줄(ach-h, flex, 줄바꿈 없음), 이름만 줄임표, 숫자는 오른쪽 고정, 막대는 따로 아래.
// 10줄 모두 한국어와 영어에서 글자 폭 어림(13px)이 칸 안에 드는지(가득 찬 숫자 n/n 로), 역 수집가 노선 줄도 같은 모양
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { barHtml } = await import('../public/journey/achieve-core.js');

// 1. 모양: 숫자가 이름과 같은 줄 안(ach-h), 막대는 그 뒤
const h = barHtml({ badge: '🥉', icon: '🧺', name: '오일장 구경', got: 0, goal: 20, frac: 0 });
assert.match(h, /^<div class="ach-row"><div class="ach-h"><b>🥉<\/b> 🧺 <span>오일장 구경<\/span> <em>0\/20<\/em><\/div><div class="ach-bar">/);
const src = fs.readFileSync(path.join(ROOT, 'public/journey/city-discovery.js'), 'utf8'), css = src.match(/acss\.textContent = '([^']*)'/)[1];
assert.ok(/\.ach-h\{[^}]*display:flex[^}]*white-space:nowrap/.test(css), 'one line');
assert.ok(/\.ach-h span\{[^}]*min-width:0[^}]*text-overflow:ellipsis/.test(css), 'only the name shrinks');
assert.ok(/\.ach-h em\{[^}]*flex:none/.test(css), 'the number never wraps or shrinks');
assert.ok(!/float:right/.test(css), 'no float (it dropped onto the bar)');

// 2. 실제 카드 10줄의 글자, 한국어와 영어
const el = () => { const cls = new Set(); return { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} }; };
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
const G = { st: { mode: 'walk', pos: { x: 0, z: 0 } }, map: { dest: null }, heightAt: () => 0 };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G });
const rows = cd.achieveCard(0, 0).rows;
assert.equal(rows.length, 10);
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ictx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ictx);
await win.__i18n.enable();
// 13px 글자 폭 어림(넉넉하게): 한글 13, 그림 글자 18, 대문자 9, 그 밖의 라틴과 숫자 7.5, 빈칸 4, 칸 사이 gap 4 x 3
const wid = s => [...s].reduce((w, c) => w + (/[가-힣]/.test(c) ? 13 : /\p{Extended_Pictographic}/u.test(c) ? 18 : /[A-Z]/.test(c) ? 9 : c === ' ' ? 4 : /[️‍]/.test(c) ? 0 : 7.5), 0);
const COL = 207;
const report = [];
for (const r of rows) for (const [lang, name] of [['ko', r.name], ['en', win.__i18n.tr(r.name)]]) {
  const num = `${r.goal}/${r.goal}`, w = wid(r.badge) + wid(` ${r.icon} `) + wid(name) + wid(' ') + wid(num) + 12;
  report.push(`${lang} ${name} ${Math.round(w)}px`);
  assert.ok(!/[가-힣]/.test(lang === 'en' ? name : ''), name);
  assert.ok(w <= COL, `${lang} '${name} ${num}' about ${Math.round(w)} px > ${COL} px`);
}
assert.equal(win.__i18n.tr('오일장 구경'), '5-day markets');
// 역 수집가 노선 줄도 같은 barHtml(같은 모양)
const mcard = cd.metroCard(0, 0);
assert.ok(mcard.desc.includes('<div class="ach-h"><b>⬜</b> 🚇 <span>부산 1호선</span>'));
for (const l of cd.metro.lines) { const w = wid('⬜') + wid(' 🚇 ') + wid(win.__i18n.tr(l.name)) + wid(` ${l.st.length}/${l.st.length}`) + 12; assert.ok(w <= COL, l.name + ' ' + w); }
console.log(`[PASS] achievements layout: number pinned on the name line (flex, nowrap, ellipsis only on the name), all 10 rows fit ${COL} px in ko and en (widest ${report.sort((a, b) => parseInt(b.split(' ').pop()) - parseInt(a.split(' ').pop()))[0]})`);
