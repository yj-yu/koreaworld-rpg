// Park inside the second court. The long axis runs along the slope.
// Pitch and roll are taken at the four patches of tyre contact.
import {frame} from './north-kimchaek-kit.js';
import {sides} from './north-onjong-plots.js';
import {axle,body} from './north-onjong-axle.js';
import {cab} from './north-onjong-cab.js';
import {load} from './north-onjong-load.js';
import {festoon} from './north-onjong-festoon.js';

export const centre=6.63,lane=18.591;
export const front=2.367,rear=-1.776,track=.934;
export function seat(level){
  const h=(s,v)=>level(centre-v,lane+s*track);
  const FL=h(-1,front),FR=h(1,front),BL=h(-1,rear),BR=h(1,rear);
  const a=(FL+FR)*.5,b=(BL+BR)*.5;
  const pitch=Math.atan((a-b)/(front-rear));
  const roll=Math.atan((FR-FL+BR-BL)*Math.cos(pitch)/(4*track));
  return {pitch,roll,base:a-front*Math.tan(pitch)-.009};
}

export function* lorry(k,level,solid){
  const {pitch,roll,base}=seat(level);
  const bed=frame(k,[centre,base,lane],90,pitch,roll);
  for(const s of sides){
    axle(bed,s,track,front,false);
    axle(bed,s,track,rear,true);
    yield;
  }
  body(bed,front,rear);
  yield* cab(bed);
  yield* load(bed);
  yield* festoon(bed);
  solid(centre,lane,7.424,2.654,base+3.327);
}
