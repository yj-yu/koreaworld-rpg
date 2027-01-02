// A direct session has no GLB renderer. Recreate only the original
// coordinate frame and the game's per-stone floor equations.
import * as T from 'three';
import { heritageSites,placeHeritage,bridgeFloor } from '../../../src/landmarks/palace-detail.js';
import { approachHeight } from '../../../src/landmarks/ground-reference.js';
import { platformQuery } from '../../../src/landmarks/platforms.js';
import { prepareGrounds } from '../../../src/landmarks/palace-live.js';
import * as grounds from '../../../public/palaces/grounds.js';

await prepareGrounds(grounds);

// Copy the mutable rows. The web query adds bridge ends, slopes,
// water margins and islands and caches the polygon bounds in place.
export function palaceFloors(places,heightAt,exporter) {
  const entries=places.map(({site,row})=>({
    id:row.id,x:row.x,y:row.y,z:row.z,r:row.radius,
    groundFill:site.groundFill,walkSlope:site.walkSlope,
    plat:site.plat?.map(p=>({...p}))
  }));
  // Changgyeonggung and Daehanmun have live entrance datums. Each palace
  // has its own separate, fixed frame. Refit when that tile is resident.
  const live=places.flatMap(({row},i)=>row.fixed ? [] :
    [{row,tile:row.tile.join(','),entry:entries[i]}]);
  const spans=places.flatMap(({row},i)=>{
    if (exporter && row.id!==exporter.owner) return [];
    const spec=heritageSites[row.id]?.find(([name])=>
      name==='okcheongyo' || name.endsWith('-bridge') || name==='daehanmun' || name==='donhwamun');
    return spec ? [{row,spec,tile:row.tile.join(','),entry:entries[i]}] : [];
  });
  const local=new T.Vector3();
  let bridge;
  const at=platformQuery(entries,heightAt,(x,z,h)=>Math.max(
    grounds.pavingHeight(x,z,h),bridgeFloor(bridge,local,x,z,h)));
  function surface(x,z) {
    const y=heightAt(x,z);
    return Math.max(y,at(x,z,y,1.3));
  }
  function install({row,spec,entry}) {
    if (row.scale!==1) throw Error('Unexpected palace scale');
    const base=new T.Group(),name=spec[0];
    base.position.set(row.x,entry.y+row.yOff,row.z);
    base.rotation.y=row.ry;
    const obj=exporter?.obj??placeHeritage(T,new T.Group(),spec);
    base.add(obj);
    grounds.connect(T,obj,name,heightAt,!!exporter);
    if (name==='deoksu-bridge') bridge=obj;
    const release=grounds.surround(T,obj,name,null,surface,null,layout=>exporter?.collect(layout));
    return ()=>{
      if (bridge===obj) bridge=undefined;
      release();
      base.remove(obj);
    };
  }
  function close() {
    for (const span of spans) {
      span.release?.();
      span.release=undefined;
    }
  }
  return {
    at,close,
    update(needed) {
      for (const ref of live) {
        const {row,entry}=ref;
        entry.y=needed.has(ref.tile) ? approachHeight(row,heightAt) ?? row.y : row.y;
      }
      for (const span of spans) {
        if (needed.has(span.tile)) span.release??=install(span);
        else if (span.release) {
          span.release();
          span.release=undefined;
        }
      }
    }
  };
}
