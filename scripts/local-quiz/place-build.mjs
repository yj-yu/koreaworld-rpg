// node scripts/local-quiz/place-build.mjs [--check]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { groundAt } from '../lib/korea-landcover.mjs';
import { landSampler } from '../journey/tree-register.mjs';
import { provinces } from '../../public/journey/local-quiz/load.js';
import { resolvePlace, sourceIndex } from './place-sources.mjs';

const root = fileURLToPath(new URL('../../',import.meta.url));
const base = resolve(root,'public/journey/local-quiz');
const json = path=>JSON.parse(readFileSync(path,'utf8'));
const key = (source,ref)=>JSON.stringify([source,ref]);

export function buildPlaces() {
  const db = sourceIndex(root);
  const terrain = landSampler();
  const dry = (x,z)=>terrain(x,z) && groundAt(x,z).every(c=>c!==13 && c!==255);
  return provinces.map(({id,ko})=>{
    const rows = [], keys = new Set();
    for (const variant of ['packs','extra']) {
      const cards = json(resolve(base,variant,id+'.json'));
      const refs = json(resolve(root,'data/journey/local-quiz',
        variant==='packs'?'':'extra/audit',id+'.json'));
      const evidence = new Map(refs.map(r=>[key(r[0],r[1]),r]));
      if (evidence.size!==refs.length) throw Error('Duplicate quiz references');
      for (const row of cards) {
        const [city,,title,en,,,source,ref] = row;
        const code = key(source,ref);
        if (!city.startsWith(ko+' ') || keys.has(code)) throw Error('Unexpected quiz key '+city);
        keys.add(code);
        const point = resolvePlace(row,evidence.get(code),db,dry);
        if (point) rows.push([city,source,ref,title,en,...point]);
        evidence.delete(code);
      }
      if (evidence.size) throw Error('Unpaired evidence '+id);
    }
    const text = JSON.stringify({v:1,id,rows})+'\n';
    const bytes = Buffer.byteLength(text), gzip = gzipSync(text).length;
    if (!rows.length || rows.length>200 || bytes>32768 || gzip>10240) {
      throw Error('Review quiz map pack for '+id+' '+bytes+' '+gzip);
    }
    return {id,rows,text,bytes,gzip};
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const folder = resolve(base,'places');
  const check = process.argv.includes('--check');
  if (!check) mkdirSync(folder,{recursive:true});
  for (const {id,rows,text,bytes,gzip} of buildPlaces()) {
    const path = resolve(folder,id+'.json');
    if (!check) writeFileSync(path,text);
    else if (readFileSync(path,'utf8').replaceAll('\r\n','\n')!==text) {
      throw Error('Rebuild quiz places for '+id);
    }
    console.log(id,rows.length,'places,',bytes,'bytes,',gzip,'gzip');
  }
}
