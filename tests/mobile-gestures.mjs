// Mobile input without WebGL. Replay the events delivered to the real touch controls.
import assert from 'node:assert/strict';

class Element extends EventTarget {
  dataset = {};
  style = { setProperty(k, v) { this[k] = v; } };
  classList = { toggle() {}, add() {}, remove() {}, contains() { return false; } };
  append() {}
  prepend() {}
  remove() {}
  attrs = new Map();
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  removeAttribute(k) { this.attrs.delete(k); }
}
const page = new EventTarget();
Object.assign(globalThis, {
  document: Object.assign(new EventTarget(), {
    body: new Element(), querySelectorAll: () => [], createElement: () => new Element(), getElementById: () => null,
  }),
  location: { search: '?touch=1' }, innerWidth: 390, innerHeight: 844,
  addEventListener: page.addEventListener.bind(page),
  removeEventListener: page.removeEventListener.bind(page),
});
const { createMobileTouch } = await import('../public/mobile/mobile.js');
const st = { mode: 'walk', pos: { x: 0, z: 0 }, camDist: 20, camYaw: 0, camPitch: 0 };
const keys = new Set(), vehicles = { isAircraft: false }, ui = createMobileTouch({ st, keys, vehicles });
const { lookZone: look, buttons } = ui.elements;
const event = (id, x = 0, y = 0) => ({ pointerId: id, clientX: x, clientY: y, stopPropagation() {}, preventDefault() {} });
const release = (target, id, type = 'pointerup') => target.dispatchEvent(Object.assign(new Event(type), event(id)));
const down = (id, x) => look.onpointerdown(event(id, x));
const move = (id, x) => look.onpointermove(event(id, x));
const approx = (value, expected) => assert.ok(Math.abs(value - expected) < 1e-8, value + ' != ' + expected);

for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  ui.clearVirtualInputs();
  st.camYaw = 0; st.camDist = 20;
  down(1, 110); down(2, 160);
  move(1, 90); move(2, 190);
  approx(st.camDist, 10);
  approx(st.camYaw, 0);
  release(look, 2, type);
  move(1, 100);
  approx(st.camYaw, -.046); // one finger left, continue looking from its last position
  release(look, 2, 'lostpointercapture');
  move(1, 110);
  approx(st.camYaw, -.092);
  release(look, 1);
}

// A third contact must not leave an obsolete zoom baseline.
down(1, 100); down(2, 150); down(3, 240);
move(1, 80); release(look, 2);
const distance = st.camDist;
move(3, 240);
approx(st.camDist, distance);
page.dispatchEvent(Object.assign(new Event('touchcancel'), { touches: [] }));
const yaw = st.camYaw;
down(4, 120); move(4, 130);
approx(st.camYaw, yaw - .046);
release(look, 4);

// Repeated reads of a held stick share a snapshot. Keep old reads stable on release.
{
  ui.setLeftStick(3, -4);
  const held = ui.moveVector;
  assert.deepEqual(held, { x:.6, y:-.8, side:.6, fwd:.8, mag:1, boost:false });
  for (let i = 0; i < 60; i++) {
    ui.update(1/60);
    assert.equal(ui.moveVector, held);
  }
  keys.clear();
  ui.update(1/60);
  assert.ok(keys.has('KeyW') && keys.has('KeyD'), 'reassert a held stick after the key set is cleared');
  ui.setLeftStick(.16, 0);
  assert.equal(ui.moveVector.mag, 0);
  assert.equal(keys.size, 0);
  ui.setLeftStick(.17, 0);
  assert.equal(ui.moveVector.mag, .17);
  assert.equal(keys.size, 0);
  ui.clearVirtualInputs();
  assert.equal(ui.moveVector.mag, 0);
  assert.equal(held.mag, 1);
}

// The subway action still follows the strict entrance radius on consecutive frames.
{
  let distance = 45;
  const subway = { getNearestStation(x, z, limit) { return distance < limit ? { dist: distance } : null; } };
  const touch = createMobileTouch({ st, keys, vehicles, subway });
  for (distance of [45, 44.99, 45, 0, 100]) {
    touch.update(1/60);
    assert.equal(touch.elements.buttons.subway.hidden, distance >= 45);
  }
  touch.dispose();
}

