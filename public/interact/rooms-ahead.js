// The room behind the door the player stands at is made ahead of time, a few milliseconds a frame, and is the one that is walked into.
// Before, every new kind of shop on the way was built once for practice and thrown away (0.1 to 0.4 s in which the street stood still),
// and the door built its room all over again.
import { advance } from './room-kit.js';

export const SLICE = 3;     // ms a frame while the player is still in the street
export const HURRY = 9;     // ms a frame once the hand is on the door
export const LINGER = .7;   // s about the same spot in front of a door before its room is begun: whoever walks past costs nothing
export const SPOT = 1.2;    // m
export const FORGET = 6;    // s away from the door until the room is given back

const HOURS = .25;          // light through the window: a room made at most a quarter of a game hour ago looks the same
const nextFrame = () => new Promise(done => {
  const ask = globalThis.requestAnimationFrame, id = ask?.(() => { clearTimeout(t); done(); });
  const t = setTimeout(() => { globalThis.cancelAnimationFrame?.(id); done(); }, 100);   // a hidden page draws no frames
});

// The street finds the shop in front of the player anew several times a second, so its place and name tell it.
const door = (a, b) => a === b || !!a && !!b && a.sk === b.sk && a.name === b.name && a.x === b.x && a.z === b.z;
// What one room is made from. Anything else in the wish means another room.
const same = (a, b) => door(a.shop, b.shop) && a.kind === b.kind && a.low === b.low && a.real === b.real && a.pick === b.pick && a.menu === b.menu &&
  JSON.stringify(a.board) === JSON.stringify(b.board) && Math.abs(a.hour - b.hour) <= HOURS;

// make(wish): the room, its slow part left to room.steps. order(room): steps that order its shaders, once it is made.
// The street has at most one room in hand.
export function createRoomsAhead({ make, order, frame = nextFrame }) {
  let held = null, at = null, since = 0, away = 0, x = 0, z = 0;
  const drop = () => { const room = held?.room; held = null; at = null; since = away = 0; room?.dispose(); };
  const work = ms => { if (held.done) return; try { held.done = !held.room.steps || advance(held.room.steps, ms); } catch (e) { drop(); throw e; } };
  const dress = h => { if (!h.dressed) { h.dressed = true; h.room.dress?.(); } };
  // One shader a frame, after the last piece of the room
  const ahead = () => {
    if (!held.done) return work(SLICE);
    if (!order || held.ordered) return;
    dress(held); held.orders ||= order(held.room);
    if (held.orders.next().done) held.ordered = true;
  };
  return {
    // Every frame in the street. shop: the one in front of the player or null, pos: the player,
    // wish(shop): what its room would be made from, null while that is unknown
    step(dt, shop, pos, wish) {
      if (held && !door(held.wish.shop, shop)) { if ((away += dt) > FORGET) drop(); } else away = 0;
      if (!door(at, shop) || Math.hypot(pos.x - x, pos.z - z) > SPOT) { at = shop; since = 0; x = pos.x; z = pos.z; }
      if (!shop) return;
      if (door(held?.wish.shop, shop)) { ahead(); return; }
      if ((since += dt) < LINGER) return;
      since = 0; const w = wish(shop); if (!w) return;
      drop();
      const room = make(w); held = { wish: w, room, done: false };       // laying it out is enough for this frame
    },
    // The finished room for the door. gone(): the visit was called off meanwhile
    async take(wish, gone = () => false) {
      if (held && !same(held.wish, wish)) drop();
      if (!held) held = { wish, room: make(wish), done: false };
      const mine = held;
      while (held === mine && !mine.done) {
        if (gone()) { drop(); return null; }
        work(HURRY); if (!mine.done) await frame();
      }
      if (held !== mine) return null;
      held = null; at = null; since = away = 0;
      if (gone()) { mine.room.dispose(); return null; }
      dress(mine);
      return mine.room;
    },
    drop,
    get held() { return held && { shop: held.wish.shop, done: held.done }; },
  };
}
