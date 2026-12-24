// The full ground scans replace the start pair without a jump, and survive a lost graphics context.
import assert from 'node:assert/strict';
import { fullScans, lineRate, quietLine } from '../public/lib/ground-scans.js';

const file = (startTime, responseEnd, encodedBodySize, name = 'https://a/textures/x.webp') => ({ name, startTime, responseEnd, encodedBodySize });
assert.equal(lineRate([]), 0);
assert.equal(lineRate([file(0, 100, 5e5), file(50, 1000, 5e5), file(0, 9999, 1e9, 'https://a/data/y.json')]), 1000);

{ // Waits for play and a rest of 1.5 s, but not forever.
  let t = 0, playing = false, busy = true;
  const opts = { playing: () => playing, busy: () => busy, now: () => t, wait: async ms => { t += ms; if (t >= 3000) playing = true; if (t >= 6000) busy = false; } };
  await quietLine(opts); assert.ok(t >= 7500 && t < 8200, 'quiet at ' + t);
  t = 1; playing = false;
  await quietLine({ ...opts, busy: () => true }); assert.ok(t > 60000 && t < 64000, 'patience at ' + t);
}

globalThis.createImageBitmap = async () => ({ close() {} });
const canvas = new EventTarget(), calls = [], props = new Map(), disposed = [];
let lost = false, bound = null, handles = 0;
const gl = { TEXTURE_2D: 1, TEXTURE_MIN_LOD: 2, isContextLost: () => lost, texSubImage2D() {}, generateMipmap() {}, texParameterf(a, b, v) { calls.push([bound, v]); } };
const renderer = {
  domElement: canvas, getContext: () => gl, initTexture: t => props.set(t, { __webglTexture: ++handles }),
  properties: { get: t => props.get(t) || {} }, state: { bindTexture(a, t) { bound = t; }, unbindTexture() { bound = null; } },
  texPack: { async sheet(t) { props.set(t, { __webglTexture: ++handles }); } }, // a packed copy takes its place
};
const texture = name => ({ name, source: {}, image: { width: 256, height: 256, close() { this.closed = true; } }, dispose() { disposed.push(name); } });
const start = () => [texture('start tint'), texture('start relief')], [a, b] = start();
const street = { tScanTint: { value: a }, tScanRelief: { value: b }, uScans: { value: 1 } };
let time = 0, loads = 0, hold = null;
const frame = f => setImmediate(() => f(time += 100));
const run = fullScans({ renderer, street, frame, quiet: () => hold, again: async () => start(), load: async name => { loads++; return texture(name); } });
await run;
assert.deepEqual([street.tScanTint.value.name, street.tScanRelief.value.name], ['scan_tint', 'scan_relief']);
assert.deepEqual(disposed.splice(0), ['start tint', 'start relief']);
const [mine] = [props.get(street.tScanTint.value).__webglTexture], levels = calls.filter(c => c[0] === mine).map(c => c[1]);
assert.equal(levels[0], 2, 'starts at the level of the start pair'); assert.equal(levels.at(-1), 0);
assert.ok(levels.length > 10 && levels.every((v, i) => !i || v <= levels[i - 1] && levels[i - 1] - v < .2), 'opens little by little');
assert.equal(street.tScanTint.value.image.close, undefined, 'the unpacked picture is let go');

// Lost: nothing may point at pictures without pixels. Restored: start pair at once, then the full one again.
let go; hold = new Promise(f => { go = f; });
const settle = async () => { for (let i = 0; i < 60; i++) await new Promise(f => setImmediate(f)); };
lost = true; canvas.dispatchEvent(new Event('webglcontextlost'));
assert.deepEqual([street.uScans.value, street.tScanTint.value, street.tScanRelief.value], [0, null, null]);
assert.deepEqual(disposed.splice(0), ['scan_tint', 'scan_relief']);
lost = false; canvas.dispatchEvent(new Event('webglcontextrestored')); await settle();
assert.equal(street.uScans.value, 1); assert.equal(street.tScanTint.value.name, 'start tint');
go(); await settle();
assert.equal(street.tScanTint.value.name, 'scan_tint'); assert.equal(loads, 4);

{ // Lost while the full pair is on its way: the start pair stays and the work starts over.
  const [c, d] = start(), city = { tScanTint: { value: c }, tScanRelief: { value: d }, uScans: { value: 1 } };
  let n = 0;
  hold = null;
  await fullScans({ renderer, street: city, frame, quiet: () => null, again: () => assert.fail('the start pair was kept'), load: async name => {
    if (!n++) { lost = true; canvas.dispatchEvent(new Event('webglcontextlost')); }
    return texture(name);
  } });
  assert.equal(city.tScanTint.value, c);
  lost = false; canvas.dispatchEvent(new Event('webglcontextrestored')); await settle();
  assert.equal(city.tScanTint.value.name, 'scan_tint');
}
{ // A file that does not arrive leaves the start pair in place.
  const [c, d] = start(), city = { tScanTint: { value: c }, tScanRelief: { value: d }, uScans: { value: 1 } };
  await fullScans({ renderer, street: city, frame, quiet: () => null, again: start, load: async name => name === 'scan_tint' ? texture(name) : null });
  assert.equal(city.tScanTint.value, c); assert.equal(city.uScans.value, 1);
}
console.log('[PASS] Full ground scans: line, quiet, soft change, lost context, missing file');
