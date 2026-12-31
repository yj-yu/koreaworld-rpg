// Development only. Fingerprint the same original data the web server
// serves plus its authoring inputs. Keep reports local. Never use a URL,
// a previous report, a save or an environment variable as a file name.
import { createHash } from 'node:crypto';
import { closeSync,constants,fstatSync,lstatSync,openSync,readdirSync,readSync } from 'node:fs';
import { join } from 'node:path';
import { runtimeFiles } from './runtime-index.mjs';
import { resolveSites } from './world/landmark-rows.mjs';
import { parkFiles } from './world/park-sites.mjs';
import { yardFiles,yards,yardRows,yardTiles,yardWalls } from './world/yard-sites.mjs';
import { gateFiles,domeInputs,domeSource } from './world/hall-inputs.mjs';
import { heroImages,headerEnd } from './hero-images.mjs';

const roots=['public','src','data'],entries=['world.json','index.html'];
const part=s=>s==='.well-known'||(!s.startsWith('.')&&/^[\p{L}\p{M}\p{N} _.,+@&!()-]+$/u.test(s));
const script=/^(public|src)\/.*\.m?js$/;
// These web models also add geometry after the initial GLB load.
function liveModel(file) {
  if (gateFiles.includes(file) || /^src\/landmarks\/jamsil-[\w-]+\.js$/.test(file))
    return 'models/heroes/jamsil-stadium';
  if (domeInputs.includes(file)) return domeSource;
  if (/^src\/landmarks\/(?:worldcup\.js|worldcup-layout\.json|grandstand\.js)$/.test(file))
    return 'models/heroes/worldcup';
}
// Keep ignored raw downloads and local population build shards out of
// both the scan and the report. Retain published game tables and models.
const localSource=path=>/(?:^|\/)(?:raw|hdmap-raw)(?:\/|$)|\/KO-OP-NGII-[^/]*\.zip$|^data\/ko-personas-(?:10pct|51m)\/[^/]+\.parquet$/i.test(path);
function inputPath(path) {
  if (entries.includes(path)) return true;
  if (!path || typeof path!=='string' || path.length>1024 || script.test(path)) return false;
  const [root,...names]=path.split('/');
  return roots.includes(root) && names.length>0 && names.every(part);
}

// Vite exposes public/ at the root. Only successful responses that map to
// a file in the inventory become evidence. Ignore parameters and fragments.
export function assetPath(origin,address) {
  if (!address) return;
  let u,name;
  try { u=new URL(address);name=decodeURIComponent(u.pathname).slice(1); } catch {return;}
  if (u.origin!==origin || u.hostname!=='127.0.0.1' || u.protocol!=='http:' ||
      u.username || u.password || u.searchParams.has('raw') || u.searchParams.has('url')) return;
  if (!name || name==='index.html') return 'index.html';
  const path=/^(?:src|public)\//.test(name)?name:'public/'+name;
  if (!localSource(path) && inputPath(path)) return path;
}

const geography=['public/data/landmarks-meta.json','public/data/world-static.json','public/chunks/manifest.json'];
function fingerprint(path,temp,chunks,hero) {
  const hash=createHash('sha256'),fd=openSync(path,constants.O_RDONLY|(constants.O_NOFOLLOW??0));
  try {
    const before=fstatSync(fd);
    if (!before.isFile()) throw Error('Expected a regular input');
    let size=0,n,end=Infinity;
    while ((n=readSync(fd,temp,0,temp.length,null))) {
      hash.update(temp.subarray(0,n));
      // Capture only the JSON header, even when it spans several reads.
      if (hero && !size) end=headerEnd(temp.subarray(0,n),before.size);
      if (chunks && size<end) {
        const take=Math.min(end-size,n);
        if (size+take>64*1024*1024) throw Error('Unexpected landmark metadata size');
        chunks.push(Buffer.from(temp.subarray(0,take)));
      }
      size+=n;
    }
    const after=fstatSync(fd);
    if (size!==before.size || size!==after.size || before.ctimeMs!==after.ctimeMs)
      throw Error('Asset changed during scan. Run again.');
    return {sha256:hash.digest('hex'),size};
  } finally { closeSync(fd); }
}

