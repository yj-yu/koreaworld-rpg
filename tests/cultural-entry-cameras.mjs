// The forecourt steps finish at the glass, not inside an exhibition hall.
import { checkCameras } from './lib/door-camera.mjs';

await checkCameras({
  'iksan-jewelry-museum': {
    doors: [-25.625, -23.875, -22.125, -20.375].map(x => [x,35.25,0,1,-3]),
    posts: [[-27.24,37.76,1,0,-3],[-18.76,37.76,-1,0,-3]],
    distance: 3.4, open: { roof: [1.05] }
  },
  'civic-ulsan-ueco': {
    baked: [0,0,-Math.atan2(.4908,.8713)],
    doors: [-24,-12,0,12].map(x => [x,-60.91,0,-1,1.77]),
    posts: [-98,-38,23,71].map(x => [x,-58.25,0,-1,1.77]),
    distance: 4.4, open: { roof: [1.12] }
  },
  'cheongju-culture-factory': {
    doors: [-9.1,-5.56,-2.07,-12.96,2.22].map(x => [x,16.74,0,1,.17]),
    distance: 3
  }
});
