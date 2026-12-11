#!/usr/bin/env node
/**
 * bake-apt-yards.mjs, [BLDG-B97] Apartment-yard props as bake rows: playgrounds at OSM leisure=playground places (apt-playground, real position,
 *   estimated equipment) and bicycle racks (bike-rack: OSM amenity=bicycle_parking, plus estimated racks beside apartment entrance canopies).
 *   Rules: scripts/lib/apt-yards.mjs. Data: data/osm-apt-yards.json (scripts/extract-osm-apt-yards.mjs, ODbL).
 *   Output: public/chunks/bake.json and its 1 km tiles (bake-props bakeSlot, this script owns the bake rows of both slots; the runtime bike racks
 *   placed on sidewalks are baked by scripts/bake-street-props.mjs as part 'street' of the same slot [BLDG-C107], bakeSlot here replaces only the untagged rows).
 *   Inputs include the runtime civic and alley-pot placement, so rerun after changes to src/civic-props.js, src/alley-pots.js, chunks or terrain.
 * Usage: node scripts/bake-apt-yards.mjs [--check]   (BAKE_JOBS = worker threads, default 6)
 */
import { bakeSlot } from './bake-props.mjs';
import { aptYardRows } from './lib/apt-yards.mjs';

const { play, bike, stat } = await aptYardRows();
console.log('[B97]', Object.entries(stat).sort().map(([k, v]) => `${k} ${v}`).join(', '));
bakeSlot('apt-playground', play);
bakeSlot('bike-rack', bike);
