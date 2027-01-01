// Shinsegae heritage hall. Inspect the actual packed facade at the game's retained yaw.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { inspectGlb, checkGlbStats, summary } from '../public/contribute/asset-checks.mjs';
import { heightAt } from '../scripts/bake-props.mjs';
import '../scripts/lib/world-static.mjs';
import { SEOUL_ORIGIN as origin, SEOUL_HERO_LANDMARKS } from '../src/districts.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const id = 'shinsegae-main';
const site = SEOUL_HERO_LANDMARKS.find(m => m.id === id);
const lm = JSON.parse(read('data/landmarks-meta.json')).meta.find(m => m.id === id);
assert.equal(lm.glb, 'models/heroes/shinsegae-main.glb');
assert.equal(lm.ry, -.066);
const bytes = read(lm.glb);
const stats = inspectGlb(bytes);
const { issues } = await validateBytes(bytes);
assert.equal(issues.numErrors + issues.numWarnings, 0);
assert.deepEqual(checkGlbStats(stats, 'landmark', lm.glb).errors, []);
assert.ok(stats.drawCalls <= 6 && stats.tris < 8500);
assert.equal(stats.animations + stats.lights + stats.missingUv, 0);
assert.ok(stats.textures.length === 3 && stats.textures.every(t => !t.uri));
assert.ok(stats.textures.some(t => t.w === 1024 && t.h === 256));
assert.ok(Math.abs(stats.max[1] - lm.coll[0][4]) < .01);
assert.ok(stats.min[1] <= -3.9 && stats.min[0] >= -27 && stats.max[0] <= 33);
assert.ok(stats.min[2] >= -23.1 && stats.max[2] <= 24);

const loader = new GLTFLoader().register(() => ({ name: 'SkipImage', loadTexture: async () => Object.assign(new Texture(), { flipY: false }) }));
const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
scene.updateMatrixWorld(true);
// Check registration of the evening projection at all five bends. Granite and
// louvres must both map to the same panorama across each change of angle.
const line = [[-26.5,-21], [6.4,-21.2], [8.5,-20.8], [10.2,-19.9], [11.6,-18.6], [12.9,-16.8], [32,13.6]];
const lengths = line.slice(1).map(([x,z],i) => Math.hypot(x-line[i][0],z-line[i][1]));
const length = lengths.reduce((a,b) => a+b);
let start = 0;
const types = new Set();
for (let i = 0; i < lengths.length; i++) {
  const [x,z] = line[i];
  const width = lengths[i], dx = (line[i+1][0]-x)/width, dz = (line[i+1][1]-z)/width;
  const cast = (s,y,d=2) => new Raycaster(new Vector3(x+s*dx+d*dz,y,z+s*dz-d*dx),
    new Vector3(-dz,0,dx)).intersectObject(scene, true)[0];
  for (const s of [.32, .33*width, .65*width, width-.32]) {
    const hit = cast(s, 7.36);
    const mat = hit.object.material;
    types.add(mat.name);
    assert.equal(mat.emissiveMap?.channel, 1, 'independent evening UV set');
    mat.emissiveMap.updateMatrix();
    const uv = mat.emissiveMap.transformUv(hit.uv1.clone());
    assert.ok(Math.abs(uv.x-(start+s)/length) < .013, 'panorama position on section ' + i);
    assert.ok(Math.abs(uv.y-.91) < .02, 'aligned floor');
  }
  if (i === 2 || i === 3) {
    assert.equal(cast(width/2,11.87).object.material.name,'Brass','clock');
    assert.ok(cast(width/2,14.67).distance < .9, 'balcony projects over the entrance');
  }
  start += width;
}
assert.deepEqual(types,new Set(['SquareStone','SquareGlass']));

// The canopy stays above walking height. No support can protrude into the approach.
const x0 = (site.lon-origin.lon)*origin.kx, z0 = -(site.lat-origin.lat)*origin.kz;
const ground = (x,z) => heightAt(x0+x*Math.cos(lm.ry)+z*Math.sin(lm.ry),
  z0+z*Math.cos(lm.ry)-x*Math.sin(lm.ry))-heightAt(x0,z0);
for (const [x,z] of [[8.5,-20.8],[10.2,-19.9],[11.6,-18.6]]) {
  const door = new Raycaster(new Vector3(x+.06,1,z-.08),new Vector3(0,-1,0)).intersectObject(scene,true)[0];
  assert.ok(Math.abs(door.point.y-ground(x,z)) < .21, 'flush entrance');
  const canopy = new Raycaster(new Vector3(x+.6,0,z-.8),new Vector3(0,1,0)).intersectObject(scene,true)[0];
  assert.ok(canopy.point.y > 3.6 && canopy.point.y < 4.1,'canopy clearance');
}
console.log('[PASS] Shinsegae heritage hall, media seam and doors', summary(stats));
