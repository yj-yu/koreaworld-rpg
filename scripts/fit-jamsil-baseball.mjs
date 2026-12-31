// Replace the solid survey extrusion of the ballpark. Preserve the building
// index, neighbouring ticket offices, road network and Olympic Stadium.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { decodeChunk } from '../src/chunk-decode.js';
import { hideBuildings } from './lib/hide-buildings.mjs';
import { isHiddenFootprint } from './lib/carriageway-buildings.mjs';

const ROOT=path.resolve(import.meta.dirname,'..');
const dir=path.join(ROOT,'public/chunks');
const manTxt=readFileSync(path.join(dir,'manifest.json'),'utf8');
const manifest=JSON.parse(manTxt);
const ck='16,12', meta=manifest.chunks[ck],buf=readFileSync(path.join(dir,meta.file));
const dec=decodeChunk(new Uint8Array(buf).buffer), bi=29;
const {pts:P,h}=dec.buildings[bi];
assert.equal(h,10.5);
assert.equal(P.length,50);
const cx=8281,cz=6026;
if (!isHiddenFootprint(P)) {
  for(let i=0;i<P.length;i+=2) assert.ok(Math.abs(Math.hypot(P[i]-cx,P[i+1]-cz)-100)<14);
  hideBuildings({ROOT,manifest,manTxt,chunks:new Map([[ck,{ck,meta,buf,dec}]]),
    targets:[{ck,bi,h,P,cx,cz}],tag:'jamsil-baseball'});
  for(const script of ['bake-real-shops','gen-worker-tables','build-playgrounds'])
    execFileSync(process.execPath,['scripts/'+script+'.mjs'],{cwd:ROOT,stdio:'inherit'});
}
