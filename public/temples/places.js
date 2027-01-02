// The temples of public/data/country/temples.json, baked by scripts/bake-temples.mjs from data/temples/temples.json (hours, orders of striking, sources) and the
// map of the game (free ground, ways). Every single spot and way is ESTIMATED; the pavilion of the bell is where a description and an outline of the map agree.
import { pieceFormat } from '../retreats/places.js';

/** What stands on free ground of a temple and its free radius in metres. The order is part of the file format */
export const ROLES = [
  { id: 'burner', r: 1 },     // incense burner before the hall, +z looks away from it
  { id: 'shoes', r: 1 },      // stepping stone at the way into the hall
  { id: 'spring', r: 1.6 },   // stone trough
  { id: 'board', r: .9 },     // hours and rules
  { id: 'brooms', r: .7 },    // rack with bamboo brooms, snow shovels in winter
  { id: 'jars', r: 2.4 },     // soy sauce and kimchi jars
  { id: 'kitchen', r: 2.8 },  // where the cabbages are salted at kimchi making
  { id: 'lanterns', r: 3.9 }, // a square of lanterns on wires between four poles
  { id: 'bench', r: 1.2 },    // wooden platform to sit on
  { id: 'sweep', r: 3 },      // nothing stands here: a stretch of yard that is swept
];
export const { roleOf, encode, createPlaces } = pieceFormat(ROLES);

/** A way of the file, tenths of a metre from the middle in pairs, as points [[x, z], ...] on the map */
export const wayOf = (temple, name) => {
  const flat = temple.ways[name];
  if (!flat) return null;
  const out = [];
  for (let i = 0; i < flat.length; i += 2) out.push([temple.x + flat[i] / 10, temple.z + flat[i + 1] / 10]);
  return out;
};
