// Thin smoke of the incense, and steam over the cauldron at kimchi making: what public/retreats/live/air.js draws, one draw call close to them and none elsewhere.
import { createRising, puffs } from '../../retreats/live/air.js';
import { SAND } from '../pieces/yard.js';

const SEEN = 45; // metres

function emit(p, state, _, H, list) {
  const { spot } = p;
  if (p.role === 'burner' && state === 'lit') {
    puffs(list, spot.x, spot.y + SAND + .22, spot.z, .028, .5, 7, 4.2);
    puffs(list, spot.x + .07, spot.y + SAND + .22, spot.z - .05, .02, .4, 6, 3.4);
  } else if (p.role === 'kitchen' && state > 'day1') {
    const [x, z] = spot.point(2.1, -.9);
    puffs(list, x, spot.y + .82, z, .2, .6, 6, 2.6);
  }
}

export function createSmoke(THREE, scene) {
  const air = createRising(THREE, scene, emit, 'temple-air');
  return {
    get count() { return air.count; },
    show(place, x, z, weather, H, night) {
      const near = place.pieces.filter(p => p.spot && p.state !== undefined && (p.role === 'burner' || p.role === 'kitchen') && Math.hypot(p.x - x, p.z - z) < SEEN);
      if (near.length) air.show(near, x, z, weather, H, night);
      else air.dispose();
    },
    dispose() { air.dispose(); },
  };
}
