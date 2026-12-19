// 여정 화면 접근성: 글자 대비(반투명 판을 하얀 장면과 검은 장면 위에 겹친 나쁜 쪽, WCAG 2 상대 휘도, 보통 글자 4.5:1, 초점 고리 3:1),
// 최소 글자 12px, 메뉴 UI 크기(--uiz)를 따르는 규칙, 키보드 초점 고리, 움직임 줄이기, 화면 읽기 이름,역할(배너, 라디오, 퀴즈, 저장 코드 상자, 알림 칸, J 창),
// 저장 코드 상자 초점(열면 글 칸, Tab 안에서 돎, Esc 닫고 앞 초점으로), 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const src = fs.readFileSync(path.join(ROOT, 'public/journey/city-discovery.js'), 'utf8');
const qcss = fs.readFileSync(path.join(ROOT, 'public/quests/quests.css'), 'utf8');
const qjs = fs.readFileSync(path.join(ROOT, 'public/quests/quests.js'), 'utf8');
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

// 1. 대비: CSS 에서 값을 읽어 계산
const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const over = (top, a, bot) => top.map((v, i) => v * a + bot[i] * (1 - a));
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const col = s => { s = s.trim(); let m;
  if ((m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/i.exec(s))) return [[0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)), m[2] ? parseInt(m[2], 16) / 255 : 1];
  if ((m = /^#([0-9a-f]{3})$/i.exec(s))) return [[...m[1]].map(h => parseInt(h + h, 16)), 1];
  if ((m = /^rgba?\(([^)]+)\)$/.exec(s))) { const p = m[1].split(',').map(Number); return [p.slice(0, 3), p[3] ?? 1]; }
  throw new Error('color ' + s); };
