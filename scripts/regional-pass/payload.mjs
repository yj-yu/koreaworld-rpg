import {readFileSync,readdirSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';

// These are unbundled browser modules. Each file is fetched and compressed
// separately. A combined gzip of concatenated JS would understate the bytes.
const publicRoot = new URL('../../public/',import.meta.url);
const moduleDir = 'journey/regional-pass/';
const dataDir = 'data/regional-pass/';

function bytes(body) {
  return {raw:Buffer.byteLength(body),gzip:gzipSync(body).length};
}

export function localImports(body) {
  const statics = new Set();
  const deferred = new Set();
  for (const line of body.split('\n')) {
    const match = line.match(/^\s*(?:import|export)\s+(?:[^'"]*?\s+from\s*)?['"](\.\.?\/[a-z0-9-]+\.js)['"]/);
    if (match) statics.add(match[1].replace(/^\.\//,''));
  }
  for (const [,name] of body.matchAll(/\bimport\(\s*['"]\.\/([a-z0-9-]+\.js)['"]\s*\)/g)) {
    deferred.add(name);
  }
  return {statics:[...statics],deferred:[...deferred]};
}

function readDir(path,suffix,root) {
  const folder = new URL(path,root);
  return new Map(readdirSync(folder).filter(name=>name.endsWith(suffix)).sort().map(name=>{
    const url = new URL(name,folder);
    const data = readFileSync(url);
    const imports = suffix==='.js'?localImports(data.toString()):{};
    return [name,{...bytes(data),...imports}];
  }));
}

export function closure(modules,roots,{dynamic=false}={}) {
  const queue = [...roots];
  const visited = new Set();
  while (queue.length) {
    const name = queue.pop();
    if (visited.has(name)) continue;
    const node = modules.get(name);
    if (!node) throw Error('Missing regional module '+name);
    visited.add(name);
    queue.push(...node.statics);
    if (dynamic) queue.push(...node.deferred);
  }
  return [...visited].sort();
}

export function summarize(files,names) {
  let raw = 0;
  let gzip = 0;
  for (const name of new Set(names)) {
    const file = files.get(name);
    if (!file) throw Error('Unknown payload '+name);
    raw += file.raw;
    gzip += file.gzip;
  }
  return {raw,gzip};
}

const themes = [
  ['delivery','market-extra.js','market-circuits.json'],
  ['tourism','heritage-extra.js','heritage-tourism.json'],
  ['trails','heritage-extra.js','heritage-trails.json'],
  ['bus','transit-extra.js','transit-bus.json'],
  ['ferry','port-extra.js','port-yeosu.json']
];

export function payload(root=publicRoot) {
  const modules = readDir(moduleDir,'.js',root);
  // Cold journeys also fetch the shared marker registry. Keep it in
  // the module graph so later views can reuse the cached module.
  const pins = '../map-pins.js';
  const body = readFileSync(new URL(moduleDir+pins,root));
  modules.set(pins,{...bytes(body),...localImports(body.toString())});
  const packs = readDir(dataDir,'.json',root);
  const home = closure(modules,['index.js']);
  const all = closure(modules,['index.js'],{dynamic:true});
  const dormant = [...modules.keys()].filter(key=>!all.includes(key));
  const views = {};
  function view(key,roots,files=[],previous=[]) {
    const warm = new Set(previous);
    const js = closure(modules,roots).filter(file=>!warm.has(file));
    const code = summarize(modules,js);
    const data = summarize(packs,files);
    views[key] = {
      js,files,
      requests:js.length+files.length,
      raw:code.raw+data.raw,
      gzip:code.gzip+data.gzip
    };
    return js;
  }
  view('open',['index.js']);
  view('directory',['atlas-sheet.js'],['atlas.json'],home);
  view('directions',['directions-sheet.js'],[],home);
  for (const [category,entry,file] of themes) {
    const base = view(category,[category+'.js'],[],home);
    const warm = home.concat(base);
    // A delivery listing fetches its two optional imports with the pack.
    // Include them in that view and in the cache inherited by the planner.
    const listing = category === 'delivery' ? modules.get(entry).deferred : [];
    if (category === 'bus') {
      listing.push('rail-relay.js');
      view('bus-relay-restore',['index.js',entry,'rail-relay.js'],[file]);
    }
    const files = [file];
    if (category === 'trails') {
      view('summit-restore',['index.js','summits.js'],['summits.json']);
    }
    const extra = view(category+'-more',['browse.js',entry,...listing],files,warm);
    if (category==='trails') {
      view('summit-detail',['summits.js'],['summits.json'],warm.concat(extra));
      view('scenic-full',['summits.js'],[file,'summits.json'],home);
    }
    const planning = ['plan-sheet.js'];
    if (category==='delivery') planning.push('market-itinerary.js');
    view(category+'-plan',planning,[],warm.concat(extra));
    // Restore never evaluates the browser list, planner sheet or directory.
    view(category+'-restore',['index.js',category==='trails'?'summits.js':entry],[file]);
  }
  return {
    dormant,views,
    code:Object.fromEntries(modules),
    data:Object.fromEntries(packs)
  };
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const report = payload();
  if (process.argv.includes('--json')) console.log(JSON.stringify(report,null,2));
  else {
    for (const [name,view] of Object.entries(report.views)) {
      console.log(name,view.requests,'requests',view.raw,'bytes',view.gzip,'gzip');
    }
    console.log('Unreachable modules',report.dormant);
  }
}
