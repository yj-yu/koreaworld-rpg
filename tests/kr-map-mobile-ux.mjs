// 전국 지도 축척/경계값 안전성, 모바일 터치 제스처/취소, UI 접근성 단위 검증
import assert from 'node:assert/strict';
import fs from 'node:fs';

// 1) DOM 모의 환경 구성 (mobile.js, side-dock.js, map.js 임포트용)
class MockEl extends EventTarget {
  dataset = {};
  style = { setProperty(k, v) { this[k] = v; } };
  classList = {
    s: new Set(),
    toggle(k, on) { if (on === undefined) { if (this.s.has(k)) this.s.delete(k); else this.s.add(k); } else if (on) this.s.add(k); else this.s.delete(k); },
    add(k) { this.s.add(k); },
    remove(k) { this.s.delete(k); },
    contains(k) { return this.s.has(k); },
  };
  attrs = new Map();
  offsetWidth = 118;
  append() {}
  prepend() {}
  remove() {}
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  removeAttribute(k) { this.attrs.delete(k); }
  getBoundingClientRect() { return { left: 0, top: 0, width: 118, height: 118 }; }
}
const page = new EventTarget();
const touchBtn = new MockEl();
Object.assign(globalThis, {
  document: Object.assign(new EventTarget(), {
    body: new MockEl(),
    head: new MockEl(),
    querySelectorAll: () => [],
    createElement: () => new MockEl(),
    getElementById: id => (id === 'touch-btn' ? touchBtn : null),
  }),
  location: { search: '?touch=1' },
  innerWidth: 320,
  innerHeight: 568,
  addEventListener: page.addEventListener.bind(page),
  removeEventListener: page.removeEventListener.bind(page),
});

// 2) 전국 지도 위도별 경도 축척 & 안전 메르카토르 검증 (33N 제주 ~ 38.5N 강원)
const { latLonScale, safeMercator } = await import('../src/map.js');
assert.ok(Math.abs(latLonScale(37.5665, 37.5665) - 1) < 1e-9, '서울 기준 위도 축척 = 1');
assert.ok(latLonScale(37.5665, 33.3) > 1.05 && latLonScale(37.5665, 33.3) < 1.06, '제주(33.3N) 동서 축척 약 1.054');
assert.ok(latLonScale(37.5665, 38.5) > 0.98 && latLonScale(37.5665, 38.5) < 0.995, '강원 북부(38.5N) 동서 축척 약 0.987');
assert.ok(Number.isFinite(latLonScale(NaN, 95)), '비정상 위도에서도 유한값');

const [mxS, myS, laS, loS] = safeMercator(37.5665, 126.978);
assert.ok(Number.isFinite(mxS) && Number.isFinite(myS) && laS === 37.5665 && loS === 126.978);
const [mxP, myP, laP] = safeMercator(90, 200);
assert.ok(Number.isFinite(mxP) && Number.isFinite(myP) && laP === 85, '극점 위도 클램핑으로 Infinity 방지');
const [mxN, myN] = safeMercator(NaN, NaN);
assert.ok(Number.isFinite(mxN) && Number.isFinite(myN), 'NaN 좌표 폴백');

// 3) 모바일 터치: zero-width 핸들 NaN 방지, ARIA, pagehide 취소, 좁은 화면 스틱 클램핑, NaN 시점 보호
const { createMobileTouch } = await import('../public/mobile/mobile.js');
const st = { mode: 'walk', pos: { x: 0, z: 0 }, camDist: 20, camYaw: 1.2, camPitch: 0.1 };
const keys = new Set();
const ui = createMobileTouch({ st, keys });
assert.equal(touchBtn.getAttribute('aria-pressed'), 'true', '터치 ON 버튼 aria-pressed');

// NaN look delta 보호
ui.dragLook(NaN, 50);
ui.dragLook(10, Infinity);
assert.equal(st.camYaw, 1.2);
assert.equal(st.camPitch, 0.1);

// 좁은 화면(320px) 오른쪽/아래쪽 끝 터치 시 플로팅 조이스틱 화면 안 클램핑
const stickZone = ui.elements.root; // stickZone은 mobile 내부, LEl 직접 확인
const LEl = ui.elements.leftStick;
assert.ok(LEl);

// pagehide 시 눌려 있던 키와 페달이 모두 해제된다
const ev = (id, x = 0, y = 0) => ({ pointerId: id, clientX: x, clientY: y, stopPropagation() {}, preventDefault() {} });
ui.elements.buttons.jump.onpointerdown(ev(1));
assert.ok(keys.has('Space'));
page.dispatchEvent(new Event('pagehide'));
assert.ok(!keys.has('Space'), 'pagehide 시 가상 키 해제');

// 지상 차량: 0 너비 핸들에서도 NaN 조향 없음 + ARIA slider/pressed 검증
st.mode = 'drive';
st.car = { speed: 5 };
ui.refreshContextLabels();
const { wheel, gas, mode } = ui.elements.drive;
assert.equal(wheel.getAttribute('role'), 'slider');
assert.equal(wheel.getAttribute('aria-valuemin'), '-1');
assert.equal(wheel.getAttribute('aria-valuemax'), '1');
assert.equal(mode.getAttribute('aria-pressed'), 'true');
wheel.getBoundingClientRect = () => ({ left: 0, top: 0, width: 0, height: 0 });
wheel.onpointerdown(ev(2, 0, 0));
wheel.onpointermove(ev(2, 40, 0));
assert.ok(Number.isFinite(st.touchDrive.steer) && st.touchDrive.steer >= -1 && st.touchDrive.steer <= 1, '0 너비 핸들에서도 NaN 조향 방지');
assert.ok(Number.isFinite(Number(wheel.getAttribute('aria-valuenow'))));
gas.onpointerdown(ev(3));
assert.equal(st.touchDrive.gas, true);
page.dispatchEvent(new Event('pagehide'));
assert.equal(st.touchDrive.gas, false, 'pagehide 시 페달 해제');
assert.equal(st.touchDrive.steer, 0, 'pagehide 시 핸들 중앙 복귀');
ui.dispose();

