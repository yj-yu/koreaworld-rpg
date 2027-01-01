// Places whose walls and fences the game draws already: models of landmarks (stadiums, airports, fortresses, temples), the lanes of the old quarters and the
// towns of Jeju with stone walls, substations, ranches with pens, Jinju fortress, and the stretches of fortress wall among the registered heritage.
import { readFileSync, readdirSync } from 'node:fs';
import { JEJU_TOWNS } from '../../../../public/props/jeju-data.js';
import { GYEONGJU_HERO_QUARTERS, HERO_QUARTERS, QUARTERS } from '../../../../public/props/hanok-lanes.js';
import { FORTS } from '../../../../public/props/jinju-fortress.js';
import { sizeOf } from '../../../../public/countryside/substation/plan.js';
import { fromSegment, inside } from '../shapes.mjs';
import { O, xz } from '../../korea-cells.mjs';

const DATA = new URL('../../../../public/data/', import.meta.url);
const json = name => JSON.parse(readFileSync(new URL(name, DATA)));
const SQUARE = 500;
const FORT_ROOM = 25;     // metres round Jinju fortress
const STRETCH = 26;       // metres round a registered wall: they are up to 26 m long, public/heritage-kr/kinds/wall.js

const place = ([lat, lon]) => xz(lon, lat);

// Some forecourts have a mapped edge next to a garden or public art.
// Give them the same clearance as a round site, measured from that edge.
// The enclosing circle only selects the squares to search.
const CLEARANCE = 2;
function landmark(site) {
  const [x, z] = place([site.lat, site.lon]);
  if (!site.groundsByOutline) return [x, z, (site.exclusionRadius || 20) + CLEARANCE, 'landmark'];
  // Hand-built sites may store the same outline in world-axis metres
  // from the anchor. Match heroLandmarkExclusion, including its scale.
  const k = site.exclusionScale ?? 1;
  const ring = site.exclusionPoly?.map(place) ??
    site.exclusionOutline?.map(([u, v]) => [x + u * k, z + v * k]) ?? [];
  const radius = Math.max(...ring.map(([a, b]) => Math.hypot(a - x, b - z)));
  if (ring.length < 3 || !Number.isFinite(radius)) throw new Error('Invalid landmark outline: ' + site.id);
  return [x, z, radius + CLEARANCE, 'landmark', ring];
}

function beside(x, z, ring) {
  return inside(x, z, ring) ||
    ring.some((p, i) => fromSegment(x, z, p, ring[(i + 1) % ring.length]) < CLEARANCE);
}

function registeredWalls() {
  const { kinds, tile } = json('heritage-kr/index.json');
  const wall = kinds.indexOf('wall');
  return readdirSync(new URL('heritage-kr/', DATA)).filter(n => /^s_/.test(n)).flatMap(name => {
    const [gx, gz] = name.match(/-?\d+/g).map(Number);
    return json('heritage-kr/' + name).filter(row => row[0] === wall).map(row => [gx * tile + row[1], gz * tile + row[2], STRETCH, 'heritage wall']);
  });
}

/** The walls of Suwon Hwaseong, which can be walked on: circles round their points */
const walks = () => JSON.parse(readFileSync(new URL('../props-ext/wall-walks.json', DATA))).walls
  .flatMap(w => w.lines.flatMap(l => l.flatMap((x, i) => (i % 3 ? [] : [[x, l[i + 1], STRETCH, 'heritage wall']]))));

/** at(x, z, old, garden): reason for exclusion or null. old marks an old town or fortress wall. */
export function createElsewhere() {
  const quarters = [...QUARTERS, ...HERO_QUARTERS, ...GYEONGJU_HERO_QUARTERS, ...JEJU_TOWNS];
  const all = [
    ...json('world-static.json').heroLandmarks.map(landmark),
    ...quarters.map(([, lat, lon, r]) => [...place([lat, lon]), r, 'old quarter']),
    ...json('country/substations.json').sites.map(([x, z, , kv, type, bays, sides]) => [x, z, Math.hypot(...sizeOf(kv, type, bays, sides)) / 2 + 2, 'substation']),
    ...json('country/ranches.json').ranches.map(p => [p.x, p.z, p.r, 'ranch']),
  ];
  const squares = new Map();
  const put = (circle, old) => {
    const [x, z, r] = circle;
    for (let i = Math.floor((x - r) / SQUARE); i <= Math.floor((x + r) / SQUARE); i++) {
      for (let j = Math.floor((z - r) / SQUARE); j <= Math.floor((z + r) / SQUARE); j++) {
        const k = i + ',' + j;
        if (!squares.has(k)) squares.set(k, []);
        squares.get(k).push({ circle, old });
      }
    }
  };
  for (const c of all) put(c, false);
  for (const c of [...registeredWalls(), ...walks()]) put(c, true);
  const forts = FORTS.map(f => {
    const ring = f.ring.map(place);
    const middle = [0, 1].map(k => ring.reduce((s, p) => s + p[k], 0) / ring.length);
    return ring.map(p => p.map((v, k) => v + (v - middle[k]) * FORT_ROOM / Math.hypot(p[0] - middle[0], p[1] - middle[1])));
  });
  return (x, z, old = false, garden) => {
    for (const s of squares.get(Math.floor(x / SQUARE) + ',' + Math.floor(z / SQUARE)) || []) {
      const [a, b, r, why, ring] = s.circle;
      if (s.old && !old) continue;
      if (Math.hypot(a - x, b - z) < r) {
        if (!ring) return why;
        // A garden can wrap around the plaza. Keep its layout when
        // part lies outside, then check each seat, path and planting.
        if (beside(x, z, ring) && (!garden || garden.every(([u, v]) => beside(u, v, ring)))) return why;
      }
    }
    return forts.some(ring => inside(x, z, ring)) ? 'fortress' : null;
  };
}

/** The island: its walls are of black basalt */
export const onJeju = (x, z) => O.lat - z / O.kz < 33.62 && O.lon + x / O.kx < 127.1;
