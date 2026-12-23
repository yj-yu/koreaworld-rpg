// The three towers behind Boramae Park retain their map addresses.
// Coordinates are in metres relative to the corresponding search pin.
// The Nasan pin sits at the south wall, well away from the roof centre.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { boramaeEast } from './lib/boramae-east.mjs';

const sites=[
  {id:'boramae-academy',name:'보라매아카데미타워',english:'Boramae Academy Tower',
    wing:'A',sign:'아카데미타워',index:66,previous:141.9,x:-4751,z:8351,flags:16,kind:1,
    ry:-10.22*Math.PI/180,r:49,floors:41,h:141.9,base:9.28,roof:136.32,
    entrance:[2,18.56],landing:[-19.08,-3.49],labelOrigin:[-4754.7,8345.6],oldLabel:'아카데미타워',
    key:'c74a4d2aacb901ae99d1cecff5739d075b66c65c715502eff91552b3083baca2'},
  {id:'boramae-oval',name:'보라매나산스위트',english:'Boramae Nasan Suite',
    wing:'N',sign:'나산스위트',index:65,previous:1063*.1,x:-4770,z:8438,flags:4,kind:3,
    signMountCm:{12:[0,26],20:[0,16],21:[0,26]},
    ry:-9.56*Math.PI/180,r:70,floors:37,h:133,base:9.48,roof:125.68,
    // The old integer pin lay 6 cm outside the south wall.
    previousAddress:[-4770,8439],entrance:[10,20.67],landing:[-1.68,-24.75],labelOrigin:[-4766,8409.1],
    key:'46a62b279d48d851509b2d27a53ee5e2e1eef923d2730e02c6f30db216fcc317'},
  {id:'boramae-terrace',name:'보라매 롯데캐슬',english:'Boramae Lotte Castle',
    wing:'E',sign:'보라매',index:70,previous:103.4,x:-4678,z:8418,flags:4,kind:3,
    signMountCm:{24:[0,20],25:[20,16]},
    ry:-9.22*Math.PI/180,r:58,floors:36,h:138,base:9.36,roof:128.5,
    entrance:[25,13.94],landing:[2.92,2.48],arc:[0,21],
    key:'00c00ad5c62286a56f969e85e1ca00009a9283f09641af517bb3b6c254cb40db'},
];

for(const item of sites){
  const site={...item,tile:'-10_16',lobby:item.index,gu:'동작구',phase:2,ground:heightAt,unitsPerMetre:180};
  const {asset,coll,far,walls,porch}=await boramaeEast(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(item.id,asset.tris,asset.buffer.length,packed,porch);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
