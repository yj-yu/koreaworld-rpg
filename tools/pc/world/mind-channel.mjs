import { Worker } from 'node:worker_threads';
import { mindBudget } from './street-brain.mjs';
import { sense,showMinds } from './mind-scene.mjs';
import { createNeedsReader,sleepPeriod } from '../../../public/npc/daily-life.js';
import { planAt,npkTrait,getNpcTemplates } from '../../../public/npc/core.js';
import { storyRole } from '../../../public/npc/npc-story.js';
import { isMealActivity } from '../../../public/npc/work-day.js';

// The local browser uses its own copy of the game's modules, including
// in a packaged web build. Never send a plan or biography to the worker.
async function attachCalendar() {
  const local=globalThis.__koopDetail?.calendar;
  if (!local || location.protocol!=='http:' || location.hostname!=='127.0.0.1' || window!==window.top) return;
  import('/npc/citizen-ties.js').then(ties=>{
    Object.assign(local,{sameLevel:ties.sameLevel,censusTie:ties.censusTie,introductionTie:ties.introductionTie});
  }).catch(()=>{});
  const [daily,core,story,day]=await Promise.all([
    import('/npc/daily-life.js'),import('/npc/core.js'),import('/npc/npc-story.js'),import('/npc/work-day.js')
  ]);
  const read=daily.createNeedsReader?.();
  Object.assign(local,{cache:read?undefined:new WeakMap(),dailyNeeds:read||daily.dailyNeeds,sleepPeriod:daily.sleepPeriod,
    planAt:core.planAt,storyRole:story.storyRole,isMealActivity:day.isMealActivity,
    npkTrait:core.npkTrait,getNpcTemplates:core.getNpcTemplates});
}
const calendar={dailyNeeds:createNeedsReader(),sleepPeriod,planAt,storyRole,isMealActivity,npkTrait,getNpcTemplates};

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
  let installed=false;
  const navigating=frame=>{if (frame===page.mainFrame()) installed=false;};
  page?.on('framenavigated',navigating);
  const sample=async()=>{
    if (!page) return sense(config.count,calendar);
    if (!installed) {
      installed=true;
      await page.evaluate(attachCalendar).catch(()=>{});
    }
    return page.evaluate(sense,config.count);
  };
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
    page?.off('framenavigated',navigating);
    release();
    await thread.terminate();
    if (!page || !page.isClosed()) {
      try {await update([]);} catch { /* A closing page has no live view. */ }
    }
  }
  return {advance,close,settled:()=>idle,get stats(){return stats;},get failed(){return failed;}};
}
