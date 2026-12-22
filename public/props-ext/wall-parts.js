// Real parts on building walls near the camera, loaded by sign-extras.js in one place.
import { createFacadeRelief } from './facade-relief.js';
import { createShopFrames } from './shop-frames.js';
import { createTowerFins } from './tower-fins.js';

export function createWallParts(deps, scene) {
  const parts = [createFacadeRelief, createShopFrames, createTowerFins].map(make => make(deps, scene));
  return { dispose() { for (const p of parts) p.dispose(); } };
}
