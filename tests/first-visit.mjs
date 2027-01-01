// 광역시 첫 방문 장면(public/journey/cine-core.js): 처음 걸어서 도착하면 4초 카메라 훑기(도심 쪽, 높이 올랐다 돌아옴)와 도시 이름 카드.
// 건너뛰기(키, 마우스, 휠, 터치), 도시마다 한 번(저장), 알림 '모두'일 때만, 움직임 줄이기면 카드만, 걷지 않거나 사진 모드,J 창이면 다음 도착 때. 끝나면 카메라 값 그대로 되돌림
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { cinePose, yawToward, isMetro, createCinema, CINE_S, EASE_S, SWEEP, HIGH_PITCH, HIGH_DIST, CARD_S } = await import('../public/journey/cine-core.js');
const { CITY_DATA } = await import('../public/journey/city-data.js');

// 1. 자세: 처음,끝은 원래 카메라, 가운데는 높이 올라 도심 쪽을 가운데로 훑음
const base = { yaw: 2.5, pitch: 0.28, dist: 7 }, y0 = 0.3, close = (a, b, e = 1e-9) => Math.abs(a - b) < e;
for (const t of [0, CINE_S]) { const p = cinePose(t, base, y0); assert.ok(close(p.yaw, base.yaw) && close(p.pitch, base.pitch) && close(p.dist, base.dist), 'start and end = player camera ' + t); }
const mid = cinePose(CINE_S / 2, base, y0);
assert.ok(close(mid.yaw, y0, 1e-9) && close(mid.pitch, HIGH_PITCH) && close(mid.dist, HIGH_DIST), 'middle: high, facing downtown');
const a = cinePose(EASE_S, base, y0), b = cinePose(CINE_S - EASE_S, base, y0);
assert.ok(b.yaw - a.yaw > SWEEP * 0.5 && close(a.dist, HIGH_DIST) && close(b.dist, HIGH_DIST), 'sweeps across downtown while high');
let prev = cinePose(0, base, y0), maxStep = 0;
for (let t = 1 / 60; t <= CINE_S; t += 1 / 60) { const p = cinePose(t, base, y0); maxStep = Math.max(maxStep, Math.abs(Math.atan2(Math.sin(p.yaw - prev.yaw), Math.cos(p.yaw - prev.yaw))), Math.abs(p.dist - prev.dist) / 30); prev = p; }
assert.ok(maxStep < 0.08, 'smooth frame to frame ' + maxStep);
// yaw 쪽: 카메라 앞(-sin yaw, -cos yaw)이 도심을 봄
const yw = yawToward(0, 0, 300, -400); assert.ok(close(-Math.sin(yw), 0.6, 1e-9) && close(-Math.cos(yw), -0.8, 1e-9));
assert.deepEqual(CITY_DATA.cities.filter(isMetro).map(c => c.id).sort(), ['광주', '대구', '대전', '부산', '울산', '인천']);

