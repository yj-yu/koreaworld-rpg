// Real parts on building walls near the camera, loaded by sign-extras.js in one place.
import { createOfficeRooms } from './office-rooms.js';
import { createAreaStreets } from './area-streets.js';
import { createFacadeRelief } from './facade-relief.js';
import { createShopFrames } from './shop-frames.js';
import { createHouseGates } from './house-gates.js';
import { createCivicFronts } from './civic-fronts.js';
import { createHillStairs } from './hill-stairs.js';
import { createShopBacks } from './shop-ac.js';
import { createDropFittings } from './drop-fittings.js';
import { createBayGuards } from './bay-guards.js';
import { createScaffolds } from './scaffolds.js';
import { createStairColumns } from './stair-columns.js';
import { createParkingTowers } from './parking-towers.js';
import { createBuildingArt } from './building-art.js';
import { createTowerFins } from './tower-fins.js';
import { createNurseries } from './nurseries.js';
import { createGarages } from './garages.js';
import { createBathhouses } from './bathhouses.js';
import { createMotels } from './motels.js';

export function createWallParts(deps, scene) {
  const towers = createTowerFins(deps, scene), relief = createFacadeRelief(deps, scene);
  const parts = [relief, createShopFrames(deps, scene), towers,
    createAreaStreets(deps, scene), createOfficeRooms(deps.THREE, scene, towers), createHouseGates(deps, scene, relief), createCivicFronts(deps, scene, relief), createStairColumns(deps, scene, relief), createHillStairs(deps, scene), createShopBacks(deps, scene, relief), createDropFittings(deps, scene, relief), createBayGuards(deps, scene, relief), createScaffolds(deps, scene, relief), createParkingTowers(deps, scene, relief), createNurseries(deps, scene, relief), createGarages(deps, scene), createBathhouses(deps, scene), createMotels(deps, scene, relief), createBuildingArt(deps, scene, relief)];
  return { dispose() { for (const p of parts) p.dispose(); } };
}
