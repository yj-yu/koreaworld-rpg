// The hillside east of Seoul Station. The west and east homes each
// keep their own survey outline, street entrance and rooftop deck.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { sowol } from './lib/sowol.mjs';

const towers=[
  {id:'sowol-gateway',name:'게이트웨이타워',english:'Gateway Tower',
    gu:'용산구',labelOrigin:[-389.8,1444.3],
    wing:'G',sign:'게이트웨이',index:312,x:-387,z:1444,deg:0,r:48,flags:40,kind:3,previous:98.60000000000001,
    // These three shop walls are across the wide pavement. The other
    // returns already face the road and need only their measured mounts.
    shopEdges:[6,10,17],
    signMountCm:{4:[21,11],5:[25,11],6:[25,17],10:[24,21],17:[0,20],29:[0,17],33:[0,17]},
    floors:24,h:99,base:9.17,roof:92.43,entry:[-19.29,-7.3,0.798,-0.602],landing:[-3.42,-2.7],
    key:'29d610e6c7ec5ef9b058f8fcd2bf40705e9f89cead8ed963ae19a87551ccf92b'},
  {id:'sowol-station',name:'LG서울역빌딩',english:'LG Seoul Station Building',
    wing:'L',sign:'서울역빌딩',index:128,x:-286,z:1398,deg:-1.55,r:47,flags:40,kind:3,previous:97.30000000000001,
    // Keep the downhill tenants. Six other edges reach the same road
    // across the setback but have no measured shopfront.
    shopEdges:[9,10,11,26,28],
    signMountCm:{9:[20,20],10:[24,20],11:[24,20],26:[0,20],28:[0,20]},
    floors:23,h:97,base:11.87,roof:89.47,entry:[-5.1,9.97,-1,-0.232],landing:[-6,-5],
    key:'32553339ad27c13fbc28c249205d0d9e33e8d4ec11349adf7894efd38537f47d'},
  {id:'sowol-west',name:'남산 트라팰리스 서관',english:'Namsan Trapalace West',
    previousName:'남산트라팰리스',
    wing:'W',sign:'남산서관',index:130,x:-207,z:1390,deg:-2,r:39,flags:40,kind:3,previous:119.7,
    floors:37,h:120,base:8.58,roof:113.61,entry:[-4.6,-21.43,1,0],landing:[-4.25,-5.7],
    key:'4107110eb0a4d2a73222863478ab2e4c4b349254abc8d5a423782874c73997b1'},
  {id:'sowol-east',name:'남산 트라팰리스 동관',english:'Namsan Trapalace East',
    addPin:true,
    wing:'E',sign:'남산동관',index:129,x:-185,z:1406,deg:-2,r:39,flags:4,kind:3,previous:106.30000000000001,
    signMountCm:{7:[0,18],12:[0,21],16:[0,21],17:[0,22]},
    floors:37,h:120,base:9.89,roof:113.61,entry:[4.6,17.19,-1,0],landing:[4.71,4.5],
    key:'14820ae88bf9c1b97ec3c1554925a5dd5968ce12081975018ff36327db8800e5'},
  {id:'sowol-centre',name:'CJ THE CENTER',english:'CJ The Center',
    labelOrigin:[-175.6,1319.3],oldLabel:'CJ 본사',
    wing:'J',sign:'더센터',index:88,x:-176,z:1319,deg:-1.9,r:36,flags:12,kind:3,previous:83.30000000000001,
    signMountCm:{0:[0,21]},
    floors:19,h:83,base:9.72,roof:76.81,entry:[14.68,0.21,0,1],landing:[-3.7,1.42],
    key:'41fe99dddc208b6c8442260eb42f898dddc6f02f90c00021d57622392c6a0abd'},
];

for(const definition of towers){
  const site={...definition,gu:definition.gu??'중구',tile:'-1_2',lobby:definition.index,ground:heightAt,
    ry:definition.deg*Math.PI/180,unitsPerMetre:180};
  const {asset,coll,far,walls,porch}=await sowol(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,packed,porch);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
