import { holdFloor } from './floor.js';
import { lane } from './port-lane.js';

// Reserve only the photographed wall, including signs just outside its plane.
// Keep adjacent storefronts and upper-storey signs visible.
export function windowShop(K, site, width, height) {
  const api = lane(K, site);
  const c = Math.cos(site.yaw), s = Math.sin(site.yaw);
  const release = holdFloor(K.scene, (x, z, h = 0) => {
    const dx = x - site.x, dz = z - site.z;
    return h < height && Math.abs(dx*c - dz*s) < width/2 && Math.abs(dx*s + dz*c - .5) < 1.35;
  });
  return { ...api, dispose() { release(); api.dispose(); } };
}
