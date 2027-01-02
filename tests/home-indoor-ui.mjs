// 실내 화면 규칙 (정적 검사): public/interact/indoor-ui.js 가 숨기는 바깥 전용 버튼 id가 실제로 있고,
// 바깥 전용 키(변신 G, 차 F, 차고 V, 경주 Y, 지하철 U, 버스 B, 큰 지도 M, 자동 비행 Z, 낙하산 P)를 막으며,
// 우리 집(public/home/home.js)과 가게 안(public/interact/city-interact.js)이 둘 다 이 공용 화면과 '밖으로 나가기' 버튼을 쓰는지 본다.
// 브라우저 검사: 실내에서 __game.home.critic() 이나 await __game.interact.critic() 이 빈 배열이어야 한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync('public/interact/indoor-ui.js', 'utf8');
const ids = JSON.parse(src.match(/export const OUT_IDS = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const keys = JSON.parse(src.match(/export const OUT_KEYS = (\[[^\]]*\])/)[1].replace(/'/g, '"'));
const pool = ['index.html', 'public/mobile/mobile.js', 'src/main.js', 'src/map.js'].map(f => fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '').join('\n');
const fails = [];
for (const id of ids) if (!new RegExp(`['"#]${id}['"\\s]|id="${id}"`).test(pool)) fails.push(`hidden id "${id}" no longer exists (renamed?)`);
for (const k of ['KeyG', 'KeyF', 'KeyV', 'KeyY', 'KeyU', 'KeyB', 'KeyM', 'KeyZ', 'KeyP']) if (!keys.includes(k)) fails.push(`outdoor key ${k} not blocked indoors`);
if (keys.includes('KeyC') || ids.includes('mb-btn-view')) fails.push('the first and third person choice must work indoors');
for (const id of ['mb-btn-car', 'mb-btn-fly', 'fleet-btn']) if (!ids.includes(id)) fails.push(`outdoor button ${id} not hidden indoors`);
const home = fs.readFileSync('public/home/home.js', 'utf8'), shop = fs.readFileSync('public/interact/city-interact.js', 'utf8');
if (!/indoor-ui\.js/.test(home) || !/\['x', T\.ui\.out, \(\) => exit\(\)\]/.test(home)) fails.push('home does not use the shared indoor bar with a go-outside button');
if (!/indoor-ui\.js/.test(shop) || !/\['x', T\.inOut, \(\) => leave\(\)\]/.test(shop)) fails.push('shop interior does not use the shared indoor bar with a go-outside button');

// Replay the indoor capture handler. An F use must never reach an
// outdoor vehicle handler, even during a repeat or with no furniture.
{
  const { indoorUi } = await import('../public/interact/indoor-ui.js');
  const events = new EventTarget();
  let busy = false, visible = true, nearby = true, actions = 0, outside = 0;
  const D = { head: { appendChild() {} }, body: { appendChild() {} }, defaultView: new EventTarget(),
    getElementById: () => null,
    createElement: () => ({ ownerDocument: D, dataset: {}, addEventListener() {}, setAttribute() {}, remove() {} }) };
  globalThis.ResizeObserver = class { observe() {} disconnect() {} };
  globalThis.addEventListener = events.addEventListener.bind(events);
  globalThis.getComputedStyle = () => ({ visibility: visible ? 'visible' : 'hidden' });
  const ui = indoorUi({ D, cls: 'hm-in', id: 'hm-ui', active: () => true, isBusy: () => busy,
    useHere: () => { if (nearby) actions++; return nearby; } });
  events.addEventListener('keydown', () => outside++);

  // A diagnostic key sweep in front of the bed must never put a citizen
  // to sleep, open the menu or let the same key reach a car outside.
  let probe = 0;
  globalThis.KeyboardEvent = class extends Event {
    constructor(type, init) { super(type, init); this.code = init.code; this.repeat = init.repeat; }
  };
  Object.assign(D.body, { classList: { contains: () => true }, dispatchEvent(e) {
    if (e.type === 'keydown' && e.code === 'KeyF') probe++;
    return events.dispatchEvent(e);
  } });
  D.querySelectorAll = () => [];
  ui.el.getClientRects = () => [{}];
  ui.el.innerHTML = '<button data-u="0">Exit</button>';
  assert.deepEqual(ui.critic(), []);
  assert.equal(probe, 1);
  assert.equal(actions, 0, 'the indoor critic triggered a furniture action');
  assert.equal(outside, 0);
  delete globalThis.KeyboardEvent;
  const press = (init = {}) => events.dispatchEvent(Object.assign(new Event('keydown', { cancelable: true }), { code: 'KeyF', ...init }));
  press();
  press({ repeat: true });
  busy = true; press(); busy = false;
  visible = false; press(); visible = true;
  nearby = false; press(); nearby = true;
  assert.equal(outside, 0);
  assert.ok(press({ isComposing: true }));
  for (const key of ['ctrlKey', 'altKey', 'metaKey', 'shiftKey']) assert.ok(press({ [key]: true }));
  assert.ok(press({ keyCode: 229 }));
  assert.equal(outside, 0);
  D.activeElement = { tagName: 'TEXTAREA' };
  assert.ok(press());
  D.activeElement = { isContentEditable: true };
  assert.ok(press());
  assert.equal(outside, 2);
  assert.equal(actions, 1);
  ui.dispose();
}

if (fails.length) { console.error('[FAIL] indoor UI\n  ' + fails.join('\n  ')); process.exit(1); }
console.log(`[PASS] indoor UI: ${ids.length} outdoor buttons hidden, ${keys.length} keys blocked, home and shops have a go-outside button`);
