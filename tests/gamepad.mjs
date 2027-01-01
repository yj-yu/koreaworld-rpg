// The gamepad (public/pad/pad.js): stick and triggers reach the car by degrees, buttons act as keys, windows are steered with it
import assert from 'node:assert/strict';
import { createPad, curve, pull, DEAD } from '../public/pad/pad.js';

assert.equal(curve(DEAD * .9), 0); assert.equal(curve(1), 1); assert.equal(curve(-1), -1); assert.ok(curve(.5) < .4 && curve(.5) > .1); assert.equal(pull(.02), 0); assert.equal(pull(1), 1);
for (let v = -1, last = -2; v <= 1; v += .01) { assert.ok(curve(v) >= last); last = curve(v); }

const sent = [], keys = new Set(), body = { classList: { contains: k => k === 'ui-modal' && modal } }; let modal = false, clicked = 0, clock = 1e4, buzz = [];
const spot = (x, y) => ({ getBoundingClientRect: () => ({ left: x, top: y, width: 80, height: 30 }), focus() { D.activeElement = this; }, click() { clicked++; }, contains() { return false; } });
const grid = [spot(100, 100), spot(200, 100), spot(100, 200)];
const D = { body, hidden: false, activeElement: body, querySelectorAll: () => grid, elementFromPoint: (x, y) => grid.find(g => { const r = g.getBoundingClientRect(); return x > r.left && x < r.left + 80 && y > r.top && y < r.top + 30; }) };
const win = { innerWidth: 800, innerHeight: 600, KeyboardEvent: class { constructor(type, o) { Object.assign(this, o, { type }); } }, dispatchEvent(e) { sent.push(e.type + ' ' + e.code); e.type === 'keydown' ? keys.add(e.code) : keys.delete(e.code); } };
const p = { connected: true, mapping: 'standard', timestamp: 1, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), vibrationActuator: { playEffect: (n, o) => { buzz.push(o); return Promise.resolve(); } } };
const press = (i, v = 1) => { p.buttons[i] = { pressed: v > .1, value: v }; };
const st = { mode: 'drive', car: { speed: 10 }, camYaw: 1, camPitch: .2 }, g = { st, fleet: { isAircraft: false, motion: { slide: 0, spin: 0, abs: 0 } } }; let here = [p];
let told = 0; const pad = createPad({ toast: () => told++, G: () => g, nav: { getGamepads: () => here }, D, win, now: () => clock }), step = (n = 1) => { for (let i = 0; i < n; i++) { clock += 16; pad.step(.016); } };

// Driving: by degrees, never as keys
step(); assert.equal(st.padDrive, null, 'at rest it leaves keyboard and touch alone');
p.axes[0] = .5; press(7, .5); step(); assert.ok(st.padDrive.steer > .1 && st.padDrive.steer < .4); assert.ok(st.padDrive.gas && Math.abs(st.padDrive.throttle - .5) < .05); assert.ok(!keys.has('KeyD') && !keys.has('KeyW'));
press(7, 0); press(6, .6); step(); assert.ok(st.padDrive.brake && !st.padDrive.reverse, 'brakes while rolling'); st.car.speed = .1; step(); assert.ok(st.padDrive.reverse, 'then backs up');
press(6, 0); p.axes[0] = 0; step(); assert.equal(st.padDrive, null);
press(0); step(); assert.ok(keys.has('Space')); press(0, 0); step(); assert.ok(!keys.has('Space'));
// Felt in the hands, but only by who holds it
st.car.speed = 15; st.rumble(12); step(); assert.ok(buzz.at(-1).strongMagnitude > .5); buzz = []; step(10); assert.equal(buzz.length, 0, 'a crash is felt once');
g.fleet.motion.slide = 1; p.axes[0] = 1; step(10); assert.ok(buzz.length && buzz[0].weakMagnitude > .2 && buzz[0].strongMagnitude === 0); g.fleet.motion.slide = 0; p.axes[0] = 0;
clock += 5000; buzz = []; st.rumble(12); step(); assert.equal(buzz.length, 0, 'a pad left on the table stays quiet');
// Walking and getting out with a button held: the key that went down comes up again
press(0); step(); st.mode = 'walk'; step(); press(0, 0); step(); assert.equal(keys.size, 0);
p.axes[1] = -.6; step(); assert.deepEqual([...keys], ['KeyW']); p.axes[1] = -1; step(); assert.ok(keys.has('ShiftLeft'), 'all the way: run');
p.axes[0] = .7; p.axes[1] = -.7; step(); assert.ok(keys.has('KeyW') && keys.has('KeyD')); p.axes[0] = p.axes[1] = 0; step(); assert.equal(keys.size, 0);
{ const a = st.camYaw; p.axes[2] = 1; step(10); assert.ok(st.camYaw < a - .2); st.invY = false; p.axes[3] = 1; step(400); assert.ok(st.camPitch <= 1.45); p.axes[2] = p.axes[3] = 0; }
// Flying: triggers go up and down
st.mode = 'fly'; press(7); step(); assert.ok(keys.has('Space')); press(7, 0); press(6); step(); assert.ok(keys.has('ControlLeft') && !keys.has('Space')); press(6, 0); step(); assert.equal(keys.size, 0);
{ const n = sent.length; press(4); step(); press(4, 0); step(); assert.ok(sent.slice(n).includes('keydown KeyV'), 'the view button in flight: C is down there'); }
// Windows: move, choose, close; nothing leaks into the game, and the closing button does not act on it afterwards
modal = true; st.mode = 'drive'; press(7); step(); assert.equal(st.padDrive, null); press(7, 0); step();
press(13); step(); press(13, 0); step(); assert.equal(D.activeElement, grid[0], 'first the top left'); press(15); step(); press(15, 0); step(); assert.equal(D.activeElement, grid[1]);
press(14); step(); press(14, 0); step(); press(13); step(); press(13, 0); step(); assert.equal(D.activeElement, grid[2]);
press(0); step(3); assert.equal(clicked, 1); modal = false; step(3); assert.ok(!keys.has('Space'), 'the button that chose is still down'); press(0, 0); step();
modal = true; sent.length = 0; press(1); step(3); assert.deepEqual(sent, ['keydown Escape', 'keyup Escape']); press(1, 0); modal = false; step();
// Unplugged in the middle of a corner
p.axes[0] = 1; press(0); step(); assert.ok(st.padDrive && keys.size); here = [null]; step(); assert.ok(!st.padDrive && !keys.size);
here = [{ ...p, mapping: '' }]; step(); assert.equal(st.padDrive, null, 'an unknown layout is left alone');
assert.equal(told, 1, 'one short note');
console.log('[PASS] gamepad');
