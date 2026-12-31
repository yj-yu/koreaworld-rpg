// node scripts/journey/museum-bake.mjs [--check]
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { regions } from '../regional-relay/districts.mjs';
import { cities, metroMuseums } from './museum-metros.mjs';
import { museumDetails, pageFacts } from './museum-details.mjs';
import { museumWards } from './museum-wards.mjs';
import { collectMuseums } from './museum-source.mjs';

export function bakeMuseums(root) {
  const records = collectMuseums(root,{includeReviewed:true});
  const lookup = museumDetails(root);
  records.push(...metroMuseums(root,records));
  const addresses = museumWards(root);
  const result = [...regions,...cities].map(({id,name})=>{
    const rows = records.filter(r=>r.region===id)
      .map(r=>[r.district,r.name,r.lat,r.lon]);
    const {facts,mobility} = pageFacts(rows,lookup);
    const wards = addresses.group(name,rows,facts);
    const text = JSON.stringify({v:1,province:name,rows,facts,wards,mobility})+'\n';
    const bytes = Buffer.byteLength(text);
    const gzip = gzipSync(text).length;
    if (!rows.length || rows.length>180 || bytes>12288 || gzip>4096) {
      throw Error('Review museum pack size for '+name);
    }
    return {id,name,rows,text,bytes,gzip};
  });
  addresses.finish();
  return result;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const root = fileURLToPath(new URL('../../',import.meta.url));
  const check = process.argv.includes('--check');
  const folder = resolve(root,'public/data/museum-local');
  if (!check) mkdirSync(folder,{recursive:true});
  for (const {id,name,rows,text,bytes,gzip} of bakeMuseums(root)) {
    const file = resolve(folder,id+'.json');
    if (!check) writeFileSync(file,text);
    else if (readFileSync(file,'utf8').replaceAll('\r\n','\n')!==text) throw Error('Rebake museums for '+name);
    console.log(name,rows.length,'sites,',bytes,'bytes,',gzip,'gzip');
  }
}
