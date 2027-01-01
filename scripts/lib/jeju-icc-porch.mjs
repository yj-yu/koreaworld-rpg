// ICC Jeju's building has ry=1.01, but its east entrance faces the street
// axis. These are anchor-relative world metres, shared with the Blender mesh.
import { readFileSync, writeFileSync } from 'node:fs';

export const porch = {
  landing: 3.75, start: 61.95, grade: .028,
  // The oblique paving edge meets the game's sloping forecourt. A single
  // flat cross-section along the ramp avoids a sideways tilt at the doors.
  edge: [[65.88,-51], [66.03,-50.84], [68.25,-47.57], [71.46,-45], [72.59,-44]],
  canopy: [[52,-50.5],[73.5,-51],[73.5,-44.6],[54.5,-43.8]],
  columns: [[72.5,-50], [72.5,-45.6], [63.5,-50.2], [63.5,-45.2]],
};

const id = 'civic-jeju-icc';
export function iccWalk(site) {
  if (site.id !== id || site.ry !== 1.01 || site.yOff !== -1.5 || ![8,15].includes(site.coll.length))
    throw Error('Review ICC Jeju entrance placement');
  const {landing, start, grade, edge, columns} = porch;
  // Preserve the hall, tower, podium, annex and garden. Only the last
  // footprint (a solid 3.75 m high obstruction) was the old entrance.
  const coll = site.coll.slice(0,7);
  coll.push(
    [47.94,54.96,-51.05,-43.95,8.2,0],
    [54.72,edge[0][0]-.48,-51,-50.76,4.98,0],
    [54.72,edge.at(-1)[0]-.48,-44.24,-44,4.98,0],
  );
  const round = v => +v.toFixed(3);
  for (const [x,z] of columns) coll.push([round(x-.28),round(x+.28),round(z-.28),round(z+.28),8.1,0]);
  coll.push({pts:porch.canopy, low:8.1, h:8.8, ry:0});
  // platformAt uses [height, dz, offsetZ, dx, offsetX].
  const plat = [
    { pts: [[54.72,-51],[start,-51],[start,-44],[54.72,-44]], slope: [landing,0,0] },
    { pts: [[start,-51],...edge,[start,-44]], slope: [landing,0,0,-grade,-start] },
  ];
  return { ...site, coll, plat, walkSlope: true, viewColl: [7,10,11,12,13,14] };
}

export function writeIccWalk(table = new URL('../../public/data/landmarks-meta.json', import.meta.url)) {
  const text = readFileSync(table, 'utf8');
  const sites = JSON.parse(text).meta.filter(s => s.id === id);
  if (sites.length !== 1) throw Error('Expected one ICC Jeju');
  const before = JSON.stringify(sites[0]), after = JSON.stringify(iccWalk(sites[0]));
  if (!text.includes(before)) throw Error('Review landmark table format');
  if (before !== after) writeFileSync(table, text.replace(before,after));
}
