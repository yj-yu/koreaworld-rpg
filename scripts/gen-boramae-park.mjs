// Park-facing skyline in Sindaebang-dong. In each facade frame positive
// Z looks out towards the park, and negative X towards the north.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { boramaeTower } from './lib/boramae-park.mjs';

const sites=[
  {id:'boramae-twin-wings',name:'보라매삼성쉐르빌',english:'Boramae Samsung Shervill',wing:'S',
    tile:'-10_16',index:63,previous:163,x:-4825,z:8336,flags:16,kind:1,
    ry:-99.61*Math.PI/180,r:55,floors:49,h:163,base:9.22,roof:154.27,
    entrance:[9,15.36],landing:[11.19,9.72],labelOrigin:[-4823.8,8327.5],
    key:'9cfceab689a9a5e3e464c91453032037550be8b046d4ec91601d6cd63966dca5'},
  {id:'boramae-arch',name:'보라매 롯데타워아파트',english:'Boramae Lotte Tower',wing:'L',
    previousName:'롯데타워',
    tile:'-10_16',index:64,previous:118.4,x:-4841,z:8411,flags:12,kind:1,
    ry:-99.8*Math.PI/180,r:41,floors:32,h:118.4,base:8.1,roof:108.85,
    entrance:[9,10.12],landing:[-20.84,-2.1],
    key:'18efb2775b80ec3074356120fd8b6844c7d4a7794abed37309fc232895c2fc91'},
  {id:'boramae-omni',name:'삼성보라매옴니타워',english:'Samsung Boramae Omni Tower',wing:'O',
    oldLabel:'KTH 본사',
    tile:'-10_16',index:61,previous:116,x:-4795,z:8202,flags:16,kind:1,
    ry:-100.66*Math.PI/180,r:44,floors:29,h:116,base:9.36,roof:104.32,
    entrance:[3,7.86],landing:[6.29,-1.09],labelOrigin:[-4798.2,8200.5],
    key:'306f0d335645e905a7519f828c4a81cd1572327d728db33e5c4025edaa81191b'},
  {id:'boramae-park-square',name:'파크스퀘어,보라매현대APT',english:'Boramae Park Square',wing:'P',
    oldLabel:'보라매현대',
    tile:'-10_16',index:62,previous:101,x:-4807,z:8261,flags:12,kind:1,
    ry:-101*Math.PI/180,r:38,floors:25,h:101,base:8.9,roof:92.64,
    entrance:[8,19.45],landing:[-14.23,-0.5],labelOrigin:[-4805.9,8255.9],
    key:'66c0dc75094ed4ca64273181de2a7a307a6bf3f40778187b5e660a4b1d98604a'},
  {id:'boramae-construction-hall',name:'전문건설회관',english:'Specialty Construction Hall',wing:'C',
    tile:'-10_16',index:67,previous:126,x:-4742,z:8256,flags:16,kind:3,
    signMountCm:{0:[0,10],1:[0,20],2:[0,26]},
    ry:-100.19*Math.PI/180,r:47,floors:30,h:126,base:8.92,roof:119.46,
    entrance:[0,21.63],landing:[0.62,2.16],labelOrigin:[-4741.5,8255.6],
    key:'1791fff06bfe4ae1b296a7bc5e034dea2014b8b2d745e551e2a549e0a960f834'},
];

const signs={S:'보라매',L:'타워아파트',O:'옴니타워',P:'파크스퀘어',C:'전문건설회관'};
for(const item of sites){
  const site={...item,lobby:item.index,gu:'동작구',phase:2,sign:signs[item.wing],
    ground:heightAt,unitsPerMetre:180};
  const {asset,coll,far,walls,porch}=await boramaeTower(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(item.id,asset.tris,asset.buffer.length,packed,porch);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
