// Run the original vehicle painters in a disposable document. The file
// table is closed: no game page, network, user data or remote image.
import { existsSync,readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { chromium } from 'playwright';
import { installTransport } from './transport-source.mjs';

const modules=['north-transit','north-trains','north-trolley','pyongyang'];
const fleets=['trolley','hamhung-trolley'];
const inputs=['transit',...fleets.flatMap(n=>[n,n+'-cars'])];
const root=new URL('../../../',import.meta.url);
export const transportInputs=['public/props-ext/trains.js',
  ...modules.map(n=>'public/app-ext/'+n+'.js'),...inputs.map(n=>'public/north/'+n+'.bin')];
export const canPaint=()=>existsSync(process.env.CHROME_PATH||chromium.executablePath());

async function paint(fleets) {
  const [T,{ paint },{ trainPaint },{ trolleybus },{ decoder }]=await Promise.all(
    ['three.module','north-transit','north-trains','north-trolley','pyongyang'].map(n=>import('./'+n+'.js')));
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

export async function paintSheets() {
  const files=new Map();
  const origin='http://127.0.0.1/';
  const add=(name,body,contentType='text/javascript')=>files.set(origin+name,{body,contentType});
  for (const name of ['three.module.js','three.core.js'])
    add(name,readFileSync(new URL(name,import.meta.resolve('three'))));
  for (const name of modules)
    add(name+'.js',readFileSync(new URL('public/app-ext/'+name+'.js',root)));
  for (const name of inputs) {
    const url=new URL('public/north/'+name+'.bin',root);
    if (existsSync(url)) add(name+'.bin',inflateRawSync(readFileSync(url)),'application/octet-stream');
  }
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
    return await page.evaluate(paint,fleets.filter(n=>files.has(origin+n+'.bin')));
  } finally { await browser.close(); }
}

export async function stageLiveries(pack,sheets=undefined) {
  const { encodeTexture,storeTexture,surfaceKey }=await import('../ue-textures.mjs');
  const { default:sharp }=await import('sharp');
  const service=installTransport('full','service'),rows=[],known=new Set(),textures=new Map();
  for (const {kind,name,albedo,glow} of sheets??await paintSheets()) {
    const id=service(kind,name);
    if (known.has(id) || known.size>=64) throw Error('Conflicting or excessive service paints');
    known.add(id);
    const maps={};
    for (const [slot,image] of Object.entries({albedo,glow})) {
      if (!textures.has(image)) {
        // Three CanvasTexture flips Y. Keep the original mesh UVs, paying
        // for the vertical reversal once during the KWT1 conversion.
        const png=await sharp(Buffer.from(image,'base64')).flip().png().toBuffer();
        const bytes=await encodeTexture(png,0,33071,33071);
        textures.set(image,storeTexture(pack,bytes));
      }
      maps[slot]={...textures.get(image),uv:0};
    }
    rows.push({id,kind,material:'prop',twoSided:false,maps,surfaceKey:surfaceKey(maps),normalScale:1,occlusion:1});
  }
  return rows;
}
