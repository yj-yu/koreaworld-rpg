// 물가의 Shift+K 는 물수제비만(gpu-a shots-1213-n 3절): Shift+K 는 본래 아바타 꾸미기(streamer-shaders.json ui.kMap KeyK, main.js:
// Shift 면 toggleWardrobe). window 에 바로 보낸 키는 같은 대상에서 등록 순서로 불려, 먼저 등록된 main.js 처리기가 물수제비의
// stopImmediatePropagation 보다 먼저 창을 열었음. 이제 물수제비가 물가에 있는 동안 Shift+K 를 '맡은 키'(src/key-claims.js)로 올리고
// main.js 처리기는 맡은 키를 건너뜀. Node EventTarget 은 capture 와 상관없이 등록 순서로 부르므로 그 나쁜 순서를 그대로 재현함
// Run: node tests/skip-key-claim.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rd = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const { claimed, keyClaims } = await import('../src/key-claims.js');

// 1. 표
const kd = (code, o = {}) => Object.assign(new Event('keydown', { cancelable: true }), { code, key: code.slice(3).toLowerCase(), shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, repeat: false }, o);
assert.equal(claimed(kd('KeyK', { shiftKey: true })), false, 'nothing claimed at first');
const f = e => e.code === 'KeyQ'; keyClaims().add(f);
assert.equal(claimed(kd('KeyQ')), true); keyClaims().delete(f); assert.equal(claimed(kd('KeyQ')), false);
keyClaims().add(() => { throw new Error('x'); }); assert.equal(claimed(kd('KeyQ')), false, 'a broken claim is ignored'); keyClaims().clear();
assert.equal(claimed(null), false);

// 2. main.js: 맡은 키 확인이 처리기 맨 앞(repeat 다음), 키 표(keyActions) 보다 먼저. Shift+K 가 정말 아바타 꾸미기인지도
const main = rd('src/main.js'), h0 = main.search(/addEventListener\('keydown', e => \{\n  if \(e\.repeat(?: \|\| border\.busy)?\) return;/); // (border.busy: the North Korea border crossing holds the keys)
assert.ok(h0 > 0 && main.includes("import { claimed } from './key-claims.js';"));
const body = main.slice(h0, main.indexOf('\n});', h0));
assert.ok(body.indexOf('if (claimed(e)) return;') > 0 && body.indexOf('if (claimed(e)) return;') < body.indexOf('keyActions[e.code]'), 'claim check before the key table');
const kMap = JSON.parse(rd('public/data/streamer-shaders.json')).ui.kMap, kHsrc = main.slice(main.indexOf('const kH = ['), main.indexOf('const keyActions'));
const entries = kHsrc.slice(kHsrc.indexOf('[') + 1).split(/,\n\s*|, (?=\(\)|e =>|triggerActionG|phoneT)/).map(s => s.trim()).filter(Boolean);
assert.ok(entries[kMap.indexOf('KeyK')]?.includes('avatar.toggleWardrobe()'), 'KeyK with Shift is the avatar wardrobe: ' + entries[kMap.indexOf('KeyK')]);

// 3. 게임: window 를 Node EventTarget 으로. main.js 처리기와 같은 순서(먼저 등록, 맡은 키 건너뜀, KeyK 는 Shift 면 옷장 아니면 옷 바꾸기)
const win = new EventTarget(), wardrobe = [], skin = [];
globalThis.addEventListener = (t, fn, o) => win.addEventListener(t, fn, o); globalThis.removeEventListener = (t, fn, o) => win.removeEventListener(t, fn, o);
const keyActions = { KeyK: e => (e.shiftKey ? wardrobe.push(1) : skin.push(1)) };
win.addEventListener('keydown', e => { if (e.repeat) return; if (claimed(e)) return; keyActions[e.code]?.(e); });
const O = JSON.parse(rd('public/chunks/manifest.json')).origin, toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
let T = Date.parse('2026-12-14T15:00:00+09:00'); Date.now = () => T;
const el = () => ({ classList: { s: new Set(), add(c) { this.s.add(c); }, remove(c) { this.s.delete(c); }, toggle() {}, contains(c) { return this.s.has(c); } }, setAttribute() {}, style: {}, innerHTML: '', appendChild() {}, remove() {}, addEventListener() {} });
globalThis.document = { createElement: el, getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } }, activeElement: null };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
const [px, pz] = toXZ(35.15315, 129.11866);
const G = { st: { pos: { x: px, z: pz }, mode: 'walk' }, env: { tod: 'noon' }, weather: { mode: 'clear' }, heightAt: () => 0, traffic: { riding: null, agents: [] }, coverAt: (x, z) => (z > pz + 5 ? 3 : 1) };
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: () => {}, toXZ, G, reward: () => {}, teleport: () => {} });
const press = (o = {}) => { const d = kd('KeyK', { shiftKey: true, ...o }); win.dispatchEvent(d); win.dispatchEvent(Object.assign(new Event('keyup'), { code: 'KeyK', shiftKey: o.shiftKey ?? true })); return d; };
// 물가: Shift+K 두 번 = 물수제비 한 번, 옷장은 안 열림
assert.equal(cd.checkSkip(px, pz), true);
const R0 = Math.random; Math.random = () => 0;
press(); assert.notEqual(cd.skip.winding(T), null, 'first press winds up');
T += 600; press();
Math.random = R0;
assert.equal(cd.skip.throws, 1, 'second press throws');
assert.equal(wardrobe.length, 0, 'the avatar wardrobe does not open at the water edge');
// 물가에서도 맨 K 는 그대로 옷 바꾸기, Ctrl+Shift+K 도 본 게임 몫
press({ shiftKey: false }); assert.equal(skin.length, 1); press({ ctrlKey: true }); assert.equal(wardrobe.length, 1); wardrobe.length = 0;
// 글 입력 중이면 맡지 않음
document.activeElement = { tagName: 'INPUT' }; press(); assert.equal(wardrobe.length, 1); document.activeElement = null; wardrobe.length = 0;
// 물가를 떠나면 맡은 키를 놓음: Shift+K 는 다시 옷장
G.st.mode = 'drive'; assert.equal(cd.checkSkip(px, pz), false); assert.equal(keyClaims().size, 0);
press(); assert.equal(wardrobe.length, 1, 'away from water Shift+K opens the wardrobe again');
G.st.mode = 'walk'; assert.equal(cd.checkSkip(px, pz - 40), false); press(); assert.equal(wardrobe.length, 2);
assert.equal(cd.skip.throws, 1);

console.log('[PASS] skip key claim: at the water edge Shift+K only skips stones even when keys go straight to window and the main key handler was registered first (it skips claimed keys, src/key-claims.js); plain K, Ctrl+Shift+K and typing stay with the game; away from water Shift+K opens the avatar wardrobe again');
process.exit(0);