export function assets(root,loaded=new Set(),activity,offline=new Set(runtimeFiles(root))) {
  const metadata=new Map(),images=new Map(),builders=new Map(),stands=new Map();
  const rows=[],scripts=new Set(),temp=Buffer.allocUnsafe(512*1024),live=new Map();
  const outdoor=new Set(yards.flatMap(s=>yardFiles(s.id)));
  const total={files:0,bytes:0,observed:0,offline:0};
  function visit(file) {
    const path=join(root,file),s=lstatSync(path,{throwIfNoEntry:false});
    if (!s || s.isSymbolicLink()) throw Error('Missing or linked game input '+file);
    if (s.isDirectory()) {
      for (const name of readdirSync(path).sort()) {
        if (['.DS_Store','.godot','__pycache__'].includes(name)) continue;
        if (localSource(file+'/'+name)) continue;
        if (!part(name)) throw Error('Unexpected game input name under '+file);
        visit(file+'/'+name);
      }
      return;
    }
    const model=liveModel(file);
    if (model) {
      if (!live.has(model)) live.set(model,createHash('sha256'));
      live.get(model).update(file).update(fingerprint(path,temp).sha256);
    }
    if (script.test(file)) {
      scripts.add(file);
      if (outdoor.has(file) || /^public\/landmarks\/|^src\/landmarks\/(?:index|glass-paint)\.js$|^src\/surface-highlights\.js$/.test(file))
        builders.set(file,fingerprint(path,temp).sha256);
      if (/^src\/landmarks\/(?:ballpark[\w-]*|grandstand|parks\/[\w-]+)\.js$/.test(file))
        stands.set(file,fingerprint(path,temp).sha256);
      return;
    }
    if (!s.isFile() || !inputPath(file)) throw Error('Unexpected game input '+file);
    // Derive site records from exactly the bytes that were hashed.
    const hero=file.startsWith('public/models/heroes/') && file.endsWith('.glb');
    const chunks=hero || geography.includes(file)?[]:undefined;
    const row={file,...fingerprint(path,temp,chunks,hero)};
    if (hero) {
      const json=JSON.parse(Buffer.concat(chunks).subarray(20));
      const refs=heroImages.filter(uri=>json.images?.some(image=>image.uri===uri));
      if (refs.length) images.set(file.slice(7,-4),refs);
    } else if (chunks) metadata.set(file,Buffer.concat(chunks));
    total.bytes+=row.size;
    total.files++;
    if (offline.has(file)) {row.offline=true;total.offline++;}
    if (loaded.has(file)) {
      row.observed=true;
      total.observed++;
      const sample=activity?.get(file);
      if (sample) {
        row.phases=[...sample.phases];
        row.requestedBy=[...sample.requestedBy].sort();
      }
    }
    rows.push(row);
  }
  for (const path of [...entries,...roots]) visit(path);
  for (const row of rows) if (row.requestedBy)
    row.requestedBy=row.requestedBy.filter(caller=>scripts.has(caller));
  const report={format:1,total,rows};
  if (metadata.size===geography.length) {
    const [meta,world,manifest]=geography.map(f=>JSON.parse(metadata.get(f)));
    const {origin,terrain}=manifest;
    // Live ground can change with no edit to the model or source datum.
    // Fixed walls and floating objects never use a terrain sample.
    const local=new Set(terrain?.tiles);
    const ground=row=>{
      if (row.fixed || !terrain) return;
      const [dx=0,dz=0]=row.groundOffset??[];
      const x=Math.floor((row.x+dx)/terrain.tileSize),z=Math.floor((row.z+dz)/terrain.tileSize);
      if (local.has(x+','+z)) return 'public/'+terrain.template.replace('{tx}',x).replace('{tz}',z);
    };
    // Procedural models share the game's dimensions, lighting and assembler.
    // A change to an individual builder only invalidates that site's model.
    const common=[meta.specs,meta.matCfg,world.todPresets,builders.get('public/landmarks/shapes.js'),
      ...[...builders].filter(([file])=>file.startsWith('src/'))];
    const stadium=[...stands].filter(([file])=>!file.includes('/parks/'));
    // A park fits the entire playing surface and the walk up from the
    // street. Include adjacent local tiles inside that footprint.
    const apron=({x,z,radius})=>{
      const files=[];
      if (terrain) {
        if (!Number.isFinite(terrain.tileSize) || terrain.tileSize<=radius) throw Error('Invalid park tile size');
        const tile=p=>Math.floor(p/terrain.tileSize);
        for (let a=tile(x-radius);a<=tile(x+radius);a++)
          for (let b=tile(z-radius);b<=tile(z+radius);b++)
            if (local.has(a+','+b)) files.push('public/'+terrain.template.replace('{tx}',a).replace('{tz}',b));
      }
      return files;
    };
    const cooks=new Map([...live].map(([name,hash])=>[name,hash.digest('hex')]));
    const locations=[...resolveSites(meta,world,origin),...yardRows(origin,scripts)];
    report.sites=locations.map(({site,row})=>({
      id:row.id,asset:row.asset,tile:row.tile,ground:ground(row),
      ...(site.yard ? {apron:yardTiles(row,manifest),builder:createHash('sha256').update(JSON.stringify(
        [yardFiles(row.id).map(file=>[file,builders.get(file)]),yardWalls(row,locations)])).digest('hex')} :
        site.park ? {apron:apron(row),builder:createHash('sha256').update(JSON.stringify(
        [stadium,stands.get(parkFiles.get(row.id))])).digest('hex')} :
        !site.glb ? {builder:createHash('sha256').update(JSON.stringify(
          [common,builders.get('public/landmarks/'+row.id+'.js')])).digest('hex')} : {}),
      ...(cooks.has(row.asset)?{builder:cooks.get(row.asset)}:{}),
      ...(images.has(row.asset)?{images:images.get(row.asset)}:{}),
      sha256:createHash('sha256').update(JSON.stringify([site,row])).digest('hex')
    }));
  }
  return report;
}

