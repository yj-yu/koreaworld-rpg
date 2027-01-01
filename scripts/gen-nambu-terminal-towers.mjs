// Six buildings south of Seoul Nambu Bus Terminal. Three parcels had
// the same broken search label. Use compass directions for those wings
// instead of assigning apartment numbers that cannot be verified.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {nambuTower} from './lib/nambu-terminal-towers.mjs';

const sites=[
  {id:'seocho-kukje-electronics',wing:'kukje-electronics',name:'국제전자센터',english:'Kukje Electronics Center',
    index:165,tile:'7_18',x:3516,z:9049,angle:16.25,flags:40,kind:3,previous:116.2,
    floors:26,h:116.2,door:11,sign:'국제전자',landing:[2.21,26],r:59,base:10.18,
    labelOrigin:[3510.8,9069.2],
    key:'c443c0f2a3dfe2c252833068a8da3bfba703385c289ba020a39cf2ca40309c6f'},
  {id:'seocho-univill',wing:'univill',name:'래미안 서초유니빌',english:'Raemian Seocho Univill',
    index:1,tile:'6_18',x:3442,z:9067,angle:26.5,flags:56,kind:1,previous:81.10000000000001,
    floors:24,h:81.1,door:11,sign:'유니빌',landing:[-6.1,27.3],r:49,base:8.46,
    key:'5622f9428e0a544a34d31731c38ecfb47be0f8e0cf9419ce56cf08189717d32c'},
  {id:'seocho-platinum',wing:'platinum',name:'쌍용플래티넘',english:'Ssangyong Platinum',
    index:2,tile:'6_18',x:3466,z:9141,angle:26.6,flags:16,kind:1,previous:83.10000000000001,
    floors:21,h:83.1,door:4,sign:'플래티넘',landing:[1,8],r:43,base:9.4,
    addPin:true,labelOrigin:[3473.1,9147.5],
    key:'d9d5675993809e52052b5739ca4960414f0b2e6a4151e9b69dc10eaaa44ea460'},
  {id:'seocho-the-sharp-west',wing:'the-sharp-west',name:'더샵서초 서관',english:'The Sharp Seocho West',
    index:169,tile:'7_18',x:3511,z:9133,angle:26.8,flags:16,kind:3,previous:102,
    floors:31,h:102,door:5,sign:'서',landing:[6.4,-1.35],r:32,base:7.98,
    previousName:'더?서초',
    key:'904c4d9e8e832ca98633f4753e431ecd7cf0f9952900ecf76c2fa302d986ae1c'},
  {id:'seocho-the-sharp-north',wing:'the-sharp-north',name:'더샵서초 북관',english:'The Sharp Seocho North',
    index:170,tile:'7_18',x:3560,z:9116,angle:21.8,flags:16,kind:1,previous:97.5,
    floors:32,h:97.5,door:2,sign:'북',landing:[3.4,2.44],r:33,base:8.2,
    previousName:'더?서초',
    key:'8191e18878058134fa16615c7c535a7cc77cab6231096f5c33c22070d3d94ce3'},
  {id:'seocho-the-sharp-east',wing:'the-sharp-east',name:'더샵서초 동관',english:'The Sharp Seocho East',
    index:171,tile:'7_18',x:3576,z:9162,angle:16.2,flags:12,kind:1,previous:91.5,
    floors:30,h:91.5,door:7,sign:'동',landing:[-1.2,0.15],r:42,base:8.33,
    previousName:'더?서초',
    key:'d319ff5989179f8df0d9940b176cb008fcb327ffe221be1c516cd6deb711302c'},
];

for(const block of sites){
  const site={...block,lobby:block.index,ground:heightAt,ry:block.angle*Math.PI/180,
    gu:'서초구',unitsPerMetre:180,letters:{
      // Short place names for wayfinding. Use all eleven rows in 빌 and
      // 플 to leave a clear gap between the three bars of the final ㄹ.
      유:'31 71 82 84 75 35 24 22 31/17 97/37 3a/77 7a',
      니:'12 18 68/81 8a',
      빌:'10 14 54 50/12 52/80 84/26 86 88 28 2a 8a',
      플:'10 90/30 32/70 72/12 92/14 94/26 86 88 28 2a 8a',
      래:'11 41 45 15 19 49/61 6a/65 95/91 9a',
      티:'51 11 19 59/15 55/81 8a',
      넘:'11 15 55/53 83/81 85/27 87 8a 2a 27',
      제:'11 51/31 34 16/34 56/44 64/61 69/81 8a',
      전:'11 51/31 34 16/34 56/54 84/81 87/28 2a 8a',
      자:'11 51/31 35 19/35 59/71 7a/75 95',
      서:'31 35 19/35 59/55 85/81 8a',
      북:'21 24 84 81/22 82/16 96/56 58/28 88 8a',
      동:'81 21 24 84/54 56/16 96/37 67 78 79 6a 3a 29 28 37',
    }};
  const {asset,coll,far,walls,doors}=await nambuTower(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,packed,doors[0]);
  assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && packed<196*1024,site.id);
  assert.equal(doors.length,1);
  installHighrise({...site,porch:doors[0]},asset,coll,far,walls);
}
