// Mapo-gu and Dobong-gu district offices. Each whole site stood as one block
// of the height of its tower: 58 m over 6,300 m2 and 86 m over 5,800 m2.
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installSlab, pruneSigns } from './lib/slab-site.mjs';
import { mapoOffice, dobongOffice } from './lib/district-offices.mjs';

const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
const about=(x,z)=>([a,b])=>[+(a-x).toFixed(2),+(b-z).toFixed(2)];
// A far block over a rectangle given clockwise.
const block=([a,b,,d],h,color)=>{
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]), e=Math.hypot(d[0]-a[0],d[1]-a[1]);
  return [(b[0]+d[0])/2,-6,(b[1]+d[1])/2,w,h+6,e,Math.atan2(-(b[1]-a[1])/w,(b[0]-a[0])/w),color].map((v,i)=>i<7?+v.toFixed(5):v);
};
{
  const x=-6745,z=35,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),at=about(x,z),base=16;
  const north=[-6786.6,-9.9], south=[-6801,9.8], tip=[-6712.9,43.9];
  const site={
    id:'mapo-gu-office',name:'마포구청',english:'Mapo-gu Office',gu:'마포구',x,z,h:rel(base+57.9),r:85,
    north:at(north),south:at(south),tip:at(tip),bar:[north,tip,south].map(at),
    hall:[[-6769.5,27.6],[-6712.9,43.9],[-6721.7,61.9],[-6735.6,55],[-6764.8,41.1],[-6774,36.6]].map(at),
    council:[[-6816.1,37.9],[-6806.4,15.6],[-6771.2,30.9],[-6774,36.6],[-6764.8,41.1],[-6771.8,57.1]].map(at),
    east:[[-6735.6,55],[-6721.7,61.9],[-6707.3,68.7],[-6719.3,83.8],[-6743.8,72.2]].map(at),
    youth:[[-6727.5,32.5],[-6711.9,18.9],[-6674.3,53.6],[-6683.2,64.1],[-6712.9,43.9]].map(at),
    levels3:{ground:rel(base),deck:rel(base+18.4),hall:rel(base+18),council:rel(base+13.6),east:rel(base+11),youth:rel(base+15),top:rel(base+57.9),floors:9},
    tile:'-14_0',
    pins:[{x,z,h:58,name:'마포구청',previous:'마포구청,마포구의회,마포구보건소',english:'Mapo-gu Office'}],
    // The nursing home behind has five storeys, not 43 m.
    parcels:[
      {index:37,was:57.9,h:10,tint:[150,168,176],at:[-6739.45,37.25],key:'f3d069cf5f787c31ceaddf5fba16e109a5f7b7799d8ea5e5429141d3fc310d1f',pts:[[-6783,2],[-6748,27],[-6756,33],[-6789,9]]},
      {index:38,was:42.8,h:19,tint:[186,180,170],at:[-6662.34,3.79],key:'c6f06a3f1bffa2dfe1c68684241c707d842eb2473038acc6f7454016bf6cad4a'},
    ],
    neighbours:[{tile:'-14_-1',parcels:[{index:9,was:42,h:19,tint:[186,180,170],at:[-6714.06,-14.01],key:'3a0d2eb506abb31b4ddd60a5fa63a382c5bb50190cbd7160e4e87043600c880d'}]}],
  };
  const {asset,coll}=await mapoOffice(site), L=site.levels3;
  report(site.name,asset);
  // The bar tapers: two far blocks, the wide west half and the point.
  const mix=(p,q,t)=>p.map((v,i)=>+(v+(q[i]-v)*t).toFixed(2)), n=site.north, s=site.south, t=site.tip;
  installSlab(site,asset,coll,[block([mix(n,t,.07),mix(n,t,.5),t,mix(s,t,.2)],L.top,0x9fb0b4),block([mix(n,t,.5),mix(n,t,.92),t,mix(s,t,.66)],L.top,0xa6b9be)],[2,2]);
}
{
  const x=6094,z=-11336,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),base=30;
  // Metres along the north wall and back from it, from the north west corner.
  const at=([a,b])=>[+(6044.2+.9955*a-.0948*b-x).toFixed(2),+(-11382.8+.0948*a+.9955*b-z).toFixed(2)];
  const box=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]].map(at);
  const site={
    id:'dobong-gu-office',name:'도봉구청',english:'Dobong-gu Office',gu:'도봉구',x,z,h:rel(base+85.6),r:85,
    tower:box(64,17,98.5,41.3),plant:box(84,19,97,30),frame:[2,3],
    wing:box(.3,0,48.5,24.8),slats:box(2,2,24,17),mid:[[48.5,0],[105.5,0],[105.4,24.6],[100.3,24.7],[100.3,41.5],[89.7,41.7],[89.7,46],[48.6,46]].map(at),
    southBody:[[46,46],[89.7,46],[89.7,55.3],[98.2,54.4],[97.8,74],[94,82.9],[38.5,82.4],[38.4,60]].map(at),
    drum:Array.from({length:20},(_,i)=>[45.6+14.3*Math.cos(i*Math.PI/10),58.7+14.3*Math.sin(i*Math.PI/10)]).map(at),
    porch:box(36,27,48.4,41),
    levels3:{ground:rel(base),wing:rel(base+16),mid:rel(base+14),south:rel(base+13),drum:rel(base+17),tower:rel(base+15.4),crown:rel(base+77.2),top:rel(base+85.6),rows:16},
    tile:'12_-23',
    pins:[{x,z,h:86,name:'도봉구청',previous:'도봉구종합청사',english:'Dobong-gu Office'}],
    parcels:[{index:0,was:85.6,h:9,tint:[196,190,187],at:[6089.43,-11333.69],key:'73d7299ac6079dcb5e4c833bdb1b3d31e3d147275fd09cb605207e8cf07fa2fc',pts:[[52,5],[86,5],[86,38],[52,38]].map(at).map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)])}],
  };
  const {asset,coll}=await dobongOffice(site), L=site.levels3;
  report(site.name,asset);
  installSlab(site,asset,coll,[block(site.tower,L.top,0xb9b6b6),block(site.wing,L.wing,0xc4bfbb),block(box(48.5,1,99,82),L.south,0xbab6b2)],[2,2,2]);
}
// Shop signs that hung on the old blocks.
for(const tile of ['-14_0','-14_-1','12_-23'])pruneSigns(tile);
