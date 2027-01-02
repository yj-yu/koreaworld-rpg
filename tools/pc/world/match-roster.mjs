// Optional render data, local to this launched match. The simulation keeps
// running while a worker dresses the first visible player. Do not make the
// frame loop wait for a game pack, a uniform or a shader.
import { Worker } from 'node:worker_threads';
import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { checkPerson } from './person.mjs';

const max=48,joints=27*48,closeSize=66*48;
const valid=id=>Number.isInteger(id) && id>0 && id<=0x7fffffff;

function put(b,offset,pose,size=joints) {
  if (typeof pose!=='string' || pose.length!==size*4/3 ||
      b.write(pose,offset,size,'base64')!==size) return false;
  const view=new Float32Array(b.buffer,b.byteOffset+offset,size/4);
  for (let k=0;k<view.length;k+=4) {
    const s=view[k]**2+view[k+1]**2+view[k+2]**2;
    if (!(s>=.01 && s<=16 && Math.abs(view[k+3])<=400 &&
        Math.abs(view[k+3]-view[k%12+3])<=8)) return false;
  }
  return true;
}

export function rosterFiles(folder) {
  let worker,busy,stopped=false,queue=[],frame=0,wait,lastJob=0;
  const bodies=new Map();
  let close;
  function discardFine(row) {
    // The small silhouette remains eligible after the close-up leaves the cache.
    if (row.fine) rmSync(join(folder,'Roster_'+row.id+'.kfa'),{force:true});
    row.fine=null;
  }
  function pump() {
    if (busy || stopped) return;
    const row=queue.shift();
    if (!row) return;
    if (!worker) {
      worker=new Worker(new URL('./roster-worker.mjs',import.meta.url),{workerData:folder,execArgv:[]});
      worker.on('message',reply=>{
        if (stopped || reply.id!==busy?.id) return;
        busy.ready=reply.ready;
        busy.done=true;
        if (reply.error) console.warn('선수 복장 생략 / Skipping uniform',reply.error);
        busy=null;
        wait?.();wait=null;
        pump();
      });
      const active=worker;
      worker.on('exit',()=>{
        if (worker!==active || stopped) return;
        stopped=true;
        wait?.();wait=null;
      });
      worker.on('error',e=>{
        if (worker!==active) return;
        stopped=true;
        wait?.();wait=null;
        console.warn('선수 모델 준비 중지 / Uniform worker stopped',e.message);
      });
    }
    busy=row;
    lastJob=performance.now();
    worker.postMessage({id:row.id,look:row.look,rig:row.rig,fine:row.high});
  }
  function sample(match) {
    close=undefined;
    if (stopped) return;
    const cast=match?.cast;
    ++frame;
    queue=[];
    // A player can turn away or be in first person for several minutes.
    // Keep a bounded working set across these changes of visibility.
    if (bodies.size>96) {
      const old=[...bodies.values()].sort((a,b)=>a.used-b.used);
      for (const row of old) {
        if (bodies.size<=96 || row.used+1>=frame) break;
        if (busy && (row===busy || row.fine===busy)) continue;
        discardFine(row);
        if (row.ready) rmSync(join(folder,'Roster_'+row.id+'.kam'),{force:true});
        bodies.delete(row.id);
      }
    }
    // Hand back the pack decoder and its texture cache once the line-up
    // has settled. A substitute can reopen it without disturbing a pose.
    if (worker && !busy && performance.now()-lastJob>20000) {
      const idle=worker;
      worker=null;
      void idle.terminate().catch(()=>{});
    }
    if (!Array.isArray(cast) || !cast.length || cast.length>max) return;
    const seen=new Set(),ready=[],near=[];
    let asked=0;
    for (const item of cast) {
      if (!valid(item?.id) || seen.has(item.id) || !Number.isInteger(item.rig) || item.rig<0 || item.rig>=8) continue;
      const {id,rig}=item;
      seen.add(id);
      let row=bodies.get(id);
      if (!row && item.look) {
        try { row={id,rig,look:checkPerson(item.look)}; }
        catch { continue; }
        bodies.set(id,row);
      }
      if (!row || row.rig!==rig) continue;
      row.used=frame;
      if (row.ready) ready.push(item);
      else if (!row.done && busy!==row) queue.push(row);
      if (typeof item.close==='string' && item.close.length===closeSize*4/3 && asked<4 && (!row.done || row.ready)) {
        ++asked;
        const fine=row.fine??={id,rig,look:row.look,high:true};
        fine.used=frame;
        if (!fine.done && fine!==busy) near.push(fine);
      }
    }
    // One worker owns both wardrobe sizes. Get the front row on screen
    // first. A late result may stay warm but cannot choose the next pose.
    const cached=near.length ? [...bodies.values()].filter(v=>v.fine) : [];
    if (cached.length>8) {
      cached.sort((a,b)=>a.fine.used-b.fine.used);
      for (const v of cached.slice(0,cached.length-8))
        if (v.fine!==busy && v.fine.used!==frame) discardFine(v);
    }
    queue.splice(4,0,...near);
    pump();
    if (!valid(match.resident) || !ready.length) return;
    const b=Buffer.alloc(4+(4+joints)*ready.length);
    b.writeUInt32LE(match.resident);
    let end=4,detail,top=4;
    for (const {id,pose,close:track} of ready) if (put(b,end+4,pose)) {
      if (track && bodies.get(id).fine?.ready && top<4+4*(4+closeSize)) {
        detail??=Buffer.alloc(4+4*(4+closeSize));
        // Reject a stale high-resolution origin independently. Losing
        // a late wardrobe must never drop an otherwise playable frame.
        if (put(detail,top+4,track,closeSize) &&
            [16,32,48].every(k=>Math.abs(b.readFloatLE(end+k)-detail.readFloatLE(top+k))<=4)) {
          detail.writeUInt32LE(id,top);
          top+=4+closeSize;
        }
      }
      b.writeUInt32LE(id,end);
      end+=4+joints;
    }
    if (top>4) {
      detail.writeUInt32LE(match.resident);
      close=detail.subarray(0,top);
    }
    if (end>4) return b.subarray(0,end);
  }
  return {sample,get precision(){return close;},
    async finish() {
      while (busy && !stopped) await new Promise(ok=>{wait=ok;});
    },
    async close(){
      stopped=true;
      wait?.();
      await worker?.terminate();
      for (const row of bodies.values()) {
        discardFine(row);
        rmSync(join(folder,'Roster_'+row.id+'.kam'),{force:true});
      }
      bodies.clear();
    }};
}
