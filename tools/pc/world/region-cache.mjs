// A cache hit must match the original source, every recorded dependency
// (including absent files), the converter version and both output hashes.
// This is only an acceleration of the offline inspection bake. Live travel
// never waits on these samples and reads current tiles as the camera moves.
import { createHash } from 'node:crypto';
import { readFileSync,lstatSync,realpathSync,mkdirSync } from 'node:fs';
import { dirname,join,relative,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { projectMaps,maps } from './region-reach.mjs';
import { publish } from './protocol.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const hash=data=>createHash('sha256').update(data).digest('hex');
const format=2;
// src/worker-tables.js imports these in every region. Hash each complete
// source when observed, including frontage modules outside scripts/lib.
const tables=new Set([
  'data/annexes.json','data/real-shops.json','data/shop-wall-boxes.json',
  'scripts/sanbon/upper-fronts.mjs',
  'scripts/jongno/avenue-fronts.mjs','scripts/jongno/nakwon-fronts.mjs',
  'scripts/moran/upper-fronts.mjs',
  'scripts/snu-station/bongcheon-ro-fronts.mjs','scripts/snu-station/gwanak-ro-fronts.mjs',
  'scripts/snu-station/corner-fronts.mjs','scripts/snu-station/east-fronts.mjs','scripts/snu-station/north-fronts.mjs',
  'scripts/pyeongchon/upper-fronts.mjs',
  'scripts/snu-station/sharosu-fronts.mjs','scripts/snu-station/upper-fronts.mjs','scripts/snu-station/west-fronts.mjs'
]);
const valid=file=>typeof file==='string' && !file.split('/').some(x=>!x || x==='.' || x==='..') &&
  (tables.has(file) || /^(?:(?:tools\/pc|src|scripts\/lib|public)\/[A-Za-z0-9_./-]+|package(?:-lock)?\.json|world\.json)$/.test(file));
export { valid as validInput };
const required=['package-lock.json','tools/pc/world/compile-region.mjs','tools/pc/world/region.mjs',
  'tools/pc/world/build-inputs.mjs','tools/pc/world/region-cache.mjs','tools/pc/layout.mjs',
  'tools/pc/tile.mjs','world.json','public/chunks/manifest.json','tools/pc/world/region-reach.mjs',
  'tools/pc/world/landmark-rows.mjs','src/districts.js','src/chunk-format.js'];

export function regionCache(out,folder=root) {
  const cache=join(out,'..','pc-sync','regions.json');
  const base=realpathSync(folder);
  let previous={};
  try {
    const json=JSON.parse(readFileSync(cache,'utf8'));
    if (json?.format===format && json.rows) previous=json.rows;
  } catch (e) {
    if (e.code!=='ENOENT' && !(e instanceof SyntaxError)) throw e;
  }
  // A first or forced bake may skip current(). Pin the shared
  // indices before the worker starts, even on those two paths.
  function readInput(name) {
    const file=join(base,name);
    const stat=lstatSync(file,{throwIfNoEntry:false});
    if (stat && (!stat.isFile() || relative(base,realpathSync(file)).split(sep).join('/')!==name))
      throw Error('Unexpected linked region input '+name);
    return stat?readFileSync(file):null;
  }
  const shared=[...maps,'public/chunks/manifest.json'],snapshot=shared.map(readInput);
  const rows={},seen=new Map(shared.map((name,i)=>[name,snapshot[i] && hash(snapshot[i])]));
  let project;
  function fingerprint(stem,inputs) {
    if (!Array.isArray(inputs) || !inputs.length || !inputs.every(valid)) return null;
    const paths=Array.from(new Set([...required,...inputs])).sort();
    const key=[format,process.versions.node,process.arch,process.platform];
    for (const name of paths) {
      if (!seen.has(name)) {
        const bytes=readInput(name);
        seen.set(name,bytes && hash(bytes));
      }
    }
    // Use the validated snapshot for complete recipes only. A partial
    // recipe, alternate origin or unsupported map retains whole-file hashes.
    let local;
    if (maps.every(name=>paths.includes(name) && seen.get(name)) && seen.get('public/chunks/manifest.json')) {
      if (project===undefined) {
        project=projectMaps(...snapshot.map(bytes=>JSON.parse(bytes))) ?? null;
        snapshot.length=0;
      }
      local=project?.(stem);
    }
    key.push(stem);
    for(const name of paths) {
      const i=maps.indexOf(name);
      key.push([name,i!==-1 && local?hash(JSON.stringify(local[i])):seen.get(name)]);
    }
    return hash(JSON.stringify(key));
  }
  const check=(file,digest)=>{
    try {return hash(readFileSync(file))===digest;}
    catch(e) { if (e.code==='ENOENT') return false; throw e; }
  };
  return {
    current(stem,region) {
      const prev=previous[stem];
      if (!prev?.key || fingerprint(stem,prev.inputs)!==prev.key ||
          !check(region+'.kwr',prev.geometry)||!check(region+'.json',prev.layout)) return false;
      rows[stem]=prev;
      return true;
    },
    store(stem,inputs,{layout,geometry}) {
      const key=fingerprint(stem,inputs);
      if (key) rows[stem]={key,inputs,layout,geometry};
    },
    finish() {
      for (const name of shared) {
        const bytes=readInput(name);
        if ((bytes && hash(bytes))!==seen.get(name)) throw Error('Region input changed during bake: '+name);
      }
      mkdirSync(dirname(cache),{recursive:true});
      publish(cache,JSON.stringify({format,rows})+'\n');
    }
  };
}
