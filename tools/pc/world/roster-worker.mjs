import { parentPort,workerData } from 'node:worker_threads';
import { join } from 'node:path';
import { publish } from './protocol.mjs';
import { fieldKit } from './roster-kit.mjs';

// One outstanding job per worker. Do not hold dozens of wardrobes or
// block the input loop on mesh simplification, decoding or disk I/O.
parentPort.on('message',async ({id,look,rig,fine})=>{
  try {
    const bytes=fine ? await (await import('./roster-fine.mjs')).fineKit(look) : (await fieldKit(look,rig)).bytes;
    publish(join(workerData,'Roster_'+id+(fine?'.kfa':'.kam')),bytes);
    parentPort.postMessage({id,ready:true});
  } catch (e) { parentPort.postMessage({id,error:e.message}); }
});
