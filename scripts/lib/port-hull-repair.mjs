// Recheck existing hulls against the current rendered terrain before release.
// A newer shoreline can expose sand under a previously valid berth.
import { PORTS } from '../../public/harbours/ports.js';
import { blockedBerth } from './port-beach-repair.mjs';

export function* hullPoints({ x, z, yaw, k }, margin = 0) {
  const half = (k ? 23 : 5.75) + margin, side = (k ? 5.5 : 1.8) + margin;
  const sin = Math.sin(yaw * Math.PI / 128), cos = Math.cos(yaw * Math.PI / 128);
  for (const a of [0, half, -half]) for (const b of [0, side, -side]) {
    if (margin && !a && !b) continue;
    yield [x + sin * a + cos * b, z + cos * a - sin * b];
  }
}

function floats(boat, water, extra) {
  for (const [x, z] of hullPoints(boat)) if (!water(x, z)) return false;
  if (extra) for (const [x, z] of hullPoints(boat, 1.5)) if (!water(x, z)) return false;
  return true;
}

function* angles(yaw) {
  yield yaw;
  for (let i = 1; i <= 24; i++) {
    yield (yaw + i) & 255;
    yield (yaw - i) & 255;
  }
}

// Try the smallest turn at the original centre before moving. Never shift
// a ferry used by a scheduled line. Keep a moved boat on the same local quay.
export function refit(boat, water, free, anchored) {
  for (const yaw of angles(boat.yaw)) {
    const next = { ...boat, yaw };
    if (floats(next, water, true)) return next;
  }
  if (anchored) {
    // An existing service berth cannot move. Require all nine hull probes
    // even if the optional margin outside the hull meets the shore.
    for (const yaw of angles(boat.yaw)) {
      const next = { ...boat, yaw };
      if (floats(next, water, false)) return next;
    }
    return null;
  }
  for (let distance = 1; distance <= 65; distance++) {
    for (let i = 0; i < 32; i++) {
      const angle = i * Math.PI / 16;
      const x = Math.round((boat.x + Math.cos(angle) * distance) * 10) / 10;
      const z = Math.round((boat.z + Math.sin(angle) * distance) * 10) / 10;
      if (!free(x, z) || blockedBerth(x, z, boat.k) || !water(x, z)) continue;
      for (const yaw of angles(boat.yaw)) {
        const next = { x, z, yaw, k: boat.k };
        if (floats(next, water, true)) return next;
      }
    }
  }
  return null;
}

export async function repairHulls(bytes, terrain, water, berths) {
  const boats = [];
  for (let o = 12; o < bytes.length; o += 10) {
    boats.push({ x: bytes.readInt32LE(o) / 10, z: bytes.readInt32LE(o + 4) / 10,
      yaw: bytes[o + 8], k: bytes[o + 9] });
  }
  const out = Buffer.from(bytes);
  const changes = [], failed = [];
  const radius = b => b.k ? 23 : 5.75;
  for (const [i, boat] of boats.entries()) {
    const { x, z, k } = boat;
    let grounded = false;
    for (const point of hullPoints(boat)) {
      const cover = await terrain.coverAt(...point);
      if (cover < 0 || !Number.isFinite(cover)) throw Error('Missing terrain at ' + point);
      if (cover !== 3) grounded = true;
    }
    if (!grounded) continue;
    const anchored = k && Object.values(PORTS).some(p =>
      !p.ship && Math.hypot(p.at[0] - x, p.at[1] - z) < 1);
    const reach = anchored ? 26 : 91;
    for (let a = Math.floor((x - reach) / 1000); a <= Math.floor((x + reach) / 1000); a++) {
      for (let b = Math.floor((z - reach) / 1000); b <= Math.floor((z + reach) / 1000); b++) {
        await terrain.tileOf(a, b);
      }
    }
    const near = boats.filter(b => b !== boat && Math.hypot(b.x - x, b.z - z) < 130);
    const free = (u, v) => {
      const margin = radius(boat) + (k ? 14 : .5);
      return near.every(b => Math.hypot(u - b.x, v - b.z) >= margin + radius(b)) &&
        berths.every(([a, b, r]) => Math.hypot(u - a, v - b) >= margin + r);
    };
    const next = refit(boat, water, free, anchored);
    if (!next) { failed.push([x, z, k]); continue; }
    boats[i] = next;
    const o = 12 + i * 10;
    out.writeInt32LE(Math.round(next.x * 10), o);
    out.writeInt32LE(Math.round(next.z * 10), o + 4);
    out[o + 8] = next.yaw;
    changes.push({ x, z, yaw: boat.yaw, next, anchored: !!anchored });
  }
  if (failed.length) throw Error('No local water for ' + JSON.stringify(failed));
  return { out, changes };
}
