// .32 Local-Assets Live Promotion audit & runtime test
// Verifies all 106 promoted Korean Blender GLBs (slots 43..148: 6 + 10 Batch 2 + 12 Batch 3 + 12 Batch 4 + 12 Batch 5 + 8 Batch 6 + 8 Batch 7 + 8 Batch 8 + 5 Batch 9 + 6 Batch 10 + 4 Batch 11 + 4 Batch 12 + 5 Batch 13 + 6 Batch 14),
// valid GLB headers, shader day/night emissive hygiene, real-chunk/HDEM/building/wall-contact/
// road/bridge/landmark/water/slope/existing-prop 0-conflict audit, runtime instancing &
// collision obstacles, low-spec bench proximity, and dispose() 0 GPU leaks.
import { STALL, loose } from '../scripts/patches/market-things-in-markets.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from '../src/three-ns.js';
import { parseGlbGeometries } from '../src/glb-lite.js';
import {
  decodeChunk, decodeTerrainOverview, decodeTerrainTile,
  TERRAIN_TILE_SIZE, chunkKey,
} from '../src/chunk-format.js';
import { SEOUL_HERO_LANDMARKS, heroLandmarkExclusion, inHeroLandmarkExclusion } from '../src/districts.js';
import { MOUNTAIN_DECKS } from '../src/props/mountain-decks.js';
import { PLACED, REMOVED } from '../scripts/lib/small-fittings.mjs';
import { proceduralTrunks } from '../src/props/park-props-placement.js';
import { createRooftopProps } from '../src/props/rooftop-props.js';
import { ChunkCollider } from '../src/streamer.js';
import '../scripts/lib/world-static.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const ab = f => { const b = fs.readFileSync(f); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const readJson = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

