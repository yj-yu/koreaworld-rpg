// Manual close-up geometry check, independent of an Unreal installation.
// Run from the repository root with node apps/unreal/BuildTools/yards.mjs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { encodeMesh } from '../../../tools/pc/ue-mesh.mjs';
import { yardModel } from '../../../tools/pc/world/landmark-yards.mjs';
import { addYardFinish,yardRecipe } from '../../../tools/pc/world/yard-finish.mjs';
import { installYards } from '../../../tools/pc/world/yard-live.mjs';

// The park rebuilds its paths asynchronously when terrain settles.
// It must be safe to sample before, during and after that replacement.
{
  installYards();
  const live=new Map(), park={};
  const sample=()=>globalThis.__koopYards({places:{live}});
  assert.equal(sample(),undefined);
  live.set('forest-park',{part:park});
  park.B={still:{visible:true},mats:[{i:0,on:true},{i:7,on:false},{i:15}]};
  assert.equal(sample(),undefined);
  const offset={y:.375};
  park.mat={water:{map:{offset}}};
  assert.deepEqual(sample(),{mats:0x8001,flow:.375,poses:undefined});
  park.B.mats[1].on=true;
  assert.equal(sample().mats,0x8081);
  park.B.still.visible=false;
  assert.equal(sample(),undefined);
  park.B.still.visible=true;
  offset.y=NaN;
  assert.equal(sample(),undefined);
  delete globalThis.__koopYards;
}

function verify(position,normal,indices) {
  // Count the faces, including the steep returns under each course.
  // Every face must have area and face its own shading normals.
  let count=0;
  for (let j=0;j<indices.length;j+=3) {
    const a=3*indices[j],b=3*indices[j+1],c=3*indices[j+2];
    const x=position[b]-position[a],y=position[b+1]-position[a+1],z=position[b+2]-position[a+2];
    const s=position[c]-position[a],t=position[c+1]-position[a+1],u=position[c+2]-position[a+2];
    const X=y*u-z*t,Y=z*s-x*u,Z=x*t-y*s;
    const dot=i=>X*normal[i]+Y*normal[i+1]+Z*normal[i+2];
    if (!(X*X+Y*Y+Z*Z>1e-20 && dot(a)+dot(b)+dot(c)>0))
      throw Error('Invalid winding on face '+count);
    count++;
  }
  return count;
}

for (const id of ['hyochang-park','bongeunsa-yard']) {
  const {glb,entry}=await yardModel(id,false);
  const base={tier:'base',sourceHash:entry.sha256,parts:[{name:'source'}],...entry};
  const recipe=yardRecipe(id,base);
  const fail=()=>assert.fail('Should not need another build');
  const authored={tier:'detail',package:'/Game/KOOP/Art/Detail'},ultra={tier:'ultra'};
  const tiers=[ultra,authored,base];
  await addYardFinish(id,glb,tiers,fail,{get:fail});
  assert.deepEqual(tiers,[ultra,authored,base]);
  const variants=[ultra,base];
  const parts=async(asset,tier,record,category,input,doc)=>{
    assert.equal(asset,'models/procedural/'+id);
    assert.equal(tier,'detail');
    assert.equal(category,'prop');
    assert.equal(record.sha256,recipe.sha256);
    const parts=doc.getRoot().listNodes().map(node=>{
      const p=node.getMesh().listPrimitives()[0];
      const count=verify(p.getAttribute('POSITION').getArray(),p.getAttribute('NORMAL').getArray(),
        p.getIndices().getArray());
      const bytes=encodeMesh(node,p);
      assert.equal(bytes.readUInt32LE(8),count*3);
      return {sourceNode:node.getName(),indices:count*3,hash:createHash('sha256').update(bytes).digest('hex')};
    });
    return {tier,sourceHash:record.sha256,parts};
  };
  const reused=await addYardFinish(id,glb,variants,parts,{get:()=>undefined});
  assert.equal(reused,base.parts);
  const detail=variants[1],extra=detail.parts.slice(base.parts.length);
  assert.equal(variants[0],ultra);
  assert.equal(variants[2],base);
  assert.equal(detail.baseHash,base.sourceHash);
  assert.notEqual(recipe.sha256,yardRecipe(id,{...base,sourceHash:'1'.repeat(64)}).sha256);
  assert.deepEqual(detail.parts.slice(0,base.parts.length),base.parts);
  const temple=id==='bongeunsa-yard';
  assert.deepEqual(extra.map(p=>p.sourceNode),temple ? ['yard-ceramics','yard-timber','yard-bronze'] :
    ['yard-ceramics','yard-forged','yard-timber']);
  const count=detail.yardFinish;
  assert.equal(extra.reduce((n,p)=>n+p.indices,0),count.triangles*3);
  assert.ok(count.caps>0 && count.courses>count.caps && count.rafters>0);
  assert.equal(count.crowns,3,'One continuous ridge per roof');
  assert.equal(count.hips,4*count.crowns);
  assert.equal(count.rakes,count.hips);
  assert.ok(count.covers>count.crowns*50);
  if (temple) {
    assert.equal(count.handles+count.studs+count.ends,0);
    assert.equal(count.bosses,4);
    assert.ok(extra.at(-1).indices<=3*70000);
  } else assert.ok(count.handles>0 && count.handles*28===count.studs && count.ends%14===0);
  assert.equal(await addYardFinish(id,glb,[base],fail,{get:()=>detail}),detail.parts);
  console.log('[PASS] Original place, overlay, winding and tier precedence',id,count);
}
