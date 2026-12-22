// Streets, service roads and paths beside fitted Seoul buildings.
// Source geometry from OpenStreetMap contributors (ODbL). Keep the junctions
// with public streets. Inside the lots, widths and turns are estimates.
// After --write, refresh the playground input fingerprint with
// node scripts/build-playgrounds.mjs. It includes road points and widths.
import assert from 'node:assert/strict';
import { isDeepStrictEqual } from 'node:util';
import { editSeoulRoads } from './lib/edit-seoul-roads.mjs';

const write = process.argv.includes('--write');
assert.ok(write !== process.argv.includes('--check'), 'Use --write or --check');
const { tile, save } = editSeoulRoads();

// A tile can be regenerated or edited independently. Only replace the known
// source path, never another way that happens to occupy its old slot.
function fit(tx, tz, i, c, before, after, width = c === 7 ? 2.6 : 5.2,
    originalWidth = c === 7 ? 2.6 : 5.2) {
  const road = tile(tx, tz).roads[i];
  const here = [tx, tz, i].join('/');
  assert.equal(road.c, c, here);
  assert.equal(road.flags, 0, here);
  const points = Array.from(road.pts, n => Math.round(n * 10) / 10);
  if (isDeepStrictEqual(points, after)) {
    assert.equal(road.w, width, here);
    return;
  }
  assert.deepEqual(points, before, here);
  assert.equal(road.w, originalWidth, here);
  road.pts = Float32Array.from(after);
  road.w = width;
}

// SBS, OSM 254760686. Pass west of both the round studio end and the
// neighbouring wall, without the short right-angled jog through the lobby.
fit(-19, 8, 5, 5, [
  -9245.7,4189.4, -9244.9,4176.5, -9242.4,4165.7, -9236.2,4166.5,
  -9235.1,4158.7, -9227.2,4107.5, -9225,4093.7, -9222.1,4077.5,
], [
  -9245.7,4189.4, -9244.9,4176.5, -9242.4,4165.7, -9240.9,4160.5,
  -9238.9,4154.3, -9236.7,4147.5, -9234.7,4139.5, -9232.9,4129.2,
  -9228.3,4103, -9225.4,4091, -9222.1,4077.5,
]);

// Trapalace D, OSM 255867474 and 920591348. The final walk to the
// building begins just outside the corner of the retail floor.
const arrival = [-9394.9,4531.5];
const drive = [-9380.8,4562.7, -9382.6,4555.8, -9384,4548.7,
  -9387.1,4539.6, -9389.5,4536, -9390.8,4534.6];
fit(-19, 9, 42, 5, [...drive, -9393.2,4532, -9399.7,4529.9],
  [...drive, -9392.7,4532.8, ...arrival]);
fit(-19, 9, 43, 7, [-9399.7,4529.9, -9402.1,4528.8],
  [...arrival, -9397.8,4530]);

// Galleria Palace C, OSM 1417693979. A single car fits between the
// east corner and the separate one-way service road (714738011).
const exit = [10293.7,6228.3, 10292.9,6233.6, 10291.7,6241.9, 10290.3,6255.7];
fit(20, 12, 54, 5, [
  10269.2,6136.5, 10272.9,6166.9, 10288.1,6166.5, 10296.4,6173.5, ...exit,
], [
  10269.2,6136.5, 10272,6159.6, 10272.6,6162.2, 10274,6164.3,
  10276.3,6165.7, 10279.2,6166.1, 10283,6166.3, 10288.1,6167.2,
  10293,6169.1, 10296.4,6172.4, 10298.8,6176.6, 10300.7,6183.4,
  10301.5,6190.5, 10301.6,6194.9, 10301.5,6197.6, 10300.5,6202.6,
  10296,6217.1, ...exit,
], 3.2);

// Gangnam Clock Tower. Move the shared footway end half a metre away
// from the wall. The opposite end is a four-way junction.
const corner = [4391.4,7527.3];
const footway = [4387.7,7528.4, 4385.9,7529.8, 4384.4,7531.4, 4383,7536.1];
fit(8, 15, 111, 4, [4391.2,7526.8, 4423.2,7514.4], [...corner, 4423.2,7514.4]);
fit(8, 15, 112, 7, [4391.2,7526.8, ...footway], [...corner, ...footway]);

// Sejong-daero 7-gil, OSM 176728951. The single 126 m chord from the
// cross path to the fork cut two office fronts. Keep both junctions
// and the cross path fixed. Estimate two lanes here, between the wider
// northern section and the 6.5 m approach at the fork. Take the parallel
// path around the bend on the east side of the carriageway.
const north = [-503,568.4, -478.2,606.7, -471.8,616.4];
const fork = [-403.2,721.8];
fit(-1, 1, 111, 3, [...north, ...fork], [
  ...north, -466.7,623.8, -459.5,632.3, -450.3,641.8, -442.9,650.1,
  -437.4,657.2, -431.8,665.5, -423.8,678.2, -417.1,689.3, -412,698,
  -408.5,705.3, -405.9,713.2, -404.6,718.2, ...fork,
], 8, 10);
const trail = [-500.2,560.5, -471.3,604.1, -463.2,616.8];
const plaza = [-393.5,719.6, -380,724.8, -367.9,727.7,
  -365.4,746, -363.8,748.2, -358.4,751.5];
fit(-1, 1, 1, 7, [...trail, -406.2,704.1, ...plaza], [
  ...trail, -454.5,629, -445.2,638.5, -437.8,646.8, -432.3,654,
  -426.8,662.3, -418.7,674.9, -412,686, -407,694.7, -403.5,702,
  -400.6,709.6, ...plaza,
]);
save(write);
