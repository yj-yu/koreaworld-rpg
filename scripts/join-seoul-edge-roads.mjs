#!/usr/bin/env node
// Rebuild seams from the immutable regional first pass with the road fitter.
// An isolated nearest-point repair could draw across the wrong carriageway.
// Audit the written packs independently, without the reference archives.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {readPacks} from './lib/regional-packs.mjs';
import {segmentGrid} from './lib/road-reference.mjs';
import {seoulEnds,supported} from './lib/seoul-boundary.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const read=path=>JSON.parse(fs.readFileSync(root+path,'utf8'));
const {chunks}=read('public/chunks/manifest.json');
const {rTiles}=read('public/data/korea-atlas.json');
const ends=seoulEnds(chunks);
const cells=new Set();
for(const {tx,tz} of ends)for(let i=tx-1;i<=tx+1;i++)for(let j=tz-1;j<=tz+1;j++)
  cells.add((i>>5)+','+(j>>5));
const local=rTiles.filter((_,i)=>cells.has(rTiles[i&~1]+','+rTiles[i|1]));
if(process.argv.includes('--write'))await import('./fit-regional-surfaces.mjs');
const source=process.argv.find(s=>s.startsWith('--out='))?.slice(6) || root+'public/korea';
const grid=segmentGrid();
for(const [k,tile] of readPacks(source,local)) {
  if(chunks[k])continue;
  for(const r of tile.roads)grid.add(r);
}
const open=ends.filter(o=>!supported(o,grid));
const count=ends.filter(o=>o.through).length;
console.log(`[join-seoul-edge-roads] ${ends.length} boundary ends, ${count} continue in Seoul, `+
  `${ends.length-count-open.length} touch regional pavement, ${open.length} unresolved`);
if(!ends.length || open.length) {
  for(const {x,z,c} of open.slice(0,20))console.error(`Unresolved road class ${c} at ${x},${z}`);
  throw Error('Check the source geometry, then replay fit-regional-surfaces.mjs with the first-pass packs');
}
