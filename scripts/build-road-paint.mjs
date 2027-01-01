// node scripts/build-road-paint.mjs [--seoul] [--near=lat,lon,metres] [--write | --check]
// Analyse Seoul first. Only the complete national run may publish the tiles.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { decodeChunk } from '../src/chunk-decode.js';
import { paintGraph } from './lib/paint-paths.mjs';
import { createLaneMatcher } from './lib/paint-count.mjs';
const seoul=process.argv.includes('--seoul'), write=process.argv.includes('--write'), check=process.argv.includes('--check');
if (seoul && (write||check) || write && check) throw Error('Choose a single mode');
const manifest=JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
const arg=process.argv.find(s=>s.startsWith('--near='));
let near;
if(arg) {
  const [lat,lon,radius=300]=arg.slice(7).split(',').map(Number), o=manifest.origin;
  if(!Number.isFinite(lat+lon) || !(radius>0 && radius<=5000))throw Error('Expected --near=lat,lon,radius (1 to 5000 metres)');
  near={x:(lon-o.lon)*o.kx,z:(o.lat-lat)*o.kz,radius};
}
const graph=paintGraph(createLaneMatcher(manifest,JSON.parse(fs.readFileSync('public/data/road-lanes.json'))),near);
for(const {file} of Object.values(manifest.chunks))graph.add(decodeChunk(new Uint8Array(fs.readFileSync('public/chunks/'+file)).buffer));
if(!seoul) {
  const {regionalChunks}=await import('./lib/paint-regions.mjs');
  for await(const chunk of regionalChunks()) graph.add(chunk,false);
}
const {out,stats}=graph.bake();
const packs=new Map();
for(const [tile,records] of out) {
  const [x,z]=tile.split(',').map(Number), id=(x>>5)+'_'+(z>>5);
  let pack=packs.get(id);
  if(!pack) packs.set(id,pack=new Map());
  pack.set((x&31)+32*(z&31),records);
}
const dir=(process.argv.find(a=>a.startsWith('--out-dir='))?.slice(10)||'public/data/paint')+'/', index={};
if(write)fs.mkdirSync(dir,{recursive:true});
let bytes=0,largest=0,rows=0;
function publish(name,b) {
  if(write)fs.writeFileSync(dir+name,b);
  if(check && !fs.readFileSync(dir+name).equals(b))throw Error('Stale paint file '+name);
}
// RPL1, 1025 record offsets for 32 x 32 chunks, 10 bytes per matched path.
// A chunk needs a single slice. The worker receives no unrelated geometry.
for(const name of [...packs.keys()].sort()) {
  const pack=packs.get(name);
  let count=0;
  for(const r of pack.values())count+=r.size;
  if(count>=65536)throw Error('Too many paint records');
  const buf=Buffer.alloc(2054+10*count);
  buf.write('RPL1');
  let n=0;
  for(let i=0;i<=1024;i++) {
    buf.writeUInt16LE(n,4+2*i);
    if(!pack.has(i))continue;
    for(const [hash,record] of [...pack.get(i)].sort((a,b)=>a[0]-b[0])) {
      const o=2054+10*n++;
      buf.writeUInt32LE(hash,o);
      record.forEach((x,j)=>buf.writeUInt16LE(x,o+4+j*2));
    }
  }
  publish(name+'.bin',buf);
  index[name]=createHash('sha256').update(buf).digest('hex').slice(0,10);
  bytes+=buf.length; largest=Math.max(largest,buf.length); rows+=count;
}
publish('index.json',Buffer.from(JSON.stringify(index)+'\n'));
console.log(JSON.stringify({seoul,...stats,packs:packs.size,rows,bytes,largest}));
