import { checkCameras } from './lib/door-camera.mjs';

await checkCameras({
  'ferry-yeosu-coastal': {
    doors: [[3.7,13.5,0,1,0.14],[7.433333,13.5,0,1,0.14],[14.9,13.5,0,1,0.14],[18.633333,13.5,0,1,0.14]],
    posts: [[1.83,18.125,1,0,0.14],[13.03,18.125,1,0,0.14]],
    distance: 1.594
  },
  'terminal-gangneung': {
    doors: [[-15.5,18.5,1,0,1.14],[14.1,17.5,-1,0,1.14]],
    posts: [[-9.33,22.06,1,0,1.14],[7.93,22.06,-1,0,1.14]],
    distance: 1.76
  }
});
