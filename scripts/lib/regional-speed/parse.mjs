// Overpass responses of scripts/fetch-osm-maxspeed.mjs -> posted limits on driving roads, in game metres.
// A limit is kept when it is a plain number of km/h that a Korean sign can carry (LIMITS). Text values, walking pace
// figures on car parks (5, 10, 15), miles per hour and the 120 no Korean road has are left out, never rounded.
// Roads no car of the game drives are left out too (service ways, tracks, paths, roads under construction).
import { existsSync, readFileSync } from 'node:fs';
import { BOXES, boxFile } from './boxes.mjs';
import { kindOf } from './match.mjs';

export const LIMITS = Object.freeze([20, 30, 40, 50, 60, 70, 80, 90, 100, 110]);
const DRIVEN = new Set(['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'unclassified', 'residential', 'living_street',
  'motorway_link', 'trunk_link', 'primary_link', 'secondary_link', 'tertiary_link']);

// '50', '50 km/h', '50kph' -> 50; anything else -> 0
export function parseLimit(text) {
  const m = /^(\d{1,3})(?:\s*(?:km\/h|kmh|kph))?$/i.exec(String(text ?? '').trim()), v = m ? +m[1] : 0;
  return LIMITS.includes(v) ? v : 0;
}

// One way of a response -> { id, kmh, kind (match.mjs kindOf), pts: [x, z, ...] } or null. xz(lon, lat) projects to game metres.
export function parseWay(el, xz) {
  const t = el?.tags;
  if (el?.type !== 'way' || !t || !DRIVEN.has(t.highway) || !(el.geometry?.length >= 2)) return null;
  // an area mapped as a road (a square) has no direction of travel to match
  if (t.area === 'yes') return null;
  const kmh = parseLimit(t.maxspeed);
  if (!kmh) return null;
  const pts = [];
  for (const p of el.geometry) { if (!Number.isFinite(p?.lat) || !Number.isFinite(p?.lon)) return null; pts.push(...xz(p.lon, p.lat)); }
  return { id: el.id, kmh, kind: kindOf(t.highway), pts };
}

// All cached boxes. A way that crosses a box edge comes in both boxes and is kept once.
// Returns { ways, seen (elements read), boxes (files read), missing (file names), base (oldest OSM timestamp of the boxes) }
export function readWays(dir, xz) {
  const byId = new Map(), missing = [];
  let seen = 0, boxes = 0, base = '';
  for (const box of BOXES) {
    const file = new URL(boxFile(box), dir);
    if (!existsSync(file)) { missing.push(boxFile(box)); continue; }
    const j = JSON.parse(readFileSync(file, 'utf8')), at = j.osm3s?.timestamp_osm_base || '';
    if (!/ODbL/.test(j.osm3s?.copyright || '')) throw Error(boxFile(box) + ': no ODbL notice in the response');
    if (at && (!base || at < base)) base = at;
    boxes++;
    for (const el of j.elements) {
      seen++;
      if (byId.has(el.id)) continue;
      const w = parseWay(el, xz);
      if (w) byId.set(el.id, w);
    }
  }
  return { ways: [...byId.values()].sort((a, b) => a.id - b.id), seen, boxes, missing, base };
}
