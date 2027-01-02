// Run the city's real sign and terrain state in an isolated process.
import { parentPort,workerData } from 'node:worker_threads';
import { registerHooks } from 'node:module';
import { observe,recipe,withDataReads } from './build-inputs.mjs';

const hook=registerHooks({
  load(url,context,next) {
    if (url.startsWith('file:')) observe(url);
    return next(url,context);
  }
});
try {
  await withDataReads(async()=>{
    const {boardArt}=await import('./board-art.mjs');
    const {books,empty}=await boardArt(workerData.tiles);
    const transfer=[];
    for (const {cells} of books) for (const cell of cells)
      for (const a of Object.values(cell)) if (ArrayBuffer.isView(a)) transfer.push(a.buffer);
    parentPort.postMessage({books,empty,inputs:recipe()},transfer);
  });
} finally { hook.deregister(); }
