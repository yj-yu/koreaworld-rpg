// Move upper floors into a landmark without changing the worker's street
// IDs, shops, road segments, walkable frontage or distant footprint.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { decodeChunk, encodeChunk, decodeHLOD, encodeHLOD, decodeTerrainTile, fineHeight } from '../../src/chunk-format.js';
import { sampleTri } from '../../src/streamer.js';
import { fixed, installRetail } from './retail-install.mjs';

const read=path=>readFileSync('public/'+path);
const hash=raw=>createHash('sha256').update(raw).digest('hex');
const defaultDeck=6.5;

function fitPin(manifest,site){
  const {porch}=site;
  const pins=manifest.namedBuildings.filter(([x,z,,name])=>
    (name===site.name || name===site.previousName) && Math.hypot(site.x-x,site.z-z)<15);
  // Some labelled wings have a surveyed footprint but no named map pin.
  // Only add the explicit wing, and refuse to take over a nearby entrance.
  if(!pins.length && site.addPin){
    assert.ok(!manifest.namedBuildings.some(([x,z,,name])=>
      name===site.name||Math.hypot(x-site.x,z-site.z)<15));
    const row=[site.x,site.z,Math.round(site.h),site.name];
    manifest.namedBuildings.push(row);
    pins.push(row);
  }
  assert.equal(pins.length,1);
  const [pin]=pins;
  if(site.previousAddress){
    // Some address coordinates round to a point just across the facade.
    // Move only the known original pin. Preserve the position of the door.
    const [x,z]=site.previousAddress;
    if(pin[0]===x && pin[1]===z && pin.length===4){
      pin[0]=site.x;
      pin[1]=site.z;
    }
    assert.deepEqual(pin.slice(0,2),[site.x,site.z]);
  }
  if(pin.length>4)assert.deepEqual(pin.slice(4),porch.slice(0,2));
  pin.splice(2,4,Math.round(site.h),site.name,porch[0],porch[1]);
}

// Wall keys follow planChunkSigns. Both rows share a wall, but the
// ground-floor frame and the window above it can differ in depth.
export function mountSigns(tile, host, offsets, manifest) {
  const sectors=manifest.signMountCm??={};
  const rows=sectors[tile.replace('_',',')]??={};
  const used=new Set();
  for(const [corner,cm] of Object.entries(offsets)){
    const i=Number(corner)*2;
    assert.ok(Number.isInteger(+corner) && i>=0 && i+1<host.pts.length);
    const key=Math.round(host.pts[i]*10)+','+Math.round(host.pts[i+1]*10);
    assert.ok(!used.has(key),'duplicate sign anchor '+key);
    used.add(key);
    // Only a retained podium can have a taller sign wall on the GLB.
    // Optional visible width and compact character spacing in cm.
    const extension=cm.length>=4 && cm.length<=6 && host.h===defaultDeck && cm[3]>0 &&
      (cm.length<5 || cm[4]>=46 && cm[4]<=62) && (cm.length<6 || cm[5]>=34 && cm[5]<=40);
    assert.ok((cm.length===2 || cm.length===3 || extension) && cm.every(n=>Number.isInteger(n) && n>=0));
    rows[key]=cm;
  }
}

