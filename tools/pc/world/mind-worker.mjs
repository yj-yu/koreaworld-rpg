import { parentPort,workerData } from 'node:worker_threads';
import { neighbours } from './street-brain.mjs';

const minds=neighbours(workerData);
// The channel provides a single in-flight sample. No game tick awaits
// an inference response. Closing the worker cancels any pending request.
parentPort.on('message',async event=>{
  const rows=await minds.sample(event);
  const {scheduled,sleeping}=event;
  parentPort.postMessage({rows,stats:{...minds.stats(),scheduled,sleeping}});
});
