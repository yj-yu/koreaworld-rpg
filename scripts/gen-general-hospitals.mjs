// Seoul St. Mary's Hospital and the main building of Seoul National University
// Hospital. St. Mary's stood as one cream block of 50 m, less than half its
// height. SNUH was a single dark glass block over its whole site.

import { gzipSync } from 'node:zlib';
import { heightAt } from './bake-props.mjs';
import { installSlab, hideParcels } from './lib/slab-site.mjs';
import { stMary, snuh, inset } from './lib/general-hospitals.mjs';

const report=(name,{buffer,tris,low})=>console.log(name,{tris,low,bytes:buffer.length,gzip:gzipSync(buffer).length});
const about=(x,z)=>([a,b])=>[+(a-x).toFixed(2),+(b-z).toFixed(2)];
// A far block along the line from a to b, d metres deep, to the right of it.
const slab=([ax,az],[bx,bz],d,y,h,color)=>{
  const l=Math.hypot(bx-ax,bz-az), ux=(bx-ax)/l, uz=(bz-az)/l;
  return [(ax+bx)/2-uz*d/2,y,(az+bz)/2+ux*d/2,l,h-y,d,Math.atan2(-uz,ux),color];
};
const only=process.argv.find(a=>a.startsWith('--only='))?.slice(7);
if(!only||only==='mary') {
  const x=2360,z=7188,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),at=about(x,z),base=20;
  const lot=[[2300.3,7153.5],[2323.2,7149.3],[2322.2,7143.8],[2402.1,7128.4],[2421.9,7235],[2416.5,7236],[2417.5,7241.1],[2335.3,7256],[2334,7248.8],[2318.2,7251.6],[2315.1,7234.6],[2311.8,7217.2]];
  const site={
    id:'seoul-st-marys-hospital',name:'서울성모병원',english:"Seoul St. Mary's Hospital",gu:'서초구',x,z,h:rel(base+113),r:95,
    lot:lot.map(at),skins:['white','terra','terra','terra','terra','terra','terra','terra','terra','white','white','white'],
    hall:[[2368.2,7135],[2366.3,7124],[2396,7118.6],[2398,7129.2]].map(at),
    corner:at([2300.3,7153.5]),axis:[.9839,-.1787],portal:[23.3,24],tower:[8,101,20,57],
    levels3:{ground:rel(base),foot:rel(base+6),orange:rel(base+35),crown:rel(base+42),portal:rel(base+46),sill:rel(base+42.5),head:rel(base+107),top:rel(base+113),floors:16},
    tile:'4_14',
    pins:[{x,z,h:113,name:'서울성모병원',english:"Seoul St. Mary's Hospital"}],
    parcels:[{index:24,was:49.9,h:38,tint:[186,186,176],at:[2379.63,7186.65],key:'1eda807ea0a888d552d65208e93b20b5a200f57d591cee33ac7647725a4553a6',pts:inset(lot,1.5).map(p=>p.map(v=>+v.toFixed(1)))}],
  };
  const {asset,coll,tower}=await stMary(site), L=site.levels3;
  report(site.name,asset);
  installSlab(site,asset,coll,[slab(tower[0],tower[1],37,-4,L.top,0x7f9dab)],[2]);
}
if(!only||only==='snuh') {
  const x=1851,z=-1452,dem=heightAt(x,z),rel=v=>+(v-dem).toFixed(2),at=about(x,z),base=41.6;
  hideParcels('3_-3',[
    {index:85,key:'31520d6cdd9184a4dfa0006d80b83192ba7bf07e1d76a3b7a8b1bd271f0c7d9a'},
    {index:106,key:'7ef599637b3448b28405f71cbdfd6dd87b681a6a2fc49068deb6c4a564abef99'},
  ]);
  const site={
    id:'snuh-main-building',name:'서울대학교병원 본관',english:'Seoul National University Hospital main building',gu:'종로구',x,z,h:rel(base+60),r:115,
    // Mapped outline of the tall wards, clockwise from the north west wing.
    ring:[[1795.7,-1491.6],[1812.6,-1501.8],[1833.9,-1465.6],[1840.3,-1465],[1840.2,-1508.1],[1863,-1508.1],[1862.8,-1465.3],[1868.2,-1462.4],[1892.3,-1503.1],[1907.8,-1493.5],[1888.6,-1455.4],[1911.4,-1420.2],[1891.8,-1409.1],[1871.9,-1445.5],[1865.9,-1442],[1837.8,-1442.2],[1833.2,-1444.6],[1812.5,-1409],[1796.1,-1418.8],[1815.8,-1455.4]].map(at),
    southEdge:14,
    arms:[[[1795.7,-1491.6],[1812.6,-1501.8],[1833.9,-1465.6],[1815.8,-1455.4]],[[1840.3,-1465],[1840.2,-1508.1],[1863,-1508.1],[1862.8,-1465.3]],[[1868.2,-1462.4],[1892.3,-1503.1],[1907.8,-1493.5],[1888.6,-1455.4]],
      [[1888.6,-1455.4],[1911.4,-1420.2],[1891.8,-1409.1],[1871.9,-1445.5]],[[1833.2,-1444.6],[1812.5,-1409],[1796.1,-1418.8],[1815.8,-1455.4]],[[1815.8,-1455.4],[1833.9,-1465.6],[1868.2,-1462.4],[1888.6,-1455.4],[1865.9,-1442],[1837.8,-1442.2]]].map(q=>q.map(at)),
    bow:[[1888.6,-1415],[1879.3,-1411.3],[1870.2,-1408.5],[1857.1,-1406.6],[1845.9,-1406.8],[1833.6,-1408.5],[1824.7,-1411.3],[1816.2,-1413.8]].map(at),
    bowBack:[[1833.2,-1444],[1837.8,-1441.6],[1865.9,-1441.4],[1872,-1445]].map(at),
    plant:[[[[1840,-1460],[1862,-1460],[1862,-1450],[1840,-1450]],5.2],[[[1846,-1505],[1857,-1505],[1857,-1497],[1846,-1497]],3]].map(([q,h])=>[q.map(at),h]),
    wings:[[[1777.6,-1505.3],[1795.6,-1505.2],[1795.7,-1491.6],[1815.8,-1455.4],[1797.9,-1422],[1759.1,-1422.5],[1758.7,-1458.8],[1771.2,-1458.9],[1771.3,-1474.1],[1763.8,-1472.9],[1761.7,-1488.2],[1777.6,-1490.7]],
      [[1905.3,-1497],[1905,-1511.9],[1930.5,-1512.4],[1934.2,-1510.7],[1950.5,-1510.6],[1951.1,-1466.5],[1943.6,-1466.5],[1943.6,-1451.3],[1938.2,-1440],[1926,-1417.6],[1926,-1411],[1907.5,-1410.8],[1911.4,-1420.2],[1888.6,-1455.4],[1907.8,-1491.2]]].map(q=>q.map(at)),
    wingTop:rel(base+14),
    levels3:{ground:rel(base),sill:rel(base+14),head:rel(base+49.4),top:rel(base+54.5),hub:rel(base+60),low:18.5,floors:9},
    tile:'3_-3',
    pins:[{x,z,h:60,name:'서울대학교병원 본관',english:'Seoul National University Hospital main building'}],
    parcels:[{index:108,was:54.5,h:50,tint:[206,206,202],at:[1859.33,-1454.84],key:'05d149b73e24e8468199654ab10e19387afd65a308fbf0fe75b10d7dbc05a3cf',pts:[[1842,-1462],[1860,-1462],[1860,-1445],[1842,-1445]]}],
  };
  const {asset,coll}=await snuh(site), T=site.levels3.top, r=site.ring;
  report(site.name,asset);
  installSlab(site,asset,coll,[slab(r[0],r[1],42,-4,T,0xd6d6d2),slab(r[4],r[5],64,-4,T,0xd6d6d2),slab(r[8],r[9],42,-4,T,0xd6d6d2),slab(r[11],r[12],41,-4,T,0xd6d6d2),slab(r[17],r[18],41,-4,T,0xd6d6d2),
    // The middle block with the name rises over the wings.
    slab(at([1839,-1460]),at([1865,-1460]),18,-4,site.levels3.hub,0xd6d6d2)],[2,2,2,2,2,2]);
}
