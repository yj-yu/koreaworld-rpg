// signInfo is in world metres. Resolve only the named ground-floor rooms
// around the camera. A wider radius than the fronts keeps a move of one
// cell from changing the state of anything the player can approach.
import { gameNow } from '../lib/game-day.js';
import { emptied, emptiedTile } from '../lib/emptied-zones.js';

const STEP = 20, RANGE = 140;
const displayed = e => e?.waiting ? e.back : e;

function same(a, b) {
  if (!a) return !b.size;
  if (a.size !== b.size) return false;
  for (const [k, v] of b) if (a.get(k) !== v) return false;
  return true;
}

// The green and blue channels still hold all ten room kinds. A red value
// of -1-start is the ordinary schedule. For near shops the same 32 bits
// carry start and two bits per room (0 default, 1 shut, 2 open). The bias
// keeps the float finite and >=2, distinct from every unmodified colour.
// The shader reads a flat integer at the vertex, never an interpolated bit.
export function paintHours(rooms, before, after) {
  const bits = new Uint32Array(rooms.buffer, rooms.byteOffset, rooms.length);
  const walls = new Map();
  if (before) for (const slot of before.keys()) walls.set(slot >> 4, 0);
  for (const [slot, active] of after) {
    const wall = slot >> 4;
    walls.set(wall, (walls.get(wall) || 0) | (active ? 2 : 1) << ((slot & 15) * 2));
  }
  for (const [wall, value] of walls) {
    const a = wall * 12;
    const start = rooms[a] >= 2 ? bits[a] >> 20 & 1023 : -1 - rooms[a];
    if (start < 0 || start > 1015) continue;
    if (!value) rooms[a] = -1 - start;
    else bits[a] = 0x40000000 | (start << 20) | value;
    bits[a + 3] = bits[a + 6] = bits[a + 9] = bits[a];
  }
}

// Share the game's simulated day and opening times, including a shop's
// break, weekly day off and the end of the previous evening's service.
export function createShopClock() {
  let last = '', job, owner, frames = 0;
  let trades = new WeakMap();

  // Where everybody has moved out, the bays without a shop of the map are
  // shut as well. Such a wall has no first bay yet to count its bits from.
  function* shutEmptied({ position, normal, uv }, rooms, next) {
    const at = position.array, out = normal.array, IN = 3; // metres behind the wall, which can stand on the outline itself
    for (let i = 0; i + 11 < at.length; i += 12) {
      if (i % 3072 === 3060) yield;
      if (!emptied((at[i] + at[i + 3]) / 2 - out[i] * IN, (at[i + 2] + at[i + 5]) / 2 - out[i + 2] * IN)) continue;
      const first = Math.round(Math.min(uv.array[i / 12 * 8], uv.array[i / 12 * 8 + 2]));
      if (!rooms[i]) rooms[i] = rooms[i + 3] = rooms[i + 6] = rooms[i + 9] = -1 - first;
      for (let bay = 0; bay < 10; bay++) next.set(i / 12 * 16 + bay, false);
    }
  }

  function* scan(layers, relief, schedule, x, z, h, now) {
    for (const [key, e, geo, mesh, near, gone] of layers) {
      const data = geo.userData, lookup = mesh.userData.signInfo, ids = data.occupants;
      const next = new Map(), service = new Map(), tenants = new Map();
      for (let j = 0; near && j < ids.length; j += 2) {
        if (j && !(j % 96)) yield;
        const s = lookup[ids[j + 1]];
        if (s?.[7] !== 1 || Math.abs(s[0] - x) > RANGE || Math.abs(s[1] - z) > RANGE) continue;
        let fn = trades.get(s);
        if (fn === undefined) {
          fn = schedule(s);
          trades.set(s, fn);
        }
        if (!fn) continue;
        if (!service.has(s)) service.set(s, fn(h, now));
        next.set(ids[j], service.get(s));
        // The door and the window belong to the same ground-floor sign.
        tenants.set(ids[j], s);
        if (!(next.size & 7)) yield;
      }
      if (gone) yield* shutEmptied(geo.attributes, data.rooms, next);
      // Never publish the result of a retired sign layer, even if the new
      // tile has the same key. Geometry can be recycled between two frames.
      if (displayed(relief.tiles.get(key)) !== e || e.signMesh !== mesh ||
          e.group?.userData.shopGeo !== geo || data.occupants !== ids ||
          mesh.userData.signInfo !== lookup) continue;
      if (same(data.hours, next) && same(mesh.userData.serviceHours, service) && same(data.tenants, tenants)) continue;
      paintHours(data.rooms, data.hours, next);
      data.hours = next;
      data.tenants = tenants;
      mesh.userData.serviceHours = service;
      relief.updateRooms(e.group, geo);
      relief.hoursRevision = (relief.hoursRevision || 0) + 1;
      yield;
    }
  }

  return function tick(g, budget = .45) {
    const relief = g?.streamer?.relief, p = g?.camera?.position, api = g?.interact;
    if (!relief?.updateRooms || !api?.shopSchedule || !api.metroHour || !p) return;
    if (owner !== api) {
      owner = api; job = null; last = ''; frames = 12; trades = new WeakMap();
    }
    // Finish the current pass before starting a new one. Fast travel or
    // a clock skipping ahead must not starve the last tile in a dense street.
    if (++frames >= 12 && !job) {
      frames = 0;
      const x = Math.round(p.x / STEP) * STEP, z = Math.round(p.z / STEP) * STEP;
      const h = api.metroHour(), now = gameNow(), day = Math.floor((now + 9 * 36e5) / 864e5);
      const parts = [x, z, day, g.weekday, Math.floor(h * 60)], layers = [];
      for (const [key, tile] of relief.tiles) {
        const e = displayed(tile), geo = e?.group?.userData.shopGeo, mesh = e?.signMesh;
        if (!geo?.userData.occupants?.length || !mesh?.userData.signInfo) continue;
        const near = !(Math.abs(x - tile.tx * 500 - 250) > 300 + RANGE ||
            Math.abs(z - tile.tz * 500 - 250) > 300 + RANGE);
        // Restore the original tint if a loaded block is left in the distance.
        if (!near && !geo.userData.hours?.size) continue;
        parts.push(geo.id, mesh.id);
        layers.push([key, e, geo, mesh, near, near && emptiedTile(tile.tx, tile.tz)]);
      }
      const k = parts.join();
      if (last !== k) {
        last = k;
        job = scan(layers, relief, api.shopSchedule, x, z, h, now);
      }
    }
    if (!job) return;
    const start = performance.now();
    do {
      if (job.next().done) { job = null; break; }
    } while (performance.now() - start < budget);
  };
}
