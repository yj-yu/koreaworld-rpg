// Places whose roads were fitted by hand, or where a model stands beside the road as it is drawn. Nothing moves there.
import { readFileSync } from 'node:fs';
import '../world-static.mjs';
import { SEOUL_HERO_LANDMARKS, heroExclusionIndex, heroLandmarkExclusion } from '../../../src/districts.js';
import { decodeRounds } from '../../../public/structs/roundabouts/codec.js';

const BESIDE = 25;  // metres round a modelled place
const ARMS = 70;    // metres of the arms outside a roundabout (scripts/lib/roundabouts/approaches.mjs)
// [x, z, metres]: Yuseong and Gwangan (surveyed-junctions.mjs), Hwahongmun, the middle of Sejong with its fitted ground
// (bake-sejong-grade.py), Dallaenae-ro in Pangyo (patch-pangyo3-roads.mjs), and the eleven approaches joined to surveyed roundabouts
// (roundabouts/approaches.mjs).
const BY_HAND = [[31000, 133300, 700], [196770, 261650, 300], [3490, 30940, 120], [30500, 118850, 620], [28600, 119220, 700], [9600, 17120, 500],
  [7020, 253206, 700], [206440, 174010, 700], [46010, 162440, 400], [-7445, 192774, 300], [-9835, 222039, 650], [-30252, 182311, 425], [-23196, 236341, 395],
  [-24582, 91063, 450], [843, 251018, 535], [67648, 277751, 465], [130308, 8598, 520]];

export function heldPlaces(origin) {
  const own = SEOUL_HERO_LANDMARKS.filter(l => l.kr).map(l => heroLandmarkExclusion(l, lon => (lon - origin.lon) * origin.kx, lat => (origin.lat - lat) * origin.kz));
  const models = heroExclusionIndex(own, BESIDE);
  const rounds = decodeRounds(readFileSync(new URL('../../../public/data/regional-roundabouts.bin', import.meta.url))).map(r => [r.x, r.z, r.outer + ARMS]);
  const circles = new Map(), put = c => { for (let i = Math.floor((c[0] - c[2]) / 500); i <= Math.floor((c[0] + c[2]) / 500); i++) for (let j = Math.floor((c[1] - c[2]) / 500); j <= Math.floor((c[1] + c[2]) / 500); j++) { const k = i + ',' + j; (circles.get(k) || circles.set(k, []).get(k)).push(c); } };
  [...rounds, ...BY_HAND].forEach(put);
  return {
    held: (x, z) => (circles.get(Math.floor(x / 500) + ',' + Math.floor(z / 500)) || []).some(([a, b, r]) => Math.hypot(a - x, b - z) < r) || models(x, z, BESIDE),
    ground: (x, z) => models(x, z, 0),
  };
}
