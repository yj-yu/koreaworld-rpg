// Seoul Shilla with its Yeongbingwan guest house, and Grand Hyatt Seoul.
// Both lots used to be extruded whole to the height of the tower.
import assert from 'node:assert/strict';
import { gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { heightAt } from './bake-props.mjs';
import { installSlab } from './lib/slab-site.mjs';
import { shilla, hyatt, inset, simplify } from './lib/namsan-hotels.mjs';

const plan=JSON.parse(readFileSync(new URL('./lib/shilla-plan.json',import.meta.url)));
const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});

{
  const x=2394.6,z=1166.6,dem=heightAt(x,z), rel=v=>+(v-dem).toFixed(2);
  const guest=[2492,1118], gate=[2495,1153];
  const site={
    id:'shilla-seoul',name:'서울신라호텔',english:'The Shilla Seoul',gu:'중구',x,z,h:83.2,r:140,
    podium:rel(59.08+9), signSide:1, open:[0,1,2,3,11],
    // Mapped building part: 20 floors, 78.5 m, with a part of 83.2 m behind the name.
    tower:[[-14.9,-46.4],[-8,-46.9],[-8.2,-49.2],[.5,-49.8],[4,-6.7],[10.7,-7.2],[16.4,67.6],[9.5,68.1],[9.7,70.9],[1.8,71.5],[-1.8,24.6],[-9.5,25.2]],
    crown:[[-8.2,-49.2],[.5,-49.8],[9.5,68.2],[9.7,70.9],[1.8,71.5]],
    facades:{
      2:{bays:1,span:l=>[l/2-2.15,l/2+2.15],extra:3},
      3:{bays:10,span:l=>[1.2,l-.1],shaft:9,extra:3},
      5:{bays:16,span:l=>[3.4,l-1.8]},
      8:{bays:1,span:l=>[l/2-2.15,l/2+2.15]},
      9:{bays:10,span:l=>[1.8,l-1.4]},
      11:{bays:16,span:l=>[1.4,l-1.6]},
    },
    wing:[[14.4,-9.1],[62.9,-12.6],[64.4,10.9],[15.9,14.4]],
    floors:{guest:[rel(53.9),rel(52)],gate:[rel(56.75),rel(54)]},
    eaves:{guest:4.3,gate:4.7}, pitch:{guest:.72,gate:.74},
    tile:'4_2', oldLabel:'서울신라호텔',
    // The pond by the guest house stood on a false 15 m peak of the grid.
    levels:[[2420,1110,53.9,53.2],[2430,1110,55.6,53.1],[2430,1120,65.5,53.1],[2440,1120,65.8,53.1],[2440,1130,68.1,53.2]],
    pins:[
      {x,z,h:83,name:'서울신라호텔',english:'The Shilla Seoul'},
      {x:guest[0],z:guest[1],h:9,name:'서울신라호텔 영빈관',english:'The Shilla Seoul Yeongbingwan guest house'},
    ],
    parcels:[
      {index:13,was:88,h:9,tint:[134,91,65],at:[2397.17,1204.7],key:'2237eccf43e2dd347df49ba84ec430a5925420ef805cb9ba9745fbbb305303d0'},
      {index:15,was:77,h:3,at:[2491.99,1118.18],pts:inset(simplify(plan.guest.outline,.75),2.7),key:'ab0359dd5cd4121da7c66a14bed45126c58a8630fe73685c9c4e0bea5ee9efc9'},
      {index:16,was:12,h:3,at:[2495.65,1155.04],pts:inset(simplify(plan.gate.outline,.75),2.7),key:'d1b7790f984524307776f9ee24d23f9a9c2d4a87bf050366ba68b8306d87cc55'},
    ],
  };
  const {asset,coll}=await shilla(site,plan);
  report(site.name,asset);
  assert.ok(asset.tris<24000 && asset.low<14000);
  const brick=0x8a4c33,ry=.083;
  const roofs=[[74,.6,-52,17,4.6,30],[118,.6,-48,17,4.6,34],[98,.6,-61,33,4.6,16],[99,3.4,-14,47,4.6,17]];
  installSlab(site,asset,coll,[
    [-4.3,-5,-11.2,15.6,83.5,73.5,ry,brick],[6.4,-5,32.3,15.2,83.5,77,ry,brick],
    [.9,78.5,10.8,8.6,4.7,120,ry,brick],
    ...roofs.map(([a,y,b,w,h,d])=>[a,-5,b,w,h+y+5,d,.08,0x66706f]),
  ],[10,10,0,0,0,0,0]);
}
{
  const x=1702.8,z=3012.8,dem=heightAt(x,z), rel=v=>+(v-dem).toFixed(2);
  const site={
    id:'grand-hyatt-seoul',name:'그랜드 하얏트 서울',english:'Grand Hyatt Seoul',gu:'용산구',x,z,h:81.6,r:105,
    podium:rel(102.9+10), top:72, ground:rel(100.5), drive:rel(102),
    front:[[-42.9,28.3],[-6.6,-12.2],[47.2,-41.6]], back:[[56.6,-25.5],[7.6,.6],[-27.1,39.8]],
    sign:{from:8,to:14,depth:5,h:9.6},
    hall:[[-24,-69.9],[1.9,-34.9]], door:0,
    // Podium roof, read off an aerial picture by eye: about 1 m in plan. The
    // heights above the roof are estimates. The membrane is the lot drawn in by half a metre.
    membrane:[[-24.9,61.7],[-43.8,50.1],[-46.7,54.3],[-34.3,62.3],[-36.5,67.5],[-58.6,52.7],[-69.7,42.9],[-69.2,41.2],[-66.9,42.4],[-64,37.1],[-78,28.5],[-67.7,12],[-96.4,-8.8],[-92,-13.7],[-93.9,-15.5],[-87.3,-23.9],[-85.1,-22.2],[-81.1,-27.4],[-80.2,-26.3],[-58.2,-49.4],[-59.5,-50.7],[-52.6,-56.1],[-55.2,-61],[-46.8,-68.1],[-42.3,-65.7],[-36.2,-70.6],[-30.7,-63.7],[-24.1,-69.2],[1.8,-34.2],[26.3,-50.8],[47.6,-62],[46.7,-63.8],[48.5,-64.7],[53.9,-52.5],[54.6,-52.8],[62.4,-34],[68.7,-36.8],[74.9,-22.6],[71.3,-20.9],[76.5,-9.9],[60.6,-1.5],[59.3,-3.5],[51.9,1.1],[50,-1.7],[33.9,9.4],[36.5,14.5],[36.5,20.5],[34.2,24],[35.2,25.4],[29.1,30.4],[28.7,34.8],[27,38.8],[19.2,45.5],[15.7,46.3],[11.4,45.5],[5.9,40],[0.1,41.3],[-4.4,48.7],[-11.3,43.2],[-21.5,55.7]],
    ballroom:[[-20.9,28],[-1.4,5.9],[12.3,16.6],[-10.2,38.6]], ballroomTop:1.5,
    glazed:[
      {pts:[[30.6,7.4],[47.4,-5.2],[49.2,-2.7],[32.4,9.4]],h:.5,ridge:.9},
      {pts:[[-28.2,47],[-17.3,34.6],[-10.6,40.2],[-21.4,53]],h:.35},
      {pts:[[11.4,8.8],[18.7,2.8],[23.6,7.2],[15.4,14.6]],h:.35},
    ],
    step:[[21.8,.7],[45.5,-16.6],[65,-27.7]],
    houses:[
      [[-56,36.5],8,5.4,3.2,[.8,.6],0xbab8b0,0x9c9b95],[[-50.8,40.4],4.6,2.6,1.5,[.8,.6],0xd6d4ca,0xe2e0d8],
      [[-72,-14.6],3.4,3.4,1.2,[.7,-.7],0x8c8f8e,0xa3a5a1],[[-60,-5.4],3.4,3.4,1.2,[.7,-.7],0x8c8f8e,0xa3a5a1],
      [[-44,-54],5,3,1.8,[.7,-.7],0x8c8f8e,0xa3a5a1],
    ],
    beds:[[55.4,-12.6],[60.6,-16],[65.8,-19.4],[58.6,-7.4],[63.8,-10.8],[69,-14.2]],
    tile:'3_6',
    pins:[{x,z,h:72,name:'그랜드 하얏트 서울',english:'Grand Hyatt Seoul',previous:'하얏트 호텔 (부속 나,다,마,바,사)'}],
    parcels:[{index:312,was:71.6,h:10,tint:[142,132,121],at:[1695.26,3012.82],key:'9f6c75cc6124c34f825d610fd47266863fb302aff3a17034bdd79bf818fbbbbd'}],
  };
  const {asset,coll,outer,inner}=await hyatt(site);
  report(site.name,asset);
  assert.ok(asset.tris<12000);
  // Three chords keep the curve of the glass wall in the skyline.
  const n=outer.length-1, slabs=[0,1,2].map(i=>{
    const [a,b]=[outer[i*n/3],outer[(i+1)*n/3]],[c,d]=[inner[n-(i+1)*n/3],inner[n-i*n/3]];
    const w=Math.hypot(b[0]-a[0],b[1]-a[1]),X=(a[0]+b[0]+c[0]+d[0])/4,Z=(a[1]+b[1]+c[1]+d[1])/4;
    return [X,-7,Z,w+1.5,site.top+7,17,Math.atan2(a[1]-b[1],b[0]-a[0]),0x8fb0c6];
  });
  const [p,q]=[outer[site.sign.from],outer[site.sign.to]],ry=Math.atan2(p[1]-q[1],q[0]-p[0]);
  installSlab(site,asset,coll,[...slabs,
    [(p[0]+q[0])/2+Math.sin(ry)*2.6,site.top,(p[1]+q[1])/2+Math.cos(ry)*2.6,Math.hypot(q[0]-p[0],q[1]-p[1]),site.sign.h,5,ry,0x3a3c40]],[2,2,2,0]);
}
