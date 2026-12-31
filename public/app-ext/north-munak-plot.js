import {turf,meadow} from './north-munak-grass.js';
import {ridges,rows,sprouts} from './north-munak-crops.js';
import {repairs} from './north-munak-repairs.js';
import {racks} from './north-munak-sheaves.js';
import {drying} from './north-munak-roof.js';
import {porch} from './north-munak-porch.js';
import {fences} from './north-munak-fences.js';
import {store} from './north-munak-store.js';
import {track} from './north-munak-track.js';
import {court} from './north-munak-court.js';
import {planting,crown} from './north-munak-trees.js';

export function* plot(k,land,paths,block){
  yield* court(k,land,paths);
  yield* track(k,land,paths,-6.761,12.877,1.628,27.06,.617);
  yield* track(k,land,paths,11.777,12.877,1.31,29.8,.331);
  yield* track(k,land,paths,-5.68,36.188,1.189,16.057,.091,true);
  yield* store(k,land,paths,block);
  yield* fences(k,land,block);
  yield* porch(k,block);
  const pastureFloor=yield* turf(k,land,paths);
  const ground=(u,v)=>{
    for(const path of paths){
      const h=path(u,v);
      if(h!=null)return h;
    }
    return land(u,v);
  };
  repairs(k,ground,block);yield;
  yield* racks(k,ground,block);
  yield* ridges(k,land);
  const leaves=yield* planting(k,ground,block);
  const off=k.count;
  yield* crown(k,leaves);
  const leafEnd=k.count;
  yield* meadow(k,land);
  yield* sprouts(k,land);
  const fields=k.count;
  yield* rows(k,land);
  const last=k.count;
  yield* drying(k);
  return {ground,pastureFloor,off,leafEnd,fields,last};
}
