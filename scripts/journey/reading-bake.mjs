import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { gzipSync } from 'node:zlib';
import { yearbook } from './reading-yearbook.mjs';
import { readingRooms } from './reading-rooms.mjs';

const ids = {
  강원:'gw', 경기:'gg', 경남:'gn', 경북:'gb', 대구:'dg', 대전:'dj', 부산:'bs', 세종시:'sj',
  울산:'us', 인천:'ic', 전남광주:'jn', 전북:'jb', 제주:'jj', 충남:'cn', 충북:'cb',
};

export function libraryPacks() {
  const groups = new Map();
  for (const {region,values} of readingRooms()) {
    if (!ids[region]) throw Error('Register library area '+region);
    if (!groups.has(region)) groups.set(region,[]);
    groups.get(region).push(values);
  }
  const extra = yearbook(groups);
  return Object.entries(ids).map(([region,id])=>{
    const rows = groups.get(region);
    if (!rows?.length || rows.length>320) throw Error('Review library count for '+region);
    const text = JSON.stringify({v:1,region,rows,yearbook:extra.get(region)})+'\n';
    const bytes = Buffer.byteLength(text), gzip = gzipSync(text).length;
    if (bytes>32768 || gzip>10240) throw Error('Review library page size for '+region);
    return {id,region,rows,text,bytes,gzip};
  });
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const check = process.argv.includes('--check');
  const dir = new URL('../../public/data/library-local/',import.meta.url);
  if (!check) mkdirSync(dir,{recursive:true});
  for (const {id,region,rows,text,bytes,gzip} of libraryPacks()) {
    const file = fileURLToPath(new URL(id+'.json',dir));
    if (check) {
      if (readFileSync(file,'utf8').replaceAll('\r\n','\n')!==text) throw Error('Rebuild '+file);
    } else writeFileSync(file,text);
    console.log(region,rows.length,'libraries',bytes,'bytes',gzip,'gzip');
  }
}
