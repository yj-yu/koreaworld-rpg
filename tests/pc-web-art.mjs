// CI needs only the working tree. --installed also checks the local
// catalogue, including upgrades which now ship in the shared base.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { Document, NodeIO } from '@gltf-transform/core';
import { inspect, resolveAsset } from '../tools/pc/catalog.mjs';
import { sourceSites, verifyUpgrade, installUpgrade } from '../tools/pc/import-landmark-art.mjs';

const {values:{installed,pack}}=parseArgs({options:{installed:{type:'boolean'},pack:{type:'string'}}});
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const sites=sourceSites(p=>read('public/'+p));
const rules=Object.entries(JSON.parse(read('tools/pc/variants.json'))).filter(([,v])=>v.detail?.webCommit);
assert.ok(rules.length);
const world=pack && JSON.parse(readFileSync(join(pack,'Unreal/World.json')));
const catalog=installed && JSON.parse(read('out/pc/catalog.json'));
let triangles=0;
for (const [id,{detail:rule}] of rules) {
  const entry=sites.get(id);
  assert.equal(entry.row.asset,id);
  assert.match(rule.webCommit,/^[0-9a-f]{40}$/);
  assert.match(rule.webSha256,/^[0-9a-f]{64}$/);
  const base=read('public/'+id+'.glb');
  assert.equal(sha(base),rule.baseSha256);
  const shipped=rule.baseSha256===rule.webSha256;
  if (shipped) {
    assert.equal(sha(base),rule.webSha256);
    const model=await inspect(base,id);
    assert(model.triangles>0);
    triangles+=model.triangles;
    if (installed) {
      const asset=catalog.assets[id];
      assert.equal(asset.base.sha256,rule.webSha256);
      assert.notEqual(asset.detail?.sha256,rule.webSha256,'duplicate detail tier');
      const selected=resolveAsset(asset,'ultra',file=>{
        if(file===asset.base.file)return base;
        throw Object.assign(Error('removed'),{code:'ENOENT'});
      });
      assert.equal(selected.tier,'base');
      assert.deepEqual(selected.bytes,base);
    }
  } else if (installed) {
    const asset=catalog.assets[id], detail=read('out/pc/detail/'+id+'.glb');
    const {after}=await verifyUpgrade(id,rule,entry,entry,base,detail);
    triangles+=after;
    assert.equal(resolveAsset(asset,'ultra').tier,'detail');
    for (const missing of [null,Buffer.from('partial')]) {
      const use=resolveAsset(asset,'ultra',path=>{
        if (path===asset.base.file) return base;
        if (!missing) throw Object.assign(Error('removed'),{code:'ENOENT'});
        return missing;
      });
      assert.equal(use.tier,'base');
      assert.equal(sha(use.bytes),rule.baseSha256);
    }
  }
  if (world) {
    const variants=world.groups.find(g=>g.id===id).variants;
    assert.deepEqual(variants.map(v=>[v.tier,v.sourceHash]),shipped ?
      [['base',rule.webSha256]] : [['detail',rule.webSha256],['base',rule.baseSha256]]);
    assert.deepEqual(world.landmarks.filter(r=>r.asset===id),[JSON.parse(JSON.stringify(entry.row))]);
    for (const variant of variants) for (const part of variant.parts)
      assert.equal(sha(readFileSync(join(pack,'Unreal/Meshes',part.name+'.kwm'))),part.hash);
  }
}

async function triangle(steps,delta=0) {
  const d=new Document(),buf=d.createBuffer();
  const attribute=(type,array)=>d.createAccessor().setBuffer(buf).setType(type).setArray(array);
  const p=d.createPrimitive()
    .setAttribute('POSITION',attribute('VEC3',new Float32Array([0,0,0,1+delta,0,0,0,1,0,1,1,0])))
    .setIndices(attribute('SCALAR',new Uint16Array(steps===1?[0,1,2]:[0,1,2,2,1,3])));
  d.createScene().addChild(d.createNode().setMesh(d.createMesh().addPrimitive(p)));
  return Buffer.from(await new NodeIO().writeBinary(d));
}
const id=rules[0][0],a=sites.get(id),b=structuredClone(a);
const base=await triangle(1),detail=await triangle(2),bad=await triangle(2,.003);
const rule={baseSha256:sha(base),webSha256:sha(detail)};
assert.equal((await inspect(detail,id)).triangles,2);
assert.deepEqual(await verifyUpgrade(id,rule,a,b,base,detail),{before:1,after:2});
await assert.rejects(verifyUpgrade(id,rule,a,b,base,bad),/changed art/);
await assert.rejects(verifyUpgrade(id,{...rule,webSha256:sha(bad)},a,b,base,bad),/geometry/);
for (const change of [
  c=>c.row.y+=.01,c=>c.row.groundOffset=[.02,1],c=>c.site.viewWalls=[[1,1,1]],
  c=>c.site.coll=[[0,0,2]],c=>c.row.light.ramp[2]+=.1
]) {
  const altered=structuredClone(b);
  change(altered);
  await assert.rejects(verifyUpgrade(id,rule,a,altered,base,detail),/site/);
}
const temp=mkdtempSync(join(tmpdir(),'koop-optional-'));
try {
  const p=join(temp,'detail',id+'.glb');
  assert.equal(installUpgrade(p,detail,true),true);
  assert.equal(installUpgrade(p,detail),true);
  assert.equal(installUpgrade(p,detail),false);
  assert.throws(()=>installUpgrade(p,base),/Preserving/);
  assert.deepEqual(readFileSync(p),detail);
} finally {
  rmSync(temp,{recursive:true,force:true});
}
console.log('[PASS] Web landmark reuse, original placement, PC ownership and fallback',
  {rules:rules.length,triangles,staged:!!world});
