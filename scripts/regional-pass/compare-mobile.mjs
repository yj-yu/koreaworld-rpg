import {readFileSync} from 'node:fs';
import {parseArgs} from 'node:util';

// Read the JSON lines produced by browser-compare. Do not estimate an
// end-to-end percentile by adding individual step percentiles.
const {values,positionals} = parseArgs({
  options:{json:{type:'boolean'}},
  allowPositionals:true
});
if (positionals.length!==1) throw Error('Pass the JSON lines log from browser-compare.mjs');
const rows = readFileSync(positionals[0],'utf8').replace(/^\uFEFF/,'')
  .trim().split(/\r?\n/).map(line=>JSON.parse(line));
const [header] = rows;
const trials = rows.filter(row=>row.warmMs);
if (trials.map(row=>row.key).join('')!=='ABBA') throw Error('Expected one complete ABBA trial');
const summaries = rows.filter(row=>row.pooledMs);
if (summaries.length!==2) throw Error('Missing paired summaries');
const [before,after] = ['A','B'].map(key=>summaries.find(row=>row.key===key));
if (before?.samples!==after?.samples || before?.samples!==header.cycles*2) {
  throw Error('Inconsistent sample counts');
}

const metrics = [];
function add(name,unit,get) {
  const a = get(before);
  const b = get(after);
  if (![a,b].every(v=>Number.isFinite(v) && v>=0)) {
    throw Error('Bad measurement for '+name);
  }
  metrics.push({
    name,unit,before:a,after:b,
    difference:Number((b-a).toFixed(5)),
    percent:a===0?null:Number(((b-a)*100/a).toFixed(2))
  });
}
for (const step of ['menu','list','detail','close','work','elapsed']) {
  for (const field of ['p50','p95']) {
    add(step+' '+field,'ms',row=>row.pooledMs[step][field]);
  }
}
for (const key of ['warmOverBoot','peakOverWarm','retainedOverWarm','retainedOverBoot']) {
  add(key,'MiB',row=>row.meanMiB[key]);
}

const growth = trials.map(row=>({
  version:row.key,nodes:row.nodeDelta,listeners:row.listenerDelta
}));
if (growth.some(g=>![g.nodes,g.listeners].every(Number.isInteger))) {
  throw Error('Missing DOM growth measurements');
}
if (values.json) {
  console.log(JSON.stringify({header,samples:before.samples,metrics,growth},null,2));
} else {
  console.log('Chromium',header.chromium,'base',header.revision,'samples per version',before.samples);
  console.table(metrics);
  console.table(growth);
  console.log('Differences are observations on the host running Chromium. Repeat on target hardware.');
}
