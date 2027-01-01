// 별 보기(public/journey/stargaze-core.js): 맑은 시골 밤 Shift+L 로 은하수 띠 쪽을 올려다봄(__game.shot 자세), 놀이용 별자리 4개(점,선,이름), 처음 한 번 도장.
// 시선이 띠 위, 별자리가 모두 화면 안이고 서로 안 겹침(실제 three 투영), 알림 줄 조건, 키와 끝내기, 제자리 teleport 뒤 출발점 그대로, three-ns, 영어
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import * as FULL from 'three';
import * as NS from '../src/three-ns.js';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SG = await import('../public/journey/stargaze-core.js');
const { bandLook, layoutPatterns, llOf, createStargaze, PATTERNS, STAR_KEY, MIN_AMT, LOOK_EL, LOOK_FOV, EYE, STAR_REWARD } = SG;
const { BAND_POLE } = await import('../public/journey/night-sky.js');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];

// 1. 시선: 띠 위, 고도 LOOK_EL, shot 방향 규칙(main.js photo: 앞 = (sin h cos p, sin p, -cos h cos p))
const look = bandLook(), pole = BAND_POLE.map(v => v / Math.hypot(...BAND_POLE));
assert.ok(look.off < 0.01, 'look direction on the Milky Way band ' + look.off);
const h = look.heading * Math.PI / 180, p = look.pitch * Math.PI / 180, fwd = [Math.sin(h) * Math.cos(p), Math.sin(p), -Math.cos(h) * Math.cos(p)];
assert.ok(fwd.every((v, i) => Math.abs(v - look.dir[i]) < 1e-9) && look.pitch === LOOK_EL);
// 2. 별자리: 4개, 선 번호 맞음, 화면(실제 카메라 fov 75, 16:9) 안, 서로 화면 상자 안 겹침, 대삼각형,백조는 띠 가까이
const P = layoutPatterns(look);
assert.equal(P.length, 4); assert.ok(P.length >= 3 && P.length <= 4);
const cam = new FULL.PerspectiveCamera(LOOK_FOV, 16 / 9, 0.3, 24e3); cam.position.set(0, 0, 0); cam.lookAt(...look.dir); cam.updateMatrixWorld();
const boxes = P.map(q => {
  for (const [i, j] of q.lines) assert.ok(q.stars[i] && q.stars[j]);
  const sp = q.stars.map(d => new FULL.Vector3(...d).multiplyScalar(1000).project(cam));
  for (const v of sp) assert.ok(Math.abs(v.x) < 0.92 && Math.abs(v.y) < 0.85 && v.z < 1, `${q.id} star on screen`);
  for (const d of q.stars) assert.ok(Math.asin(d[1]) * 180 / Math.PI > 25, 'well above the horizon');
  return { x0: Math.min(...sp.map(v => v.x)), x1: Math.max(...sp.map(v => v.x)), y0: Math.min(...sp.map(v => v.y)), y1: Math.max(...sp.map(v => v.y)), q };
});
for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) { const A = boxes[a], B = boxes[b]; assert.ok(A.x1 < B.x0 || B.x1 < A.x0 || A.y1 < B.y0 || B.y1 < A.y0, `${A.q.id} / ${B.q.id} apart on screen`); }
for (const id of ['triangle', 'cross']) { const c = P.find(q => q.id === id).center; assert.ok(Math.abs(c.reduce((s, v, i) => s + v * pole[i], 0)) < 0.3, id + ' near the band'); }
assert.deepEqual(PATTERNS.map(q => q.stars.length), [7, 5, 3, 5]);
// toXZ 거꾸로
const ll = llOf(toXZ), [tx, tz] = toXZ(36.5684, 128.7294), [la, lo] = ll(tx, tz);
assert.ok(Math.abs(la - 36.5684) < 1e-9 && Math.abs(lo - 128.7294) < 1e-9);

