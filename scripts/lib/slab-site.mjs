// Correct the massing of a lot that was extruded to the height of its tower.
// The street parcels keep their index, use and roads. Only the listed ones are
// lowered to the real podium, and a parcel that stands inside a detailed model
// may be drawn in to its wall line so that it carries the collision unseen.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD, decodeTerrainTile, encodeTerrainTile } from '../../src/chunk-format.js';
import { heightAt } from '../bake-props.mjs';
import { fixed, installRetail } from './retail-install.mjs';
import { hideBuildings } from './hide-buildings.mjs';
import { markFittedBlock } from './skyline-lots.mjs';
import { updateArchStorefrontCoverage } from './arch-storefronts.mjs';
import { isHiddenFootprint } from './carriageway-buildings.mjs';
import { minAreaRect } from '../../src/footprint-metrics.js';

const read=path=>readFileSync('public/'+path);
const hash=raw=>createHash('sha256').update(raw).digest('hex');
const centre=pts=>[0,1].map(axis=>pts.reduce((s,v,i)=>s+(i%2===axis?v:0),0)*2/pts.length);

// parcels: [{index, was, key, h, pts?, earlier?}] of one tile. key is the hash of the source record.
// earlier is the height an older version of the generator gave the lot.
export function lowerParcels({tile,parcels},manifest,updates) {
  const info=manifest.chunks[tile.replace('_',',')], path='chunks/'+info.file;
  const raw=read(path), {tx,tz,buildings,roads}=decodeChunk(raw);
  const encode=()=>Buffer.from(encodeChunk(tx,tz,buildings,roads));
  assert.ok(raw.equals(encode()) && raw.length===info.bytes);
  const far=manifest.hlod.file, sky=updates.get(far)??read(far), blocks=decodeHLOD(Uint8Array.from(sky).buffer);
  const packed=()=>Buffer.from(encodeHLOD(blocks));
  assert.ok(packed().equals(sky));
  for(const {index,was,key,h,pts,at,tint,earlier=h} of parcels) {
    const b=buildings[index];
    if(hash(JSON.stringify(b))!==key)
      assert.ok(b.hEst && [h,earlier].some(v=>Math.abs(b.h-v)<.051),'review parcel '+index+' '+hash(JSON.stringify(b)));
    b.h=h;
    b.hEst=1;
    if(pts)b.pts=Float32Array.from(pts.flat());
    // The skyline proxy keeps its place. "at" is the centre of the source outline.
    const proxies=blocks.filter(t=>Math.hypot(t.cx-at[0],t.cz-at[1])<.2 && [was,h,earlier].some(v=>Math.abs(v-t.h)<.06));
    assert.ok(proxies.length<=1);
    for(const proxy of proxies) {
      proxy.h=h;
      // Same wall colour as public/data/building-colors.json, dulled by distance.
      if(tint)[proxy.r,proxy.g,proxy.b]=tint;
    }
  }
  updates.set(far,packed());
  const next=encode();
  assert.deepEqual(decodeChunk(next).roads,roads);
  updates.set(path,next);
  info.bytes=next.length;
  info.maxH=Math.round(Math.max(...buildings.map(t=>t.h)));

  const table='data/arch-map/index.json', data=(updates.get(table)??read(table)).toString();
  const inst='data/arch-inst/'+tile+'.bin', bytes=read(inst);
  const from=hash(raw),to=hash(next);
  assert.equal(JSON.parse(data).chunks[info.file].chunkSha256,from);
  assert.equal(data.split(from).length,2);
  assert.equal(bytes.toString('hex',16,48),from);
  for(let i=48;i<bytes.length;i+=28)
    assert.ok(!parcels.some(p=>p.index===bytes.readUInt16LE(i+26)),'review facade instance');
  bytes.write(to,16,'hex');
  updates.set(table,Buffer.from(data.replace(from,to)));
  updates.set(inst,bytes);
}

