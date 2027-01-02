// An independent, serial worker keeps the national loader and its local
// fetch hook outside both an active player and the next inspection site.
import * as modules from 'node:module';
import { readFileSync } from 'node:fs';
import { Worker,parentPort,workerData } from 'node:worker_threads';
import { observe,recipe } from './build-inputs.mjs';

export const horizonRadius=5;
export function extendInspection(input,output,x,z) {
  return new Promise((ok,fail)=>{
    const capture=typeof modules.registerHooks==='function';
    const worker=new Worker(new URL(import.meta.url),{execArgv:[],workerData:{
      horizon:true,input,output,x,z,capture}});
    let report;
    worker.once('message',value=>{report=value;});
    worker.once('error',fail);
    worker.once('exit',code=>code || !report ? fail(Error('Missing horizon at '+x+','+z)) : ok(report));
  });
}

if (workerData?.horizon) {
  const {input,output,x,z,capture}=workerData;
  const hook=capture && modules.registerHooks({
    load(url,context,next) {
      if (url.startsWith('file:')) observe(url);
      return next(url,context);
    }
  });
  try {
    observe(import.meta.url);
    const {horizonRing}=await import('./horizon-ring.mjs');
    const {publish}=await import('./protocol.mjs');
    const {packed,...stats}=await horizonRing(readFileSync(input),x,z,horizonRadius);
    publish(output,packed);
    parentPort.postMessage({...stats,inputs:recipe()});
  } finally {if (hook) hook.deregister();}
}
