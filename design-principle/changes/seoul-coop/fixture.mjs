// Manual KO-OP UI review fixture. Run with the dependency tree installed
// in each checkout. Only local clients may connect. No player account,
// private save, location or gameplay server is used.
import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { resolve, relative, extname, isAbsolute } from 'node:path';
import { pathToFileURL } from 'node:url';

const mime = {
  '.js':'text/javascript',
  '.mjs':'text/javascript',
  '.json':'application/json',
  '.css':'text/css',
  '.svg':'image/svg+xml',
  '.png':'image/png',
  '.webp':'image/webp',
  '.woff2':'font/woff2'
};

const styles = [
  'src/ui/ui',
  'src/ui/exploration',
  'src/ui/panels',
  'src/ui/map',
  'ui/controls',
  'ui/screens',
  'ui/menus'
];

async function shell(checkout) {
  const original = await readFile(resolve(checkout,'index.html'),'utf8');
  const inline = original.split('<style>')[1].split('</style>')[0];
  return `<!doctype html>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>${inline}</style>
${styles.map(name=>'<link rel="stylesheet" href="/'+name+'.css">').join('\n')}
<body class="explore">
<script type="module">
import * as THREE from '/three/three.module.js';
if (navigator.maxTouchPoints) {
  document.body.classList.add('mb-touch');
  if (innerWidth>innerHeight) document.body.classList.add('mb-land');
}
const shaders = await fetch('data/streamer-shaders.json').then(r=>r.json());
const world = await fetch('data/world-static.json').then(r=>r.json());
window.__koopLib = {
  THREE,
  mergeGeometries:()=>new THREE.BufferGeometry(),
  colGeo:g=>g,
  getSh:()=>shaders,
  Dist:{
    SEOUL_DISTRICTS:world.districts,
    SEOUL_HERO_LANDMARKS:[],
    TIME_MACHINE_RECONSTRUCTIONS:[],
    detectSeoulDistrictStrict:()=>({code:'11440'})
  },
  fmt:(s,v)=>s.replace(/\\{(\\w+)\\}/g,(_,k)=>v[k]??''),
  mkEl(tag,props,parent) {
    const el=Object.assign(document.createElement(tag),props);
    parent?.appendChild(el);
    return el;
  },
  ldJ:()=>null,
  svJ:()=>{}
};
if (location.search==='?en') {
  await import('/i18n/i18n.js');
  await window.__i18n.enable();
}
const {loadQuestMeta,createQuestManager}=await import('/quests/quests.js');
await loadQuestMeta();
const st={pos:{x:0,z:0},mode:'walk'};
window.__game={st,THREE,map:{}};
const manager=createQuestManager({
  scene:new THREE.Scene(),
  st,
  heightAt:()=>0,
  getRoofProgress:()=>({roofs:{},titles:[],hopBest:0,tankN:0}),
  onToast:console.warn,
  manifest:{
    origin:{lat:37.56,lon:126.97,kx:90000,kz:111000},
    grid:{x0:0,z0:0,nx:2,nz:2,cell:1}
  }
});
manager.toggle(true);
document.querySelector('[data-qtab=cities]').click();
</script>`;
}

async function asset(base,name) {
  const path = await realpath(resolve(base,name));
  const local = relative(await realpath(base),path);
  if (local.startsWith('..') || isAbsolute(local) || !Object.hasOwn(mime,extname(path))) {
    throw Error('Outside fixture');
  }
  return {type:mime[extname(path)],body:await readFile(path)};
}

export async function serve(checkout,port=0) {
  const document = await shell(checkout);
  const app = createServer(async(req,res)=>{
    try {
      const url = new URL(req.url,'http://127.0.0.1');
      const name = decodeURIComponent(url.pathname.slice(1));
      let reply;
      if (!name) reply = {type:'text/html; charset=utf-8',body:document};
      else if (name.startsWith('three/')) {
        reply = await asset(resolve(checkout,'node_modules/three/build'),name.slice(6));
      } else if (name.startsWith('data/')) {
        reply = await asset(resolve(checkout,'public/data'),name.slice(5));
      } else if (name.startsWith('src/ui/')) {
        reply = await asset(resolve(checkout,'src/ui'),name.slice(7));
      } else {
        reply = await asset(resolve(checkout,'public'),name);
      }
      res.writeHead(200,{'content-type':reply.type,'cache-control':'no-store'});
      res.end(reply.body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve,reject)=>{
    app.once('error',reject);
    app.listen(port,'127.0.0.1',resolve);
  });
  return {
    url:'http://127.0.0.1:'+app.address().port+'/',
    close:()=>app.close()
  };
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  const server=await serve(resolve(process.argv[2]||'.'),Number(process.argv[3]||0));
  console.log(server.url);
}
