// Cache immutable render data for SCN1. The channel belongs to one private
// game session. No user paths, URLs, shader programs or file names on wire.
import { createHash } from 'node:crypto';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { gunzip } from 'node:zlib';
import { promisify } from 'node:util';
import { publish } from './protocol.mjs';

const inflate=promisify(gunzip);
const limit=20*1024*1024;
const key=x=>Number.isInteger(x) && x>0 && x<=0x7fffffff;
const unit=(v,n)=>Number.isFinite(v) && Math.abs(v)<=n;
export function sceneBlock({flags,sky,key:directional,rows}) {
  if (!Number.isInteger(flags) || flags<0 || flags>7 || !unit(sky,12) || !unit(directional,12) ||
      sky<0 || directional<0 || !Array.isArray(rows) || rows.length>4096)
    throw Error('Invalid secondary scene');
  const bytes=Buffer.alloc(16+64*rows.length),seen=new Set();
  bytes.writeUInt32LE(flags);
  bytes.writeUInt32LE(rows.length,4);
  bytes.writeFloatLE(sky,8);
  bytes.writeFloatLE(directional,12);
  for (const [n,row] of rows.entries()) {
    const [id,mesh,plate,style]=row;
    if (row.length!==16 || !key(id) || !key(mesh) || seen.has(id) ||
        !(Number.isInteger(style) && style>=0 && style<=5) ||
        (style===3?!key(plate) || mesh===plate:plate!==0) ||
        !row.slice(4,7).every(x=>unit(x,1e8)) || !(Math.abs(Math.hypot(...row.slice(7,11))-1)<.0001) ||
        !row.slice(11,14).every(x=>x>0 && unit(x,1000)) ||
        !(row[14]>=1 && unit(row[14],16) && row[15]>=0 && unit(row[15],1)))
      throw Error('Invalid secondary pose');
    seen.add(id);
    for (let k=0;k<16;k++) {
      const offset=16+n*64+k*4;
      if (k<4) bytes.writeUInt32LE(row[k],offset);
      else bytes.writeFloatLE(row[k],offset);
    }
  }
  return bytes;
}

export async function unpackScenes({items,data,aliases=[]},cache) {
  if (!Array.isArray(items) || !Array.isArray(aliases) || items.length+aliases.length>8192 ||
      !(items.length+aliases.length) || typeof data!=='string' ||
      !!items.length!==!!data.length || data.length>limit*1.5) throw Error('Invalid scene upload');
  const ids=new Set();
  let length=0;
  const reused=aliases.map(row=>{
    if (!Array.isArray(row) || row.length!==2) throw Error('Invalid scene reference');
    const [id,hash]=row,known=cache?.get(hash);
    if (!key(id) || ids.has(id) || typeof hash!=='string' || !known || known.size>limit-length)
      throw Error('Invalid scene reference');
    ids.add(id);
    length+=known.size;
    return {id,known};
  });
  if (!items.length) return reused;
  const saved=length;
  for (const [id,n] of items) {
    if (!key(id) || ids.has(id) || !Number.isInteger(n) || n<20 || n>limit-length)
      throw Error('Invalid scene entry');
    ids.add(id);
    length+=n;
  }
  const raw=await inflate(Buffer.from(data,'base64'),{maxOutputLength:length-saved});
  if (raw.length!==length-saved) throw Error('Truncated scene upload');
  let cursor=0;
  return items.map(([id,n])=>{
    const bytes=raw.subarray(cursor,cursor+n);
    cursor+=n;
    const tag=bytes.toString('latin1',0,4),a=bytes.readUInt32LE(4),b=bytes.readUInt32LE(8),c=bytes.readUInt32LE(12);
    if (!a || !b || (tag==='KSG1'
      ? a>4096 || b>2048 || a*b>2097152 || c!==4 || n!==16+4*a*b
      : tag!=='KWM1' || a>240000 || b>2880000 || b%3 || c!==14 || n!==16+a*56+b*4))
      throw Error('Invalid scene resource');
    return {id,tag,bytes};
  }).concat(reused);
}

