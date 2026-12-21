import { workerData,parentPort } from 'node:worker_threads';
import { atelier } from './atelier.mjs';
import { encodeOutfit } from './wear.mjs';

const {base,sculpt,street,revision,session,level}=workerData;
const studio=await atelier();
try {
  const model=await studio.dress(base,street);
  try {
    const result=encodeOutfit(model,session,revision,{level,sculpt});
    const transfer=[result.out.buffer];
    if (result.finish) transfer.push(result.finish.buffer);
    if (result.expression) transfer.push(result.expression.buffer);
    parentPort.postMessage(result,transfer);
  } finally { model.dispose(); }
} catch {
  parentPort.postMessage({invalid:true});
} finally { studio.dispose(); }
