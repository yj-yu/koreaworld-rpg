import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, PerspectiveCamera } from 'three';
import '../scripts/lib/world-static.mjs';
import {validateBytes} from 'gltf-validator';
import {PNG} from 'pngjs';
import {NodeIO} from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import {heroLandmarkExclusion,inHeroLandmarkExclusion} from '../src/districts.js';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

function checkBusanLandmark({ id, name, enName, gu, h, draws: calls, colliders, base, maxTris, maxBytes }) {
  const heroes = worldStatic.heroLandmarks.filter(e => e.id === id);
  assert.equal(heroes.length, 1, `${id}: expected single heroLandmarks entry`);
  const [hero] = heroes;
  assert.equal(hero.name, name);
  assert.equal(hero.gu, gu);
  assert.equal(hero.kr, 1);
  assert.equal(hero.est, 1);
  assert.ok(Math.abs(hero.h - h) < 0.5);
  assert.ok(hero.lat > 35.0 && hero.lat < 35.3 && hero.lon > 129.0 && hero.lon < 129.3);
  assert.equal(en[name], enName);
  assert.ok(en[gu], `${id}: missing gu translation for ${gu}`);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.ok(asset.approxFacade && asset.approxDims && asset.far && asset.near >= 1800);
  assert.ok(Array.isArray(asset.coll) && asset.coll.length === colliders);

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.deepEqual(manifest.files, [asset.glb]);

  const glb = bytes(asset.glb);
  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, calls, `${id}: draw calls`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    for (const axis of [0, 2]) {
      const edge = t => (node.translation?.[axis] || 0) + (node.scale?.[axis] || 1) * t / (a.normalized ? 32767 : 1);
      assert.ok(edge(a.min[axis]) >= -asset.r && edge(a.max[axis]) <= asset.r, id + " mesh outside culling radius");
    }
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(Math.abs(minY - base) < .05, `${id}: foot at ${minY}, expected ${base}`);
  assert.ok(Math.abs(maxY - h) < 1.5, `${id}: height mismatch (${maxY} vs ${h})`);
  return { id, triangles, bytes: glb.length, height: +maxY.toFixed(1) };
}

const bifc = checkBusanLandmark({
  id: 'busan-bifc', name: '부산국제금융센터', enName: 'Busan International Finance Center (BIFC)',
  gu: '부산 남구', h: 289, draws: 2, colliders: 3, base: 0, maxTris: 11000, maxBytes: 420000
});
const lct = checkBusanLandmark({
  id: 'haeundae-lct', name: '해운대 엘시티 랜드마크타워', enName: 'Haeundae LCT Landmark Tower',
  gu: '부산 해운대구', h: 411.6, draws: 3, colliders: 1, base: -6, maxTris: 13000, maxBytes: 480000
});
console.log('[PASS] Busan skyline landmarks (BIFC, Haeundae LCT)', bifc, lct);

