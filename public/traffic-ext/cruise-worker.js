// Builds the large cruise ship off the main thread. Message 'far' = the outline for a distance, 'ship' = near hull, deck gear,
// moving arm, rooms and solids, 'fine' = the detailed hull and the small things of both sides (./cruise-details.js).
import { pack } from './coastal-ferry-cabin.js';
import { cruiseHull, doorPlugs, capsuleArm, deckGear } from './cruise-hull.js';
import { cruiseFine } from './cruise-details.js';
import { cruiseRooms, cruiseParts } from './cruise-rooms.js';

/** what the worker answers, as plain arrays */
export function assemble(what) {
  if (what === 'fine') { const q = cruiseFine(); return { hull: pack(q.G), sides: q.sides.map(pack) }; }
  const arm = capsuleArm(), D = { arm: pack(arm.A), capsule: pack(arm.C) };
  if (what === 'far') { D.far = pack(cruiseHull(1).G); return D; }
  const hull = cruiseHull(0), plugs = doorPlugs(), gear = deckGear(), R = cruiseRooms(), f = a => new Float32Array(a);
  Object.assign(D, { hull: pack(hull.G), hullGlass: f(hull.glass), capsuleGlass: f(arm.glass), plugs: { ...pack(plugs), group: plugs.group }, gear: pack(gear.G), rooms: {}, parts: cruiseParts(R, gear.parts) });
  for (const k in R) if (R[k].G) D.rooms[k] = { ...pack(R[k].G), glass: f(R[k].glass), seats: f(R[k].G.seats), crew: f(R[k].G.crew) };
  return D;
}
const buffers = (o, out = []) => { for (const v of Object.values(o)) if (ArrayBuffer.isView(v)) out.push(v.buffer); else if (v && typeof v === 'object' && (!Array.isArray(v) || typeof v[0]?.p === 'object')) buffers(v, out); return out; };
if (typeof WorkerGlobalScope !== 'undefined') onmessage = e => { const D = assemble(e.data); postMessage(D, buffers(D)); };
