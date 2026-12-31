// 엽서: 사진 명소나 정상 전망 꼭대기에서 Shift+P, 지금 화면(렌더 직후 캔버스)을 종이 틀에 넣고 장소 이름, 도시, 날짜(KST)와 소인을 찍어
// JPEG 내려받기(toDataURL, 네트워크 없음). 틀 칸 계산, 다른 키는 그대로, 입력창에서는 안 받음, 실제 게터 G 와 0.5 s 폴 알림, 영어 캔버스 글자
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { layout, drawPostcard, kstStamp, safeName, MAX_W } = await import('../public/journey/postcard-core.js');

// 1. 날짜(KST), 파일 이름, 칸
assert.deepEqual(kstStamp(Date.UTC(2026, 11, 11, 15, 30)), { day: '2026.12.12', file: '20261212-0030' });
assert.equal(safeName('부산 영도/전망대?'), '부산-영도-전망대');
for (const [sw, sh] of [[1920, 1080], [1280, 720], [3840, 2160], [800, 1400]]) {
  const L = layout(sw, sh);
  assert.ok(L.img.w <= MAX_W && Math.abs(L.img.w / L.img.h - sw / sh) < 0.01, 'keeps the aspect ratio, at most 1600 wide');
  assert.equal(L.W, L.img.w + 2 * L.m); assert.equal(L.H, L.img.h + 2 * L.m + L.band);
}

// 기록하는 2D 문맥
const mkCtx = () => { const calls = []; return { calls, ctx: new Proxy({}, { get: (o, k) => (k in o ? o[k] : typeof k === 'string' && ['fillRect', 'drawImage', 'fillText', 'strokeRect', 'arc', 'beginPath', 'stroke', 'save', 'restore', 'setLineDash'].includes(k) ? (...a) => calls.push([k, ...a]) : undefined), set: (o, k, v) => { o[k] = v; return true; } }) }; };

// 2. 그리기: 화면 전체를 사진 칸에, 장소,도시,날짜 글자는 소인 왼쪽까지, 소인 원 두 개 안에 날짜
{
  const { ctx, calls } = mkCtx(), src = { id: 'screen' }, L = layout(1920, 1080);
  drawPostcard(ctx, src, 1920, 1080, { place: '두류공원', city: '대구', kind: '📸', now: Date.UTC(2026, 11, 11, 15, 30) });
  const di = calls.find(c => c[0] === 'drawImage');
  assert.deepEqual(di.slice(1), [src, 0, 0, 1920, 1080, L.img.x, L.img.y, L.img.w, L.img.h]);
  const texts = calls.filter(c => c[0] === 'fillText');
  assert.deepEqual(texts.map(c => c[1]), ['📸 두류공원', '대구  |  2026.12.12', '2026.12.12']);
  const arcs = calls.filter(c => c[0] === 'arc'), [, cx, , r] = arcs[0];
  assert.equal(arcs.length, 2);
  for (const t of texts.slice(0, 2)) { assert.ok(t[2] + t[4] < cx - r, 'title and city line stop left of the postmark'); assert.ok(t[3] > L.img.y + L.img.h, 'in the band below the photo'); }
  assert.ok(cx + r < L.W && texts[2][3] < L.H, 'postmark inside the card');
  const sr = calls.find(c => c[0] === 'strokeRect'); assert.ok(sr[1] + sr[3] <= L.W - L.m + 1e-6 && sr[2] + sr[4] <= L.H, 'stamp box inside the card');
}

