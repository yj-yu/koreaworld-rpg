// Dogok-dong, Seoul, west of Tower Palace. Each fitted upper floor is
// anchored to an existing address. Preserve the four ground parcels.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { dogokWest } from './lib/dogok-west.mjs';

const sites=[
  {id:'dogok-academy-suite',name:'아카데미스위트',english:'Academy Suite',wing:'S',
    previousName:'아카데미스위트 에이동',tile:'13_17',index:25,previous:1697*.1,
    x:6535,z:8616,flags:16,kind:1,ry:.535,r:51,floors:51,h:167.19,
    entrance:[16,13.86],landing:[-1.16,1.61],arc:[2,15],
    key:'757a001999ec19d80826397d99ff7985bd1762573df083e72a60d64ecde2f99f'},
  {id:'dogok-acrovill-a',name:'대림아크로빌 A동',english:'Daelim Acrovill A',wing:'A',
    previousName:'대림아크로빌A동 에이',tile:'12_17',index:62,previous:163,
    x:6420,z:8689,flags:12,kind:1,ry:Math.PI/6,r:39,floors:46,h:163.07,
    entrance:[2,15.47],landing:[-2.64,-1.15],
    key:'1b08295758922242a065ef10219d834f11fd08b7a71f79b27d88557036ac5260'},
  {id:'dogok-acrovill-b',name:'대림아크로빌 B동',english:'Daelim Acrovill B',wing:'B',
    previousName:'대림아크로빌B동 비',tile:'12_17',index:60,previous:161,
    x:6466,z:8698,flags:4,kind:1,ry:Math.PI/6,r:40,floors:46,h:163.07,
    entrance:[3,15.88],landing:[-2.97,.08],
    key:'1f91fbadfa8a791ab3a75065f0bb7b95f37464eff5a50bcf123e65a591919d73'},
  {id:'dogok-acrotel',name:'대림아크로텔',english:'Daelim Acrotel',wing:'C',
    tile:'12_17',index:61,previous:1322*.1,
    x:6478,z:8656,flags:16,kind:3,ry:Math.PI/6,r:40,floors:32,h:132.2,
    entrance:[5,21.45],landing:[2.48,.91],
    key:'f6a2fc9fe1854a65b2c07c6fed66f7ff6b6592d20952c977ce0ab3399cc91ee2'},
];

for(const item of sites){
  const sign=(item.wing==='S'?'':item.wing)+item.floors+'F';
  const site={...item,lobby:item.index,sign,phase:2,ground:heightAt,unitsPerMetre:190};
  const {asset,coll,far,walls,porch}=await dogokWest(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(item.id,asset.tris,asset.buffer.length,packed,porch);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
