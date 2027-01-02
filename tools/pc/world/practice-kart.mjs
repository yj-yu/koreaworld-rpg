// Ask the original modeller which four paint inserts rotate. The live
// lesson owns the car, driver, time of day, route, tilt and collision.
import * as T from 'three';
import { workshop } from '../../../public/app-ext/north-display-kit.js';
import { car,wheel } from '../../../public/app-ext/north-onsong-cars.js';
import { rider } from '../../../public/app-ext/north-onsong-rider.js';

export function practiceLayout() {
  const kit=workshop(T),ranges=[];
  // Body colour has no bearing on the layout. Capture actual vertex
  // colours from the live model, including any new helmet or paint.
  car(kit,0,ranges);rider(kit);
  const g=kit.finish(),points=g.attributes.position.count;
  try {
    if (ranges.length!==4 || !(wheel>0) || ranges.some(([axle,a,b],i)=>
        !Number.isFinite(axle) || !Number.isInteger(a) || !Number.isInteger(b) ||
        !(a>=(i?ranges[i-1][2]:0) && b>a && b<=points && b-a<=128)))
      throw Error('Review practice wheel inserts');
    return {points,indices:g.index.count,ranges,wheel};
  } finally { g.dispose(); }
}
