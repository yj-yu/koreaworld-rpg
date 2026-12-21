// Offline surfaces for the same large and small districts as the game.
// Each record lists stable author keys. Reordering district loads, moving
// a landmark or rebuilding a geometry packet cannot select another paint.
import { join,posix } from 'node:path';
import { fileURLToPath } from 'node:url';
import { moduleRequests } from '../runtime-index.mjs';
import { lstatSync,readFileSync,realpathSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { districtName,districtPaint } from '../../../public/app-ext/north-world.js';
import { highlightedFinish } from '../../../public/app-ext/pyongyang.js';
import { districtCode } from './district-tags.mjs';
import { canPaint,paintDocument,registerSheets } from './transport-paint.mjs';

const root=new URL('../../../public/',import.meta.url);
const atlas=new URL('north/atlas.bin',root),panel=new URL('north/station-art.webp',root);
const validKey=k=>typeof k==='string' && /^[a-z0-9_-]{1,80}$/i.test(k);

// Check an optional data leaf before reading it, including a dangling
// link or a parent that redirects an atlas to a different directory.
function available(file) {
  const path=file instanceof URL?fileURLToPath(file):file;
  const stat=lstatSync(path,{throwIfNoEntry:false});
  if (!stat) return false;
  if (!stat.isFile() || realpathSync(path)!==path) throw Error('Linked district input');
  return true;
}

export function districtSheets(sites) {
  const districts=new Map(),groups=new Map(),keys=new Set(),select=districtPaint();
  for(const site of sites) {
    if (!validKey(site.key) || keys.has(site.key)) throw Error('Invalid or repeated site');
    keys.add(site.key);
    const name=districtName(site);
    if (!districts.has(name)) districts.set(name,{pack:site.pack,sites:[]});
    districts.get(name).sites.push(site);
  }
  for (const [name,d] of districts) {
    const {station,panel,finish}=select(d);
    if (finish && !/^(north-[a-zA-Z0-9-]+|heritage)\.js$/.test(finish))
      throw Error('Unknown district finish');
    const source={regional:name!=='평양',panel:!!panel,station,finish};
    const key=JSON.stringify(source);
    if(!groups.has(key)) groups.set(key,{source,sites:[]});
    for (const site of d.sites) groups.get(key).sites.push(site.key);
  }
  if (groups.size>256) throw Error('District surface count exceeds the editor limit');
  return Array.from(groups.values());
}

export function atlasSheets(file=atlas) {
  if (!available(file)) return [];
  const data=JSON.parse(inflateRawSync(readFileSync(file),{maxOutputLength:16*1024*1024}));
  return districtSheets(data.sites);
}

// Runs in the sealed Chromium document. No game session, account or network.
async function render({source,stationArt}) {
  // Resolve the injected vendor module against the isolated document.
  // Public scripts keep game URLs so source inspection follows the same
  // imports here and in an ordinary play session.
  const T=await import(new URL('three.module.js',location.href).href);
  const {finishes}=await import('/app-ext/pyongyang.js');
  const ink=source.finish?(await import('/app-ext/'+source.finish)).paintHeritage:undefined;
  const image=source.panel && stationArt ?
    await createImageBitmap(await (await fetch('./station-art.webp')).blob()) : undefined;
  const materials=finishes(T,source.regional,source.station,image,ink);
  const extract=texture=>texture.image.toDataURL('image/png').split(',')[1];
  try {
    const {stone}=materials;
    const sample=m=>({metal:m.metalness??0,rough:m.roughness??.8,
      emissive:m.emissive.toArray()});
    return {albedo:extract(stone.map),glow:extract(stone.emissiveMap),properties:[
      sample(stone),sample(materials.cast(false)[1]),sample(materials.cast(true)[1]),
      sample(materials.gallery()[1])]};
  } finally {
    materials.close();
    image?.close();
  }
}

// Resolve imports and re-exports before Chromium starts. Never give the
// cook access to an entire public folder, local documents or the network.
export function paintSources(folder,list) {
  const dir=realpathSync(folder),found=new Set(['app-ext/pyongyang.js']);
  for (const {source:{finish}} of list) {
    if (!finish) continue;
    if (!/^(north-[a-zA-Z0-9-]+|heritage)\.js$/.test(finish)) throw Error('Bad paint module');
    found.add('app-ext/'+finish);
  }
  for(const name of found) {
    if (!/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.m?js$/.test(name) || found.size>256)
      throw Error('Unexpected district source '+name);
    const file=join(dir,name);
    if (realpathSync(file)!==file) throw Error('Linked district source');
    const {requests,dynamic}=moduleRequests(name,readFileSync(file,'utf8'));
    if (dynamic) throw Error('Unresolved district source '+name);
    for(const spec of requests) {
      if (!/^\.{1,2}\//.test(spec)) throw Error('Non-local district source');
      found.add(posix.join(posix.dirname(name),spec));
    }
  }
  return Array.from(found).sort();
}

export function districtInputs(folder) {
  const base=realpathSync(folder),source=join(base,'public','north','atlas.bin');
  const links=['public/north/atlas.bin','public/north/station-art.webp','public/app-ext/north-world.js'];
  available(join(base,links[1]));
  if (!available(source)) return links;
  const sites=atlasSheets(source);
  return [...links,...paintSources(join(folder,'public'),sites).map(n=>'public/'+n)];
}

export async function withDistricts(list,inspect) {
  const names=paintSources(fileURLToPath(root),list),stationArt=available(panel);
  return paintDocument(add=>{
    for (const name of names) add(name,readFileSync(new URL(name,root)));
    if (stationArt) add('station-art.webp',readFileSync(panel),'image/webp');
  },page=>inspect(row=>page.evaluate(render,{source:row.source,stationArt}),page));
}

export async function stageDistricts(pack,list=atlasSheets(),cache) {
  if (!list.length || !canPaint()) return [];
  const register=await registerSheets(pack,cache),seen=new Map(),claimed=new Set();
  return withDistricts(list,async draw=>{
    for (const row of list) {
      const {albedo,glow,properties}=await draw(row);
      const surface=await register({albedo,glow},true);
      const id=surface.surfaceKey;
      if (!seen.has(id)) seen.set(id,{...surface,properties,sites:[]});
      for (const key of row.sites) {
        const code=districtCode(key);
        if (claimed.has(code)) throw Error('Conflicting district paint '+key);
        claimed.add(code);
        const sheen=highlightedFinish({cast:p=>p?2:1,gallery:()=>3},key);
        seen.get(id).sites.push({key,code,sheen});
      }
    }
    return Array.from(seen.values());
  });
}
