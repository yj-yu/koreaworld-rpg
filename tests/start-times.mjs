// Step times of the start (public/app-ext/start-times.js, ?times=1). No browser. node tests/start-times.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { builds, calls, label, shaderClock, shaderReport, steps, watch } from '../public/app-ext/start-times.js';

let t = 0; const on = new Set();
const w = watch([['a', () => on.has('a')], ['b', () => on.has('b')], ['c', () => { throw Error('not there yet'); }]], () => t);
t = 100; w.frame(); assert.equal(w.look(), false);
t = 900; w.frame(); on.add('b'); w.look(); // steps may end in another order
t = 950; w.frame(); on.add('a'); w.look();
assert.deepEqual(w.rows.map(r => [r.at, r.gap]), [[950, 50], [900, 800], [0, 0]]);
assert.ok(steps.length > 5 && steps.every(([, done]) => { try { return !done(); } catch { return true; } }), 'a step counts as done on an empty page');

{ // Time inside graphics calls is counted by name, and results and errors pass through.
  let at = 0;
  const proto = { ask(n) { at += n; return n * 2; }, fail() { throw Error('lost'); }, quick() {} }, c = calls(proto, () => at);
  assert.equal(proto.ask(300), 600); proto.ask(200); proto.quick(); assert.throws(() => proto.fail(), /lost/);
  assert.deepEqual(c.take(3), [['ask', 500]]); assert.deepEqual(c.take(3), []); assert.deepEqual(c.whole(3), [['ask', 500]]);
}
{ // WebGPU spreads its calls over several kinds of object.
  let at = 0;
  const device = { createShaderModule() { at += 90; } }, queue = { writeBuffer() { at += 200; } }, c = calls([device, queue], () => at);
  device.createShaderModule(); queue.writeBuffer(); assert.deepEqual(c.take(3), [['writeBuffer', 200], ['createShaderModule', 90]]);
}
assert.equal(builds({ info: {} }), '', 'the WebGL page has no such line');
assert.equal(builds({ unfinished: 4, shaders: { asked: 90, made: 85, busy: 21400, slowest: 1310, failed: 1 }, shelf: { stats: { taken: 60 } } }),
  'built 85 of 90 in 21.4, slowest 1.3, left 4, refused 1, from last visit 60');

{ // Each shader is timed from its build to the first poll that finds it ready, without waiting; without background building, the call itself.
  let at = 0, ready = false;
  const proto = { shaderSource() {}, attachShader() {}, linkProgram() { at += 30; }, getExtension: () => ({}), isContextLost: () => false, getProgramParameter: (p, k) => (assert.equal(k, 0x91B1), ready) };
  const c = shaderClock(proto, () => at), gl = Object.create(proto), v = {}, f = {}, p = {};
  gl.shaderSource(v, '#define USE_INSTANCING\nvoid main(){}'); gl.shaderSource(f, '#define SHADER_NAME windows\n#define USE_SHADOWMAP\nuniform float uTrace;');
  gl.attachShader(p, v); gl.attachShader(p, f); gl.linkProgram(p);
  at = 500; assert.equal(c.poll(), 1); ready = true; at = 2500; assert.equal(c.poll(), 0);
  assert.deepEqual(c.rows.map(r => [r.name, r.ms, r.done]), [['windows (shadow inst)', 2500, true]]);
  assert.match(shaderReport(c.rows, 'Intel'), /^Intel\nshaders 1, ready 1, sum 2\.5 s\n2\.50 s {2}0k {2}windows/);
  const plain = Object.assign(Object.create(null), proto, { getExtension: () => null }), d = shaderClock(plain, () => at), q = {};
  plain.linkProgram(q); assert.deepEqual(d.rows.map(r => [r.ms, r.done]), [[30, false]]);
  plain.getProgramParameter = function (p, k) { at += 200; return true; }; // wrapped below: the first question waits for the build
  const e = shaderClock(plain, () => at), w2 = {}; plain.linkProgram(w2); plain.getProgramParameter(w2, 0x8B82); plain.getProgramParameter(w2, 0x8B82);
  assert.deepEqual(e.rows.map(r => [r.ms, r.done]), [[230, true]], 'only the first question counts'); e.stop();
  d.stop(); assert.equal(plain.linkProgram, proto.linkProgram, 'stopping puts the calls back');
  assert.equal(label(['', 'uniform vec3 uStreetFill;uniform float uWear;']), 'uStreetFill uWear');
}
const main = readFileSync('src/main.js', 'utf8'), page = readFileSync('index.html', 'utf8');
assert.match(main, /made: k => !!R\[k\]/);
assert.match(page, /\[\?&\]times=1\\b\/\.test\(location\.search\)\) import\(new URL\('app-ext\/start-times\.js'/, 'players without ?times=1 must not download it');
console.log('[PASS] the start shows how long each step takes, only when asked');
