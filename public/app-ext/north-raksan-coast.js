import {parkMesh} from './north-park-kit.js';
import {workshop} from './north-display-kit.js';
import {white} from './north-raksan-print.js';
import {skiff} from './north-raksan-skiff.js';
import {cover} from './north-raksan-cover.js';
import {seaStack} from './north-raksan-stack.js';
import {strand} from './north-raksan-strand.js';
import {bedsides} from './north-raksan-beds.js';
import {surf} from './north-raksan-surf.js';

export function* shore(T,land,floor,block){
  const k=workshop(T,128,white);
  yield* strand(k,land);
  yield* surf(k,land,block);
  yield* seaStack(k,block);
  yield* skiff(k,land,block);
  cover(k);
  yield* bedsides(k,floor,false);
  const winter=k.count;
  yield* bedsides(k,floor,true);
  const g=k.finish(),bare=g.index.array.indexOf(winter);
  const model=yield* parkMesh(T,g);
  const mesh=model.mesh;
  g.deleteAttribute('uv');
  mesh.name='KP Raksan shore';
  mesh.castShadow=mesh.receiveShadow=true;
  function change(phase,snow){
    g.setDrawRange(0,phase==='bare'||snow?bare:g.index.count);
  }
  change('summer',false);
  return {mesh,change};
}
