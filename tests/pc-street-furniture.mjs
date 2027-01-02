// Small source checks by default. --country rebuilds the 17 representative
// live tiles and checks them against their own source, outside shared out/.
import assert from 'node:assert/strict';
import { readFileSync,mkdtempSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { visibleFurniture,streetFurniture } from '../tools/pc/world/street-furniture.mjs';
import { toEditor } from '../tools/pc/layout.mjs';
import { buildRegion } from '../tools/pc/world/region.mjs';
import { places } from '../tools/pc/world/visits.mjs';
import { propIds } from '../tools/pc/world/landmarks.mjs';
import { barsAsset,pipesAsset,hoseAsset } from '../tools/pc/world/wall-units.mjs';
import { benchAsset } from '../tools/pc/world/park-seats.mjs';
import { treeAssets } from '../tools/pc/world/trees.mjs';

const wall={pts:[0,0,10,0,10,5,0,5],tops:{0:3}};
const coll={byChunk:new Map([['0,0',[wall]]])};
assert.ok(!visibleFurniture([12,0,0,0],coll));
for(const i of [4,5]) {
  assert.ok(!visibleFurniture([i,2,0,.4],coll));
  assert.ok(visibleFurniture([i,2,0,1.3],coll));
}
assert.ok(visibleFurniture([1,2,3,.4],coll));
for(const [i,limit] of [[23,.02],[27,.2]]) {
  const rows=Array.from({length:1000},(_,j)=>[i,j*4,0,123]);
  for(const [slot,x,,z] of rows)
    assert.equal(visibleFurniture([slot,x,0,z],coll),Math.abs(Math.sin(x*12.9898+z*78.233)*43758.5453)%1<=limit);
}
const baked=JSON.parse(readFileSync(new URL('../public/chunks/bake_0_0.json',import.meta.url)));
const layout=toEditor(baked,0,0).instances;
const sample=await streetFurniture({tx:0,tz:0,roads:[],coll:{byChunk:new Map()}});
assert.ok(sample.props.length && sample.props.length<layout.length);
assert.deepEqual(sample.street,[]);
for(const prop of sample.props) {
  assert.deepEqual(prop,layout[prop.row]);
  assert.notEqual(baked[prop.row][0],12);
}
await assert.rejects(streetFurniture({tx:183,tz:267,roads:[],pages:[],signs:[],coll}),/isolated/);

if(process.argv.includes('--country')) {
  const dir=mkdtempSync(join(tmpdir(),'koop-furniture-'));
  // The cabinet comes from the catalogue. These three prototypes come
  // from the original procedural meshes, checked in pc-wall-units.
  const names=new Set([...propIds,barsAsset,pipesAsset,hoseAsset]);
  const serialized=JSON.parse(JSON.stringify(layout)); // JSON stores yaw -0 as 0.
  const date=Date.UTC(2026,8,12);
  async function build([x,z]) {
    const record=await buildRegion(x,z,dir,false,null,date);
    const meta=JSON.parse(readFileSync(join(dir,x+'_'+z+'.json')));
    const rows=meta.layout.instances;
    const source=rows.filter(p=>p.row!==undefined);
    assert.equal(source.length,record.props);
    if(!x&&!z) for(const p of source) assert.deepEqual(p,serialized[p.row]);
    const additions=rows.slice(rows.length-record.street),unique=new Set();
    for(const p of additions) {
      assert.equal(p.row,undefined);
      assert.ok(names.has(p.asset),'Unknown furniture '+p.asset);
      assert.ok(p.scale.every(v=>Number.isFinite(v) && v>0));
      const [n,e,u]=p.location;
      assert.ok(e>=0 && e<100000 && n<=0 && n> -100000 && Number.isFinite(u) && Number.isFinite(p.yaw));
      const key=JSON.stringify([p.asset,p.location,p.yaw]);
      assert.ok(!unique.has(key),'Repeated furniture '+key);
      unique.add(key);
      if(p.asset==='models/seoul-tree-grate') {
        const pair=rows.filter(t=>treeAssets.includes(t.asset) && t.location[0]===n && t.location[1]===e);
        assert.equal(pair.length,1,'one street tree per grate');
        assert.equal(pair[0].yaw,p.yaw);
      }
    }
    return additions;
  }
  try {
    let total=0;
    const empty=[];
    for(const {key,site} of places) {
      const rows=await build(site.tile);
      console.log(key,site.tile.join('_'),rows.length);
      if(key==='busan') {
        assert.deepEqual(await build(site.tile),rows);
        for(const asset of ['models/roof-hvac-tower','models/seoul-hydrant','models/building-glass-canopy'])
          assert.ok(rows.some(p=>p.asset===asset),asset);
      }
      total+=rows.length;
      if(key==='chungnam') {
        assert.equal(rows.length,30);
        assert(rows.every(p=>p.asset===benchAsset));
      }
      if(!rows.some(p=>p.asset!==benchAsset)) empty.push(key);
    }
    // The original park provides 30 benches at Independence Hall.
    // Its exclusion for ordinary street props still applies.
    assert.deepEqual(empty,['chungnam']);
    console.log('National decorative rows',total);
  } finally { rmSync(dir,{recursive:true,force:true}); }
}
console.log('[PASS] Original placement IDs, shop exclusion, plate and service visibility');
