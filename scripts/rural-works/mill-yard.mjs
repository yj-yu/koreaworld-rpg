// What fits beside the building of a mill: which side is its front, and where the husk pile, the grain bins, the scales and a lorry have room.
import { roadsRound } from '../lib/country/ground.mjs';
import { survey, yard } from './land.mjs';

const { PI, atan2, ceil, cos, max, sin } = Math;
const GAP = 1.6; // metres between the wall and a thing before it
/** Things by the side of a mill, the most telling first: [name, width along the wall, depth, on the front?]. bins: 7 m for every bin */
const THINGS = {
  mill: [['husk', 6.4, 5.6, false], ['scales', 6, 3.4, true], ['lorry', 7.6, 3, true]],
  rpc: [['bins4', 29, 9, false], ['bins3', 22, 9, false], ['bins2', 15, 9, false], ['husk', 6.4, 5.6, false], ['scales', 6, 3.4, true], ['lorry', 7.6, 3, true]],
};

/** Frame of a building box: u along its ridge, v across */
export function frameOf({ x, z, ux, uz, hl, hw }) {
  const yaw = atan2(-uz, ux);
  const c = cos(yaw);
  const s = sin(yaw);
  return { x, z, yaw, w: 2 * hl, d: 2 * hw, at: (u, v) => [x + c * u + s * v, z - s * u + c * v] };
}

/** Distance from the wall of a side to the middle, and the length of that wall. Sides: 0 front of the frame (+v), 1 its right (+u), 2 back, 3 left */
export const sideOf = (f, side) => (side % 2 ? { out: f.w / 2, long: f.d } : { out: f.d / 2, long: f.w });
/** A place at t metres along a side and q metres out from its wall, in the frame */
export function beside(f, side, t, q) {
  const { out } = sideOf(f, side);
  const [c, s] = [cos(side * PI / 2), sin(side * PI / 2)];
  return [t * c + (out + q) * s, -t * s + (out + q) * c];
}

const toRoad = (x, z) => { let d = 60; for (const q of roadsRound(x, z, 60)) d = Math.min(d, max(0, q.d)); return d; };

/** list: rows like those of THINGS. { front, things: [{ shape, side, u, v, w, d }] } u, v: the middle in the frame of the building */
export function millYard(kind, house, taken, list = THINGS[kind]) {
  const f = frameOf(house.box);
  const land = survey(f.x, f.z, max(f.w, f.d) / 2 + 40, { except: house.P, taken, any: true });
  const fits = (side, t, w, d) => {
    const [u, v] = beside(f, side, t, GAP + d / 2);
    const [x, z] = f.at(u, v);
    return yard(land, x, z, f.yaw + side * PI / 2, w, d) >= 0;
  };
  // the front has room for a cart, and of such sides it is the one next to the road
  const sides = [0, 1, 2, 3].map(side => {
    const open = [-.3, 0, .3].filter(k => fits(side, k * sideOf(f, side).long, 3, 3)).length;
    return { side, cost: toRoad(...f.at(...beside(f, side, 0, 4))) - open * 12 };
  });
  const front = sides.sort((a, b) => a.cost - b.cost || a.side - b.side)[0].side;
  const things = [];
  for (const [shape, w, d, ahead] of list) {
    if (shape.startsWith('bins') && things.some(q => q.shape.startsWith('bins'))) continue;
    const order = ahead ? [front] : [(front + 2) % 4, (front + 1) % 4, (front + 3) % 4];
    place: for (const side of order) {
      const { long } = sideOf(f, side);
      const reach = max(0, (long - w) / 2);
      const n = ceil(reach / 1.5);
      for (let k = 0; k <= 2 * n; k++) {
        const t = (k % 2 ? 1 : -1) * ceil(k / 2) * (n ? reach / n : 0);
        if (ahead && Math.abs(t) < 1.8 + w / 2) continue; // the way into the door stays open
        const [u, v] = beside(f, side, t, GAP + d / 2);
        const away = things.every(q => Math.hypot(q.u - u, q.v - v) > (Math.hypot(q.w, q.d) + Math.hypot(w, d)) / 2);
        if (!away || !fits(side, t, w, d)) continue;
        things.push({ shape, side, u, v, w, d });
        break place;
      }
    }
  }
  return { f, front, things };
}
