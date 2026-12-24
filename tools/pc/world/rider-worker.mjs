import { parentPort,workerData } from 'node:worker_threads';
import { join } from 'node:path';
import { publish } from './protocol.mjs';
import { geometry } from './activities.mjs';
import { fitRider } from './rider.mjs';

parentPort.on('message',async ({key,id,look,joints})=>{
  try {
    const bytes=await fitRider(look,joints),shape=geometry(bytes);
    publish(join(workerData,'Activity_'+id+'.kam'),bytes);
    parentPort.postMessage({key,id,shape});
  } catch (e) { parentPort.postMessage({key,id,error:e.message}); }
});
