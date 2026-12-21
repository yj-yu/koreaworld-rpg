// PC tool. Build from the game's wardrobe and the same attachments and
// face used by the development client. No external fonts, CDN or server.
import { gzipSync } from 'node:zlib';
import { readFileSync,writeFileSync } from 'node:fs';
import { fileURLToPath,pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from 'vite';
import { appearanceFields,collection } from '../../../public/avatar/collection.js';
import { atelier } from '../world/atelier.mjs';
import { strands } from './guide.mjs';
import { display } from '../world/fitting.mjs';
import { fitPortrait } from '../world/portrait.mjs';
import { portraitSession,loadPortrait } from '../world/portrait-slot.mjs';
import { openSlot } from '../world/slots.mjs';

const url=path=>new URL(path,import.meta.url);
const read=path=>readFileSync(url(path),'utf8');
const visual=new Set(['body','irisColor',...appearanceFields.map(([name])=>name)]);
function flow(model,level) {
  const guides=[];
  model.obj.traverseVisible(line=>{
    if(line.name!=='strands' || !line.isMesh) return;
    const {geometry,material,matrixWorld}=line.parent;
    const {position,normal,uv}=geometry.attributes;
    const {width,data}=material.map.image;
    const arrays=[position,normal,uv].map(a=>new Float32Array(a.array));
    const indices=new Uint32Array(geometry.index.array);
    const row=new Uint8Array(data.subarray(0,4*width));
    const bytes=Buffer.concat([...arrays,indices,row].map(a=>Buffer.from(a.buffer)));
    const guide={points:position.count,indices:indices.length,level,lined:line.userData.koopLined,
      width,repeat:material.map.repeat.x,tint:material.color.toArray(),matrix:matrixWorld.toArray(),
      packed:gzipSync(bytes,{level:6}).toString('base64')};
    // Refuse to publish even a one-vertex difference after compression.
    const rebuilt=strands(guide);
    try {
      for(const name of ['position','normal','color','index']) {
        const read=g=>(name==='index'?g.index:g.getAttribute(name)).array;
        const a=read(line.geometry),b=read(rebuilt.geometry);
        if(a.length!==b.length || a.some((v,i)=>v!==b[i])) throw Error('Hair mismatch '+name);
      }
    } finally {rebuilt.geometry.dispose();rebuilt.material.dispose();}
    line.visible=false;
    guides.push(guide);
  });
  return guides;
}

export async function wardrobe(presets,level='full') {
  if(!['full','ultra'].includes(level)) throw Error('Select full or ultra');
  const source=await atelier();
  try {
    const entries=[];
    for(const {label,...base} of presets) {
      const model=await source.dress(base);
      try {
        model.pose('idle',0);
        const face=fitPortrait(model,{},level);
        if (!face) throw Error('Choose an outfit compatible with the detailed face');
        face.mesh.visible=false;
        const {bind}=face;
        // Keep the outfit geometry, palette and landmarks. No ID or save.
        bind.profile=Object.fromEntries(Object.entries(bind.profile).filter(([k])=>visual.has(k)));
        const matrix=model.fittings.head.matrixWorld.toArray();
        const guides=flow(model,level);
        const glb=await display(model.obj,level);
        const body=gzipSync(glb,{level:6}).toString('base64');
        entries.push({label,bind,matrix,body,guides,level});
      } finally {model.dispose();}
    }
    return entries;
  } finally {source.dispose();}
}

export async function documentFor(data) {
  const source=read('../../../public/ui/exploration.js');
  const icons=Object.fromEntries(['net','camera','shirt','spark','share','moon','view'].map(key=>{
    const path=source.match(new RegExp('^'+key+': *["\']([A-Za-z0-9 ,.-]+)["\']','m'))?.[1];
    if (!path) throw Error('Check shared studio icon '+key);
    return [key,path];
  }));
  const built=await build({root:fileURLToPath(url('.')),publicDir:false,configFile:false,
    logLevel:'error',build:{write:false,target:'es2022',
      lib:{entry:fileURLToPath(url('editor.mjs')),name:'Portrait',formats:['iife']}}});
  const chunks=[built].flat().flatMap(b=>b.output);
  if (chunks.length!==1 || chunks[0].type!=='chunk') throw Error('Expected a single offline editor');
  const controls=read('../../../public/ui/controls.css');
  const css=controls+'\n'+read('editor.css');
  const code=chunks[0].code.replace(/<\/script/gi,'<\\/script');
  const json=JSON.stringify({...data,icons}).replaceAll('<','\\u003c');
  return `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; base-uri 'none'; form-action 'none'">
<title>KO-OP | 캐릭터 스튜디오</title>
<style>${css}</style></head><body>
<script id="wardrobe" type="application/json">${json}</script>
<script>${code}</script></body></html>`;
}

export async function mount(page,html,session) {
  const context=page.context();
  const origin='http://127.0.0.1/';
  await context.route('**/*',r=>{
    const q=r.request();
    if (q.url()===origin && q.resourceType()==='document' && q.frame()===page.mainFrame())
      return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
    return r.abort();
  });
  if (session) await page.exposeBinding('savePortrait',({frame},values)=>{
    if (frame!==page.mainFrame() || frame.url()!==origin) throw Error('Expected this studio');
    return session.apply(values);
  });
  await page.goto(origin);
}

async function play(html,session) {
  const {chromium}=await import('playwright');
  const browser=await chromium.launch({headless:false,executablePath:process.env.CHROME_PATH||undefined});
  try {
    const context=await browser.newContext({viewport:null,serviceWorkers:'block'});
    const page=await context.newPage();
    await mount(page,html,session);
    await page.waitForEvent('close',{timeout:0});
  } finally {await browser.close();}
}

async function run() {
  const {values:{slot,look,input,output,lang,level}}=parseArgs({options:{
    slot:{type:'string'},look:{type:'string'},input:{type:'string'},output:{type:'string'},
    level:{type:'string',default:'full'},lang:{type:'string',default:'ko'}
  }});
  if (!['ko','en'].includes(lang) || (slot && look!==undefined) ||
      (look!==undefined && (!/^\d+$/.test(look) || !collection[Number(look)])) ||
      (output!==undefined && !output.endsWith('.html')))
    throw Error('Choose --lang ko or en, --slot NAME or --look NUMBER and optionally --output file.html');
  const session=slot?portraitSession(await openSlot(slot)):null;
  const sculpt=input?loadPortrait(input):session?.sculpt??{};
  const presets=[1,0,...collection.map((_,i)=>i).slice(2)].map(i=>collection[i]);
  if (session && !session.base) throw Error('Open an existing character with a wardrobe in this slot');
  const selected=session?[{...session.base,label:['현재 인물','Current character']}]:
    look===undefined?presets:[collection[Number(look)]];
  const entries=await wardrobe(selected,level);
  const html=await documentFor({lang,entries,sculpt});
  if (output) {
    writeFileSync(output,html,{flag:'wx',mode:0o600});
    console.log('오프라인 스튜디오 / Offline studio',entries.length,Buffer.byteLength(html),'bytes');
  } else await play(html,session);
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) await run();
