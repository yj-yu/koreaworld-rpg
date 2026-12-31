// Run the original vehicle painters in a disposable document. The file
// table is closed: no game page, network, user data or remote image.
import { existsSync,readFileSync,realpathSync } from 'node:fs';
import { join,posix } from 'node:path';
import { moduleRequests } from '../runtime-index.mjs';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { chromium } from 'playwright';
import { installTransport } from './transport-source.mjs';

const modules=['north-transit','north-trains','north-trolley','pyongyang'].map(n=>'app-ext/'+n+'.js');
const fleets=['trolley','hamhung-trolley'];
const inputs=['transit',...fleets.flatMap(n=>[n,n+'-cars'])];
const root=new URL('../../../',import.meta.url);
// Share the closed import graph with district painters. Resolve literal
// imports and re-exports under their original public paths before opening
// Chromium. The synthetic document can only see the resulting table.
export function paintModules(folder,entries,kind) {
  const dir=realpathSync(folder),found=new Set(entries);
  for (const name of found) {
    if (!/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.m?js$/.test(name) || found.size>256)
      throw Error('Unexpected '+kind+' source '+name);
    const file=join(dir,name);
    if (realpathSync(file)!==file) throw Error('Linked '+kind+' source');
    const {requests,dynamic}=moduleRequests(name,readFileSync(file,'utf8'));
    if (dynamic) throw Error('Unresolved '+kind+' source '+name);
    for (const spec of requests) {
      if (!/^\.{1,2}\//.test(spec)) throw Error('Non-local '+kind+' source');
      found.add(posix.join(posix.dirname(name),spec));
    }
  }
  return Array.from(found).sort();
}

export const transportModules=dir=>paintModules(dir,modules,'transport');

export function transportInputs(folder) {
  const dir=join(folder,'public');
  // Keep the entry names in incomplete checkouts so adding the missing
  // painter invalidates the previous receipt, even without a north atlas.
  const paths=modules.every(n=>existsSync(join(dir,n))) ? transportModules(dir) : modules;
  return [...['trains','train-models','rail-kit'].map(n=>'public/props-ext/'+n+'.js'),
    ...paths.map(n=>'public/'+n),...inputs.map(n=>'public/north/'+n+'.bin')];
}
export const canPaint=()=>existsSync(process.env.CHROME_PATH||chromium.executablePath());

async function paint({fleets,modules}) {
  // paintDocument serves these files relative to its own origin.
  const [T,{ paint },{ trainPaint },{ trolleybus },{ decoder }]=await Promise.all(
    ['three.module.js',...modules].map(path=>import(new URL(path,document.baseURI).href)));
  const file=async n=>{
    const r=await fetch('./'+n+'.bin');
    if (!r.ok) throw Error('No service file '+n);
    return r;
  };
  const output=[];
  const grab=texture=>{
    if (!texture.isCanvasTexture || !texture.flipY || texture.colorSpace!==T.SRGBColorSpace ||
        texture.image.width!==512 || texture.image.height!==512) throw Error('New vehicle paint format');
    return texture.image.toDataURL('image/png').split(',')[1];
  };
  function add(kind,name,map,lamps) {
    output.push({kind,name,albedo:grab(map),glow:grab(lamps)});
  }
  add(2,'',trainPaint(T,false),trainPaint(T,true));
  for (const {city,line} of await (await file('transit')).json())
    add(4,city+' 전차 '+(line||''),paint(T,line,false),paint(T,line,true));
  for (const fleet of fleets) {
    // Running the factory includes local overrides such as Hamhung 128.
    const data=await (await file(fleet)).json(),cars=await (await file(fleet+'-cars')).arrayBuffer();
    const scene=new T.Scene(),bus=trolleybus({T,scene,data,cars,decode:decoder});
    try {
      const body=scene.getObjectByName('KP trolleybus').children.find(m=>m.name.includes(' 무궤도전차 '));
      add(3,body.name,body.material.map,body.material.emissiveMap);
    } finally { bus.dispose(); }
  }
  return output;
}

export async function paintDocument(fill,inspect) {
  const files=new Map();
  const origin='http://127.0.0.1/';
  const add=(name,body,contentType='text/javascript')=>files.set(origin+name,{body,contentType});
  for (const name of ['three.module.js','three.core.js'])
    add(name,readFileSync(new URL(name,import.meta.resolve('three'))));
  fill(add);
  add('','<!DOCTYPE html><meta charset="utf-8"><title>KO-OP</title>','text/html');
  const executablePath=process.env.CHROME_PATH||undefined;
  if (!canPaint()) {
    console.warn('Chromium missing, keeping vertex paint. Set CHROME_PATH or install Chromium and rebuild.');
    return [];
  }
  const browser=await chromium.launch({executablePath});
  try {
    const page=await browser.newPage({serviceWorkers:'block'});
    await page.route('**/*',route=>{
      const response=files.get(route.request().url());
      return response?route.fulfill(response):route.abort();
    });
    await page.goto(origin);
    return await inspect(page);
  } finally { await browser.close(); }
}

export async function paintSheets() {
  const selected=[];
  return paintDocument(add=>{
    for (const name of transportModules(new URL('public/',root)))
      add(name,readFileSync(new URL('public/'+name,root)));
    for (const name of inputs) {
      const url=new URL('public/north/'+name+'.bin',root);
      if (existsSync(url)) {
        add(name+'.bin',inflateRawSync(readFileSync(url)),'application/octet-stream');
        if (fleets.includes(name)) selected.push(name);
      }
    }
  },page=>page.evaluate(paint,{fleets:selected,modules}));
}

export async function registerSheets(pack,cache) {
  const { encodeTexture,storeTexture,surfaceKey }=await import('../ue-textures.mjs');
  const textures=new Map();
  return async ({albedo,glow},twoSided)=>{
    const maps={};
    for (const [slot,image] of Object.entries({albedo,glow})) {
      // Hash exactly what the painter produced, including local type
      // rendering. Keep only a digest per image. CanvasTexture flips Y.
      const png=Buffer.from(image,'base64');
      const inputHash=createHash('sha256').update('canvas-srgb-clamp-flip-1').update(png).digest('hex');
      if (!textures.has(inputHash)) {
        const ref=cache?.paint(inputHash) ??
          storeTexture(pack,await encodeTexture(png,0,33071,33071,true));
        textures.set(inputHash,ref);
      }
      maps[slot]={...textures.get(inputHash),inputHash,uv:0};
    }
    return {material:'prop',twoSided,maps,surfaceKey:surfaceKey(maps),normalScale:1,occlusion:1};
  };
}

export async function stageLiveries(pack,sheets=undefined,cache) {
  const register=await registerSheets(pack,cache);
  const service=installTransport('full','service'),rows=[],known=new Set();
  for (const {kind,name,albedo,glow} of sheets??await paintSheets()) {
    const id=service(kind,name);
    if (known.has(id) || known.size>=64) throw Error('Conflicting or excessive service paints');
    known.add(id);
    rows.push({id,kind,...await register({albedo,glow},false)});
  }
  return rows;
}