const WAVE16 = [
  { slot: 43, key: 'f', file: 'park-drinking-fountain-illustrative-drain-grid', hx: 0.28, hz: 0.28, rS: 0.45, expectPB: false, maxTris: 1100, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 44, key: 'w', file: 'seoul-park-waist-twister-illustrative-tapered-tread', hx: 0.35, hz: 0.37, rS: 0.45, expectPB: false, maxTris: 1200, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 45, key: 'p', file: 'park-parallel-bars-illustrative-formed-feet', hx: 0.82, hz: 0.38, rS: 0.80, expectPB: false, maxTris: 1300, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 46, key: 'd', file: 'seoul-trail-dust-station-illustrative', hx: 0.37, hz: 0.24, rS: 0.45, expectPB: false, maxTris: 1100, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 47, key: 'b', file: 'seoul-bike-pump-illustrative-molded-grips', hx: 0.25, hz: 0.14, rS: 0.45, expectPB: false, maxTris: 1100, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 48, key: 't', file: 'yeouido-phone-booth', hx: 0.46, hz: 0.44, rS: 0.45, expectPB: true, maxTris: 1100, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
];

const BATCH2 = [
  { slot: 49, key: 'g', file: 'seoul-grit-bin-illustrative-fitted-badge', hx: 0.52, hz: 0.36, rS: 0.50, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'sidewalk' },
  { slot: 50, key: 's', file: 'seoul-market-stool-illustrative-carry-grip', hx: 0.17, hz: 0.17, rS: 0.20, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 51, key: 'a', file: 'seoul-alley-gas-meter-illustrative', hx: 0.12, hz: 0.08, rS: 0.15, expectPB: false, maxTris: 1600, minY: -1.425, maxSlope: 0.12, mode: 'wall' },
  // The recessed-inserts pedestrian railing revision uses 3,076 triangles (radiused sleeves + stainless cap nuts + recessed visibility inserts, flattened 1-prim VC).
  { slot: 52, key: 'r', file: 'seoul-pedestrian-railing-illustrative-recessed-inserts-vc', hx: 1.03, hz: 0.07, rS: 0.95, expectPB: false, maxTris: 3150, minY: -0.32, maxSlope: 0.16, mode: 'curb' },
  { slot: 53, key: 'h', file: 'seoul-wall-hip-rest-illustrative-anchor-washers', hx: 0.60, hz: 0.12, rS: 0.55, expectPB: false, maxTris: 1600, minY: 0.50, maxSlope: 0.06, mode: 'wall' },
  { slot: 54, key: 'u', file: 'park-situp-bench-illustrative-foot-bar-plugs', hx: 0.24, hz: 0.70, rS: 0.65, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 55, key: 'l', file: 'park-pull-up-bar-illustrative', hx: 1.35, hz: 0.10, rS: 1.25, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 56, key: 'o', file: 'park-table-tennis-illustrative-eased-deck', hx: 1.38, hz: 0.92, rS: 1.30, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 57, key: 'e', file: 'park-rain-shelter-illustrative-split-clamps-vc', hx: 1.67, hz: 1.19, rS: 1.50, expectPB: false, maxTris: 1650, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 58, key: 'n', file: 'park-litter-bin-illustrative-service-hinges', hx: 0.31, hz: 0.24, rS: 0.30, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
];

const BATCH3 = [
  { slot: 59, key: 'k', file: 'market-counter-scale-illustrative-formed-tray', hx: 0.16, hz: 0.13, rS: 0.18, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 60, key: 'C', file: 'seoul-market-crate-illustrative-tapered-handholds', hx: 0.31, hz: 0.21, rS: 0.30, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 61, key: 'v', file: 'seoul-market-hand-truck-illustrative-dished-hubs', hx: 0.27, hz: 0.23, rS: 0.26, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 62, key: 'q', file: 'seoul-storefront-chalkboard-illustrative-molded-foot-caps', hx: 0.28, hz: 0.25, rS: 0.28, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 63, key: 'x', file: 'seoul-alley-condenser-illustrative', hx: 0.39, hz: 0.19, rS: 0.38, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'wall-ground', backZ: 0.185 },
  { slot: 64, key: 'i', file: 'seoul-alley-wall-light-illustrative-mounting-washers', hx: 0.15, hz: 0.08, rS: 0.15, expectPB: false, maxTris: 1600, minY: -0.11, maxSlope: 0.12, mode: 'wall', backZ: 0 },
  { slot: 65, key: 'm', file: 'seoul-umbrella-stand-illustrative-molded-feet', hx: 0.26, hz: 0.13, rS: 0.25, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'wall-ground', backZ: 0.125 },
  { slot: 66, key: 'j', file: 'seoul-park-picnic-table-illustrative-slat-fasteners', hx: 0.87, hz: 0.75, rS: 0.86, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 67, key: 'y', file: 'trail-boot-scraper-illustrative-chamfered-cheeks-vc', hx: 0.28, hz: 0.17, rS: 0.27, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 68, key: 'z', file: 'seoul-bike-pump-illustrative-rounded-hose', hx: 0.25, hz: 0.14, rS: 0.25, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 69, key: 'B', file: 'seoul-park-seat-block-illustrative-tapered-supports', hx: 0.81, hz: 0.23, rS: 0.80, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 70, key: 'D', file: 'park-bag-dispenser-illustrative-folded-bag', hx: 0.16, hz: 0.14, rS: 0.18, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
];

const BATCH4 = [
  { slot: 71, key: 'F', file: 'seoul-facade-downspout-illustrative-split-clamps', hx: 0.08, hz: 0.12, rS: 0.10, expectPB: false, maxTris: 1600, minY: 0.10, maxSlope: 0.12, mode: 'wall', backZ: 0 },
  { slot: 72, key: 'S', file: 'seoul-alley-service-box-illustrative', hx: 0.19, hz: 0.09, rS: 0.18, expectPB: false, maxTris: 1600, minY: -0.245, maxSlope: 0.12, mode: 'wall', backZ: 0 },
  { slot: 73, key: 'K', file: 'seoul-alley-conduit-illustrative', hx: 0.36, hz: 0.04, rS: 0.20, expectPB: false, maxTris: 1600, minY: -0.27, maxSlope: 0.12, mode: 'wall', backZ: 0 },
  { slot: 74, key: 'H', file: 'seoul-hose-bib-illustrative', hx: 0.05, hz: 0.06, rS: 0.08, expectPB: false, maxTris: 1600, minY: -0.057, maxSlope: 0.12, mode: 'wall', backZ: 0 },
  { slot: 75, key: 'R', file: 'seoul-hose-reel-illustrative-grooved-collar', hx: 0.23, hz: 0.19, rS: 0.22, expectPB: false, maxTris: 2850, minY: -0.241, maxSlope: 0.12, mode: 'wall', backZ: 0 },
  { slot: 76, key: 'P', file: 'seoul-parking-hoop-illustrative-retained-pivots', hx: 0.44, hz: 0.08, rS: 0.43, expectPB: false, maxTris: 1800, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 77, key: 'G', file: 'seoul-parking-corner-guard-illustrative-anchor-washers', hx: 0.09, hz: 0.09, rS: 0.08, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'corner' },
  { slot: 78, key: 'W', file: 'seoul-wheel-stop-illustrative', hx: 0.38, hz: 0.09, rS: 0.37, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 79, key: 'U', file: 'seoul-utility-cover-illustrative-worn-tread', hx: 0.36, hz: 0.36, rS: 0.36, expectPB: false, maxTris: 2300, minY: -0.06, maxSlope: 0.025, mode: 'ground' },
  { slot: 80, key: 'L', file: 'seoul-stream-path-light-illustrative-aperture-hood', hx: 0.11, hz: 0.12, rS: 0.11, expectPB: false, maxTris: 1600, minY: -0.08, maxSlope: 0.06, mode: 'ground' },
  { slot: 81, key: 'T', file: 'seoul-trail-rope-barrier-illustrative-flanged-ferrules', hx: 0.82, hz: 0.07, rS: 0.80, expectPB: false, maxTris: 1600, minY: -0.19, maxSlope: 0.06, mode: 'ground' },
  { slot: 82, key: 'M', file: 'park-scoreboard-illustrative-wind-retainers', hx: 0.33, hz: 0.14, rS: 0.32, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
];

const BATCH5 = [
  { slot: 83, key: 'O',  file: 'seoul-onggi-illustrative-shoulder-band',                    hx: 0.28, hz: 0.28,  rS: 0.28, expectPB: false, maxTris: 2000, minY: -0.005, maxSlope: 0.06,  mode: 'ground' },
  { slot: 84, key: 'E',  file: 'seoul-eave-rain-chain-illustrative-rounded-rims',           hx: 0.05, hz: 0.06,  rS: 0.06, expectPB: false, maxTris: 6100, minY: -1.91,  maxSlope: 0.12,  mode: 'wall',        backZ: 0.06, frontZ: 0.06 },
  { slot: 85, key: 'A',  file: 'seoul-rainwater-hopper-illustrative-wall-lugs',             hx: 0.18, hz: 0.11,  rS: 0.15, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.12,  mode: 'wall',        backZ: 0,    frontZ: 0.22, flipZ: true },
  { slot: 86, key: 'Z',  file: 'seoul-splash-block-illustrative-dished-channel',            hx: 0.14, hz: 0.58,  rS: 0.14, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0,    frontZ: 0.58 },
  { slot: 87, key: 'V',  file: 'seoul-wall-weep-illustrative-runoff-stain',                 hx: 0.14, hz: 0.06,  rS: 0.14, expectPB: false, maxTris: 1600, minY: -0.145, maxSlope: 0.12,  mode: 'wall',        backZ: 0.10, frontZ: 0.02 },
  { slot: 88, key: 'X',  file: 'seoul-dock-bumper-illustrative-anchor-washers',             hx: 0.26, hz: 0.06,  rS: 0.26, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.12,  mode: 'wall',        backZ: 0,    frontZ: 0.12 },
  { slot: 89, key: 'I',  file: 'seoul-curb-inlet-illustrative-worn-bars',                   hx: 0.32, hz: 0.18,  rS: 0.32, expectPB: false, maxTris: 1600, minY: -0.085, maxSlope: 0.025, mode: 'ground' },
  { slot: 90, key: 'Q',  file: 'seoul-curb-ramp-illustrative',                              hx: 0.30, hz: 0.18,  rS: 0.30, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06,  mode: 'ground' },
  { slot: 91, key: 'N',  file: 'seoul-trench-drain-illustrative-lift-slots',                hx: 0.52, hz: 0.11,  rS: 0.52, expectPB: false, maxTris: 1600, minY: -0.115, maxSlope: 0.025, mode: 'ground' },
  { slot: 92, key: 'Y',  file: 'seoul-tactile-warning-tile-illustrative',                   hx: 0.15, hz: 0.15,  rS: 0.15, expectPB: false, maxTris: 1600, minY: -0.045, maxSlope: 0.025, mode: 'ground' },
  { slot: 93, key: 'J',  file: 'seoul-tactile-directional-tile-illustrative',               hx: 0.15, hz: 0.15,  rS: 0.15, expectPB: false, maxTris: 1600, minY: -0.045, maxSlope: 0.025, mode: 'ground' },
  { slot: 94, key: 'S5', file: 'seoul-stream-stepping-stone-illustrative-mottled-tread',    hx: 0.45, hz: 0.34,  rS: 0.45, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06,  mode: 'ground' },
];

const BATCH6 = [
  { slot: 95,  key: 'E6', file: 'seoul-alley-electric-meter-bank-illustrative-drip-hood', hx: 0.28, hz: 0.06, rS: 0.28, expectPB: false, maxTris: 1600, minY: -0.175, maxSlope: 0.12, mode: 'wall',        backZ: 0, frontZ: 0.12 },
  { slot: 96,  key: 'F6', file: 'seoul-market-foam-box-illustrative-molded-drain',        hx: 0.31, hz: 0.20, rS: 0.30, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 97,  key: 'S6', file: 'seoul-spring-rider-illustrative',                        hx: 0.39, hz: 0.18, rS: 0.38, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'ground' },
  { slot: 98,  key: 'W6', file: 'seoul-wall-wash-sink-illustrative-swept-waste',          hx: 0.29, hz: 0.22, rS: 0.29, expectPB: false, maxTris: 1600, minY: 0.608,   maxSlope: 0.12, mode: 'wall',        backZ: 0, frontZ: 0.42 },
  { slot: 99,  key: 'D6', file: 'seoul-door-wedge-illustrative-recessed-heel',            hx: 0.05, hz: 0.12, rS: 0.08, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06, mode: 'wall-ground', backZ: 0, frontZ: 0.12 },
  { slot: 100, key: 'B6', file: 'seoul-trail-water-bar-illustrative',                     hx: 0.78, hz: 0.09, rS: 0.78, expectPB: false, maxTris: 1600, minY: -0.11,  maxSlope: 0.04, mode: 'ground' },
  { slot: 101, key: 'T6', file: 'seoul-tree-brace-illustrative-through-bolts',            hx: 0.53, hz: 0.21, rS: 0.52, expectPB: false, maxTris: 1600, minY: -0.114, maxSlope: 0.06, mode: 'ground' },
  { slot: 102, key: 'P6', file: 'park-trail-sign-illustrative-frame-fasteners',           hx: 0.35, hz: 0.08, rS: 0.34, expectPB: false, maxTris: 1600, minY: -0.26,  maxSlope: 0.06, mode: 'ground' },
];

const BATCH7 = [
  { slot: 103, key: 'L7', file: 'seoul-market-foam-lid-illustrative-raised-panel',    hx: 0.31, hz: 0.20, rS: 0.30, expectPB: false, maxTris: 1600, minY: -0.015, maxSlope: 0.025, mode: 'ground' },
  { slot: 104, key: 'H7', file: 'seoul-market-shutter-illustrative-bottom-rail-lock', hx: 1.28, hz: 0.24, rS: 0.80, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0, frontZ: 0.24 },
  { slot: 105, key: 'C7', file: 'seoul-market-canopy-illustrative',                   hx: 1.20, hz: 0.57, rS: 0.80, expectPB: false, maxTris: 1600, minY: 2.30,   maxSlope: 0.12,  mode: 'wall',        backZ: 0, frontZ: 1.14 },
  { slot: 106, key: 'G7', file: 'seoul-tree-grate-illustrative-slotted',              hx: 0.72, hz: 0.72, rS: 0.72, expectPB: false, maxTris: 1600, minY: -0.23,  maxSlope: 0.025, mode: 'ground' },
  { slot: 107, key: 'M7', file: 'seoul-hydrant-marker-illustrative',                  hx: 0.16, hz: 0.06, rS: 0.16, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06,  mode: 'ground' },
  { slot: 108, key: 'N7', file: 'park-lantern-illustrative-drip-edge',                hx: 0.23, hz: 0.20, rS: 0.23, expectPB: false, maxTris: 1600, minY: -0.26,  maxSlope: 0.06,  mode: 'ground' },
  { slot: 109, key: 'P7', file: 'park-pavilion-illustrative-tile-ends',               hx: 2.93, hz: 2.79, rS: 2.50, expectPB: false, maxTris: 3000, minY: -0.46,  maxSlope: 0.06,  mode: 'ground' },
  { slot: 110, key: 'D7', file: 'seoul-trail-deck-illustrative',                      hx: 0.75, hz: 0.90, rS: 0.75, expectPB: false, maxTris: 1600, minY: -0.27,  maxSlope: 0.025, mode: 'ground' },
];

const BATCH8 = [
  { slot: 111, key: 'W8', file: 'seoul-tree-watering-bag-illustrative-lifting-straps',   hx: 0.33, hz: 0.32, rS: 0.32, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06,  mode: 'ground' },
  { slot: 112, key: 'T8', file: 'seoul-alley-threshold-illustrative',                    hx: 0.44, hz: 0.07, rS: 0.44, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'wall-ground', backZ: 0.065, frontZ: 0.065 },
  { slot: 113, key: 'C8', file: 'seoul-concrete-wheel-stop-illustrative-recessed-anchors', hx: 0.38, hz: 0.09, rS: 0.37, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 114, key: 'G8', file: 'seoul-downspout-guard-illustrative-eased-folds',        hx: 0.15, hz: 0.08, rS: 0.15, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0,     frontZ: 0.15 },
  { slot: 115, key: 'S8', file: 'seoul-round-downspout-shoe-illustrative-rolled-rim',    hx: 0.04, hz: 0.06, rS: 0.06, expectPB: false, maxTris: 1600, minY: -0.014,   maxSlope: 0.12,  mode: 'wall',        backZ: 0,     frontZ: 0.13 },
  { slot: 116, key: 'M8', file: 'seoul-entry-drainage-mat-illustrative-raised-sole',      hx: 0.37, hz: 0.23, rS: 0.36, expectPB: false, maxTris: 4400, minY: -0.005, maxSlope: 0.025, mode: 'wall-ground', backZ: 0.225, frontZ: 0.225 },
  { slot: 117, key: 'L8', file: 'seoul-rooftop-clothesline-illustrative-sagged',         hx: 1.24, hz: 0.28, rS: 1.20, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.04,  mode: 'ground' },
  { slot: 118, key: 'R8', file: 'seoul-roof-drain-illustrative-clamp-bolts',             hx: 0.15, hz: 0.15, rS: 0.15, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
];

const BATCH9 = [
  { slot: 119, key: 'M9', file: 'market-trestle-illustrative-molded-feet',            hx: 0.45, hz: 0.25, rS: 0.44, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 120, key: 'H9', file: 'seoul-roof-access-hatch-illustrative-pintle-hinges', hx: 0.50, hz: 0.55, rS: 0.50, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 121, key: 'T9', file: 'seoul-rooftop-turbine-illustrative-turned-crown',    hx: 0.26, hz: 0.26, rS: 0.26, expectPB: false, maxTris: 1650, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 122, key: 'G9', file: 'seoul-roof-gooseneck-illustrative-retained-screen',  hx: 0.40, hz: 0.18, rS: 0.35, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 123, key: 'B9', file: 'seoul-bus-terminal-illustrative',                    hx: 0.52, hz: 0.08, rS: 0.50, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.12,  mode: 'wall', backZ: 0.075, frontZ: 0.075 },
];

const BATCH10 = [
  { slot: 124, key: 'C0', file: 'seoul-market-cable-ramp-illustrative-approach-tread', hx: 0.36, hz: 0.17, rS: 0.36, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 125, key: 'Q0', file: 'seoul-market-floor-squeegee-illustrative-hanging-eye', hx: 0.23, hz: 0.18, rS: 0.23, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0.325, frontZ: 0.04 },
  { slot: 126, key: 'B0', file: 'seoul-market-twig-broom-illustrative-eased-handle',   hx: 0.15, hz: 0.05, rS: 0.15, expectPB: false, maxTris: 2100, minY: -0.005, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0.045, frontZ: 0.045 },
  { slot: 127, key: 'V0', file: 'seoul-park-valve-box-illustrative-rounded-grip-ribs', hx: 0.16, hz: 0.16, rS: 0.16, expectPB: false, maxTris: 1600, minY: -0.245, maxSlope: 0.025, mode: 'ground' },
  { slot: 128, key: 'D0', file: 'seoul-service-dustpan-illustrative-hanging-eye',      hx: 0.18, hz: 0.16, rS: 0.18, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.06,  mode: 'wall-ground', backZ: 0.175, frontZ: 0.135 },
  { slot: 129, key: 'T0', file: 'seoul-trail-culvert-illustrative-smooth-bore',        hx: 0.50, hz: 0.16, rS: 0.50, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
];

const BATCH11 = [
  { slot: 130, key: 'P1', file: 'seoul-market-pallet-illustrative-foot-recesses',        hx: 0.55, hz: 0.55, rS: 0.55, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 131, key: 'N1', file: 'seoul-stair-nosing-illustrative',                       hx: 0.45, hz: 0.04, rS: 0.45, expectPB: false, maxTris: 1600, minY: -0.03,  maxSlope: 0.025, mode: 'wall-ground', backZ: 0.058, frontZ: 0.004 },
  { slot: 132, key: 'H1', file: 'seoul-stair-handrail-illustrative-rounded-transitions', xMin: -0.49, xMax: 2.09, hx: 1.29, hz: 0.06, rS: 0.15, expectPB: false, maxTris: 1600, minY: 0.81, maxSlope: 1.25, mode: 'wall', backZ: 0, frontZ: 0.11 },
  { slot: 133, key: 'R1', file: 'seoul-bicycle-runnel-illustrative-folded-lugs',         xMin: 0, xMax: 1.80, hx: 0.90, hz: 0.14, rS: 0.05, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 1.05, mode: 'slope', slopeRate: 0.50 },
];

const BATCH12 = [
  { slot: 134, key: 'B2', file: 'seoul-park-timber-bollard-illustrative-shaft-grain', hx: 0.09, hz: 0.09, rS: 0.09, expectPB: false, maxTris: 1600, minY: -0.19,  maxSlope: 0.06,  mode: 'ground' },
  { slot: 135, key: 'S2', file: 'seoul-roof-scupper-illustrative-rounded-flange',     hx: 0.15, hz: 0.07, rS: 0.15, expectPB: false, maxTris: 1600, minY: -0.045, maxSlope: 0.12,  mode: 'wall', backZ: 0, frontZ: 0.07 },
  { slot: 136, key: 'M2', file: 'seoul-survey-marker-illustrative-raised-datum',      hx: 0.05, hz: 0.05, rS: 0.05, expectPB: false, maxTris: 1600, minY: -0.013, maxSlope: 0.015, mode: 'ground' },
  { slot: 137, key: 'C2', file: 'seoul-wheel-chock-illustrative-cored-grip',          hx: 0.11, hz: 0.14, rS: 0.12, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
];

const BATCH13 = [
  { slot: 138, key: 'K3', file: 'park-baduk-table-illustrative-bearing-pads-vc',    hx: 0.39, hz: 0.39, rS: 0.39, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.03,  mode: 'ground' },
  { slot: 139, key: 'B3', file: 'seoul-market-basin-illustrative-foot-ring',        hx: 0.20, hz: 0.20, rS: 0.20, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 140, key: 'W3', file: 'seoul-market-wet-floor-sign-illustrative',         hx: 0.16, hz: 0.18, rS: 0.16, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.03,  mode: 'ground' },
  { slot: 141, key: 'R3', file: 'seoul-park-soil-rake-illustrative-vc',             hx: 0.18, hz: 0.32, rS: 0.18, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 142, key: 'S3', file: 'seoul-market-strainer-illustrative-draining-base', hx: 0.16, hz: 0.16, rS: 0.16, expectPB: false, maxTris: 2200, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
];

const BATCH14 = [
  { slot: 143, key: 'W4', file: 'seoul-trail-waymarker-illustrative-vc',                   hx: 0.07, hz: 0.06, rS: 0.09, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.04,  mode: 'ground' },
  { slot: 144, key: 'G4', file: 'seoul-market-grain-scoop-illustrative',                   hx: 0.17, hz: 0.07, rS: 0.15, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 145, key: 'T4', file: 'seoul-market-serving-tongs-illustrative',                 hx: 0.24, hz: 0.05, rS: 0.14, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 146, key: 'C4', file: 'seoul-market-cutting-board-illustrative',                 hx: 0.22, hz: 0.14, rS: 0.22, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.025, mode: 'ground' },
  { slot: 147, key: 'B4', file: 'seoul-market-cleaning-bucket-illustrative-pour-spout-vc', hx: 0.16, hz: 0.18, rS: 0.17, expectPB: false, maxTris: 1600, minY: -0.005, maxSlope: 0.03,  mode: 'ground' },
  { slot: 148, key: 'P4', file: 'park-bench-illustrative-front-stretcher-gussets-vc',      hx: 0.90, hz: 0.34, rS: 0.85, expectPB: false, maxTris: 2100, minY: -0.005, maxSlope: 0.04,  mode: 'ground' },
];

const PROMOTED = [...WAVE16, ...BATCH2, ...BATCH3, ...BATCH4, ...BATCH5, ...BATCH6, ...BATCH7, ...BATCH8, ...BATCH9, ...BATCH10, ...BATCH11, ...BATCH12, ...BATCH13, ...BATCH14];
// Fittings that stand with a wall line, roof, bay, hydrant, rack or tree, or have no place at all: audited in tests/small-fittings.mjs.
const FITTING = new Set([...PLACED, ...REMOVED]), STREET = PROMOTED.filter(p => !FITTING.has(p.key));

// ── 1. Meta slots 43..148, GLB binary headers & shader emissive audit ──
const meta = readJson('public/data/rooftop-props-meta.json');
assert.deepEqual(meta.ck, PROMOTED.map(p => p.key), 'rooftop-props-meta.json ck must match promoted keys');
assert.equal(meta.cr.length, 111, 'rooftop-props-meta.json cr must cover slots 38..148');
for (const p of PROMOTED) {
  assert.equal(meta.files[p.slot], p.file, `slot ${p.slot} must map to ${p.file}`);
  assert.equal(meta.cr[p.slot - 38], p.rS, `slot ${p.slot} cr must match ${p.rS}`);
  assert.ok(Array.isArray(meta.obstacles[String(p.slot)]) && meta.obstacles[String(p.slot)].length > 0, `slot ${p.slot} must define obstacle box`);
}

const step = (e, x) => (x >= e ? 1 : 0);
function evalEmissive(r, g, b, vly) {
  const redB = step(0.8, vly) * step(0.6, r - Math.max(g, b));
  const grnB = step(0.5, g - Math.max(r, b));
  const yelB = step(0.9, Math.min(r, g)) * step(b, 0.7);
  const kM = step(0.74, vly) * step(vly, 1.8) * step(0.78, g) * step(0.6, b) * step(r, 0.48);
  const day = (redB + grnB + yelB) * 0.15 + kM * 0.22;
  const sg = step(6.2, vly);
  const wS = step(0.75, Math.min(r, g, b));
  const gS = step(0.08, g) * step(r, 0.03);
  const bS = step(0.3, b) * step(r, 0.05);
  const aS = step(0.45, r) * step(0.12, g) * step(b, 0.05);
  const sM = sg * Math.min(1, wS + gS + bS + aS);
  const cM = step(0.8, vly) * step(vly, 2.2) * step(0.75, r) * step(0.38, g) * step(b, 0.025);
  const dM = step(0.7, vly) * step(vly, 1.6) * step(0.75, r) * step(0.06, g) * step(g, 0.22) * step(b, 0.02);
  const rM = step(0.45, vly) * step(vly, 0.95) * step(0.88, Math.min(r, g, b));
  const hM = step(1.64, vly) * step(vly, 2.02) * (1.55 * step(0.3, g) * step(0.08, b) * step(r, 0.05) + 0.52 * step(0.85, Math.min(r, g, b)));
  const wG = step(2.2, vly) * step(vly, 5.25) * step(0.86, r) * step(0.68, g) * step(0.26, b) * step(b, 0.48);
  const uL = step(1.55, vly) * step(vly, 5.65) * (
    step(0.48, b) * step(0.48, g) * step(r, 0.15)
    + step(0.7, r) * step(0.22, b) * step(g, 0.25)
    + step(0.88, r) * step(0.44, g) * step(g, 0.65) * step(0.1, b) * step(b, 0.24)
    + step(0.94, b) * step(0.8, r)
  );
  const uI = step(0.45, vly) * step(vly, 2.55) * step(0.86, r) * step(0.74, g) * step(g, 0.86) * step(0.52, b) * step(b, 0.68);
  const pB = step(1.98, vly) * step(vly, 2.18) * step(0.5, r) * step(r, 0.56) * step(0.6, g) * step(g, 0.66) * step(0.58, b) * step(b, 0.64);
  return { day, pB, redB, otherNight: sM + cM + dM + rM + hM + wG + uL + uI };
}

for (const spec of PROMOTED) {
  const full = path.join(ROOT, 'public/models', spec.file + '.glb');
  const buf = fs.readFileSync(full);
  // Validate GLB v2 binary header
  assert.ok(buf.length >= 20, `${spec.file} truncated GLB`);
  assert.equal(buf.readUInt32LE(0), 0x46546c67, `${spec.file} invalid GLB magic`);
  assert.equal(buf.readUInt32LE(4), 2, `${spec.file} must be glTF v2`);
  assert.equal(buf.readUInt32LE(8), buf.length, `${spec.file} header length mismatch`);

  const parsed = parseGlbGeometries(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
  const geos = Object.values(parsed);
  assert.equal(geos.length, 1, `${spec.file} must parse as single geometry via glb-lite`);
  const geo = geos[0];
  const tris = geo.index.count / 3;
  assert.ok(tris > 0 && tris <= spec.maxTris, `${spec.file} tris=${tris} out of bounds (max ${spec.maxTris})`);
  const pos = geo.getAttribute('position');
  const norm = geo.getAttribute('normal');
  const col = geo.getAttribute('color');
  assert.ok(pos && norm && col && col.count === pos.count, `${spec.file} missing POSITION/NORMAL/COLOR_0`);
  geo.computeBoundingBox();
  assert.ok(geo.boundingBox.min.y >= spec.minY, `${spec.file} min.y=${geo.boundingBox.min.y} < ${spec.minY}`);
  let dayHits = 0, pbHits = 0, otherNightHits = 0;
  for (let i = 0; i < pos.count; i++) {
    const e = evalEmissive(col.getX(i), col.getY(i), col.getZ(i), pos.getY(i));
    if (e.day > 0) dayHits++;
    if (e.pB > 0) pbHits++;
    if (e.otherNight > 0) otherNightHits++;
  }
  assert.equal(dayHits, 0, `${spec.file} daytime glow leak (${dayHits} verts)`);
  assert.equal(otherNightHits, 0, `${spec.file} unintended night glow leak (${otherNightHits} verts)`);
  assert.equal(pbHits > 0, spec.expectPB, `${spec.file} pB night fascia glow mismatch (${pbHits})`);
  geo.dispose();
}

// Verify pB night fascia rule does NOT leak into any of the 43 pre-existing GLBs,
// and rooftop beacons (slots 0..3, 9) still trigger redB with the vLY >= 0.8 guard.
for (let i = 0; i < 43; i++) {
  const f = meta.files[i];
  const buf = fs.readFileSync(path.join(ROOT, 'public/models', f + '.glb'));
  const geo = Object.values(parseGlbGeometries(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)))[0];
  const pos = geo.getAttribute('position'), col = geo.getAttribute('color');
  let pbHits = 0, redHits = 0;
  for (let v = 0; v < pos.count; v++) {
    const e = evalEmissive(col.getX(v), col.getY(v), col.getZ(v), pos.getY(v));
    if (e.pB > 0) pbHits++;
    if (e.redB > 0) redHits++;
  }
  assert.equal(pbHits, 0, `existing slot ${i} (${f}) must not trigger pB phone booth glow (${pbHits})`);
  if ([0, 1, 2, 3, 9].includes(i)) assert.ok(redHits > 0, `beacon slot ${i} (${f}) must preserve redB glow`);
  geo.dispose();
}

// ── 2. Exhaustive Seoul real-chunk / HDEM / wall-contact / conflict audit ──
const community = readJson('public/data/seoul-community-props.json');
const counts = Object.fromEntries(STREET.map(p => [p.key, 0]));
for (const s of community) for (const k of Object.keys(counts)) counts[k] += (s[k] || []).length;
const wave16Total = WAVE16.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch2Total = BATCH2.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch3Total = BATCH3.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch4Total = BATCH4.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch5Total = BATCH5.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch6Total = BATCH6.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch7Total = BATCH7.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch8Total = BATCH8.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch9Total = BATCH9.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch10Total = BATCH10.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch11Total = BATCH11.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch12Total = BATCH12.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch13Total = BATCH13.reduce((a, p) => a + (counts[p.key] || 0), 0);
const batch14Total = BATCH14.reduce((a, p) => a + (counts[p.key] || 0), 0);
// 41 places under Euljiro towers built since are gone (scripts/clear-old-estates.mjs, tests/new-estates.mjs)
// A market shutter and canopy (H7, C7) hung on the wall of the plain block where Youngnak Church stands now
const totalAll = wave16Total + batch2Total + batch3Total + batch4Total + batch5Total + batch6Total + batch7Total + batch8Total + batch9Total + batch10Total + batch11Total + batch12Total + batch13Total + batch14Total;
assert.equal(wave16Total, 71, `Wave 16 instances=${wave16Total} must remain intact at 71`);
assert.equal(batch2Total, 145, `Batch 2 instances=${batch2Total} must remain intact at 145`);
assert.equal(batch3Total, 164, `Batch 3 instances=${batch3Total} must remain intact at 164`);
assert.equal(batch4Total, 83, `Batch 4 instances=${batch4Total} must remain intact at 83`);
assert.equal(batch5Total, 30, `Batch 5 instances=${batch5Total} must remain intact at 30`);
assert.equal(batch6Total, 86, `Batch 6 instances=${batch6Total} must remain intact at 86`);
assert.equal(batch7Total, 87, `Batch 7 instances=${batch7Total} must remain intact at 87`);
assert.equal(batch8Total, 15, `Batch 8 instances=${batch8Total} must remain intact at 15`);
assert.equal(batch9Total, 10, `Batch 9 instances=${batch9Total} must remain intact at 10`);
assert.equal(batch10Total, 80, `Batch 10 instances=${batch10Total} must remain intact at 80`);
assert.equal(batch11Total, 10, `Batch 11 instances=${batch11Total} must remain intact at 10`);
assert.equal(batch12Total, 30, `Batch 12 instances=${batch12Total} must remain intact at 30`);
assert.equal(batch13Total, 62, `Batch 13 instances=${batch13Total} must remain intact at 62`);
assert.equal(batch14Total, 74, `Batch 14 instances=${batch14Total} must remain 74`);
assert.equal(totalAll, 947, `Total promoted street instances=${totalAll} must remain 947`);
// 35 things of a market stall lay on open pavement in streets that are no market
assert.deepEqual(loose(community), [], 'things of a market stall stand in a market');
for (const k of STALL) assert.ok(counts[k] >= 9, `prop ${k} count=${counts[k]} left in the markets`);
for (const p of STREET.filter(p => !STALL.includes(p.key))) assert.ok(counts[p.key] >= 10, `prop ${p.key} (${p.file}) count=${counts[p.key]} must be >= 10`);
for (const p of STREET.filter(p => BATCH4.includes(p))) assert.ok(counts[p.key] >= 12 && counts[p.key] <= 16, `Batch 4 prop ${p.key} (${p.file}) count=${counts[p.key]} must be within 12..16`);
for (const p of STREET.filter(p => BATCH5.includes(p))) assert.ok(counts[p.key] >= 14 && counts[p.key] <= 16, `Batch 5 prop ${p.key} (${p.file}) count=${counts[p.key]} must be within 14..16`);
for (const p of STREET.filter(p => BATCH6.includes(p))) assert.ok(counts[p.key] >= 12 && counts[p.key] <= 16, `Batch 6 prop ${p.key} (${p.file}) count=${counts[p.key]} must be within 12..16`);
for (const p of STREET.filter(p => BATCH7.includes(p))) assert.ok(counts[p.key] >= 13 && counts[p.key] <= 16, `Batch 7 prop ${p.key} (${p.file}) count=${counts[p.key]} must be within 13..16`);
for (const p of STREET.filter(p => BATCH8.includes(p))) assert.ok(counts[p.key] >= 14 && counts[p.key] <= 16, `Batch 8 prop ${p.key} (${p.file}) count=${counts[p.key]} must be within 14..16`);
for (const p of STREET.filter(p => BATCH9.includes(p) && !STALL.includes(p.key))) assert.ok(counts[p.key] >= 14 && counts[p.key] <= 16, `Batch 9 prop ${p.key} (${p.file}) count=${counts[p.key]} must be within 14..16`);
for (const p of STREET.filter(p => BATCH10.includes(p) && !STALL.includes(p.key))) assert.ok(counts[p.key] >= 13 && counts[p.key] <= 16, `Batch 10 prop ${p.key} (${p.file}) count=${counts[p.key]} must be within 13..16`);
for (const p of STREET.filter(p => BATCH11.includes(p) && !STALL.includes(p.key))) assert.ok(counts[p.key] >= 14 && counts[p.key] <= 16, `Batch 11 prop ${p.key} (${p.file}) count=${counts[p.key]} must be within 14..16`);
for (const p of STREET.filter(p => BATCH12.includes(p))) assert.ok(counts[p.key] >= 14 && counts[p.key] <= 16, `Batch 12 prop ${p.key} (${p.file}) count=${counts[p.key]} must be within 14..16`);
for (const p of STREET.filter(p => BATCH13.includes(p) && !STALL.includes(p.key))) assert.ok(counts[p.key] >= 13 && counts[p.key] <= 16, `Batch 13 prop ${p.key} (${p.file}) count=${counts[p.key]} must be within 13..16`);
for (const p of STREET.filter(p => BATCH14.includes(p) && !STALL.includes(p.key))) assert.ok(counts[p.key] >= 13 && counts[p.key] <= 16, `Batch 14 prop ${p.key} (${p.file}) count=${counts[p.key]} must be within 13..16`);

const man = readJson('public/chunks/manifest.json');
const { lat: LAT, lon: LON, kx, kz } = man.origin;
const toX = lo => (lo - LON) * kx, toZ = la => (LAT - la) * kz;
const OV = decodeTerrainOverview(ab(path.join(ROOT, 'public', man.terrain.overview)));
const tiles = new Map();
const getTile = (tx, tz) => {
  const k = tx + ',' + tz;
  if (!tiles.has(k)) {
    const f = path.join(ROOT, 'public', man.terrain.template.replace('{tx}', tx).replace('{tz}', tz));
    tiles.set(k, fs.existsSync(f) ? decodeTerrainTile(ab(f)) : null);
  }
  return tiles.get(k);
};
function sampleTri(H, nx, nz, x0, z0, cell, x, z) {
  const fx = Math.min(Math.max((x - x0) / cell, 0), nx - 1.0001);
  const fz = Math.min(Math.max((z - z0) / cell, 0), nz - 1.0001);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const ha = H[j * nx + i], hb = H[j * nx + i + 1], hc = H[(j + 1) * nx + i], hd = H[(j + 1) * nx + i + 1];
  return u + v <= 1 ? ha + (hb - ha) * u + (hc - ha) * v : hd + (hc - hd) * (1 - u) + (hb - hd) * (1 - v);
}
const heightAt = (x, z) => {
  const t = getTile(Math.floor(x / TERRAIN_TILE_SIZE), Math.floor(z / TERRAIN_TILE_SIZE));
  if (t && x >= t.x0 && z >= t.z0 && x <= t.x0 + (t.n - 1.0001) * t.cell && z <= t.z0 + (t.n - 1.0001) * t.cell) {
    return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z);
  }
  return sampleTri(OV.heights, OV.nx, OV.nz, OV.x0, OV.z0, OV.cell, x, z);
};
const coverAt = (x, z) => {
  const t = getTile(Math.floor(x / TERRAIN_TILE_SIZE), Math.floor(z / TERRAIN_TILE_SIZE));
  if (t) {
    const i = Math.round((x - t.x0) / t.cell), j = Math.round((z - t.z0) / t.cell);
    if (i >= 0 && j >= 0 && i < t.n && j < t.n) return t.cover[j * t.n + i];
  }
  const i = Math.round((x - OV.x0) / OV.cell), j = Math.round((z - OV.z0) / OV.cell);
  return i < 0 || j < 0 || i >= OV.nx || j >= OV.nz ? 0 : OV.cover[j * OV.nx + i];
};
const pip = (x, z, P) => {
  let c = false;
  for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
    const xi = P[i], zi = P[i + 1], xj = P[j], zj = P[j + 1];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / ((zj - zi) || 1e-9) + xi) c = !c;
  }
  return c;
};
const segD = (px, pz, ax, az, bx, bz) => {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
  return Math.hypot(px - ax - t * dx, pz - az - t * dz);
};
const polyEdgeDist = (px, pz, P) => {
  let best = Infinity;
  for (let i = 0; i < P.length; i += 2) {
    const j = (i + 2) % P.length;
    best = Math.min(best, segD(px, pz, P[i], P[i + 1], P[j], P[j + 1]));
  }
  return best;
};
const chunkCache = new Map();
function getChunk(tx, tz) {
  const k = chunkKey(tx, tz);
  if (chunkCache.has(k)) return chunkCache.get(k);
  const m = man.chunks[k];
  if (!m) { chunkCache.set(k, null); return null; }
  const dec = decodeChunk(ab(path.join(ROOT, 'public/chunks', m.file)));
  chunkCache.set(k, dec);
  return dec;
}
const bakeCache = new Map();
function getBake(x, z) {
  const out = [];
  for (let tx = Math.floor((x - 25) / 1000); tx <= Math.floor((x + 25) / 1000); tx++) {
    for (let tz = Math.floor((z - 25) / 1000); tz <= Math.floor((z + 25) / 1000); tz++) {
      const k = `${tx}_${tz}`;
      if (!bakeCache.has(k)) {
        const f = path.join(ROOT, `public/chunks/bake_${k}.json`);
        bakeCache.set(k, fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : []);
      }
      for (const r of bakeCache.get(k)) out.push(r);
    }
  }
  return out;
}

const lms = SEOUL_HERO_LANDMARKS.map(l => heroLandmarkExclusion(l, toX, toZ));
const zones = (man.zones || []).map(z => z.poly).filter(p => p?.length > 5);
const existingPts = [];
for (const p of readJson('public/data/seoul-parks.json')) for (const [la, lo] of [...p.p, ...p.b]) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const p of readJson('public/data/hanriver-parks.json')) for (const [la, lo] of [...p.r, ...p.g, ...p.k]) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const s of readJson('public/data/seoul-streams.json')) for (const [la, lo] of [...s.s, ...s.l]) existingPts.push([toX(lo), toZ(la), 4.0]);
for (const m of readJson('public/data/seoul-markets.json')) for (const [la, lo] of [...m.a, ...m.m, ...m.s]) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const [la, lo] of readJson('public/data/ddareungi-parks.json')) existingPts.push([toX(lo), toZ(la), 3.5]);
for (const [, la, lo] of MOUNTAIN_DECKS) existingPts.push([toX(lo), toZ(la), 5.0]);

// The worker plants no tree inside these circles.
const treeClear = readJson('public/data/landmark-tree-clear.json').circles
  .map(([lat, lon, r]) => [(lon - man.origin.lon) * man.origin.kx, (man.origin.lat - lat) * man.origin.kz, r * r]);
const hasTree = proceduralTrunks(man.grid, coverAt, treeClear);
const BATCH4_KEY_SET = new Set(BATCH4.map(p => p.key));
const BATCH5_KEY_SET = new Set(BATCH5.map(p => p.key));
const BATCH6_KEY_SET = new Set(BATCH6.map(p => p.key));
const BATCH7_KEY_SET = new Set(BATCH7.map(p => p.key));
const BATCH8_KEY_SET = new Set(BATCH8.map(p => p.key));
const BATCH9_KEY_SET = new Set(BATCH9.map(p => p.key));
const BATCH10_KEY_SET = new Set(BATCH10.map(p => p.key));
const BATCH11_KEY_SET = new Set(BATCH11.map(p => p.key));
const BATCH12_KEY_SET = new Set(BATCH12.map(p => p.key));
const BATCH13_KEY_SET = new Set(BATCH13.map(p => p.key));
const BATCH14_KEY_SET = new Set(BATCH14.map(p => p.key));
const CORNER_LOCAL_PTS = [
  [0, 0],
  [0.08, 0],
  [0.08, 0.022],
  [0, -0.08],
  [-0.022, -0.08],
  [-0.022, 0.022],
];
const inTrack2Exclusion = (la, lo) =>
  (la >= 37.570 && la <= 37.574 && lo >= 126.974 && lo <= 126.979) ||
  (la >= 37.527 && la <= 37.529 && lo >= 127.039 && lo <= 127.041);
const inWave23Exclusion = (la, lo) =>
  inTrack2Exclusion(la, lo) ||
  (la >= 37.514 && la <= 37.517 && lo >= 127.056 && lo <= 127.059) ||
  (la >= 37.550 && la <= 37.552 && lo >= 126.920 && lo <= 126.922);
const inWave24Exclusion = (la, lo) =>
  inWave23Exclusion(la, lo) ||
  (la >= 37.580 && la <= 37.583 && lo >= 126.977 && lo <= 126.981) ||
  (la >= 37.502 && la <= 37.506 && lo >= 127.022 && lo <= 127.026) ||
  (la >= 37.528 && la <= 37.532 && lo >= 126.962 && lo <= 126.967);
const W25_HERO_EXCLUSIONS = [
  { x: toX(127.0992), z: toZ(37.5117),  r: 130 },
  { x: toX(127.0079), z: toZ(37.4910),  r: 90 },
  { x: toX(126.9810), z: toZ(37.56095), r: 90 },
];
const inWave25Exclusion = (la, lo) => {
  if (inWave24Exclusion(la, lo)) return true;
  const x = toX(lo), z = toZ(la);
  return W25_HERO_EXCLUSIONS.some(h => Math.hypot(x - h.x, z - h.z) < h.r);
};
const W26_HERO_EXCLUSIONS = [
  { x: toX(126.97790), z: toZ(37.57095), r: 85 },
  { x: toX(126.98105), z: toZ(37.56212), r: 85 },
  { x: toX(126.98350), z: toZ(37.57042), r: 85 },
];
const inWave26Exclusion = (la, lo) => {
  if (inWave25Exclusion(la, lo)) return true;
  const x = toX(lo), z = toZ(la);
  return W26_HERO_EXCLUSIONS.some(h => Math.hypot(x - h.x, z - h.z) < h.r);
};
const W27_HERO_EXCLUSIONS = [
  { x: toX(126.9562), z: toZ(37.5743), r: 110 },
  { x: toX(127.0268), z: toZ(37.4969), r: 110 },
  { x: toX(126.9163), z: toZ(37.5249), r: 110 },
];
const inWave27Exclusion = (la, lo) => {
  if (inWave26Exclusion(la, lo)) return true;
  const x = toX(lo), z = toZ(la);
  return W27_HERO_EXCLUSIONS.some(h => Math.hypot(x - h.x, z - h.z) < h.r);
};
const W28_HERO_EXCLUSIONS = [
  { x: toX(126.95599), z: toZ(37.57454), r: 110 },
  { x: toX(127.02637), z: toZ(37.49656), r: 110 },
  { x: toX(126.91677), z: toZ(37.52463), r: 110 },
  { x: toX(127.0088),  z: toZ(37.5688),  r: 85 },
  { x: toX(127.0118),  z: toZ(37.4785),  r: 110 },
  { x: toX(127.0595),  z: toZ(37.5116),  r: 120 },
  { x: toX(126.9408),  z: toZ(37.5150),  r: 120 },
  { x: toX(126.9295),  z: toZ(37.5280),  r: 120 },
  { x: toX(126.9738),  z: toZ(37.5641),  r: 85 },
];
const inWave28Exclusion = (la, lo) => {
  if (inWave27Exclusion(la, lo)) return true;
  const x = toX(lo), z = toZ(la);
  return W28_HERO_EXCLUSIONS.some(h => Math.hypot(x - h.x, z - h.z) < h.r);
};
const W29_HERO_EXCLUSIONS = [
  { x: toX(127.0118), z: toZ(37.4785), r: 120 },
  { x: toX(127.0595), z: toZ(37.5116), r: 125 },
  { x: toX(127.0088), z: toZ(37.5688), r: 95 },
  { x: toX(126.9749), z: toZ(37.5760), r: 100 },
];
const inWave29Exclusion = (la, lo) => {
  if (inWave28Exclusion(la, lo)) return true;
  const x = toX(lo), z = toZ(la);
  return W29_HERO_EXCLUSIONS.some(h => Math.hypot(x - h.x, z - h.z) < h.r);
};
const W30_HERO_EXCLUSIONS = [
  { x: toX(127.0049), z: toZ(37.5049), r: 140 },
  { x: toX(127.0560), z: toZ(37.5446), r: 100 },
];
const inWave30Exclusion = (la, lo) => {
  if (inWave29Exclusion(la, lo)) return true;
  const x = toX(lo), z = toZ(la);
  return W30_HERO_EXCLUSIONS.some(h => Math.hypot(x - h.x, z - h.z) < h.r);
};

let bldgHits = 0, wallFloatHits = 0, roadHits = 0, bridgeHits = 0, lmHits = 0, zoneHits = 0;
let waterHits = 0, propHits = 0, treeHits = 0, slopeHits = 0, floatHits = 0, selfHits = 0, track2Hits = 0, track1Hits = 0, wave24Hits = 0, wave25Hits = 0, wave26Hits = 0, wave27Hits = 0, wave28Hits = 0, wave29Hits = 0, wave30Hits = 0;
const placed = [];

for (const site of community) {
  for (const spec of STREET) {
    for (const entry of site[spec.key] || []) {
      const [la, lo, yaw] = entry;
      if (BATCH4_KEY_SET.has(spec.key) && inTrack2Exclusion(la, lo)) track2Hits++;
      if (BATCH5_KEY_SET.has(spec.key) && inWave23Exclusion(la, lo)) track1Hits++;
      if (BATCH6_KEY_SET.has(spec.key) && inWave24Exclusion(la, lo)) wave24Hits++;
      if (BATCH7_KEY_SET.has(spec.key) && inWave25Exclusion(la, lo)) wave25Hits++;
      if (BATCH8_KEY_SET.has(spec.key) && inWave26Exclusion(la, lo)) wave26Hits++;
      if (BATCH9_KEY_SET.has(spec.key) && inWave27Exclusion(la, lo)) wave27Hits++;
      if (BATCH10_KEY_SET.has(spec.key) && inWave28Exclusion(la, lo)) wave28Hits++;
      if (BATCH11_KEY_SET.has(spec.key) && inWave29Exclusion(la, lo)) wave29Hits++;
      if (BATCH12_KEY_SET.has(spec.key) && inWave30Exclusion(la, lo)) wave30Hits++;
      if (BATCH13_KEY_SET.has(spec.key) && inWave30Exclusion(la, lo)) wave30Hits++;
      if (BATCH14_KEY_SET.has(spec.key) && inWave30Exclusion(la, lo)) wave30Hits++;
      const x = toX(lo), z = toZ(la);
      const cos = Math.cos(yaw), sin = Math.sin(yaw);
      const isWall = spec.mode === 'wall';
      const isWallGround = spec.mode === 'wall-ground';
      const isCorner = spec.mode === 'corner';
      const isSlope = spec.mode === 'slope';
      const hasWallContact = isWall || isWallGround || isCorner;
      const backZ = isWallGround ? spec.backZ : spec.hz;
      let pts;
      if (isCorner) {
        pts = CORNER_LOCAL_PTS.map(([lx, lz]) => [x + lx * cos + lz * sin, z - lx * sin + lz * cos]);
      } else if (isSlope) {
        pts = [];
        for (const lx of [spec.xMin, spec.xMin + (spec.xMax - spec.xMin) * 0.25, (spec.xMin + spec.xMax) * 0.5, spec.xMin + (spec.xMax - spec.xMin) * 0.75, spec.xMax]) {
          for (const lz of [-spec.hz, 0, spec.hz]) {
            pts.push([x + lx * cos + lz * sin, z - lx * sin + lz * cos, lx]);
          }
        }
      } else if ((isWall || isWallGround) && spec.frontZ !== undefined) {
        const x0 = spec.xMin !== undefined ? spec.xMin : -spec.hx;
        const x1 = spec.xMax !== undefined ? spec.xMax : spec.hx;
        const zBack = spec.flipZ ? 0 : -(spec.backZ || 0);
        const zFront = spec.flipZ ? -spec.frontZ : spec.frontZ;
        pts = [
          [x, z],
          [x + x1 * cos + zBack * sin, z - x1 * sin + zBack * cos],
          [x + x0 * cos + zBack * sin, z - x0 * sin + zBack * cos],
          [x + x1 * cos + zFront * sin, z - x1 * sin + zFront * cos],
          [x + x0 * cos + zFront * sin, z - x0 * sin + zFront * cos],
        ];
      } else if (isWall) {
        pts = [
          [x, z],
          [x + spec.hx * cos + 0.01 * sin, z - spec.hx * sin + 0.01 * cos],
          [x - spec.hx * cos + 0.01 * sin, z + spec.hx * sin + 0.01 * cos],
          [x + spec.hx * cos + (2 * spec.hz) * sin, z - spec.hx * sin + (2 * spec.hz) * cos],
          [x - spec.hx * cos + (2 * spec.hz) * sin, z + spec.hx * sin + (2 * spec.hz) * cos],
        ];
      } else {
        pts = [
          [x, z],
          [x + spec.hx * cos + spec.hz * sin, z - spec.hx * sin + spec.hz * cos],
          [x - spec.hx * cos + spec.hz * sin, z + spec.hx * sin + spec.hz * cos],
          [x + spec.hx * cos - backZ * sin, z - spec.hx * sin - backZ * cos],
          [x - spec.hx * cos - backZ * sin, z + spec.hx * sin - backZ * cos],
        ];
      }
      const hs = pts.map(([px, pz]) => heightAt(px, pz));
      const minH = Math.min(...hs), maxH = Math.max(...hs);
      if (maxH - minH > spec.maxSlope) slopeHits++;
      if (isSlope) {
        const h0 = heightAt(x, z), h1 = heightAt(x + cos * spec.rS, z - sin * spec.rS), h2 = heightAt(x - cos * spec.rS, z + sin * spec.rS);
        const yPlaced = Math.min(h0, h1, h2) - 0.015 + (entry[3] || 0);
        for (const [px, pz, lx] of pts) {
          const diff = (yPlaced + spec.slopeRate * lx) - heightAt(px, pz);
          if (diff - 0.011 > 0.005) floatHits++;
          if (diff + 0.005 < -0.002) slopeHits++;
        }
      } else if (!isWall && spec.mode !== 'curb') {
        const h0 = heightAt(x, z), h1 = heightAt(x + cos * spec.rS, z - sin * spec.rS), h2 = heightAt(x - cos * spec.rS, z + sin * spec.rS);
        const yPlaced = Math.min(h0, h1, h2) - 0.015;
        if (yPlaced > minH + 0.005) floatHits++;
        if ((spec.mode === 'ground' || isWallGround) && (entry[3] || 0) !== 0 && (yPlaced + entry[3] + Math.min(0, spec.minY)) > minH + 0.005) floatHits++;
      }
      const treeRad = spec.key === 's' || hasWallContact ? 2.4 : spec.mode === 'curb' || spec.mode === 'sidewalk' ? 2.7 : 3.0;
      if (hasTree(x, z, treeRad)) treeHits++;
      for (const [ex, ez, rad] of existingPts) if (Math.hypot(x - ex, z - ez) < rad) propHits++;
      const bakeRad = spec.key === 's' ? 2.4 : 3.5;
      for (const r of getBake(x, z)) if (Math.hypot(x - r[1], z - r[3]) < bakeRad) propHits++;
      for (const [ox, oz, ok] of placed) {
        const pairSmall = (spec.key === 's' && (ok === 's' || ok === 'a')) || (spec.key === 'a' && ok === 's');
        const minSelf = pairSmall ? 0.70 : 2.2;
        if (Math.hypot(x - ox, z - oz) < minSelf) selfHits++;
      }
      placed.push([x, z, spec.key]);

      // Wall-mounted, wall-flush ground, and corner props must sit strictly outside a host building facade within 0.04m
      let hostBldg = null;
      if (hasWallContact) {
        const dir = spec.flipZ ? -1 : 1;
        const cBack = (isWallGround || spec.frontZ !== undefined) ? (spec.backZ || 0) : 0;
        const contactX = x - cBack * dir * sin;
        const contactZ = z - cBack * dir * cos;
        let bestHostD = Infinity;
        for (let cx = Math.floor((contactX - 40) / 500); cx <= Math.floor((contactX + 40) / 500); cx++) {
          for (let cz = Math.floor((contactZ - 40) / 500); cz <= Math.floor((contactZ + 40) / 500); cz++) {
            const dec = getChunk(cx, cz);
            if (!dec) continue;
            for (const b of dec.buildings) {
              if (pip(contactX, contactZ, b.pts)) { bldgHits++; continue; }
              const d = polyEdgeDist(contactX, contactZ, b.pts);
              if (d < bestHostD) { bestHostD = d; hostBldg = b; }
            }
          }
        }
        if (!hostBldg || bestHostD > 0.04) wallFloatHits++;
        if (hostBldg && spec.xMin !== undefined && spec.xMax !== undefined) {
          for (const lx of [spec.xMin, (spec.xMin + spec.xMax) * 0.5, spec.xMax]) {
            const ex = contactX + lx * cos, ez = contactZ - lx * sin;
            if (pip(ex, ez, hostBldg.pts) || polyEdgeDist(ex, ez, hostBldg.pts) > 0.04) wallFloatHits++;
          }
        }
      }

      const roadPad = spec.mode === 'curb' ? 0.35 : spec.mode === 'sidewalk' ? 1.05 : 1.3;
      for (const [px, pz] of pts) {
        if (coverAt(px, pz) === 3) waterHits++;
        if (lms.some(l => inHeroLandmarkExclusion(l, px, pz, 2))) lmHits++;
        if (zones.some(p => pip(px, pz, p))) zoneHits++;
        for (let cx = Math.floor((px - 40) / 500); cx <= Math.floor((px + 40) / 500); cx++) {
          for (let cz = Math.floor((pz - 40) / 500); cz <= Math.floor((pz + 40) / 500); cz++) {
            const dec = getChunk(cx, cz);
            if (!dec) continue;
            for (const b of dec.buildings) {
              if (b === hostBldg) {
                if (pip(px, pz, b.pts)) bldgHits++;
                continue;
              }
              if (pip(px, pz, b.pts) || polyEdgeDist(px, pz, b.pts) < 0.75) bldgHits++;
            }
            for (const r of dec.roads) {
              const bridge = !!(r.flags & 1);
              if (r.c > 4 && !bridge) continue;
              const pad = r.w * 0.5 + (bridge ? 4.0 : roadPad);
              for (let i = 0; i + 3 < r.pts.length; i += 2) {
                if (segD(px, pz, r.pts[i], r.pts[i + 1], r.pts[i + 2], r.pts[i + 3]) < pad) {
                  if (bridge) bridgeHits++; else roadHits++;
                }
              }
            }
          }
        }
      }
    }
  }
}

assert.equal(bldgHits, 0, `building intrusions=${bldgHits}`);
assert.equal(wallFloatHits, 0, `wall-mounted float violations=${wallFloatHits}`);
assert.equal(roadHits, 0, `car-road intrusions=${roadHits}`);
assert.equal(bridgeHits, 0, `bridge intrusions=${bridgeHits}`);
assert.equal(lmHits, 0, `hero landmark intrusions=${lmHits}`);
assert.equal(zoneHits, 0, `campus zone intrusions=${zoneHits}`);
assert.equal(waterHits, 0, `water intrusions=${waterHits}`);
assert.equal(propHits, 0, `existing prop overlaps=${propHits}`);
assert.equal(treeHits, 0, `procedural tree trunk overlaps=${treeHits}`);
assert.equal(slopeHits, 0, `steep slope violations=${slopeHits}`);
assert.equal(floatHits, 0, `zero-skirt corner float violations=${floatHits}`);
assert.equal(selfHits, 0, `self-overlaps=${selfHits}`);
assert.equal(track2Hits, 0, `Track 2 exclusion zone intrusions=${track2Hits}`);
assert.equal(track1Hits, 0, `Wave 23 Track 1 A51-A53 exclusion zone intrusions=${track1Hits}`);
assert.equal(wave24Hits, 0, `Wave 24 Track 2 A54-A56 exclusion zone intrusions=${wave24Hits}`);
assert.equal(wave25Hits, 0, `Wave 25 Track 1 A57-A59 exclusion zone intrusions=${wave25Hits}`);
assert.equal(wave26Hits, 0, `Wave 26 Track 1 A60-A62 exclusion zone intrusions=${wave26Hits}`);
assert.equal(wave27Hits, 0, `Wave 27 Track 1 A63-A65 exclusion zone intrusions=${wave27Hits}`);
assert.equal(wave28Hits, 0, `Wave 28 Track 1 A63-A70 exclusion zone intrusions=${wave28Hits}`);
assert.equal(wave29Hits, 0, `Wave 29 hero exclusion zone intrusions=${wave29Hits}`);
assert.equal(wave30Hits, 0, `Wave 30 hero exclusion zone intrusions=${wave30Hits}`);

// ── 3. Live createRooftopProps runtime placement, obstacles, lowspec seats & dispose() 0 GPU leaks ──
const scene = new THREE.Scene();
const coll = new ChunkCollider();
let low = false;
const originalFetch = globalThis.fetch;
let props;
try {
  globalThis.fetch = async url => {
    if (url.endsWith('.glb')) return new Response(fs.readFileSync(path.join(ROOT, 'public/models', url.split('/').at(-1))));
    if (url === 'data/rooftop-props-meta.json' || url === 'data/seoul-community-props.json') {
      return new Response(fs.readFileSync(path.join(ROOT, 'public', url)));
    }
    return Response.json([]);
  };
  props = createRooftopProps({
    scene, manifest: { origin: man.origin, zones: [] }, heightAt, coll, isLowSpec: () => low,
    streamer: { committedCount: 1, roadSegsAround: () => [], roadWaysAround: () => [] },
  });
  await props.readyPromise;
  const meshes = PROMOTED.map(p => scene.getObjectByName(p.file));
  for (let i = 0; i < PROMOTED.length; i++) assert.ok(meshes[i], `InstancedMesh ${PROMOTED[i].file} must exist`);

  // Check + Batch 2..13 sites live
  const checkSite = (id, all, frames = 60) => {
    const site = community.find(s => s.id === id);
    assert.ok(site, `site ${id} missing`);
    // These kinds stood at the Euljiro alley where Pine Avenue, other towers and Youngnak Church now stand
    const cleared = id === 'euljiro-alley' ? ['a', 'x', 'i', 'm', 'S', 'K', 'E6', 'G8', 'C0', 'W3', 'S3', 'C4', 'B4', 'C7'] : [];
    const keys = all.filter(k => !FITTING.has(k) && !cleared.includes(k) && (id.endsWith('-market') || !STALL.includes(k)));
    // Use real frame intervals. Also exercise the first frame after a teleport.
    const pos = { x: toX(site.c[1]), z: toZ(site.c[0]) };
    for (let frame = 0; frame < frames; frame++) props.update(1 / 60, pos, 'night');
    for (const k of keys) {
      const p = PROMOTED.find(x => x.key === k);
      const m = scene.getObjectByName(p.file);
      assert.ok(m.count > 0 && m.visible, `${p.file} must render at ${id}`);
      const [la, lo] = site[k][0];
      if (p.slot === 57) {
        // The seat in rainShelter() runs across the back. The aisle in front
        // stays clear enough to walk across, including under a rotated roof.
        const x = toX(lo), z = toZ(la), yaw = site[k][0][2], c = Math.cos(yaw), s = Math.sin(yaw);
        const at = (u, v) => ({ x:x+c*u+s*v, z:z-s*u+c*v });
        for (const u of [-1.32, 1.32]) for (const v of [-.76, .76])
          assert.ok(coll.push(at(u, v), .35, .5), 'each shelter post blocks the walker');
        const base = coll.push(at(1.32, .76), .35, .5).b.base;
        for (const u of [-1.6, -1.32, -.5, 0, .5, 1.32, 1.6])
          assert.equal(coll.push(at(u, .18), .35, base + .26), null, 'walk along the open aisle');
        for (const u of [-.8, 0, .8]) {
          assert.ok(coll.push(at(u, -.5), .35, base + .26), 'do not walk through the seat');
          assert.ok(Math.abs(coll.footingAt(at(u, -.5), base, base + 1) - base - .4575) < .001, 'land on the seat');
        }
        assert.equal(coll.footingAt(at(0, .18), base, base + 1), -Infinity, 'no seat in the aisle');
        continue;
      }
      assert.ok(coll.push({ x: toX(lo), z: toZ(la) }, 0.3, 0.5), `${p.file} obstacle must block movement at ${id}`);
    }
  };
  checkSite('yeouido-park', ['f', 'w', 'p', 'u', 'l', 'o', 'e', 'n', 'j', 'z', 'B', 'D', 'L', 'M', 'Q', 'S5', 'S6', 'T6', 'P6', 'N7', 'P7', 'D7', 'W8', 'V0', 'T0', 'B2', 'M2', 'K3', 'R3', 'P4']);
  checkSite('yeouido-plaza', ['t', 'b', 'r', 'h', 'P', 'W', 'U', 'I', 'Q', 'Y', 'J', 'C8', 'R8', 'H9', 'B9', 'M2', 'C2']);
  checkSite('namsan-trail', ['d', 'g', 'r', 'y', 'T', 'B6', 'P6', 'D7', 'B2', 'R3', 'W4']);
  checkSite('gwangjang-market', ['s', 'k', 'C', 'v', 'q', 'U', 'O', 'X', 'I', 'N', 'F6', 'W6', 'D6', 'L7', 'H7', 'C7', 'T8', 'G8', 'S8', 'M8', 'R8', 'M9', 'T9', 'G9', 'C0', 'Q0', 'B0', 'D0', 'P1', 'N1', 'S2', 'C2', 'B3', 'W3', 'S3', 'G4', 'T4', 'C4', 'B4']);
  checkSite('euljiro-alley', ['a', 's', 'x', 'i', 'm', 'q', 'F', 'S', 'K', 'H', 'R', 'P', 'G', 'W', 'U', 'A', 'Z', 'X', 'I', 'Q', 'N', 'Y', 'J', 'E6', 'W6', 'D6', 'H7', 'C7', 'G7', 'M7', 'T8', 'C8', 'G8', 'S8', 'M8', 'L8', 'R8', 'M9', 'H9', 'T9', 'G9', 'B9', 'C0', 'Q0', 'B0', 'D0', 'P1', 'N1', 'S2', 'C2', 'B3', 'W3', 'S3', 'G4', 'T4', 'C4', 'B4']);
  checkSite('seongsu-alley', ['F', 'S', 'K', 'H', 'R', 'P', 'G', 'W', 'U', 'E', 'A', 'Z', 'X', 'I', 'Q', 'N', 'Y', 'J', 'E6', 'W6', 'D6', 'H7', 'C7', 'G7', 'M7', 'T8', 'C8', 'G8', 'S8', 'M8', 'L8', 'R8', 'M9', 'H9', 'T9', 'G9', 'B9', 'C0', 'Q0', 'D0', 'P1', 'N1']);
  checkSite('hannam-alley', ['E6', 'W6', 'D6', 'G7', 'M7', 'T8', 'C8', 'G8', 'S8', 'M8', 'L8', 'H9', 'T9', 'G9', 'D0', 'N1', 'H1', 'S2']);
  checkSite('gangnam-plaza', ['P', 'G', 'W', 'U', 'X', 'I', 'Q', 'N', 'Y', 'J', 'G7', 'M7', 'C8', 'R8', 'H9', 'T9', 'G9', 'B9', 'M2', 'C2']);
  checkSite('bukchon-slope', ['O', 'E', 'A', 'Z', 'V', 'L8', 'B0', 'D0', 'N1', 'H1', 'S2']);
  checkSite('ikseon-alley', ['O', 'E', 'A', 'Z', 'V', 'N', 'E6', 'W6', 'D6', 'H7', 'C7', 'G7', 'M7', 'T8', 'G8', 'S8', 'M8', 'L8', 'R8', 'M9', 'H9', 'T9', 'G9', 'C0', 'B0', 'D0', 'P1', 'N1', 'S2', 'C2', 'B3', 'W3', 'S3', 'G4', 'T4', 'C4', 'B4']);
  checkSite('seoul-forest', ['f', 'p', 'j', 'y', 'z', 'B', 'D', 'L', 'T', 'M', 'Q', 'N', 'Y', 'J', 'S5', 'S6', 'B6', 'T6', 'P6', 'N7', 'P7', 'D7', 'W8', 'V0', 'T0', 'R1', 'B2', 'M2', 'K3', 'R3', 'W4', 'P4']);
  checkSite('cheonggyecheon', ['z', 'B', 'D', 'L', 'N', 'S5', 'T6', 'D7', 'R8', 'T0', 'B2', 'M2', 'K3', 'P4']);
  checkSite('yangjaecheon', ['y', 'z', 'B', 'D', 'L', 'S5', 'T6', 'D7', 'T0', 'R1', 'B2', 'M2', 'R3', 'P4']);

  // A one-frame jump must replace the previous district's collision set too.
  checkSite('namsan-trail', ['d'], 1);
  const [prevLat,prevLon] = community.find(s => s.id === 'yangjaecheon').y[0];
  assert.ok(!coll.push({x:toX(prevLon),z:toZ(prevLat)}, .3, .5), 'stale park collision after teleport');

  // On low quality a usable bench still needs its seat and its obstacle.
  // Verify the actual Yeouido instances and the empty view after leaving.
  low = true;
  const park = { x: toX(126.9222), z: toZ(37.5262) };
  props.update(1, park, 'night');
  const slots = [15,69,148].map(i=>meta.files[i]);
  let seats = 0;
  for (const m of scene.children.filter(m=>m.visible)) {
    assert.ok(slots.includes(m.name), 'unexpected low quality prop '+m.name);
    assert.ok(m.count>0);
    for (let j=0; j<m.count; j++) {
      const at = j*16, a = m.instanceMatrix.array;
      const x = a[at+12], z = a[at+14];
      assert.ok(Math.hypot(x-park.x,z-park.z)<30, 'distant seat at low quality');
      assert.ok(coll.push({x,z}, .30, a[at+13]+.06), 'visible seat lacks collision');
      seats++;
    }
  }
  assert.ok(seats > 0 && seats <= 4, 'keep up to four nearby seats');
  assert.equal(coll.propObstacles.length, seats, 'no invisible seat collisions');
  props.update(1, {x:park.x+10000,z:park.z+10000}, 'night');
  assert.ok(scene.children.every(m=>!m.visible), 'empty view uses zero prop draws');
  assert.equal(coll.propObstacles, null, 'no stale collisions after leaving the park');

  // Dispose must release every tracked GPU resource exactly once (0 leaks)
  const disposed = new Map();
  const tracked = new Set([...meshes, ...meshes.map(m => m.geometry), meshes[0].material]);
  for (const r of tracked) r.addEventListener('dispose', () => disposed.set(r, (disposed.get(r) || 0) + 1));
  props.dispose();
  props.dispose();
  assert.equal(scene.children.length, 0, 'dispose removes all meshes from scene');
  assert.equal(disposed.size, tracked.size, 'every tracked GPU resource disposed');
  assert.ok([...disposed.values()].every(n => n === 1), 'every resource disposed exactly once');
} finally {
  props?.dispose();
  globalThis.fetch = originalFetch;
}

console.log(`[PASS] Wave 16+20..32 promoted 106 local GLBs (Wave 16=${wave16Total} + Batch 2=${batch2Total} + Batch 3=${batch3Total} + Batch 4=${batch4Total} + Batch 5=${batch5Total} + Batch 6=${batch6Total} + Batch 7=${batch7Total} + Batch 8=${batch8Total} + Batch 9=${batch9Total} + Batch 10=${batch10Total} + Batch 11=${batch11Total} + Batch 12=${batch12Total} + Batch 13=${batch13Total} + Batch 14=${batch14Total} [W4=${counts.W4}, G4=${counts.G4}, T4=${counts.T4}, C4=${counts.C4}, B4=${counts.B4}, P4=${counts.P4}] = ${totalAll} instances, 0 conflicts, 0 wall-float, 0 float, lowspec up to four seats and 0 DC away, dispose 0 leaks)`);
