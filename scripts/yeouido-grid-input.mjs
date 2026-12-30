// Run from repository root. Export terrain samples and collision footprints for the park bake.
import fs from 'node:fs';
import {heightAt} from './bake-props.mjs';
import {decodeChunk} from '../src/chunk-format.js';
const terrain={},roads=[],buildings=[];
for(let x=-630;x<=-265;x++){
  terrain[x]=[];
  for(let z=320;z<=590;z++)terrain[x][z-320]=Math.round(heightAt(x*10,z*10)*100);
}
for(let x=-13;x<=-6;x++)for(let z=6;z<=11;z++){
  const path='public/chunks/c_'+x+'_'+z+'.bin';
  if(!fs.existsSync(path))continue;
  const c=decodeChunk(Uint8Array.from(fs.readFileSync(path)).buffer);
  for(const r of c.roads)roads.push([r.c,r.w,Array.from(r.pts)]);
  for(const b of c.buildings)buildings.push(Array.from(b.pts));
}
fs.writeFileSync(process.argv[2],JSON.stringify({terrain,roads,buildings}));
