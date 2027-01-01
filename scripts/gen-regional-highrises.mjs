// Run at the repository root, optionally with the IDs to generate.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createKoreaTiles} from './lib/korea-tiles.mjs';
import {sites} from './lib/regional-tower-sites.mjs';

import { additions as apartments } from './lib/regional-apartments/sites.mjs';
import { buildApartments } from './lib/regional-apartments/build.mjs';
import { newPins } from './lib/campus-town/sites.mjs';
import { buildCampus } from './lib/campus-town/build.mjs';
import { west } from './lib/ungcheon/sites.mjs';
import { waterfront } from './lib/ungcheon/build.mjs';
import { additions } from './lib/unjeong/sites.mjs';
import { buildBlock } from './lib/unjeong/build.mjs';
import { neighbours } from './lib/regional-highrises/sites.mjs';
import { buildTower } from './lib/regional-highrises/build.mjs';
import { registerFiles } from './watermark-assets.mjs';

const tiles=createKoreaTiles('.');
const files=[], all=sites.concat(neighbours, additions, west, newPins, apartments);
const selected=process.argv.slice(2);
const batch=selected.length?all.filter(s=>selected.includes(s.id)):all;
assert.ok(!selected.length||batch.length===selected.length,'Unknown or duplicate tower ID');

function footprint(site) {
  const {x,z,top,id}=site;
  const matches=[];
  // A centroid can sit across a tile boundary from the bounding box centre.
  for(const dx of [-1,0,1])for(const dz of [-1,0,1])
    tiles.loadBlds(Math.floor(x/500)+dx,Math.floor(z/500)+dz,(P,h)=>{
    if(h===(site.encoded??top) && tiles.pip(x,z,P)) matches.push(P);
  });
  assert.equal(matches.length,1,id??String(site.number));
  const P=matches[0];
  return P.flatMap((a,i)=>i%2?[]:[[+(a-x).toFixed(2),+(P[i+1]-z).toFixed(2)]]);
}

for(const site of batch){
  const {id}=site;
  if (site.form === 'regional') {
    files.push(await buildApartments(site, footprint));
    continue;
  }
  if (site.form === 'campus') {
    files.push(await buildCampus(site, footprint));
    continue;
  }
  if (site.form === 'unjeong') {
    files.push(await buildBlock(site, footprint));
    continue;
  }
  const plan=footprint(site);
  if (site.form === 'ungcheon') {
    files.push(await waterfront(site, plan));
    continue;
  }
  if(site.form){
    files.push(await buildTower(site,plan));
    continue;
  }
  throw Error("Missing regional design for " + id);
}
if(files.length)registerFiles(files);
// Keep the production table in its compact format.
const world='public/data/world-static.json';
fs.writeFileSync(world,JSON.stringify(JSON.parse(fs.readFileSync(world)))+'\n');
