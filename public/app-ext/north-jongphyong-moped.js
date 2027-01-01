import {frame} from './north-kimchaek-kit.js';
import {wheel} from './north-jongphyong-wheel.js';
import {drive} from './north-jongphyong-drive.js';
import {steering} from './north-jongphyong-bars.js';
import {saddle} from './north-jongphyong-saddle.js';
import {carriers} from './north-jongphyong-rack.js';
export const stop=[7.05,5.883],turn=8.5;

// Both hubs and the feet of the stand rest on the same worn patch.
// Positive pitch raises local +z. The axle line sets the roll.
export function base(ground){
  const [x,z]=stop,r=turn*Math.PI/180,c=Math.cos(r),s=Math.sin(r);
  const at=(u,v)=>ground(x+u*c-v*s,z+u*s+v*c);
  const y=at(0,0)+.033;
  const pitch=Math.atan((at(0,.5)-at(0,-.5)));
  const roll=Math.atan((at(.602,0)-at(-.602,0))/1.204);
  return {x,y,z,pitch,roll};
}

export function* motorbike(k,{ground,block}){
  const {x,y,z,pitch,roll}=base(ground);
  const q=frame(k,[x,y,z],turn,pitch,roll);
  yield* wheel(q,-.602,false);
  yield* wheel(q,.602,true);
  yield* drive(q);
  yield* saddle(q);
  yield* steering(q);
  yield* carriers(q);
  block(x,z,1.868,.492,y+.991,undefined,turn);
}
