// These GLBs use the same triangle range at all detail levels.
import {Vector3} from 'three';
import {landmarkSight} from './helpers/landmark-sight.mjs';
import {checkCameras} from './lib/door-camera.mjs';

async function readSingleRange(id){
  const {intersections}=await landmarkSight(id);
  return (x,y,z,a,b,c)=>intersections(new Vector3(x,y,z),new Vector3(x+a,y+b,z+c))[0]??Infinity;
}

// The two Busan sites are close enough for a single terrain update.
// In Suwon the opening between the glazed side bays is a through route.
await checkCameras({
  'gwangju-science': {
    doors: [...[2.41,4.49,6.57].map(u=>[u,65.837,0,1,.35]),
      [4.49,65.837,.28,.96,.35]], distance:4.41,
  },
  'incheon-childrens-science': {
    closeViews: [
      [[30.854,1.42,1,0,1.334],.4,1.5],
      [[30.854,1.653,1,0,1.334],.68,3.155],
      [[30.854,1.653,1,0,1.334],.55,4.81],
    ],
    doors: [...[-1.88,-.46,.714,1.9].map(v=>[30.854,v,1,0,1.334]),
      [30.854,-.46,.96,-.28,1.334]], distance:4.81, open:{roof:[.8]},
  },
  'busan-un-peace': {
    closeViews: [[[4.79,20.43,0,1,1.18],.68,1.5]],
    doors: [5.48,6.413,7.66].map(u=>[u,20.43,0,1,1.18]), distance:4.1, open:{roof:[.8]},
  },
  'busan-mobilization-museum': {
    closeViews: [5.323,9.607].flatMap(x=>[
      [[x,55.38,0,1,3.21],.4,1.5],
      [[x,55.38,0,1,3.21],.28,2.51],
    ]),
    doors: [...[6.013,6.981,7.949,8.917].map(u=>[u,55.38,0,1,3.21]),
      [7.949,55.38,-.28,.96,3.21]], distance:3.52,
  },
  'suwon-agriculture': {
    closeViews: [
      [[15.387,47.327,0,1,.66],.68,2.855],
      [[15.387,47.327,0,1,.66],.8,1.5],
    ],
    doors: [15.14,25.62].map(u=>[u,47.327,0,1,.66]), distance:4.21,
    open:{roof:[.8],passages:[[20.395,47.327,0,1,.66],[20.395,-39.367,0,-1,1.70]]},
    posts:[13.43,27.36].map(u=>[u,52.46,0,1,.62]),
  },
  'wonju-hira': {
    doors: [10.44,12.81,15.18].map(u=>[u,17.03,0,1,.76]), distance:4.54, open:{roof:[.8]},
    posts:[[7.65,21.21,0,1,.76],[19.8,24.59,0,1,.76]]
  },
}, {readSingleRange});