export function sceneFiles(folder,page) {
  const ref=new Map(),cache=new Map(),displays=new Map();
  let generation=0,held=0,reused=0,received=0,draining,closed=false,error;
  const path=id=>join(folder,'Scene_'+id+'.ksb');
  async function upload() {
    // Announce the dictionary once for each burst. Keep it bounded and
    // retain the advertised files through the last page callback.
    let available=Array.from(cache.values(),v=>[v.size,v.hash]).slice(-4096);
    while (!closed) {
      const result=await page.evaluate(have=>globalThis.__koopScenes?.drain(have),available);
      available=undefined;
      if (!result || closed) return;
      for (const {id,tag,bytes,known} of await unpackScenes(result,cache)) {
        if (ref.has(id)) throw Error('Reused scene asset id');
        if (known) {
          known.refs++;
          known.used=generation;
          ref.set(id,{entry:known,used:generation});
          reused+=known.size;
          continue;
        }
        received+=bytes.length;
        // Re-entering a platform builds new Three objects. Retain identical
        // boards, fittings and rolling stock once, across those generations.
        const hash=createHash('sha256').update(bytes).digest('hex');
        let entry=cache.get(hash);
        if (!entry) {
          if (held+bytes.length>384*1024*1024) throw Error('Scene cache capacity');
          publish(path(id),bytes);
          entry={id,tag,hash,size:bytes.length,used:generation,refs:0};
          cache.set(hash,entry);
          held+=entry.size;
        }
        entry.refs++;
        ref.set(id,{entry,used:generation});
      }
    }
  }
  function data(id,tag) {
    const r=ref.get(id);
    if (!r) return;
    if (r.entry.tag!==tag) throw Error('Scene resource type mismatch');
    r.entry.used=r.used=generation;
    return r.entry;
  }
  function retire(force) {
    for (const [id,r] of ref) if (force || generation-r.used>120) {
      ref.delete(id);
      --r.entry.refs;
    }
    for (const [hash,entry] of cache) if (!entry.refs && (force || !draining) &&
        (force || entry.used!==generation && (generation-entry.used>360 || held>144*1024*1024))) {
      rmSync(path(entry.id),{force:true});
      cache.delete(hash);
      held-=entry.size;
    }
  }
  function frame(sample,match) {
    if (error) throw error;
    ++generation;
    if ((sample?.pending || match?.pending) && !draining)
      draining=upload().catch(e=>{error=e;}).finally(()=>{draining=null;});
    if (match) {
      match.resident=data(match.asset,'KWM1')?.id;
      if (match.print) match.sheet=data(match.print,'KSG1')?.id;
    }
    if (!sample) {
      if (displays.size) displays.clear();
      if (cache.size && !(generation%30)) retire(false);
      return;
    }
    // Keep a bounded set for the current hall. The simulation can dwell
    // at a reader for much longer than the ordinary hidden-asset timeout.
    if (sample.keep) for (const id of sample.keep) data(id,'KWM1');
    const present=new Set(),rows=[];
    for (const row of sample.rows) {
      const [slot,shape,plate]=row,m=data(shape,'KWM1');
      const image=plate && data(plate,'KSG1');
      if (!m) continue;
      let label=0;
      if (plate) {
        if (image) displays.set(slot,image);
        const visible=displays.get(slot);
        if (!visible) continue;
        // An animated display can be changing faster than the upload.
        // Pin the visible texture until its replacement arrives.
        visible.used=generation;
        label=visible.id;
        present.add(slot);
      }
      rows.push([slot,m.id,label,...row.slice(3)]);
    }
    for (const slot of displays.keys()) if (!present.has(slot)) displays.delete(slot);
    retire(false);
    return sceneBlock({...sample,rows});
  }
  return {frame,get pending(){return draining;},get bytes(){return held;},
    get transfer(){return {received,reused};},
    async close(){
      closed=true;
      await draining;
      displays.clear();
      retire(true);
      await page.evaluate(()=>{
        globalThis.__koopScenes?.release();
        globalThis.__koopScenes?.clear();
        delete globalThis.__koopScenes;
        delete globalThis.__koopMatch;
        delete globalThis.__koopRoster;
        delete globalThis.__koopStopLetters;
      }).catch(()=>{});
    }};
}
