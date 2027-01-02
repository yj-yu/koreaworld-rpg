// A direct session has no GLB renderer. Recreate only the original
// coordinate frame and the game's per-stone floor equations.
import * as T from 'three';
import { heritageSites,placeHeritage,bridgeFloor } from '../../../src/landmarks/palace-detail.js';
import { approachHeight } from '../../../src/landmarks/ground-reference.js';
import { platformQuery } from '../../../src/landmarks/platforms.js';
import { connect } from '../../../public/palaces/grounds.js';

function palaceContact(row,heightAt) {
  const spec=heritageSites[row.id]?.find(([name])=>name==='deoksu-bridge');
  if (!spec || !row.fixed || row.scale!==1) throw Error('Missing fixed Deoksugung frame');
  const base=new T.Group(),local=new T.Vector3();
  base.position.set(row.x,row.y+row.yOff,row.z);
  base.rotation.y=row.ry;
  const bridge=placeHeritage(T,new T.Group(),spec);
  base.add(bridge);
  connect(T,bridge,spec[0],heightAt,false);
  return (x,z,ceiling)=>bridgeFloor(bridge,local,x,z,ceiling);
}

// Copy the mutable rows. The web query adds bridge ends, slopes,
// water margins and islands and caches the polygon bounds in place.
export function palaceFloors(places,heightAt) {
  const entries=places.map(({site,row})=>({
    id:row.id,x:row.x,y:row.y,z:row.z,r:row.radius,
    groundFill:site.groundFill,walkSlope:site.walkSlope,
    plat:site.plat?.map(p=>({...p}))
  }));
  // Changgyeonggung uses a live entrance datum. The surrounding palace
  // has its own separate, fixed frame. Refit when that tile is resident.
  const live=places.flatMap(({row},i)=>row.fixed ? [] :
    [{row,tile:row.tile.join(','),entry:entries[i]}]);
  const row=places.find(p=>p.row.id==='palace-deoksugung')?.row;
  const tile=row?.tile.join(',');
  let bridge;
  return {
    at:platformQuery(entries,heightAt,(x,z,h)=>bridge?.(x,z,h)),
    update(needed) {
      for (const ref of live) {
        const {row,entry}=ref;
        entry.y=needed.has(ref.tile) ? approachHeight(row,heightAt) ?? row.y : row.y;
      }
      if (!needed.has(tile)) bridge=undefined;
      else bridge??=palaceContact(row,heightAt);
    }
  };
}
