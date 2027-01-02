// Headless adapter for the game's landmark manager. No collision or step
// is inferred from a display mesh, a simplification or the optional pack.
import { Scene } from 'three';
import { TERRAIN_TILE_SIZE as size } from '../../../src/chunk-format.js';
import { approachHeight } from '../../../src/landmarks/ground-reference.js';
import { locations } from './landmarks.mjs';
import { authoredFootprints } from '../../../src/landmarks/palace-grounds.js';

const index=new Map();
for (const [i,{site,row}] of locations.entries()) {
  if (site.yard) continue; // public/places owns these, not the landmark manager
  // The source manager uses the same conservative radius for rotated
  // buildings and sites whose owner tile has yet to stream in.
  const r=Math.max(row.radius||0,(row.height||0)*.55)+30;
  for (let x=Math.floor((row.x-r)/size);x<=Math.floor((row.x+r)/size);x++)
    for (let z=Math.floor((row.z-r)/size);z<=Math.floor((row.z+r)/size);z++) {
      const tile=x+','+z;
      if (!index.has(tile)) index.set(tile,[]);
      index.get(tile).push(i);
    }
}

// This URL has its own placement list. Limit ONLY that list to the active
// cells while the synchronous constructor creates its spatial index.
// No camera, GPU, detail fetches or global model edits. The shared window
// material still asks for a canvas (as in the headless station tests).
function headless(api,rows,heightAt,ready) {
  const list=api.SEOUL_TOP15_META;
  const before=list.splice(0,list.length,...rows);
  const descriptor=Object.getOwnPropertyDescriptor(globalThis,'document');
  try {
    // The running PC city already has a DOM stand-in for controls.
    // Its elements are not canvases. Give this synchronous constructor
    // the same drawing surface on first load and after crossing a tile.
    Object.defineProperty(globalThis,'document',{configurable:true,writable:true,value:{
      createElement(){return {getContext:()=>({fillRect(){},createLinearGradient:()=>({addColorStop(){}})})};},
    }});
    return api.createLandmarkManager({scene:new Scene(),heightAt,hasTerrainAt:ready});
  } finally {
    list.splice(0,list.length,...before);
    if (descriptor) Object.defineProperty(globalThis,'document',descriptor);
    else delete globalThis.document;
  }
}

// Only the active manager owns its colliders. Keep the streaming copy of
// palace platforms separate from the fixed fallback stair in the metadata.
export function landmarkContacts(collider,heightAt,ready,palaces=[]) {
  const platforms=new Set(palaces.map(p=>p.row.id));
  let original;
  let active=[],attached=[],walls=[],manager,prior;
  function clear() {
    if (attached.length) collider.removeExtra(attached);
    if (collider.viewWalls===walls) {
      if (prior) collider.viewWalls=prior;
      else delete collider.viewWalls;
    }
    if (manager) dispose(manager);
    manager=prior=undefined;
    attached=[];
    walls=[];
    active=[];
  }
  function dispose(owner) {
    for (const entry of owner.entries) if (entry.parkVisit) {
      entry.parkVisit.dispose();
      entry.parkVisit=null;
    }
    owner.dispose();
  }
  async function load(tiles,checkOpen) {
    const wanted=new Set();
    for (const tile of tiles) for (const i of index.get(tile)??[]) wanted.add(i);
    // Do not invent an apron from partial or distant terrain. The normal
    // 3x3 chunk window covers the complete park before reaching its walls.
    for (const i of wanted) {
      const {site,row:{x,z,radius:r}}=locations[i];
      if (site.park && !(ready(x-r,z-r) && ready(x-r,z+r) && ready(x+r,z-r) && ready(x+r,z+r))) wanted.delete(i);
    }
    if (!wanted.size) return clear();
    // Source order breaks ties at overlapping outlines. Never let the
    // approach direction decide who owns the landing or wall.
    const next=[...wanted].sort((a,b)=>a-b).map(i=>{
      const {row}=locations[i];
      const y=(row.fixed?null:approachHeight(row,heightAt,ready))??row.y;
      return {i,y};
    });
    if (active.length===next.length && next.every(({i,y},k)=>active[k].i===i && active[k].y===y)) return;
    const api=await import('../../../src/landmarks/index.js?pc-contacts');
    checkOpen();
    // withParks moves replaced shells to the end. Use IDs for the original
    // list and retain the resolved order to make overlapping contacts stable.
    original??=new Map(api.SEOUL_TOP15_META.map(site=>[site.id,site]));
    const rows=[],datum=new Map();
    let assemblePark;
    for (const {i,y} of next) {
      const {site,row}=locations[i];
      const source=site.park ? site : original.get(row.id);
      if (source?.id!==row.id) throw Error('Mismatched landmark source '+row.id);
      const local={...source,far:false};
      if (site.park && !assemblePark) {
        ({assemblePark}=await import('./park-ground.mjs'));
        checkOpen();
      }
      if (source.collF) {
        local.coll=await api.readLandmarkColl(source.id,source.collG);
        local.collF=0;
        checkOpen();
      }
      if (site.keepWall && local.coll) local.coll=local.coll.filter(site.keepWall);
      rows.push(local);
      datum.set(source.id,y);
    }
    const pending=headless(api,rows,heightAt,ready);
    const boxes=[],view=[];
    try {
      for (const entry of pending.entries) {
        if (platforms.has(entry.id)) entry.plat=[];
        if (entry.park) {
          const visit=entry.parkVisit=assemblePark(entry.park);
          const y=visit.elevation(entry.x,entry.z,heightAt);
          if (!Number.isFinite(y)) throw Error('Missing park approach '+entry.id);
          entry.y=y;
          entry.footprints=authoredFootprints({...entry,coll:visit.walls},y);
          boxes.push(...entry.footprints);
          continue;
        }
        const y=datum.get(entry.id),delta=y-entry.y;
        // Same live elevation adjustment as landmarkSteps. Leave the
        // authored offset between each roof, underpass and step intact.
        for (const list of [entry.footprints,entry.viewWalls]) if (list)
          for (const part of list) {
            part.top+=delta;
            if (part.low!=null) part.low+=delta;
          }
        entry.y=y;
        boxes.push(...entry.footprints);
        // The original camera uses both explicit faces and selected
        // pieces of the collision mesh. Those pieces already moved above.
        if (entry.viewColl) view.push(...entry.viewColl.map(i=>entry.footprints[i]).filter(Boolean));
        if (entry.viewWalls) view.push(...entry.viewWalls);
      }
      checkOpen();
    } catch (e) { dispose(pending);throw e; }
    clear();
    manager=pending;
    active=next;
    attached=boxes;
    if (attached.length) collider.addExtra(attached);
    if (view.length) {
      prior=collider.viewWalls;
      collider.viewWalls=walls=prior?.length ? [...prior,...view] : view;
    }
  }
  return {load,clear,platformAt:(x,z,y,step)=>manager?.platformAt(x,z,y,step)??-Infinity};
}
