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
  assert.ok(asset.approxFacade && asset.approxDims && !asset.far);
  const gate=id==='gongju-gongsanseong-geumseoru';
  assert.equal(asset.yOff, 0);
  const blocked=(x,z)=>asset.coll.some(([l,r,a,b])=>l<=x && r>=x && a<=z && b>=z);
  if(gate){
    // The mapped path crosses the wall through the opening 8 m north of the pavilion.
    for(const [dx,dz] of [[-2,-9.5],[3.6,-7.05],[6.9,-5.6]]){
      const u=dx*Math.cos(asset.ry)-dz*Math.sin(asset.ry);
      const v=dx*Math.sin(asset.ry)+dz*Math.cos(asset.ry);
      assert.ok(!blocked(u,v) && !blocked(u+.85,v) && !blocked(u-.85,v));
    }
    for(const x of [-16,-5,0,5,16])assert.ok(blocked(x,0));
  }else{
    assert.ok(blocked(0,0));
    for(const k of [-1,1]){
      assert.ok(blocked(3*k,3) && blocked(3*k,-3));
      for(let v=.6;v<=8;v+=.1)assert.ok(!blocked(0,k*v) && !blocked(k*v,0));
    }
    assert.equal(asset.plat.length,25);
    // Check all four approaches in rotated platform coordinates.
    for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
      for(let i=0;i<=6;i++){
        const d=5.95+i*.34,x=Math.sin(asset.ry+a)*d,z=Math.cos(asset.ry+a)*d;
        const step=asset.plat.find(({pts})=>pts.every(([u,v],j)=>{
          const [r,t]=pts[(j+1)%4];
          return (r-u)*(z-v)-(t-v)*(x-u)>=0;
        }));
        assert.ok(step && Math.abs(step.h-(1.26-i*.18))<1e-4,id+' stair '+i);
      }
    }
  }

  const manifest = JSON.parse(readFileSync(`contributions/assets/${id}.json`, 'utf8'));
  assert.equal(manifest.id, id);
  assert.deepEqual(manifest.origin,[hero.lon,hero.lat]);
  assert.equal(manifest.license, 'CC-BY-SA-4.0');
  assert.ok(manifest.files.includes(asset.glb), `${id}: manifest missing glb path`);

  const glb = bytes(asset.glb);
  const report = await validateBytes(glb);
  assert.equal(report.issues.numErrors, 0, `${id}: gltf-validator errors`);
  assert.equal(report.issues.numWarnings, 0, `${id}: gltf-validator warnings`);

  const model = JSON.parse(glb.toString('utf8', 20, 20 + glb.readUInt32LE(12)));
  const draws = model.meshes.flatMap(m => m.primitives);
  const triangles = draws.reduce((sum, p) => sum + model.accessors[p.indices].count / 3, 0);
  assert.equal(draws.length, gate ? 3 : 1);
  assert.ok(model.images.some(t=>t.name==='Stone grain'));
  assert.ok(model.materials.some(m=>m.extras?.receiveShadow && m.emissiveTexture));
  const tops=model.nodes.filter(n=>n.mesh!=null).flatMap(n=>model.meshes[n.mesh].primitives.map(p=>{
    const pos=model.accessors[p.attributes.POSITION];
    return (n.translation?.[1]??0)+(n.scale?.[1]??1)*pos.max[1];
  }));
  assert.ok(Math.abs(Math.max(...tops)-h)<.06, id+' model height');
  assert.ok(triangles <= maxTris && glb.length <= maxBytes, `${id}: budget exceeded (${triangles} tris, ${glb.length} bytes)`);
  assert.equal(model.materials.filter(m => m.emissiveFactor?.some(v => v > 0)).length, gate ? 2 : 1);
  return { id, triangles, bytes: glb.length };
}

const mireuksa = await checkHeritage({
  id: 'iksan-mireuksa-pagoda', name: '익산 미륵사지 석탑', enName: 'Iksan Mireuksa Temple Site Stone Pagoda',
  gu: '전북 익산시', h: 14.5, maxTris: 11000, maxBytes: 1152*1024
});
const east=await checkHeritage({
  id: 'iksan-mireuksa-east-pagoda', name: '익산 미륵사지 동원 구층석탑', enName: 'Nine-story East Pagoda at Mireuksa Temple Site, Iksan',
  gu: '전북 익산시', h: 27.8, maxTris: 13000, maxBytes: 1408*1024
});
const geumseoru = await checkHeritage({
  id: 'gongju-gongsanseong-geumseoru', name: '공주 공산성 금서루', enName: 'Gongju Gongsanseong Fortress Geumseoru Gate',
  gu: '충남 공주시', h: 12.05, maxTris: 18000, maxBytes: 1536*1024
});
console.log('[PASS] Baekje UNESCO heritage landmarks (Iksan Mireuksa Pagodas, Gongju Gongsanseong Geumseoru)', mireuksa, east, geumseoru);
