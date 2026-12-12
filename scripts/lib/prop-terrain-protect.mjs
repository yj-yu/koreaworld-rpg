// [BLDG-A] V49 terrain vertices under placed Seoul props that were slope-checked on the ground they stand on: the community props
//   (public/data/seoul-community-props.json, scripts/promote-local-assets.mjs, tests/promote-local-assets.mjs) and the tributary stream
//   stepping stones and lamps (public/data/seoul-streams.json keys s, l, tests/r18-streams.mjs):
//   every 10 m grid vertex whose quad touches the square of R m around a prop (R 6: the widest footprint the placement checks, a wall
//   prop 2 x 2.79 m deep; stream stones span 2.6 m each way). scripts/grade-road-terrain.mjs keeps these (never lowers them), because the
//   props were placed and checked for slope on that ground; lowering it tilted 75 community props (acdcb61b6) and 1 stream prop (4f567ecd7).
//   Returns world [x, z, ...].
import fs from 'node:fs';
import path from 'node:path';
export const PROP_R = 6, CELL = 10;
export function propTerrainVertices(root) {
  const man = JSON.parse(fs.readFileSync(path.join(root, 'public/chunks/manifest.json'), 'utf8')), O = man.origin;
  const read = f => JSON.parse(fs.readFileSync(path.join(root, 'public/data', f), 'utf8')), seen = new Set(), out = [];
  const lists = [];
  for (const s of read('seoul-community-props.json')) for (const [k, v] of Object.entries(s)) if (k !== 'c' && Array.isArray(v)) lists.push(v);
  for (const s of read('seoul-streams.json')) for (const k of ['s', 'l']) if (Array.isArray(s[k])) lists.push(s[k]);
  for (const v of lists) {
    for (const e of v) {
      if (!Array.isArray(e) || !Number.isFinite(e[0]) || !Number.isFinite(e[1])) continue;
      const x = (e[1] - O.lon) * O.kx, z = (O.lat - e[0]) * O.kz;
      for (let i = Math.floor((x - PROP_R) / CELL); i <= Math.ceil((x + PROP_R) / CELL); i++) for (let j = Math.floor((z - PROP_R) / CELL); j <= Math.ceil((z + PROP_R) / CELL); j++) {
        const key = i + ',' + j; if (seen.has(key)) continue; seen.add(key); out.push(i * CELL, j * CELL);
      }
    }
  }
  return out;
}
