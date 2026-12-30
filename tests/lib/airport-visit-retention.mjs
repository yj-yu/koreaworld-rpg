// Run via tests/airport-visit-loading.mjs. Build real terminal geometry without a WebGL context.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { setImmediate as turn } from 'node:timers/promises';
import * as T from '../../src/three-ns.js';
import { airports } from '../../public/airports/layout.js';
import { airfields } from '../../public/airports/runtime.js';

const noop = () => {};
const gradient = () => ({ addColorStop: noop });
const context = new Proxy({
  measureText: text => ({ width: text.length * 64 }),
  createLinearGradient: gradient, createRadialGradient: gradient
}, { get: (source, key) => source[key] ?? noop });
globalThis.document = { createElement: () => ({ getContext: () => context }) };
globalThis.fetch = async () => ({ ok: false });

// All visits wait on one parked aircraft request, just as in stands.js.
const jet = Promise.withResolvers(), filled = [];
let requests = 0;
globalThis.fixture = {
  load() { requests++; return jet.promise; },
  place(_three, _pack, root) { filled.push(root.name); return []; }
};
registerHooks({
  load(url, ctx, next) {
    if (url.endsWith('/airports/stands.js')) return { shortCircuit: true, format: 'module',
      source: 'export const loadParkedJets = fixture.load, parkedJets = fixture.place;' };
    if (url.endsWith('/airports/timetable.js')) return { shortCircuit: true, format: 'module',
      source: 'export function loadTimetable() {} export function realFlight() {}' };
    if (url.endsWith('/traffic-ext/airport-bus.js')) return { shortCircuit: true, format: 'module',
      source: 'export const createAirportBus = () => ({ attach() {}, follow() {} });' };
    return next(url, ctx);
  }
});

const scene = new T.Scene(), collider = { addExtra: noop, removeExtra: noop };
const world = airfields(T, scene, collider), previous = [];
async function visit(code) {
  const [x, z] = airports.find(a => a.code === code).terminals[0].entry;
  const before = requests;
  world.update({ x, z });
  // The jet and terminal load independently. The request can start before the scene exists.
  for (let i = 0; i < 200 && (requests === before || !scene.children.length); i++) await turn();
  assert.equal(requests, before + 1);
  assert.equal(scene.children.length, 1);
  assert.equal(scene.children[0].name, 'airport-' + code);
  previous.push(new WeakRef(scene.children[0]));
}

for (const code of ['RSU', 'CJU', 'RSU', 'CJU', 'RSU']) await visit(code);
previous.pop(); // The last visit is still active.
for (let i = 0; i < 5; i++) { await turn(); global.gc(); }
const retained = previous.filter(ref => ref.deref());
// Count CPU geometry unique to old visits, excluding the shared gate cabin.
function buffers(root) {
  const out = new Set();
  root.traverse(({ geometry }) => {
    if (!geometry) return;
    for (const a of [...Object.values(geometry.attributes), geometry.index]) if (a) out.add(a.array.buffer);
  });
  return out;
}
const stale = new Set();
for (const ref of retained) for (const b of buffers(ref.deref())) stale.add(b);
for (const b of buffers(scene.children[0])) stale.delete(b);
console.log('While waiting for aircraft, old scenes:', retained.length,
  'old geometry bytes:', [...stale].reduce((total, b) => total + b.byteLength, 0));
assert.equal(retained.length, 0, 'the pending jet must not retain previous airport scenes');
jet.resolve({});
await turn();
assert.deepEqual(filled, ['airport-RSU']);
world.update({ x: 0, z: 0 });
assert.equal(scene.children.length, 0);
assert.ok(!collider.airport);
console.log('[PASS] Disposed regional airport scenes released before the jet download finished');
