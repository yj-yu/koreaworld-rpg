// Regenerate the three residential parcels at Brighten Yeouido. The office
// tower in this parcel is covered by gen-yeouido-towers.mjs.
// See contributions/assets/brighten-*.json for evidence and estimates.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { brightenTower } from './lib/brighten-tower.mjs';

const wings=[{
  wing:103,index:49,kind:2,flags:20,x:-4258.5,z:4665,previous:157,
  key:'ab3a552219fbcf88f608bd17c4d53738ea0b01dd1846f0159a00b0d75b768fcb',
  door:[6.5,34.71,9.24],landing:[7.4,11.4],
},{
  wing:101,index:50,kind:1,flags:56,x:-4205.2,z:4712,previous:171.5,
  key:'fe3673ab7224a6934477c2677b223e9c8567b2db6247c344169c3bc55e8d1dc9',
  door:[-26.59,3.44,6.54],landing:[2.39,3.7],
},{
  wing:102,index:51,kind:1,flags:40,x:-4255.6,z:4749.5,previous:171.5,
  key:'b3cc34881337aa9a911f634dc92bc78a66dc6d9bdffa1ab9a072bc3e431fccbb',
  door:[3.7,-21.34,6.54],landing:[3.72,2.3],
}];

for(const row of wings){
  const {x,z,wing,door:[a,b,r]}=row;
  const ry=-.126,c=Math.cos(ry),s=Math.sin(ry);
  const porch=[+(x+c*a+s*b).toFixed(2),+(z+c*b-s*a).toFixed(2),r];
  const site={...row,id:'brighten-'+wing,name:'브라이튼 여의도 '+wing+'동',
    english:'Brighten Yeouido '+wing,gu:'영등포구',sign:String(wing),ry,h:row.previous,
    r:wing===103?69:39,tile:'-9_9',lobby:row.index,addPin:true,floors:49,porch,
    ground:heightAt,threshold:+(heightAt(porch[0],porch[1])-heightAt(x,z)).toFixed(2),
  };
  const {asset,coll,far,walls}=await brightenTower(site);
  console.log(site.name,asset.tris,asset.buffer.length,gzipSync(asset.buffer).length,porch);
  assert.ok(asset.tris<11500&&asset.buffer.length<450*1024);
  assert.ok(gzipSync(asset.buffer).length<200*1024);
  installHighrise(site,asset,coll,far,walls);
}