// 2. 상태 기계(가짜 시계,프레임)
let T = 0; const frames = []; const cards = [];
const mk = (o = {}) => {
  const G = { st: { mode: 'walk', pos: { x: 0, z: 0 }, camYaw: 2.5, camPitch: 0.28, camDist: 7 } }, saved = {};
  const c = createCinema({ G, saved, raf: f => (frames.push(f), frames.length), caf: () => {}, now: () => T, level: () => o.level || 'all', reduced: () => !!o.reduced, card: (city, on) => cards.push([city.id, on]), canStart: () => !o.blocked, ...o.extra });
  return { G, saved, c };
};
const run = (ms) => { const end = T + ms; while (T < end) { T += 16; const f = frames.shift(); if (f) f(); } };
const busan = CITY_DATA.cities.find(c => c.id === '부산'), gn = CITY_DATA.cities.find(c => c.id === '강원 강릉시');
{
  T = 0; frames.length = 0; cards.length = 0;
  const { G, saved, c } = mk();
  assert.equal(c.arrive(gn, 500, 0), 'not-metro');
  assert.equal(c.arrive(busan, 0, -500), 'play'); assert.ok(saved.cine['부산']);
  assert.deepEqual(cards.at(-1), ['부산', true]);
  run(2000); assert.ok(G.st.camDist > 60 && G.st.camPitch > 0.35, 'high during the sweep');
  run(2100); assert.equal(c.active, null);
  assert.deepEqual([G.st.camYaw, G.st.camPitch, G.st.camDist], [2.5, 0.28, 7], 'camera restored exactly');
  assert.deepEqual(cards.at(-1), ['부산', false]);
  assert.equal(c.arrive(busan, 0, -500), 'seen', 'once per city');
  // 건너뛰기: 중간에 멈추면 바로 원래 카메라
  const k = mk(); k.c.arrive(CITY_DATA.cities.find(q => q.id === '대구'), 0, 0); run(1000);
  assert.ok(k.G.st.camDist > 7); assert.deepEqual(k.c.skip(), { city: '대구', skipped: true }); assert.equal(k.G.st.camDist, 7); assert.equal(k.c.active, null);
}
{
  T = 0; frames.length = 0;
  assert.equal(mk({ level: 'quiet' }).c.arrive(busan, 0, 0), 'toasts');
  assert.equal(mk({ level: 'off' }).c.arrive(busan, 0, 0), 'toasts');
  const w = mk(); w.G.st.mode = 'drive'; assert.equal(w.c.arrive(busan, 0, 0), 'later'); assert.ok(!w.saved.cine['부산'], 'driving: plays on a later arrival on foot');
  w.G.st.mode = 'walk'; assert.equal(w.c.arrive(busan, 0, 0), 'play');
  assert.equal(mk({ blocked: true }).c.arrive(busan, 0, 0), 'later');
  const r = mk({ reduced: true }); assert.equal(r.c.arrive(busan, 0, -500), 'card');
  run(1500); assert.deepEqual([r.G.st.camYaw, r.G.st.camPitch, r.G.st.camDist], [2.5, 0.28, 7], 'reduced motion: camera never moves');
  run(CARD_S * 1000); assert.equal(r.c.active, null);
}

