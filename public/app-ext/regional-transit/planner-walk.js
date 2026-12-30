// Distances are short, within Korea. A local equirectangular projection avoids
// allocating point objects while estimating bus segments from feed coordinates.
export function metersBetween(a, b) {
  return segmentMeters(a.lat, a.lon, b.lat, b.lon);
}

export function segmentMeters(lat, lon, endLat, endLon) {
  const east = (lon - endLon) * Math.cos((lat + endLat) * Math.PI / 360);
  const north = lat - endLat;
  return 111195 * Math.sqrt(east * east + north * north);
}

// Links are estimates of interchange proximity, not surveyed pedestrian paths.
// We never merge stops by name or location. In particular, boarding the other
// side of the road still costs time even if its published coordinates coincide.
const WALK_RADIUS = 180;
const WALK_METERS_PER_MIN = 70;
// Walking happens between the actual in-game boarding positions. Only
// fall back to the national projection for raw packs and worker stops.
export const projectedX = s => (s.lon - 126.978) * 88237.38064104556;
export const projectedZ = s => (37.5665 - s.lat) * 110950;

export function validShelter(shelter, x, z) {
  return Array.isArray(shelter) && shelter.length === 2 && shelter.every(Number.isFinite)
    && Math.hypot(shelter[0] - x, shelter[1] - z) < 45;
}

const shifted = s => s.shelter && validShelter(s.shelter, projectedX(s), projectedZ(s));
export const platformX = s => s.x ?? (shifted(s) ? s.shelter[0] : projectedX(s));
export const platformZ = s => s.z ?? (shifted(s) ? s.shelter[1] : projectedZ(s));
// Published shelter positions have one decimal place. Subtract in
// decimetres so an exact metre does not spill into the next one. Keep
// all digits of the projected positions for stops without a shelter.
function walkingMeters(x, z, tx, tz) {
  const dx = x * 10 - tx * 10, dz = z * 10 - tz * 10;
  return Math.sqrt(dx * dx + dz * dz) / 10;
}
const ROW_STRIDE = 100000; // Korean grid coordinates and keys fit in signed 32 bits.

const duration = meters => Math.max(1, Math.ceil(meters / WALK_METERS_PER_MIN));

export function walkBetween(a, b) {
  const meters = walkingMeters(platformX(a), platformZ(a), platformX(b), platformZ(b));
  return meters <= WALK_RADIUS ? { meters: Math.ceil(meters), minutes: duration(meters) } : null;
}

export function createWalkIndex(stops) {
  if (stops.positions) {
    const xy = stops.positions;
    return walkGrid(stops.length, i => xy[2 * i], i => xy[2 * i + 1]);
  }
  return walkGrid(stops.length, i => platformX(stops[i]), i => platformZ(stops[i]));
}

function walkGrid(count, x, z) {
  // Bucket heads and links store stop index + 1. Zero terminates a chain.
  // Active phone packs fit in 16 bits, the national link compiler does not.
  // The nine candidate cells have distinct low bytes (row stride mod
  // 256 is 160). Distant collisions cannot pass the distance check.
  // Keep the original cell and insertion order for equal-time transfers.
  const Index = count <= 65535 ? Uint16Array : Uint32Array;
  const tags = new Uint8Array(count);
  const next = new Index(count);
  const head = new Index(2 * count);
  const scale = head.length / 4294967296;
  const slot = cell => Math.floor((Math.imul(cell, 0x9e3779b1) >>> 0) * scale);
  for (let i = 0; i < count; i++) {
    const cell = Math.floor(z(i) / WALK_RADIUS) * ROW_STRIDE + Math.floor(x(i) / WALK_RADIUS);
    const bucket = slot(cell);
    tags[i] = cell & 255;
    next[i] = head[bucket];
    head[bucket] = i + 1;
  }
  return function eachLink(from, visit) {
    const px = x(from), pz = z(from);
    const center = Math.floor(pz / WALK_RADIUS) * ROW_STRIDE + Math.floor(px / WALK_RADIUS);
    for (let middle = center - ROW_STRIDE; middle <= center + ROW_STRIDE; middle += ROW_STRIDE) {
      for (let cell = middle - 1; cell <= middle + 1; cell++) {
        for (let to = head[slot(cell)] - 1; to >= 0; to = next[to] - 1) {
          if (to === from || tags[to] !== (cell & 255)) continue;
          const meters = walkingMeters(px, pz, x(to), z(to));
          if (meters > WALK_RADIUS) continue;
          visit(to, Math.ceil(meters), duration(meters));
        }
      }
    }
  };
}

// A sign can allow only one direction even in the middle of a loop.
// Use the native array position, not stop.index (a joined view may differ).
// Cache only with the immutable pack. The worker never needs stop names.
export const PICKUP_ONLY = 1, DROP_OFF_ONLY = 2;
const restrictions = new WeakMap();
export function stopUse(stops) {
  if (stops.positions) return stops.use;
  const known = restrictions.get(stops);
  if (known !== undefined) return known;
  let use = null;
  for (let i = 0; i < stops.length; i++) {
    const name = stops[i]?.name;
    if (typeof name !== 'string') continue;
    if (/\(승차전용\)$/.test(name)) (use ??= new Map()).set(i, PICKUP_ONLY);
    // A separate final word distinguishes an exit bay from 승하차 and 하차면.
    else if (/(?:\(하차전용\)| 하차장?)$/.test(name)) {
      (use ??= new Map()).set(i, DROP_OFF_ONLY);
    }
  }
  restrictions.set(stops, use);
  return use;
}
