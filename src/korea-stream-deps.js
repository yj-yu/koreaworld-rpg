// Modules the out-of-bundle regional streamer (public/app-ext/korea-stream.js) uses, passed to its make(deps) by src/lazy-entry.js
// (the game) and src/korea-stream.js (node tests and scripts)
import { DataTexture } from 'three';
import {
  CHUNK_SIZE, TERRAIN_TILE_SIZE, chunkOrigin, chunkCoord, rnd,
  COVER_COL, encodeChunk, decodeChunk, encodeTerrainTile, decodeTerrainOverview,
  RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_BUSLANE, REGIONAL_ROUTED, BFLAG_GLASS, packRoofFlags, nearestRoofPaletteIndex,
} from './chunk-format.js';
import { regionPack } from './region-pack.js';
import { crossedRoof } from './region-roofs.js';
import { tileFiles, waitForMap } from './tile-files.js';
import { crossingIndex, crossingSlot } from './crossing-data.js';
import { nearDMZ } from './dmz-range.js';
import { pointInPoly as pip, segProj, sampleTri, heightAt, coverAt, getCachedT, lruG, lruCap, buildOvMesh, ovSeg, mkCv, KOREA_WORLD_BOUNDS, firstFile } from './streamer.js';
import * as Dist from './districts.js';
import { decodeDemPatches, patchHeight } from './dem-patches.js';
import { MOUNTAIN_DROP, MOUNTAIN_LOWER } from '../public/props/mountain-sites-drop.js';
import { firstAtlas } from './first-atlas.js';
export const koreaStreamDeps = () => ({ MOUNTAIN_DROP, MOUNTAIN_LOWER, DataTexture, CHUNK_SIZE, TERRAIN_TILE_SIZE, chunkOrigin, chunkCoord, rnd, COVER_COL, encodeChunk, decodeChunk, encodeTerrainTile, decodeTerrainOverview, RFLAG_BRIDGE, RFLAG_ONEWAY, RFLAG_BUSLANE, REGIONAL_ROUTED, BFLAG_GLASS, packRoofFlags, nearestRoofPaletteIndex, regionPack, crossedRoof, tileFiles, waitForMap, firstFile, firstAtlas, crossingIndex, crossingSlot, nearDMZ, pip, segProj, sampleTri, heightAt, coverAt, getCachedT, lruG, lruCap, buildOvMesh, ovSeg, mkCv, KOREA_WORLD_BOUNDS, Dist, decodeDemPatches, patchHeight });
