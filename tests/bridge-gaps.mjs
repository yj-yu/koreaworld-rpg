// Offline audit only. Preserve evidence for the detector even if future
// address packs reconnect Jindo. Never require the live map to stay broken.
import assert from 'node:assert/strict';
import { openEnds, facing, obstructed, audit } from '../scripts/audit-bridge-gaps.mjs';
import { RFLAG_BRIDGE } from '../src/chunk-decode.js';

const pack = (...roads) => new Map(roads.map((road,i) => [i,{roads:[road]}]));
const water = () => 13;
const south = { c:1, fl:RFLAG_BRIDGE, w10:82, pts:[-59549.5,332448.8,-59466.6,332361.7] };
const north = { c:3, fl:0, w10:108, pts:[-59263,332158.2,-59135.5,332026.4,-59110.3,331995.8] };
const open = openEnds(pack(south,north));
const [gap] = facing(open, water);
assert.equal(Math.round(gap.length*10), 2879);
assert.equal(facing(open, () => 0).length, 0, 'urban land is not a water crossing');
assert.equal(facing(open, () => 255).length, 0, 'unknown cover is not evidence');
assert.equal(facing(openEnds(pack({...south,fl:0},north)), water).length, 0, 'no deck identified');
assert.equal(facing(openEnds(pack(south,{...north,fl:RFLAG_BRIDGE})), water).length, 1, 'only one direction');
assert.equal(facing(openEnds(pack(south,{...north,pts:[-59263,332158.2,-59263,332100]})), water).length, 0, 'oblique approach');

const joined = { ...south, pts:[...south.pts.slice(-2), ...north.pts.slice(0,2)] };
assert.equal(facing(openEnds(pack(south,north,joined)), water).length, 0, 'shared vertices are not dead ends');
assert.equal(obstructed(gap,pack(south,north)), false);
assert.equal(obstructed(gap,pack(joined)), true, 'an unsplit crossing occupies the gap');

// Different macro tile owners, negative x, and built-up bridge pixels
// with water to either side. No array of all road packs is required.
const west = { ...south, pts:[-16200,50,-16100,50] };
const east = { ...north, pts:[-15900,50,-15800,50] };
const ends = [...openEnds(pack(west)),...openEnds(pack(east))];
assert.equal(facing(ends, (x,z) => z === 50 ? 0 : 13).length, 1);
assert.equal(facing(ends, (x,z) => z >= 50 ? 0 : 13).length, 0, 'water on a single side');

const result = audit(-4,20);
assert.equal(result.tiles, 1);
console.log('Jindo area, manual review only:', result.candidates);
