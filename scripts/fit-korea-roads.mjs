#!/usr/bin/env node
// Refine existing address-line packs without requiring another download
// of every address layer. Use --write to persist and --check for a replay.
import fs from 'node:fs';
import {resolve} from 'node:path';
import {loadBridgeOutlines} from './lib/bridge-outlines.mjs';
import {fitRegionalRoad} from './lib/fit-regional.mjs';
import {readPacks,savePacks} from './lib/regional-packs.mjs';
import {RFLAG_BRIDGE} from '../src/chunk-decode.js';
import {addressPaths,attributeIndex,applyAddress} from './lib/road-attributes.mjs';
import {laneSurvey} from './lib/approach-links.mjs';
import {extendApproaches} from './lib/clearance.mjs';
import {fitYuseong} from './lib/surveyed-junctions.mjs';

const arg=(key,fallback)=>process.argv.find(a=>a.startsWith('--'+key+'='))?.slice(key.length+3) || fallback;
const write=process.argv.includes('--write'),check=process.argv.includes('--check');
if(write && check)throw Error('Choose either --write or --check');
const source=resolve(arg('source','public/korea')),dest=resolve(arg('out',source));
const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const {rTiles}=read(arg('atlas','public/data/korea-atlas.json'));
const {chunks}=read('public/chunks/manifest.json');
const grid=loadBridgeOutlines(arg('bridges','.cache/seoul-gis-cache/N3A_A0070000.zip'));
const stats={outlines:grid.records,roadBridges:grid.count,roads:0,segments:0,before:0,removed:0,removedM:0,
  added:0,cuts:0,longCuts:0,after:0,emitted:0,underpass:0,viaduct:0,ramps:0,reconnected:0};
const addresses=arg('juso-dir');
const attrs=addresses && attributeIndex(addressPaths(addresses,true));
const survey=attrs && laneSurvey();
const all=readPacks(source,rTiles);
const keys=new Set();
for(let i=0;i<rTiles.length;i+=2)keys.add(rTiles[i]+','+rTiles[i+1]);
const usable=(x,z)=>!chunks[x+','+z] && keys.has((x>>5)+','+(z>>5));
const moved=[];
for(const [k,tile] of all) {
  if(chunks[k])continue;
  const {tx,tz}=tile,out=[];
  for(const r of tile.roads) {
    stats.roads++;
    stats.segments+=r.pts.length/2-1;
    stats.before+=r.fl&RFLAG_BRIDGE;
    const road=applyAddress(r,attrs?.find(r),survey,stats);
    fitRegionalRoad(road,tx,tz,grid,usable,stats,(i,j,b)=>{
      stats.after+=b.fl&RFLAG_BRIDGE;
      stats.emitted++;
      if(i===tx && j===tz)out.push(b);
      else moved.push([i,j,b]);
    });
  }
  if(out.length)tile.roads=out;
  else all.delete(k);
}
for(const [tx,tz,r] of moved) {
  const k=tx+','+tz;
  if(!all.has(k))all.set(k,{tx,tz,roads:[]});
  all.get(k).roads.push(r);
}
stats.approaches=extendApproaches(all,grid);
stats.interchange=fitYuseong(all,survey);
if(write)fs.mkdirSync(dest,{recursive:true});
const result=savePacks(source,dest,rTiles,all,write);
console.log(JSON.stringify({...stats,...result}));
if(check && result.changed)throw Error('Unfitted regional road packs');
