// Severance Hospital main building and Yonsei Cancer Center, Sinchon.
// The main lot used to be extruded whole to 104 m. The cancer centre stood on
// the outline of an older building, at half its height.

import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installSlab, hideParcels } from './lib/slab-site.mjs';
import { severance, cancer } from './lib/severance-towers.mjs';

const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
const about=(x,z)=>([a,b])=>[+(a-x).toFixed(2),+(b-z).toFixed(2)];
// Three chords keep a curved front in the skyline.
function chords(front,depth,y,h,color) {
  const n=front.length-1;
  return Array.from({length:3},(_,i)=>{
    const a=front[Math.round(i*n/3)],b=front[Math.round((i+1)*n/3)],l=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ry=Math.atan2(a[1]-b[1],b[0]-a[0]),ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;
    return [(a[0]+b[0])/2-uz*depth/2,y,(a[1]+b[1])/2+ux*depth/2,l+1,h-y,depth,ry,color];
  });
}
{
  const x=-3284,z=484,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),at=about(x,z),base=44;
  const site={
    id:'severance-hospital',name:'세브란스병원 본관',english:'Severance Hospital main building',gu:'서대문구',x,z,h:rel(base+101.2),r:95,
    front:[[-3343,466],[-3294.4,502],[-3238,524]].map(at),depth:30,
    levels3:{foot:rel(base+22)-.2,sill:rel(base+28),head:rel(base+90.7),top:rel(base+101.2),floors:14},
    tile:'-7_0', oldLabel:'세브란스병원 본관',
    pins:[{x,z,h:104,name:'세브란스병원 본관',english:'Severance Hospital main building'}],
    parcels:[{index:40,was:104,h:22,tint:[196,194,188],at:[-3273.82,461.57],key:'590aa2ac0e8a1bb39d58f17657f2ae6056466833f9a8e546d803cb001cdd428a'}],
  };
  const {asset,coll,ring}=await severance(site);
  report(site.name,asset);
  installSlab(site,asset,coll,chords(ring.slice(0,11),29,-4,site.levels3.top,0xb9c2cc),[2,2,2]);
}
{
  const x=-3464,z=586,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),at=about(x,z),base=35.6;
  const lot=[[-3460,553],[-3442,573],[-3434,581],[-3428,576],[-3422,583],[-3416,597],[-3481,651],[-3503,625],[-3505,622],[-3525,632],[-3533,620],[-3513,603],[-3516,599]];
  // Two small houses from before the centre was built stand inside its podium.
  hideParcels('-7_1',[
    {index:163,key:'f9fb8adc26ed2a529ad132405ea7b0b78a254a3b854424bea7113812cea08ab5'},
    {index:164,key:'edda630ca28efe5ab90d311ae2566a96d33cc29f92985150d519b1aedc6dc534'},
  ]);
  const site={
    id:'yonsei-cancer-center',name:'연세암병원',english:'Yonsei Cancer Center',gu:'서대문구',x,z,h:rel(base+83),r:95,
    front:[[-3508,592.5],[-3499,601],[-3464,607],[-3419.5,600]].map(at),back:[[-3486,575],[-3461,558],[-3441,575],[-3422,583.5]].map(at),
    levels3:{ground:rel(base),foot:rel(base+31),sill:rel(base+38),head:rel(base+74),top:rel(base+82.5),floors:8},
    lot:lot.map(at),skins:['tan','tan','tan','tan','tan','mix','blue','blue','tan','tan','tan','tan','tan'],
    tile:'-7_1', oldLabel:'연세 암병원',
    pins:[{x,z,h:83,name:'연세암병원',english:'Yonsei Cancer Center',previous:'연세 암병원'}],
    parcels:[{index:174,was:45.8,h:31,tint:[134,160,164],at:[-3479.33,583.55],key:'e2fd79dba78e51a7b476b4fa293eab62c07ca1370e740f7724c423dacc19d26a',pts:lot},],
  };
  const {asset,coll,ring}=await cancer(site);
  report(site.name,asset);
  installSlab(site,asset,coll,chords(ring.slice(0,9),30,-4,site.levels3.top,0xa9bccd),[2,2,2]);
}
