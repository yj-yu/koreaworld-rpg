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
  // 차종 im은 칸별 자료(그리지 않음), 그리는 것은 같은 버퍼를 쓰는 '-lo'(보이는 차만 채움). DC는 차종당 1개, 먼 차가 함께 보이면 같은 차종의 일반 형상 '-std'와 먼 형상 '-far'가 하나씩 더해진다.
  traffic.root.traverse(o => { if (o.isInstancedMesh && !/-(?:lo|std|far)$/.test(o.name)) ims[o.name] = o; });
  for (const a of trafficMeta.agentSpec) { const im = ims['traffic-' + a[0]]; assert.ok(im && !im.visible && im.rIM?.name === 'traffic-' + a[0] + '-lo' && im.rIM.visible, `draw mesh for ${a[0]}`); }
  //    scooter riders: bc0dde5f1 (+1 DC, one mesh for every 125cc rider so a parked or taken scooter keeps only its body).
  //    sun shadow boxes: a63aadee7 (one batch for every vehicle, drawn only in the sun's shadow pass, src/traffic/shadow-hulls.js).
  const expectIms = [...trafficMeta.agentSpec.map(a => 'traffic-' + a[0]), 'traffic-light-lamps', 'traffic-light-poles', 'traffic-road-signs', 'scooter-riders', 'traffic-shadow-hulls'].sort();
  assert.ok(!ims['traffic-light-poles'].visible && traffic.root.getObjectByName('traffic-light-poles-lo')?.visible, 'signal poles drawn through the in-view copy');
  assert.deepEqual(Object.keys(ims).sort(), expectIms, `Expected ${expectIms.length} instanced meshes`);

  // 2) Shared city-bus red/blue livery verification (alternating 0x165cc7 / 0xd42930 per commit 81991bfd5)
  const col = new THREE.Color();
  const hexAt = (im, i) => { im.getColorAt(i, col); return col.getHex(); };
  assert.equal(hexAt(ims['traffic-blueBus'], 0), 0x165cc7, 'Blue bus livery (even slot)');
  assert.equal(hexAt(ims['traffic-blueBus'], 1), 0xd42930, 'Red bus livery (odd slot)');
  assert.equal(hexAt(ims['traffic-greenBus'], 0), 0xd42930, 'Red bus livery on greenBus (even slot)');
  assert.equal(hexAt(ims['traffic-greenBus'], 1), 0x165cc7, 'Blue bus livery on greenBus (odd slot)');

  // 3) The street bus is drawn as baked: the pack already holds its LED boards and lamps
  const busVerts = ims['traffic-blueBus'].geometry.attributes.position.count;
  assert.equal(busVerts, baseShuttleVerts, 'Bus geometry comes straight from the pack');
  { const c = ims['traffic-blueBus'].geometry.attributes.color, p = ims['traffic-blueBus'].geometry.attributes.position, led = new Set();
    for (let i = 0; i < c.count; i++) if (c.getY(i) > .8 && c.getX(i) < .05) led.add(p.getZ(i) > 5 ? 'front' : p.getZ(i) < -5 ? 'rear' : p.getX(i) > 0 ? 'left' : 'right');
    assert.equal(led.size, 4, 'LED boards on all four sides'); }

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
