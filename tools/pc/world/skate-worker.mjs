import { parentPort,workerData } from 'node:worker_threads';
import { join } from 'node:path';
import { publish } from './protocol.mjs';
import { skateKit } from './skate-kit.mjs';

// Source models use the lower range. Publish complete immutable geometry
// on the worker and return only the small draw descriptions to the game.
let next=0x40000000;
parentPort.on('message',async person=>{
  try {
    const kit=await skateKit(person);
    for (const m of kit.models) {
      m.id=next++;
      publish(join(workerData,'Activity_'+m.id+'.kam'),m.bytes);
      delete m.bytes;
    }
    parentPort.postMessage({kit});
  } catch (e) {
    parentPort.postMessage({error:e.message});
  }
});
