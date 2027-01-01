// Two on-demand navigation resources. The crossing test must agree with
// codeAt even on the islands. No terrain, models or demographics here.
import { readFileSync as read, writeFileSync as write } from 'node:fs';
import { inflateRawSync, deflateRawSync } from 'node:zlib';
import { seaWalk } from '../../public/app-ext/north-land.js';
const url = name => new URL('../../public/'+name,import.meta.url);
const world = name => inflateRawSync(read(url('north/'+name+'.bin')));
const grid=world('surface');
const nx=grid.readUInt16LE(12)*8, nz=grid.readUInt16LE(14)*8;
const bytes=grid.subarray(16+7*nx*nz/64);
const atlas=JSON.parse(world('atlas'));
const { cities,places,sites }=atlas;
// Announce the detail files at crossing so a nearby facade and the
// district silhouette can download together on a cold arrival.
// Include only occupied half-kilometre cells. The 3D shelters and exact
// coordinates are separate and requested on approach to a matching cell.
const stops=JSON.parse(world('stops'));
atlas.stopCells=[...new Set(stops.map(([x,z])=>Math.floor(x/50000)*65536+Math.floor(z/50000)))].sort((a,b)=>a-b);
// The index is a coarse string of 125 m cells. Exact platform, grade,
// vehicle and wire data stay out of landings outside either route.
function routeCells(file){
  const {path}=JSON.parse(world(file));
  const cells=new Map();
  for(let i=2;i<path.length;i+=2){
    const dx=path[i]-path[i-2],dz=path[i+1]-path[i-1];
    const n=Math.ceil(Math.hypot(dx,dz)/740);
    for(let k=0;k<n;k++){
      const x=Math.floor((path[i-2]+dx*k/n)/1250),z=Math.floor((path[i-1]+dz*k/n)/1250);
      cells.set(x*65536+z,[x,z]);
    }
  }
  return [...cells.values()];
}
atlas.trolleyCells=routeCells('trolley');
atlas.hamhungTrolleyCells=routeCells('hamhung-trolley');
// Only prepare the small cycling layer near a mapped public cycleway.
// Points are decimetres, written at most 45 m apart.
const lanes=new Set();
for(const row of JSON.parse(world('cycles'))){
  let x=0,z=0;
  for(let i=1;i<row.length;i+=2){
    x+=row[i];z+=row[i+1];
    lanes.add(Math.floor(x/5000)*65536+Math.floor(z/5000));
  }
}
atlas.cycleCells=[...lanes].sort((a,b)=>a-b);
delete atlas.detail;
atlas.detailPlanes={};
for(const pack of new Set(sites.map(s=>s.pack||(s.city?'cities':'models')))){
  const data=world(pack);
  for(const e of JSON.parse(data.subarray(4,4+data.readUInt32LE())))
    if(e.detail)atlas.detailPlanes[e.key]=e.detail.hash;
}
write(url('north/atlas.bin'),deflateRawSync(Buffer.from(JSON.stringify(atlas)),{level:9}));
// The 250 m coastline misses piers, breakwaters and the Bipa crossing.
// Add only cells touched by their actual walkable edges.
// Water and the southern region table are independent of this travel mask.
const x0=grid.readInt32LE(4), z0=grid.readInt32LE(8);
const { origin:o }=JSON.parse(read(url('chunks/manifest.json')));
const shores={walkway:7,jangdok:7,wsLocks:14,bipaBridge:13,jamaedo:5,suundo:3};
for(const p of sites.filter(s=>shores[s.key])) {
  const r=p.angle*Math.PI/180, c=Math.cos(r), s=Math.sin(r);
  const east=(p.lon-o.lon)*o.kx-x0, south=(o.lat-p.lat)*o.kz-z0;
  const line=(x,z,a,b)=>{
    const n=Math.ceil(Math.hypot(a-x,b-z)/5)||1;
    for(let k=0;k<=n;k++) {
      const u=x+(a-x)*k/n, v=z+(b-z)*k/n;
      const i=Math.floor((east+c*u-s*v)/250), j=Math.floor((south+s*u+c*v)/250);
      bytes[j*nx+i] ||= shores[p.key];
    }
  };
  // Two small lighthouse islets fall between the regular coast samples.
  // Only fill the cell containing each tower, preserving existing land.
  if(p.key==='jamaedo'||p.key==='suundo'){
    line(0,0,0,0);
    continue;
  }
  if(p.key==='walkway'){
    for(let i=1;i<seaWalk.length;i++)line(...seaWalk[i-1],...seaWalk[i]);
    continue;
  }
  const pack=world(p.pack),length=pack.readUInt32LE();
  const desc=JSON.parse(pack.subarray(4,4+length)).find(s=>s.key===p.key);
  for(const k of desc.treads){
    const [, ,x,z,a,b,u,v,h,d]=desc.colliders[k];
    line(x,z,a,b);line(a,b,u,v);line(u,v,h,d);line(h,d,x,z);
  }
}
write(url('north/surface.bin'),deflateRawSync(grid,{level:9}));
const rows=[], offsets=[];
for (let j=0;j<nz;j++) {
  offsets.push(rows.length);
  let value=false;
  for(let i=0;i<=nx;i++) {
    const land=i<nx && !!bytes[j*nx+i];
    if(land!==value) { rows.push(i); value=land; }
  }
}
offsets.push(rows.length);
if (rows.length >= 65536) throw Error('Frontier row index overflow');
const data=Buffer.alloc(16+2*(nz+rows.length));
grid.copy(data,0,0,16);
data.write('KPB1');
let offset=16;
for(let j=0;j<nz;j++) offset=data.writeUInt16LE(offsets[j+1]-offsets[j],offset);
for(let j=0;j<nz;j++) for(let i=offsets[j];i<offsets[j+1];i++) {
  const prev=j && i-offsets[j]<offsets[j]-offsets[j-1] ? rows[offsets[j-1]+i-offsets[j]] : 0;
  offset=data.writeInt16LE(rows[i]-prev,offset);
}
write(url('data/frontier.bin'),deflateRawSync(data,{level:9}));

const pins=sites.map(p=>[p.name,p.en,p.lat,p.lon,'l',p.city || '평양시']);
write(url('data/peninsula.json'),JSON.stringify({
  cities, places:[...places,...pins],
  outline: read(url('north/outline.svgpath'),'utf8').trim(),
})+'\n');
