#!/usr/bin/env node
/**
 * pick-park-passages.mjs: the lines of the 나들목 (passages under the riverside expressways into the Hangang parks) that road-structures.bin lacks.
 *
 * Reads transportation segments of Overture Maps (OpenStreetMap contributors, ODbL) near the river, as a list of { id, class, road_flags, p: [[lon, lat]] },
 * and writes data/hangang/park-passages.json: name, whole line in decimetres, first and last metre of its tunnel part. The names follow the
 * public list of Hangang park entrances of Seoul. scripts/add-park-passages.mjs builds them.
 * Usage: node scripts/pick-park-passages.mjs SEGMENTS.json
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), { hypot, round } = Math;
// name, start of the segment id, which of its tunnel parts, true: under the ramps too
const WANT = [['행주나들목', '70643585'], ['풍납나들목', '334e9dcd', 0, true], ['암사나들목', '320b2c62'], ['난지나들목', '53e0f6a3'], ['서울숲나들목', '5b286417'], ['성덕정나들목', '36d8db93'], ['수레나루나들목', 'ed162284'],
  ['한신아파트나들목', '76268ffa'], ['청구아파트나들목', '05b51c50'], ['자양나들목', 'd589f3db'], ['자양중앙나들목', '38675635'], ['낙천정나들목', '62c4054a'], ['망원서울함나들목', '0d3e56cb'], ['서래섬나들목', 'fbb052ff'],
  ['노들길나들목', '82a0a350', 1], ['여의도나들목', '09c18e34'], ['한남나들목', '12706f7c'], ['잠실나들목', '53a5084b'], ['잠실나루나들목', 'f22b542b'], ['신잠원나들목', '35f8c461'], ['잠원나들목', 'bb9c6c83'], ['신청담나들목', 'ec6ddb3e']];
// The map ends the passage of 여의도 at the kerb in front of a school: here it comes up on the mapped footway between the two roads instead (an estimate)
const BENT = { 여의도나들목: [[-3734, 4672.6], [-3708, 4696]] };
const { origin: O } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')), all = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const rows = WANT.map(([name, id, part = 0, ramps]) => {
  const s = all.find(q => q.id.startsWith(id)); if (!s) throw new Error(`${name}: no segment ${id}`);
  const p = s.p.map(([lon, lat]) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz]);
  let L = 0; for (let i = 1; i < p.length; i++) L += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
  const [a, b] = (s.road_flags.filter(f => f.values.includes('is_tunnel'))[part].between || [0, 1]).map(v => round(v * L * 10) / 10);
  const own = BENT[name]; if (own) { let k = 0; for (let i = 1; i < own.length; i++) k += hypot(own[i][0] - own[i - 1][0], own[i][1] - own[i - 1][1]); return { name, tunnel: [round(k * 10) / 10, round((k + hypot(p[0][0] - own.at(-1)[0], p[0][1] - own.at(-1)[1]) + b) * 10) / 10], line: [...own, ...p.slice(1)].flat().map(v => round(v * 10)), ramps }; }
  return { name, tunnel: [a, b], line: p.flat().map(v => round(v * 10)), ramps };
});
fs.writeFileSync(path.join(ROOT, 'data/hangang/park-passages.json'), `{"source":"Overture Maps Foundation transportation/segment, OpenStreetMap contributors (ODbL), scripts/pick-park-passages.mjs. line: x, z in decimetres, tunnel: metres along it","passages":[\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`);
console.log(`[park-passages] ${rows.length} lines`);
