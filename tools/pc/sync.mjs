// Development builds only. No ports, networking, user profiles or writes to
// the live web client. A receipt is valid for one local set of build outputs.
import { createHash, randomUUID } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { closeSync, existsSync, lstatSync, mkdirSync, openSync, readFileSync,
  readdirSync, readSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { packSeason } from './world/tree-art.mjs';
import { hallInputs } from './world/hall-inputs.mjs';
import { yardFiles,yards,yardRows,yardTiles } from './world/yard-sites.mjs';
import { selectedMap } from './world/map-tiles.mjs';
import { python } from '../../scripts/lib/python.mjs';
import { runtimeFiles } from './runtime-index.mjs';
import { districtInputs } from './world/district-paint.mjs';
import { displayInputs } from './world/display-sites.mjs';
import { boardInputs,boardKey } from './world/board-inputs.mjs';
import { paintModules,transportInputs,canPaint } from './world/transport-paint.mjs';
import { landmarkFitInputs } from './world/landmark-fit-inputs.mjs';

const root=fileURLToPath(new URL('../../',import.meta.url));
const shared=['src','public','data','world.json','package.json','package-lock.json','scripts/lib'];
const art=['tools/pc','out/pc/detail','out/pc/ultra','out/pc/actors'];
const targets={
  web:{ task:'pc:world', extra:['index.html','vite.config.js','scripts','tools/pc/world/archive.py'],
    output:['out/pc-world/World.zip','out/pc-world/Contents.json'] },
  unreal:{ task:'pc:atlas', extra:art, output:['out/pc-ue/Unreal','out/pc-ue/simulation','out/pc-ue/data'] },
  godot:{ task:'pc:native', extra:art, output:['out/pc-native'] }
};
const block=Buffer.allocUnsafe(1024*1024);
const version=2;
// These original modules run only in player sessions. None creates baked
// geometry, a reference day, shader data or a PC camera. Unclassified
// changes still use the full builder, which can reuse unchanged conversions.
const sessionOnly=new Set(['public/god/body.js','public/npc/life-pay.js',
  'public/lib/kr-occupation.js','public/lib/kr-paycheck.js','public/lib/kr-life-economy.js',
  'public/lib/tenure.js','public/lib/spend-log.js','tools/pc/life-state.mjs','tools/pc/life.mjs']);
// These PC tools run from source in a live session or produce a standalone
// portrait. They never enter a cooked region, the rule package or web ZIP.
// Unclassified tools remain inputs. Do not add a baked asset producer here.
const liveTools=new Set(['tools/pc/studio','tools/pc/source-trace.mjs','tools/pc/impact.mjs','tools/pc/coverage.mjs','tools/pc/storage-index.mjs','tools/pc/asset-index.mjs',...[
  'check','check-art','visit-art','visit-yard','check-services','check-tour','metro-trip','work-trip','purchase','test-weather','test-closure',
  'faces','test-faces','nearby','test-nearby',
  'transport','test-transport','test-cyclists','rider','riders','rider-worker',
  'street','street-source','stop-letters','test-stops','check-street',
  'link','player','unreal-client','detail','physics','test','test-player','test-detail',
  'scene-source','scenes','test-scenes','match-source','test-match',
  'activities','activity-source','activity-kit','test-activities','test-district-paint',
  'skate-bindings','skate-face','skate-kit','skate-wardrobe','skate-worker','test-skate-kit',
  'scenery','trees','test-trees','landscape-worker','landscape','test-scenery','palette',
  'appearance','dress-worker','dresser','expression','fitting','portrait',
  'portrait-file','portrait-slot','wardrobe','wear','layers','test-expression','test-outfit','test-wardrobe','test-layers','test-windows'
].map(name=>'tools/pc/world/'+name+'.mjs'),'tools/pc/world/play.gd','tools/pc/world/review.gd']);
function digest(file) {
  const fd=openSync(file,'r'), hash=createHash('sha256');
  try {
    let n;
    while ((n=readSync(fd,block,0,block.length,null))) hash.update(block.subarray(0,n));
    return hash.digest('hex');
  } finally {closeSync(fd);}
}
function fingerprint(folder,relative,cache=new Map(),separate) {
  if (cache.has(relative)) return cache.get(relative);
  const file=join(folder,relative);
  const stat=lstatSync(file,{throwIfNoEntry:false});
  if (!stat) return null;
  if (stat.isSymbolicLink()) throw Error('Unexpected linked input '+relative);
  if (stat.isFile()) return digest(file);
  if (!stat.isDirectory()) throw Error('Unexpected input '+relative);
  const hash=createHash('sha256');
  for (const name of readdirSync(file).sort()) {
    if (['.DS_Store','.godot','__pycache__'].includes(name)) continue;
    const child=relative+'/'+name;
    if (separate?.has(child)) continue;
    hash.update(JSON.stringify([name,fingerprint(folder,child,cache,separate)]));
  }
  const value=hash.digest('hex');
  cache.set(relative,value);
  return value;
}
const record=(folder,files,cache,separate)=>Object.fromEntries(files.map(k=>[k,fingerprint(folder,k,cache,separate)]));
const changed=(prev,next)=>Object.keys(next).filter(k=>next[k]!==prev?.[k]);
function sources(folder,name,cache) {
  const modules=name==='web'?null:runtimeFiles(folder);
  const separate=modules && new Set(modules.filter(path=>sessionOnly.has(path)));
  const inputs=record(folder,[...shared,...targets[name].extra],cache,
    separate?new Set([...liveTools,...separate]):null);
  // The leaves of the trees turn with the date in Seoul.
  if (name==='unreal') {
    inputs.vehiclePaint=String(canPaint());
    inputs.season=JSON.stringify(packSeason());
    inputs.mapSource=selectedMap(process.env.KOOP_MAP_PACK,join(folder,'out/pc-sync/maps'))??'bundled';
  }
  // A new import can point at an unchanged source file which was absent
  // in the previous pack. Refresh the roster on additions and removals.
  if (modules) inputs.modules=createHash('sha256').update(JSON.stringify(modules)).digest('hex');
  if (separate) for (const path of separate) {
    const value=fingerprint(folder,path);
    if (!value) throw Error('Missing rule '+path);
    inputs['session/'+path]=value;
  }
  for (const [path,value] of Object.entries(inputs))
    if (value===null && !path.startsWith('out/pc/')) throw Error('Missing input '+path);
  return { ...inputs,node:process.versions.node,platform:process.platform,arch:process.arch };
}
function products(folder,name) {
  return record(folder,targets[name].output);
}

// A few late-built outdoor places embed their treads in the live slope.
// Track only cells actually consulted by the local ground sampler.
function yardInputs(folder) {
  const path='public/chunks/manifest.json';
  if (!fingerprint(folder,path)) return [];
  const map=JSON.parse(readFileSync(join(folder,path)));
  return yardRows(map.origin).flatMap(({row})=>yardTiles(row,map));
}

// Planters and cafe terraces use the original shop category within 12 m.
// Track the sparse lists separately so unrelated traffic and terrain
// updates do not invalidate the static models.
function frontageInputs(folder) {
  const inputs=['public/props-ext/street-planters.js','public/props-ext/cafe-terraces.js',
    'public/props/shop-alley-kit.js','public/props/shop-alley-shapes.js','public/props/prop-dress.js',
    'public/props/parked-scooter.js','public/app-ext/prop-wear.js','public/lib/tree-season.js',
    'src/worker-init-data.js','src/korea-stream.js','public/app-ext/korea-stream.js',
    'public/data/community.json','public/data/korea-atlas.json','public/chunks/manifest.json'];
  // furniture-art only opens local signs referenced by the manifest.
  // Surveyed boards outside this pass have their own boardKey receipt.
  if (!inputs.slice(0,2).every(path=>existsSync(join(folder,path)))) return inputs;
  const file=join(folder,'public/chunks/manifest.json');
  const chunks=existsSync(file) && !lstatSync(file).isSymbolicLink()
    ? JSON.parse(readFileSync(file)).chunks : undefined;
  const signs=chunks && new Set(Object.values(chunks).map(c=>c.sFile));
  for(const [area,pattern] of [['chunks',/^s_-?\d+_-?\d+\.json$/],['korea',/^m_-?\d+_-?\d+\.bin$/]]) {
    const path=join(folder,'public',area);
    const dir=lstatSync(path,{throwIfNoEntry:false});
    if(!dir) continue;
    if(!dir.isDirectory()) throw Error('Unexpected frontage directory '+area);
    for(const file of readdirSync(path).sort())
      if(pattern.test(file) && (area!=='chunks' || !signs || signs.has(file))) inputs.push('public/'+area+'/'+file);
  }
  return inputs;
}

// Only these assets are baked for the live UE viewport. World rules,
// roads and tile layout are loaded from source when the session runs.
// Explicit release sync still checks every source and archive in full.
export function liveArt(folder=root,boards=boardInputs(folder)) {
  // Post, glass and cable are cooked. Moving survey points and changing
  // light levels come straight from the running client.
  const dir=join(folder,'public');
  const lamps=['post','paint','cable'].map(k=>'app-ext/north-onsong-'+k+'.js');
  const optics=lamps.every(k=>existsSync(join(dir,k))) ? paintModules(dir,lamps,'street lamp') : lamps;
  const inputs=['world.json','package-lock.json','public/models','public/chunks/bake_5_-8.json',
    'public/data/landmarks-meta.json','public/data/world-static.json','src/landmarks/glow.js','src/fleet','src/suit.js',
    'public/npc/gait.js','public/hanriver/banks.js','public/structs/footways/worker.js','public/structs/footways/match.js',
    // the crowd is made of the realistic people (world/passer.mjs)
    'public/people','public/people-packs','public/avatar/look.js','public/avatar/motion-clips.js','public/avatar-assets/motion.bin',
    'public/lib/meshopt_simplifier.js',
    // the trees are grown from the browser's (world/tree-art.mjs)
    'src/season.js','public/props-ext/tree-grow.js','public/props-ext/street-trees.js','public/props-ext/street-tree-work.js','public/textures',
    // The live UE bake also runs the browser's procedural building modules.
    'src/landmarks','public/landmarks','src/surface-highlights.js',...hallInputs,
    // Survey cuts, hall lights and the garden painter share their web source.
    'public/palaces/delivery.js','public/palaces/hall.js',
    'public/palaces/pond-plan.js','public/palaces/ponds.js','public/lib/build-turn.js',
    'public/sites/namsan-tower-build.js','public/sites/namsan-tower-rules.js',
    'public/places/sites.js','src/streamer.js',...new Set([...yards.flatMap(s=>yardFiles(s.id)),...yardInputs(folder)]),
    ...new Set([...optics.map(n=>'public/'+n),...districtInputs(folder),...transportInputs(folder),...displayInputs(folder)]),
    'public/props/hill-cover.js','public/app-ext/meadow.js','public/nature/wind-farms.js',
    'public/props/wall-units.js',
    'public/app-ext/north-seats.js','public/app-ext/north-world.js','public/north/park-seats.bin',
    'public/nature/kit.js','public/data/nature/wind-farms.json',...frontageInputs(folder),...landmarkFitInputs(folder),
    ...art];
  // Explicit inputs such as glow.js are already fingerprinted on their own.
  // Don't read them again while walking a parent model directory.
  const separate=new Set([...liveTools,...inputs]);
  return createHash('sha256').update(JSON.stringify([process.versions.node,process.platform,process.arch,canPaint(),packSeason(),
    selectedMap(process.env.KOOP_MAP_PACK,join(folder,'out/pc-sync/maps')),
    boards.length ? boardKey(boards,folder) : null,record(folder,[...new Set(inputs)],new Map(),separate)])).digest('hex');
}
function receipt(folder,name) {
  return join(folder,'out','pc-sync',name+'.json');
}
function readReceipt(folder,name) {
  try {
    const row=JSON.parse(readFileSync(receipt(folder,name),'utf8'));
    return row.version===version && row.target===name ? row:null;
  } catch (error) {
    if (error.code==='ENOENT' || error instanceof SyntaxError) return null;
    throw error;
  }
}
function writeReceipt(folder,name,source,output) {
  const path=receipt(folder,name), temp=path+'.'+randomUUID();
  mkdirSync(dirname(path),{recursive:true});
  writeFileSync(temp,JSON.stringify({version,target:name,source,output},null,2)+'\n',{flag:'wx'});
  try {renameSync(temp,path);}
  finally {if (existsSync(temp)) unlinkSync(temp);}
}

export function checkRules(folder,name) {
  const directory=name==='unreal'?'pc-ue':'pc-native';
  const files=runtimeFiles(folder);
  for(const path of files) {
    const copy=join(folder,'out',directory,'simulation',path);
    if (!existsSync(copy) || digest(copy)!==digest(join(folder,path)))
      throw Error('Staged rule differs from source '+path);
  }
  return files.length;
}

function execute(folder,command,args,force=false) {
  const env=force?{...process.env,KOOP_REBUILD:'1'}:process.env;
  const p=spawnSync(command,args,{cwd:folder,stdio:'inherit',env});
  if (p.error) throw p.error;
  if (p.status!==0) throw Error('Build or verification failed for '+args.at(-1));
}
function build(folder,name,{rules,force}={}) {
  if (rules?.length) {
    const dir=join(folder,'out',name==='unreal'?'pc-ue':'pc-native','simulation');
    for (const path of rules) {
      if (!sessionOnly.has(path)) throw Error('Unexpected session module');
      const copy=join(dir,path),temp=copy+'.'+randomUUID();
      writeFileSync(temp,readFileSync(join(folder,path)),{flag:'wx'});
      try {renameSync(temp,copy);}
      finally {if (existsSync(temp)) unlinkSync(temp);}
    }
    return;
  }
  const task=targets[name].task;
  if (process.env.npm_execpath) execute(folder,process.execPath,[process.env.npm_execpath,'run',task],force);
  else execute(folder,'npm',['run',task],force);
  if (name==='unreal') execute(folder,python,
    ['-B','apps/unreal/BuildTools/prepare.py','verify']);
}

// A build in another terminal or a new checkout must not make a stale
// output appear current. Check the same inputs again before accepting.
export function synchronize({folder=root,requested=['web','unreal'],check=false,force=false,
                             run=build,log=console.log}={}) {
  if (!requested.length || requested.some(k=>!Object.hasOwn(targets,k)) || check && force)
    throw Error('Choose web, unreal or godot, and either --check or --force');
  const native=new Map(), results=[];
  const selected=[...new Set(requested)];
  const plans=selected.map(name=>({name,source:sources(folder,name,name==='web'?new Map():native)}));
  for (const {name,source} of plans) {
    const last=readReceipt(folder,name);
    const reasons=!last?['first build']:changed(last.source,source);
    if (!reasons.length || reasons.every(k=>k.startsWith('session/')))
      reasons.push(...changed(last.output,products(folder,name)));
    if (force) reasons.push('requested');
    // Keep environment-specific builds isolated without reading or storing secrets.
    if (name==='web' && (readdirSync(folder).some(k=>/^\.env($|\.)/.test(k)) ||
        Object.keys(process.env).some(k=>/^(VITE_|SPLIT_R2_ASSETS$)/.test(k))))
      reasons.push('local environment (uncached)');
    let status='current';
    if (reasons.length) {
      log(name+' 갱신 필요 / needs refresh ('+reasons.join(', ')+')');
      if (check) status='stale';
      else {
        const rules=name!=='web' && reasons.every(k=>k.startsWith('session/'))
          ? reasons.map(k=>k.slice('session/'.length)) : [];
        if (rules.length) log('공통 규칙만 갱신 / Rules only, no asset builds: '+rules.join(', '));
        run(folder,name,{rules,force});
        const output=products(folder,name);
        if (Object.values(output).some(v=>v===null)) throw Error('Incomplete output for '+name);
        if (name!=='web') checkRules(folder,name);
        if (changed(source,sources(folder,name)).length) throw Error('Inputs changed during '+name+' build, run again');
        writeReceipt(folder,name,source,output);
        status='refreshed';
      }
    } else if (name!=='web') checkRules(folder,name);
    results.push({name,status,reasons});
    if (status!=='stale') log(name+(status==='current'?' 최신 / current':' 갱신 완료 / refreshed'));
  }
  return results;
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {values}=parseArgs({options:{ target:{type:'string',multiple:true},check:{type:'boolean'},force:{type:'boolean'} }});
  const results=synchronize({requested:values.target,check:values.check,force:values.force});
  if (results.some(item=>item.status==='stale')) process.exitCode=1;
}
