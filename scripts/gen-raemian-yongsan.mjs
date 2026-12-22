// Hangang-daero, opposite Amorepacific. Survey way 1163001092 joins the
// two building outlines at level 19 (the twentieth floor). The 3D deck
// and roof elevations below are estimates in the game's vertical datum.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {raemian} from './lib/raemian-yongsan.mjs';

const pair=[
  {wing:'A',x:-994,z:4179,index:204,flags:12,axis:[-.6,-.51],
    key:'2a7c53a5dfe788c841d407daf58b45eaa6c534ea9e6f6fb5d25491190ee9fa71',
    porchWall:[2,11.1],hall:[1,10.8]},
  {wing:'B',x:-945,z:4113,index:203,flags:16,axis:[4.25,2.05],
    key:'2eba6e72c6e5c973ad2c35c49458f87ba16404c5663763e6e514a7d58f56cacf',
    porchWall:[1,19.6],hall:[0,10.6]},
];

for(const t of pair){
  const {x,z,wing,index}=t,dem=heightAt(x,z);
  const site={...t,id:'raemian-yongsan-'+wing.toLowerCase(),
    name:'래미안 용산 더 센트럴 '+wing+'동',previousName:wing+'동',
    english:'Raemian Yongsan The Central '+wing,gu:'용산구',sign:wing,
    kind:1,ry:Math.atan2(66,49),h:150,previous:150,floors:40,tile:'-2_8',lobby:index,
    unitsPerMetre:180,panelOpacity:.24,ground:heightAt,r:63,
    deck:+(85.94-dem).toFixed(3),base:+(34.94-dem).toFixed(3),
  };
  const {asset,coll,far,walls,porch,landings}=await raemian(site);
  const compressed=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,compressed,porch,landings);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && compressed<198*1024);
  installHighrise({...site,porch,landings},asset,coll,far,walls);
}
