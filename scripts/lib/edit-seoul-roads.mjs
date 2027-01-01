// Append road links without reassigning any existing map or building id.
// Recompute only dependent hashes and per-road table signatures.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {decodeChunk,encodeChunk} from '../../src/chunk-format.js';
import {alignTables,busLaneRoads,roadSig} from './map-road-data.mjs';

const root=new URL('../../public/',import.meta.url);
const read=f=>fs.readFileSync(new URL(f,root));
export function editSeoulRoads() {
  const files=new Map(),tiles=new Map();
  function json(name) {
    const path=name+'.json',original=read(path).toString('utf8');
    const value=JSON.parse(original);
    files.set(path,()=>Buffer.from(JSON.stringify(value,null,original.startsWith('{\n  ')?2:0)+
      (original.endsWith('\n')?'\n':'')));
    return value;
  }
  const map=json('chunks/manifest'),arch=json('data/arch-map/index');
  const lanes=json('data/road-lanes'),speed=json('data/speed-limits'),bus=json('data/bus-lane-roads');
  const n=map.mapRoads.length,sig=roadSig(map.mapRoads);
  assert.equal(map.worldId,'seoul-world');
  assert.equal(map.mapOW.length,n);
  for(const meta of [lanes,speed,bus]) {
    assert.equal(meta.sig,sig,'Stale per-road table');
    assert.equal(meta.v.length,meta===lanes?n*2:n);
    if(meta!==lanes)assert.equal(meta.n,n);
  }
  assert.equal(speed.s.length,n);

  function tile(tx,tz) {
    const key=tx+','+tz;
    if(tiles.has(key))return tiles.get(key);
    const meta=map.chunks[key],name='chunks/'+meta.file;
    const raw=read(name),data=decodeChunk(Uint8Array.from(raw).buffer);
    assert.equal(data.tx,tx);
    assert.equal(data.tz,tz);
    const encode=()=>Buffer.from(encodeChunk(tx,tz,data.buildings,data.roads));
    assert.ok(raw.equals(encode()),'Lossless chunk round trip '+key);
    tiles.set(key,data);
    files.set(name,()=>{
      const bytes=encode(),hash=createHash('sha256').update(bytes).digest();
      meta.r=data.roads.length;
      meta.bytes=bytes.length;
      const inst='data/arch-inst/'+tx+'_'+tz+'.bin';
      if(fs.existsSync(new URL(inst,root))) {
        const a=read(inst);
        assert.equal(a.toString('ascii',0,4),'ARCH');
        hash.copy(a,16);
        files.set(inst,()=>a);
      }
      if(arch.chunks[meta.file])arch.chunks[meta.file].chunkSha256=hash.toString('hex');
      return bytes;
    });
    return data;
  }

  function append(cls,w,pts,estimate,oneWay=true) {
    const direction=oneWay?'1':'0';
    const r=[cls,cls===2?14:w,...pts],list=map.mapRoads;
    const id=list.findIndex(a=>a[2]===pts[0] && a[3]===pts[1] &&
      a.at(-2)===pts.at(-2) && a.at(-1)===pts.at(-1));
    if(id>=0) {
      assert.deepEqual(list[id],r,'Review changed road '+id);
      assert.equal(map.mapOW[id],direction);
      assert.equal(map.mapW[id],w);
      return id;
    }
    assert.ok(!list.some(a=>Math.hypot(a[2]-pts[0],a[3]-pts[1])<2 &&
       Math.hypot(a.at(-2)-pts.at(-2),a.at(-1)-pts.at(-1))<2),'Review overlapping approach');
    const i=list.length;
    map.mapW[i]=w;
    map.mapOW+=direction;
    list.push(r);
    lanes.v+='00';
    speed.v+=estimate;
    speed.s+='e';
    return i;
  }

  function save(write, alignment) {
    // Use a full pre-edit snapshot when moving an existing route. Do not
    // mix geometry changes with insertions or rely on the sampled hash to
    // detect moves at an interior vertex. Keep the old append guard below.
    if(alignment) {
      const {before,maxMove,ids}=alignment;
      assert.equal(map.mapRoads.length,n);
      assert.ok(Number.isFinite(maxMove) && maxMove>=0);
      const {changed,tables}=alignTables(before,map,lanes,speed,
        read('../data/roads/seoul-bus-lanes-oa22396.bin'),maxMove);
      for(const k of changed)assert.ok(ids.includes(k),'Unreviewed road '+k);
      for(const [i,out] of [lanes,speed,bus].entries())Object.assign(out,tables[i]);
    }
    else if(roadSig(map.mapRoads.slice(0,n))!==sig)throw Error('Existing map geometry changed');
    if(n!==map.mapRoads.length) {
      Object.assign(bus,busLaneRoads(map.mapRoads,read('../data/roads/seoul-bus-lanes-oa22396.bin'),map.mapOW,map.mapW));
      speed.n=map.mapRoads.length;
      speed.sig=lanes.sig=bus.sig;
    }
    const staged=new Map();
    for(const [f,encode] of files)if(f.endsWith('.bin'))staged.set(f,encode());
    const chunks=Object.values(map.chunks);
    map.stats.totalChunkBytes=chunks.reduce((sum,c)=>sum+c.bytes,0);
    map.stats.roads=chunks.reduce((sum,c)=>sum+c.r,0);
    for(const [f,encode] of files)if(f.endsWith('.json'))staged.set(f,encode());
    for(const [f,bytes] of staged)if(read(f).equals(bytes))staged.delete(f);
    if(write)for(const [f,bytes] of staged)fs.writeFileSync(new URL(f,root),bytes);
    else assert.deepEqual([...staged.keys()],[],'Rebuild the affected Seoul links');
    console.log('Seoul map',map.mapRoads.length-n,'added,',staged.size,'changed files');
  }
  return {map,tile,append,save};
}
