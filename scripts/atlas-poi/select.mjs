// A dense neighbourhood should not exhaust the budget for an entire sheet.
export const size=32000, limit=128;
const key=(x,z,span)=>Math.floor(x/span)+'_'+Math.floor(z/span);
const compare=(a,b)=>a<b?-1:a>b?1:0;
const identity=name=>name.replace(/[\s,()_-]/g,'').toLowerCase();
const priority=['museum','forest','tourism','heritage','village','info','library','park','camp','fishing'];

export function unique(existing,candidates) {
  const points=new Map();
  function add([name,,x,z]) {
    const id=identity(name);
    const known=points.get(id);
    if(known?.some(([a,b])=>Math.hypot(x-a,z-b)<500)) return false;
    if(!known) points.set(id,[[x,z]]);
    else known.push([x,z]);
    return true;
  }
  existing.forEach(add);
  return [...candidates].sort((a,b)=>priority.indexOf(a[1])-priority.indexOf(b[1])
    || compare(a[0],b[0]) || a[2]-b[2] || a[3]-b[3]).filter(add);
}

export function distribute(rows) {
  const sheets=new Map();
  for(const row of rows) {
    const [,,x,z]=row;
    const tile=key(x,z,size), cell=key(x,z,2000);
    if(!sheets.has(tile)) sheets.set(tile,new Map());
    const cells=sheets.get(tile);
    if(!cells.has(cell)) cells.set(cell,[]);
    cells.get(cell).push(row);
  }
  const output=new Map();
  for(const [tile,cells] of sheets) {
    const selected=[];
    for(let level=0;selected.length<limit;level++) {
      const before=selected.length;
      for(const list of cells.values()) {
        if(list[level]) selected.push(list[level]);
        if(selected.length===limit) break;
      }
      if(before===selected.length) break;
    }
    output.set(tile,selected);
  }
  return output;
}

// Some bulk uploads use the same fallback coordinate for unrelated addresses.
// Suppress the entire ambiguous cluster instead of choosing an arbitrary pin.
export function removeAmbiguous(records) {
  const groups=new Map();
  const key=([,kind,x,z])=>kind+'_'+x+'_'+z;
  for(const {row,address} of records) {
    const id=key(row);
    if(!groups.has(id)) groups.set(id,new Set());
    groups.get(id).add(address.replace(/\s/g,''));
  }
  return records.filter(r=>groups.get(key(r.row)).size===1).map(r=>r.row);
}
