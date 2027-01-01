// The gardens and zoos of public/data/country/gardens.json, baked by scripts/bake-gardens.mjs from data/gardens. The file has the format of the retreats:
// a middle, and pieces of free ground round it, each with a role and a direction.
import { pieceFormat } from '../retreats/places.js';

/** What a piece of ground is for and its free radius in metres. The order is part of the file format */
export const ROLES = [
  { id: 'board', r: 1.6 },  // name, hours, admission
  { id: 'booth', r: 2.2 },  // where admission is paid
  { id: 'bed', r: 9 },      // one theme garden: the n-th name of place.themes
  { id: 'glass', r: 8.5 },  // a glasshouse: the n-th name of place.houses
  { id: 'pen', r: 13 },     // an enclosure: the n-th species of place.animals
];
export const { roleOf, encode, createPlaces } = pieceFormat(ROLES);

/** Half sizes of the ground that is planted, glazed or fenced, inside the free circle */
export const BED = [6.6, 4.4];
export const HOUSE = [6, 3.6];
// The mapped sites have their own fences and herds in public/zoos.
// Keep garden admission boards and booths there, but never place a second pen.
const mapped = new Set(['전주동물원', '우치동물원', '달성공원 동물원', '진양호동물원', '백두대간 호랑이숲']);
export const usesGardenPens = place => !mapped.has(place.name);

export const PEN = [9.4, 7];
