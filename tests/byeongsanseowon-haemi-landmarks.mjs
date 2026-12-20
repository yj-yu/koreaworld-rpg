import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';

const bytes = path => readFileSync('public/' + path);
const meta = JSON.parse(bytes('data/landmarks-meta.json')).meta;
const worldStatic = JSON.parse(bytes('data/world-static.json'));
const en = JSON.parse(bytes('i18n/en.json'));

async function checkHeritage({ id, name, enName, gu, h, parts=1, yOff=-1.5, maxTris, maxBytes }) {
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
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far && asset.coll.length === parts);
  assert.equal(asset.yOff, yOff, id);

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
  assert.equal(draws.length, 2, `${id}: expected 2 draw calls (panel + glow)`);
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, 1, `${id}: expected 1 emissive material`);

  let minY = Infinity, maxY = -Infinity;
  for (const node of model.nodes) {
    const a = model.accessors[model.meshes[node.mesh].primitives[0].attributes.POSITION];
    const yAt = y => (node.translation?.[1] || 0) + (node.scale?.[1] || 1) * y / (a.normalized ? 32767 : 1);
    minY = Math.min(minY, yAt(a.min[1]));
    maxY = Math.max(maxY, yAt(a.max[1]));
  }
  assert.ok(minY >= -0.05 && minY <= 0.1, `${id}: base should sit at Y=0 (got ${minY})`);
  assert.ok(Math.abs(maxY + (parts===1 ? 0 : yOff) - h) < 0.5, `${id}: model height mismatch (${maxY} vs ${h})`);
  return { id, triangles, bytes: glb.length, height: +maxY.toFixed(2) };
}

const mandaeru = await checkHeritage({
  id: 'andong-byeongsanseowon-mandaeru',
  name: '안동 병산서원 만대루',
  enName: 'Andong Byeongsanseowon Mandaeru Pavilion',
  gu: '경북 안동시',
  h: 8.4, parts: 25, yOff: -.8,
  maxTris: 2000,
  maxBytes: 80000
});
const pavilion = meta.find(e=>e.id===mandaeru.id);
const placement = worldStatic.heroLandmarks.find(e=>e.id===mandaeru.id);
assert.equal(placement.exclusionPoly.length,4);
assert.ok(Math.abs(pavilion.ry-.4916)<.001);
assert.ok(Math.abs(placement.lat-36.5404108)<.00001 && Math.abs(placement.lon-128.5527204)<.00001);
assert.equal(worldStatic.landmarkDemY[mandaeru.id],87.35);
const blocked = (x,z)=>pavilion.coll.some(([l,r,a,b])=>l<=x && x<=r && a<=z && z<=b);
for(let i=0;i<8;i++){
  const x = (i-3.5)*2.8;
  for(const z of [-2.45,0,2.45]) assert.ok(blocked(x,z),'stone plinth');
  if(i<7) for(let z=-2.5;z<3;z+=.25) assert.ok(!blocked(x+1.4,z),'open bay');
}
assert.ok(blocked(0,-4) && !blocked(2,-4),'stair width');
const jinnammun = await checkHeritage({
  id: 'seosan-haemieupseong-jinnammun',
  name: '서산 해미읍성 진남문',
  enName: 'Seosan Haemieupseong Jinnammun Gate',
  gu: '충남 서산시',
  h: 11.5,
  maxTris: 2000,
  maxBytes: 80000
});
console.log('[PASS] Gyeongbuk and Chungnam heritage landmarks (Byeongsanseowon Mandaeru, Haemieupseong Jinnammun)', mandaeru, jinnammun);
