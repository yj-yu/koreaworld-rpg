import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tileOf } from '../../public/grounds/format.js';
import { NOTE } from '../../public/grounds/points/format.js';
import * as theme from '../../public/grounds/points/theme.js';
import { dockDirectory } from '../../public/phone/regional-docks.js';
import { O } from '../../scripts/lib/korea-cells.mjs';
import { bicycles } from '../../scripts/regional-amenities/cycle-access.mjs';
import { groundAt } from '../../scripts/lib/korea-landcover.mjs';
import { readGrounds } from '../../scripts/lib/grounds/source.mjs';
import { createSquares } from '../../scripts/lib/grounds/standing/squares.mjs';
import { buildSite } from './countryside.mjs';
import { withSolids } from './grounds-shapes.mjs';

// Validate the decoded, quantized positions, including sites on opposite sides
// of a tile boundary. A bike in parking is never proof of a rental dock.
export function checkRegionalRacks(all, env) {
  const docks = dockDirectory(JSON.parse(readFileSync(new URL('../../public/data/regional-docks.json', import.meta.url))));
  const spaces = new Set(bicycles(O).filter(s => !s.rental).map(s => Math.round(s.x * 10) + ',' + Math.round(s.z * 10)));
  const isNew = p => p.notes & (NOTE.rental | NOTE.parking);
  const key = p => tileOf(p.x) + ',' + tileOf(p.z);
  const existing = new Set(all.filter(s => !isNew(s)).map(key));
  const racks = all.filter(isNew);
  // Invert the bake's query: each later source outline must have a clear
  // margin, even when the rack and the surveyed site belong to different tiles.
  const grid = createSquares();
  for (const p of racks) grid.put(p, p.x, p.z, p.x, p.z);
  for (const group of ['campuses', 'farms', 'orchards']) {
    for (const { points, id } of readGrounds(group).items) {
      const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
      const [l, t, r, b] = [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
      for (const p of grid.near((l + r) / 2, (t + b) / 2, 8 + Math.max(r - l, b - t) / 2)) {
        assert(Math.max(l - p.x, p.x - r, t - p.z, p.z - b) > 8, `${p.k} overlaps ${group} ${id}`);
      }
    }
  }
  const totals = new Map(), near = [];
  const model = withSolids(theme);
  let rentals = 0;
  for (const p of racks) {
    const rental = !!(p.notes & NOTE.rental);
    assert.equal(p.kind, 'rack');
    assert.equal(p.notes, NOTE.size | (rental ? NOTE.rental : NOTE.parking));
    assert(existing.has(key(p)), 'no new tile');
    totals.set(key(p), 1 + (totals.get(key(p)) || 0));
    assert(groundAt(p.x, p.z).every(c => c !== 13 && c !== 255));
    const d = s => Math.hypot(s.x - p.x, s.z - p.z);
    if (rental) assert(docks(p)[0]?.[0] <= 5.08, p.k);
    else assert(spaces.has(Math.round(p.x * 10) + ',' + Math.round(p.z * 10)), p.k);
    // Three simultaneously visible racks would form a triangle of neighbours.
    const radius = 2 * (theme.R + p.r);
    const neighbours = near.filter(s => d(s) <= radius);
    for (const a of neighbours) {
      assert(d(a) > 30);
      assert(!neighbours.some(b => a !== b && Math.hypot(a.x - b.x, a.z - b.z) <= radius));
    }
    near.push(p);
    const { tris: [far, close] } = buildSite(model, p, env);
    assert(far > 0 && far <= 120 && close <= 165, p.k);
    if (rental) {
      assert(far > 108 && close > 152, 'terminal and bicycle present');
      rentals++;
    } else assert(far <= 108 && close <= 152, 'parking only');
  }
  assert(Math.max(...totals.values()) <= 24);
  assert(rentals >= 250 && racks.length - rentals >= 850 && totals.size >= 150);
  console.log(`[OK] ${rentals} dock markers and ${racks.length - rentals} parking racks on ${totals.size} existing tiles`);
}