// 3. 진행(가짜 게임): 알림 줄, 키, 자세, 그림, 이름, 도장, 끝내기
const els = {}, listeners = {};
const mkEl = () => { const e = { classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle(c, on) { (on ?? !this.s.has(c)) ? this.s.add(c) : this.s.delete(c); }, contains(c) { return this.s.has(c); } }, setAttribute() {}, innerHTML: '', textContent: '' }; return new Proxy(e, { set(o, k, v) { o[k] = v; if (k === 'id') els[v] = o; return true; } }); };
const bodyCls = new Set();
const D = { createElement: mkEl, getElementById: id => els[id] || null, head: { appendChild() {} }, body: { appendChild() {}, classList: { contains: c => bodyCls.has(c) } } };
const win = { innerWidth: 1600, innerHeight: 900, addEventListener: (t, f) => { (listeners[t] ||= []).push(f); } };
const shots = [], ends = [], toasts = [], rewards = [];
const camera = new FULL.PerspectiveCamera(65, 16 / 9, 0.3, 24e3);
const [ax, az] = toXZ(36.5684, 128.7294);
const G = { st: { mode: 'walk', pos: { x: ax, z: az }, tpFrom: [1, 2, 3] }, nightSky: { amount: 1 }, scene: new FULL.Scene(), THREE: NS, camera,
  shot: async (lat, lon, heading, eye, pitch, fov, snap) => {
    shots.push([lat, lon, heading, eye, pitch, fov, snap]); G.st.tpFrom = [0, 0, 0];
    const hh = heading * Math.PI / 180, pp = pitch * Math.PI / 180; camera.fov = fov; camera.updateProjectionMatrix();
    camera.position.set(ax, 50 + eye, az); camera.lookAt(ax + Math.sin(hh) * Math.cos(pp), 50 + eye + Math.sin(pp), az - Math.cos(hh) * Math.cos(pp)); camera.updateMatrixWorld();
  },
  endShot: () => ends.push(1) };
const saved = {}; let lvl = 'all', saves = 0;
const sg = createStargaze({ G, toXZ, saved, save: () => saves++, toast: m => toasts.push(m), reward: (x, w) => rewards.push([x, w]), level: () => lvl, D, win });
assert.equal(sg.tick(), true); assert.ok(els['star-hint'].classList.contains('on') && els['star-hint'].innerHTML.includes(`<kbd>${STAR_KEY.label}</kbd>`) && STAR_KEY.label === 'Shift+L');
lvl = 'off'; assert.equal(sg.tick(), false); assert.ok(!els['star-hint'].classList.contains('on'), 'hint hidden with notices off'); lvl = 'all';
G.nightSky.amount = MIN_AMT - 0.1; assert.equal(sg.tick(), false, 'not bright enough (city, cloud, day)');
assert.equal(await sg.start(), 'not-now'); assert.equal(shots.length, 0); assert.ok(toasts.at(-1).startsWith('⭐ 맑은 밤 시골에서만'));
G.nightSky.amount = 1; G.st.mode = 'drive'; assert.equal(sg.tick(), false, 'not while driving'); G.st.mode = 'walk';
bodyCls.add('photo-mode'); assert.equal(sg.tick(), false, 'not in photo mode'); bodyCls.delete('photo-mode');
// Shift+L
const key = (code, shift = false) => listeners.keydown.forEach(f => f({ code, shiftKey: shift, repeat: false }));
key('KeyL'); assert.equal(shots.length, 0, 'plain L does nothing');
key('KeyL', true); await new Promise(r => setImmediate(r));
assert.equal(shots.length, 1);
const [sl, so, sh, se, sp2, sf, ss] = shots[0];
assert.ok(Math.abs(sl - 36.5684) < 1e-9 && Math.abs(so - 128.7294) < 1e-9 && Math.abs(sh - look.heading) < 1e-9 && se === EYE && sp2 === LOOK_EL && sf === LOOK_FOV && ss === 0, 'shot pose at the player, no road snap');
assert.deepEqual(G.st.tpFrom, [1, 2, 3], 'same-spot teleport does not count as a trip');
const grp = G.scene.getObjectByName('journey-constellations');
assert.ok(grp && sg.active);
const nStars = PATTERNS.reduce((s, q) => s + q.stars.length, 0), nSeg = PATTERNS.reduce((s, q) => s + q.lines.length, 0);
assert.equal(grp.getObjectByName('constellation-stars').geometry.getAttribute('position').count, nStars);
assert.equal(grp.getObjectByName('constellation-lines').geometry.getAttribute('position').count, nSeg * 2);
assert.ok(grp.children.every(o => o.material.depthWrite === false && o.material.toneMapped === false));
const names = sg.active.names;
assert.equal(names.length, 4);
for (const n of names) assert.ok(n.x > 0 && n.x < 1600 && n.y > 0 && n.y < 900 && n.stars.every(([x, y]) => x > 0 && x < 1600 && y > 0 && y < 900), 'names and stars on screen ' + n.id);
assert.ok(els['star-names'].classList.contains('on') && names.every(n => els['star-names'].innerHTML.includes(`<b>${n.name}</b><small>${n.shape}</small>`)) && els['star-names'].innerHTML.includes('놀이용'));
assert.ok(!els['star-hint'].classList.contains('on'), 'hint hidden while looking');
assert.ok(saved.stars > 0 && saves === 1); assert.deepEqual(rewards, [STAR_REWARD]); assert.equal(toasts.at(-1), `⭐ 밤하늘 도장: 별자리 4개 +${STAR_REWARD[0]} XP`);
// 움직임 키로 돌아감, 정리
let disposed = 0; grp.children.forEach(o => o.geometry.addEventListener('dispose', () => disposed++));
key('KeyW'); assert.equal(ends.length, 1); assert.equal(sg.active, null); assert.equal(G.scene.getObjectByName('journey-constellations'), undefined); assert.equal(disposed, 2);
assert.ok(!els['star-names'].classList.contains('on'));
// 두 번째: 도장 없음, Shift+L 로 끔, Esc, 휠, 하늘이 흐려지면
key('KeyL', true); await new Promise(r => setImmediate(r)); assert.ok(sg.active); assert.equal(rewards.length, 1, 'stamp once');
key('KeyL', true); assert.equal(sg.active, null); assert.equal(ends.length, 2);
key('KeyL', true); await new Promise(r => setImmediate(r)); key('Escape'); assert.equal(sg.active, null);
key('KeyL', true); await new Promise(r => setImmediate(r)); listeners.wheel.forEach(f => f()); assert.equal(sg.active, null);
key('KeyL', true); await new Promise(r => setImmediate(r)); G.nightSky.amount = 0.2; sg.tick(); assert.equal(sg.active, null, 'clouds roll in: back down');
assert.equal(ends.length, 5);