const W = [[255, 255, 255], 1];
// 규칙에서 속성 값 하나
const prop = (css, sel, name) => { const esc = sel.replace(/[.*+?^${}()|[\]\\#]/g, '\\$&'); const m = new RegExp(`(?:^|[}\\n\\x60'])\\s*${esc}\\s*\\{([^}]*)\\}`).exec(css); assert.ok(m, 'rule ' + sel); const v = new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`).exec(m[1]); return v ? v[1].trim() : null; };
const worst = (layers, text, alpha = 1) => {
  let w = Infinity;
  for (const scene of [[255, 255, 255], [0, 0, 0]]) { let bg = scene; for (const [c, a] of layers) bg = over(c, a, bg); const [tc, ta] = text; w = Math.min(w, ratio(over(tc, ta * alpha, bg), bg)); }
  return Math.round(w * 100) / 100;
};
// 퀘스트 창은 공용 패널 스타일(src/ui/panels.css)을 쓰므로 그 위에 퀘스트 CSS가 덮는 순서대로 읽고, var(--x)는 :root와 패널 변수로 푼다.
const pcss = fs.readFileSync(path.join(ROOT, 'src/ui/panels.css'), 'utf8');
const vars = {};
for (const css of [html, pcss]) for (const m of css.matchAll(/(--[\w-]+)\s*:\s*([^;}\n]+)/g)) vars[m[1]] = m[2].trim();
const rv = v => { let g = 0; while (v && /var\(/.test(v) && g++ < 8) v = v.replace(/var\((--[\w-]+)(?:,([^)]*))?\)/g, (_, k, f) => vars[k] ?? (f || '').trim()); return v; };
// 선택자 목록(:is 포함)이 sel 요소를 고르는 마지막 규칙의 속성 값
const last = (cssList, sel, name, raw) => { let out = null;
  const norm = x => x.replace(/^html body\s+/, '').replace(/\s+/g, ' ').trim();
  for (const css of cssList) for (const m of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const sels = m[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/:where\(([^()]*)\)/g, '$1').trim(), is = /^(.*?):is\(([^)]*)\)(.*)$/.exec(sels);
    const list = is ? is[2].split(',').map(x => norm(is[1] + x.trim() + is[3])) : sels.split(',').map(norm);
    if (!list.includes(sel)) continue;
    const v = new RegExp(`(?:^|;)\\s*${name}\\s*:\\s*([^;]+)`).exec(m[2]); if (v) out = v[1].trim();
  }
  assert.ok(out, `${sel} ${name}`); return raw ? out : rv(out); };
const QC = [pcss, qcss];
const modalBg = col(last(QC, '#quest-modal', 'background')), sheetBg = col(last(QC, '#quest-modal .qpanel', 'background')), cardBg = col(last(QC, '#quest-modal .qcard', 'background'));
const J = [modalBg, sheetBg, cardBg];
const quizBg = col(prop(src, '#city-quiz', 'background')), bannerBg = col(prop(src, '#city-banner', 'background'));
const radioBg = col(/#journey-radio\{[^}]*background:(rgba\([^)]+\))/.exec(src)[1]), radioTitle = col(/#journey-radio b\{[^}]*color:(#[0-9a-f]+)/.exec(src)[1]);
const pfBg = col(prop(src, '#photo-frame .pf-t', 'background')), railBg = col(prop(src, '#rail-card', 'background')), viewBg = col(prop(src, '#view-hint', 'background'));
const codeBg = col(/background: 'rgba\(([^)]+)\)'/.exec(src) ? 'rgba(' + /background: 'rgba\(([^)]+)\)'/.exec(src)[1] + ')' : '#000');
const op = (css, sel) => Number(prop(css, sel, 'opacity') ?? 1);
const rows = [
  ['J card title', worst(J, col(last(QC, '#quest-modal .qcard b', 'color')))],
  ['J card text', worst(J, col(last(QC, '#quest-modal .qcard small', 'color')))],
  ['J card text (done card)', worst([modalBg, sheetBg, col(last(QC, '#quest-modal .qcard.done', 'background'))], col(last(QC, '#quest-modal .qcard small', 'color')))],
  ['J card button', worst([...J, col(last(QC, '#quest-modal .qcard button', 'background'))], col(last(QC, '#quest-modal .qcard button', 'color')))],
  ['J tab button', worst([modalBg, sheetBg], col(last(QC, '#quest-modal .qtabs button', 'color')))],
  ['quiz text', worst([quizBg], col(prop(src, '#city-quiz', 'color')))],
  ['quiz kicker', worst([quizBg], col(prop(src, '#city-quiz .qz-k', 'color')))],
  ['quiz footer, source, skip', worst([quizBg], col(prop(src, '#city-quiz .qz-f', 'color')))],
  ['quiz option', worst([quizBg, col(prop(src, '#city-quiz button', 'background'))], col(prop(src, '#city-quiz', 'color')))],
  ['quiz key cap', worst([col('#ffd36b')], col('#0b0f16'))],
  ['radio text', worst([radioBg], W)], ['radio title', worst([radioBg], radioTitle)],
  ['city banner name', worst([bannerBg], W)], ['city banner sub', worst([bannerBg], W, op(src, '#city-banner .cb-sub'))],
  ['city banner list', worst([bannerBg], W, op(src, '#city-banner .cb-list'))], ['city banner found (struck)', worst([bannerBg], W, op(src, '#city-banner .cb-list') * op(src, '#city-banner .cb-list s'))],
  ['photo frame title', worst([pfBg], W)], ['photo frame hint', worst([pfBg], W, op(src, '#photo-frame .pf-h'))],
  ['rail card', worst([railBg], W)], ['rail card estimate', worst([railBg], W, op(src, '#rail-card .rc-est'))],
  ['summit hint', worst([viewBg], W)], ['summit hint direction', worst([viewBg], W, op(src, '#view-hint .vh-d'))],
  ['save code box', worst([codeBg], W)],
];
const fails = rows.filter(([, v]) => v < 4.5);
assert.deepEqual(fails, [], 'every journey text >= 4.5:1 on the worst backdrop');
// 초점 고리 #ffd36b: 둘레 배경과 3:1 이상
const ring = col('#ffd36b');
for (const [n, l] of [['J window', J], ['quiz', [quizBg]], ['code box', [codeBg]]]) assert.ok(worst(l, ring) >= 3, `focus ring on ${n}: ${worst(l, ring)}`);

// 2. 글자 크기: 여정 화면 글자 12px 이상(도시 이름 등 큰 글자 포함)
const jcss = [...src.matchAll(/(?:css|qcss|vcss|acss|rcss)\.textContent = [`']([^`']*)[`']/g)].map(m => m[1]).join('\n') + /cs\.textContent = '([^']*)'/.exec(src)[1];
const sizes = [...jcss.matchAll(/font(?:-size)?:\s*(?:\d+\s+)?(\d+(?:\.\d+)?)px/g)].map(m => +m[1]);
assert.ok(sizes.length > 15 && Math.min(...sizes) >= 12, 'journey font sizes ' + sizes.join(','));
assert.ok(!/font-size:\s*11(\.5)?px/.test(qcss.match(/#quest-modal \.qcard small \{[^}]*\}/)[0]), 'J card text 12px');

// 3. UI 크기(--uiz, public/ui/menu.js 의 글자,화면 크기)를 따름
for (const sel of ['#city-banner', '#rail-card', '#city-quiz', '#view-hint', '#journey-radio', '#journey-code', '#photo-frame .pf-t', '#photo-frame .pf-h']) assert.ok(new RegExp(`body\\.ui-z ${sel.replace(/[.#]/g, m => '\\' + m)}[^{]*\\{[^}]*scale:var\\(--uiz\\)`).test(src), 'ui scale ' + sel);
assert.ok(/^var\(--uiz/.test(last(QC, '#quest-modal .qpanel', 'zoom', 1)) && /\(100vw - \d+px\) \/ var\(--uiz/.test(last(QC, '#quest-modal .qpanel', 'width', 1)) && /\/ var\(--uiz/.test(last(QC, '#quest-modal .qpanel', 'max-height', 1)), 'J window follows the UI scale and stays inside the screen');
assert.ok(fs.readFileSync(path.join(ROOT, 'public/ui/menu.js'), 'utf8').includes("D.body.style.setProperty('--uiz', s.zoom / 100)"), 'the game sets --uiz');

// 4. 키보드 초점 고리, 움직임 줄이기
const jRing = /:is\([^)]*#quest-modal[^)]*\) :focus-visible \{\s*outline: 2px solid (#[0-9a-f]{6})/.exec(pcss);
assert.ok(jRing && worst(J, col(jRing[1])) >= 3, 'J window focus ring');
assert.ok(src.includes('#city-quiz button:focus-visible{outline:2px solid #ffd36b') && src.includes('#journey-code button:focus-visible,#journey-code textarea:focus-visible{outline:2px solid #ffd36b'));
assert.ok((src.match(/prefers-reduced-motion:reduce/g) || []).length >= 3 && src.includes('#view-hint .vh-a{animation:none}'));

// 5. J 창(quests.js): 이름 있는 대화 상자, 열면 지금 탭에 초점, 닫으면 앞 초점, Tab 은 창 안, 카드 단추에 카드 제목 설명
for (const s of ["modalEl.setAttribute?.('role', 'dialog')", "modalEl.setAttribute?.('aria-modal', 'true')", "modalEl.setAttribute?.('aria-labelledby', h2.id)", "qReturn = D.activeElement", "qReturn?.focus?.()", "el.setAttribute?.('aria-describedby', tb.id)", "if (e.key !== 'Tab' || !open) return;"]) assert.ok(qjs.includes(s), 'quests.js: ' + s);

// 6. 게임: 역할과 이름, 저장 코드 상자 초점
const attrs = new Map(), listeners = {};
let active = null;
const el = tag => {
  const a = {}, cls = new Set(), q = {};
  const e = { tag, a, classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, style: {}, innerHTML: '', dataset: {}, value: '',
    setAttribute: (k, v) => { a[k] = String(v); }, getAttribute: k => a[k] ?? null, addEventListener: (t, f) => { (listeners[t] ||= []).push(f); }, remove() { e.removed = true; },
    focus() { active = e; }, select() {}, querySelector: s => (q[s] ||= el(s)), querySelectorAll: s => (s === 'textarea,button' ? [e.querySelector('textarea'), ...['b1', 'b2', 'b3'].map(k => (q[k] ||= el('button')))] : []) };
  return e;
};
const toastEl = el('div'), prevFocus = el('canvas'); toastEl.id = 'toast';
const made = [];
globalThis.document = { createElement: t => { const e = el(t); made.push(e); return e; }, getElementById: id => (id === 'toast' ? toastEl : null), head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, get activeElement() { return active; } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
Object.defineProperty(globalThis, 'navigator', { value: { clipboard: { writeText: async () => {}, readText: async () => '' } }, configurable: true });
const G = { st: { mode: 'walk', pos: { x: 0, z: 0 } }, env: {}, map: { dest: null } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G });
const byId = id => made.find(e => e.id === id);
assert.deepEqual([byId('city-banner').a.role, byId('city-banner').a['aria-live'], byId('city-banner').a['aria-atomic']], ['status', 'polite', 'true']);
assert.deepEqual([byId('rail-card').a.role, byId('rail-card').a['aria-live']], ['status', 'polite']);
assert.deepEqual([byId('journey-radio').a.role, byId('journey-radio').a['aria-live']], ['status', 'polite']);
const qz = byId('city-quiz'); assert.deepEqual([qz.a.role, qz.a['aria-label'], qz.a['aria-live']], ['region', '도시 퀴즈', 'polite'], 'quiz does not steal focus but is announced');
assert.ok(src.includes('class="qz-x" data-i="-1" aria-label="퀴즈 넘기기 (Esc)"'));
assert.deepEqual([toastEl.a.role, toastEl.a['aria-live']], ['status', 'polite'], 'the shared toast line is announced');
assert.equal(byId('view-hint').a['aria-live'], undefined, 'summit hint updates twice a second: not announced');
// 저장 코드 상자
active = prevFocus;
const box = cd.openImport();
assert.deepEqual([box.a.role, box.a['aria-modal'], box.a['aria-labelledby']], ['dialog', 'true', 'jc-title']); assert.ok(box.innerHTML.includes('<b id="jc-title">') && box.innerHTML.includes('class="jc-msg" role="alert"'));
const ta = box.querySelector('textarea'); assert.equal(active, ta, 'focus goes to the text box');
const kd = k => { let prevented = false; for (const f of listeners.keydown) f({ key: k, shiftKey: false, preventDefault() { prevented = true; }, stopPropagation() {} }); return prevented; };
const ring4 = box.querySelectorAll('textarea,button');
assert.ok(kd('Tab') && active === ring4[1]); kd('Tab'); kd('Tab'); assert.equal(active, ring4[3]); kd('Tab'); assert.equal(active, ta, 'Tab wraps inside the box');
for (const f of listeners.keydown) f({ key: 'Tab', shiftKey: true, preventDefault() {}, stopPropagation() {} }); assert.equal(active, ring4[3], 'Shift+Tab wraps backwards');
kd('Escape'); assert.ok(box.removed); assert.equal(active, prevFocus, 'focus returns where it was');

// 7. 영어: 새 이름표
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
for (const k of ['도시 퀴즈', '퀴즈 넘기기 (Esc)', '여정 코드']) assert.ok(dict[k] && !/[가-힣]/.test(dict[k]), 'en: ' + k);

console.log('[PASS] journey a11y: worst-case contrast (white and black scene) ' + rows.map(([n, v]) => `${n} ${v}`).join(', ') + '; min font 12px; UI scale; focus rings; reduced motion; roles and labels; code box focus trap');
