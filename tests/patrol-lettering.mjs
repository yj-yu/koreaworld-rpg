// The patrol car's side reads POLICE and 경찰 in full: both drawings of the lettering keep it centred on its panels.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
const dir = new URL('../public/', import.meta.url), read = p => fs.readFileSync(new URL(p, dir)), drawn = [];
function canvas() { // only the state that save() and restore() keep
  let s = { textAlign: 'start', e: 0 }; const stack = [];
  const c = new Proxy({ save() { stack.push({ ...s }); }, restore() { s = stack.pop() || s; }, translate(x) { s.e += x; }, getTransform: () => s, fillText(t, x) { drawn.push([t, x, s.textAlign]); } },
    { get: (o, k) => (k in o ? o[k] : k in s ? s[k] : () => {}), set: (o, k, v) => { s[k] = v; return true; } });
  return { getContext: () => c };
}
globalThis.document = { baseURI: dir.href, getElementById: () => null, createElement: canvas };
globalThis.fetch = async url => new Response(read(String(url).startsWith('file:') ? new URL(url) : url));
const check = who => { const side = drawn.splice(0).filter(d => d[1] > 0); assert.deepEqual(side.map(d => d[0]), ['POLICE', '경찰'], who); for (const [t, , a] of side) assert.equal(a, 'center', `${who}: ${t}`); };

const { createParts } = await import('../public/carjack/parts.js'), parts = createParts(T);
for (let i = 0; i < 50 && !parts.ready; i++) await new Promise(r => setTimeout(r, 10));
assert.ok(parts.ready); check('street patrol car');
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs); globalThis.fetch = async url => new Response(read(String(url).replace(dir.href, '').replace('fleet-core', 'fleet-pack')));
await loadFleetPack('models/fleet-pack.fmb');
const st = { mode: 'drive', pos: new T.Vector3(), yaw: 0, car: { pos: new T.Vector3(), yaw: 0 } };
createFleetManager({ scene: new T.Scene(), st, coll: { push: () => null }, heightAt: () => 0, clampWorld() {}, onModeChange() {} }).selectVehicle('police_ev', true);
check('driven patrol car');
console.log('[PASS] patrol lettering');
