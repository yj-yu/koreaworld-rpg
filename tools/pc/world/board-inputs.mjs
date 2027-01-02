// Record only inputs observed by the offline worker. The live editor
// checks the same files (including missing ones) before it reuses a bake.
import { createHash } from 'node:crypto';
import { readFileSync,realpathSync,lstatSync } from 'node:fs';
import { join,relative,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { validInput } from './region-cache.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const stages=['board-sites','board-plan','board-models','compile-boards','board-art','board-inputs','board-stage'];
const required=['tools/pc/world/local-worker.mjs','src/signs.js','src/sign-glyphs.js',
  'public/chunks/manifest.json','public/props-ext/street-areas-list.js',
  'public/props-ext/street-boards.js','public/data/sign-brands.json'];
// Include the recorded walls in new keys. A pre-survey recipe should
// miss the cache cleanly, so keep the original minimum input list.
const recorded=['public/props-ext/street-signs.js','public/props-ext/street-signs-list.js'];
export const letteringSources=['0','1','2'].map(i=>'data/shaders/streamer-shaders/lettering.'+i+'.glsl');
const valid=path=>letteringSources.includes(path) || validInput(path);
const sha=b=>createHash('sha256').update(b).digest('hex');
const sourceName='StreetInputs.json';

export function boardSources(inputs) {
  if (!Array.isArray(inputs) || inputs.length>16000 || !inputs.every(valid) ||
      !required.every(path=>inputs.includes(path))) throw Error('Unrecognised street recipe');
  return [...new Set([...inputs,...recorded,...letteringSources,...stages.map(k=>'tools/pc/world/'+k+'.mjs')])].sort();
}

function bytes(folder,path) {
  const file=join(folder,path);
  const info=lstatSync(file,{throwIfNoEntry:false});
  if (!info) return;
  if (!info.isFile() || relative(folder,realpathSync(file)).split(sep).join('/')!==path)
    throw Error('Linked street input '+path);
  return readFileSync(file);
}

export function boardKey(inputs,folder=root) {
  const base=realpathSync(folder);
  const hash=createHash('sha256').update(JSON.stringify([process.versions.node,process.platform,process.arch]));
  for (const path of boardSources(inputs)) {
    const contents=bytes(base,path);
    hash.update(JSON.stringify([path,contents && sha(contents)]));
  }
  return hash.digest('hex');
}

// Detect partial records before taking the fast path. Scene and texture
// bytes are verified separately by meshCache, using their own digests.
const recipe=(scope,inputs,cells)=>sha(JSON.stringify([scope,inputs,cells]));

export function boardRecord(scope,sources,cells,folder=root) {
  const inputs=boardSources(sources);
  return {version:1,scope,inputs,key:boardKey(inputs,folder),cells,record:recipe(scope,inputs,cells)};
}

export function readBoardCook(pack) {
  const path=join(pack,sourceName);
  try {
    const s=lstatSync(path,{throwIfNoEntry:false});
    if (!s) return;
    if (!s.isFile() || s.size>2*1024*1024 || realpathSync(path)!==join(realpathSync(pack),sourceName))
      throw Error('Invalid street input record');
    const data=JSON.parse(readFileSync(path));
    if (data?.version!==1 || typeof data.scope!=='string' || !Array.isArray(data.cells) ||
        !Array.isArray(data.inputs) || data.inputs.length>16000 ||
        recipe(data.scope,data.inputs,data.cells)!==data.record) return;
    const inputs=boardSources(data.inputs);
    if (JSON.stringify(inputs)===JSON.stringify(data.inputs)) return data;
  } catch (e) { if (!(e instanceof SyntaxError)) throw e; }
}

export function boardInputs(folder) {
  return readBoardCook(join(folder,'out/pc-ue/Unreal'))?.inputs??[];
}

export function letteringKey(folder=root) {
  const base=realpathSync(folder);
  const plain=letteringSources.map(p=>bytes(base,p).toString('utf8').replaceAll('\r\n','\n'));
  return sha(plain.join('\n')).slice(0,16);
}