// Run is a walking-only toggle. Full stick travel alone must still allow walking.
const boost = buttons.boost;
const pressed = () => boost.getAttribute('aria-pressed');
const allUp = (type = 'touchend') => page.dispatchEvent(Object.assign(new Event(type), { touches: [] }));
const tapRun = () => {
  boost.onpointerdown(event(35)); release(boost, 35); release(boost, 35, 'lostpointercapture');
  boost.onclick({ detail: 1 });
};
assert.equal(pressed(), 'false');
ui.setLeftStick(0, -1);
assert.ok(keys.has('KeyW') && !keys.has('ShiftLeft') && !ui.moveVector.boost);
tapRun();
assert.ok(keys.has('ShiftLeft') && ui.moveVector.boost);
ui.setLeftStick(0, 0); allUp(); ui.update(.016);
assert.equal(pressed(), 'true');
assert.deepEqual([...keys], ['ShiftLeft']);
// Accepting a cabin seat ends the existing drag without resetting run.
const stick = ui.elements.leftStick;
stick.getBoundingClientRect = () => ({width:100,height:100,left:0,top:0});
stick.onpointerdown(event(91,50,0));
assert.ok(keys.has('KeyW'));
ui.releaseLeftStick();
stick.onpointermove(event(91,51,0));
assert.equal(ui.moveVector.mag,0);
assert.deepEqual([...keys], ['ShiftLeft']);
release(stick,91);
stick.onpointerdown(event(92,50,0));
assert.ok(keys.has('KeyW'));
release(stick,92);
ui.setLeftStick(0, -1);
tapRun();
assert.ok(keys.has('KeyW') && !keys.has('ShiftLeft') && !ui.moveVector.boost);
ui.setLeftStick(0, 0); allUp();
boost.onpointerdown(event(36)); release(boost, 36, 'pointercancel');
assert.equal(pressed(), 'false');
boost.onclick({ detail: 0 });
assert.equal(pressed(), 'true');
page.dispatchEvent(new Event('blur'));
assert.equal(pressed(), 'false');
for (const reset of [ui.clearVirtualInputs, () => allUp('touchcancel'), () => {
  document.hidden = true; document.dispatchEvent(new Event('visibilitychange')); document.hidden = false;
}, () => { ui.setEnabled(false, true); ui.setEnabled(true, true); }]) {
  tapRun(); allUp();
  assert.equal(pressed(), 'true');
  reset();
  assert.equal(pressed(), 'false');
  assert.ok(!keys.has('ShiftLeft'));
}
tapRun();
st.mode = 'fly'; ui.refreshContextLabels();
assert.equal(pressed(), null);
assert.ok(!keys.has('ShiftLeft'));
// Release only the contact that ended, even if the browser sends lost capture twice.
buttons.boost.onpointerdown(event(5)); buttons.boost.onpointerdown(event(6));
release(buttons.boost, 5); release(buttons.boost, 5, 'lostpointercapture');
assert.ok(keys.has('ShiftLeft'));
release(buttons.boost, 6, 'pointercancel');
assert.ok(!keys.has('ShiftLeft'));
buttons.jump.onpointerdown(event(7)); page.dispatchEvent(new Event('blur'));
buttons.jump.onpointerdown(event(8)); release(buttons.jump, 7);
assert.ok(keys.has('Space'));
// The boarding toast is chosen before changing st.mode or showing the pedals.
assert.match(ui.elements.drive.wheelHint, /핸들.*페달/);
assert.ok(!st.touchDrive);
// A turn across the angle discontinuity and independent pedal contacts.
st.mode = 'drive'; st.car = { speed: 8 };
ui.refreshContextLabels();
assert.equal(pressed(), null);
boost.onpointerdown(event(37));
assert.ok(keys.has('ShiftLeft'));
release(boost, 37);
assert.ok(!keys.has('ShiftLeft'));
const { wheel, gas, brake, mode } = ui.elements.drive;
wheel.getBoundingClientRect = () => ({ left: 0, top: 0, width: 120, height: 120 });
wheel.onpointerdown(event(9, 0, 60));
gas.onpointerdown(event(10));
wheel.onpointermove(event(9, 60, 0));
const sweep = (90 - 2) / (110 - 2);
approx(st.touchDrive.steer, sweep * (.6 + .4 * sweep));
assert.equal(st.touchDrive.gas, true);
wheel.onpointermove(event(9, 120, 60));
approx(st.touchDrive.steer, 1);
release(wheel, 9, 'lostpointercapture');
approx(st.touchDrive.steer, 0);
assert.equal(st.touchDrive.gas, true);
approx(st.touchDrive.throttle, .4);
ui.update(.05, .09);
approx(st.touchDrive.throttle, .7);
ui.update(.05, .09);
approx(st.touchDrive.throttle, 1);
gas.onpointermove(event(10, 0, 3));
approx(st.touchDrive.throttle, 1);
gas.onpointermove(event(10, 0, 21.5));
approx(st.touchDrive.throttle, .5);
gas.onpointermove(event(10, 0, 0));
ui.update(.05, .18);
approx(st.touchDrive.throttle, 1);
release(gas, 10);
approx(st.touchDrive.throttle, 0);
brake.onpointerdown(event(11));
approx(st.touchDrive.brakePressure, .7);
ui.update(.04);
approx(st.touchDrive.brakePressure, .85);
ui.update(.04);
approx(st.touchDrive.brakePressure, 1);
st.car.speed = 0;
brake.onpointerdown(event(19));
release(brake, 11);
brake.onpointermove(event(19, 0, 20));
brake.onpointermove(event(19, 0, 41.5));
approx(st.touchDrive.brakePressure, .5);
assert.ok(st.touchDrive.brake && !st.touchDrive.reverse);
release(brake, 19);
brake.onpointerdown(event(12));
assert.ok(st.touchDrive.reverse);
const tap = { ...event(13), pointerType: 'touch', timeStamp: 1200 };
mode.onpointerdown(tap);
mode.onpointerup(tap);
mode.onclick({ ...tap, detail: 1, timeStamp: 1300 }); // synthetic click should not toggle twice
assert.equal(st.touchDrive, null);
assert.ok(gas.hidden && wheel.hidden);
assert.equal(ui.elements.drive.wheelHint, null);
mode.onclick(event(14));
assert.match(ui.elements.drive.wheelHint, /핸들.*페달/);
assert.deepEqual(st.touchDrive, { steer: 0, gas: false, brake: false, reverse: false, throttle: 0, brakePressure: 0 });
gas.onpointerdown(event(15));
page.dispatchEvent(new Event('blur'));
assert.equal(st.touchDrive.gas, false);
// A small tremor is filtered. Crossing the hub must not produce a full turn.
wheel.onpointerdown(event(20, 60, 0));
wheel.onpointermove(event(20, 61, 0));
approx(st.touchDrive.steer, 0);
wheel.onpointermove(event(20, 60, 120));
approx(st.touchDrive.steer, 0);
release(wheel, 20);
wheel.onpointerdown(event(21, 60, 60));
wheel.onpointermove(event(21, 0, 60));
approx(st.touchDrive.steer, -1);
release(wheel, 21);
release(wheel, 21, 'lostpointercapture');
ui.update(.04); ui.update(.04);
const halfway = st.touchDrive.steer;
assert.ok(halfway < -.1 && halfway > -.25);
wheel.onpointerdown(event(22, 60, 0));
ui.update(.08);
approx(st.touchDrive.steer, halfway); // re-grab without a jump
release(wheel, 22);
ui.update(.04, .16);
approx(st.touchDrive.steer, 0);
wheel.onpointerdown(event(23, 60, 60));
wheel.onpointermove(event(23, 120, 60));
release(wheel, 23, 'pointercancel');
approx(st.touchDrive.steer, 0);
wheel.onpointerdown(event(24, 60, 60));
wheel.onpointermove(event(24, 120, 60));
release(wheel, 24);
st.car.ai = {};
ui.update(.016);
approx(st.touchDrive.steer, 0);
wheel.onpointerdown(event(25, 60, 60));
wheel.onpointermove(event(25, 0, 60));
ui.update(.016);
approx(st.touchDrive.steer, -1); // active steering still requests manual takeover
ui.setEnabled(false, true);
document.pointerLockElement = {};
document.exitPointerLock = () => { document.pointerLockElement = null; };
ui.setEnabled(true, true);
assert.equal(document.pointerLockElement, null);
st.mode = 'walk'; ui.refreshContextLabels();
tapRun(); st.mode = 'drive'; ui.update(.016);
assert.equal(pressed(), null);
assert.ok(!keys.has('ShiftLeft'));
// 항공기에는 부스트가 없고 하강 버튼이 나온다
assert.ok(!boost.hidden && buttons.descend.hidden);
st.mode = 'walk'; ui.refreshContextLabels(); vehicles.isAircraft = true; st.mode = 'drive'; ui.refreshContextLabels();
assert.ok(boost.hidden && !buttons.descend.hidden);
st.mode = 'walk'; vehicles.isAircraft = false; ui.refreshContextLabels();
// In flight the thumb on a button also turns the view, and the button stays held.
ui.clearVirtualInputs(); st.mode = 'fly'; ui.update(.016); st.camYaw = 0;
boost.onpointerdown(event(70, 100, 100)); boost.onpointermove(event(70, 120, 100)); approx(st.camYaw, -.092); assert.ok(keys.has('ShiftLeft'));
boost.onpointermove(event(71, 300, 100)); approx(st.camYaw, -.092); release(boost, 70); assert.ok(!keys.has('ShiftLeft'));
// Holding a flight button with two fingers must not rotate by the distance between them.
for (const [button, code] of [[boost, 'ShiftLeft'], [buttons.jump, 'Space'], [buttons.descend, 'ControlLeft']]) {
  ui.clearVirtualInputs();
  st.camYaw = st.camPitch = 0;
  button.onpointerdown(event(72, 100, 110));
  button.onpointerdown(event(73, 142, 135));
  button.onpointermove(event(72, 102, 112));
  approx(st.camYaw, -.0092);
  approx(st.camPitch, .0076);
  button.onpointermove(event(73, 146, 134));
  approx(st.camYaw, -.0276);
  approx(st.camPitch, .0038);
  release(button, 73, 'pointercancel');
  release(button, 73, 'lostpointercapture');
  button.onpointermove(event(73, 40, 40));
  button.onpointermove(event(72, 103, 113));
  approx(st.camYaw, -.0322);
  approx(st.camPitch, .0076);
  assert.ok(keys.has(code));
  release(button, 72);
  assert.ok(!keys.has(code));
  button.onpointerdown(event(74, 10, 40));
  button.onpointerdown(event(75, 60, 45));
  button.onpointermove(event(74, 11, 40));
  release(button, 74);
  const yaw = st.camYaw;
  button.onpointermove(event(75, 62, 45));
  approx(st.camYaw - yaw, -.0092);
  assert.ok(keys.has(code));
  release(button, 75);
  assert.ok(!keys.has(code));
}
// A tap with the second finger presses a button while the first thumb holds the stick. Browsers make no click for it.
{
  globalThis.MouseEvent ||= class extends Event {};
  const b = new Element(); let n = 0; b.closest = () => b; b.contains = t => t === b; b.addEventListener('click', () => n++);
  const tap = (type, at, isPrimary = false, x = 0) => { const e = Object.assign(new Event(type), { pointerId: 9, pointerType: 'touch', isPrimary, clientX: x, clientY: 0 }); Object.defineProperties(e, { target: { value: b }, timeStamp: { value: at } }); page.dispatchEvent(e); };
  tap('pointerdown', 0); tap('pointerup', 90); assert.equal(n, 1);
  tap('pointerdown', 0, true); tap('pointerup', 90, true); assert.equal(n, 1, 'the browser clicks for the first finger');
  tap('pointerdown', 0); tap('pointerup', 90, false, 60); assert.equal(n, 1, 'a drag is no tap');
  // Loss of input during a second-finger tap must not activate a stale offer.
  for (const reset of [() => tap('pointercancel', 1010), () => page.dispatchEvent(new Event('blur')),
    ui.clearVirtualInputs, () => page.dispatchEvent(new Event('pagehide'))]) {
    tap('pointerdown', 1000); reset(); tap('pointerup', 1050);
    assert.equal(n, 1, 'a cancelled tap must not reach the action button');
  }
  // A few browsers also deliver a click for the secondary touch. Ignore
  // that duplicate only, preserving a new tap or keyboard activation.
  function browserClick(at, detail = 1) {
    const e = new Event('click', { cancelable: true });
    Object.defineProperties(e, { target: { value: b }, timeStamp: { value: at },
      detail: { value: detail }, isTrusted: { value: true } });
    return page.dispatchEvent(e);
  }
  tap('pointerdown', 1100); tap('pointerup', 1150);
  assert.equal(n, 2);
  assert.ok(browserClick(1170, 0), 'keyboard activation stays available');
  assert.ok(!browserClick(1180), 'ignore the duplicate click');
  tap('pointerdown', 1200); tap('pointerup', 1250);
  assert.equal(n, 3);
  tap('pointerdown', 1300, true); tap('pointerup', 1340, true);
  assert.ok(browserClick(1350), 'the next finger is a fresh tap');
}
ui.dispose();
assert.equal(st.touchDrive, null);
assert.equal(keys.size, 0);
console.log('[PASS] mobile pinch, drag, multi-touch hold, wheel, pedals, mode switch and cancellation');
