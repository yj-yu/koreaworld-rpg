// Opposite Gongdeok Station. Each street shell has its own address
// and lift. The two helipads line up in world space despite the slope.
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {decodeTerrainTile} from '../src/chunk-format.js';
import {sampleTri} from '../src/streamer.js';
import {gongdeokGrade} from './lib/gongdeok-grade.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {president} from './lib/gongdeok-president.mjs';

const terrain=decodeTerrainTile(gongdeokGrade(readFileSync('public/chunks/height_-3_2.bin')));
const {heights,n,x0,z0,cell,cover}=terrain;
const heightAt=(x,z)=>sampleTri(heights,n,n,x0,z0,cell,x,z,cover);

const letters={
  호:'30 70/12 92/33 73 84 75 35 24 33/56 59/19 99',
  텔:'41 11 15 45/13 43/43 63/61 65/81 85/26 86 88 28 2a 8a',
};
const pair=[
  {unit:101,x:-2446,z:2409,previousName:'롯데캐슬 프레지던트',
    flags:40,index:216,kind:1,previous:152.5,axis:[-28.59,10.96],
    skylineCenter:[-2446.04834,2409.3064],door:4,
    key:'673f216417b35ad33a9dc63fd24e6efccb94834089189074f7cba3182559aa13'},
  {unit:102,x:-2394,z:2375,addPin:true,
    flags:4,index:214,kind:3,previous:114.80000000000001,axis:[28.45,-11.22],
    signMountCm:{15:[6,0]},
    door:8,key:'bd20cc536c8943fd9e44f140f876c1c9157e1298f3e23b0d0a2b2ea227cb6ac9'},
];
const ry=14.4*Math.PI/180,c=Math.cos(ry),s=Math.sin(ry);
for(const t of pair){
  const {unit,x,z}=t,dem=heightAt(x,z);
  const u=x+2417.72,v=z-2393.08;
  const site={...t,id:'gongdeok-president-'+unit,
    name:'롯데캐슬 프레지던트 '+unit+'동',english:'Lotte Castle President '+unit,
    gu:'마포구',sign:String(unit),letters,tile:'-5_4',lobby:t.index,ry,
    ground:heightAt,unitsPerMetre:180,r:56,
    origin:[c*u-s*v,c*v+s*u],floors:40,dem,
    base:+(43.1-dem).toFixed(3),h:+(163.5-dem).toFixed(3),
  };
  const {asset,coll,far,walls,porch,landing}=await president(site);
  const packed=gzipSync(asset.buffer).length;
  console.log(site.name,asset.tris,asset.buffer.length,packed,site.h,porch);
  assert.ok(asset.tris<=10500&&asset.buffer.length<=440*1024&&packed<=195*1024);
  installHighrise({...site,porch,landing},asset,coll,far,walls,gongdeokGrade);
}
