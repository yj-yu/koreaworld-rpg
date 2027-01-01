// TP Tower in Yeouido and Centerfield in Yeoksam. TP Tower stood as a plain box,
// and the west tower of Centerfield as one block over its whole lot.
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installSlab, pruneSigns } from './lib/slab-site.mjs';
import { centerfield, tpTower } from './lib/centerfield-tp-tower.mjs';

const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
const world=(x,z,q)=>q.map(([a,b])=>[+(a+x).toFixed(1),+(b+z).toFixed(1)]);
// A far block over a rectangle given clockwise.
const block=([a,b,,d],y,h,color)=>{
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]), e=Math.hypot(d[0]-a[0],d[1]-a[1]);
  return [(b[0]+d[0])/2,y,(b[1]+d[1])/2,w,h-y,e,Math.atan2(-(b[1]-a[1])/w,(b[0]-a[0])/w),color].map((v,i)=>i<7?+v.toFixed(5):v);
};
{
  const x=-4875,z=4992,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),base=18.9;
  const site={
    id:'tp-tower',name:'TP타워',english:'TP Tower',gu:'영등포구',x,z,h:rel(base+221),r:135,
    corners:[[6.4,-54.2],[42.8,-8.2],[10.6,17.2],[-25.8,-28.7]],
    wing:[[33.5,2.4],[45.4,16.4],[9.2,44.1],[1.7,34.6],[-5.5,40],[-18,24.5],[-6.5,14.8],[10.9,17.6]],
    levels3:{foot:rel(base-4),ground:rel(base),low:rel(base+16),top:rel(base+220)},
    tile:'-10_9',
    pins:[{x:-4867,z:4974,h:220,name:'TP타워',english:'TP Tower'}],
    parcels:[{index:48,was:220,h:9,tint:[205,209,210],at:[-4875.07,4992.12],key:'52265ee35662386cc730cc94073847f93e4319d0231a30d9b033f940f8f86037',pts:world(x,z,[[6,-42],[31,-11],[9,6],[-16,-25]])}],
  };
  const {asset,coll}=await tpTower(site), L=site.levels3;
  report(site.name,asset);
  installSlab(site,asset,coll,[block(coll[0].pts,-5,L.ground+100,0xb3bbbe),block(coll[1].pts,L.ground+99,L.top,0xb7bfc2),block([[33,2],[45,16],[9,44],[-3,30]],-5,L.low,0xa9b0b0)],[2,2,2]);
}
{
  const x=5600,z=7000,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),low=46;
  const grid=[.9254,-.379], at=([t,n])=>[t*grid[0]-n*grid[1],t*grid[1]+n*grid[0]], rect=(l,a,r,b)=>[[l,a],[r,a],[r,b],[l,b]].map(at);
  const site={
    id:'centerfield',name:'센터필드',english:'Centerfield',gu:'강남구',x,z,h:rel(low+158.8),r:130,grid,
    towers:[
      {layers:[[-54,20,-34.4,56.4],[-34,22,-13.4,63.5],[-13,28,10,72.5]],foot:rel(60),entry:rel(67)},
      {layers:[[10,-53,22.8,-16.5],[23.2,-51.5,35.8,-13.5],[36.2,-50,49,-11]],foot:rel(42),entry:rel(58)},
    ],
    lows:[{foot:rel(43),top:rel(61),pts:[[-43.3,32.1],[-31.5,20.5],[-17.7,13.3],[-18.8,8.5],[10.7,-4.6],[14.1,-1.1],[28.2,-4.7],[36,13.9],[45.2,17.7],[52,16.3],[60.5,36.8],[48.4,43],[51,51],[41.2,59],[38.1,64],[43.6,77.3],[34.3,80.9],[29.1,68],[1.3,79.4],[-8.4,72.4],[-11.8,66.1],[-32.5,74.6],[-37.8,64.2],[-29.8,43.8],[-36.6,47.7]]}],
    sign:[[1,74.2],[-28,74.2]],
    levels3:{ground:rel(low),top:rel(low+158.6),sign:rel(54.6)},
    tile:'11_14',
    pins:[{x:5592,z:7041,h:159,name:'센터필드',english:'Centerfield'}],
    parcels:[{index:0,was:84,h:9,tint:[150,164,174],at:[5606.61,7035.39],key:'d72c5e61d0264c9a3f64979bebd563f73879200cdcebfa715a1a47287f2ece5f',pts:world(x,z,rect(-32,24,8,62))}],
    neighbours:[{tile:'11_13',parcels:[{index:41,was:159,h:9,tint:[150,164,174],at:[5620.92,6966.88],key:'b2553819b93a998c199576e0e12f88729747757344ab66df80473ba569b91bae',pts:world(x,z,rect(12,-49,47,-18))}]}],
  };
  const {asset,coll}=await centerfield(site), L=site.levels3;
  report(site.name,asset);
  installSlab(site,asset,coll,[block(rect(-54,24,10,64),-8,L.top-1,0x97a8b3),block(rect(10,-52,49,-13),-8,L.top-1,0x97a8b3),block(rect(-50,8,40,70),-8,rel(60),0x98a2a6)],[2,2,2]);
}
for(const tile of ['-10_9','11_14','11_13'])pruneSigns(tile);
