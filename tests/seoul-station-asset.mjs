// Inspect the packed mesh itself. The game-level test covers LOD, terrain and pedestrian collisions.
import { openSeoulFacade } from '../public/metro/seoul-terminal.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { validateBytes } from 'gltf-validator';
import { Box3, Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { inspectGlb, checkGlbStats, summary } from '../public/contribute/asset-checks.mjs';

const read = f => readFileSync(new URL('../public/' + f, import.meta.url));
const station = JSON.parse(read('data/landmarks-meta.json')).meta.find(m => m.id === 'seoul-station');
assert.equal(station.glb, 'models/heroes/seoul-station.glb');
assert.ok(station.emissiveNight > 0 && station.approxDims && station.approxFacade);
const bytes = read(station.glb);
const stats = inspectGlb(bytes);
const { issues } = await validateBytes(bytes);
assert.equal(issues.numErrors + issues.numWarnings, 0);
assert.deepEqual(checkGlbStats(stats, 'landmark', station.glb).errors, []);
assert.ok(stats.drawCalls <= 5 && stats.tris < 23000);
assert.equal(stats.animations + stats.lights + stats.missingUv, 0);
assert.ok(stats.textures.length === 2 && stats.textures.every(t => !t.uri && t.w === 512 && t.h === 512));

// Decode the same static vertex and index buffers as the game. Node has no image decoder.
const loader = new GLTFLoader().register(() => ({ name: 'SkipDecode', loadTexture: async () => new Texture() }));
const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
scene.updateMatrixWorld(true);
const ray = (x, y, z, dx, dy) => new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, 0))
  .intersectObject(scene, true)[0];
const east = (y, z) => ray(52, y, z, -1, 0);
assert.ok(east(9.3, .31).point.x > 38.5, 'clock dial');
// Left and right samples of each radial feature share an atlas row. Mapping
// every triangle to a whole tile makes spokes out of the clock and glazing.
for (const [y, z, mat] of [[9.07,.31,'Wayfinding'],[11.79,.24,'StationGlass'],[23.7,.21,'StationGlass']]) {
  const a = east(y,z), b = east(y,-z);
  assert.equal(a.object.material.name, mat);
  assert.equal(b.object.material.name, mat);
  assert.ok(b.uv.x > a.uv.x && Math.abs(a.uv.y-b.uv.y) < .0001, 'continuous radial UV at ' + y);
}
const [tracery, arch] = new Raycaster(new Vector3(52,13.74,.42),new Vector3(-1,0,0))
  .intersectObject(scene,true);
assert.ok(tracery.point.x > 37.36 && arch.distance-tracery.distance > .06,
  'iron tracery clears the fanlight without overlapping faces');
for (const side of [-1,1]) {
  assert.ok(east(20.3,side*5.21).point.x > 33.35, 'fanlight corner must rest on the cornice');
  assert.ok(east(10,side*21.5).point.x > east(10,side*16).point.x + 1.25, 'projecting end pavilion');
  assert.ok(east(2.33,side*27.53).point.x > 36.65, 'outer pilaster meets its base');
  assert.ok(Math.abs(ray(36.05,3,side*13,0,1).point.y-6.42) < .04, 'arcade awning');
}

// Read the actual packed emissive pixels at the UV the player sees. The
// loader above omits PNG decoding, but it still applies KHR_texture_transform.
const jsonSize = bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20, 20 + jsonSize));
const atlas = new Map();
function light(y, z) {
  const { object, uv } = east(y, z);
  const mat = gltf.materials.find(m => m.name === object.material.name);
  const img = gltf.images[gltf.textures[mat.emissiveTexture.index].source];
  if (!atlas.has(img)) {
    const view = gltf.bufferViews[img.bufferView], start = 28 + jsonSize + (view.byteOffset ?? 0);
    atlas.set(img, PNG.sync.read(bytes.subarray(start, start + view.byteLength)));
  }
  const tex = object.material.emissiveMap;
  tex.flipY = false;
  tex.updateMatrix();
  const { x, y: v } = tex.transformUv(uv);
  const { data, width, height } = atlas.get(img);
  const offset = 4 * (Math.floor(x * width) + width * Math.floor(v * height));
  return data.subarray(offset, offset + 3);
}
for (const side of [-1, 1]) {
  const [r, g, b] = light(15.08, side * 7.24);
  assert.ok(r > g && g > b && g > light(17.08, side * 7.24)[1] + 40, 'warm upward wash');
  assert.ok(g > light(15.65, side * 7.86)[1] + 100, 'keep the glazed recess in shadow');
}
for (const z of [-5.2, 0, 5.2]) {
  const [r, g, b] = light(4.7, z + .4);
  assert.ok(r > g && g > b && g > light(4.7, z + .8)[1] + 60, 'lit doorway, dark frame');
}

// On both sides, the hall continues behind the lettering without an
// opaque signboard. The blue beam crosses several bays of the curtain wall.
for (const side of [-1,1]) {
  const back = east(22.9, 120+1.8*side);
  assert.equal(back.object.material.name, 'StationGlass');
  assert.ok(Math.abs(back.point.x+4)<.03, 'recessed glass behind station name');
  assert.ok(light(22.9,120+16.7*side)[1] > light(22.9,120+1.8*side)[1]+40,
    'shade the name without darkening the entire hall');
  for (const offset of [3.4,7.35,16.7]) {
    const [r,g,b] = light(13.35,120+side*offset);
    assert.ok(b > g && b > r+60, 'blue roof beam across the concourse');
  }
}
for (const z of [100,110,120,130,140]) {
  const [r,,b] = light(2.36,z+.5);
  assert.ok(z>120 ? r>b+80 : b>r+80, 'contrasting entrance headers at ' + z);
  for (const offset of [-2.5,2.5]) {
    const hit = ray(.81,2,z+offset,0,1);
    assert.equal(hit.object.material.name,'Wayfinding');
    assert.ok(Math.abs(hit.point.y-6.91)<.03, 'downlight flush with soffit');
  }
}

