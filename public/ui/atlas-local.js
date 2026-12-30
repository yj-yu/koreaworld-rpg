import {sheets} from './atlas-sheets.js';

const span=32000;
const index=m=>Math.floor(m/span);
const id=(x,z)=>x+'_'+z;
// The second column is a label palette, not a search category.
// Village landmarks include protected trees. See scripts/atlas-poi/palette.mjs.
const kinds=['forest','museum','heritage','tourism','info','camp','fishing','market','school','library','park','village'];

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

// Keep one flat array instead of a separate tuple and backing store for
// every offscreen pin. Only create tuples for emitted labels, preserving the
// identities of visible pins across repaints for the translation WeakMap.
function compact(rows,key) {
  if(!Array.isArray(rows) || rows.length>128) return;
  const data=new Array(rows.length*4);
  for(let i=0;i<rows.length;i++) {
    const row=rows[i];
    if(!Array.isArray(row) || row.length!==4) return;
    const [name,kind,x,z]=row;
    const palette=kinds.indexOf(kind);
    if(typeof name!=='string' || !name || name.length>26 || palette<0 ||
       !Number.isInteger(x) || !Number.isInteger(z) || id(index(x),index(z))!==key) return;
    data[i*4]=name;
    data[i*4+1]=palette;
    data[i*4+2]=x;
    data[i*4+3]=z;
  }
  return data;
}

export function localDirectory(request=fetch,delay=150) {
  const cache=new Map();
  // drawRegionalLabels tests at most 24 pins per frame across all sheets.
  // Keep only these slots even after panning over every pin on the sheet.
  const pins=[];
  let active,left,right,top,bottom;
  function retire(keep) {
    pins.length=0;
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
      const data=compact(rows,key);
      if(!data) {
        globalThis.dispatchEvent?.(new Event('koop:skew'));
        return;
      }
      entry.rows=data;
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
    let slot=0;
    for(const key of active) {
      const entry=cache.get(key);
      if(!entry) continue;
      const data=entry.rows;
      for(let i=0;i<data.length;i+=4) {
        const x=data[i+2], z=data[i+3];
        if(x<bounds.x0 || x>bounds.x1 || z<bounds.z0 || z>bounds.z1) continue;
        const name=data[i], kind=kinds[data[i+1]];
        let row=pins[slot];
        if(!row || row[0]!==name || row[1]!==kind || row[2]!==x || row[3]!==z) {
          row=[name,kind,x,z];
          if(slot<24) pins[slot]=row;
        }
        slot++;
        if(emit(row)===false) return;
      }
    }
  }
  return {visit,stop};
}
