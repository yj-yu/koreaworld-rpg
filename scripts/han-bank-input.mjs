// Extract the same coarse surface used by the player. Run from the repo root.
import fs from 'node:fs';
import {decodeSurfaceTile} from '../src/streamer.js';
import {setHanRiverData} from '../src/hanriver.js';
import {decodeChunk,RFLAG_BRIDGE} from '../src/chunk-format.js';

const out=process.argv[2];
fs.mkdirSync(out,{recursive:true});
const read=f=>fs.readFileSync('public/'+f);
setHanRiverData(JSON.parse(read('data/han-river.json')));
const roads=[],buildings=[],keys=[];
for(const path of fs.readFileSync(out+'/files.txt','utf8').split(/\r?\n/)){
  if(!path.startsWith('/public/chunks/c_'))continue;
  const buf=read(path.slice(8));
  const ch=decodeChunk(Uint8Array.from(buf).buffer);
  for(const r of ch.roads)roads.push([r.c,r.w,!!(r.flags&RFLAG_BRIDGE)||r.flags>>6===1,Array.from(r.pts)]);
  for(const b of ch.buildings)buildings.push(Array.from(b.pts));
}
for(const path of fs.readdirSync('public/chunks')){
  if(!/^height_-?\d+_-?\d+.bin$/.test(path))continue;
  const raw=read('chunks/'+path);
  const {tx,tz,heights,cover,n,fine}=decodeSurfaceTile(raw.subarray(0,33091));
  if(tz< -7||tz>10)continue;
  if(n!==105||fine)throw Error(path);
  fs.writeFileSync(out+'/'+path,Buffer.concat([Buffer.from(heights.buffer,heights.byteOffset,heights.byteLength),Buffer.from(cover)]));
  keys.push([tx,tz]);
}
fs.writeFileSync(out+'/features.json',JSON.stringify({roads,buildings,keys}));
console.log(roads.length,buildings.length,keys.length);
