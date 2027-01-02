// Compare the original browser mesh and the optional UE panel finish
// corner by corner. An untagged triangle never receives a different room.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {join} from 'node:path';
import {readModel} from '../tools/pc/gltf.mjs';
import {encodeMesh} from '../tools/pc/ue-mesh.mjs';
import {readInput} from '../tools/pc/editor-input.mjs';
import {surfaceCoordinates} from '../tools/pc/ue-textures.mjs';
import {civicDetail,fittedFront} from '../tools/pc/world/civic-fronts.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const flag=process.argv.indexOf('--atlas'),root=flag>0?process.argv[flag+1]:null;
const manifest=root?JSON.parse(readFileSync(join(root,'World.json'))):null;
const library=manifest?.libraryKey??'c'.repeat(24);
const records=manifest?.groups.filter(g=>g.variants.some(v=>v.parts.some(p=>p.material==='prop'&&p.libraryKey)));
const names=records?.map(g=>g.id.slice(14))??['sejong-presidential-archives','cheongju-national-museum',
  'gwangju-yangdong-market','station-ktx-osong','terminal-cheongju'];
const totals={};
// Original GLB colour bytes, distinct from the display RGB in the generator.
const atlases={
  'sejong-presidential-archives':{kind:6,uv:[4,4],sizes:[undefined,[32,32],undefined],faces:{'115,101,79':36}},
  'terminal-cheongju':{kind:1,uv:[8,32],sizes:[[256,256],[256,256],[256,256]],faces:{'17,32,45':461,'53,70,76':7}},
};
function corners(bytes) {
  const n=bytes.readUInt32LE(4),m=bytes.readUInt32LE(8);
  assert.equal(bytes.length,16+n*56+m*4);
  const first=16+n*56;
  return {n,m,at:i=>16+bytes.readUInt32LE(first+i*4)*56};
}
function audit(before,after,stats,source) {
  const a=corners(before),b=corners(after);
  assert.equal(a.m,b.m);
  const seen={},faces={};
  for(let j=0;j<a.m;j+=3) {
    let category=-1;
    for(let i=j;i<j+3;i++) {
      const old=a.at(i),k=b.at(i);
      assert(old>=16 && old<16+a.n*56 && k>=16 && k<16+b.n*56);
      assert(before.subarray(old,old+32).equals(after.subarray(k,k+32)),'position, normal or light strip');
      assert(before.subarray(old+40,old+56).equals(after.subarray(k+40,k+56)),'paint or opacity');
      const tag=after.readFloatLE(k+32),v=after.readFloatLE(k+36),kind=Math.floor(tag);
      if(i===j)category=kind;
      assert.equal(kind,category);
      assert(kind>=0 && kind<=6);
      if(kind===0)assert(before.subarray(old,old+56).equals(after.subarray(k,k+56)));
      else {
        assert([.125,.875].includes(tag-kind) && (v===0 || v===1));
        if(source) {
          assert.equal(kind,source.kind);
          assert.deepEqual([24,28].map(d=>Math.round(255*before.readFloatLE(old+d))),source.uv);
          const key=[40,44,48].map(d=>Math.round(255*before.readFloatLE(old+d))).join(',');
          assert(Object.hasOwn(source.faces,key));
          faces[key]=(faces[key]??0)+1;
        }
      }
    }
    if(category)seen[category]=(seen[category]??0)+.5;
  }
  assert.deepEqual(seen,stats);
  if(source)assert.deepEqual(faces,Object.fromEntries(Object.entries(source.faces).map(([k,n])=>[k,n*6])));
}
for(const name of names) {
  const id='models/heroes/'+name,source=readFileSync(new URL('../public/'+id+'.glb',import.meta.url));
  const doc=await readModel(source,id),parts=[],store=new Map();
  const save=(p,b)=>{p.hash=sha(b);store.set(p.hash,b);},read=p=>store.get(p.hash);
  for(const node of doc.getRoot().listNodes()) {
    for(const prim of node.getMesh()?.listPrimitives()??[]) {
      const coords=surfaceCoordinates(prim),bytes=encodeMesh(node,prim,!!coords,coords);
      const maps=Object.fromEntries(Object.entries(coords?.bindings??{}).map(([slot,uv])=>[slot,{uv}]));
      const part={material:'prop',maps,sourceNode:node.getName(),vertices:bytes.readUInt32LE(4)};
      if(atlases[name] && part.sourceNode===name+'_panel'){
        const mat=prim.getMaterial();
        const sizes=[mat.getBaseColorTexture(),mat.getEmissiveTexture(),mat.getMetallicRoughnessTexture()].map(t=>t?.getSize());
        assert.deepEqual(sizes,atlases[name].sizes);
      }
      save(part,bytes);parts.push(part);
    }
  }
  const base={tier:'base',sourceHash:sha(source),parts},original=structuredClone(base);
  assert(!civicDetail(id,base,null,read,save));
  assert(!civicDetail('models/heroes/other',base,library,read,save));
  const detail=civicDetail(id,base,library,read,save);
  assert(detail,name);
  assert.equal(detail.tier,'detail');
  assert.equal(detail.parts.length,parts.length);
  assert.notEqual(detail.sourceHash,base.sourceHash);
  assert.deepEqual(civicDetail(id,base,library,read,save),detail);
  assert(!civicDetail(id,detail,library,read,save));
  assert.deepEqual(original,base);
  for(const [i,p] of parts.entries()) {
    const bytes=read(p),other=detail.parts[i];
    assert.equal(sha(bytes),p.hash);
    assert(!fittedFront(name,{...p,sourceNode:name+'_sign'},bytes));
    assert(!fittedFront(name,{...p,maps:{albedo:{uv:0}}},bytes));
    assert(!fittedFront(name,{...p,alpha:'Blend'},bytes));
    if(!other.libraryKey) {assert.deepEqual(p,other);continue;}
    const decorated=fittedFront(name,p,bytes);
    assert.equal(other.libraryKey,library);
    assert.deepEqual(other.maps,p.maps);
    audit(bytes,read(other),decorated.counts,atlases[name]);
    if(atlases[name]) {
      // The same quads on a different swatch, with neutral paint or
      // with the light in UV1 must all keep the original material.
      for(const off of [24,28,40]) {
        const altered=Buffer.from(bytes);
        for(let v=0;v<p.vertices;v++)altered.writeFloatLE(0,16+56*v+off);
        assert(!fittedFront(name,p,altered));
      }
      assert(!fittedFront(name,{...p,maps:{...p.maps,glow:{uv:1}}},bytes));
    }
    for(const [k,c] of Object.entries(decorated.counts)) totals[k]=(totals[k]??0)+c;
    if(name==='gwangju-yangdong-market' && p.sourceNode.endsWith('_panel')){
      assert.equal(decorated.counts[3],34);
      assert.equal(decorated.counts[4],121);
    }
  }
  if(records) {
    const group=records.find(g=>g.id===id),normal=group.variants.find(v=>v.tier==='base');
    const close=group.variants.find(v=>v.tier==='detail');
    assert(normal && close);
    assert(normal.parts.every(p=>!p.libraryKey));
    for(const p of close.parts.filter(p=>p.libraryKey)) {
      const file=readInput(join(root,'Meshes',p.name+'.kwm'));
      assert.equal(sha(file),p.hash);assert.equal(p.libraryKey,library);
      assert.equal(p.vertices,corners(file).n);
      assert(p.sourceNode===name+'_panel'||p.sourceNode===name+'_glow');
      // A fitted pine tier has already removed its foliage pads. Compare
      // every other model directly with the installed, ground-fitted base.
      if(close.parts.some(p=>p.sourceNode==='FittedPineNeedles'))continue;
      const ref=normal.parts.find(t=>t.sourceNode===p.sourceNode);
      const raw=readInput(join(root,'Meshes',ref.name+'.kwm'));
      const tagged=fittedFront(name,ref,raw);
      assert.equal(sha(tagged.bytes),p.hash,name);
    }
  }
}
assert(names.includes('sejong-presidential-archives') && names.includes('cheongju-national-museum'));
assert.equal(totals[2],87);
for(let k=1;k<=6;k++)assert(totals[k]>0);
console.log('PC landmark panels',names.length,totals);
