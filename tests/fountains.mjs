// The plaza fountains move: the frozen jets of the real models are found, taken away and replaced by
// strips that the shader animates, within the triangle and draw budget. node tests/fountains.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url));
globalThis.__game = { month: 7, hour: 12.3 };
const catalog = JSON.parse(read('data/landmarks-meta.json'));
const want = { 'gwanghwamun-square': [102, 77, 0], 'gwanghwamun-statues': [36, 0, 0], 'cheonggye-plaza': [18, 0, 16] };
const more = ['seoul-arts-center', 'seoul-plaza', 'seokjojeon'];
// Offices with a model of their own have no fountain, so take one that still stands on the shared model.
const office = catalog.meta.find(m => /cityhall-province/.test(m.glb));
if (office) more.push(office.id);
catalog.meta = catalog.meta.filter(m => want[m.id] || more.includes(m.id));
await import('../scripts/lib/world-static.mjs');
const restore = localLandmarkFiles(), serve = globalThis.fetch;
globalThis.fetch = async r => (r.url ?? r) === 'data/landmarks-meta.json' ? Response.json(catalog)
  : /models\/khs\//.test(r.url ?? r) ? new Response(null, { status: 404 }) : serve(r);
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const lm = createLandmarkManager({ scene: new THREE.Scene(), heightAt: () => 30 });
  for (const [id, [upright, arcs, mist]] of Object.entries(want)) {
    const e = lm.get(id);
    await lm.ensureNear(e);
    const jets = e.nearGroup.children.filter(o => o.name === 'fountain-jets');
    assert.equal(jets.length, 1, id + ': one draw for all jets');
    const [mesh] = jets, g = mesh.geometry, at = g.attributes.position, glow = g.attributes.aGlow, jet = g.attributes.aJet, kinds = [0, 0, 0, 0];
    for (let i = 0; i < at.count; i++) kinds[glow.getW(i)]++;
    assert.deepEqual([kinds[0] / 4, kinds[1] / 26, kinds[3] / 4], [upright, arcs, mist], id + ': jets');
    assert.equal(kinds[2] / 4, upright + arcs, id + ': every stream lands somewhere');
    assert.ok(g.index.count / 3 < 3000, id + ': triangles');
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), id + ': numbers');
    assert.ok(!mesh.castShadow && mesh.material.transparent && !mesh.material.depthWrite);
    assert.ok(g.boundingBox.containsBox(new THREE.Box3().setFromBufferAttribute(at)));
    // Jets stand where the model had them, so nothing sprays next to the basin.
    for (let i = 0; i < at.count; i++) if (!glow.getW(i)) assert.ok(jet.getX(i) > .4 && jet.getX(i) < 3.2, id + ': height');
    // Close up they are drawn, far away they are not.
    const spot = { x: e.x + e.jets.x, z: e.z + e.jets.z };
    lm.update(spot, null, 3); assert.ok(mesh.visible, id + ': near');
    lm.update({ x: spot.x + e.jets.reach + 5, z: spot.z }, null, 4); assert.ok(!e.nearGroup.visible || !mesh.visible, id + ': far');
    // The clock of the landmark manager drives the shader.
    const shader = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <color_fragment>\n#include <emissivemap_fragment>' };
    mesh.material.onBeforeCompile(shader);
    assert.equal(shader.uniforms.uWetTime.value, 4);
    assert.match(shader.vertexShader, /uWetTime/); assert.match(shader.fragmentShader, /wetT/);
    lm.setTod({ id: 'night' }); assert.ok(mesh.material.emissiveIntensity > .9, id + ': lit at night');
    lm.setTod({ id: 'noon' }); assert.equal(mesh.material.emissiveIntensity, 0);
  }
  // Fountains placed by hand: one draw, a small mesh, and none of the still jets of the model left behind.
  for (const id of more) {
    const e = lm.get(id);
    await lm.ensureNear(e);
    for (let i = 0; i < 100 && !e.jets; i++) await new Promise(r => setTimeout(r, 20));
    const jets = e.nearGroup.children.filter(o => o.name === 'fountain-jets');
    assert.equal(jets.length, 1, id + ': one draw');
    const g = jets[0].geometry;
    assert.ok(g.index.count / 3 < 3000, id + ': triangles');
    for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite), id + ': numbers');
    const spot = { x: e.x + e.jets.x, z: e.z + e.jets.z };
    lm.update(spot, null, 5); assert.ok(jets[0].visible, id + ': near');
    if (id !== 'seoul-plaza') continue;
    __game.month = 12; lm.update(spot, null, 6); assert.ok(!jets[0].visible, 'the plaza rink replaces the fountain in winter');
    __game.month = 7;
  }
  lm.dispose();
} finally { restore(); }

const F = await import('../public/app-ext/fountains.js');
// Season and hours of the Seoul Plaza fountain, Korean time.
const kst = t => Date.parse(t + '+09:00');
delete __game.month;
for (const [day, hour, open] of [['2026-04-27', 12.1, false], ['2026-04-28', 10, true], ['2026-07-01', 12.7, false], ['2026-07-01', 9.9, false], ['2026-09-30', 17.6, true], ['2026-07-01', 18.1, false], ['2026-10-01', 12.1, false]])
  assert.equal(F.seoulPlazaOpen(kst(day + 'T12:00'), hour), open, `Seoul Plaza ${day} ${hour}`);

// Park fountains: one mesh for all of them near the player, made again only when the set changes.
const scene = new THREE.Scene(), slot = new THREE.InstancedMesh(new THREE.BufferGeometry(), undefined, 3);
[[0, 0], [60, 0], [900, 0]].forEach(([x, z], i) => slot.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, 10, z)));
const park = F.propFountains(THREE, scene, [[slot, false]]), field = () => scene.children.filter(o => o.name === 'fountain-jets');
park.update({ x: 0, z: 0 }, true);
const first = field()[0];
assert.equal(field().length, 1);
assert.ok(first.visible && first.geometry.index.count / 3 < 3000);
park.update({ x: 5, z: 0 }, true); assert.equal(field()[0], first, 'kept while the same fountains are near');
park.update({ x: 900, z: 0 }, true); assert.ok(field().length === 1 && field()[0] !== first);
park.update({ x: 5000, z: 0 }, true); assert.equal(field().length, 0);
park.dispose();

// Water of every kind stays in its basin and is made of finite numbers.
const round = new THREE.Matrix4().makeTranslation(3, 10, 4).elements;
for (const [name, jets, x, z, reach] of [['round', F.propJets(round, false), 3, 4, 3], ['long', F.propJets(round, true), 3, 4, 3],
  ['square', F.basinJets(3, 10, 4, 8, 3.2, 12, 1.4, .55), 3, 4, 8], ['garden', F.gardenJets(3, 10, 4), 3, 4, 3.2], ['campus', F.areaJets([0, 0, 10, 0, 10, 8, 0, 8], 10), 5, 4, 6.5]]) {
  assert.ok(jets.length > 3, name);
  for (const j of jets) {
    const [dx, dz] = j.to || [0, 0];
    assert.ok([...j.at, j.h, j.phase, dx, dz].every(Number.isFinite), name + ': numbers');
    assert.ok(Math.hypot(j.at[0] - x, j.at[2] - z) <= reach && Math.hypot(j.at[0] + dx - x, j.at[2] + dz - z) <= reach, name + ': inside the basin');
  }
}
console.log('PASS fountains');
