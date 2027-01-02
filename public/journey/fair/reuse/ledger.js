// Each edition owns a short run of three collections. Workshop and dispatch
// checkpoints are distinct from the main festival save and use no currency.
export const trades=['cloth','timber','dishes'];
export const storageKey='seoulworld-rpg.reuse.v1';
export const blank=()=>({week:1,stars:[0,0,0],receipts:[]});
export function edition({district,month,level}) {
  return JSON.stringify([district,month,level]);
}
function rating(n) {
  return Number.isInteger(n) && n>=0 && n<=3;
}
function valid(row) {
  return row && Number.isInteger(row.week) && row.week>=1 && row.week<=3 &&
    Array.isArray(row.stars) && row.stars.length===3 && row.stars.every(rating) &&
    Array.isArray(row.receipts) && [row.week-1,row.week].includes(row.receipts.length) &&
    row.receipts.every(r=>r && Number.isInteger(r.score) && r.score>=4 && r.score<=12 &&
      Number.isInteger(r.time) && r.time>0 && r.time<10000 &&
      Array.isArray(r.clients) && r.clients.length===3 && new Set(r.clients).size===3 &&
      r.clients.every(x=>Number.isInteger(x)&&x>=0&&x<6)) &&
    (row.receipts.length<row.week || row.stars.every(Boolean));
}
export function restore(text) {
  if (text===null) return new Map();
  const list=JSON.parse(text);
  if (!Array.isArray(list) || list.length>120) throw Error('Unknown collection');
  const rows=new Map();
  for (const pair of list) {
    if (!Array.isArray(pair)||pair.length!==2||typeof pair[0]!=='string'||
      rows.has(pair[0])||!valid(pair[1])) throw Error('Invalid collection');
    rows.set(...pair);
  }
  return rows;
}
export function records(storage) {
  let raw,rows=new Map(),offline=false;
  try {
    raw=storage.getItem(storageKey);
    rows=restore(raw);
  } catch { offline=true; }
  return {
    get offline(){return offline;},
    read(key){return rows.get(key)||blank();},
    write(key,row) {
      if (!valid(row)) throw Error('Invalid result');
      rows.delete(key);
      rows.set(key,row);
      if (rows.size>120) rows.delete(rows.keys().next().value);
      if (offline) return;
      try {
        if (storage.getItem(storageKey)!==raw) {offline=true;return;}
        raw=JSON.stringify([...rows]);
        storage.setItem(storageKey,raw);
      } catch { offline=true; }
    },
  };
}
export function update(row,trade,stars) {
  const slot=trades.indexOf(trade);
  if (slot<0||!rating(stars)||!stars||row.week===row.receipts.length) return row;
  return {...row,stars:row.stars.map((n,i)=>i===slot?Math.max(n,stars):n)};
}
export function next(row) {
  if(row.week!==row.receipts.length||row.week===3) return row;
  return {...row,week:row.week+1,stars:[0,0,0]};
}
