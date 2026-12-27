// Friends in the same shop (online/place.js): their dish stands on the table in front of them, and a seat taken by two players
// in the same moment goes to one of them. One mesh per friend with something on the table, nothing without friends.
import { friends } from '../online/place.js';

/** dishes(): names in the order every device has them, the numbers of pack({ dish }) count from 1.  yield(): the player gives their seat back */
export function createFriendsTable({ room, dishes, seat, giveUp }) {
  const plates = new Map(); let t = 0;
  const drop = (id, p) => { p.tray?.dispose(); plates.delete(id); };
  return {
    update(dt) {
      if ((t += dt) < .2) return; t = 0; const list = friends();
      if (!list.length && !plates.size) return;
      for (const [id, p] of plates) if (!list.some(f => f.id === id && f.sit && f.dish === p.dish && Math.hypot(f.x - p.x, f.z - p.z) < .3)) drop(id, p);
      const mine = seat();
      for (const f of list) {
        if (!f.sit) continue;
        if (mine && f.first && Math.hypot(f.x - mine.x, f.z - mine.z) < .3) giveUp();
        if (!f.dish || plates.has(f.id) || !room.trays) continue;
        const s = room.seats.find(([x, z]) => Math.hypot(x - f.x, z - f.z) < .3), name = dishes()[f.dish - 1]; if (!s || !name) continue;
        const tray = room.trays(1, name); tray.place([{ x: s[0], z: s[1], yaw: s[2] }]);
        plates.set(f.id, { dish: f.dish, x: s[0], z: s[1], tray });
      }
    },
    get count() { return plates.size; },
    dispose() { for (const [id, p] of plates) drop(id, p); },
  };
}
