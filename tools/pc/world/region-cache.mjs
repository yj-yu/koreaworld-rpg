// A cache hit must match the original source, every recorded dependency
// (including absent files), the converter version and every output hash.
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
const format=3;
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
  (tables.has(file) || /^out\/pc-sync\/terrain\/10_\d{3}_\d{3}\.png$/.test(file) ||
    /^out\/pc-sync\/maps\/[a-z][a-z0-9_-]{0,30}\/(?:Index\.json|14_\d{1,5}_\d{1,5}\.(?:png|pbf))$/.test(file) ||
    /^(?:(?:tools\/pc|src|scripts\/lib|public)\/[A-Za-z0-9_./-]+|package(?:-lock)?\.json|world\.json)$/.test(file));
export { valid as validInput };
const required=['package-lock.json','tools/pc/world/compile-region.mjs','tools/pc/world/region.mjs',
  'tools/pc/world/build-inputs.mjs','tools/pc/world/region-cache.mjs','tools/pc/layout.mjs',
  'tools/pc/tile.mjs','world.json','public/chunks/manifest.json','tools/pc/world/region-reach.mjs',
  'tools/pc/world/landmark-rows.mjs','src/districts.js','src/chunk-format.js'];

export function regionCache(out,folder=root,reach=2,signBook=null) {
  if (!Number.isInteger(reach) || reach<2) throw Error('Invalid inspection reach');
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
    const key=[format,process.versions.node,process.arch,process.platform,signBook,process.env.KOOP_MAP_PACK||null];
    // Do not reuse a previous nine-tile bake as an extended panorama.
    if (reach!==2) key.push(reach);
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
      local=project?.(stem,reach);
    }
    key.push(stem);
    for(const name of paths) {
      const i=maps.indexOf(name);
      key.push([name,i!==-1 && local?hash(JSON.stringify(local[i])):seen.get(name)]);
    }
    return hash(JSON.stringify(key));
  }
  const check=(file,digest,optional=false)=>{
    try {return hash(readFileSync(file))===digest;}
    catch(e) { if (e.code==='ENOENT') return optional && digest===null; throw e; }
  };
  return {
    current(stem,region) {
      const prev=previous[stem];
      if (!prev?.key || fingerprint(stem,prev.inputs)!==prev.key ||
          !check(region+'.kwr',prev.geometry)||!check(region+'.json',prev.layout)||
          !check(region+'.ksg',prev.signs,true)) return false;
      rows[stem]=prev;
      return true;
    },
    store(stem,inputs,{layout,geometry,signs=null}) {
      const key=fingerprint(stem,inputs);
      if (key) rows[stem]={key,inputs,layout,geometry,signs};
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
