// Keep the site, all trunk geometry and facade attributes. The only
// replacement surfaces must be the icosahedral pine pads from the kit.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {getBounds} from '@gltf-transform/core';
import {readModel} from '../tools/pc/gltf.mjs';
import {pineDetail} from '../tools/pc/world/landmark-pines.mjs';
import {packSeason} from '../tools/pc/world/tree-art.mjs';

const arg=process.argv.indexOf('--atlas');
const all=arg>=0?JSON.parse(readFileSync(join(process.argv[arg+1],'World.json'))):null;
const tested=all?all.groups.filter(g=>g.variants.some(v=>v.parts.some(p=>p.sourceNode==='FittedPineNeedles')))
  .map(g=>g.id.slice('models/heroes/'.length)):['cheongju-national-museum','ganghwa-bugeunri-dolmen','busan-pnu-rainbow-gate'];
const source=id=>readFileSync(new URL('../public/'+id+'.glb',import.meta.url));
const prefix='models/heroes/';
const totals={landmarks:0,pads:0,removed:0,sprays:0};
const parts=d=>d.getRoot().listNodes().flatMap(n=>n.getMesh()?.listPrimitives()??[]);
const bounds=d=>getBounds(d.getRoot().listScenes()[0]);
assert(tested.includes('cheongju-national-museum'));
for(const name of tested) {
  const id=prefix+name,b=source(id),raw=await readModel(b,id);
  const result=await pineDetail(id,b,undefined,packSeason());
  assert(result?.replacement,name);
  const {glb,count,added,removed}=result,view=await readModel(glb,id);
  assert.equal(await pineDetail(id,glb),undefined);
  const before=bounds(raw),after=bounds(view);
  for(const k of ['min','max']) for(let j=0;j<3;j++)
    assert(Math.abs(before[k][j]-after[k][j])<.0001,'Changed bounds '+name);
  const a=parts(raw),v=parts(view);
  const tips=v.pop();
  assert.equal(v.length,a.length);
  let skipped=0;
  for(let j=0;j<a.length;j++) {
    const p=a[j],q=v[j];
    assert.equal(p.getMaterial()?.getName(),q.getMaterial()?.getName());
    for(const field of p.listSemantics())
      assert.deepEqual(p.getAttribute(field).getArray(),q.getAttribute(field).getArray());
    const src=p.getIndices()?.getArray(),dest=q.getIndices()?.getArray();
    if(!src) { assert(!dest);continue; }
    const tint=p.getAttribute('COLOR_0');
    let keep=0;
    for(let k=0;k<src.length;k+=3) {
      if([0,1,2].every(t=>src[k+t]===dest[keep+t])) { keep+=3;continue; }
      for(let t=0;t<3;t++) {
        const [r,g,b]=tint.getElement(src[k+t],[]);
        assert(g>r && g>b && r<.07 && g<.16 && b<.06,'Non-pine colour removed');
      }
      skipped++;
    }
    assert.equal(keep,dest.length);
  }
  assert.equal(skipped,removed);
  assert(removed>=count*20 && removed<=count*80 && !(removed%20));
  assert(added<=count*128 && added>=count*80);
  const m=tips.getMaterial();
  assert.equal(m.getAlphaMode(),'MASK');assert.equal(m.getAlphaCutoff(),.3);
  assert.equal(m.getBaseColorTexture().getName(),'street_twigs');
  const uv=tips.getAttribute('TEXCOORD_0').getArray(),pos=tips.getAttribute('POSITION'),n=tips.getAttribute('NORMAL');
  assert(uv.every((v,i)=>i%2?v>.5&&v<.75:v>.75&&v<1));
  assert(pos.getArray().every(Number.isFinite));
  for(let i=0;i<n.getCount();i++) assert(Math.abs(Math.hypot(...n.getElement(i,[]))-1)<.0001);
  const idx=tips.getIndices().getArray();
  assert.equal(idx.length,added*3);
  assert(idx.every(i=>i<pos.getCount()));
  for(let j=0;j<idx.length;j+=12) for(const k of [j,j+3]) {
    assert.equal(idx[k],idx[k+6]);
    assert.equal(idx[k+1],idx[k+8]);
    assert.equal(idx[k+2],idx[k+7]);
  }
  if(name==='cheongju-national-museum') {
    assert.equal(count,9*5);
    assert.equal(removed,900);
    assert.equal((await pineDetail(id,b)).entry.sha256,result.entry.sha256);
  }
  totals.landmarks++;totals.pads+=count;totals.removed+=removed;totals.sprays+=added/4;
}
for(const id of ['sejong-presidential-archives','seoul-plaza','gwangju-yangdong-market'])
  assert.equal(await pineDetail(prefix+id,source(prefix+id)),undefined);
assert.equal(await pineDetail('models/props/generic',source(prefix+tested[0])),undefined);
console.log('Landmark crowns, original extent and pine atlas cell verified',totals);
