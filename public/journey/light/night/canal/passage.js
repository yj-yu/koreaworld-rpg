import { turn, along, minus, dot, compass, rad, epsilon, frameHit } from '../../water/optics.js';
import { bounce, direction } from '../../mirror/periscope.js';

export const source = {x:30,y:86};
export const ceiling = 44;
export const postDepth = 246;
export const floor = {x:316,y:344};
export const span = 116;
export const baseline = 410;
export const rail = step => 100+15*step;
export const upper = step => 21+step*2;
export const lower = step => 2*step;

export function stage(settings) {
  const [slide,tilt,pitch] = settings;
  const angle = lower(pitch);
  const base = compass(angle*rad);
  return {
    mount:{x:rail(slide),y:source.y},
    top:upper(tilt),
    angle,
    ends:[along(floor,base,-span),along(floor,base,span)]
  };
}

// Intersect a submerged mirror with finite half-width. The forward
// beam is always steeper than the allowed tilt of the mirror.
function bottomHit(point,ray,pitch) {
  const n = compass((pitch-90)*rad);
  const time = dot(minus(floor,point),n)/dot(ray,n);
  const hit = along(point,ray,time);
  if (time <= 0 || Math.hypot(hit.x-floor.x,hit.y-floor.y) > span+epsilon) return null;
  const reflected = along(ray,n,-2*dot(ray,n));
  return {hit,reflected};
}

function atHeight(point,ray,y) {
  return along(point,ray,(y-point.y)/ray.y);
}

export function passage(settings,tide,index) {
  const hardware = stage(settings);
  const first = bounce(source,direction(0),hardware.mount,hardware.top);
  const surface = atHeight(first.point,first.ray,tide.y);
  const wet = turn(first.ray,{x:0,y:1},1,index);
  const mailbox = atHeight(surface,wet.direction,postDepth);
  const mailed = tide.post == null || Math.abs(mailbox.x-tide.post)<=tide.gap+epsilon;
  const path = [source,first.point,surface];
  const info = { path,wet,mailbox,mailed,complete:false };
  const miss = (ray,reason) => {
    path.push(frameHit(path.at(-1),ray,0,640,ceiling,baseline));
    return {...info,reason};
  };
  const fold = bottomHit(surface,wet.direction,hardware.angle);
  if (!fold) return miss(wet.direction,'miss');
  path.push(fold.hit);
  const waterline = atHeight(fold.hit,fold.reflected,tide.y);
  if (waterline.x >= 640 || waterline.x <= 0) return miss(fold.reflected,'edge');
  path.push(waterline);
  const dry = turn(fold.reflected,{x:0,y:-1},index,1);
  info.dry = dry;
  if (dry.reflected) {
    // Stop at the next solid surface. Extra bounces cannot deliver
    // the required one-bounce pulse to the lantern.
    const second = bottomHit(waterline,dry.direction,hardware.angle);
    if (!second) return miss(dry.direction,'trapped');
    path.push(second.hit);
    return {...info,reason:'trapped'};
  }
  // An upward ray that returns to the launch mirror is intercepted.
  const occlusion = bounce(waterline,dry.direction,hardware.mount,hardware.top);
  if (occlusion && occlusion.point.y > ceiling) {
    path.push(occlusion.point);
    return {...info,reason:'return'};
  }
  const end = atHeight(waterline,dry.direction,ceiling);
  if (end.x >= 640 || end.x <= 0) return miss(dry.direction,'edge');
  path.push(end);
  const offset = end.x-tide.goal;
  const reason = !mailed ? 'post' : Math.abs(offset)>tide.width+epsilon ? 'lantern' : 'lit';
  return {...info,offset,reason,complete:reason==='lit'};
}