// 3. 게임
const anchors = [], made = [];
let { ctx: pctx, calls: pcalls } = mkCtx();
const el = tag => {
  if (tag === 'canvas') { const c = { width: 0, height: 0, getContext: () => pctx, toDataURL: (t, q) => { made.push([c.width, c.height, t, q]); return 'data:image/jpeg;base64,AAAA'; } }; return c; }
  if (tag === 'a') { const a = { clicked: 0, click() { a.clicked++; }, remove() {} }; anchors.push(a); return a; }
  const cls = new Set(); return { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} };
};
const doc = { activeElement: null, createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
globalThis.document = doc;
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = fn => { fn(); return 0; }; globalThis.clearTimeout = () => {};
let poll = null; globalThis.setInterval = (fn, ms) => { if (ms === 500) poll = fn; return { unref() {} }; };
const kds = []; globalThis.addEventListener = (t, f, cap) => { if (t === 'keydown') kds.push([f, cap]); }; globalThis.removeEventListener = (t, f) => { const i = kds.findIndex(([g]) => g === f); if (i >= 0) kds.splice(i, 1); };
let fetched = 0; globalThis.fetch = () => { fetched++; throw Error('no network'); };
const warns = []; const cw = console.warn; console.warn = (...a) => warns.push(a.join(' '));
const { PHOTO_DATA } = await import('../public/journey/photo-data.js');
const dr = PHOTO_DATA.cities.find(c => c.id === '대구').spots.find(s => s[0] === '두류공원'), [dx, dz] = toXZ(dr[2], dr[3]);
let renders = 0;
const st = { mode: 'walk', onGround: true, camYaw: 0, pos: { x: dx, z: dz } };
const G = { st, heightAt: () => 0, scene: {}, camera: {}, renderer: { domElement: { width: 1920, height: 1080 }, render: () => renders++ } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
Object.defineProperty(G, 'weather', { get: () => ({}) });
const toasts = [];
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const { SCENE_REWARD } = await import('../public/journey/scenic-core.js');
const payouts = [];
const cd = createCityDiscovery({ reward: (...args) => payouts.push(args), toast: m => toasts.push(m), toXZ, G });
assert.equal(kds.length, 0, 'no key listener away from a spot');
// 두류공원은 연날리기 장소이기도 하다. CI 실행 시각에 상관없이 엽서만 가능한 새벽과 두 키가 함께 쓰이는 낮을 모두 확인한다.
const pollAtKst = (hour, minute = 0) => {
  const clock = Date.now;
  Date.now = () => Date.UTC(2026, 11, 12, hour - 9, minute);
  try { poll(); } finally { Date.now = clock; }
};
pollAtKst(6, 59);
const kd = kds.find(([f, cap]) => cap === true && /KeyP/.test(String(f)))?.[0];
assert.ok(kd && kds.length === 1, 'Shift+P listener (capture phase) only while at a photo spot or summit');
const key = (code, o = {}) => { const e = { code, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, repeat: false, prevented: 0, stopped: 0, preventDefault() { e.prevented++; }, stopImmediatePropagation() { e.stopped++; }, ...o }; kd(e); return e; };
// 폴: 사진 명소에 오면 알림 한 번
assert.ok(toasts.includes('📮 두류공원: Shift+P 엽서 저장')); const nT = toasts.length; pollAtKst(6, 59); assert.equal(toasts.length, nT, 'hint once');
// 오전 7시부터 연날리기 키가 추가돼도 엽서 키는 중복 등록되거나 다른 활동에 가로채이지 않는다.
pollAtKst(7);
assert.equal(kds.length, 2, 'postcard and kite shortcuts coexist during the day');
const kiteKd = kds.find(([f]) => f !== kd)?.[0];
assert.ok(kiteKd && kds.some(([f, cap]) => f === kd && cap === true));
const claims = code => [...globalThis.__keyClaims].some(f => f({ type: 'keydown', code, shiftKey: true }));
assert.ok(claims('KeyN') && !claims('KeyP'), 'kite claims Shift+N only');
kiteKd({ type: 'keydown', code: 'KeyP', shiftKey: true, preventDefault: () => assert.fail('kite intercepted Shift+P') });
pollAtKst(17, 59);
assert.equal(kds.length, 2, 'polling does not duplicate either shortcut');
assert.equal(toasts.length, nT, 'no duplicate postcard hint when the kite shortcut appears');
// 다른 키는 그대로
for (const e of [key('KeyP'), key('KeyP', { shiftKey: true, ctrlKey: true }), key('KeyO', { shiftKey: true })]) assert.equal(e.stopped, 0);
st.mode = 'drive'; assert.equal(key('KeyP', { shiftKey: true }).stopped, 0, 'driving: Shift+P stays the car neon (carjack)'); st.mode = 'walk';
doc.activeElement = { tagName: 'INPUT' }; assert.equal(key('KeyP', { shiftKey: true }).stopped, 0, 'typing in a field'); doc.activeElement = null;
assert.equal(anchors.length, 0);
// Shift+P: 렌더 한 번, 엽서 캔버스 크기, JPEG, 내려받기 이름, 저장 횟수
const RD = Date.now; Date.now = () => Date.UTC(2026, 11, 11, 15, 30);
let e; try { e = key('KeyP', { shiftKey: true }); } finally { Date.now = RD; }
assert.ok(e.stopped && e.prevented); assert.equal(renders, 1);
const L = layout(1920, 1080); assert.deepEqual(made.at(-1), [L.W, L.H, 'image/jpeg', .92]);
assert.equal(anchors.length, 1); assert.equal(anchors[0].download, 'postcard-두류공원-20261212-0030.jpg'); assert.ok(anchors[0].href.startsWith('data:image/jpeg') && anchors[0].clicked === 1);
assert.ok(pcalls.some(c => c[0] === 'fillText' && c[1] === '📸 두류공원') && pcalls.some(c => c[0] === 'fillText' && c[1] === '대구  |  2026.12.12'));
assert.equal(toasts.at(-1), '📮 엽서 저장: 두류공원');
assert.equal(JSON.parse(mem.get('koreaCityStamps')).post['p:대구/두류공원'] ?? Object.values(JSON.parse(mem.get('koreaCityStamps')).post)[0], 1);
assert.equal(key('KeyP', { shiftKey: true, repeat: true }).stopped, 1); assert.equal(anchors.length, 1, 'held key: no repeat');
// 저녁에는 연날리기만 끝나고 사진 장소를 벗어나야 엽서 키도 사라진다.
pollAtKst(18);
assert.deepEqual(kds, [[kd, true]], 'only the original postcard listener remains at dusk');
assert.ok(!claims('KeyN'), 'kite key released');
st.pos.x += 5000; pollAtKst(18); assert.equal(kds.length, 0, 'listener removed after leaving');
cd.makePostcard();
assert.equal(toasts.at(-1), '📮 엽서는 사진 명소나 정상 전망 꼭대기에서 Shift+P'); assert.equal(anchors.length, 1);
// 정상 전망 꼭대기(한라산, 구운 둘레 높이로): 🏔️
const { VIEW_TOP } = await import('../public/journey/view-top.js'), { RING_M } = await import('../public/journey/view-core.js');
const [hla, hlo, h0, ring] = VIEW_TOP['한라산 백록담'], [tx, tz] = toXZ(hla, hlo);
G.heightAt = (x, z) => { if (Math.hypot(x - tx, z - tz) < 1) return h0; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; if (Math.hypot(x - tx - Math.cos(a) * RING_M, z - tz - Math.sin(a) * RING_M) < 1) return ring[i]; } return h0 - 200; };
st.pos.x = tx; st.pos.z = tz; ({ ctx: pctx, calls: pcalls } = mkCtx());
const out = cd.makePostcard(tx, tz, Date.UTC(2026, 11, 11, 3));
assert.equal(out.place, '한라산 백록담'); assert.ok(pcalls.some(c => c[0] === 'fillText' && c[1] === '🏔️ 한라산 백록담'));
// 꼭대기가 아니면(옆 비탈) 안 됨
G.heightAt = () => 0; assert.equal(cd.makePostcard(tx + 300, tz, 0), null);
assert.equal(fetched, 0, 'no network'); assert.deepEqual(warns, []); console.warn = cw;
assert.ok(fs.readFileSync(path.join(ROOT, 'public/journey/city-discovery.js'), 'utf8').includes('checkPhoto(p.x, p.z); checkPost(p.x, p.z); checkSeason(p.x, p.z);'));

// 4. 영어: 캔버스 글자도 번역(window.__i18n.tr), 알림도
const dict = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/i18n/en.json'), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ictx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(fs.readFileSync(path.join(ROOT, 'public/i18n/i18n.js'), 'utf8'), ictx);
await win.__i18n.enable();
globalThis.__i18n = win.__i18n; G.heightAt = () => 0; st.pos.x = dx; st.pos.z = dz; ({ ctx: pctx, calls: pcalls } = mkCtx());
cd.makePostcard(dx, dz, Date.UTC(2026, 11, 11, 15, 30)); delete globalThis.__i18n;
const en = pcalls.filter(c => c[0] === 'fillText').map(c => c[1]);
for (const t of en) assert.ok(!/[가-힣]/.test(t), 'English canvas text: ' + t);
assert.equal(en[1], 'Daegu  |  2026.12.12');
for (const t of toasts) assert.ok(!/[가-힣]/.test(win.__i18n.tr(t)), 'English toast: ' + win.__i18n.tr(t));
// Album sites may be outside the arrival radius or inside another district.
// Verify the actual JPEG caption against the catalogue, including weekly picks.
const cityLabels = new Map(cd.core.cities.map(c => [c.id, c.name]));
assert.ok(cd.scenic.length >= 639);
// A download can be the first visit on touch devices. A failed export
// must leave the same first-photo opportunity as the F2 entry point.
const sample = cd.scenic[0], savedWidth = G.renderer.domElement.width;
G.renderer.domElement.width = 0;
const initial = payouts.length;
assert.equal(cd.makePostcard(sample.x, sample.z), null);
assert.equal(payouts.length, initial);
assert.ok(!cd.album.has('s:' + sample.id));
G.renderer.domElement.width = savedWidth;
for (const scene of cd.scenic) {
  const city = cityLabels.get(scene.city);
  assert.ok(city, scene.id);
  pcalls.length = 0;
  const before = payouts.length;
  const card = cd.makePostcard(scene.x, scene.z, Date.UTC(2026, 11, 11, 15, 30));
  assert.equal(card?.place, scene.name, scene.id);
  const caption = pcalls.filter(call => call[0] === 'fillText')[1][1];
  assert.equal(caption, city + '  |  2026.12.12', scene.id);
  assert.deepEqual(payouts.slice(before), [SCENE_REWARD], scene.id);
}
const afterAlbum = payouts.length;
assert.equal(cd.makePostcard(sample.x, sample.z)?.place, sample.name);
assert.equal(cd.album.saved['s:' + sample.id].n, 2);
assert.ok(cd.makePostcard(dx, dz));
assert.equal(payouts.length, afterAlbum, 'repeat downloads and metro sites do not pay a scenic reward');

// A photo taken after opening the same save must see the postcard key.
const restored = createCityDiscovery({ toast: () => {}, toXZ, G: { st, heightAt: G.heightAt }, reward: (...args) => payouts.push(args) });
assert.notEqual(restored.album, cd.album);
assert.equal(restored.album.saved['s:' + sample.id].n, 2);
st.pos.x = sample.x; st.pos.z = sample.z;
doc.body.classList.contains = name => name === 'photo-mode';
const revisit = restored.checkScene(sample.x, sample.z);
assert.equal(revisit.first, false);
assert.equal(restored.album.saved['s:' + sample.id].n, 3);
assert.equal(payouts.length, afterAlbum, 'F2 cannot reclaim the first postcard reward');
assert.equal(fetched, 0, 'album captions use existing local data');
console.log(`[PASS] postcard: Shift+P at a photo spot or summit, framed JPEG download (${L.W}x${L.H} from 1920x1080) with place, city, KST date and postmark, no network, other keys untouched, hint once, English canvas text ("${en[0]}")`);
