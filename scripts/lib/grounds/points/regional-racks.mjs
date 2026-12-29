// Offline scenery for the public bicycle register. Source 15017318 marks parking only.
// The rental subset of 15017319 must also be available in the game's bike app.
// Locations come from the registers. Rack dimensions, placement beside the road,
// paint, dock post and the number of parked bikes are illustrative.
import { readFileSync } from 'node:fs';
import { tileOf } from '../../../../public/grounds/format.js';
import { NOTE } from '../../../../public/grounds/points/format.js';
import { hash } from '../../../../public/nature/kit.js';
import { inSeoulRange } from '../../../regional-amenities/bake-docks.mjs';
import { bicycles } from '../../../regional-amenities/cycle-access.mjs';
import { roadsRound } from '../../country/ground.mjs';
import { O } from '../../korea-cells.mjs';
import { groundAt } from '../../korea-landcover.mjs';
import { readGrounds } from '../source.mjs';
import { createSquares } from '../standing/squares.mjs';

const tile = (x, z) => tileOf(x) + ',' + tileOf(z);
const round = x => Math.round(x * 10) / 10;
const radius = 1.5; // covers corners of a 1.5 x 2 m rack, including rounding
const near = (grid, x, z, reach) => [...grid.near(x, z, reach)].filter(p => Math.hypot(x - p.x, z - p.z) <= reach);

function registeredSites() {
  const { points } = JSON.parse(readFileSync(new URL('../../../../public/data/regional-docks.json', import.meta.url)));
  const sites = [];
  for (let i = 0; i < points.length; i += 3) sites.push({ x: points[i], z: points[i + 1], rental: true });
  for (const p of bicycles(O)) if (!p.rental && !inSeoulRange(p, 2000)) sites.push(p);
  return sites;
}

// These bakes read points as obstacles. Reserve their survey envelopes here,
// before deciding where a supplemental rack can go. Do not depend on output
// tiles of a later bake. The campus raster extends 4 m past its outline, plus
// up to 2 m of cell rounding and the 1.75 m occupied disc around a rack.
function reservedGround() {
  const grid = createSquares();
  for (const group of ['campuses', 'farms', 'orchards']) {
    for (const { points } of readGrounds(group).items) {
      const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
      const box = [Math.min(...xs) - 8, Math.min(...zs) - 8, Math.max(...xs) + 8, Math.max(...zs) + 8];
      grid.put(box, ...box);
    }
  }
  return (x, z) => {
    for (const [l, t, r, b] of grid.near(x, z, 0)) if (x >= l && x <= r && z >= t && z <= b) return true;
    return false;
  };
}

function placement(p, room, reserved) {
  let road;
  for (const q of roadsRound(p.x, p.z, 40)) {
    if (q.bridge || q.c < 1 || q.c > 9 || q.ax === q.bx && q.az === q.bz) continue;
    if (!road || q.d < road.d) road = q;
  }
  if (!road) return;
  const yaw = Math.atan2(road.az - road.bz, road.bx - road.ax);
  // A reported coordinate may be at the kerb. Keep parking at the source and
  // accept a short adjustment for a rental only, inside its 30 m return zone.
  const fits = (a, b) => {
    const x = round(a), z = round(b);
    return tile(x, z) === tile(p.x, p.z) && !reserved(x, z) && !room.taken(x, z)
      && !groundAt(x, z).some(c => c === 13 || c === 255) && room.free(x, z, radius);
  };
  const at = p.rental ? room.settle(p.x, p.z, fits, 5) : fits(p.x, p.z) && [p.x, p.z];
  if (!at) return;
  const [x, z] = at.map(round);
  return { x, z, yaw, kind: 'rack', wide: 1.5, deep: 2, high: p.rental ? 1.3 : .8,
    notes: NOTE.size | (p.rental ? NOTE.rental : NOTE.parking), look: Math.floor(hash(Math.round(x), Math.round(z), 84) * 64) };
}

export function regionalRacks(things, room) {
  const reserved = reservedGround();
  const remaining = new Map(), existing = createSquares(), added = createSquares();
  for (const t of things) {
    remaining.set(tile(t.x, t.z), 24);
    if (t.kind === 'rack') existing.put(t, t.x, t.z, t.x, t.z);
  }
  const sites = registeredSites(), racks = [], lost = {};
  for (const [i, p] of sites.entries()) {
    const k = tile(p.x, p.z);
    const mapped = p.rental ? 'regional_rental' : 'regional_parking';
    function skip(reason) {
      const count = lost[reason] ||= {};
      count[mapped] = (count[mapped] || 0) + 1;
    }
    if (!remaining.get(k)) { skip('no existing tile or tile full'); continue; }
    if (near(existing, p.x, p.z, 36).length) { skip('near another rack'); continue; }
    const rack = placement(p, room, reserved);
    if (!rack) { skip('no safe roadside space'); continue; }
    const { x, z } = rack;
    // A 130 m view can contain at most two extra racks: the last of three
    // in that view would see both earlier ones within twice the range.
    if (near(added, x, z, 266).length >= 2) { skip('local rack budget'); continue; }
    room.put(x, z, radius);
    remaining.set(k, remaining.get(k) - 1);
    existing.put(rack, x, z, x, z);
    added.put(rack, x, z, x, z);
    racks.push({ ...rack, mapped, id: 'regional-bike-' + i });
  }
  return { racks, lost, mapped: sites.length };
}
