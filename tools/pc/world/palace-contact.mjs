// A direct session has no GLB renderer. Recreate only the original
// coordinate frame and the game's per-stone floor equations.
import * as T from 'three';
import { heritageSites,placeHeritage,bridgeFloor } from '../../../src/landmarks/palace-detail.js';
import { connect } from '../../../public/palaces/grounds.js';

export function palaceContact(row,heightAt) {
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
