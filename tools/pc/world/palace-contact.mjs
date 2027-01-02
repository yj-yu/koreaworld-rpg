// A direct session has no GLB renderer. Recreate only the original
// coordinate frame and the game's per-stone floor equations.
import * as T from 'three';
import { heritageSites,placeHeritage,bridgeFloor } from '../../../src/landmarks/palace-detail.js';
import { approachHeight } from '../../../src/landmarks/ground-reference.js';
import { platformQuery } from '../../../src/landmarks/platforms.js';
import { prepareGrounds } from '../../../src/landmarks/palace-live.js';
import { palaceGarden } from './landmarks.mjs';
import { prepareHall } from '../../../src/hall.js';
import * as halls from '../../../public/palaces/hall.js';
import * as grounds from '../../../public/palaces/grounds.js';

await prepareGrounds(grounds);
await prepareHall(halls);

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
      name==='okcheongyo' || name.endsWith('-bridge') || name==='daehanmun' || name==='donhwamun' || name==='seokjojeon');
    return spec ? [{row,spec,tile:row.tile.join(','),entry:entries[i]}] : [];
  });
  const local=new T.Vector3();
  // Enable the web hall only after the viewer confirms the complete
  // doorway is resident. A base model, a custom package or a cancelled
  // upload must never add invisible walls or switch the camera.
  let bridge,entrance,room;
  function present(ready) {
    if (!entrance || !!room===ready) return;
    if (ready) room=halls.stageHall('seokjojeon',entrance.children[0]);
    else {
      halls.releaseHall(entrance);
      for (const leaf of room.leaves) leaf.removeFromParent();
      room.light.removeFromParent();
      room=undefined;
    }
  }
  const at=platformQuery(entries,heightAt,(x,z,h)=>Math.max(
    grounds.pavingHeight(x,z,h),bridgeFloor(bridge,local,x,z,h)),palaceGarden);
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
    if (name==='seokjojeon') {
      // The web platform query blends the shorter scanned stair into
      // the old path only while this particular survey is present.
      if (!exporter) entrance=obj;
      entry.nearGroup=base;
      entry.khs=[{obj}];
    }
    const release=grounds.surround(T,obj,name,null,surface,palaceGarden,layout=>exporter?.collect(layout));
    return ()=>{
      if (bridge===obj) bridge=undefined;
      if (entrance===obj) {present(false);entrance=undefined;}
      release();
      entry.khs=entry.nearGroup=undefined;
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
    at,close,present,
    press(){room?.press();},
    get passage(){
      if (!entrance) return;
      const r=room?.sample();
      if (!r) return {};
      // Resolve the rotated span before conversion to north/east. The
      // browser scales model depth, not width, at Seokjojeon.
      const {x,z}=entrance.scale;
      return {...r,along:Math.cos(r.angle),across:Math.sin(r.angle)*z/x};
    },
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
