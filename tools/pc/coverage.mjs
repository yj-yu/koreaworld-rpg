// Read the entire game tree, including code loaded after the first frame.
// Classify imports without running game modules or storing private records.
import { createHash } from 'node:crypto';
import { readFileSync,readdirSync,mkdirSync,writeFileSync } from 'node:fs';
import { join,posix,resolve } from 'node:path';
import { moduleRequests,runtimeFiles } from './runtime-index.mjs';
import { gamePath } from './source-trace.mjs';
import { assets,assetPath } from './asset-index.mjs';
import { storageIndex } from './storage-index.mjs';
import { pathToFileURL } from 'node:url';

const required=[
  'src/chunk-worker.js','src/korea-stream.js','src/night-windows-lit.js','public/lib/sun-times.js','public/npc/gait.js',
  'src/walking.js','src/autofly.js','src/streamer.js','src/traffic/index.js','src/fleet/boarding.js',
  'public/app-ext/fleet.js','public/people/parts.js','public/people/wardrobe.js','public/economy/econ-core.js','public/god/body.js',
  'public/npc/npc.js','public/npc/work-day.js','public/npc/life-pay.js','public/npc/daily-life.js','public/journey/city-core.js'
];
const script=/\.m?js$/;
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const groups=[
  ['citizens','시민, 일과, 대화','Citizens, daily life and dialogue',/^(?:npc|social|life|llm|population)\//],
  ['mobility','보행, 차량, 교통','Walking, fleet and traffic',/^(?:(?:traffic|traffic-ext|fleet|nav|carjack|racing|swim)\/|(?:app-ext\/)?(?:walking|fleet|autofly|crossing|road-|traffic|rail|subway|metro|swim))/],
  ['travel','탐험과 활동','Travel and activities',/^(?:quests|journey|interact|dmz|space|project)\//],
  ['people','인물, 소유와 저장','Avatar, ownership and saves',/^(?:(?:avatar|people|god|share)\/|suit)/],
  ['society','경제, 정책, 모형','Economy, policy and models',/^(?:gov|economy|whatif|nationsim|news|twin)\//],
  ['world','지형, 명소, 건물','Terrain, landmarks and buildings',/^(?:(?:props|props-ext|structs|landmarks|hanriver|home)\/|app-ext\/(?:north-|heritage|decks|guide-|meadow)|chunk-|korea-|han|streamer|district|building|facade|apt-|alley-|tree-|dem-)/],
  ['screens','화면, 지도, 휴대전화','Screens, maps and phone',/^(?:(?:ui|phone|mobile|i18n|search)\/|(?:app-ext\/)?(?:map|mobile|search|ui-))/],
  ['services','공유 서비스','Community and services',/^(?:community|online|contribute)\//],
  ['present','화면 효과, 날씨, 소리','Rendering, weather and sound',/^(?:music\/|sfx\/|(?:app-ext\/)?(?:weather|render|sky-|sun-|night-|moon-|camera|cinematic|shad|flight-|environment|pbr-|glb-|gltf-|arch-|street-|surface-))/],
  ['core','실행과 공통 도구','Runtime and shared utilities',/.*/]
];
const family=path=>groups.find(g=>g[3].test(path.replace(/^(src|public)\//,'')))[0];

function list(root,dir,files=[]) {
  for(const e of readdirSync(join(root,dir),{withFileTypes:true}).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)) {
    const file=dir+'/'+e.name;
    if (e.isSymbolicLink()) throw Error('Linked game source '+file);
    if (e.isDirectory()) list(root,file,files);
    else if (e.isFile() && script.test(e.name)) files.push(file);
  }
  return files;
}

function readModule(root,file) {
  const bytes=readFileSync(join(root,file)),code=bytes.toString('utf8');
  const {requests,dynamic}=moduleRequests(file,code);
  const paths=new Set();
  for (const spec of requests) {
    if (!script.test(spec)) continue;
    const local=spec.startsWith('/')?'public'+spec:
      spec.startsWith('.')?posix.join(posix.dirname(file),spec):'';
    if (local && /^(src|public|tools\/pc)\//.test(local)) paths.add(local);
  }
  return {file,size:bytes.length,sha256:digest(bytes),imports:[...paths].sort(),dynamic};
}

const entries={
  movement:['tools/pc/world/physics.mjs','tools/pc/world/control.mjs'],
  people:['tools/pc/world/person.mjs','tools/pc/world/dress-worker.mjs'],
  citizens:['tools/pc/world/city.mjs','tools/pc/world/nation.mjs'],
  save:['tools/pc/world/trip.mjs','tools/pc/world/checkpoint.mjs'],
  rendering:['tools/pc/world/layers.mjs','tools/pc/tile.mjs'],
  world:['tools/pc/world/region.mjs','tools/pc/world/rooms.mjs','tools/pc/world/landscape-worker.mjs']
};

export function inspect(root,loaded=new Set(),activity) {
  const files=[...list(root,'src'),...list(root,'public')].sort();
  const modules=new Map(files.map(file=>[file,readModule(root,file)]));
  const direct=new Map(),via=new Map();
  function walk(name,origin,visited) {
    if(visited.has(origin)) return;
    visited.add(origin);
    const tool=origin.startsWith('tools/pc/');
    if (!modules.has(origin)) {
      if (!tool) return;
      modules.set(origin,readModule(root,origin));
    }
    if (!tool) {
      if(!via.has(origin)) via.set(origin,new Set());
      via.get(origin).add(name);
    }
    for (const next of modules.get(origin).imports) {
      if (tool && !next.startsWith('tools/pc/')) {
        if (!modules.has(next)) throw Error('Missing original game module '+next);
        if (!direct.has(next)) direct.set(next,new Set());
        direct.get(next).add(origin);
      }
      walk(name,next,visited);
    }
  }
  for(const [name,paths] of Object.entries(entries)) {
    const visited=new Set();
    for (const file of paths) walk(name,file,visited);
  }
  for (const path of required) if (!direct.has(path))
    throw Error('A shared PC import disappeared. Check the gameplay boundary for '+path);
  const offline=new Set(runtimeFiles(root));
  const rows=files.map(file=>({
    ...modules.get(file),group:family(file),importedBy:[...direct.get(file)??[]].sort(),
    reachableFrom:[...via.get(file)??[]].sort(),observed:loaded.has(file),offline:offline.has(file),
    ...(activity && {phases:[...(activity.get(file)?.phases??[])],called:activity.get(file)?.spans.size??0,
      requestedBy:[...(activity.get(file)?.requestedBy??[])].filter(f=>modules.has(f)).sort()})
  }));
  const stats=set=>{
    const n=pred=>set.filter(pred).length;
    return {modules:set.length,observed:n(r=>r.observed),offline:n(r=>r.offline),
      imported:n(r=>r.importedBy.length),reachable:n(r=>r.reachableFrom.length),
      ...(activity && {active:n(r=>r.called>0),functions:set.reduce((n,r)=>n+r.called,0)}),
      dynamicSites:set.reduce((k,v)=>k+v.dynamic,0)};
  };
  const domains=groups.map(([id,ko,en])=>({id,ko,en,...stats(rows.filter(row=>row.group===id))}));
  return {format:1,total:stats(rows),domains,rows};
}

export function observe(page,url) {
  const origin=new URL(url).origin,seen=new Set();
  page.on('response',r=>{
    if (!r.ok()) return;
    const name=gamePath(origin,r.url())??assetPath(origin,r.url());
    if (name) seen.add(name);
  });
  return seen;
}

export function report(root=process.cwd(),loaded,activity,samples) {
  const inventory=inspect(root,loaded,activity);
  inventory.assets=assets(root,loaded,activity);
  inventory.storage=storageIndex(root,inventory.rows.map(r=>r.file),samples);
  if (activity && !inventory.rows.some(r=>r.file==='src/main.js' && r.called))
    throw Error('No function samples from the game entry');
  if (loaded && !inventory.rows.some(r=>r.observed && r.file==='src/main.js'))
    throw Error('The local source session did not load the web entry');
  const target=join(root,'out/pc-coverage');
  mkdirSync(target,{recursive:true});
  const output=activity?'trace.json':loaded?'played.json':'modules.json';
  writeFileSync(join(target,output),JSON.stringify(inventory,null,2)+'\n',{mode:0o600});
  console.table(inventory.domains.map(({id,ko,en,...metrics})=>({domain:id,...metrics})));
  console.log('원본 모듈 / Original modules',inventory.total,'out/pc-coverage/'+output);
  console.log('저장 항목 / Storage keys',inventory.storage.total);
  console.log('데이터와 에셋 / Data and assets',inventory.assets.total);
  for (const row of inventory.storage.rows) if (row.owner==='review')
    console.warn('소유자 확인 / Review ownership',row.key,row.sources);
  console.log('직접 가져오기와 도달 가능 경로는 기능 완성률이 아닙니다. / Imports and reachable paths do not measure gameplay completeness.');
  return inventory;
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const result=report();
  if (process.argv.includes('--check-storage') && result.storage.total.review)
    throw Error('미분류 저장 이름을 검토하세요 / Review new storage names before transfer');
}
