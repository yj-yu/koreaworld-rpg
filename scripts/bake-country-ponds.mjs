#!/usr/bin/env node
// Fish, shrimp, lotus root and water parsley farms outside Seoul -> public/data/country/ponds.json, drawn by public/countryside/ponds
//   Which county raises what, and which bus stops are named after a farm: scripts/lib/country/ponds-evidence.mjs. Free ground: ponds-ground.mjs there.
//   ESTIMATED: every single farm. Those with a 1 at the end of their row lie by a stop named after one, but the exact ground is a choice too. It is no register.
//   Heights come from the network when the list is made; the choice is then kept in the file, and tests/countryside-ponds.mjs checks it offline.
// Usage: node scripts/bake-country-ponds.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FARMS, KINDS, toWorld } from '../public/countryside/ponds/places.js';
import { CELL } from '../public/nature/farmland-plan.js';
import { hash } from './lib/korea-cells.mjs';
import { CLUSTERS, farmStops } from './lib/country/ponds-evidence.mjs';
import { emptyBlock, farmAt } from './lib/country/ponds-ground.mjs';
import { heightAt, readHeights } from './lib/country/ponds-heights.mjs';
import { createTowns } from './lib/country/towns.mjs';

const OUT = path.resolve(import.meta.dirname, '../public/data/country/ponds.json');
const LAND = { x: [-150000, 250000], z: [-85000, 360000] }; // metres: the mainland and its islands without Jeju
const HOME = 13000;
const APART = 320;       // metres between two farms
const STOP_REACH = 1300; // metres from a stop to the farm it is named after
const TRIES = [0, -30, 30, -60, 60];

/** Metres of height the most uneven piece of a farm lies across */
function unevenness(farm) {
  let worst = 0;
  for (const { u, v, w, d } of FARMS[farm.kind].pieces) {
    const P = [[0, 0], [-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => heightAt(...toWorld(farm, u + a * w / 2, v + b * d / 2)));
    worst = Math.max(worst, Math.max(...P) - Math.min(...P));
  }
  return worst;
}
const back = farm => { const d = FARMS[farm.kind].size[1] / 2; return heightAt(...toWorld(farm, 0, -d)) - heightAt(...toWorld(farm, 0, d)); };
const corners = farm => { const [w, d] = FARMS[farm.kind].size; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => toWorld(farm, a * w / 2, b * d / 2)); };

/** Every farm of a kind that fits on a grid of places round a middle */
function* tries(kind, x, z, offsets) {
  for (const a of offsets) {
    for (const b of offsets) {
      const farm = farmAt(kind, Math.round(x + a), Math.round(z + b));
      if (farm) yield farm;
    }
  }
}

/** Best first: level ground, for trout a slope towards the road and a stream near by; a fixed draw spreads the rest */
function order(list) {
  for (const f of list) {
    f.uneven = unevenness(f);
    f.rank = f.uneven / FARMS[f.kind].fall + .5 * hash(f.x, f.z) + f.road / 80;
    if (f.kind === 'trout') f.rank += (f.stream ? 0 : .5) + (back(f) < 0 ? 1 : 0);
  }
  return list.filter(f => f.uneven <= FARMS[f.kind].fall).sort((a, b) => a.rank - b.rank || a.x - b.x || a.z - b.z);
}

export async function bake() {
  const towns = createTowns();
  const groups = farmStops().map(stop => {
    const offsets = Array.from({ length: 2 * STOP_REACH / 50 + 1 }, (_, i) => i * 50 - STOP_REACH);
    return { stop, most: 1, list: [...tries(stop.kind, stop.x, stop.z, offsets)].filter(f => Math.hypot(f.x - stop.x, f.z - stop.z) < STOP_REACH) };
  });
  const clusters = CLUSTERS.map(([where, kind, most]) => ({ where, kind, most, list: [] }));
  for (let i = Math.floor(LAND.x[0] / CELL); i * CELL < LAND.x[1]; i++) {
    for (let j = Math.floor(LAND.z[0] / CELL); j * CELL < LAND.z[1]; j++) {
      const [x, z] = [(i + .5) * CELL, (j + .5) * CELL];
      if (Math.hypot(x, z) < HOME + CELL || !emptyBlock(i, j)) continue;
      const town = towns.at(x, z) || '';
      for (const c of clusters) if (c.where.test(town)) c.list.push(...tries(c.kind, x, z, TRIES));
    }
  }
  groups.push(...clusters);
  await readHeights(groups.flatMap(g => g.list.flatMap(corners)));
  const farms = [];
  const missing = [];
  for (const { stop, where, most, list } of groups) {
    let n = 0;
    const ranked = order(list);
    if (stop) ranked.sort((a, b) => Math.hypot(a.x - stop.x, a.z - stop.z) - Math.hypot(b.x - stop.x, b.z - stop.z));
    for (const f of ranked) {
      if (n >= most) break;
      if (farms.some(q => Math.hypot(q.x - f.x, q.z - f.z) < APART)) continue;
      const town = towns.at(f.x, f.z) || '';
      if (where && !where.test(town)) continue; // the block reaches over the border
      const [sido, county] = town.split('|');
      farms.push({ ...f, area: `${sido}|${county}`, named: stop ? 1 : 0 });
      n++;
    }
    if (n < most) missing.push(`${stop ? stop.name : where} ${n} of ${most}`);
  }
  return { farms, missing };
}

export function textOf(farms) {
  const areas = {};
  for (const f of [...farms].sort((a, b) => (a.area < b.area ? -1 : a.area > b.area ? 1 : a.x - b.x || a.z - b.z))) {
    (areas[f.area] ||= []).push([KINDS.indexOf(f.kind), f.x, f.z, f.turn, f.named]);
  }
  const rows = Object.entries(areas).map(([k, list]) => `${JSON.stringify(k)}:${JSON.stringify(list)}`);
  return `{"v":1,"estimated":true,"source":"ground of the game (V-World KOGL Type 1, Overture Maps and OpenStreetMap ODbL, ESA WorldCover CC BY 4.0), Terrain Tiles on AWS, national bus stops (data.go.kr, no restrictions); scripts/bake-country-ponds.mjs","areas":{\n${rows.join(',\n')}\n}}\n`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { farms, missing } = await bake();
  const text = textOf(farms);
  const count = {};
  for (const f of farms) count[f.kind] = (count[f.kind] || 0) + 1;
  console.log(`[ponds] ${farms.length} farms, ${farms.filter(f => f.named).length} by a stop, ${text.length} bytes`, count, '\nfewer than wanted:', missing.join('; ') || 'none');
  if (!process.argv.includes('--check')) fs.writeFileSync(OUT, text);
  else if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-country-ponds.mjs');
}
