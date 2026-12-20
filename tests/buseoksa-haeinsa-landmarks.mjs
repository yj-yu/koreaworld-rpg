import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';

import { terracePads } from '../src/korea-stream.js';
import { sampleTri } from '../src/streamer.js';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

async function checkHeritage({ id, name, enName, gu, h, maxTris, maxBytes }) {
  const complex = id === 'hapcheon-haeinsa-janggyeong';
  const heroes = worldStatic.heroLandmarks.filter(e => e.id === id);
  assert.equal(heroes.length, 1, `${id}: expected single heroLandmarks entry`);
  const [hero] = heroes;
  assert.equal(hero.name, name);
  assert.equal(hero.gu, gu);
  assert.equal(en[name], enName);
  assert.ok(en[gu], `${id}: missing English translation for ${gu}`);
  assert.equal(hero.kr, 1, `${id}: expected kr=1`);
  assert.equal(hero.est, 1, `${id}: expected est=1`);
  assert.ok(Math.abs(hero.h - h) < 0.5, `${id}: height mismatch`);
  assert.ok(typeof worldStatic.landmarkDemY[id] === 'number', `${id}: missing landmarkDemY`);

  const entries = meta.filter(e => e.id === id);
  assert.equal(entries.length, 1, `${id}: expected single landmarks-meta entry`);
  const [asset] = entries;
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === (complex ? 7 : 1));
  assert.equal(asset.yOff, 0);
  if (complex) {
    assert.ok(asset.ry < -.9 && asset.ry > -1.1);
    assert.equal(hero.exclusionOutline.length, 4);
    assert.equal(asset.plat.length, 93);
    // Clear axial route through the two portals, with a solid north hall.
    const blockers = z => asset.coll.filter(([l,r,a,b]) => l < 0 && r > 0 && a < z && b > z);
    assert.equal(blockers(20.33).length, 0);
    assert.equal(blockers(12).length, 0);
    assert.equal(blockers(-12).length, 1);
    const stairs = asset.plat.slice(-50);
    for(let i=0;i<stairs.length;i++) assert.ok(Math.abs(stairs[i].h-(.964-(i+1)*.2))<.001);
  } else {
    const {pads}=JSON.parse(bytes('data/korea-atlas.json')).cfg;
    const {kx,kz,lat,lon}=JSON.parse(bytes('chunks/manifest.json')).origin;
    const x=(hero.lon-lon)*kx,z=(lat-hero.lat)*kz;
    const lantern=worldStatic.heroLandmarks.find(e=>e.id==='yeongju-buseoksa-stone-lantern');
    const c=Math.cos(asset.ry),s=Math.sin(asset.ry);
    const dx=(lantern.lon-hero.lon)*kx,dz=(hero.lat-lantern.lat)*kz;
    assert.ok(Math.abs(dx*c-dz*s)<.1 && Math.abs(dx*s+dz*c-17.06)<.1,'lantern on front axis');
    const n=105,heights=new Float32Array(n*n),cover=new Uint8Array(n*n);
    for(let i=0;i<n*n;i++)heights[i]=493.38+(i%105-86)*1.6+(100-Math.floor(i/n))*3;
    terracePads(150,62,heights,cover,cover,pads);
    const ground=(u,v)=>sampleTri(heights,n,n,149980,61980,10,x+u,z+v,cover);
    assert.ok(Math.abs(ground(0,0)-worldStatic.landmarkDemY[id])<.01);
    assert.equal(asset.plat.length,18);
    for(const [i,{pts,h}] of asset.plat.slice(3).entries()){
      assert.ok(Math.abs(h-(1.025-i%5*.2))<.001);
      for(const [u,v] of pts)assert.ok(ground(u,v)<ground(0,0)+h,'unobstructed stair');
    }
  }

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.deepEqual(manifest.files, [asset.glb]);

  const glb = bytes(asset.glb);
  const report = await validateBytes(glb);
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings`);

  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, 3, `${id}: draw calls`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 2, `${id}: emissive materials`);

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(complex ? minY === -11 : minY === -3, `${id}: wrong foundation (got ${minY})`);
  assert.ok(Math.abs(maxY - h) < 0.5, `${id}: model height mismatch (${maxY} vs ${h})`);
  return { id, triangles, bytes: glb.length, height: +maxY.toFixed(2) };
}

const buseoksa = await checkHeritage({
  id: 'yeongju-buseoksa-muryangsujeon',
  name: '영주 부석사 무량수전',
  enName: 'Yeongju Buseoksa Muryangsujeon Hall',
  gu: '경북 영주시',
  h: 11.5,
  maxTris: 15000,
  maxBytes: 1280 * 1024
});
const haeinsa = await checkHeritage({
  id: 'hapcheon-haeinsa-janggyeong',
  name: '합천 해인사 장경판전',
  enName: 'Hapcheon Haeinsa Janggyeong Panjeon',
  gu: '경남 합천군',
  h: 14.79,
  maxTris: 20000,
  maxBytes: 1536 * 1024
});
console.log('[PASS] Yeongju and Hapcheon heritage landmarks (Buseoksa Muryangsujeon, Haeinsa Janggyeong Panjeon)', buseoksa, haeinsa);
