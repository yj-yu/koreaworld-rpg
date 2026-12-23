// Four residential buildings behind Star City Mall, at 262 Achasan-ro.
// Keep each lobby on its original lot. The existing map has a
// named search result for each of them, including the two shorter ones.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { starTower } from './lib/jayang-tower.mjs';

const towers=[
  {wing:'A',index:54,x:8320.1,z:3148,ry:.006,kind:1,flags:16,
    key:'6c57d8b5590bb75f3f30579bfed53b24c40678d65aff541776817a860073b64a',
    previous:192.4,h:192.4,floors:58,north:-17.99,landing:[0,1.5]},
  {wing:'B',index:55,x:8422.28,z:3191.1,ry:.00026,kind:3,flags:16,
    signMountCm:{18:[0,14]},
    key:'02ffef0ddd94c3663814baf25ea784d96ecc2fdf170562617928e5749047c27e',
    previous:1292*.1,h:129.2,floors:35,north:-17.99,landing:[0,1.5]},
  {wing:'C',index:154,x:8379.4,z:3271,ry:.014,kind:1,flags:24,
    key:'9a0e52a1555910c55fd1e335fa4d5a5ddfefae8d042a4a96b55d88592677a2e1',
    previous:175,h:168,floors:50,north:-18.17,landing:[0,-1.87]},
  {wing:'D',index:155,x:8273.03,z:3228.8,ry:-.00034,kind:1,flags:12,
    key:'2a56b9a50b4be6bc8d93fe5c0ead7eb2ab9dd34e1aebc754779aad293ae31a01',
    previous:157.5,h:155,floors:45,north:-18.1,landing:[0,.64]},
];

// The old street mesh used 175 and 157.5 metres for C and D. Keep their
// existing search heights, which better fit relative roof displacement
// across the three dated views. See contributions/assets/jayang-star-*.json.
for(const row of towers){
  const {x,z,wing,north,ry}=row;
  const porch=[+(x+Math.sin(ry)*(north-1.72)).toFixed(2),
    +(z+Math.cos(ry)*(north-1.72)).toFixed(2),6.82];
  const site={...row,id:'jayang-star-'+wing.toLowerCase(),name:'더샵스타시티 '+wing+'동',
    english:'The Sharp Star City '+wing,gu:'광진구',sign:wing,r:39,
    tile:'16_6',lobby:row.index,porch,ground:heightAt,
    threshold:+(heightAt(porch[0],porch[1])-heightAt(x,z)).toFixed(2),
    // Signed 16-bit positions. Allow the 192 m crown to fit with the
    // foundation below grade. The remaining towers use the normal scale.
    unitsPerMetre:wing==='A'?168:180,
  };
  const {asset,coll,far,walls}=await starTower(site);
  const zipped=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,zipped,porch,site.threshold);
  assert.ok(asset.tris<11500&&asset.buffer.length<450*1024&&zipped<196*1024);
  installHighrise(site,asset,coll,far,walls);
}
