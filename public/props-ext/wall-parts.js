// Real parts on building walls near the camera, loaded by sign-extras.js in one place.
import { createOfficeRooms } from './office-rooms.js';
import { createAreaStreets } from './area-streets.js';
import { createFacadeRelief } from './facade-relief.js';
import { createShopFrames } from './shop-frames.js';
import { createHouseGates } from './house-gates.js';
import { createCivicFronts } from './civic-fronts.js';
import { createShopBacks } from './shop-ac.js';
import { createDropFittings } from './drop-fittings.js';
import { createBayGuards } from './bay-guards.js';
import { createTowerFins } from './tower-fins.js';

export function createWallParts(deps, scene) {
  const towers = createTowerFins(deps, scene), relief = createFacadeRelief(deps, scene);
  const parts = [relief, createShopFrames(deps, scene), towers,
    createAreaStreets(deps, scene), createOfficeRooms(deps.THREE, scene, towers), createHouseGates(deps, scene, relief), createCivicFronts(deps, scene, relief), createShopBacks(deps, scene, relief), createDropFittings(deps, scene, relief), createBayGuards(deps, scene, relief)];
  return { dispose() { for (const p of parts) p.dispose(); } };
}
