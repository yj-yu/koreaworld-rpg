import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {parseArgs} from 'node:util';
import {fields} from '../atlas-poi/normalize.mjs';
import {registry,decode} from '../atlas-poi/palette.mjs';
import {evaluate} from './report.mjs';

const read=file=>JSON.parse(readFileSync(file,'utf8'));

function inspect(input,shards) {
  const files=readdirSync(shards).filter(f=>f.endsWith('.json')).sort();
  const index=registry(shards);
  const shipped=files.flatMap(file=>decode(file.slice(0,-5),read(join(shards,file)),index));
  if(!shipped.some(r=>Object.hasOwn(fields,r[1]))) throw Error('Missing portal pins');
  return evaluate({
    input:Object.fromEntries(Object.keys(fields).map(k=>[k,read(join(input,k+'.json'))])),
    origin:read('public/chunks/manifest.json').origin,
    bounds:read('public/data/korea-atlas.json').bounds,
    districts:read('data/gov/korea-sigungu-2025.json').rows,
    clusters:read('public/data/kr-dong-points.json'),
    shipped
  });
}

function print(report) {
  const {sources,references,reasons,batches,published}=report;
  console.log('Building centroids',references.centroids,'city groups',references.regions);
  console.log('Source rows before deduplication and display sampling');
  console.table(sources);
  console.log('Geographic checks',reasons);
  if(batches.length) console.table(batches);
  console.log('Published portal pins',published.portalPins,
    'rescued by local support',published.supported,
    'without eligible source',published.unresolved.length);
  for(const {row,reason} of published.unresolved.slice(0,10)) console.log(reason,...row);
  console.log('Centroids estimate local support. No coordinates were changed.');
}

try {
  const {values,positionals}=parseArgs({
    allowPositionals:true,
    options:{
      shards:{type:'string',default:'public/data/atlas-poi'},
      json:{type:'boolean'},check:{type:'boolean'},help:{type:'boolean'}
    }
  });
  if(values.help) {
    console.log('node scripts/atlas-poi-quality/audit.mjs INPUT_DIR [--shards DIR] [--json] [--check]');
    console.log('Run from the game root. INPUT_DIR contains filtered portal exports from fetch.py.');
    console.log('--check fails if any published portal pin has no geographically eligible source.');
  } else {
    if(positionals.length!==1 || !positionals[0]) throw Error('Expected one filtered source directory');
    const report=inspect(positionals[0],values.shards);
    if(values.json) console.log(JSON.stringify(report,null,2));
    else print(report);
    if(values.check && report.published.unresolved.length) process.exitCode=1;
  }
} catch(error) {
  console.error(error.message);
  process.exitCode=1;
}
