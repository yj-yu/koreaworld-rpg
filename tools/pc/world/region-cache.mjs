// A cache hit must match the original source, every recorded dependency
// (including absent files), the converter version and both output hashes.
// This is only an acceleration of the offline inspection bake. Live travel
// never waits on these samples and reads current tiles as the camera moves.
import { createHash } from 'node:crypto';
import { readFileSync,lstatSync,realpathSync,mkdirSync } from 'node:fs';
import { dirname,join,relative,sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { publish } from './protocol.mjs';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const hash=data=>createHash('sha256').update(data).digest('hex');
const format=1;
const valid=file=>typeof file==='string' && !file.split('/').some(x=>!x || x==='.' || x==='..') &&
  /^(?:(?:tools\/pc|src|scripts\/lib|public)\/[A-Za-z0-9_./-]+|package(?:-lock)?\.json|world\.json)$/.test(file);
const required=['package-lock.json','tools/pc/world/compile-region.mjs','tools/pc/world/region.mjs',
  'tools/pc/world/build-inputs.mjs','tools/pc/world/region-cache.mjs','tools/pc/layout.mjs',
  'tools/pc/tile.mjs','world.json','public/chunks/manifest.json'];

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
  const rows={},seen=new Map();
  function fingerprint(inputs) {
    if (!Array.isArray(inputs) || !inputs.length || !inputs.every(valid)) return null;
    const paths=Array.from(new Set([...required,...inputs])).sort();
    const key=[format,process.versions.node,process.arch,process.platform];
    for (const name of paths) {
      if (!seen.has(name)) {
        const file=join(base,name);
        const stat=lstatSync(file,{throwIfNoEntry:false});
        if (stat && (!stat.isFile() || relative(base,realpathSync(file)).split(sep).join('/')!==name))
          throw Error('Unexpected linked region input '+name);
        seen.set(name,stat?hash(readFileSync(file)):null);
      }
      key.push([name,seen.get(name)]);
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
      if (!prev?.key || fingerprint(prev.inputs)!==prev.key ||
          !check(region+'.kwr',prev.geometry)||!check(region+'.json',prev.layout)) return false;
      rows[stem]=prev;
      return true;
    },
    store(stem,inputs,{layout,geometry}) {
      const key=fingerprint(inputs);
      if (key) rows[stem]={key,inputs,layout,geometry};
    },
    finish() {
      mkdirSync(dirname(cache),{recursive:true});
      publish(cache,JSON.stringify({format,rows})+'\n');
    }
  };
}
