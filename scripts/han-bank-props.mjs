// Match existing ground props to the bank surface. Preserve elevated mounts,
// roof equipment, bridge buffers and all Yeouido placements.
import fs from 'node:fs';
import {decodeTerrainTile,fineHeight,quadH,quadFlip} from '../src/chunk-decode.js';
const dir='public/chunks/';
// Optional previous HDEM directory lets a second bake recognise props
// previously snapped to HBM1 instead of assuming the 10 m base is current.
const previous=process.argv[2],cache=new Map();
function coarse(t,x,z){
  const u=(x-t.x0)/10,v=(z-t.z0)/10,i=Math.floor(u),j=Math.floor(v);
  const {heights:h,n}=t,a=j*n+i;
  return quadH(h[a],h[a+1],h[a+n],h[a+n+1],u-i,v-j,quadFlip(h,t.cover,a,n));
}
function priorHeight(key,x,z){
  if(!previous)return;
  const file=previous+'/height_'+key+'.bin';
  if(!cache.has(key))cache.set(key,fs.existsSync(file)?decodeTerrainTile(fs.readFileSync(file)):null);
  const t=cache.get(key);
  return t && (fineHeight(t,x,z) ?? coarse(t,x,z));
}
const read=f=>fs.readFileSync(dir+f);
const rows=JSON.parse(read('bake.json')),tiles=new Map(),changed=new Set();
let count=0;
for(const row of rows){
  const [slot,x,y,z]=row;
  if(slot<4 || slot===7)continue;
  const key=Math.floor(x/1000)+'_'+Math.floor(z/1000);
  if(!tiles.has(key)){
    const f='height_'+key+'.bin';
    tiles.set(key,fs.existsSync(dir+f)?decodeTerrainTile(read(f)):null);
  }
  const t=tiles.get(key);
  if(!t?.fine || fineHeight(t,x,z,true)!=null)continue;
  const fine=fineHeight(t,x,z),prior=priorHeight(key,x,z);
  // The sparse transition extends outside the metre patches. Only snap
  // there if this prop was on the previous surface and the terrain moved.
  const ground=fine ?? coarse(t,x,z);
  if(fine==null && (prior==null || Math.abs(prior-y)>=.06 || Math.abs(ground-prior)<.025))continue;
  if(ground==null || ground<3.56)continue;
  const u=(x-t.x0)/10,v=(z-t.z0)/10,i=Math.floor(u),j=Math.floor(v);
  const {heights:h,n}=t,a=j*n+i;
  const before=quadH(h[a],h[a+1],h[a+n],h[a+n+1],u-i,v-j,false);
  if(Math.abs(before-y)>.055 && !(prior!=null && Math.abs(prior-y)<.06))continue;
  if(Math.abs(ground-y)<.025)continue;
  row[2]=Math.round(ground*100)/100;
  count++;changed.add(key);
}
const groups=new Map([...changed].map(key=>[key,[]]));
for(const r of rows){
  const key=Math.floor(r[1]/1000)+'_'+Math.floor(r[3]/1000);
  groups.get(key)?.push(typeof r.at(-1)==='string'?r.slice(0,-1):r);
}
for(const [key,g] of groups){
  const f='bake_'+key+'.json';
  const source=JSON.parse(read(f));
  if(source.length!==g.length || source.some((r,i)=>r.some((v,k)=>k!==2 && v!==g[i][k])))throw Error(f);
}
if(count)fs.writeFileSync(dir+'bake.json',JSON.stringify(rows));
for(const [key,g] of groups)fs.writeFileSync(dir+'bake_'+key+'.json',JSON.stringify(g));
console.log({count,tiles:changed.size});
