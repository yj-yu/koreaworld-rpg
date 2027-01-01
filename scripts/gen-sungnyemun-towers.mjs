// Four office towers around Sungnyemun in place of plain blocks: Shinhan Bank head office, Booyoung Taepyeong Building (the former
// Samsung Life building), Samsung Main Building and the Korea Chamber of Commerce and Industry.
// node scripts/gen-sungnyemun-towers.mjs --write | --check
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { inset } from './lib/hanok-roof.mjs';
import { hideParcels, installSlab, pruneSigns } from './lib/slab-site.mjs';
import { BANK, BANKRING, BELT, CENTRE, CHAMBER, CHAMBERRING, HALL, HOUSE, LIFE, LIFELOW, LIFERING, PODIUM, SAMSUNG, SAMSUNGLOW, SAMSUNGRING, SAMSUNGTOP, SHAFT, STEP, sungnyemunTowers } from './lib/sungnyemun-towers.mjs';
import { minAreaRect } from '../src/footprint-metrics.js';

const [x,z]=CENTRE, dem=heightAt(x,z), ground=+(44.95-dem).toFixed(2);
// The old lots stay inside the models as low blocks, so doors, addresses and collision keep their place.
const lot=(ring,d)=>inset(ring,d).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
const site={
  id:'sungnyemun-towers',name:'숭례문 업무지구',english:'Towers around Sungnyemun',gu:'중구',x,z,dem,ground,h:+(ground+HOUSE).toFixed(2),r:150,tile:'-1_1',
  pins:[
    {x:-299,z:608,h:BANK,name:'신한은행 본점',previous:'신한은행빌딩',english:'Shinhan Bank Head Office'},
    {x:-266,z:541,h:LIFE,name:'부영태평빌딩',previous:'부영빌딩',english:'Booyoung Taepyeong Building'},
    {x:-210,z:456,h:HOUSE,name:'삼성본관빌딩',english:'Samsung Main Building'},
    {x:-389,z:640,h:CHAMBER,name:'대한상공회의소',english:'Korea Chamber of Commerce and Industry'},
  ],
  oldLabel:[['대한상공회의소',-387.7,628.1],['삼성본관빌딩',-214.5,456.3],['부영빌딩',-266.7,546.5],['신한은행빌딩',-300.9,596.7]],
  parcels:[
    {index:100,was:87.2,h:9,tint:[172,172,170],at:[-299.19,598.37],key:'a10e5673502f7a0b796014d01bf4f7eb06fbd5210fb8e5d7ed24556b455a92e5',pts:lot(BANKRING,4)},
    {index:105,was:104.6,h:9,tint:[92,58,56],at:[-269.33,544.53],key:'a9a9bbfb029e280827702dca9e2cc07b181720a282d1d6b131363c6aa3c18600',pts:lot(LIFERING,4)},
    {index:158,was:76.2,h:9,tint:[108,124,128],at:[-393.07,621.18],key:'d52e8e8433987833488333a942e84138a9482b3233e2ef20e831437bd2fb0593',pts:lot(CHAMBERRING,5)},
  ],
  neighbours:[{tile:'-1_0',parcels:[{index:78,was:110.9,h:7.5,tint:[190,192,192],at:[-218.16,458.74],key:'c37efd3b357c1e0f098ccfd6d888c3c61c5db8c25b7f90eb21cd4a79c124f5fb',pts:lot(SAMSUNGRING,4)}]}],
};
// The low wing, the pavilion and two canopies that the model draws itself.
hideParcels('-1_1',[
  {index:103,key:'25faf5b06b5edbc67262a111b04cc509b63f72467359ba60ce1011aba3ddb1c0'},
  {index:104,key:'8af05aabccbd9b0b5c889cce1b27d01a2ba27424b70ca018877f76e6a0b92c06'},
  {index:302,key:'3bc368d59f753fe31d38b5f8c8449ad965b1f4e957dcb0b7e2dcad8c72b73af2'},
  {index:304,key:'c6752c0f5c6764a090b54cc4a7d6f9670a0c5a07d889b423eb12ebd2a985a898'},
]);
const {asset,coll}=await sungnyemunTowers(site), {buffer,tris,low}=asset;
console.log(site.name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
const far=(ring,h,color,foot=-5)=>{const {cx,cz,w,d,yaw}=minAreaRect(ring.flat());return [cx,foot<0?foot:ground+foot,cz,w-.6,foot<0?ground+h-foot:h-foot,d-.6,-yaw,color];};
installSlab(site,asset,coll,[
  far(BANKRING,BANK,0xa9a9a6), far(LIFERING,LIFE,0x4f3b3a), far(LIFELOW,PODIUM,0x4f3b3a),
  far(SAMSUNGRING,SAMSUNG,0xb4b5b4), far(SAMSUNGTOP,HOUSE,0xb8b9b8,SAMSUNG), far(SAMSUNGLOW,8.6,0x9a9c9c),
  far(CHAMBERRING,HALL,0x6d7f83), far(STEP,HALL+12,0x74868a,HALL), far(BELT,HALL+21.6,0x7e898b,HALL+12), far(SHAFT,CHAMBER,0x9c9ea0,HALL+21.6),
],[2,2,2,2,0,0,2,2,0,2]);
for(const tile of ['-1_0','-1_1'])pruneSigns(tile);