// The east eave spans a recessed clerestory in front of the parking deck.
for (const z of [85,106,141,155]) {
  const soffit = ray(2.6,24,z,0,1);
  assert.ok(soffit && Math.abs(soffit.point.y-32.86) < .03, 'upper east eave at ' + z);
}
assert.ok(east(31,103).point.x < east(26,103).point.x-2, 'upper glazing is set back');
for (const a of [.2,.6,1.1]) {
  const hit = ray(3,18,46-10*Math.sin(a),-1,0);
  assert.equal(hit.object.material.name, 'StationGlass');
  assert.ok(Math.abs(hit.point.x+15-10*Math.cos(a)) < .2, 'rounded north retail corner');
}

for (const side of [-1, 1]) {
  const gable = east(16.55, side*22.21);
  assert.equal(gable.object.material.name, 'StationGlass', 'paired arched gables');
  assert.ok(gable.object.material.emissiveMap);
  // Looking obliquely along the roof used to show sky through both gable returns.
  for (const flank of [-1, 1]) {
    const edge = side*22.7 + flank*4.48;
    for (const x of [13.46, 34.54]) for (const y of [15.07, 16.57]) {
      const hit = new Raycaster(new Vector3(x,y,edge+flank*1.6),new Vector3(0,0,-flank))
        .intersectObject(scene,true)[0];
      assert.ok(hit && Math.abs(hit.point.z-edge) < .02, 'open gable at ' + [x,y,edge]);
    }
  }
}
// Flat parking deck behind the entrance hall, then the crescent roof over the
// 2004 concourse, curved in plan about (-61, 58) and open to the north.
for (const z of [87.5, 111, 129, 152]) {
  assert.ok(Math.abs(ray(-60.2, 40, z, 0, -1).point.y - 26.9) < .7, 'parking deck near ' + z);
}
for (const t of [-.4, -.2, .01, .2, .4]) {
  const above = r => ray(-61+r*Math.sin(t), 45, 58+r*Math.cos(t), 0, -1)?.point.y ?? -9;
  for (const r of [122, 140, 157]) assert.ok(above(r) > 33 && above(r) < 37.1, 'crescent roof at ' + [t,r]);
  assert.ok(above(140) > above(120)+1.5, 'raised crown of the crescent');
  if (Math.abs(t) < .3) assert.ok(above(113) < 30, 'open concave side of the crescent');
}
for (const z of [101, 110, 120, 130, 139]) {
  const canopy = ray(1, 2, z, 0, 1);
  assert.ok(canopy.point.y >= 6.85 && canopy.point.y <= 7.05, 'clear east exit under canopy');
}
for (let z = 37; z < 210; z += 4) for (const x of [-104, -80, -61, -38, -17]) {
  const soffit = ray(x, -6.1, z, 0, 1);
  assert.ok(soffit.point.y > 8 && soffit.point.y <= 9.1, 'clearance over tracks at ' + [x,z]);
}
assert.ok(Math.abs(ray(-61, 0, 223, 0, 1).point.y - 9.1) < .03, 'elevated south link');

// Verify that all three sets of lettering survive packing as emissive geometry.
const labels = [
  [41.99, 7.02, .64, 5.32],  // 문화역서울284
  [-3.49, 25.56, 5.14, 15.84],  // 서울역
  [-3.49, 20.98, 2.04, 15.43],  // Seoul Station
];
for (const [x, y, height, width] of labels) {
  const box = new Box3(), p = new Vector3();
  let count = 0;
  scene.traverse(mesh => {
    if (mesh.material?.name !== 'Wayfinding') return;
    assert.ok(mesh.material.emissiveMap);
    const position = mesh.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      if (Math.abs(p.x-x) < .013 && Math.abs(p.y-y) <= height/2+.01) {
        box.expandByPoint(p);
        count++;
      }
    }
  });
  const extent = box.getSize(new Vector3());
  assert.ok(count > 70 && Math.abs(extent.z - width) < .03 && Math.abs(extent.y - height) < .03,
    'east-facing sign at ' + [x,y]);
}
// The public rail layer opens the five original bays in the loaded
// landmark. Check the glass and its backing, including after a revisit.
scene.children[0].name='lm-near-seoul-station';
const facade=openSeoulFacade(scene);
for(let visit=0;visit<2;visit++) {
  facade.update();
  for(const z of [100,110,120,130,140]) {
    const through=ray(1,1.45,z+.69,-1,0);
    assert.ok(!through || through.point.x<-14,'closed entrance behind door '+z);
  }
  assert.ok(east(9.3,.31).point.x>38.5,'historic station remains intact');
  facade.restore();
  assert.ok(east(1.45,120.69).point.x>-5,'restore the unloaded entrance');
}
// Relief stands proud of the walls it dresses, and the west doors have a canopy.
assert.ok(east(8.5, 13.7).point.x > 35.08, 'granite course through the brick');
assert.ok(ray(-140, 0, 120, 1, 0).point.x < -118.05, 'west entrance doors');
assert.ok(Math.abs(ray(-121, -2, 121, 0, 1).point.y - 3.2) < .2, 'west canopy');
assert.ok(ray(-2.4, -2.5, 180, 0, 1).point.y > 1.7, 'clear height over the covered walk');
console.log('[PASS] Seoul Station roof, clearance and signage', summary(stats));