// Remove false peaks of the elevation grid in a forecourt.
// levels: [[x, z, source, level]] in metres at the 10 m nodes.
function regrade(levels,updates) {
  const [[x0,z0]]=levels, file=`chunks/height_${Math.floor(x0/1000)}_${Math.floor(z0/1000)}.bin`;
  const raw=read(file), tile=decodeTerrainTile(raw), heights=tile.heights.slice();
  assert.ok(raw.equals(Buffer.from(encodeTerrainTile(tile))));
  for(const [x,z,source,level] of levels) {
    const u=(x-tile.x0)/tile.cell,v=(z-tile.z0)/tile.cell,i=u+v*tile.n;
    // Keep clear of the shared border and of the 100 m overview nodes.
    assert.ok(u>4&&v>4&&u<tile.n-5&&v<tile.n-5 && (x%100||z%100));
    assert.ok([source,level].some(h=>Math.abs(h-heights[i])<.051),'review ground '+heights[i]);
    heights[i]=level;
  }
  updates.set(file,Buffer.from(encodeTerrainTile({...tile,heights})));
}

// Houses that made way for the real building. They keep their index as a point.
// rows: [{index, key, now?}] of one tile. key is the hash of the source record.
// now is the height of a lot that rebuildParcels has already given to its successor, was the one an earlier version gave it.
// keepSigns false also drops the shop signs that only this lot carried.
export function hideParcels(tile,rows,keepSigns=true) {
  const manTxt=read('chunks/manifest.json').toString(), manifest=JSON.parse(manTxt), ck=tile.replace('_',',');
  const meta=manifest.chunks[ck], buf=read('chunks/'+meta.file), dec=decodeChunk(buf), targets=[];
  for(const {index,key,now,was=now} of rows) {
    const b=dec.buildings[index];
    if(isHiddenFootprint(b.pts) || b.hEst && [now,was].some(h=>Math.abs(b.h-h)<.051))continue;
    assert.equal(hash(JSON.stringify(b)),key,'review parcel '+index);
    const [cx,cz]=centre(b.pts);
    targets.push({ck,bi:index,h:b.h,P:b.pts,cx,cz});
  }
  if(!targets.length)return;
  assert.ok(process.argv.includes('--write'),'old houses still stand in '+tile);
  hideBuildings({ROOT:process.cwd(),manifest,manTxt,chunks:new Map([[ck,{ck,meta,buf,dec}]]),targets,tag:'old houses',keepSigns});
}

// Give a retired parcel the outline and height of the building that replaced it.
// rows: [{index, pts, h, k, tint, turned?}]. Its far block is added again.
// turned lots do not follow the street grid, so their block takes the angle of the walls.
// was: the height an earlier version gave this lot. Its far block follows.
export function rebuildParcels(tile,rows) {
  const manTxt=read('chunks/manifest.json').toString(), manifest=JSON.parse(manTxt);
  const info=manifest.chunks[tile.replace('_',',')], path='chunks/'+info.file, raw=read(path);
  const {tx,tz,buildings,roads}=decodeChunk(raw), far=manifest.hlod.file, sky=read(far), blocks=decodeHLOD(Uint8Array.from(sky).buffer);
  const before = JSON.stringify(manifest.hlod.centres);
  for(const {index,pts,h,k,turned,was=h,tint:[r,g,b]} of rows) {
    const t=buildings[index], at=centre(t.pts);
    assert.ok(isHiddenFootprint(t.pts) || t.hEst && [h,was].some(v=>Math.abs(t.h-v)<.051) && Math.hypot(...centre(pts.flat()).map((v,i)=>v-at[i]))<.1,'review parcel '+index);
    // Boxes of the far city are upright here: these lots follow the street grid.
    const [x0,x1]=[Math.min,Math.max].map(f=>f(...pts.map(p=>p[0]))), [z0,z1]=[Math.min,Math.max].map(f=>f(...pts.map(p=>p[1])));
    const {cx,cz,w,d,yaw}=turned?minAreaRect(pts.flat()):{cx:(x0+x1)/2,cz:(z0+z1)/2,w:x1-x0,d:z1-z0,yaw:0};
    if(h>=40) markFittedBlock(manifest.hlod,blocks,tile.replace('_',',')+'#'+index,t,cx,cz);
    Object.assign(t,{pts:Float32Array.from(pts.flat()),h,k,hEst:1});
    const old=blocks.find(q=>Math.hypot(q.cx-cx,q.cz-cz)<.1&&Math.abs(q.h-was)<.1);
    if(old)old.h=h;
    if(!blocks.some(q=>Math.hypot(q.cx-cx,q.cz-cz)<.1&&Math.abs(q.h-h)<.1))
      blocks.push({cx,cz,w,d,h,r,g,b,kind:k,yaw});
  }
  const next=Buffer.from(encodeChunk(tx,tz,buildings,roads)), sky2=Buffer.from(encodeHLOD(blocks));
  if(next.equals(raw) && sky2.equals(sky) && JSON.stringify(manifest.hlod.centres)===before)return;
  assert.ok(process.argv.includes('--write'),'rebuild the lots of '+tile);
  info.bytes=next.length;
  info.maxH=Math.round(Math.max(...buildings.map(t=>t.h)));
  manifest.hlod.blocks=blocks.length; manifest.hlod.bytes=sky2.length;
  if(manifest.stats) {
    manifest.stats.hlodBlocks=blocks.length;
    manifest.stats.hlodBytes=sky2.length;
    if(manifest.stats.totalChunkBytes)manifest.stats.totalChunkBytes+=next.length-raw.length;
    if(manifest.stats.initialBootBytes!=null) manifest.stats.initialBootBytes+=sky2.length-sky.length;
  }
  const from=hash(raw),to=hash(next), table='data/arch-map/index.json', inst='data/arch-inst/'+tile+'.bin';
  const text=read(table).toString(), bytes=read(inst);
  assert.equal(text.split(from).length,2);
  bytes.write(to,16,'hex');
  for(const [f,v] of [[path,next],[far,sky2],[table,text.replace(from,to)],[inst,bytes],['chunks/manifest.json',JSON.stringify(manifest)]])
    writeFileSync('public/'+f,v);
}

