// Rebuild the local National Route 18 crossing after the address-road bake.
// Source geometry © OpenStreetMap contributors, ODbL 1.0 (see data/roads/jindo-bridge.json).
import { readFileSync } from 'node:fs';
import { REGIONAL_ROUTED, RFLAG_ONEWAY, RFLAG_BRIDGE } from '../../src/chunk-base.js';
import { xz } from './korea-cells.mjs';

const input = JSON.parse(readFileSync(new URL('../../data/roads/jindo-bridge.json', import.meta.url)));
const index = [-4, 20], south = '-120,664', north = '-119,664';
const A = [-59622.2,332532.4], B = [-59110.3,331995.8], C = [-59188.7,332080.9];
const old = [
  [south, {c:1,fl:0,w10:82,pts:[...A,-59549.5,332448.8]}],
  [south, {c:1,fl:1,w10:82,pts:[-59549.5,332448.8,-59466.6,332361.7]}],
  [north, {c:3,fl:0,w10:108,pts:[-59263,332158.2,-59135.5,332026.4,...B]}],
];

function carriageways() {
  const points = new Map(input.nodes.map(([id,lon,lat]) =>
    [id, xz(lon,lat).map(v => Math.round(v*10)/10)]));
  const ways = input.ways.map(({id, nodes, tags}, i) => {
    const deck = i % 3 === 1;
    if (tags.highway !== 'trunk' || tags.ref !== '18' || tags.oneway !== 'yes' ||
        deck !== (tags.bridge === 'yes') || (deck && tags.layer !== '1') ||
        (i % 3 && nodes[0] !== input.ways[i-1].nodes.at(-1))) throw Error('Unexpected road ' + id);
    return nodes.map(n => points.get(n));
  });
  const [s,up,n,r,down,t] = ways;
  const check = (p,q,max) => {
    if (!(Math.hypot(p[0]-q[0],p[1]-q[1]) <= max)) throw Error('Approach exceeds alignment tolerance');
  };
  check(A,s[0],20); check(A,t.at(-1),28);
  check(B,n.at(-1),5); check(C,n[1],11);
  // Nearest point on the incoming mainland carriageway across the cut.
  const dx = r[1][0]-r[0][0], dz = r[1][1]-r[0][1];
  const u = Math.max(0,Math.min(1, ((B[0]-r[0][0])*dx+(B[1]-r[0][1])*dz)/(dx*dx+dz*dz)));
  check(B,[r[0][0]+u*dx,r[0][1]+u*dz],16);
  // Keep the game's single-centreline tips and the existing ramp junction.
  // Width is inherited from the island approach, not a surveyed OSM width.
  const road = (slot, pts, flags = 0) => [slot, {
    c:1, fl:REGIONAL_ROUTED | RFLAG_ONEWAY | flags, w10:82, pts:pts.flat()
  }];
  return [
    road(south,[A,...s]), road(north,up,RFLAG_BRIDGE),
    road(north,[n[0],C]), road(north,[C,...n.slice(2,-1),B]),
    road(north,[B,...r.slice(1)]), road(north,down,RFLAG_BRIDGE),
    road(south,[...t.slice(0,-1),A]),
  ];
}

export const jindo = { index, old, fresh:carriageways(), anchors:[['-120,665',A],['-119,663',B],[north,C]] };
