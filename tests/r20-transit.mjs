// Seoul Public Transit & Traffic Night Realism unit verification
// Usage: node tests/r20-transit.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack as loadFleetTrafficPack, parkedGeometry } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';

const trafficMeta = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8'));
const worldStatic = JSON.parse(fs.readFileSync('public/data/world-static.json', 'utf8'));
const fmbBytes = fs.readFileSync('public/models/traffic-pack.fmb');
const origFetch = globalThis.fetch;
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => fmbBytes.buffer.slice(fmbBytes.byteOffset, fmbBytes.byteOffset + fmbBytes.byteLength) };
  if (s.includes('traffic-meta.json')) return { ok: true, json: async () => trafficMeta };
  return { ok: false, status: 404 };
};

try {
  setTrafficMeta(trafficMeta);
  await loadFleetTrafficPack('models/traffic-pack.fmb');

  const scene = new THREE.Scene();
  const baseShuttleVerts = parkedGeometry('shuttle').attributes.position.count;
  const manifest = {
    mapRoads: [
      [1, 18, -120, 0, 0, 0, 120, 0],
      [2, 12, 0, -120, 0, 0, 0, 120],
    ],
    places: [{ kind: 'station', name: '역삼', x: 30, z: 0 }],
    zones: [],
  };
  const st = { pos: new THREE.Vector3(0, 0, 0), mode: 'walk', yaw: 0, vy: 0, onGround: true };
  globalThis.__game = { env: { tod: 'noon' } };

  const traffic = createTrafficManager({
    scene,
    manifest,
    heightAt: () => 0,
    st,
    busLines: worldStatic.busLines,
  });

  // 1) DC check: exact InstancedMesh set (one per vehicle kind in traffic-meta agentSpec + signal poles, lenses, road-name signs)
  //    road-name signs: 913fbe8d (+1 DC). Vehicle kinds: 2026-12-10 길거리 교통 (12종). Any further mesh must update this list on purpose.
  const ims = {};
  // 차종 im은 칸별 자료(그리지 않음), 그리는 것은 같은 버퍼를 쓰는 '-lo'(보이는 차만 채움). DC는 차종당 1개 그대로.
  traffic.root.traverse(o => { if (o.isInstancedMesh && !/-lo$/.test(o.name)) ims[o.name] = o; });
  for (const a of trafficMeta.agentSpec) { const im = ims['traffic-' + a[0]]; assert.ok(im && !im.visible && im.rIM?.name === 'traffic-' + a[0] + '-lo' && im.rIM.visible, `draw mesh for ${a[0]}`); }
  const expectIms = [...trafficMeta.agentSpec.map(a => 'traffic-' + a[0]), 'traffic-light-lamps', 'traffic-light-poles', 'traffic-road-signs'].sort();
  assert.ok(!ims['traffic-light-poles'].visible && traffic.root.getObjectByName('traffic-light-poles-lo')?.visible, 'signal poles drawn through the in-view copy');
  assert.deepEqual(Object.keys(ims).sort(), expectIms, `Expected ${expectIms.length} instanced meshes`);

  // 2) 4-color Seoul bus livery verification (Blue/Red on blueBus, Green/Yellow on greenBus)
  const col = new THREE.Color();
  const hexAt = (im, i) => { im.getColorAt(i, col); return col.getHex(); };
  assert.equal(hexAt(ims['traffic-blueBus'], 0), 0x1d56c4, 'Blue 간선 bus livery');
  assert.equal(hexAt(ims['traffic-blueBus'], 4), 0xd92b2b, 'Red 광역 bus livery');
  assert.equal(hexAt(ims['traffic-greenBus'], 0), 0x249642, 'Green 지선 bus livery');
  assert.equal(hexAt(ims['traffic-greenBus'], 5), 0xf0b200, 'Yellow 순환 bus livery');

  // 3) Bus geometry augmented with LED board + 2 headlights + 2 taillights (5 boxes * 24 verts = +120 verts)
  const busVerts = ims['traffic-blueBus'].geometry.attributes.position.count;
  assert.equal(busVerts, baseShuttleVerts + 120, 'Bus geometry should include LED + headlights + taillights');

  // 4) Shader compile hook + TOD uNight synchronization
  const shader = {
    uniforms: {},
    vertexShader: '#include <common>\n#include <color_vertex>\n',
    fragmentShader: '#include <common>\n#include <emissivemap_fragment>\n',
  };
  ims['traffic-blueBus'].material.onBeforeCompile(shader);
  assert.ok(shader.uniforms.uNight, 'Expected uNight uniform');
  assert.match(shader.vertexShader, /USE_INSTANCING_COLOR/, 'Vertex shader should read instanceColor');
  assert.match(shader.fragmentShader, /totalEmissiveRadiance/, 'Fragment shader should emit night lighting');

  for (const [tod, expected] of [['noon', 0], ['morning', 0.15], ['sunset', 0.6], ['night', 1]]) {
    globalThis.__game.env.tod = tod;
    traffic.update(0.016, st.pos, null);
    assert.equal(shader.uniforms.uNight.value, expected, `uNight for tod=${tod}`);
  }

  // 5) Clean dispose() with zero remaining children and every geometry/material disposed
  let disposedGeos = 0, disposedMats = 0;
  const seenGeos = new Set(), seenMats = new Set();
  traffic.root.traverse(o => {
    if (o.geometry && !seenGeos.has(o.geometry)) {
      seenGeos.add(o.geometry);
      const orig = o.geometry.dispose.bind(o.geometry);
      o.geometry.dispose = () => { disposedGeos++; orig(); };
    }
    if (o.material && !seenMats.has(o.material)) {
      seenMats.add(o.material);
      const orig = o.material.dispose.bind(o.material);
      o.material.dispose = () => { disposedMats++; orig(); };
    }
  });
  traffic.dispose();
  assert.equal(scene.children.includes(traffic.root), false, 'root removed from scene');
  assert.equal(disposedGeos, seenGeos.size, 'All traffic geometries disposed');
  assert.equal(disposedMats, seenMats.size, 'All traffic materials disposed');

  console.log(`[PASS] R20 Seoul transit & traffic realism: ${Object.keys(ims).length} IMs (${trafficMeta.agentSpec.length} vehicle kinds), 4-color bus liveries, +120 LED/light verts, TOD uNight sync (0/0.15/0.6/1), 0 GPU leaks (${disposedGeos} geos, ${disposedMats} mats disposed)`);
} finally {
  globalThis.fetch = origFetch;
  delete globalThis.__game;
}