// Correct the recorded use of lots, so that a lecture hall gets no shop front.
export function setUse(tile,indices,k) {
  const manifest=JSON.parse(read('chunks/manifest.json').toString()), info=manifest.chunks[tile.replace('_',',')], path='chunks/'+info.file;
  const raw=read(path), {tx,tz,buildings,roads}=decodeChunk(raw), wrong=indices.filter(i=>buildings[i].k!==k);
  if(!wrong.length)return;
  assert.ok(process.argv.includes('--write'),'use of lots '+wrong+' in '+tile);
  for(const i of wrong)buildings[i].k=k;
  const next=Buffer.from(encodeChunk(tx,tz,buildings,roads)), from=hash(raw), to=hash(next);
  assert.equal(next.length,raw.length);
  const table='data/arch-map/index.json', inst='data/arch-inst/'+tile+'.bin', text=read(table).toString(), bytes=read(inst);
  assert.equal(text.split(from).length,2);
  bytes.write(to,16,'hex');
  for(const [f,v] of [[path,next],[table,text.replace(from,to)],[inst,bytes]])writeFileSync('public/'+f,v);
}

// Take the ready-made window fronts off lots that a facade model covers.
export function bareWalls(tile,indices) {
  const file='public/data/arch-inst/'+tile+'.bin', table='public/data/building-archetypes.json';
  const raw=readFileSync(file), text=readFileSync(table,'utf8'), cat=JSON.parse(text), keep=[];
  const counts=new Map(cat.archetypes.map(a=>[a.id,a.activatedAdditional]));
  for(let i=48;i<raw.length;i+=28) {
    const id=raw.readUInt16LE(i+24);
    if(!indices.includes(raw.readUInt16LE(i+26)))keep.push(raw.subarray(i,i+28));
    else if(id>=21)counts.set(id,counts.get(id)-1);
  }
  const lost=raw.readUInt16LE(12)-keep.length;
  if(!lost)return;
  assert.ok(process.argv.includes('--write'),'window fronts under a facade model in '+tile);
  const head=Buffer.from(raw.subarray(0,48)), {records,files,bytes}=cat.instanceData;
  head.writeUInt16LE(keep.length,12);
  updateArchStorefrontCoverage(cat,counts,{},records-lost,files,bytes-28*lost);
  writeFileSync(file,Buffer.concat([head,...keep]));
  writeFileSync(table,JSON.stringify(cat,null,text.startsWith('{\n')?2:0)+(text.endsWith('\n')?'\n':''));
}