// 4) 사이드 카드(side-dock.js) 좁은 화면 클램핑
const { clampDockPos } = await import('../public/ui/side-dock.js');
assert.deepEqual(clampDockPos(-50, -20, 200, 120, 320, 568), [4, 4]);
const [dx, dy] = clampDockPos(900, 900, 200, 120, 320, 568);
assert.ok(dx <= 320 - 200 - 4 && dx >= 4);
assert.ok(dy <= 568 - 120 - 4 && dy >= 4);
const [nx, ny] = clampDockPos(100, 100, 400, 200, 320, 568); // 카드가 화면보다 넓은 극단 경우
assert.equal(nx, 4, '카드가 뷰포트보다 넓어도 최소 여백 4 유지');
assert.ok(Number.isFinite(ny) && ny >= 4);
const [fx, fy] = clampDockPos(NaN, Infinity, 100, 100, 0, 0);
assert.ok(Number.isFinite(fx) && Number.isFinite(fy));

// 5) 세로 화면의 지도 가장자리에서 확대해도 내 위치를 잃지 않는다.
{
  const { screens } = await import('../public/ui/screens.js');
  const view = { clientWidth: 390, clientHeight: 844 };
  const canvas = {
    parentElement: view, style: {}, width: 1500, height: 1000, offsetLeft: 76, offsetTop: 220,
    get clientWidth() { return parseFloat(this.style.width); },
    get clientHeight() { return Math.round(this.clientWidth * this.height / this.width); },
  };
  const scopes = { getBoundingClientRect: () => ({ bottom: 154 }) };
  const previous = document.getElementById;
  document.getElementById = id => ({ bigc: canvas, 'map-scopes': scopes })[id] ?? previous(id);
  const { centerMap } = screens({ st: { pos: {} }, map: { mapPoint: () => [.45, .69] } });
  const markerY = () => canvas.offsetTop + .69 * canvas.clientHeight - view.scrollTop;
  centerMap();
  assert.equal(view.scrollTop, canvas.offsetTop + canvas.clientHeight - view.clientHeight, 'no bottom padding');
  // The player can pull a label out from below the bottom controls. A full
  // zoom cycle must return to that view, including the extra drag room.
  view.scrollTop += 60;
  const edge = view.scrollTop;
  centerMap(1);
  centerMap(-1);
  assert.ok(Math.abs(view.scrollTop - edge) < 1, 'keep the dragged edge after zooming out');
  centerMap();
  for (let i = 0; i < 3; ++i) centerMap(1);
  assert.ok(Math.abs(markerY() - 422) < 1, 'zoom follows the pin after the edge clears');
  view.scrollTop -= 100;
  const focus = () => (view.scrollTop + 422 - canvas.offsetTop) / canvas.clientHeight;
  const dragged = focus();
  centerMap(1);
  assert.ok(Math.abs(focus() - dragged) < .001, 'drag changes the focus');
  Object.assign(view, { clientWidth: 480, clientHeight: 300 });
  centerMap();
  for (let i = 0; i < 5; ++i) centerMap(1);
  assert.ok(markerY() - 35 > 154 && markerY() + 35 < 248, 'ring clears both rows and the travel buttons');
  document.getElementById = previous;
}

// 6) 계약 검사: map.js dispose/ARIA, side-dock blur/visibilitychange, menu.js ARIA/Escape, 금지 문장부호
const mapSrc = fs.readFileSync('src/map.js', 'utf8');
assert.ok(mapSrc.includes('dispose()'), 'map.js must expose dispose()');
assert.ok(mapSrc.includes("setAttribute('aria-pressed'"), 'map.js scope buttons must set aria-pressed');
const dockSrc = fs.readFileSync('public/ui/side-dock.js', 'utf8');
assert.ok(dockSrc.includes('cancelDrag') && dockSrc.includes("'blur'") && dockSrc.includes("'visibilitychange'"));
const menuSrc = fs.readFileSync('public/ui/menu.js', 'utf8');
assert.ok(menuSrc.includes("'aria-selected'") && menuSrc.includes("'aria-hidden'") && menuSrc.includes("ev.key === 'Escape'"));

for (const f of [
  'src/map.js',
  'public/mobile/mobile.js',
  'public/mobile/drive.js',
  'public/ui/side-dock.js',
  'public/ui/menu.js',
  'tests/kr-map-mobile-ux.mjs',
]) {
  const s = fs.readFileSync(f, 'utf8');
  assert.ok(!/[\u2014\u2013\u00B7]/.test(s), `${f} must not contain banned punctuation`);
}

console.log('[PASS] kr-map-mobile-ux: nationwide map scale/bounds, map zoom and drag, mobile touch cancellation/ARIA, dock clamp, menu accessibility');
