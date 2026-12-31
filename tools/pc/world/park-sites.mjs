// The web build uses Vite's eager glob in districts.ballparks(). Discover
// the same source modules here, without teaching the game about the PC.
import { readdirSync } from 'node:fs';
import { withParks } from '../../../src/landmarks/ballpark-entry.js';

const folder=new URL('../../../src/landmarks/parks/',import.meta.url);
const entries=readdirSync(folder,{withFileTypes:true})
  .filter(entry=>entry.isFile() && entry.name.endsWith('.js')).map(entry=>entry.name).sort();
export const parkFiles=new Map(),parks=[];
for (const name of entries) {
  if (!/^[\w-]+\.js$/.test(name)) throw Error('Invalid park module '+name);
  const {default:site}=await import(new URL(name,folder));
  if (!/^[\w-]+$/.test(site.id) || parkFiles.has(site.id)) throw Error('Invalid park ID '+site.id);
  parkFiles.set(site.id,'src/landmarks/parks/'+name);
  parks.push(site);
}

export function parkSites(meta,world,sites,origin) {
  // Inspection fixtures and regional manifests may not contain all cities.
  const included=parks.filter(site=>Object.hasOwn(world.landmarkDemY,site.id));
  if (!included.length) return meta;
  const list=withParks(meta,included,sites,
    lon=>(lon-origin.lon)*origin.kx,lat=>(origin.lat-lat)*origin.kz);
  for (const site of list) {
    // Ask the same selector as the browser which subtree to retire.
    // Keep the cut in the receipt, including when a park is removed.
    if (site.stripPark) site.stripPark({getObjectByName(name) {site.parkCut=name;}});
    if (!site.park) continue;
    // Retain the original art key and any authored PC tier. The game
    // replaces the old shell at this placement, not at a second marker.
    const file=meta.find(old=>old.id===site.id)?.glb;
    if (file) site.previousGlb=file;
  }
  return list;
}