function street(site,manifest,updates) {
  const {tile,index,previous,flags,key,podium=defaultDeck,hEst=0}=site;
  const info=manifest.chunks[tile.replace('_',',')], path='chunks/'+info.file;
  const raw=read(path), {tx,tz,buildings,roads}=decodeChunk(raw);
  const b=buildings[index];
  const encode=()=>Buffer.from(encodeChunk(tx,tz,buildings,roads));
  assert.ok(raw.equals(encode()) && raw.length===info.bytes);
  assert.ok(b.flags===flags && (b.h===previous && b.hEst===hEst || b.h===podium && b.hEst));
  const fingerprint=()=>hash(JSON.stringify({...b,h:previous,hEst}));
  const current=fingerprint();
  if(site.newPts){
    // A new outline needs an explicit second fingerprint. Accept only
    // the surveyed record or its already installed revision.
    assert.ok(site.keepHeight && (current===key || current===site.revisedKey));
    assert.ok(site.newPts.length>=6 && !(site.newPts.length%2) && site.newPts.every(Number.isFinite));
    b.pts=Float32Array.from(site.newPts);
    assert.equal(fingerprint(),site.revisedKey,'refit the revised footprint');
  }else assert.equal(current,key,'refit the high-rise footprint');
  const mean=axis=>b.pts.reduce((s,v,i)=>s+(i%2===axis?v:0),0)*2/b.pts.length;
  const cx=mean(0),cz=mean(1);
  // A surveyed tower on a single parcel can keep its original record.
  // Only fitLots substitutes the lobby in the worker and skyline tools.
  if(site.keepHeight){
    assert.ok(site.lobby===index && b.h===previous && b.h>podium && podium>=defaultDeck && b.hEst===hEst);
  }else{
    b.h=podium;
    b.hEst=1;
  }
  const next=encode();
  const decoded=decodeChunk(next);
  assert.deepEqual(decoded.roads,roads);
  if(site.newPts){
    assert.deepEqual(decoded.buildings,buildings,'footprint must survive decimetre encoding');
    manifest.stats.totalChunkBytes+=next.length-raw.length;
    info.bytes=next.length;
  }
  updates.set(path,next);
  info.maxH=Math.round(Math.max(...buildings.map(t=>t.h)));
  // The lobby may be in an adjoining wing of the same complex.
  // Only the glazed frontage replaces automatic displays and awnings.
  const {lobby,porch}=site;
  const fitted=manifest.roofParts[tile.replace('_',',')]??={};
  const host=site.keepHeight ? {...b,h:podium,hEst:1} : buildings[lobby];
  assert.equal(host.h,podium);
  if(site.signMountCm)mountSigns(tile,host,site.signMountCm,manifest);
  const edges=site.shopEdges;
  let shopEdges;
  if(edges){
    assert.ok(edges.length && new Set(edges).size===edges.length);
    for(const i of edges)assert.ok(Number.isInteger(i) && site.signMountCm?.[i],
      'each setback shop needs a fitted mount on the same edge');
    shopEdges=Object.fromEntries(edges.map(i=>[i,1]));
  }
  for(const k of new Set([index,lobby])){
    const part=site.keepHeight ?
      {height:+b.h.toFixed(1),fitted:true,deck:podium,corners:b.pts.length/2} :
      {height:podium,fitted:true};
    if(k===lobby){
      Object.assign(part,{porch,glassLobby:true});
      if(shopEdges)part.shopEdges=shopEdges;
    }
    // A fresh registration may add missing lobby metadata. Never
    // replace a previous set of edges without reviewing the frontage.
    if(fitted[k]){
      const defaults=k===lobby?{glassLobby:true,...(shopEdges?{shopEdges}:{})}:{};
      assert.deepEqual({...defaults,...fitted[k]},part);
    }
    fitted[k]=part;
  }
  // One existing street shell can host several separately named towers.
  // Each original pin keeps its own location and gains the correct door.
  for(const address of site.addresses??[site]) fitPin(manifest,address);
  updates.set('chunks/manifest.json',Buffer.from(JSON.stringify(manifest)));

  // These lots have no ARCH instances. Update only the source fingerprints.
  const table='data/arch-map/index.json', data=read(table).toString();
  const inst='data/arch-inst/'+tile+'.bin', bytes=read(inst);
  const from=hash(raw),to=hash(next);
  assert.equal(JSON.parse(data).chunks[info.file].chunkSha256,from);
  assert.equal(data.split(from).length,2);
  assert.equal(bytes.toString('ascii',0,4),'ARCH');
  assert.equal(bytes.toString('hex',16,48),from);
  assert.equal(bytes.readUInt16LE(14),buildings.length);
  assert.equal(bytes.length,48+bytes.readUInt16LE(12)*28);
  for(let i=48;i<bytes.length;i+=28)
    assert.notEqual(bytes.readUInt16LE(i+26),index,'review new facade instance');
  bytes.write(to,16,'hex');
  updates.set(table,Buffer.from(data.replace(from,to)));
  updates.set(inst,bytes);

  const far=manifest.hlod.file, sky=read(far);
  const blocks=decodeHLOD(Uint8Array.from(sky).buffer);
  const packed=()=>Buffer.from(encodeHLOD(blocks));
  assert.ok(packed().equals(sky));
  // A retained skyline box can predate a sub-metre footprint correction.
  // Match only the recorded box. A newer, centred box needs review too.
  const [sx,sz]=site.skylineCenter??[cx,cz];
  // A fitted skyline centre recorded in the map can deliberately differ
  // from the mean of an irregular ring. Check its measured box as well as
  // its exact parcel key. The default match remains within 60 cm.
  const proxies=blocks.filter(t=>Math.hypot(t.cx-sx,t.cz-sz)<.01);
  if(site.skylineBounds){
    const id=tx+','+tz+'#'+index;
    assert.deepEqual(manifest.hlod.centres?.[id],[sx,sz],'review surveyed skyline centre');
    assert.ok(site.skylineCenter && !site.noHlod && proxies.length===1);
    const [box]=proxies;
    assert.equal(box.yaw,0);
    assert.deepEqual([box.w,box.d].map(v=>+v.toFixed(2)),site.skylineBounds);
    for(let axis=0;axis<2;axis++){
      const row=b.pts.filter((_,i)=>i%2===axis);
      const lo=Math.min(...row),hi=Math.max(...row);
      assert.ok(Math.abs((lo+hi)/2-[sx,sz][axis])<.055);
      assert.ok(Math.abs((hi-lo)-site.skylineBounds[axis])<.105);
    }
    assert.deepEqual(blocks.filter(t=>Math.hypot(t.cx-sx,t.cz-sz)<.6 ||
      Math.hypot(t.cx-cx,t.cz-cz)<.6),proxies,'ambiguous surveyed skyline box');
  }else assert.ok(Math.hypot(sx-cx,sz-cz)<.6);
  if(site.skylineCenter && !site.skylineBounds){
    const nearby=blocks.filter(t=>Math.hypot(t.cx-cx,t.cz-cz)<.6);
    assert.deepEqual(nearby,proxies,'ambiguous skyline footprint');
    assert.ok(!nearby.some(t=>Math.hypot(t.cx-cx,t.cz-cz)<.01));
  }
  // A low original parcel may have no skyline proxy. Its new tower
  // has a registered far shape, so never assign a neighbouring proxy.
  assert.equal(proxies.length,site.noHlod?0:1);
  if(proxies.length){
    const [proxy]=proxies;
    // Both codecs use decimetres but decode into different numeric types.
    assert.ok(proxy.kind===(site.kind??3) && [previous,podium].some(h=>h.toFixed(1)===proxy.h.toFixed(1)));
    proxy.h=podium;
    updates.set(far,packed());
  }

  // build-tower-names excludes the fitted lobby by height. Retire only
  // its old elevation label. The street sign records are independent.
  const labels='data/tower-names.json', text=read(labels).toString();
  const source=JSON.parse(text);
  const line=rows=>JSON.stringify(rows)+'\n';
  assert.equal(line(source),text);
  // Oriented label boxes are not necessarily centred on the map pin.
  const [labelX,labelZ]=site.labelOrigin??[site.x,site.z];
  const names=source.filter(([x,z,,,,,,name])=>!(
    Math.hypot(labelX-x,labelZ-z)<.2 && name===(site.oldLabel??site.name)));
  assert.ok(source.length-names.length<=1);
  updates.set(labels,Buffer.from(line(names)));

  // Some older Overture labels were fitted before several towers became
  // one street parcel. Keep independent blocks outside the fitted site.
  if(site.oldNumbers){
    const file='data/apt-dong-numbers.json', input=read(file).toString();
    const rows=JSON.parse(input);
    assert.equal(line(rows),input);
    for(const old of site.oldNumbers){
      const [x,z]=old;
      const at=rows.filter(v=>Math.hypot(x-v[0],z-v[1])<.2);
      if(!at.length)continue;
      assert.deepEqual(at,[old],'review replacement apartment number');
      rows.splice(rows.indexOf(at[0]),1);
    }
    updates.set(file,Buffer.from(line(rows)));
  }
}

