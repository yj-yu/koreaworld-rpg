// Only one bake runs at a time. If the player changes outfits quickly,
// discard superseded jobs before publication. Simulation never waits for
// the job. A worker cannot publish a file or choose its destination.
import { Worker } from 'node:worker_threads';
import { writeFile,rename } from 'node:fs/promises';
import { join } from 'node:path';
import { checkLook } from './wardrobe.mjs';
import { checkSculpt } from './portrait.mjs';

export function dresser(folder,session,level,social=false) {
  const target=join(folder,'Outfit.kwo'),partial=target+'.partial';
  const movement=join(folder,'Expression.kwe');
  const tint=join(folder,'Palette.kwp');
  let revision=0,ready=0,closed=false,worker,job,requested,key;
  let summary,motion,failed=false,rejected=false;
  function kick() {
    if (!requested || job || closed) return;
    const task=requested;
    requested=null;
    job=(async()=>{
      worker=new Worker(new URL('./dress-worker.mjs',import.meta.url),{
        workerData:{...task,session,level,social},execArgv:[]});
      const result=await new Promise((resolve,reject)=>{
        worker.once('message',resolve);
        worker.once('error',reject);
        worker.once('exit',()=>reject(Error('Outfit worker stopped')));
      });
      if (closed || task.revision!==revision) return;
      if (result.invalid) throw Error('Unsupported wardrobe');
      if (result.replaced) console.warn('기본 옷차림 사용 / Using the plain wardrobe:',result.replaced);
      // Publish optional files first. A busy file only affects its layer.
      for (const [file,data,warning] of [
        [join(folder,'Neck.knk'),result.neck,'기본 목 자세 유지 / Keeping the original neck pose'],
        [join(folder,'Hands.kwh'),result.hands,'기본 자세 유지 / Keeping the original pose'],
        [movement,result.expression,'기본 표정 유지 / Keeping the neutral expression'],
        [tint,result.finish,'기본 재질 유지 / Keeping the original colours']
      ]) {
        if (!data) continue;
        try {
          await writeFile(file+'.partial',data,{mode:0o600});
          if (closed || task.revision!==revision) return;
          await rename(file+'.partial',file);
        } catch { console.warn(warning); }
      }
      await writeFile(partial,result.out,{mode:0o600});
      if (closed || task.revision!==revision) return;
      await rename(partial,target);
      if (closed || task.revision!==revision) return;
      ready=revision;
      summary=result.summary;
      motion=result.motion;
    })().catch(()=>{
      if (!closed && revision===task.revision) {
        failed=true;
        console.warn('기본 모델 유지 / Fitted outfit unavailable, keeping the source model');
      }
    }).finally(async()=>{
      await worker?.terminate().catch(()=>{});
      worker=job=null;
      kick();
    });
  }
  return {
    set(base,sculpt={},look) {
      if (closed) throw Error('Closed wardrobe');
      const token=base && JSON.stringify([base,sculpt,look??'saved']);
      if (token===key) return;
      if (base) {checkLook(base);checkSculpt(sculpt);}
      key=token;
      ready=0;motion=null;
      revision++;
      failed=false;
      requested=base?structuredClone({base,sculpt,look,revision}):null;
      kick();
    },
    // A newer wardrobe in the primary game must not stop controls or
    // publish an earlier citizen's clothes while we learn that schema.
    follow(base,sculpt,look) {
      try {
        this.set(base,sculpt,look);
        rejected=false;
      } catch (error) {
        if (closed) throw error;
        this.set(null);
        if (!rejected) console.warn('기본 모델 사용 / Unknown profile, using the shared model');
        rejected=true;
      }
    },
    apply(frame) {
      if (frame.player.mode==='walk' && ready) frame.player.outfit=ready;
      else delete frame.player.outfit;
    },
    get busy(){return !!job;},
    get ready(){return ready;},
    get motion(){return ready?motion:null;},
    get summary(){return ready?summary:null;},
    async idle(){
      while (job) await job;
      if (failed) throw Error('Outfit unavailable');
    },
    async close() {
      closed=true;
      ready=0;motion=null;
      requested=null;
      await worker?.terminate().catch(()=>{});
      await job;
    }
  };
}
