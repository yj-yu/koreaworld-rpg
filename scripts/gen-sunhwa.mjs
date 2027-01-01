// Two blocks of offices north of Sungnyemun. Preserve the original map
// names, parcel heights and street alignments on both sides of the tile edge.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installHighrise } from './lib/highrise-site.mjs';
import { sunhwa } from './lib/sunhwa.mjs';

const towers=[
  {id:'sunhwa-aia',name:'AIA Tower(에이아이에이타워)',english:'AIA Tower',
    sign:'통일로2길',wing:'A',tile:'-2_1',index:43,x:-569,z:633,deg:30.15,r:37,
    signMountCm:{7:[27,31],21:[0,31]},
    flags:20,previous:129.9,h:129.9,floors:27,base:10.7,roof:121.6,
    entry:[-4,-15.01,1,0],landing:[-9.8,4.91],
    labelOrigin:[-573,634.3],oldLabel:'AIA 타워',
    key:'4485adbb1627906216ffdb28eb90d2d1fc87b8e47e73a18505f12040ce7bce59'},
  {id:'sunhwa-pacific',name:'퍼시픽타워',english:'Pacific Tower',
    sign:'퍼시픽',wing:'P',tile:'-1_1',index:296,x:-440,z:570,deg:28,r:36,
    signMountCm:{0:[27,0],1:[0,31]},
    flags:20,previous:107.5,h:107.5,floors:23,base:9.33,roof:99.3,
    entry:[-23.29,0.51,0,-1],landing:[-1.63,0.79],
    labelOrigin:[-439.7,570.4],
    key:'e9fdc365bc284c6d69b6a70c3827a2006630c57208912ddec863115d20748846'},
  {id:'sunhwa-office',name:'순화타워',english:'Sunhwa Tower',
    sign:'순화타워',wing:'S',tile:'-2_1',index:36,x:-509,z:605,deg:30,r:28,
    signMountCm:{1:[0,31],3:[0,31],5:[0,31]},
    flags:48,previous:85.5,h:85.5,floors:20,base:8.49,roof:78.4,
    entry:[18.224,0.23,0.049,1],landing:[2.97,3.8],
    labelOrigin:[-505.7,603],
    key:'abb9ad9ef752ce9624783e208449a5f26138855eedddc3eb6e3029124aa8971e'},
  {id:'sunhwa-orange',name:'오렌지 센터',english:'Orange Center',
    sign:'오렌지',wing:'O',tile:'-1_1',index:297,x:-490,z:640,deg:30.25,r:34,
    flags:12,previous:78.9,h:78.9,floors:19,base:8.31,roof:72.5,
    entry:[21.339,-0.26,0.047,1],landing:[1.28,-1.01],
    labelOrigin:[-485.7,637.3],oldLabel:'오렌지라이프',noHlod:true,
    key:'de2c40c8aff6651d1dc171328f5ae4c0384d1e091ba0bc959661076234a32242'},
  {id:'sunhwa-fn',name:'에프엔타워 순화(FN TOWER SUNHWA)',english:'FN Tower Sunhwa',
    sign:'순화빌딩',wing:'F',tile:'-1_1',index:298,x:-463,z:677,deg:35,r:30,
    signMountCm:{2:[0,31],3:[0,31]},
    flags:12,previous:93.4,h:93.4,floors:20,base:9.04,roof:85.29,
    entry:[24.71,2.74,-0.008,1],landing:[-9.4,1.26],
    labelOrigin:[-459.9,675.1],oldLabel:'삼성 에스원',
    key:'2679d8dc46bebbb409b5ce5054488e0d4ce230f804f9ac41e270e997fab7661f'},
  {id:'sunhwa-bank',name:'에이취에스비씨빌딩',english:'HSBC Building',
    sign:'은행',wing:'H',tile:'-1_1',index:272,x:-434,z:716,deg:35.6,r:35,
    signMountCm:{1:[0,31],2:[0,31],3:[0,31]},
    flags:48,previous:79.80000000000001,h:79.8,floors:19,base:9.55,roof:73.1,
    entry:[18.964,-7.43,0.1577,1],landing:[-1.71,-6.7],
    labelOrigin:[-436.8,711.1],oldLabel:'HSBC 은행',noHlod:true,
    key:'2f75d20730ae3b3edc37277e78f5eb647125a218e531ffcfea5c7dc51c1b4bd4'},
];

for(const spec of towers){
  const site={...spec,gu:'중구',lobby:spec.index,ry:spec.deg*Math.PI/180,
    ground:heightAt,unitsPerMetre:180};
  const {asset,coll,far,walls,porch}=await sunhwa(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,packed,porch);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024);
  installHighrise({...site,porch},asset,coll,far,walls);
}
