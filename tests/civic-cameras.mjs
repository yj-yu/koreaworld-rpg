import { checkCameras } from './lib/door-camera.mjs';

await checkCameras({
  'civic-daejeon-city-hall': {
    doors: [[-17.75,8.5,0,1,0.06],[-20.165,8.5,0,1,0.06],[-15.335,8.5,0,1,0.06]],
    posts: [[-23.9,17.12,1,0,0.06],[-11.6,17.12,-1,0,0.06]]
  },
  'lib-chuncheon-municipal': {
    doors: [[-4.9,-22.6,0,-1,0.1],[-0.1,-22.6,0,-1,0.1]],
    posts: [[-19.5,-23.6,-1,0,0.1],[-15,-23.6,1,0,0.1]]
  },
  // The station connector passes above the plaza approach. Ease in
  // alongside its column while keeping the view open at walking height.
  'station-ktx-gimcheon-gumi': {
    doors: [[-15,-23.5,0,-1,0],[-6,-23.5,0,-1,0]],
    posts: [[-12.6,-29,-1,0,0],[-16,-40.7,1,0,0],[-9.75,-25.7,1,0,0]],
    baked: [4.8,-0.8,-0.3571], open: {min: 6.75,roof: [0.4,0.55,0.7,0.85]}
  }
});
