// The plaza fountains move: the frozen jets of the real models are found, taken away and replaced by
// strips that the shader animates, within the triangle and draw budget. node tests/fountains.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Box3, Scene } from 'three';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read = f => fs.readFileSync(new URL('../public/' + f, import.meta.url));
const catalog = JSON.parse(read('data/landmarks-meta.json'));
const want = { 'gwanghwamun-square': [102, 77, 0], 'gwanghwamun-statues': [36, 0, 0], 'cheonggye-plaza': [18, 0, 16] };
catalog.meta = catalog.meta.filter(m => want[m.id]);
await import('../scripts/lib/world-static.mjs');
const restore = localLandmarkFiles(), serve = globalThis.fetch;
globalThis.fetch = async r => (r.url ?? r) === 'data/landmarks-meta.json' ? Response.json(catalog) : serve(r);
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const lm = createLandmarkManager({ scene: new Scene(), heightAt: () => 30 });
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
    assert.ok(g.boundingBox.containsBox(new Box3().setFromBufferAttribute(at)));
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
  lm.dispose();
} finally { restore(); }
console.log('PASS fountains');
