// A static smoke check of the last approach from outside each stamp circle.
// Uses the shipped Seoul terrain and building footprints. It cannot see
// streamed props, temporary obstacles or the player's route across town.
import { readFileSync } from 'node:fs';
import { decodeBaseTile, decodeChunk, CHUNK_SIZE, TERRAIN_TILE_SIZE } from '../src/chunk-base.js';
import { cityGraph } from '../public/god/introductions/city-chain.js';
import { calendar } from '../public/god/introductions/city-calendar.js';
import { fieldSites, fieldCourse } from '../public/god/introductions/field-course.js';
import { approach, surveyRange } from '../public/god/introductions/field-approach.js';

const load = path => readFileSync(new URL('../public/' + path, import.meta.url));
const json = path => JSON.parse(load(path));
const manifest = json('chunks/manifest.json');
const routine = json('data/npc/routines.json');
const graph = cityGraph(json('data/npc/seoul-citizens.json').citizens, routine.rel, [], calendar(routine));
const sites = fieldSites(graph);
const survey = fieldSites(graph, true);
const required = new Set();
for (const name of new Set(graph.people.map(p => p.district))) {
  for (const level of [0,1,2]) {
    const course = fieldCourse(sites, name, level);
    for (const i of course.path) required.add(JSON.stringify(course.stops[i].place));
  }
}

function nearWall(pts, x, z) {
  let inside = false;
  for (let i = 0, j = pts.length - 2; i < pts.length; j = i, i += 2) {
    const a = pts[j], b = pts[j+1], u = pts[i] - a, v = pts[i+1] - b;
    const t = Math.max(0, Math.min(1, ((x-a)*u + (z-b)*v) / (u*u + v*v || 1)));
    if ((x-a-t*u) ** 2 + (z-b-t*v) ** 2 < .65 ** 2) return true;
    if ((b > z) !== (pts[i+1] > z) && x < a + (z-b)*u/v) inside = !inside;
  }
  return inside;
}

function obstacles(centre) {
  const buckets = new Map();
  const cell = n => Math.floor(n / 10);
  const cx = Math.floor(centre.x / CHUNK_SIZE), cz = Math.floor(centre.z / CHUNK_SIZE);
  for (let a = cx - 1; a <= cx + 1; a++) for (let b = cz - 1; b <= cz + 1; b++) {
    const entry = manifest.chunks[a + ',' + b];
    if (!entry) continue;
    const chunk = decodeChunk(load('chunks/' + entry.file));
    for (const { pts } of chunk.buildings) {
      let x1 = Infinity, x2 = -Infinity, z1 = Infinity, z2 = -Infinity;
      for (let i = 0; i < pts.length; i += 2) {
        x1 = Math.min(x1, pts[i]);
        x2 = Math.max(x2, pts[i]);
        z1 = Math.min(z1, pts[i+1]);
        z2 = Math.max(z2, pts[i+1]);
      }
      const r = surveyRange + 4;
      if (x2 < centre.x-r || x1 > centre.x+r || z2 < centre.z-r || z1 > centre.z+r) continue;
      for (let x = cell(x1-1); x <= cell(x2+1); x++) for (let z = cell(z1-1); z <= cell(z2+1); z++) {
        const k = x + ',' + z;
        if (!buckets.has(k)) buckets.set(k, []);
        buckets.get(k).push(pts);
      }
    }
  }
  return (x,z) => buckets.get(cell(x) + ',' + cell(z))?.some(p => nearWall(p, x, z));
}

const tiles = new Map();
const keys = new Set(manifest.terrain.tiles);
function ground(x, z) {
  const key = Math.floor(x / TERRAIN_TILE_SIZE) + ',' + Math.floor(z / TERRAIN_TILE_SIZE);
  if (!keys.has(key)) return NaN;
  if (!tiles.has(key)) tiles.set(key, decodeBaseTile(load('chunks/height_' + key.replace(',', '_') + '.bin')));
  const { heights, cover, n, x0, z0, cell } = tiles.get(key);
  const col = (x-x0)/cell, row = (z-z0)/cell;
  const i = Math.floor(row)*n + Math.floor(col);
  if ([i,i+1,i+n,i+n+1].some(j => cover[j] === 3)) return NaN;
  const u = col % 1, v = row % 1;
  return (heights[i]*(1-u) + heights[i+1]*u)*(1-v) +
    (heights[i+n]*(1-u) + heights[i+n+1]*u)*v;
}

let verified = 0, centreClear = 0;
const o = manifest.origin;
for (const [i, site] of survey.entries()) {
  const centre = { x: (site.place.lon-o.lon)*o.kx, z: (o.lat-site.place.lat)*o.kz };
  const blocked = obstacles(centre);
  const sample = (x,z) => blocked(x,z) ? NaN : ground(x,z);
  if (Number.isFinite(sample(centre.x, centre.z))) centreClear++;
  const starts = Array.from({ length: 72 }, (_, j) => {
    const angle = j * Math.PI / 36;
    return { x: centre.x + Math.cos(angle)*110, z: centre.z + Math.sin(angle)*110 };
  });
  const path = approach(centre, starts, sample);
  if (!path) {
    console.warn('No static approach found', i, site.districts, required.has(JSON.stringify(site.place)) ? 'required' : 'unused');
    if (required.has(JSON.stringify(site.place))) process.exitCode = 1;
  } else verified++;
}
console.log({ surveyed: survey.length, eligible: sites.length, required: required.size, centreClear, verified });
