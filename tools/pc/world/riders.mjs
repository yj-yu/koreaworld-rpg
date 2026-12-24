// People on bicycles for one Development session. The page asks for a rider by
// look, a worker builds the body (rider.mjs), and only then the pair is shown.
import { Worker } from 'node:worker_threads';
import { join } from 'node:path';
import { rmSync } from 'node:fs';

// Source models count from 1 and skaters from 0x40000000.
const FIRST=0x60000000,KEEP=40;

export function cycleRiders(folder,answer,{notify=console.warn}={}) {
  const shapes=new Map();
  let worker,next=FIRST,closed=false,disabled=false;
  const stop=error=>{
    if (closed || disabled) return;
    disabled=true;
    notify('자전거 탄 사람 생략 / Cyclists left out',error.message);
  };
  function done({key,id,shape,error}) {
    if (closed) return;
    if (error) { notify('자전거 탄 사람 하나 생략 / One cyclist left out',error);answer(key,false);return; }
    shapes.set(id,{...shape,key});
    answer(key,{id,vertices:shape.vertices,indices:shape.indices});
    // Whoever was seen longest ago makes room, and is asked for again when met again.
    const staying=[...shapes.values()].filter(s=>!s.leaving);
    if (staying.length>KEEP) { staying[0].leaving=true;answer(staying[0].key,null); }
  }
  return {
    ask(list) {
      if (closed || disabled || !Array.isArray(list)) return;
      for (const {key,look,joints} of list.slice(0,5)) {
        if (!Number.isInteger(key)) throw Error('Invalid rider request');
        if (!worker) {
          worker=new Worker(new URL('./rider-worker.mjs',import.meta.url),{workerData:folder});
          worker.on('error',stop);
          worker.on('exit',()=>stop(Error('Rider worker stopped')));
          worker.on('message',done);
        }
        worker.postMessage({key,id:next++,look,joints});
      }
    },
    // The description of a model that a frame names.
    shape(id) {
      const s=shapes.get(id);
      if (s && !s.leaving) { shapes.delete(id);shapes.set(id,s); }
      return s;
    },
    // After the frame: files that no page or frame names any more.
    sweep() {
      for (const [id,s] of shapes) if (s.leaving && (s.left=(s.left??0)+1)>120) {
        try { rmSync(join(folder,'Activity_'+id+'.kam'),{force:true});shapes.delete(id); }
        catch (e) { if (!['EBUSY','EPERM','EACCES'].includes(e.code)) throw e; }
      }
    },
    async close() { closed=true;await worker?.terminate(); }
  };
}
