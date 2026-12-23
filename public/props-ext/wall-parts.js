// Real parts on building walls near the camera, loaded by sign-extras.js in one place.
import { createOfficeRooms } from './office-rooms.js';
import { createAreaStreets } from './area-streets.js';
import { createFacadeRelief } from './facade-relief.js';
import { createShopFrames } from './shop-frames.js';
import { createTowerFins } from './tower-fins.js';

export function createWallParts(deps, scene) {
  const towers = createTowerFins(deps, scene);
  const parts = [createFacadeRelief(deps, scene), createShopFrames(deps, scene), towers,
    createAreaStreets(deps, scene), createOfficeRooms(deps.THREE, scene, towers)];
  return { dispose() { for (const p of parts) p.dispose(); } };
}
