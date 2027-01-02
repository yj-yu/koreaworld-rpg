// Regional kits must be a subset of the source fixtures, with no new
// stand positions, pavement holes or extra changes to the game collider.
import assert from 'node:assert/strict';
import {ChunkCollider} from '../src/streamer.js';
import * as street from '../src/street-props.js';
import {make as makeLane} from '../public/props/downtown-lamps.js';
import {make as makeOpen} from '../public/props/open-lamps.js';
import {laneLampProvider,laneLampLimit,laneLampTag} from '../tools/pc/world/lane-lamps.mjs';
import {siteFinish} from '../tools/pc/world/site-surfaces.mjs';
import {manifest} from '../tools/pc/world/terrain.mjs';

const lanes=makeLane(street),open=makeOpen(street);
const tx=183,tz=267,ox=tx*1000,oz=tz*1000,key='367,534',coll=new ChunkCollider();
const qx=ox+620,qz=oz+390;
const row={x0:qx-25,x1:qx+25,z0:qz-50,z1:qz-40,top:15,k:2,
  pts:[qx-25,qz-50,qx+25,qz-50,qx+25,qz-40,qx-25,qz-40]};
const roads=[{c:4,w:6,pts:[[qx-100,qz],[qx+300,qz]]}];
coll.setChunk(key,[row]);
const ctx={tx,tz,coll,roadsByChunk:new Map([[key,roads]]),heightAt:()=>0,coverAt:()=>2,existing:[]};
const options={tx,tz,manifest,coll};
const source=structuredClone({row,roads});
function build(opts={},extra={}) {
  let rec;
  const [active,place,ring]=laneLampProvider({...options,...opts,inspect:t=>{rec=t;}});
  assert.ok(active() && ring().size===9 && ring().has(key));
  const sites=place({...ctx,...extra});
  const {selected,queries}=rec;
  assert.ok(sites.length<=1 && selected.length<=laneLampLimit);
  assert.equal(queries.length,1);
  const [{q,old,extra:wide}]=queries;
  assert.deepEqual(old,lanes.place(q));
  assert.deepEqual(wide,open.place(q));
  const heads=old.concat(wide).filter(o=>o.lh);
  if(!sites.length) return selected;
  const {part}=sites[0],tags=siteFinish(part,Date.UTC(2026,8,12)).siteTags;
  assert.equal(part.idx.length,selected.length*108);
  for(const [k,items] of selected.entries()) {
    const [post,,head]=items;
    assert.ok(heads.includes(head));
    assert.ok(!coll.hits(post,.75) && !coll.hits(head,.26));
    for(const [prev] of selected.slice(0,k)) assert.ok(Math.hypot(prev.x-post.x,prev.z-post.z)>=14);
    for(let j=0;j<72;j++) {
      const i=k*72+j,item=items[Math.floor(j/24)];
      assert.equal(tags[2*i],32);
      assert.equal(tags[2*i+1],item.lh?laneLampTag[item.k??'town']:0);
      assert.deepEqual(part.col.slice(3*i,3*i+3),Float32Array.from(item.col));
    }
  }
  return selected;
}
const rows=build();
assert.ok(rows.length>=10);
const [post,,head]=rows[0],remaining=rows.slice(1);
const point=p=>[(oz-p.z)*100,(p.x-ox)*100,p.y*100];
assert.deepEqual(build({lights:[point(head)]}),remaining);
assert.deepEqual(build({street:[{asset:'fixtures/shelter',location:point(post)}]}),remaining);
assert.deepEqual(build({},{coverAt:()=>3}),[]);
assert.deepEqual(build(),rows);
assert.deepEqual({row,roads},source);
assert.ok(!laneLampProvider({...options,manifest:{chunks:{[key]:1}}})[0]());
assert.ok(!laneLampProvider({...options,coll:new ChunkCollider()})[0]());
console.log('[PASS] Original lane kit, aperture, road light, stop, water, owner, revisit and unchanged source',rows.length);
