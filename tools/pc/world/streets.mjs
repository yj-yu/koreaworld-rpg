// Match the streamer's near/mid input to the existing game worker.
// This module runs only in an isolated map build. Never expose a general
// file fetch API or send local file names over the PC bridge.
import { hdChunk,paintChunk } from '../../../public/traffic-ext/hd-roads.js';
import { readFileSync } from './build-inputs.mjs';

const base=new URL('../../../public/data/',import.meta.url);
const pack=/^(?:hd|paint|seoul-lines|lane-arrows|hd-guides)\/(?:index\.json|-?\d+_-?\d+\.bin)$/;

export function roadAsset(url) {
  const missing=()=>new Response(null,{status:404});
  if (!(url instanceof URL) || !url.href.startsWith(base.href)) return missing();
  const path=url.pathname.slice(base.pathname.length);
  if (!pack.test(path)) return missing();
  try {
    return new Response(readFileSync(new URL(path,base)));
  } catch(error) {
    if (error.code==='ENOENT') return missing();
    throw error;
  }
}

// Keep the original, unpatched neighbour buffers, in exactly the order
// used by runCJ. Only the owner receives any extra buildings. Keep HD
// survey rows local to near meshes. Mid regional bridges use paint only.
export async function roadInputs(tx,tz,lod,isRegional,rawAt) {
  const meta={tx,tz,kr:isRegional};
  if (lod!=='near') {
    if (!isRegional) return {};
    const paint=await paintChunk(meta);
    return paint ? {hd:{paint}} : {};
  }
  const neighbours=[];
  for (let x=tx-1;x<=tx+1;x++) for (let z=tz-1;z<=tz+1;z++)
    if (x!==tx || z!==tz) neighbours.push(rawAt(x,z));
  const [hd,rows]=await Promise.all([hdChunk(meta),Promise.all(neighbours)]);
  return {hd,nbBufs:rows.filter(Boolean)};
}
