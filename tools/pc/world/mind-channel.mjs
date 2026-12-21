import { Worker } from 'node:worker_threads';
import { mindBudget } from './street-brain.mjs';
import { sense,showMinds } from './mind-scene.mjs';

export function mindChannel(budget,page,model,warning=console.warn) {
  if (!budget?.level) {
    if (model!==undefined) throw Error('A local model requires a PC profile');
    return;
  }
  const config=mindBudget(budget,model);
  const thread=new Worker(new URL('mind-worker.mjs',import.meta.url),{workerData:config});
  let closed=false,failed=false,pending=false,next=0,stats=null,last=0;
  let finish;
  let idle=Promise.resolve();
  const sample=()=>page?page.evaluate(sense,config.count):sense(config.count);
  const update=rows=>page?page.evaluate(showMinds,rows):showMinds(rows);
  const release=()=>{
    pending=false;
    finish?.();
    finish=undefined;
  };
  function stop(error) {
    if (failed || closed) return;
    failed=true;
    warning('PC 시민 기억 중단 / Local memory paused',error?.name??'Error');
    Promise.resolve(update([])).catch(()=>{});
    thread.terminate().catch(()=>{});
    release();
  }
  thread.on('error',stop);
  thread.on('exit',()=>stop());
  thread.on('message',async result=>{
    if (closed || failed) return;
    stats=result.stats;
    try {
      // Discard late results when the game has already changed scenes.
      await update(performance.now()-last<9500?result.rows:[]);
      release();
    } catch(e) {stop(e);}
  });
  function advance(now=performance.now()) {
    if (closed || failed || pending || now<next) return;
    next=now+(model?7000:1500);
    pending=true;
    last=performance.now();
    idle=new Promise(r=>{finish=r;});
    Promise.resolve().then(sample).then(data=>{
      if (!data || closed || failed) return release();
      thread.postMessage(data);
    }).catch(stop);
  }
  async function close() {
    if (closed) return;
    closed=true;
    release();
    await thread.terminate();
    if (!page || !page.isClosed()) {
      try {await update([]);} catch { /* A closing page has no live view. */ }
    }
  }
  return {advance,close,settled:()=>idle,get stats(){return stats;},get failed(){return failed;}};
}
