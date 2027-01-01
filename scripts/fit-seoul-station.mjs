// Rebuild the two east approaches from the original or fitted tile.
// The 10 m samples are in game coordinates, not survey observations.
import assert from 'node:assert/strict';
import { readFileSync, renameSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { decodeTerrainTile } from '../src/chunk-format.js';

// [world Z, previous, fitted] in decimetres for Y. Only the X=-590 column.
// Interpolate toward the 30 m forecourt at the north and south edges.
// The two unlisted samples at 1290 and 1300 are already at 29.9 m.
const points = [[1270,315,303], [1280,315,300], [1310,315,300], [1320,327,300], [1330,322,307]];

// Local fit between the existing east landing and the station loop.
// Decimetres, not surveyed elevations. The last row of the landing drops
// onto terrain. Retain a small visible riser along all three doorways.
// Each point contributes to six terrain triangles. All six avoid road faces.
const forecourt = [
  [-540,1140,336,337],
  [-550,1150,327,330], [-540,1150,339,343], [-530,1150,354,355],
  [-550,1160,325,329], [-540,1160,338,340], [-530,1160,353,352], [-520,1160,369,367],
  [-550,1170,316,321], [-540,1170,335,334], [-530,1170,352,349], [-520,1170,367,364],
  [-550,1180,323,321], [-540,1180,336,334], [-530,1180,351,347],
  [-550,1190,325,321], [-540,1190,335,332], [-530,1190,346,345],
];

export function stationGrade(bytes, previous = false) {
  return grade(bytes, points.map(p => [-590, ...p]), previous);
}
export function forecourtGrade(bytes, previous = false) {
  return grade(bytes, forecourt, previous);
}

function grade(bytes, samples, previous) {
  const out = Buffer.from(new Uint8Array(bytes));
  const { tx, tz, cell, x0, z0, n, halo, version } = decodeTerrainTile(out);
  assert.deepEqual([tx, tz, cell, n, halo, version], [-1, 1, 10, 105, 2, 1]);
  // No halo copies or 100 m overview vertices use these interior samples.
  for (const [x, z, old, target] of samples) {
    const offset = 16 + 2 * ((x - x0) / cell + (z - z0) / cell * n);
    const current = out.readInt16LE(offset);
    assert.ok(current === old || current === target, 'review terrain change at ' + [x,z]);
    out.writeInt16LE(previous ? old : target, offset);
  }
  return out;
}

// Yonsei Severance on the other side of Seoul Station. Stone paving:
// https://commons.wikimedia.org/?curid=39965492. The 10 m boundary is
// approximate. Include the points just inside the facade, since the terrain
// blends neighbouring cover colours on both sides of each door.
export function severancePaving(bytes, previous = false) {
  const out = Buffer.from(new Uint8Array(bytes));
  const { tx, tz, cell, x0, z0, n, halo, version } = decodeTerrainTile(out);
  assert.deepEqual([tx, tz, cell, n, halo, version], [-1, 1, 10, 105, 2, 1]);
  for (const [x, z] of [[-420,1040], [-420,1050], [-420,1060], [-410,1050],
                        [-410,1060], [-410,1070], [-400,1060], [-400,1070]]) {
    const offset = 16 + 2*n*n + (x-x0)/cell + (z-z0)/cell*n;
    assert.ok(out[offset] === 2 || out[offset] === 0, 'review entrance cover at ' + x + ',' + z);
    out[offset] = previous ? 2 : 0;
  }
  return out;
}

const prior = [[7,41,-31,31,30], [-118,-106,36,210,26], [-15,-5,36,210,31]];
const coll = [
  // Only the center of the old east wall opens. Keep both wings closed.
  { pts: [[7,-31],[41,-31],[41,-7.24],[38.58,-7.24],[38.58,7.24],[41,7.24],[41,31],[7,31]], h: 30 },
  prior[1],
  [-15,-4.22,36,210,31], // put the near edge ahead of the diagonal mullions
];
const plat = [[38,39.45,2.15], [39.45,39.87,1.96], [39.87,40.29,1.77]].map(([x0,x1,h]) =>
  ({ pts: [[x0,-7.24],[x1,-7.24],[x1,7.24],[x0,7.24]], h }));

function fitMeta(text) {
  const [s, ...others] = JSON.parse(text).meta.filter(a => a.id === 'seoul-station');
  assert.ok(s && !others.length && !s.ry);
  assert.deepEqual([s.lat, s.lon], [37.555883, 126.971381]);
  if (s.plat) {
    assert.deepEqual(s.plat, plat);
    assert.deepEqual(s.coll, coll);
    return text;
  }
  assert.deepEqual(s.coll, prior);
  const marker = JSON.stringify(s);
  assert.ok(text.includes(marker), 'unexpected station metadata format');
  return text.replace(marker, JSON.stringify({ ...s, coll, plat }));
}

// Replacing a staging symlink must never write through to a different tree.
function replace(file, contents) {
  const tmp = new URL(file.href + '.' + process.pid + '.tmp');
  writeFileSync(tmp, contents, { flag: 'wx' });
  renameSync(tmp, file);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const tile = new URL('../public/chunks/height_-1_1.bin', import.meta.url);
  const meta = new URL('../public/data/landmarks-meta.json', import.meta.url);
  const source = readFileSync(tile), before = readFileSync(meta, 'utf8');
  const fitted = severancePaving(forecourtGrade(stationGrade(source))), next = fitMeta(before);
  if (process.argv.includes('--write')) {
    if (!fitted.equals(source)) replace(tile, fitted);
    if (next !== before) replace(meta, next);
  } else {
    assert.ok(fitted.equals(source) && next === before, 'run with --write to apply both entrance fits');
  }
}
