// The mapped playgrounds near a place, for the game's own ones (theme.js) and for the layers that only guess where a playground is or what lies on bare
// ground (public/props/apt-grounds.js, apt-lots.js, small-parks.js, block-yards.js, open-lamps.js): a guess gives way to a playground of the map.
import { createStore } from '../store.js';
import { decodePlayground } from './format.js';

export const store = createStore('playgrounds', decodePlayground);

const CHUNK = 500;

/** Waits in a generator until the playgrounds round a tile of the land are known, or cannot be had */
export function* waitForPlaygrounds({ tx, tz }) {
  while (!store.ready((tx + .5) * CHUNK, (tz + .5) * CHUNK)) yield 'wait';
}

const boxOf = p => {
  const [xs, zs] = [0, 1].map(k => p.ring.map(q => q[k]));
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs), p.ring.flat()];
};

/** As the parks of block-yards.js: [x from, z from, x to, z to, [x, z, x, z ...]] */
export const boxesRound = (x, z, r) => store.near(x, z, r).map(boxOf);

/** covers(x, z, gap): the place lies on a mapped playground or within gap metres of one. known: only for the playgrounds within r of the middle */
export function playgroundsRound(x, z, r) {
  const all = boxesRound(x, z, r);
  return {
    all,
    covers(px, pz, gap = 0) {
      return all.some(([a, b, c, d, P]) => {
        if (px < a - gap || px > c + gap || pz < b - gap || pz > d + gap) return false;
        let inside = false;
        for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) {
          const [ax, az, bx, bz] = [P[j], P[j + 1], P[i], P[i + 1]];
          if ((az > pz) !== (bz > pz) && px < (bx - ax) * (pz - az) / (bz - az) + ax) inside = !inside;
          const [dx, dz] = [bx - ax, bz - az];
          const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
          if (gap && Math.hypot(ax + dx * t - px, az + dz * t - pz) < gap) return true;
        }
        return inside;
      });
    },
  };
}
