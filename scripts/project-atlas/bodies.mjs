// The game supplies the surrounding street geometry separately from its landmark GLBs.
// Carry only the visible outlines into the studio. Keep the same local origins and yaw.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { decodeChunk } from '../../src/chunk-decode.js';
import { podiums } from './podiums.mjs';

const root = new URL('../../', import.meta.url);
const asset = file => readFileSync(new URL('public/' + file, root));
const mm = x => Math.round(1000 * x);
function slab(low, top, ring) {
  assert(top > low && ring.length >= 3);
  const result = [mm(low), mm(top), ...ring.flat().map(mm)];
  assert(result.every(Number.isSafeInteger));
  return result;
}

export function studioBuildings() {
  const models = JSON.parse(asset('data/landmarks-meta.json')).meta;
  const plans = {}, tiles = new Map(), index = new Map(models.map(m => [m.id, m]));
  for (const [id, {chunk, x, z, parts}] of Object.entries(podiums)) {
    const site = index.get(id);
    assert(site?.glb,id);
    const c = Math.cos(site.ry || 0), s = Math.sin(site.ry || 0);
    if (!tiles.has(chunk)) {
      const bytes = asset('chunks/c_' + chunk + '.bin');
      tiles.set(chunk,decodeChunk(Uint8Array.from(bytes).buffer).buildings);
    }
    const blocks = parts.flatMap(([i,px,pz,h,top=h,base=0]) => {
      // The place in the list moves whenever a neighbour comes or goes, so the first corner and the height identify the floor.
      // A floor that left the street was taken into the landmark's own model.
      const same = b => b && Math.round(b.h*10) === Math.round(h*10) && Math.hypot(b.pts[0]-px,b.pts[1]-pz)<.02;
      const lots = tiles.get(chunk), b = same(lots[i]) ? lots[i] : lots.find(same);
      if (!b) return [];
      const ring = [];
      for (let j=0; j<b.pts.length; j+=2) {
        const dx = b.pts[j]-x, dz = b.pts[j+1]-z;
        ring.push([c*dx-s*dz, s*dx+c*dz]);
      }
      return [slab(base, top, ring)];
    });
    if (blocks.length) plans[id] = {blocks};
  }

  // Gangnam's detailed near models are exported a block at a time. Reuse their
  // source lots and roof planes. The separate old two-wall panels are not loaded in play.
  const lots = JSON.parse(execFileSync(process.execPath, ['scripts/fit-gangnam-crossing.mjs','--plan'], {cwd:root}));
  const origin = JSON.parse(asset('chunks/manifest.json')).origin;
  const sites = models.filter(site => site.id.startsWith('gangnam-') && site.ry);
  const single = {21:'ara-tower', 419:'pagoda-tower'};
  for (const [key, lot] of Object.entries(lots)) {
    // Meritz Tower has its own complete model outside the crossing GLB.
    if (key === '104') continue;
    const {ring, upper, street, top} = lot;
    const mean = i => ring.reduce((sum, p) => sum + p[i], 0) / ring.length;
    const x = mean(0), z = mean(1);
    const owners = sites.filter(({lat,lon,ry}) => {
      const c = Math.cos(ry), s = Math.sin(ry);
      const dx = (lon-origin.lon)*origin.kx + c*x + s*z - lot.cx;
      const dz = (origin.lat-lat)*origin.kz - s*x + c*z - lot.cz;
      return Math.hypot(dx,dz)<.02;
    });
    assert.equal(owners.length,1,'Unresolved Gangnam lot '+key);
    const {id, glb} = owners[0];
    const blocks = [slab(Math.min(...street),upper?.low ?? top,ring)];
    if (upper) blocks.push(slab(upper.low,top,upper.ring));
    (plans[id] ??= {blocks:[]}).blocks.push(...blocks);
    if (single[key]) {
      const bounds = axis => {
        const edges = ring.map(p => p[axis]);
        return [Math.floor(Math.min(...edges)-2.6), Math.ceil(Math.max(...edges)+2.6)];
      };
      const file = glb.match(/^models\/heroes\/([\w-]+)\.glb$/)?.[1];
      assert(file && index.has(single[key]),key);
      plans[single[key]] = {file, blocks, crop:[...bounds(0), ...bounds(1)]};
    }
  }
  for (const id of Object.values(single)) assert(plans[id]?.crop,id);
  return plans;
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  process.stdout.write(JSON.stringify(studioBuildings()));
