// What a surveyed rest area hands to the rest of the game in scene.userData.restLots, like the estimated lots of rest-areas.js: a frame
// and the front of its hall for the people (npc/npc-places.js), chargers (lib/ev-charge.js), lanes and free bays for the
// visiting traffic (traffic-ext/rest-net.js).
import { ALONG, BIG, EV, FRONT, HALL, localOf, lotId, middleOf } from './frame.js';

export function lotOf(s, free, ok) {
  const [cx, cz] = middleOf(s), [cu, cn] = localOf(s, cx, cz), hall = s.buildings.find(b => b.kind === FRONT || b.kind === HALL), row = s.runs.find(r => r.kind === EV);
  const lot = { id: lotId(s), survey: true, small: s.kind === 2, name: s.name, ox: s.x, oz: s.z, ux: s.ux, uz: s.uz, nx: -s.uz, nz: s.ux, hw: s.hw, nA: Math.max(s.hw + 6, cn - 15), lu0: cu - 30, lu1: cu + 30, bus: [], car: [], ok, cx, cz,
    ev: s.ev, evAt: row ? [row.x + row.dx * 1.25 * (row.n - 1), row.z + row.dz * 1.25 * (row.n - 1), row.n] : null,
    net: { paths: s.paths, bays: free.filter(b => b.kind !== EV).map(b => ({ ...b, big: b.kind === BIG, along: b.kind === ALONG })) } };
  if (hall) { const [u, n] = localOf(s, hall.x, hall.z); lot.fu = u; lot.fn = n - hall.hn - 2; lot.fw = Math.min(60, Math.max(12, hall.hu * 2)); lot.lu0 = u - 30; lot.lu1 = u + 30; lot.nA = lot.fn - 36; }
  return lot;
}
