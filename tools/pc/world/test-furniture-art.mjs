// Sample the source models, both seasons, the board at the Busan walk
// camera, and a street with no placeholders. --all checks every street.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { readModel } from '../gltf.mjs';
import { encodeMesh } from '../ue-mesh.mjs';
import { landmarks } from './landmarks.mjs';
import { lightsFor } from './landmark-light.mjs';
import { furnitureDetail } from './furniture-art.mjs';

const read=id=>readFileSync(new URL('../../../public/'+id+'.glb',import.meta.url));
const all=process.argv.includes('--all'),names=['seomyeon','insadong','myeongdong','seongsu','dongseongno'];
const streets=landmarks.filter(row=>row.asset.endsWith('-street') && (all || names.some(n=>row.id===n+'-street')));
const summer={k:'summer'},winter={k:'bare'},previous=globalThis.fetch;
const onScreen=list=>list.filter(item=>Math.hypot(item.x-183750.13,item.z-267523.79)<2);
let sites=0,plants=0,boards=0,cafes=0,bytes=0;

function inspect(doc) {
  const nodes=[],source=[],extra=[];
  doc.getRoot().listScenes()[0].traverse(n=>nodes.push(n));
  const lights=lightsFor(nodes);
  for(const node of nodes) for(const prim of node.getMesh()?.listPrimitives()??[]) {
    const data=encodeMesh(node,prim,true,null,true),mat=prim.getMaterial();
    if(node.getName()==='Street furniture') extra.push(data);
    else source.push({name:mat.getName(),data,lamp:lights.get(mat)});
  }
  return {source,extra};
}
function triangles(data) { return data.readUInt32LE(8)/3; }
function total(list) { return list.reduce((n,p)=>n+triangles(p.data),0); }
function checkSection(data) {
  const nv=data.readUInt32LE(4),first=16+56*nv;
  assert.equal(data.length,first+12*triangles(data));
  for(let i=first;i<data.length;i+=4) assert.ok(data.readUInt32LE(i)<nv);
  for(let i=16;i<first;i+=56) {
    const len=Math.hypot(...[12,16,20].map(k=>data.readFloatLE(i+k)));
    assert.ok(Math.abs(len-1)<1e-4,'unit normals');
    for(let j=40;j<56;j+=4) {
      const c=data.readFloatLE(i+j);
      assert.ok(c>=0 && c<=1);
    }
  }
}
for(const row of streets) {
  const id=row.asset,source=read(id);
  const before=inspect(await readModel(source,id)),made=await furnitureDetail(id,source,row,summer);
  assert.equal(globalThis.fetch,previous,'offline map scope ends');
  if(row.id==='myeongdong-street') assert.equal(made,undefined);
  if(!made) continue;
  sites++;
  const {entry,glb,removed,added,items}=made;
  assert.equal(entry.sha256,createHash('sha256').update(source).update(glb).digest('hex'));
  assert.equal(entry.license,'CC-BY-SA-4.0');
  assert.ok(made.replacement && removed>0 && added>0);
  const after=inspect(await readModel(glb,id));
  assert.equal(after.extra.length,1,'one new section per street');
  assert.equal(total(before.source)-total(after.source),removed);
  assert.equal(triangles(after.extra[0]),added);
  assert.deepEqual(after.source.filter(s=>s.lamp),before.source.filter(s=>s.lamp),'untouched lamp geometry and light');
  for(const {name,data} of after.source) {
    const original=before.source.find(p=>p.name===name).data;
    const v=16+56*original.readUInt32LE(4);
    assert.deepEqual(data.subarray(16,v),original.subarray(16,v),'original vertices and paint');
    let j=v;
    for(let i=v;i<data.length;i+=12) {
      while(j<original.length && !original.subarray(j,j+12).equals(data.subarray(i,i+12))) j+=12;
      assert.ok(j<original.length,'survivors keep their exact triangle and winding');
      j+=12;
    }
  }
  checkSection(after.extra[0]);
  bytes+=after.extra[0].length;
  plants+=items.filter(q=>q.key[0]==='p').length;
  boards+=items.filter(q=>q.key[0]==='s').length;
  cafes+=items.filter(q=>q.key[0]==='t').length;
  for(const item of items) assert.ok([item.x,item.y,item.z,item.s,item.yaw,...item.c].every(Number.isFinite));
  if(row.id!=='seomyeon-street') continue;
  assert.deepEqual(onScreen(items).map(q=>q.key),['p1','slate'],'Busan: conifer and no unverified word');
  assert.ok(items.some(q=>q.key==='s0') && items.some(q=>q.key==='s1'),'local shop categories');
  assert.equal(items.filter(q=>q.key[0]==='p').length,191);
  const cold=await furnitureDetail(id,source,row,winter);
  assert.deepEqual(cold.items.map(v=>[v.x,v.y,v.z,v.s,v.yaw]),items.map(v=>[v.x,v.y,v.z,v.s,v.yaw]));
  assert.ok(cold.items.some(v=>v.key==='p3b') && cold.items.some(v=>v.key==='t2'));
  assert.notEqual(cold.entry.sha256,entry.sha256);
  checkSection(inspect(await readModel(cold.glb,id)).extra[0]);
  assert.equal(await furnitureDetail(id,source,{...row,asset:'other'},summer),undefined);
  assert.equal(await furnitureDetail(id,source,{...row,scale:2},summer),undefined);
  assert.equal((await furnitureDetail(id,source,row,summer)).entry.sha256,entry.sha256);
  assert.deepEqual(source,read(id),'the original GLB is the fallback');
}
assert.ok(sites>=4 && plants>0 && boards>0 && cafes>0);
if(all) assert.deepEqual([sites,plants,boards],[18,1778,1760]);
console.log('Street furniture checks passed',{sites,plants,boards,cafes,bytes});
