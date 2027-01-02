// Process-local instance of the original geometry worker. Editors and
// headless clients must provide the same exclusions, data tables, bridges,
// road segments and palette. Call only in an isolated Node worker/process.
import { existsSync, readFileSync } from './build-inputs.mjs';
import { chunkInit } from '../../../src/streamer.js';
import { getWorkerBridges } from '../../../src/han-geo.js';
import { decodeTerrainOverview } from '../../../src/chunk-format.js';
import { WORKER_TABLES } from '../../../src/worker-tables.js';
import { loadWorkerData } from '../../../src/worker-init-data.js';
import { decodeEraTable } from '../../../src/building-era.js';
const root = new URL('../../../public/', import.meta.url);
const read = file => Uint8Array.from(readFileSync(new URL(file,root))).buffer;
let dispatch;

export async function localWorker(manifest,receive) {
  let reply;
  const worker = new URL('../../../src/chunk-worker.js', import.meta.url);
  globalThis.self = { postMessage: m => { reply = m; }, location: { href: worker.href } };
  globalThis.postMessage = self.postMessage;
  // ES modules execute just once. After a trip closes, reattach the handler
  // to this session's fresh message sink and reinitialise the worker data.
  if (!dispatch) {
    await import('../../../src/chunk-worker.js');
    dispatch=self.onmessage;
  }
  self.onmessage=dispatch;
  async function send(data, expected) {
    reply = null;
    await self.onmessage({ data });
    if (reply?.type !== expected) throw Error(reply?.message || 'worker did not return ' + expected);
    return reply;
  }
  // Preserve the exclusions for landmark courtyards, the local facade palette,
  // community buildings and decoded bridge/stair data from the game's loader.
  const prev = globalThis.fetch;
  let props;
  try {
    globalThis.fetch = async name => {
      if (!/^data\/[a-zA-Z0-9_-]+\.(json|bin)$/.test(name) || !existsSync(new URL(name,root)))
        return new Response(null,{ status:404 });
      return new Response(read(name));
    };
    props = await loadWorkerData(name => name);
  } finally {
    globalThis.fetch = prev;
  }
  const era = 'data/bldg-era.bin';
  const bldgEra = existsSync(new URL(era,root)) ? decodeEraTable(read(era)) : null;
  if (!props.treeClear.length || !props.structs) throw Error('Incomplete city reference data');
  await send(chunkInit(manifest,root,decodeTerrainOverview(read(manifest.terrain.overview)),
    getWorkerBridges(),{...props,tables:props.tables??WORKER_TABLES,bldgEra}), 'ready');
  // A nearby shop-sign pass needs the same community, faces and wall
  // tables. Share them only after the worker has finished its initialisation.
  receive?.(props);
  // The browser keeps the sign indexes beside the worker, outside chunk messages.
  return Object.assign(send,{commSigns:props.commSigns,signFaces:props.signFaces});
}