// Three towers and one shared retail footprint replace four KR records.
const {origin}=JSON.parse(bytes('chunks/manifest.json'));
const toX=lon=>(lon-origin.lon)*origin.kx,toZ=lat=>(origin.lat-lat)*origin.kz;
for(const [suffix,x,z,h] of [['',193390,267011,411.6],['-a',193236,266862,339.1],
  ['-b',193321,266917,333],['-mall',193322,266941,43.62]]){
  const id='haeundae-lct'+suffix,entry=meta.find(e=>e.id===id);
  const hero=worldStatic.heroLandmarks.find(e=>e.id===id);
  assert.ok(Math.hypot(toX(hero.lon)-x,toZ(hero.lat)-z)<.01,id);
  assert.equal(hero.h,h);
  assert.ok(en[hero.name]);
  const ex=heroLandmarkExclusion(hero,toX,toZ);
  assert.ok(inHeroLandmarkExclusion(ex,x,z));
  for(const [u,v] of [[193415,266877],[193418,266865],[193448,266920],[193372,266857]])
    assert.ok(!inHeroLandmarkExclusion(ex,u,v),id+' cleared an unrelated location');
  if(!suffix)continue;
  const glb=bytes(entry.glb),stats=inspectGlb(glb);
  const {issues}=await validateBytes(glb);
  assert.equal(issues.numErrors+issues.numWarnings,0,id);
  assert.ok(Math.abs(stats.max[1]-h)<.04&&stats.min[1]<-5);
  if(suffix==='-mall'){
    assert.equal(stats.drawCalls,2);
    assert.ok(entry.walkableRoof&&entry.coll[0].h===18&&entry.coll.length===6);
    assert.ok(stats.tris<7500&&glb.length<600000);
    continue;
  }
  assert.equal(stats.drawCalls,3);
  assert.ok(stats.tris<3000&&glb.length<350000);
  const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(glb);
  const root=doc.getRoot(),trim=root.listMaterials().find(m=>m.getName().endsWith('_glow'));
  const panes=root.listMaterials().find(m=>m.getName().endsWith('_water'));
  assert.equal(panes.getEmissiveTexture(),trim.getEmissiveTexture());
  assert.equal(panes.getBaseColorTexture(),trim.getBaseColorTexture(),id+' keeps the lamps in the same batch');
  const {data,width}=PNG.sync.read(Buffer.from(trim.getEmissiveTexture().getImage()));
  // Sample the crown swatch one quarter of the way across row two.
  const pixel=4*(2*width+Math.floor(width/4));
  const [r,g,b]=data.subarray(pixel,pixel+3);
  assert.ok(b>220&&(suffix==='-a'?g>r:r>g),id+' crown colour');
}
console.log('[PASS] LCT footprints, mall roof, lighting and adjacent buildings');

// Exercise the real low and normal detail transitions with a mobile portrait camera.
const lmData = JSON.parse(bytes('data/landmarks-meta.json'));
lmData.meta = lmData.meta.filter(m => [bifc.id, lct.id].includes(m.id));
const restore = localLandmarkFiles(), readLocal = globalThis.fetch;
globalThis.fetch = async u => typeof u === 'string' && u === 'data/landmarks-meta.json'
  ? Response.json(lmData) : readLocal(u);
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const scene = new Scene();
let quality = 1;
const lm = createLandmarkManager({ scene, nearScale: () => quality });
try {
  const batch = scene.getObjectByName('lm-far-batch');
  const camera = new PerspectiveCamera(55, 390/800, .1, 16000);
  for (const e of lm.entries) {
    const at = d => {
      camera.position.set(e.x, e.y + 2, e.z + d);
      camera.lookAt(e.x, e.y + e.h/2, e.z);
      lm.update(camera.position, camera);
      batch?.onBeforeRender();
      const index = lm.entries.filter(t => t.farMesh).indexOf(e);
      return !!batch?._indirectTexture.image.data.slice(0, batch._multiDrawCount).includes(index);
    };
    for (quality of [1, .6]) {
      const boundary = quality * e.nearRadius;
      assert.ok(at(3500) && !e.nearPromise && !e.nearGroup.visible, e.id + ' distant skyline');
      assert.ok(at(boundary - 1) && !e.nearGroup.visible, e.id + ' placeholder while loading');
      await e.nearPromise;
      assert.ok(!at(boundary - 1) && e.nearGroup.visible && e.nearGroup.children.length === (e.id === lct.id ? 3 : 2));
      assert.ok(at(boundary + 1) && !e.nearGroup.visible, e.id + ' fallback at departure');
      assert.ok(at(3500) && !e.nearLoaded);
      assert.ok(!at(25000), 'outside far radius');
    }
    const geometry = e.farMesh.geometry;
    geometry.computeBoundingBox();
    assert.ok(Math.abs(geometry.boundingBox.max.y - e.h) < .01);
    assert.ok(geometry.attributes.position.count / 3 <= 96);
  }
} finally {
  lm.dispose();
  restore();
}
console.log('[PASS] Busan skyline at both quality settings, including streaming and eviction');
