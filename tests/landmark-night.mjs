// Night look of the landmark GLBs (src/landmarks/night.js): every office window of IFC and
// Parc1 follows the hour, no glass is lost, and the walls get their light through the shader.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { prepareNight, roomQuads } from '../src/landmarks/night.js';

// Interleaved triangles from a room, a dark mechanical floor, a short
// parapet panel and a triangular pane. Only the room may be taken out.
{
  const xyz = [], colors = [], ix = [0,1,2, 4,5,6, 8,9,10, 12,13,14, 0,2,3, 8,10,11, 4,6,7];
  for (const [x, h] of [[0,3], [3,3], [6,2], [9,3]]) {
    xyz.push(x,0,0, x+2,0,0, x+2,h,0, x,h,0);
    colors.push(x === 3 ? .1 : .3, .3, .3, .3);
  }
  const m = new THREE.Matrix4().makeRotationY(Math.PI / 2);
  m.setPosition(2, 5, 7);
  const attr = (a, s) => new THREE.Float32BufferAttribute(a, s);
  const { rooms, rest } = roomQuads(attr(xyz, 3), attr(colors, 1), Uint16Array.from(ix), m);
  assert.equal(rooms.length, 1);
  assert.deepEqual(rest, [4,5,6, 8,9,10, 12,13,14, 8,10,11, 4,6,7]);
  const room = rooms[0];
  assert.deepEqual(room.p, [[2,5,7], [2,5,5], [2,8,5], [2,8,7]]);
  assert.ok(Math.abs(room.w - 2) < 1e-6 && room.n[0] > .99999);
}

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
async function load(file) {
  const doc = await io.readBinary(readFileSync(new URL('../public/models/heroes/' + file + '.glb', import.meta.url))), scene = new THREE.Group();
  for (const node of doc.getRoot().listNodes()) for (const prim of node.getMesh()?.listPrimitives() || []) {
    const g = new THREE.BufferGeometry();
    for (const [k, s] of [['position', 'POSITION'], ['normal', 'NORMAL'], ['color', 'COLOR_0']]) {
      const a = prim.getAttribute(s);
      if (!a) continue;
      const n = a.getElementSize(), out = new Float32Array(a.getCount() * n);
      for (let i = 0; i < a.getCount(); i++) out.set(a.getElement(i, []), i * n);
      g.setAttribute(k, new THREE.BufferAttribute(out, n));
    }
    g.setIndex([...prim.getIndices().getArray()]);
    const m = new THREE.MeshStandardMaterial();
    m.name = prim.getMaterial().getName();
    m.emissive.setRGB(...prim.getMaterial().getEmissiveFactor());
    const o = new THREE.Mesh(g, m);
    o.applyMatrix4(new THREE.Matrix4().fromArray(node.getWorldMatrix()));
    scene.add(o);
  }
  scene.updateMatrixWorld(true);
  return scene;
}
const tris = s => { let n = 0; s.traverse(o => { if (o.isMesh) n += o.geometry.index.count / 3; }); return n; };
function area(scene, test) {
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let sum = 0;
  scene.traverse(o => {
    if (!o.isMesh || !test(o)) return;
    const { position: p } = o.geometry.attributes, ix = o.geometry.index;
    for (let i = 0; i < ix.count; i += 3) {
      [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(o.matrixWorld));
      sum += b.sub(a).cross(c.sub(a)).length() / 2;
    }
  });
  return sum;
}
const shader = () => ({ uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <emissivemap_fragment>\n#include <lights_fragment_end>' });

for (const id of ['ifc-parc1', 'parc1']) {
  const scene = await load(id), glass = o => /Glass|Glow/.test(o.material.name), n = tris(scene), before = area(scene, glass);
  const rooms = prepareNight({ id }, scene), mesh = scene.children.at(-1);
  assert.ok(rooms > 1500, id + ' rooms ' + rooms);
  assert.equal(tris(scene), n, id + ' lost or doubled triangles');
  assert.ok(Math.abs(area(scene, glass) / before - 1) < 1e-4, id + ' glass area');
  assert.equal(mesh.name, 'OfficeGlow_rooms');
  const { aRoom, position, normal } = mesh.geometry.attributes, storeys = new Map();
  let offices = 0, hotel = 0;
  for (let i = 0; i < aRoom.count; i += 4) {
    const cols = [0, 1, 2, 3].map(k => aRoom.getX(i + k));
    assert.ok(cols[0] === cols[3] && cols[1] === cols[2] && cols[1] > cols[0], id + ' window columns');
    assert.deepEqual([0, 1, 2, 3].map(k => aRoom.getY(i + k)), [1, 1, 0, 0], 'measured from the ceiling');
    if (aRoom.getW(i) > 0) offices++; else hotel++;
    // Two panes of one storey never overlap in the grid, otherwise two rooms would share a lamp.
    const key = aRoom.getW(i) + ':' + aRoom.getZ(i), y = position.getY(i);
    const row = storeys.get(key) || storeys.set(key, { y, cols: [] }).get(key);
    assert.ok(Math.abs(row.y - y) < 1.8, id + ' storey height');
    row.cols.push([cols[0], cols[1]]);
    // Faces outwards: the winding agrees with the normal.
    const v = [0, 1, 2].map(k => new THREE.Vector3().fromBufferAttribute(position, i + k));
    assert.ok(v[1].sub(v[0]).cross(v[2].sub(v[0])).dot(new THREE.Vector3().fromBufferAttribute(normal, i)) > 0, id + ' winding');
  }
  for (const { cols } of storeys.values()) {
    cols.sort((a, b) => a[0] - b[0]);
    for (let i = 1; i < cols.length; i++) assert.ok(cols[i][0] >= cols[i - 1][1] - 1, id + ' rooms overlap');
  }
  assert.ok(offices > hotel && hotel > 150, id + ' offices ' + offices + ' hotel ' + hotel);
  const s = shader();
  mesh.material.onBeforeCompile(s);
  assert.match(s.fragmentShader, /officeNight\(cell/);
  assert.ok(s.uniforms.uRoomRates?.value, 'follows the shared rates');
  console.log(id, { rooms, offices, hotel });
}
for (const [id, file, n] of [['myeongdong-cathedral', 'myeongdong-cathedral', 2], ['sungnyemun', 'sungnyemun', 1], ['heunginjimun', 'heunginjimun', 1], ['heunginjimun-walls', 'heunginjimun-walls', 1], ['gwanghwamun', 'gwanghwamun-gate', 1]]) {
  const scene = await load(file);
  assert.equal(prepareNight({ id, x: 100, y: 5, z: 200, ry: .5 }, scene), n, id + ' lit surfaces');
  scene.traverse(o => {
    if (!o.isMesh || o.material.customProgramCacheKey === THREE.MeshStandardMaterial.prototype.customProgramCacheKey) return;
    const s = shader();
    o.material.onBeforeCompile(s);
    if (o.material.name !== 'Stone_Lead_and_Joinery') assert.match(s.fragmentShader, /totalEmissiveRadiance \*= [^;]*diffuseColor/, id + ' light must show the masonry');
  });
  // One light for brick and stone: painted lamp pools made the cathedral buttresses shine like metal.
  if (id === 'myeongdong-cathedral') scene.traverse(o => { if (o.material?.name === 'Night_Glow_Brick_Wash') assert.equal(o.material.emissiveMap, null, 'painted pools on the buttresses'); });
  // The walls light the pavement in front of them through the street light map.
  globalThis.__game = { streetlights: {} };
  scene.traverse(o => { if (o.isMesh) o.onBeforeRender(); });
  const rows = __game.streetlights.areaFronts?.get('lm-' + id);
  assert.ok(rows?.length > 4 && rows.length < 90, id + ' wall lamps ' + rows?.length);
  for (const [x, z, y, , , nx, nz, floor] of rows) {
    assert.ok(Math.abs(Math.hypot(nx, nz) - 1) < 1e-3 && floor === 1 && y === 7.9);
    assert.ok(Math.hypot(x - 100, z - 200) < 140, id + ' lamp beside the building');
  }
  console.log(id, 'wall lamps', rows.length);
}
// Surveyed palace gates: dark by day, lit with the street lamps, and gates that are closed at night stay dark.
{
  const THREE = await import('three'), { lightPalace } = await import('../src/landmarks/night.js');
  const model = new THREE.Group(), mesh = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
  model.add(mesh); model.position.y = 30; model.updateMatrixWorld(true);
  assert.equal(lightPalace('geunjeongjeon', model), 0);
  assert.equal(lightPalace('gwanghwamun', model), 1);
  globalThis.__game = { streetlights: { glow: 0 } }; mesh.onBeforeRender();
  assert.equal(mesh.material.emissiveIntensity, 0);
  __game.streetlights.glow = 1; mesh.onBeforeRender();
  assert.equal(mesh.material.emissiveIntensity, 1);
  const s = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <emissivemap_fragment>' };
  mesh.material.onBeforeCompile(s);
  assert.equal(s.uniforms.uFlood.value[2], 30); assert.match(s.fragmentShader, /diffuseColor/);
}
// The Maitreya of Bongeunsa: only its own stone is lit, through its own shader key, the other parts of the temple stay as they are.
{
  const THREE = await import('three'), { prepareNight } = await import('../src/landmarks/night.js'), scene = new THREE.Group();
  const part = name => { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial()); m.material.name = name; scene.add(m); return m.material; };
  const stone = part('Granite_Terrace_Buddha'), wood = part('Dancheong');
  assert.equal(prepareNight({ id: 'bongeunsa' }, scene, null), 1);
  assert.equal(wood.emissive.getHex(), 0); assert.equal(stone.customProgramCacheKey(), 'lm-statue');
  const s = { uniforms: {}, vertexShader: '#include <begin_vertex>', fragmentShader: '#include <emissivemap_fragment>' };
  stone.onBeforeCompile(s); assert.match(s.fragmentShader, /uStatue\.xy/); assert.ok(s.uniforms.uStatue.value.x < -90); // west of the hall
}
console.log('landmark-night ok');
