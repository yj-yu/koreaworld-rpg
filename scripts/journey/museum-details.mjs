// Join by exact source name and both coordinates before any sorting.
// Neither province order nor name alone identifies a museum.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { facilities, operators, day, since, validFacts } from '../../public/journey/museum-directory-core.js';

export function packFacts(stamp,kind,keys) {
  const owner = operators.findIndex(([name])=>name===kind);
  const date = Date.parse(stamp);
  if (owner<0 || !Number.isFinite(date) || new Date(date).toISOString().slice(0,10)!==stamp ||
      !Array.isArray(keys) || new Set(keys).size!==keys.length) throw Error('Unexpected museum information');
  let mask = 0;
  for (const key of keys) {
    const bit = facilities.findIndex(([name])=>name===key);
    if (bit<0 || bit>=16) throw Error('Unknown museum facility');
    mask |= 1<<bit;
  }
  const code = (date-since)/day*4096 + (mask & 1023)*4 + owner;
  if (!validFacts(code)) throw Error('Review museum register date');
  return code | ((mask>>10)<<24);
}

export function pageFacts(rows,lookup) {
  const mobility = {};
  const facts = rows.map((row,i)=>{
    const code = lookup(row);
    if (code>>>24) mobility[i] = code>>>24;
    return code & 0xffffff;
  });
  return Object.keys(mobility).length ? {facts,mobility} : {facts};
}

export function museumDetails(root) {
  const read = name=>JSON.parse(readFileSync(resolve(root,'data/places/'+name+'.json'),'utf8'));
  const source = read('portal-leisure').groups.museum;
  const records = read('museum-facilities');
  if (records.version!==1 || records.url!==source.url || records.license!==source.license ||
      records.fields.join('/')!=='name/lat/lon/date/operator/facilities' ||
      source.rows.length!==records.rows.length) throw Error('Review museum facility source');
  const info = new Map();
  for (const [name,lat,lon,date,type,features] of records.rows) {
    const key = JSON.stringify([name,lat,lon]);
    if (info.has(key) || date<source.dates[0] || date>source.dates[1]) throw Error('Unexpected museum record');
    info.set(key,packFacts(date,type,features));
  }
  function lookup(pin) {
    const code = info.get(JSON.stringify(pin));
    if (code===undefined) throw Error('Museum register pins changed');
    return code;
  }
  source.rows.forEach(lookup);
  return ([,name,lat,lon])=>lookup([name,lat,lon]);
}
