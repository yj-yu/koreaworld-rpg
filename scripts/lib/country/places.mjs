// Where a village begins and where its yards are.
import { clear, roadsRound } from './ground.mjs';

const GATE = 3.2;     // metres of free ground the entrance needs round it
export const YARDS = 6; // of a village
const SOUTH = Math.PI / 2;

/** The entrance: free ground beside the road that leads in, on the side the widest road comes from. null without a road */
export function gateOf(village) {
  const { x, z, r } = village;
  const found = [];
  for (const q of roadsRound(x, z, r + 70)) {
    if (q.bridge || q.c > 5) continue;
    const l = Math.hypot(q.bx - q.ax, q.bz - q.az);
    if (l < 4) continue;
    for (let t = 2; t < l - 1; t += 12) {
      const px = q.ax + (q.bx - q.ax) * t / l;
      const pz = q.az + (q.bz - q.az) * t / l;
      const d = Math.hypot(px - x, pz - z);
      if (d < r * .55 || d > r + 60) continue;
      found.push({ q, l, px, pz, score: q.c * 40 + Math.abs(d - r) });
    }
  }
  found.sort((a, b) => a.score - b.score || a.px - b.px || a.pz - b.pz);
  for (const { q, l, px, pz } of found.slice(0, 40)) {
    const nx = -(q.bz - q.az) / l;
    const nz = (q.bx - q.ax) / l;
    for (const side of [1, -1]) {
      const off = q.half + GATE + .6;
      const gx = px + nx * side * off;
      const gz = pz + nz * side * off;
      // yaw: from the entrance towards the road, as sculpt() turns +z
      if (clear(gx, gz, GATE)) return { x: gx, z: gz, yaw: Math.atan2(-nx * side, -nz * side), half: q.half };
    }
  }
  return null;
}

/** Yards in front of houses: the free ground on the long side that looks most to the south, where the sun dries things */
export function yardsOf(village) {
  const out = [];
  const list = [...village.houses].sort((a, b) => a.x - b.x || a.z - b.z);
  const step = Math.max(1, Math.floor(list.length / (YARDS * 3)));
  for (let k = 0; k < list.length && out.length < YARDS; k += step) {
    const h = list[k];
    let best = null;
    for (const side of [1, -1]) {
      const nx = Math.sin(h.yaw) * side;
      const nz = Math.cos(h.yaw) * side;
      const south = Math.cos(Math.atan2(nz, nx) - SOUTH);
      if (!best || south > best.south) best = { nx, nz, south };
    }
    for (const half of [3.5, 2.75, 2]) {
      const off = h.hw + half + .5;
      const x = h.x + best.nx * off;
      const z = h.z + best.nz * off;
      if (!clear(x, z, half) || out.some(y => Math.hypot(y.x - x, y.z - z) < 12)) continue;
      out.push({ x, z, yaw: Math.atan2(-best.nx, -best.nz), half });
      break;
    }
  }
  return out;
}
