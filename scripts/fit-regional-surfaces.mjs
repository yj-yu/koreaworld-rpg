#!/usr/bin/env node
// Second pass, after fit-korea-roads.mjs. Rebuild from its preserved
// output for every replay. Keep raw road geometry out of the public tree.
import fs from 'node:fs';
import {resolve} from 'node:path';
import {readPacks,savePacks} from './lib/regional-packs.mjs';
import {fitMotorways,motorwayPaths,motorwayApproaches,directed} from './lib/motorways.mjs';
import {curveApproaches} from './lib/curve-approaches.mjs';
import {fitRoundApproaches} from './lib/roundabouts/approaches.mjs';
import {extendSpans} from './lib/approach-spans.mjs';
import {laneSurvey} from './lib/approach-links.mjs';
import {loadBridgeOutlines} from './lib/bridge-outlines.mjs';
import {seoulEnds,boundarySource,fitBoundary} from './lib/seoul-boundary.mjs';

const arg=(key,fallback)=>process.argv.find(a=>a.startsWith('--'+key+'='))?.slice(key.length+3) || fallback;
const write=process.argv.includes('--write'),check=process.argv.includes('--check');
if(write && check)throw Error('Choose either --write or --check');
const source=arg('source'),osm=arg('osm'),widths=arg('widths'),bridges=arg('bridges');
if(!source || !osm || !widths || !bridges)
  throw Error('Expected --source=... --osm=... --widths=... --bridges=... [--out=...] [--write | --check]');
const dest=resolve(arg('out','public/korea'));
if(resolve(source)===dest)throw Error('Use a separate output directory to preserve the first pass');
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const {rTiles}=read('public/data/korea-atlas.json'),{chunks}=read('public/chunks/manifest.json');
const keys=new Set();
for(let i=0;i<rTiles.length;i+=2)keys.add(rTiles[i]+','+rTiles[i+1]);
const usable=(x,z)=>!chunks[x+','+z] && keys.has((x>>5)+','+(z>>5));
const {list,stats}=await motorwayPaths(osm,laneSurvey());
if(!stats.links || !stats.main || !stats.hdMatch)throw Error('Incomplete road evidence');
const all=readPacks(source,rTiles),reserved=[];
for(const [k,t] of all) {
  if(t.roads.some(directed))throw Error('Expected first-pass regional packs');
  if(chunks[k]) {
    reserved.push([k,t]);
    all.delete(k);
  }
}
stats.routing=fitMotorways(all,list,usable);
const ends=seoulEnds(chunks);
stats.boundary=fitBoundary(all,ends,await boundarySource(osm,ends),usable);
stats.approaches=motorwayApproaches(all);
stats.spans=extendSpans(all,loadBridgeOutlines(bridges));
stats.curves=curveApproaches(all,widths);
stats.roundabouts=fitRoundApproaches(all);
for(const [k,t] of reserved)all.set(k,t);
if(write)fs.mkdirSync(dest,{recursive:true});
const result=savePacks(check?dest:resolve(source),dest,rTiles,all,write);
console.log(JSON.stringify({...stats,...result}));
if(check && result.changed)throw Error('Regional road packs differ from the replay');
