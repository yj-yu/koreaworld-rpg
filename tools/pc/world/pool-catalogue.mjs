// Catalogue order is the same for a small inspection and the national
// atlas. A different set of basin IDs must never light the wrong floor.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { poolFull } from '../../../public/hanriver/pool-season.js';

export function poolCatalogue(data=JSON.parse(readFileSync(
  new URL('../../../public/data/hangang-pools.json',import.meta.url)))) {
  const pools=[...data.pools].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);
  const ids=pools.map(p=>p.id);
  if (!ids.length || ids.length>32 || new Set(ids).size!==ids.length ||
      ids.some(id=>typeof id!=='string' || !/^[0-9a-f-]{36}$/.test(id))) throw Error('Unknown Hangang pool catalogue');
  // The upper five bits bound the mask even in a reader with no local art.
  const key=createHash('sha256').update(ids.join('\n')).digest().readUInt32LE();
  const revision=(((ids.length-1)<<27)|((key&0x7ffffff)||1))>>>0;
  return {pools,ids,revision};
}

// Direct play calls the original calendar. A linked visit supplies the
// exact live water selection, including a season override or a late load.
export function poolSeason(plan) {
  const {ids,revision}=plan;
  let day,mask;
  return function state(r,date) {
    if (r.filled!==undefined) {
      if (!Array.isArray(r.filled) || r.filled.length>ids.length) return;
      let active=0;
      for (const id of r.filled) {
        const index=ids.indexOf(id);
        if (index<0 || active&(1<<index)) return;
        active|=1<<index;
      }
      return [revision,active>>>0];
    }
    const today=Math.floor((date+324e5)/864e5);
    if (today!==day) {
      mask=ids.reduce((bits,id,i)=>poolFull(id,date,null)?bits|(1<<i):bits,0)>>>0;
      day=today;
    }
    return [revision,mask];
  };
}
