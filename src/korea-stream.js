// The body is out of the game bundle in public/app-ext/korea-stream.js (src/lazy-entry.js loads it by URL and calls make(deps)).
// Node tests and scripts import this file as before; it calls the same make with the same modules (not in the game bundle).
import { koreaStreamDeps } from './korea-stream-deps.js';
export { KOREA_WORLD_BOUNDS } from './streamer.js';
import make from '../public/app-ext/korea-stream.js';
export const { KOREA_ATLAS_URL, KOREA_OVERVIEW_URL, BUMP_FLAT, BUMP_R, DEM_RETRY_MS, NO_SEOUL_SIGN, JEJU_BOX, krSigns, NO_GLASS, krPublic, missingBuildings, ringRow, scanInside, PED_WAYS, PED_NEAR, pedWay, REGIONAL_BLDG_CAP, computeLakeLevel, clipTriRect, triangulateLakePoly, decodeMVT, lcWarp, SMOOTH_FLOOD, FOLK_GROUND, folkGround, folkLanes, folkYards, terracePads, smoothRiver, STREAM_DEPTH, carveStreams, fillPits, shoreSand, minorRoadsFill, clearLaneStalls, nodeRoads, roadReach, createKoreaStreamer, BUMP_OFF, BUMP_S, BUMP_H, BUMP_REL, BUMP_M, BUMP_MAX, BUMP_COV, DEM_RETRY_MAX, DEM_PATCHES_URL, DEM_TIMEOUT_MS, JEJU_OLD, JEJU_LOW_H, JEJU_ROOF, PED_W, PED_STEP, PED_MIN, PED_COS, SMOOTH_EDGE, STREAM_SLACK, STREAM_BANK_R, STREAM_ROAD_M } = make(koreaStreamDeps());
