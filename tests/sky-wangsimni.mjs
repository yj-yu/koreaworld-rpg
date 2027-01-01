// Complement wangsimni-station.mjs with face-level clearance checks inside the span.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';
import { Box3, Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const read = p => readFileSync(new URL('../public/' + p, import.meta.url));
const id = 'wangsimni-station';
const { h, glb } = JSON.parse(read('data/landmarks-meta.json')).meta.find(m => m.id === id);
assert.equal(glb, 'models/heroes/wangsimni-station.glb');
const bytes = read(glb);
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register(() =>
  ({ name: 'SkipImageDecode', loadTexture: async () => new Texture() }));
const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer,'');
scene.updateMatrixWorld(true);
const bounds = new Box3().setFromObject(scene,true);
assert.ok(bounds.min.y >= -4.23 && bounds.min.y < -4.15 && Math.abs(bounds.max.y-h)<.36);
assert.ok(bounds.min.z >= -162.05 && bounds.max.z <= 127.05);
const meshes = [];
let triangles = 0;
scene.traverse(m => {
  if (!m.isMesh) return;
  meshes.push(m);
  const pos = m.geometry.attributes.position;
  triangles += (m.geometry.index?.count ?? pos.count)/3;
});
assert.ok(meshes.length<=4 && triangles < 20000 && bytes.length<500*1024);
const glass = meshes.find(m => m.material.name==='StationGlass');
const signs = meshes.find(m => m.material.name==='StationSigns');
assert.ok(glass?.material.emissiveMap && signs?.material.emissiveMap);
const upward = (u,y,v) => new Raycaster(new Vector3(u,y,v),new Vector3(0,1,0)).intersectObjects(meshes)[0];
for (const side of [-1,1]) {
  const front = -5+33*side;
  // Each face has a Korean name above an English line in raised, illuminated lettering.
  for (const [y,height] of [[11.18,1.73],[9.84,.67]]) {
    const pos = signs.geometry.attributes.position, p = new Vector3(), line = new Box3();
    for (let i=0; i<pos.count; i++) {
      p.fromBufferAttribute(pos,i).applyMatrix4(signs.matrixWorld);
      if (Math.abs(p.x-front-side*6.21)<.025 && Math.abs(p.y-y)<height/2+.02) line.expandByPoint(p);
    }
    const size = line.getSize(new Vector3());
    assert.ok(size.z>9.45 && Math.abs(size.y-height)<.05,'missing station name');
  }
}
// The hall front and folded tower must cover the plaza side without visible gaps.
const west = (y,v) => new Raycaster(new Vector3(-65,y,v),new Vector3(1,0,0)).intersectObject(glass)[0];
for (const y of [12,19,23,29,33]) {
  const hit = west(y,-38.2);
  assert.ok(hit && hit.point.x < -38.4, 'glass spine at ' + y);
}
for (const v of [-30.3,-21.2,-12.1,-2.4,6.1]) {
  const hit = west(16,v);
  assert.ok(hit && hit.point.x<=-37.9, 'glass up to the hall roof at ' + v);
}
// Satellite massing: a tall slab on the plaza side in the north, an open car deck to its east and south.
const roofAt = (u,v) => new Raycaster(new Vector3(u,90,v),new Vector3(0,-1,0)).intersectObjects(meshes)[0].point.y;
for (const [u,v] of [[-30,-110],[-9,-79],[12,-45]]) assert.ok(roofAt(u,v)>52,'slab roof at '+[u,v]);
for (const [u,v] of [[21,-79],[14,-12],[1,40],[14,81]]) assert.ok(Math.abs(roofAt(u,v)-17)<.2,'car deck at '+[u,v]);
// Sample the span too. A bridge can have vertices outside the protected area and still block it.
for (let u=-25; u<=18; u+=4) for (let v=-158; v<127; v+=5) {
  const hit = upward(u,-4.5,v);
  assert.ok(hit && hit.point.y>7.9,'low ceiling or gap over tracks at '+[u,v]);
}
for (let u=-42; u<=32; u+=2) for (let v=-25; v<=0; v+=5) {
  const hit = upward(u,-4.5,v);
  assert.ok(hit && hit.point.y>7,'closed pedestrian crossing at '+[u,v]);
}
console.log('[PASS] Wangsimni bridge, exits and signs', {triangles, draws:meshes.length, bytes:bytes.length});
