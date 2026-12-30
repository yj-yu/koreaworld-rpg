// Verify the quest targets against the game map without loading those tiles in the quest.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { WATER_SITES } from '../public/grounds/dams/water-sites.js';
import { CELL, packOf, slotRange, slotRoads } from '../public/structs/footways/slot.js';
import { createAxis } from '../public/waterworks/axis.js';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { onBuilding, onRail } from '../scripts/lib/grounds/clear.mjs';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const { works } = JSON.parse(read('data/waterworks/dams.json'));

function walkableEdge(x, z) {
  const tx = Math.floor(x / CELL), tz = Math.floor(z / CELL);
  const raw = inflateRawSync(read('korea/r_' + packOf(tx, tz) + '.bin'));
  const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const roads = slotRoads(view, ...slotRange(view, tx, tz), tx, tz);
  for (const { c, flags, w, P } of roads) {
    if (flags || c < 2 || c > 6) continue;
    for (let i = 1; i < P.length; i++) {
      const [a, b] = P[i - 1], [u, v] = P[i];
      const length = Math.hypot(u - a, v - b);
      if (length < 10) continue;
      const dx = (u - a) / length, dz = (v - b) / length;
      const along = (x - a) * dx + (z - b) * dz;
      const across = (z - b) * dx - (x - a) * dz;
      // At the edge to within decimetre rounding, with room to approach on foot.
      if (along < 5 || length - along < 5 || Math.abs(Math.abs(across) - w / 2) > .1) continue;
      return [-5, 0, 5].every(t => !onBuilding(x + t * dx, z + t * dz, 1) && !onRail(x + t * dx, z + t * dz));
    }
  }
  return false;
}

assert.deepEqual(WATER_SITES.map(site => site.id), ['andong', 'imha', 'hapcheon', 'miryang']);
for (const { id, name, en, x, z } of WATER_SITES) {
  const dam = works.find(work => work.id === id);
  assert.equal(dam?.name, name);
  assert.match(en, /^[A-Za-z ]+ Dam$/);
  const axis = createAxis(dam, (lat, lon) => xz(lon, lat));
  const { s, d } = axis.find(x, z);
  const beyond = Math.max(-s, s - axis.L);
  assert.ok(beyond > 25 && Math.hypot(beyond, d) < 120, id + ' on shore near one end of the dam');
  assert.ok(walkableEdge(x, z), id + ' on an unobstructed road edge');
}
