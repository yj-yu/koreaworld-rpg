import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

async function checkHeritage({ id, name, enName, gu, h, maxTris, maxBytes }) {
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
  const tower=id==='gyeongju-bunhwangsa-pagoda';
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far);
  assert.equal(asset.yOff,0);
  assert.equal(asset.coll.length,tower?5:21);
  assert.equal(asset.plat.length,tower?1:19);
  const blocked=(x,z)=>asset.coll.some(([a,b,c,d])=>x>=a&&x<=b&&z>=c&&z<=d);
  if(tower){
    assert.ok(blocked(0,0)&&!blocked(0,4.6));
    for(const x of [-5.36,5.36])for(const z of [-5.36,5.36])assert.ok(blocked(x,z));
    assert.equal(asset.plat[0].h,.615);
  }else{
    for(const x of [-.9,0,.9])for(let z=-11;z<4.9;z+=.1)assert.ok(!blocked(x,z));
    assert.ok(blocked(7.24,4.38)&&blocked(0,5.13));
    for(let i=0;i<18;i++){
      const {pts,h}=asset.plat[i+1],z=-5.66-.264*i;
      assert.ok(pts[0][1]<z&&pts[2][1]>z&&Math.abs(h-(18-i)*3.27/18)<.0001);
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
  assert.equal(draws.length,tower?1:2);
  assert.ok(model.images.some(t=>t.name==='Stone grain'));
  if(!tower)assert.ok(model.images.some(t=>t.name==='Tile courses'));
  assert.ok(model.materials.some(m=>m.extras?.receiveShadow&&m.emissiveTexture));
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes.filter(n=>n.mesh!=null)) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(minY >= -1.9 && minY <= -1.5, `${id}: foundation should extend below grade (got ${minY})`);
  assert.ok(Math.abs(maxY - h) < 0.5, `${id}: model height mismatch (${maxY} vs ${h})`);
  return { id, triangles, bytes: glb.length, height: +maxY.toFixed(2) };
}

const bunhwangsa = await checkHeritage({
  id: 'gyeongju-bunhwangsa-pagoda',
  name: '경주 분황사 모전석탑',
  enName: 'Gyeongju Bunhwangsa Stone Brick Pagoda',
  gu: '경북 경주시',
  h: 9.3,
  maxTris: 23000,
  maxBytes: 820*1024
});
const wolji = await checkHeritage({
  id: 'gyeongju-donggung-wolji',
  name: '경주 동궁과 월지 임해전',
  enName: 'Gyeongju Donggung Palace and Wolji Pond (Imhaejeon)',
  gu: '경북 경주시',
  h: 11.5,
  maxTris: 22500,
  maxBytes: 1280*1024
});
console.log('[PASS] Gyeongju heritage landmarks (Bunhwangsa Pagoda, Donggung and Wolji Imhaejeon)', bunhwangsa, wolji);
