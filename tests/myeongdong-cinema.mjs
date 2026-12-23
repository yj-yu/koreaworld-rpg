// Check the compressed game geometry, including the emissive UVs, at
// Myeongdong Station exit 6. The nearby hero finish must not replace
// the shop list, the ordinary collision polygon or the walkable roof.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { planChunkSigns } from '../src/signs.js';
import { heightAt } from '../scripts/bake-props.mjs';
import { stationCinema } from '../scripts/fit-myeongdong-cinema.mjs';

const read = path => readFileSync(new URL('../public/'+path,import.meta.url));
const json = path => JSON.parse(read(path));
const chunk = id => Uint8Array.from(read('chunks/'+id+'.bin')).buffer;
const landmarks = json('data/landmarks-meta.json').meta;
async function facade(id, side) {
  const entries = landmarks.filter(h => h.id===id || h.glb==='models/heroes/'+id+'.glb');
  assert.equal(entries.length,1);
  const [hero] = entries;
  assert.deepEqual(hero.coll,[]);
  assert.ok(hero.inline && !hero.far && hero.approxFacade && hero.near*.6>360);
  const glb = read(hero.glb);
  const stats = inspectGlb(glb);
  assert.deepEqual(stats.textures.map(t => [t.w,t.h]),[[side,side===1024?512:256]]);
  const meshes = await landmarkMeshes(hero);
  const lit = meshes.filter(m => m.material.emissiveMap);
  assert.equal(lit.length,1);
  const {material,geometry} = lit[0];
  assert.equal(material.map.source,material.emissiveMap.source);
  assert.notEqual(material.map.channel,material.emissiveMap.channel);
  const uv = geometry.getAttribute('uv'), uv1 = geometry.getAttribute('uv1');
  assert.ok(uv && uv1 && uv.count===uv1.count);
  assert.ok(uv.array.some((t,i)=>Math.abs(t-uv1.array[i])>.1));
  return {hero,meshes,stats};
}
const hotel = await facade('migliore-myeongdong',256);
assert.equal(hotel.stats.drawCalls,2);
assert.ok(hotel.stats.tris<=4800 && hotel.stats.bytes<=75000);

const {hero,meshes,stats} = await facade('myeongdong-station-cinema',1024);
assert.equal(stats.drawCalls,1);
assert.ok(stats.tris<=4000 && stats.bytes<144*1024);
const {x,z,dem,edges} = stationCinema();
const origin = json('chunks/manifest.json').origin;
assert.ok(Math.hypot((hero.lon-origin.lon)*origin.kx-x,(origin.lat-hero.lat)*origin.kz-z)<.005);
assert.ok(Math.abs(json('data/world-static.json').landmarkDemY[hero.id]-dem)<.005);
assert.equal(json('i18n/en.json')[hero.name],'CGV Myeongdong Station Cine Library');
const overview = decodeTerrainOverview(chunk('terrain_overview'));
const reader = await createRealChunkReader({ init:{overview}, variant:'cinema-block' });
const tile = reader(1,1,{demBuf:chunk('height_0_0'),extraDemBufs:['height_1_0','height_0_1','height_1_1'].map(chunk)});
const coll = new ChunkCollider();
coll.setChunk('1,1',tile.coll);
const mass = tile.coll.filter(b => b.pts && pointInPoly(x,z,b.pts));
assert.equal(mass.length,1);
const [body] = mass;
const roof = coll.roofAt(x,z,Infinity);
assert.equal(body.top,roof);
const v = new Vector3();
const count = meshes[0].geometry.attributes.position.count;
for (let i=0;i<count;i++) {
  v.fromBufferAttribute(meshes[0].geometry.attributes.position,i).applyMatrix4(meshes[0].matrixWorld);
  assert.ok(v.y+dem<roof && Math.hypot(v.x,v.z)<hero.r);
}

// The finish follows the edges of the existing block. Walk around the west
// flank, chamfer and street facade, probing the bottoms at the real grade.
for (const id of [21,19,17]) {
  const {ox,oz,w,angle} = edges[id];
  const c = Math.cos(angle), s = Math.sin(angle);
  const dir = new Vector3(s,0,c);
  for (let u=.4;u<w-.3;u+=.41) {
    const p = new Vector3(ox+c*u,0,oz-s*u);
    const street = p.clone().addScaledVector(dir,.78);
    assert.ok(!coll.hits({x:x+street.x,z:z+street.z},.34), 'blocked sidewalk '+[id,u]);
    assert.ok(coll.hits({x:x+p.x,z:z+p.z},.34), 'worker block missing');
    const floor = heightAt(x+p.x+.08*s,z+p.z+.08*c)-dem;
    for (const y of [floor+.05,floor+1.44]) {
      street.y = y;
      const ray = new Raycaster(street,dir.clone().negate(),0,.80);
      const hit = ray.intersectObjects(meshes)[0];
      assert.ok(hit && hit.distance>.58, 'floating or projecting plinth '+[id,u,y]);
    }
  }
}

// Reuse the actual planner. Secondary vertical panels and horizontal
// letter rails occupy different depths. Probe the full width of each.
const signs = json('chunks/s_1_1.json').filter(r=>pointInPoly(r[0],r[1],body.pts));
const planned = planChunkSigns(signs,{blds:[body],pip:pointInPoly,heightAt});
let main = 0, blades = 0;
for (const [f,t,w,,lo,hi,floor] of planned) {
  if (f[6]>-.95 || floor===6) continue;
  const dir = new Vector3(f[6],0,f[7]);
  const blade = floor===5;
  const half = blade ? .04 : w;
  if (blade) blades++; else main++;
  for (const u of [t-half,t,t+half]) for (const y of [lo+.02,(lo+hi)/2,hi-.02]) {
    const p = new Vector3(f[0]+f[8]*u-x,y-dem,f[1]+f[9]*u-z);
    const ray = new Raycaster(p.addScaledVector(dir,.91),dir.clone().negate(),0,.99);
    const hit = ray.intersectObjects(meshes)[0];
    assert.ok(hit && .91-hit.distance<(blade ? .11 : .027), 'hidden sign '+[u,y,floor]);
  }
}
assert.ok(main>=4 && blades>0);
console.log('Myeongdong corner',{main,blades,bytes:stats.bytes,tris:stats.tris,draws:stats.drawCalls});
