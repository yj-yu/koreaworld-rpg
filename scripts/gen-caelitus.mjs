// Three towers in Ichon-dong. The bridges belong to the middle tower,
// which has a second lift for the covered route on the 17th floor.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { caelitus } from './lib/caelitus-tower.mjs';

const sites=[
  {wing:101,tile:'0_11',index:12,x:149.75,z:5524.225,ry:.397,flags:40,
    key:'87e2b967ed7e7daeee8de804edbcc5a843ad98610299dcf746c8a712d7e8500c',
    previous:196,h:196,floors:56,shoulder:46,entrance:[2,14.84]},
  {wing:102,tile:'0_10',index:102,x:205.4,z:5462,ry:.425,flags:56,
    key:'f9c77113f8198e1ab02348bc305125c0f26e535a137f2ecbcc7436e3b1e11f6a',
    previous:147,h:147.3,floors:42,shoulder:37,entrance:[22,7.4]},
  {wing:103,tile:'0_10',index:93,x:154.725,z:5446.35,ry:.425,flags:16,
    key:'ee7a47f2ee2a0884ce8b2b58fd0428697a659aaeb0456d31f34c50f2d0c269be',
    previous:129.3,h:129.3,floors:36,shoulder:32,entrance:[3,9.31]},
];

for(const definition of sites){
  const {wing,index}=definition;
  const hub=wing===103, x=definition.x,z=definition.z;
  // The street grades differ. Use a single horizontal datum across
  // all three buildings and both spans, 57 m above the central lobby.
  const deck=+(75.4-heightAt(x,z)).toFixed(3);
  const landing=[0,7.14];
  const site={...definition,deck,landing,
    landings:hub?[landing,[3.25,17.85,17,deck]]:undefined,
    previousName:String(wing),id:'raemian-caelitus-'+wing,
    name:'래미안 첼리투스 '+wing+'동',gu:'용산구',
    english:'Raemian Caelitus '+wing,kind:1,
    r:hub?74:30,sign:String(wing),lobby:index,ground:heightAt,
    unitsPerMetre:wing===101?160:190,panelOpacity:hub?.37:undefined,
  };
  const {asset,coll,far,walls,porch}=await caelitus(site);
  const zipped=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,zipped,porch);
  assert.ok(asset.tris<12000&&asset.buffer.length<450*1024&&zipped<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
