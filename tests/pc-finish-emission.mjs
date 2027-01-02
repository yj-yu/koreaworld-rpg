// Validate the optional Blender outputs and their converted PC material metadata.
// node tests/pc-finish-emission.mjs [--folder out/pc] [--atlas path/to/Unreal]
import assert from 'node:assert/strict';
import { existsSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { createHash } from 'node:crypto';
import { getBounds } from '@gltf-transform/core';
import { readModel } from '../tools/pc/gltf.mjs';
import { lightsFor } from '../tools/pc/world/landmark-light.mjs';

const {values:{folder,atlas}}=parseArgs({options:{
  folder:{type:'string'},atlas:{type:'string'}
}});
const pack=atlas&&JSON.parse(readFileSync(join(atlas,'World.json')));
const lamp='models/seoul-stream-path-light-illustrative-aperture-hood',villa='models/villa-stair-entry';
const expected=new Map([['Warm diffuser',[1,.65,.29]],['Reeded stair glass',[.12,.09,.04]],['Canopy LED',[1,.78,.45]]]);
const near=(a,b)=>assert(a.length===3&&a.every((v,i)=>Math.abs(v-b[i])<1e-6));
const digest=b=>createHash('sha256').update(b).digest('hex');
const variants=JSON.parse(readFileSync(new URL('../tools/pc/variants.json',import.meta.url)));
// Clean CI and base-only installations have the original two GLBs. Verify
// their shared pivot and unlit fallback even when no desktop art was staged.
for(const [id,min,max] of [
  [lamp,[-.1,-.06,-.11],[.1,.84,.11]],
  [villa,[-1.77,-.4,-.2],[1.77,5.6,1.29]],
]) {
  const b=readFileSync(new URL('../public/'+id+'.glb',import.meta.url));
  for(const tier of Object.values(variants[id])) assert.equal(digest(b),tier.baseSha256);
  const doc=(await readModel(b,id)).getRoot();
  const bounds=getBounds(doc.listScenes()[0]);
  near(bounds.min,min);
  near(bounds.max,max);
  assert.equal(doc.listMeshes().length,1);
  assert.equal(doc.listAnimations().length,0);
  assert.equal(lightsFor(doc.listNodes()).size,0);
  for(const node of doc.listNodes().filter(n=>n.getMesh()))
    assert.deepEqual(node.getWorldMatrix(),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
}
console.log('Verified both base models, pivots, bounds and original materials.');
for(const [id,tier] of [[lamp,'detail'],[villa,'detail'],[villa,'ultra']]) {
  const path=join(folder??'out/pc',tier,id+'.glb');
  if(folder===undefined&&atlas===undefined&&!existsSync(path)) {
    console.log('Optional art absent for',id,tier,'using the checked base.');
    continue;
  }
  const b=readFileSync(path);
  const model=(await readModel(b,id)).getRoot();
  const meshes=model.listNodes().filter(node=>node.getMesh());
  const lights=lightsFor(meshes);
  const lit=id===lamp?['Warm diffuser']:['Reeded stair glass','Canopy LED'];
  const parts=meshes.flatMap(node=>node.getMesh().listPrimitives());
  const cooked=pack?.groups.find(g=>g.id===id)?.variants.find(v=>v.tier===tier);
  if(pack) {
    assert.equal(cooked?.sourceHash,digest(b));
    assert.equal(cooked.parts.length,parts.length);
  }
  const hits=[];
  for(const [i,p] of parts.entries()) {
    const m=p.getMaterial(),name=m.getName(),rgb=expected.get(name)??[0,0,0];
    const strength=m.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength()??1;
    near(m.getEmissiveFactor().map(c=>c*strength),rgb);
    if(lit.includes(name)) {
      assert(p.getIndices().getCount()>0);
      const {lampTint,lampPower}=lights.get(m);
      near(lampTint.map(c=>c*lampPower),rgb);
      hits.push(name);
    } else assert(!lights.has(m),name);
    if(pack) near(cooked.parts[i].emission,rgb);
  }
  assert.deepEqual(hits,lit);
  console.log(id,tier,lit.join(', '),pack?'GLB and Unreal':'GLB');
}
