// Trapalace, Omok-ro, Seoul. Use the floor count at each entrance.
// A to D are stable model identifiers from the high-rise directory.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { bridgeStop } from './lib/trapalace-bridge.mjs';
import { trapalace } from './lib/mokdong-trapalace.mjs';

const sites=[
  {tower:'a',tile:'-19_8',index:53,x:-9492,z:4451,flags:40,kind:1,
    key:'9a91dec49ab5ee80210313421e213814ecf505f596aef10bc796958c0073255e',
    previous:1742*.1,h:185.67,roof:170.38,occupied:164.18,floors:49,door:10},
  {tower:'b',tile:'-20_9',index:109,x:-9503.09,z:4500.07,flags:20,kind:3,
    key:'27092fe41f6ec9d6ad33c29ffe23715047eae7c92562f1fc8f31aadbc01b7307',
    previous:12,h:162.76,roof:147.47,occupied:142.97,floors:42,door:6},
  {tower:'c',tile:'-19_8',index:55,x:-9407,z:4468,flags:16,kind:1,
    key:'fc6129a841ebb4382d96695ca1b1c6001a2897934500da8207137f3b2d1d9a32',
    previous:171,h:182.49,roof:167.2,occupied:161,floors:48,door:10},
  {tower:'d',tile:'-19_9',index:346,x:-9418.01,z:4517.1,flags:24,kind:3,
    key:'2e0d2a16155823bdf77224f94f9235ec9caac28a79bfb573a388d9259334e4c8',
    previous:12,h:159.58,roof:144.29,occupied:139.79,floors:41,door:15},
];

for(const definition of sites){
  const {tower,floors,index,previous}=definition;
  const west=tower==='a'||tower==='b';
  const avenue=west?'웨스턴에비뉴':'이스턴에비뉴';
  const previousName='목동트라팰리스 '+avenue;
  const owner=previous!==12;
  const landing=[-11.9,14.15];
  const parent=sites[west?0:2];
  // Estimate level 34 from the highest inhabited floor of each
  // northern tower. Account for the different grade under its neighbour.
  const deck=+(116.48+heightAt(parent.x,parent.z)-heightAt(definition.x,definition.z)).toFixed(3);
  const site={...definition,previousName,id:'mokdong-trapalace-'+tower,
    name:previousName+' ('+floors+'층)',gu:'양천구',
    english:'Mokdong Trapalace '+(west?'Western':'Eastern')+' Avenue ('+floors+' floors)',
    sign:floors+'F',addPin:previous===12,noHlod:previous===12,
    lobby:index,ground:heightAt,r:owner?59:34,ry:.574,unitsPerMetre:172,
    owner,deck,landing,panelOpacity:owner?.34:undefined,
    landings:owner?[landing,[...bridgeStop(),34,deck]]:undefined,
  };
  const {asset,coll,far,walls,porch}=await trapalace(site);
  const zipped=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,zipped,porch);
  assert.ok(asset.tris<12000&&asset.buffer.length<450*1024&&zipped<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
