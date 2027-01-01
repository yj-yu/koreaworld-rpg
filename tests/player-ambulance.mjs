// The player's 119 ambulance is the street one: same size, all red lamps, the ambulance and fire engine have a siren of their own,
// and the rear doors (public/carjack/van-doors.js) open for a patient, shut again, shut at once when the van drives off, and leave nothing behind.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async u => new Response(read(String(u).replace('fleet-core', 'fleet-pack')));
const { loadTrafficPack, parkedGeometry } = await import('../src/fleet/models.js');
const { createVanDoors } = await import('../public/carjack/van-doors.js');
const { SIREN } = await import('../public/app-ext/fleet.js');
await loadTrafficPack('models/traffic-pack.fmb');

assert.deepEqual([SIREN.ambulance, SIREN.firetruck, SIREN.police_ev, SIREN.sedan_c], ['siren_ambulance', 'siren_fire', 'siren_police', undefined]);

const street = parkedGeometry('suv_mid', 'amb').clone(); street.computeBoundingBox();
const size = street.boundingBox.getSize(new THREE.Vector3()), row = JSON.stringify(JSON.parse(read('data/world-static.json')));
const spec = row.match(/\["ambulance","[^"]+",([\d.]+),([\d.]+),([\d.]+)/).slice(1).map(Number);
assert.ok(Math.abs(size.z - spec[0]) < .25 && Math.abs(size.y - spec[2]) < .25, `street van ${size.z.toFixed(2)} x ${size.y.toFixed(2)} m, player ${spec}`);

const n = street.attributes.position.count;
if (!street.attributes.aSig) street.setAttribute('aSig', new THREE.InstancedBufferAttribute(new Float32Array(1), 1));
const scene = new THREE.Scene(), root = new THREE.Group(), before = scene.children.length; root.position.set(10, 2, -5); root.rotation.y = .7;
let hidden = false, released = 0;
const doors = createVanDoors({ THREE, scene, root: () => root, source: () => ({ rIM: { geometry: street, material: new THREE.MeshBasicMaterial() } }), veil: on => { hidden = on; } });
const run = (s, v = 0) => { for (let t = 0; t < s; t += .05) doors.step(.05, v, 8); };
assert.ok(n && doors.swing()); run(1.3); assert.equal(doors.open, 1); assert.ok(hidden, 'the closed van is hidden while its doors are open');
const pax = new THREE.Group(); doors.lay(pax, () => released++); run(.05);
const inside = root.worldToLocal(pax.position.clone()); assert.ok(Math.abs(inside.x) < .3 && inside.z > 0 && inside.z < 2.6 && inside.y > .5 && inside.y < 1.5, 'the patient lies in the back ' + inside.toArray());
run(4); assert.ok(!doors.busy && !hidden && released === 1); assert.equal(scene.children.length, before);
doors.swing({ empty: true }); run(1.2); run(1.3, 6); assert.ok(!doors.busy, 'shut when driving off'); assert.equal(scene.children.length, before);
console.log('[PASS] player ambulance: same van, own sirens, rear doors open and shut');
