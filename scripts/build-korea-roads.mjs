#!/usr/bin/env node
// 대한민국 전국 17개 시도 도로명주소 전자지도(TL_SPRD_MANAGE) + 연속수치지형도 교량(N3A_A0070000)
// 전국 도로 매크로타일(SKRR) 컴파일러
// 출력: public/korea/r_{gx}_{gz}.bin (16km x 16km = 32x32 500m 청크, deflate-raw 압축)
//       + public/data/korea-atlas.json 내 rTiles 인덱스 갱신
//
// 사용: node scripts/build-korea-roads.mjs [--juso-dir=.cache/seoul-gis-cache/juso] [--bridges=.cache/seoul-gis-cache/N3A_A0070000.zip]

import fs from 'node:fs';
import path from 'node:path';
import { savePacks } from './lib/regional-packs.mjs';
import { CHUNK_SIZE, RFLAG_BRIDGE } from '../src/chunk-format.js';
import { loadBridgeOutlines } from './lib/bridge-outlines.mjs';
import { fitRegionalRoad } from './lib/fit-regional.mjs';
import { addressPaths, applyAddress } from './lib/road-attributes.mjs';
import { laneSurvey } from './lib/approach-links.mjs';
import { extendApproaches } from './lib/clearance.mjs';
import { fitYuseong } from './lib/surveyed-junctions.mjs';
import { fitHwahongmun } from './lib/hwahongmun-roads.mjs';

const arg = (k, d) => {
  const f = process.argv.find(a => a.startsWith(`--${k}=`));
  return f ? f.slice(k.length + 3) : d;
};

const JUSO_DIR = arg('juso-dir', '.cache/seoul-gis-cache/juso');
const BRIDGES_ZIP = arg('bridges', '.cache/seoul-gis-cache/N3A_A0070000.zip');
const OUT_DIR = path.resolve(arg('out-dir', 'public/korea'));
const ATLAS_PATH = path.resolve(arg('atlas', 'public/data/korea-atlas.json'));
const MANIFEST_PATH = path.resolve('public/chunks/manifest.json');

const KOREA_BOUNDS = { x0: -220000, x1: 440000, z0: -124000, z1: 504000 };
const seoulMan = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
const seoulChunks = new Set(Object.keys(seoulMan.chunks || {}));
const bridges = loadBridgeOutlines(BRIDGES_ZIP);
const survey = laneSurvey(), macros = new Set(), slots = new Map();
let totalRawRoads = 0, totalChunkRoads = 0, totalBridged = 0;
const usable=(i,j)=>!seoulChunks.has(i+','+j);
function addChunkRoad(tx,tz,road) {
  const x=tx*CHUNK_SIZE,z=tz*CHUNK_SIZE;
  if(!usable(tx,tz) || x<KOREA_BOUNDS.x0 || x>=KOREA_BOUNDS.x1 || z<KOREA_BOUNDS.z0 || z>=KOREA_BOUNDS.z1)return;
  macros.add((tx>>5)+'_'+(tz>>5));
  const id=tx+','+tz;
  if(!slots.has(id))slots.set(id,{tx,tz,roads:[]});
  slots.get(id).roads.push(road);
  totalChunkRoads++;
  if(road.fl&RFLAG_BRIDGE)totalBridged++;
}

for(const attr of addressPaths(JUSO_DIR)) {
  const {pts,c,w10}=attr;
  let x,z,fl,run;
  const flush=()=>{
    if(!run || !usable(x,z))return;
    const road=applyAddress({c,w10,fl,pts:run},attr,survey);
    fitRegionalRoad(road,x,z,bridges,usable,null,addChunkRoad);
  };
  for(let i=2;i<pts.length;i+=2) {
    const a=pts[i-2],b=pts[i-1],A=pts[i],B=pts[i+1];
    if(a===A && b===B)continue;
    const mx=(a+A)/2,mz=(b+B)/2,tx=Math.floor(mx/CHUNK_SIZE),tz=Math.floor(mz/CHUNK_SIZE);
    // A candidate only. fitRegionalRoad clips to rings and checks direction.
    let flag=0;
    bridges.near(mx,mz,mx,mz,3,()=>{flag=RFLAG_BRIDGE;});
    if(tx!==x || tz!==z || flag!==fl || run.length>=240) {
      flush();
      run=[a,b]; x=tx; z=tz; fl=flag;
    }
    run.push(A,B);
  }
  flush();
  totalRawRoads++;
}
if(!slots.size)throw Error('No regional roads in input');
const approaches=extendApproaches(slots,bridges);
const interchange=fitYuseong(slots,survey);
fitHwahongmun(slots);
const rTiles=[...macros].sort().flatMap(s=>s.split('_').map(Number));
const atlas=JSON.parse(fs.readFileSync(ATLAS_PATH,'utf8'));
fs.mkdirSync(OUT_DIR,{recursive:true});
const {bytes:totalBytes}=savePacks(null,OUT_DIR,rTiles,slots,true);
atlas.rTiles = rTiles;
fs.writeFileSync(ATLAS_PATH, JSON.stringify(atlas));

console.log(JSON.stringify({
  rawRoads: totalRawRoads,
  chunkRoadRuns: totalChunkRoads,
  bridgedRuns: totalBridged,
  approaches,
  interchange,
  rMacroTiles: rTiles.length / 2,
  totalMB: +(totalBytes / (1024 * 1024)).toFixed(2),
}, null, 2));
