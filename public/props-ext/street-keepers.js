// The keepers of small shops with their goods on the pavement: greengrocers, fishmongers, snack counters, hardware shops. One stands beside the crates in front of
//   the shop, in an apron, and works. Where: `keepers` in public/data/storefronts/<area>.json, only shops whose goods were seen outside on the road view.
//   Who stands there, and that somebody does at every hour of opening, is an estimate. They are guests of the street crowd like the merchants of the markets
//   (../markets/merchants.js): no draw call of their own, at most MOST at once. Loaded by storefronts.js.
import { merchants } from '../markets/merchants.js';
const G = () => globalThis.__game, MOST = 5, SEEN = 34, OPEN = [9, 21];
export function streetKeepers() {
  const men = merchants({ place: { id: 'street' }, L: s => globalThis.__i18n?.tr?.(s) ?? s }, { most: MOST, seen: SEEN });
  let rows = [], at = 0, look = 0;
  /** The pavement in front of a shop. The ground is coarse until its tile is there, so ask again now and then */
  function seat(P) {
    const g = G();
    for (const q of men.list) {
      if (Math.hypot(q.x - P.x, q.z - P.z) > SEEN + 20) continue;
      const y = g.heightAt(q.x, q.z), top = g.surfaceAt?.(q.x, q.z, y + .6);
      q.floor = top > y - .5 && top < y + .6 ? top : y;
      // Behind a wall, on a car park or in a market with merchants of its own nobody stands.
      q.away = g.streamer.collider.kindAt?.(q.x, q.z) === 1 || !!globalThis.__marketFloor?.(q.x, q.z, 0);
    }
  }
  return {
    set(list) {
      if (list === rows) return;
      if (!list.length && !rows.length) { rows = list; return; }
      rows = list; look = 0;
      men.set(list.map(({ at: [x, z], face, trade }) => { const f = face * Math.PI / 180; return { id: `${Math.round(x)}_${Math.round(z)}`, x, z, y: 0, yaw: Math.atan2(Math.sin(f), -Math.cos(f)), trade }; }));
    },
    step() {
      const g = G(), P = g?.st?.pos, now = performance.now(), dt = Math.min(.25, (now - at) / 1e3); at = now;
      if (!P || !g.streamer?.collider) return;
      if (now > look) { look = now + 1500; seat(P); }
      const h = g.interact?.metroHour?.() ?? 12;
      men.step(dt, h >= OPEN[0] && h < OPEN[1]);
    },
    get list() { return men.list; },
    dispose() { men.clear(); rows = []; },
  };
}