// 3. 게임: 부산에 걸어 도착하면 장면, 키로 건너뜀, 저장, 다시 와도 없음. 알림 조용히면 없음
const listeners = {};
globalThis.addEventListener = (t, f) => { (listeners[t] ||= new Set()).add(f); };
globalThis.removeEventListener = (t, f) => { listeners[t]?.delete(f); };
const els = {};
const mkEl = () => { const e = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle(c, on) { (on ?? !this.s.has(c)) ? this.s.add(c) : this.s.delete(c); }, contains(c) { return this.s.has(c); } }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {} }; return new Proxy(e, { set(o, k, v) { o[k] = v; if (k === 'id') els[v] = o; return true; } }); };
globalThis.document = { createElement: () => mkEl(), getElementById: id => els[id] || null, head: { appendChild() {} }, body: mkEl(), documentElement: { style: { setProperty(k, v) { this[k] = v; } } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const callbacks = new Map();
globalThis.setInterval = () => ({ unref() {} });
globalThis.setTimeout = (fn, ms) => { callbacks.set(ms, fn); return fn; };
globalThis.clearTimeout = id => { for (const [ms, fn] of callbacks) if (fn === id) callbacks.delete(ms); };
const rafQ = []; globalThis.requestAnimationFrame = f => (rafQ.push(f), rafQ.length); globalThis.cancelAnimationFrame = () => {};
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const G = { st: { mode: 'walk', pos: { x: 0, z: 0 }, camYaw: 1, camPitch: 0.28, camDist: 7 }, env: {}, map: { dest: null } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G });
const titleBox = { offsetTop: 259, offsetHeight: 130 };
els['city-cine'].querySelector = sel => sel === '.cc-box' ? titleBox : null;
const arrivalBanner = els['city-banner'];
Object.assign(arrivalBanner, { offsetTop: 101, offsetHeight: 231 });
const [bx, bz] = toXZ(busan.lat, busan.lon);
G.st.pos.x = bx + 400; G.st.pos.z = bz;
cd.tick(bx + 400, bz);
assert.ok(cd.cine.active?.city.id === '부산', 'walking into Busan starts the scene');
const cineEl = els['city-cine'];
const stacked = () => document.body.classList.contains('cb-on');
const toastTop = () => parseFloat(document.documentElement.style['--cb-toast']);
assert.ok(stacked() && toastTop() > titleBox.offsetTop + titleBox.offsetHeight);
assert.ok(!arrivalBanner.classList.contains('on'), 'hold the banner while the title is visible');
assert.ok(cineEl.classList.contains('on') && cineEl.innerHTML.includes('<div class="cc-name">부산</div>') && cineEl.innerHTML.includes('첫 방문'));
assert.ok(listeners.keydown?.size && listeners.mousedown?.size && listeners.wheel?.size && listeners.touchstart?.size, 'skip listeners while playing');
assert.ok(Math.abs(cd.cine.active.yaw0 - yawToward(bx + 400, bz, bx, bz)) < 1e-9, 'sweep centred on the city centre (CITY_DATA)');
for (const f of [...listeners.keydown]) f({ key: 'w' });
assert.equal(cd.cine.active, null); assert.equal(G.st.camDist, 7); assert.equal(G.st.camYaw, 1);
assert.ok(!cineEl.classList.contains('on') && !listeners.keydown?.size, 'card hidden, listeners removed');
assert.ok(JSON.parse(mem.get([...mem.keys()].find(k => mem.get(k).includes('"cine"')))).cine['부산'], 'saved');
assert.ok(stacked(), 'keep the title slot reserved until it fades');
callbacks.get(650)();
assert.ok(arrivalBanner.classList.contains('on') && stacked(), 'show the queued banner after skipping');
assert.equal(toastTop(), arrivalBanner.offsetTop + arrivalBanner.offsetHeight + 10);
callbacks.get(5200)();
assert.ok(!arrivalBanner.classList.contains('on') && stacked(), 'allow the arrival banner to fade');
callbacks.get(5900)();
assert.ok(!stacked(), 'the first-time guide can return');
// 떠났다 다시: 없음
cd.tick(0, 0); cd.tick(bx + 400, bz); assert.equal(cd.cine.active, null);
// 알림 조용히: 대구 도착에도 없음
cd.setToastLevel('quiet');
const dg = CITY_DATA.cities.find(c => c.id === '대구'), [gx, gz] = toXZ(dg.lat, dg.lon);
cd.tick(0, 0); G.st.pos.x = gx; G.st.pos.z = gz; cd.tick(gx, gz);
assert.equal(cd.core.current?.id, '대구'); assert.equal(cd.cine.active, null); assert.ok(!cd.cine.saved['대구']);
cd.setToastLevel('all');

// 4. 소스: CSS 움직임 줄이기, 영어
const src = rd('public/journey/city-discovery.js');
assert.ok(/prefers-reduced-motion:reduce\)\{[^`]*#city-cine,#city-cine::before,#city-cine::after\{transition:none\}/.test(src));
assert.ok(src.includes("matchMedia?.('(prefers-reduced-motion: reduce)')"));
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout, clearTimeout, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
assert.equal(win.__i18n.tr('첫 방문'), 'First visit'); assert.equal(win.__i18n.tr('아무 키나 누르면 건너뛰어요'), 'Press any key to skip');
assert.ok(!/[가-힣]/.test(win.__i18n.tr('부산광역시')));
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/cine-core.js')));

console.log(`[PASS] first visit scene: 6 metro cities, ${CINE_S} s sweep (high ${HIGH_DIST} m, centred on the city centre, smooth, camera restored exactly), skip by key, mouse, wheel or touch, once per city (saved), only with notices on 'all', reduced motion = name card only, not while driving, in photo mode or with the J window (plays on a later arrival), English`);