export function installHighrise(site,asset,coll,far,walls,grade) {
  const {id,name,english,x,z,h,r,ry}=site;
  const source=read('chunks/manifest.json').toString(), manifest=JSON.parse(source);
  assert.equal(JSON.stringify(manifest),source,'preserve manifest formatting');
  const terrain=`chunks/height_${Math.floor(x/1000)}_${Math.floor(z/1000)}.bin`;
  const bytes=grade?grade(read(terrain)):read(terrain);
  const t=decodeTerrainTile(bytes);
  const dem=fineHeight(t,x,z) ?? sampleTri(t.heights,t.n,t.n,t.x0,t.z0,t.cell,x,z,t.cover);
  const fitHeight=updates=>{
    if(grade)updates.set(terrain,bytes);
    street(site,manifest,updates);
  };
  // The near group rotates around its anchor. Far shapes are assembled in
  // world axes so each centre needs the same rotation as the cladding.
  const c=Math.cos(ry),s=Math.sin(ry);
  const stop=([u,v,floors=site.floors,level])=>({
    floors,x:fixed(x+c*u+s*v),z:fixed(z+c*v-s*u),
    ...(level==null?{}:{level}),
  });
  const roofLift=site.landings ? site.landings.map(stop) : stop(site.landing);
  // The distance model can outlive the street tile. Lower the start
  // of its first parallel storey, keeping the roof, wall courses and
  // plan intact. Angled arcades span open streets on their own piers.
  // The largest drop along the surveyed outlines is 5.24 m.
  const bottom=Math.min(...far.filter(p=>!p[7]).map(p=>p[4]));
  const shapes=far.map(([l,r,a,b,y,Y,color,angle=0])=>{
    const u=(l+r)/2,v=(a+b)/2;
    const low=!angle && y===bottom && y>0 ? -7 : y;
    return ['b',fixed(c*u+s*v),low,fixed(c*v-s*u),fixed(r-l),fixed(Y-low),fixed(b-a),ry+angle,color];
  });
  installRetail({x,z,dem,fitHeight,origin:manifest.origin,addresses:site.addresses},{
    id,name,gu:site.gu??'강남구',h,r,ry,near:1250,pre:330,ev:750,
    emissiveNight:1.05,walkableRoof:true,coll,roofLift,
    ...(site.plat ? {plat:site.plat} : {}),
    ...(site.yOff==null?{}:{yOff:site.yOff}),
  },asset,shapes,english,walls);
}
