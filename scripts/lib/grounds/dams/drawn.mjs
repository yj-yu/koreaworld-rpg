// What draws dams already: the works of public/waterworks (great dams, river weirs, barrages) with their spillways, and the check dams of countryside/hill.
import { readFileSync } from 'node:fs';
import { createAxis } from '../../../../public/waterworks/axis.js';
import { xz } from '../../korea-cells.mjs';

const DATA = new URL('../../../../public/data/waterworks/', import.meta.url);
const BESIDE = 90;  // metres from the crest of a work: the map and the work do not agree better
const AROUND = 170; // metres beyond its ends where its own spillway stands
const STEP = 15;

/** at(P): the id of the work that has these stations, or null */
export function createWorks() {
  const works = ['dams', 'weirs', 'barrages'].flatMap(file => JSON.parse(readFileSync(new URL(file + '.json', DATA))).works).map(work => {
    const axis = createAxis(work, (lat, lon) => xz(lon, lat));
    const n = Math.ceil(axis.L / STEP);
    return { id: work.id, middle: axis.mid, half: axis.L / 2, line: Array.from({ length: n + 1 }, (_, i) => axis.world(axis.L * i / n)) };
  });
  const near = (p, line, r) => line.some(q => Math.hypot(q[0] - p[0], q[1] - p[1]) < r);
  return P => {
    const middle = P[P.length >> 1];
    for (const { id, middle: m, half, line } of works) {
      if (Math.hypot(m[0] - middle[0], m[1] - middle[1]) < half + AROUND) return id;
      if (P.filter(p => near(p, line, BESIDE)).length > P.length * .3) return id;
    }
    return null;
  };
}

/** Names of the map for what is no dam of this group */
export const NOT_HERE = [
  [/사방댐/, 'check dam'],        // drawn by countryside/hill/check-dam.js, which seeks its own gullies
  [/남수문/, 'heritage'],         // the south water gate of Suwon Hwaseong, public/heritage-kr
  [/계곡|워터해저드/, 'no dam'],  // a valley, a water hazard of a golf course
];

/** The same by the first letters of the id, seen on the heights of the ground */
export const NO_DAM = {
  d066cd58: 'a spillway', // the channel beside the Sayeon dam, which the map calls by its name
  '3e784555': 'a spillway', // and the one beside the Daea dam
};
