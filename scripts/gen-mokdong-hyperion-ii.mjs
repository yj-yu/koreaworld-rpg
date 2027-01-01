// Rebuild with --write. Compare generated meshes and dependent data with
// --check. The six heights refer to their own ground levels. The relative
// stops in a row include the height difference between its three lots.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installRow,rowAt} from './lib/hyperion-ii-site.mjs';
import {meshFor} from './lib/hyperion-ii-mesh.mjs';
import {lobby} from './lib/hyperion-ii-lobby.mjs';
import {homes} from './lib/hyperion-ii-homes.mjs';
import {suites} from './lib/hyperion-ii-suites.mjs';

let total=0;
for(const side of ['west','east']){
  const row=rowAt(side,heightAt),group=meshFor(row);
  for(const [i,site] of row.addresses.entries()){
    const k=group.building(site,i);
    const office=site.number>=205,top=office?8.62:7.63;
    const plan=lobby(k,site,top);
    (office?suites:homes)(k,site,plan,top);
  }
  const {asset,coll,far,walls,roofLift,standard}=await group.finish();
  const bytes=asset.buffer.length,gzip=gzipSync(asset.buffer).length;
  console.log(row.id,{standard,triangles:asset.tris,bytes,gzip,roofLift});
  total+=standard;
  assert.ok(asset.tris<11000&&bytes<440*1024&&gzip<194*1024,row.id);
  installRow(row,asset,coll,far,walls,roofLift);
}
assert.ok(total<=19000,'combined near view');
