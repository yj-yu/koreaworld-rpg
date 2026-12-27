// The people of a place. They are guests of the street crowd (collider.outdoorVisitors), so they cost no draw call of their own. One list at a time:
// if another place has set its people, ours stay at home. Those who are far from the player are not drawn.
import { voices } from '../../market-table.js';

const SEEN = 48, MOST = 14, { hypot, sin, cos, atan2, min } = Math;

export function createPeople(K) {
  const list = [], talk = voices(K.L), P = () => K.G().st.pos, coll = () => K.G().streamer?.collider; let wait = 0, order = [];
  const leave = () => { const c = coll(); if (c?.outdoorVisitors === list) delete c.outdoorVisitors; };
  const people = {
    list,
    /** who: { id, x, z, yaw, age, sex, seat, task, taskY, col, speed, y } y: a floor of its own, a function (x, z) or metres */
    add(who) {
      const q = { uid: who.id, age: 40, sex: '여자', mode: who.seat ? 'sit' : 'stand', p: .5, speed: 1.15, gest: 'none', rest: 0, way: null, ...who };
      if (who.seat) { q.seatHeight = who.seat; q.tableYaw = who.yaw; }
      q.floor = people.floor(q); q.y = q.floor; list.push(q); return q;
    },
    floor: q => (typeof q.level === 'function' ? q.level(q.x, q.z) : q.level ?? K.ground(q.x, q.z, q.floor)),
    remove(q) { const i = list.indexOf(q); if (i >= 0) list.splice(i, 1); },
    clear() { list.length = 0; },
    /** walks along points [[x, z], ...], then(q) at the end */
    walk(q, way, then = null) { q.way = way.slice(); q.then = then; q.mode = 'walk'; q.gest = 'none'; },
    /** a movement of the street people for some seconds: clap, nod, wave, laugh, photo, look, talk_hand ... */
    act(q, name, seconds = .4) { q.gest = name; q.rest = seconds; },
    tell(q, text, seconds) { talk.tell(q, text, seconds); },
    nearest(x, z, reach) { let best = null, d = reach; for (const q of list) { const e = hypot(q.x - x, q.z - z); if (e < d) { d = e; best = q; } } return best; },
    step(dt) {
      talk.step(dt);
      if ((wait -= dt) <= 0) {
        wait = .5; const c = coll(), p = P(); if (c) { if (list.length && !c.outdoorVisitors) c.outdoorVisitors = list; else if (!list.length) leave(); }
        order.length = 0; for (const q of list) { q.off = hypot(q.x - p.x, q.z - p.z); order.push(q.off); } order.sort((a, b) => a - b); const far = min(SEEN, order[MOST - 1] ?? SEEN);
        for (const q of list) { q.shown = q.off <= far; if (q.lk && q.taskY) q.lk.taskY = q.taskY; }
      }
      for (const q of list) {
        if (q.rest > 0 && (q.rest -= dt) <= 0) q.gest = 'none'; if (q.lk && !q.own) { q.own = true; try { Object.defineProperty(q.lk, 'gesture', { get: () => q.gest, set() {}, configurable: true }); } catch { /* a frozen look keeps its own habits */ } }
        if (q.way) stride(q, dt); q.y = q.shown === false ? -1e4 : q.floor;
        if (q.talking) { q.talking.x = q.x; q.talking.z = q.z; }
      }
    },
    dispose() { leave(); list.length = 0; talk.clear(); },
  };
  function stride(q, dt) {
    let left = q.speed * dt;
    while (q.way?.length && left > 0) {
      const [x, z] = q.way[0], dx = x - q.x, dz = z - q.z, d = hypot(dx, dz);
      if (d <= left) { q.x = x; q.z = z; left -= d; q.way.shift(); } else { q.x += dx / d * left; q.z += dz / d * left; left = 0; const to = atan2(dx, dz), w = atan2(sin(to - q.yaw), cos(to - q.yaw)); q.yaw += w * min(1, dt * 7); }
    }
    q.floor += (people.floor(q) - q.floor) * min(1, dt * 9);
    if (!q.way?.length) { q.way = null; q.mode = 'stand'; const f = q.then; q.then = null; f?.(q); }
  }
  return people;
}
