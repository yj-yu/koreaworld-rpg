// East of Seoul Station, a rounded office tower faces Hangang-daero.
// Keep the three Asterium street lots and two Twin City destinations.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { dongja } from './lib/dongja.mjs';

const towers=[
  {id:'dongja-life',name:'센트레빌아스테리움서울 KDB생명타워',english:'KDB Life Tower, Centreville Asterium Seoul',
    wing:'K',sign:'생명타워',index:865,x:-448,z:1647,deg:-3.2,r:48,flags:12,kind:3,previous:132.8,
    floors:30,h:132.78,roof:126.68,base:9.81,entry:[-23.22,2.6,0.151,-0.989],landing:[-3.17,0.08],
    labelOrigin:[-451.1,1648.2],oldLabel:'KDB생명타워',
    key:'32c5d679d4f662af4ad220b05b206fc50707adb2441e6b1923ecc5a9ee81bfc5'},
  {id:'dongja-asterium-a',name:'센트레빌아스테리움서울 A동',english:'Centreville Asterium Seoul A',
    previousName:'센트레빌아스테리움서울 에이동',wing:'A',sign:'아스테리움A',index:867,x:-388,z:1651,deg:-45,r:48,flags:40,kind:3,previous:109,
    floors:27,h:109.04,roof:103.15,base:8.8,entry:[-0.1,13.81,-1,0],landing:[-0.42,1.63],
    key:'8e66222eab9a95016d984a4b2f7b52f08ab61f971f7b70b2ab119bbe550aeea1'},
  {id:'dongja-asterium-b',name:'센트레빌아스테리움서울 B동',english:'Centreville Asterium Seoul B',
    previousName:'센트레빌아스테리움서울',wing:'B',sign:'아스테리움B',index:866,x:-392,z:1714,deg:45,r:48,flags:56,kind:1,previous:130.9,
    floors:35,h:130.88,roof:124.6,base:8.65,entry:[-3.15,-11.1,1,0],landing:[1.18,1.4],
    key:'acbbb0831651de58eac8af43700b4f250d0551ddaccbc0e46b056f5cd5fb7b13'},
  {id:'dongja-asterium-c',name:'센트레빌아스테리움서울 C동',english:'Centreville Asterium Seoul C',
    previousName:'센트레빌아스테리움서울',wing:'C',sign:'아스테리움C',index:868,x:-389,z:1757,deg:45,r:48,flags:16,kind:1,previous:130.9,
    floors:35,h:130.88,roof:124.6,base:8.72,entry:[-3.72,13.94,-1,0],landing:[-1.95,1.17],
    key:'a21d7cb0b636421dce0bb90995395a8b8e6f38dda2eda32a63b2f25f4a3eddd0'},
  {id:'dongja-twins',name:'트윈시티 남산',english:'Twin City Namsan',
    wing:'T',sign:'호텔',index:869,x:-459,z:1745,deg:-2.65,r:73,flags:12,kind:3,previous:120,
    floors:30,h:119.97,roof:114.03,base:9.51,entry:[-20.56,25.54,-1,0],landing:[-10.48,12.03],
    landings:[[-10.48,12.03,30],[5.89,-30.17,29]],labelOrigin:[-460.5,1735],oldLabel:'트윈시티남산',
    key:'e0b4cd3073f4123d71e34ea56f3ef1642b614b7e02f16b8055fe3f8eb65d80cd'},
];

for(const definition of towers){
  const site={...definition,gu:'용산구',tile:'-1_3',lobby:definition.index,ground:heightAt,
    ry:definition.deg*Math.PI/180,unitsPerMetre:180};
  const {asset,coll,far,walls,porch}=await dongja(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,packed,porch);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
