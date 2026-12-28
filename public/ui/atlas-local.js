import {sheets} from './atlas-sheets.js';

const span=32000;
const index=m=>Math.floor(m/span);
const id=(x,z)=>x+'_'+z;
const kinds=new Set(['forest','museum','heritage','tourism','info','camp','fishing','market','school','library','park','village']);

export function visibleSheets({x0,z0,x1,z1}) {
  const keys=[];
  for(let i=index(x0);i<=index(x1);i++) for(let j=index(z0);j<=index(z1);j++) {
    const key=id(i,j);
    if(sheets.has(key)) keys.push(key);
  }
  if(keys.length>4) {
    const x=(x0+x1)/2/span-.5,z=(z0+z1)/2/span-.5;
    const distance=key=>{
      const [i,j]=key.split('_');
      return (i-x)**2+(j-z)**2;
    };
    keys.sort((a,b)=>distance(a)-distance(b));
    keys.length=4;
  }
  return keys;
}

function valid(rows,key) {
  return Array.isArray(rows) && rows.length<=128 && rows.every(row=>{
    if(!Array.isArray(row) || row.length!==4) return false;
    const [name,kind,x,z]=row;
    return typeof name==='string' && name.length>0 && name.length<=26 &&
      kinds.has(kind) && Number.isInteger(x) && Number.isInteger(z) &&
      id(index(x),index(z))===key;
  });
}

export function localDirectory(request=fetch,delay=150) {
  const cache=new Map();
  let active,left,right,top,bottom;
  function retire(keep) {
    for(const [key,entry] of cache) if(!keep.includes(key)) {
      clearTimeout(entry.timer);
      entry.controller?.abort();
      cache.delete(key);
    }
  }
  function stop() {
    active=undefined;
    retire([]);
  }
  async function load(key,entry,dirty) {
    entry.timer=undefined;
    entry.controller=new AbortController();
    const {signal}=entry.controller;
    try {
      const response=await request('data/atlas-poi/'+key+'.json',{signal,priority:'low'});
      if(!response.ok || signal.aborted) return;
      const rows=await response.json();
      if(signal.aborted) return;
      if(!valid(rows,key)) {
        globalThis.dispatchEvent?.(new Event('koop:skew'));
        return;
      }
      entry.rows=rows;
      dirty();
    } catch {
      // Optional. A failed sheet retries on the next visit, never on every repaint.
    }
  }
  function visit(bounds,dirty,emit) {
    // A small pan changes the clipping rectangle, not the requested tiles.
    // Wider views rank by distance to the centre, even within the same grid.
    const a=index(bounds.x0), b=index(bounds.x1), c=index(bounds.z0), d=index(bounds.z1);
    if(!active || left!==a || right!==b || top!==c || bottom!==d || (b-a+1)*(d-c+1)>4) {
      left=a; right=b; top=c; bottom=d;
      const keys=visibleSheets(bounds);
      if(!active || keys.length!==active.length || keys.some((k,i)=>k!==active[i])) {
        retire(keys);
        active=keys;
        // Debounce each visible sheet independently. Crossing a seam must
        // not postpone sheets that stayed on screen during the entire pan.
        for(const key of keys) if(!cache.has(key)) {
          const entry={rows:[],controller:null};
          entry.timer=setTimeout(()=>load(key,entry,dirty),delay);
          cache.set(key,entry);
        }
      }
    }
    for(const key of active) {
      const entry=cache.get(key);
      if(!entry) continue;
      for(const row of entry.rows) {
        const x=row[2], z=row[3];
        if(x>=bounds.x0 && x<=bounds.x1 && z>=bounds.z0 && z<=bounds.z1)
          if(emit(row)===false) return;
      }
    }
  }
  return {visit,stop};
}
