// Dogok-dong. Tower Palace III (G) has a separate Blender model.
// Each of the other towers keeps its own parcel, address and lift.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { palaceTower } from './lib/dogok-tower.mjs';

const sites=[
  {wing:'A',index:22,x:6819.59,z:8615.29,ry:.521,flags:40,
    key:'509cd9c7671b58d98e06fd233ba89fd6c90acb6a980129b89afdf07aa0d3d1e4',
    previousName:'타워팰리스 에이동',previous:211.5,h:209.1,floors:59,
    entrance:[7,19.92],landing:[0,-1.36]},
  {wing:'B',index:20,x:6779.31,z:8681.29,ry:.524,flags:16,
    key:'990584590c940993a7907aa8e4f4cd57756781b4f5df037130cea991ec52f23d',
    previous:2339*.1,h:233.8,floors:66,
    entrance:[3,11.8],landing:[0,-1.36]},
  {wing:'C',index:19,x:6739.45,z:8747.28,ry:.529,flags:12,
    key:'e94a86ab4d85ec8c5e659a0fd4539c5fc01796717b415ad4dbbfe722c762d7ec',
    previous:211.5,h:209.1,floors:59,
    entrance:[2,16.12],landing:[0,-1.36]},
  {wing:'D',index:21,x:6660.29,z:8701.71,ry:.521,flags:40,
    key:'1421db0dfa9c426c0afb6fc0f8770ed1677cd2291d4d30135c8df96b8fef525e',
    previous:1539*.1,h:153,floors:42,
    entrance:[5,19.93],landing:[0,-11.96]},
  {wing:'E',index:30,x:6706.57,z:8545.42,ry:-.263,flags:16,
    key:'247e52945781d6e5dd966ed7a3d79a061c798137c7b439ecc9510c00d388b63e',
    previous:1847*.1,h:191.1,floors:55,
    entrance:[12,14.31],landing:[0,0]},
  {wing:'F',index:47,x:6790.82,z:8497.88,ry:-.266,flags:12,
    key:'76eb292e5efc625792a7db0bdd24e826eb1be96009643d3da1616bdf303b32c4',
    previousName:'타워팰리스 2차 에프동',previous:1847*.1,h:191.1,floors:55,
    entrance:[16,11.23],landing:[0,0]},
];

for(const definition of sites){
  const {wing,index}=definition;
  const phase=wing==='E'||wing==='F'?2:1;
  const site={previousName:'타워팰리스',...definition,
    id:'tower-palace-'+wing.toLowerCase(),phase,
    name:'타워팰리스 '+phase+'차 '+wing+'동',
    english:'Tower Palace '+(phase===1?'One':'Two')+', Tower '+wing,
    tile:wing==='F'?'13_16':'13_17',kind:wing==='D'?3:1,
    r:phase===1?36:48,sign:wing,lobby:index,ground:heightAt,
    // All positions are signed 16-bit and include the stepped crown.
    unitsPerMetre:wing==='B'?136:wing==='D'?180:154,
  };
  const {asset,coll,far,walls,porch}=await palaceTower(site);
  const zipped=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,zipped,porch);
  assert.ok(asset.tris<12000&&asset.buffer.length<450*1024&&zipped<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
