// The two tall buildings of the Public Prosecution Service in Seocho-dong. The
// main office was a plain block. The Seoul Central office was one block of
// 72 m over its whole site, where only a slab 20 m deep is that tall.
import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installSlab } from './lib/slab-site.mjs';
import { inset } from './lib/hanok-roof.mjs';
import { mainOffice, centralOffice } from './lib/seocho-prosecution.mjs';

const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
const about=(x,z)=>([a,b])=>[+(a-x).toFixed(2),+(b-z).toFixed(2)];
// A far block over a rectangle given clockwise.
const block=([a,b,,d],h,color)=>{
  const w=Math.hypot(b[0]-a[0],b[1]-a[1]), e=Math.hypot(d[0]-a[0],d[1]-a[1]);
  return [(b[0]+d[0])/2,-6,(b[1]+d[1])/2,w,h+6,e,Math.atan2(-(b[1]-a[1])/w,(b[0]-a[0])/w),color].map((v,i)=>i<7?+v.toFixed(5):v);
};
{
  const x=2403,z=8051,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),at=about(x,z),base=dem;
  const ring=[[2362.1,8057],[2436.1,8024.6],[2445.3,8045.8],[2370.9,8077.3]];
  const site={
    id:'prosecution-main-office',name:'공소청 본관',english:'Public Prosecution Service main office',gu:'서초구',x,z,h:rel(base+71.4),r:60,
    ring:ring.map(at),
    levels3:{ground:rel(base),lobby:rel(base+5.6),base:rel(base+10.9),first:rel(base+19.2),pitch:4.02,crown:rel(base+59.4),top:rel(base+71.4)},
    tile:'4_16',
    pins:[{x,z,h:71,name:'공소청 본관',english:'Public Prosecution Service main office'}],
    parcels:[{index:50,was:71.4,h:30,tint:[214,208,202],at:[2395.97,8052.28],key:'d620ebe3ca9e43e625a3e0801c1e054381df479dc3c79d90a44a0f6c7eb28943',pts:inset(ring,4).map(p=>p.map(v=>+v.toFixed(1)))}],
  };
  const {asset,coll}=await mainOffice(site);
  report(site.name,asset);
  installSlab(site,asset,coll,[block(site.ring,site.levels3.top,0xd2cbc6)],[2]);
}
{
  const x=2655,z=7924,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),at=about(x,z),base=44.4;
  const ring=[[2601.8,7932.7],[2700.3,7896.1],[2707.3,7914.9],[2608.7,7951.4]].map(at);
  const site={
    id:'seoul-central-prosecution',name:'서울중앙공소청',english:'Seoul Central District Public Prosecution Office',gu:'서초구',x,z,h:rel(base+72.4),r:75,
    ring, plant:[[[2640,7922.5],[2664,7913.6],[2667,7921.6],[2643,7930.5]].map(at)],
    levels3:{ground:rel(base),foot:rel(base+10),first:rel(base+17.4),pitch:3.9,rows:11,top:rel(base+72.4)},
    tile:'5_15',
    pins:[{x,z,h:72,name:'서울중앙공소청',english:'Seoul Central District Public Prosecution Office'}],
    parcels:[{index:28,was:72.4,h:15,tint:[128,120,106],at:[2651.95,7914.82],key:'fc374e9a645fae26d986328a98120cec04bdb8d4e625ec088e2b1a3a1dcb82ab'}],
  };
  const {asset,coll}=await centralOffice(site);
  report(site.name,asset);
  installSlab(site,asset,coll,[block(ring,site.levels3.top,0x7d7464)],[2]);
}