// 4. city-discovery 연결: shot 있는 게임이면 하나, 폴 검사, 제자리 철도 여행 카드 없음
globalThis.document = { createElement: () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {} }), getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setInterval = () => ({ unref() {} }); globalThis.setTimeout = () => 0;
const G2 = { st: { mode: 'walk', pos: { x: ax, z: az } }, env: {}, map: { dest: null }, shot: async () => {}, endShot() {} };
Object.defineProperty(G2, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G: G2 });
assert.ok(cd.stargaze && typeof cd.checkStars === 'function' && cd.checkStars() === false, 'wired; no night sky object means no hint');
assert.ok(rd('public/journey/city-discovery.js').includes('safe.checkStars();'));
assert.equal(cd.rail.trip(ax, az, ax, az), null, 'same-spot teleport gives no rail trip');

// 5. three-ns 이름, 영어
const src = rd('public/journey/stargaze-core.js');
for (const m of new Set([...src.matchAll(/\bT\.([A-Z][A-Za-z0-9]*)/g)].map(m => m[1]))) assert.ok(m in NS, 'three-ns has ' + m);
const dict = JSON.parse(rd('public/i18n/en.json'));
const w2 = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: w2, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => w2.__i18nDict, console, setTimeout, clearTimeout, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await w2.__i18n.enable();
const tr = s => w2.__i18n.tr(s);
assert.deepEqual(PATTERNS.map(q => tr(q.name)), ['Big Dipper', 'Cassiopeia', 'Summer Triangle', 'Cygnus']);
for (const q of PATTERNS) assert.equal(tr(q.shape), dict[q.shape]);
assert.equal(tr('밤하늘 올려다보기'), 'Look up at the night sky');
assert.equal(tr(`⭐ 밤하늘 도장: 별자리 4개 +${STAR_REWARD[0]} XP`), `⭐ Night sky stamp: 4 constellations +${STAR_REWARD[0]} XP`);
assert.ok(!/[가-힣]/.test(tr('별자리 모양은 놀이용이에요 (Esc 나 움직이면 돌아가요)')) && !/[가-힣]/.test(tr('⭐ 맑은 밤 시골에서만 별이 잘 보여요 (도시 불빛과 구름이 없는 곳)')));
assert.ok(!/[\u00b7\u2013\u2014]/.test(src));

console.log(`[PASS] stargazing: Shift+L on a clear rural night (sky amount >= ${MIN_AMT}, walking, notices not off for the hint) looks up ${LOOK_EL} deg along the Milky Way band (shot pose, no road snap, trip origin kept), 4 game constellations (${nStars} stars, ${nSeg} lines) on screen and apart, names under each, one-time stamp +${STAR_REWARD[0]} XP; back down on move keys, Esc, wheel, Shift+L or clouds; three-ns only; English`);