// Prior inventories are untrusted. They supply identities and digests only.
// Resolve every live visit and each input path against the current world.
function sites(data) {
  if (data?.sites===undefined) return;
  if (!Array.isArray(data.sites)) throw Error('Invalid landmark inventory');
  const map=new Map();
  for (const row of data.sites) {
    if (typeof row?.id!=='string' || !/^[\w-]{1,128}$/.test(row.id) || map.has(row.id) ||
        typeof row.asset!=='string' || !/^models\/(?:[\w-]+\/)*[\w-]+$/.test(row.asset) || row.asset.length>512 ||
        (row.images!==undefined && (!Array.isArray(row.images) || !row.images.every(uri=>heroImages.includes(uri)))) ||
        (row.ground!==undefined && (!inputPath(row.ground) || !row.ground.startsWith('public/chunks/'))) ||
        (row.apron!==undefined && (!Array.isArray(row.apron) || row.apron.length>(yards.some(s=>s.id===row.id)?48:9) ||
          row.apron.some(f=>!inputPath(f) || !f.startsWith('public/chunks/')))) ||
        !Array.isArray(row.tile) || row.tile.length!==2 || !row.tile.every(n=>Number.isSafeInteger(n) && Math.abs(n)<=10000) ||
        (row.builder!==undefined && (typeof row.builder!=='string' || !/^[a-f0-9]{64}$/.test(row.builder))) ||
        typeof row.sha256!=='string' || !/^[a-f0-9]{64}$/.test(row.sha256))
      throw Error('Invalid landmark inventory row');
    map.set(row.id,row);
  }
  return map;
}

export function siteChanges(before,after,files=assetChanges(before,after)) {
  const a=sites(before),b=sites(after);
  if (!b || !files) return;
  const changed=new Set(files.map(c=>c.file)),rows=[];
  const manifest=changed.has('public/chunks/manifest.json');
  for (const id of [...new Set([...(a?.keys()??[]),...b.keys()])].sort()) {
    const old=a?.get(id),current=b.get(id),ref=current??old;
    const model=!!(old && current && old.builder!==current.builder) || changed.has('public/'+ref.asset+'.glb') ||
      !!current?.images?.some(uri=>changed.has('public/models/heroes/'+uri));
    // Earlier reports still identify changed models, images and local ground files.
    // A manifest can switch to regional terrain while both files remain.
    const terrain=changed.has(current?.ground) || changed.has(old?.ground) ||
      [current,old].some(site=>site?.apron?.some(file=>changed.has(file))) ||
      !!(manifest && current && old && (current.ground!==old.ground ||
        JSON.stringify(current.apron)!==JSON.stringify(old.apron)));
    if (!model && !terrain && (!a || (old?.sha256===current?.sha256 && old?.asset===current?.asset &&
        old.tile.every((n,i)=>n===current.tile[i])))) continue;
    const change=!current?'removed':a && !old?'added':model?'model':terrain?'ground':'placement';
    rows.push({id,asset:ref.asset,tile:ref.tile,change,model});
  }
  return {placementsCompared:!!a,rows};
}

function indexed(data) {
  if (data?.format!==1 || !Array.isArray(data.rows)) throw Error('Expected a game input inventory');
  const map=new Map();
  for (const row of data.rows) {
    if (!inputPath(row?.file) || map.has(row.file) || !/^[a-f0-9]{64}$/.test(row.sha256) ||
        !Number.isSafeInteger(row.size) || row.size<0 ||
        ![row.observed,row.offline].every(v=>v===undefined || typeof v==='boolean') ||
        ![row.phases??[],row.requestedBy??[]].every(list=>Array.isArray(list) &&
          list.every(s=>typeof s==='string' && s.length<=512 && /^[\w./-]+$/.test(s) && !s.includes('..'))))
      throw Error('Invalid game input row');
    if (!localSource(row.file)) map.set(row.file,row);
  }
  return map;
}

export function assetChanges(before,after) {
  // Inventories made before asset tracking have no reference fingerprints.
  if (!before || !after) return;
  const a=indexed(before),b=indexed(after),changes=[];
  for (const file of [...new Set([...a.keys(),...b.keys()])].sort()) {
    const old=a.get(file),next=b.get(file);
    if (old?.sha256===next?.sha256 && old?.size===next?.size) continue;
    changes.push({file,change:!old?'added':!next?'removed':'modified',bytes:(next?.size??0)-(old?.size??0),
      observed:!!old?.observed,offline:!!(old?.offline||next?.offline),
      previous:old?.phases??[],requestedBy:[...new Set([...(old?.requestedBy??[]),...(next?.requestedBy??[])])]});
  }
  return changes;
}