// Drop shop signs of retired houses that no wall within 12.5 m can carry.
export function pruneSigns(tile) {
  const manifest=JSON.parse(read('chunks/manifest.json').toString()), info=manifest.chunks[tile.replace('_',',')];
  if(!info.sFile)return;
  const walls=[];
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++) {
    const [tx,tz]=tile.split('_').map(Number), near=manifest.chunks[(tx+i)+','+(tz+j)];
    if(near)walls.push(...decodeChunk(read('chunks/'+near.file)).buildings.filter(b=>!isHiddenFootprint(b.pts)).map(b=>b.pts));
  }
  const carried=([x,z])=>walls.some(p=>{
    let odd=false;
    for(let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
      const ax=p[j],az=p[j+1],dx=p[i]-ax,dz=p[i+1]-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
      if(Math.hypot(x-ax-t*dx,z-az-t*dz)<=12.4)return true;
      if((p[i+1]>z)!==(az>z) && x<ax+dx*(z-az)/dz)odd=!odd;
    }
    return odd;
  });
  const file='chunks/'+info.sFile, signs=JSON.parse(read(file).toString()), kept=signs.filter(carried), lost=signs.length-kept.length;
  if(!lost)return;
  assert.ok(process.argv.includes('--write') && kept.length,'signs without a wall in '+tile);
  info.s=kept.length;
  if(manifest.stats && 'signs' in manifest.stats)manifest.stats.signs-=lost;
  writeFileSync('public/'+file,JSON.stringify(kept));
  writeFileSync('public/chunks/manifest.json',JSON.stringify(manifest));
}

export function installSlab(site,asset,coll,shapes,walls) {
  const {id,name,english,x,z,h,r}=site;
  const source=read('chunks/manifest.json').toString(), manifest=JSON.parse(source);
  assert.equal(JSON.stringify(manifest),source,'preserve manifest formatting');
  const fitHeight=updates=>{
    if(site.parcels)lowerParcels(site,manifest,updates);
    // Neighbours in other tiles: [{tile, parcels}].
    for(const more of site.neighbours??[])lowerParcels(more,manifest,updates);
    if(site.levels)regrade(site.levels,updates);
    // Map pins: {name, x, z, h, previous?} where previous is the name on record.
    for(const p of site.pins) {
      const row=[Math.round(p.x),Math.round(p.z),Math.round(p.h),p.name];
      const old=manifest.namedBuildings.find(([a,b,,n])=>
        (n===p.name||n===p.previous) && Math.hypot(a-p.x,b-p.z)<40);
      if(old)old.splice(0,old.length,...row);
      else manifest.namedBuildings.push(row);
    }
    updates.set('chunks/manifest.json',Buffer.from(JSON.stringify(manifest)));
    if(site.oldLabel) {
      const file='data/tower-names.json', text=read(file).toString(), rows=JSON.parse(text);
      assert.equal(JSON.stringify(rows)+'\n',text);
      // One name, or [[name, x, z]] for a model of several towers.
      const labels=Array.isArray(site.oldLabel)?site.oldLabel:[[site.oldLabel,x,z]];
      const kept=rows.filter(v=>!labels.some(([n,a,b])=>v[7]===n && Math.hypot(v[0]-a,v[1]-b)<60));
      assert.ok(rows.length-kept.length<=labels.length);
      updates.set(file,Buffer.from(JSON.stringify(kept)+'\n'));
    }
  };
  installRetail({x,z,dem:heightAt(x,z),fitHeight,origin:manifest.origin,addresses:site.pins},{
    id,name,gu:site.gu,h,r,near:site.near??1250,pre:site.near?120:330,ev:site.near?350:750,emissiveNight:1.05,walkableRoof:true,yOff:undefined, // a lift of the model it replaces does not fit this one
    ...(site.treePts && {trees:site.trees,treePts:site.treePts}),          // the game's own trees round the building, [x, z, height] from its middle
    coll:coll.map(c=>({...c,pts:c.pts.map(p=>p.map(v=>+v.toFixed(2)))})),
  },asset,shapes.map(([cx,y,cz,w,H,d,ry,color])=>
    ['b',fixed(cx),y,fixed(cz),fixed(w),fixed(H),fixed(d),fixed(ry),color]),english,walls);
}
export { centre };
