import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { fountainOn, HAN_RIVER_URL, setHanRiverData } from '../src/hanriver.js';
import { viewRuns } from '../public/lib/view-runs.js';
import { buildHanRiverSystem } from '../src/han-river-build.js';
import { offsetAt, deckYAt, bridgeSurfaceAt, HAN_BRIDGE_PROFILES } from '../src/han-geo.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

const data = JSON.parse(readFileSync(new URL('../public/' + HAN_RIVER_URL, import.meta.url), 'utf8'));
setHanRiverData(data);
assert.equal(HAN_BRIDGE_PROFILES.length, 27);
for (const [id,bridge] of HAN_BRIDGE_PROFILES.entries()) {
  assert.ok(bridge.decks.length >= 1);
  const deck = bridge.decks[0], s = (deck.sa + deck.sb) / 2;
  if ([1,6,10,20].includes(id)) {
    // The old straight midpoint may be over water between separate rail decks.
    for (const line of data.rail[id]) for (let i=1;i<line.length;i++) {
      const [x,z,h] = line[i-1], [X,Z,H] = line[i];
      const y = bridgeSurfaceAt((x+X)/2,(z+Z)/2,0);
      assert.ok(Math.abs(y-(h+H)/2-.3)<.001, 'rail slab midpoint '+id);
    }
    continue;
  }
  if (id === 8) {
    // Survey controls independent of the production edge and grade lookup.
    // Distances are from the curved axis. A zero lateral tolerance lets us
    // probe both sides of each edge despite the packed projection rounding.
    assert.equal(s,675);
    // Station, top, left/right inner edges, left/right outer edges (metres).
    for (const [station,expected,li,ri,lo,ro] of [
      [300, 20.5256, 2.86, 3.12, 24.30, 24.93],
      [570, 21.61, 2.90, 3.23, 26.40, 24.71],
      [637.5, 21.40925, 3.11, 3.285, 24.595, 24.765],
      [s, 21.2526, 3.11, 3.26, 24.59, 24.74],
      [712.5, 21.14395, 3.10, 3.29, 24.58, 24.77],
      [1000, 20.7857, 2.70, 3.14, 24.48, 27.08],
    ]) {
      const centre = offsetAt(bridge.curve,station);
      const sample = lateral => bridgeSurfaceAt(
        bridge.x1 + station*bridge.ux - (centre+lateral)*bridge.uz,
        bridge.z1 + station*bridge.uz + (centre+lateral)*bridge.ux,0);
      assert.equal(sample(0),null,'Mapo open median at '+station);
      for (const [side,inner,outer] of [[-1,li,lo],[1,ri,ro]]) {
        assert.equal(sample(side*(inner-.04)),null,'Mapo inside median at '+station);
        assert.equal(sample(side*(outer+.04)),null,'Mapo beyond parapet at '+station);
        for (const distance of [inner+.04,10,outer-.04]) {
          const top = sample(side*distance);
          assert.ok(Math.abs(top-expected) < .001, 'Mapo deck at '+station+' offset '+side*distance+' got '+top);
        }
      }
    }
    continue;
  }
  const l = offsetAt(bridge.curve,s);
  const y = bridgeSurfaceAt(bridge.x1 + s * bridge.ux - l*bridge.uz, bridge.z1 + s * bridge.uz + l*bridge.ux, 0);
  // A graded span can slope through the midpoint. Its nominal deck height only applies on flat sections.
  if (deck.grade) assert.ok(Math.abs(y - deckYAt(deck, s)) < .001, `graded bridge ${id} midpoint`);
  else assert.equal(y, deck.D, 'the bridge midpoint must expose the upper deck surface');
}

// A whole span in view, one outside and one straddling the edge.
for (const multi of [true, false]) {
  const g = new THREE.BufferGeometry(), cuts = [], axes = [], width = 300;
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(48 * width), 1));
  const m = new THREE.Mesh(g), camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 100);
  for (let i = 0; i < 48; i++) {
    const x = i < 16 ? 0 : i < 32 ? 5 : i < 40 ? 1.04 : 1.06;
    cuts.push(x, 0, -5, i * width, x + .1, .1, -4, width);
    axes.push(1, 0, x, -5, x + .1, -4);
  }
  viewRuns(THREE, m, Float32Array.from(cuts), multi, Float32Array.from(axes));
  m.onBeforeRender({}, null, camera);
  if (multi) {
    assert.equal(m._multiDrawCount, 2);
    assert.deepEqual([...m._multiDrawStarts.slice(0, 2)], [0, 32 * width * 2]);
    assert.deepEqual([...m._multiDrawCounts.slice(0, 2)], [16 * width, 8 * width]);
  } else assert.deepEqual(g.drawRange, { start: 0, count: 40 * width });
  m.onAfterRender();
  camera.position.x = 5;
  camera.updateMatrixWorld();
  m.onBeforeShadow({}, m, null, camera);
  if (multi) {
    assert.equal(m._multiDrawCount, 1);
    assert.equal(m._multiDrawStarts[0], 16 * width * 2);
    assert.equal(m._multiDrawCounts[0], 16 * width);
  } else assert.deepEqual(g.drawRange, { start: 16 * width, count: 16 * width });
  m.onAfterShadow();
  g.dispose(); m.material.dispose();
}

const scene = new THREE.Scene();
const river = buildHanRiverSystem(scene, SEOUL_ORIGIN);
// The deck proxy belongs to both light layers. Count the main pass
// through its own camera and budget the extra caster separately.
const view = new THREE.OrthographicCamera();
const proxy = river.group.getObjectByName('han-deck-shadow');
assert.ok(proxy?.castShadow && !view.layers.test(proxy.layers));
assert.equal(proxy.layers.mask, (1 << 28) | (1 << 29));
const countVisible = () => {
  const on = river.group.children.filter(mesh => mesh.isMesh && mesh.visible);
  const main = on.filter(mesh => view.layers.test(mesh.layers));
  assert.equal(on.length, main.length + 1);
  assert.ok(on.includes(proxy));
  return main.length;
};
assert.equal(river.bridgeCount, 27);
assert.ok(river.fountainMesh);
river.update(0, null, 'noon');
assert.equal(countVisible(), 3);
for (let i = 0; i < 4; i++) {
  river.update(i, null, 'night');
  // 다리 조명 하나 + 분수 하나. 분수는 가동 철(3월 15일 ~ 10월 31일) 밖에서는 꺼져 있다 (tests/banpo-fountain-season.mjs)
  assert.equal(countVisible(), fountainOn(Date.now(), undefined, false) < 0 ? 5 : 4);
  river.update(i, null, 'night', true);
  assert.equal(countVisible(), 3);
}
const disposed = new Map();
const resources = new Set(river.group.children.flatMap(mesh => [mesh.geometry, mesh.material]));
for (const resource of resources) resource.addEventListener('dispose', () => disposed.set(resource, (disposed.get(resource) || 0) + 1));
river.dispose();
river.dispose();
assert.equal(scene.children.length, 0);
assert.equal(disposed.size, resources.size);
assert.ok([...disposed.values()].every(count => count === 1));
console.log('[PASS] Push8 bridge surface coverage, mesh budget and idempotent teardown');
