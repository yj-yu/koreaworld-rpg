// Run node scripts/journey/rail-connection-packs.mjs [--check] after connection-bake.mjs.
// Source IDs, licenses and estimates follow scripts/journey/connection-bake.mjs.
// The station button uses the same v2 connection data as the full directory.
// Retain original direction, stop coordinates, timetable IDs, tie order and
// even stations lacking a current departure. Eligibility is evaluated against
// the live rail exit, so changing an entrance never requires a bus rebake.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { areas } from '../../public/journey/connection-index.js';
import { railSources } from '../../public/journey/connection-onward-core.js';
import { version } from '../../public/journey/connection-core.js';

function subset(data) {
  if (data.v !== version || data.tour !== undefined) throw Error('Unexpected connection schema');
  const pack = { v:data.v, area:data.area, terms:[], sites:[], stops:[], lines:[], rows:[] };
  function indices(field) {
    const ids = new Map();
    return id => {
      if (!Number.isInteger(id) || !data[field][id]) throw Error('Unknown '+field+' index');
      if (!ids.has(id)) {
        ids.set(id,pack[field].length);
        pack[field].push(data[field][id]);
      }
      return ids.get(id);
    };
  }
  const hub = indices('terms'), site = indices('sites'), stop = indices('stops'), line = indices('lines');
  for (const [t,s,back,l,a,b,first,last,start,count,next] of data.rows) {
    if (data.terms[t][4] !== 1) continue;
    pack.rows.push([hub(t),site(s),back,line(l),stop(a),stop(b),first,last,start,count,stop(next)]);
  }
  return pack;
}

const check = process.argv.includes('--check');
const targets = new Map(railSources.map(([id,,url]) => [id,url]));
let stations = 0, legs = 0;
for (const [area,,url] of areas) {
  const pack = subset(JSON.parse(readFileSync(url)));
  if (pack.area !== area) throw Error('Unexpected area '+pack.area);
  if (!pack.rows.length) continue;
  const target = targets.get(area);
  if (!target) throw Error('Add a rail source for '+area);
  targets.delete(area);
  const text = JSON.stringify(pack);
  if (check) {
    if (readFileSync(target,'utf8').trim() !== text) throw Error('Stale rail connections for '+area);
  } else {
    mkdirSync(new URL('.',target),{recursive:true});
    writeFileSync(target,text+'\n');
  }
  stations += pack.terms.length;
  legs += pack.rows.length;
}
if (targets.size) throw Error('Unused rail source: '+[...targets.keys()]);
console.log(stations+' rail hubs, '+legs+' directional bus links');
