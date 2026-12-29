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
function walkingMeters(a, b) {
  const dx = platformX(a) - platformX(b), dz = platformZ(a) - platformZ(b);
  return Math.sqrt(dx * dx + dz * dz);
}
const ROW_STRIDE = 100000; // Korean grid coordinates and keys fit in signed 32 bits.

const duration = meters => Math.max(1, Math.ceil(meters / WALK_METERS_PER_MIN));

export function walkBetween(a, b) {
  const meters = walkingMeters(a, b);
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
  // One cell key per stop keeps hash collisions separate, including for
  // different neighbouring cells in the same bucket. Preserve row-major
  // visits and reverse input order per cell for equal-time transfers.
  const Index = count <= 65535 ? Uint16Array : Uint32Array;
  const cells = new Int32Array(count);
  const next = new Index(count);
  const head = new Index(2 * count);
  const scale = head.length / 4294967296;
  const slot = cell => Math.floor((Math.imul(cell, 0x9e3779b1) >>> 0) * scale);
  for (let i = 0; i < count; i++) {
    const cell = Math.floor(z(i) / WALK_RADIUS) * ROW_STRIDE + Math.floor(x(i) / WALK_RADIUS);
    const bucket = slot(cell);
    cells[i] = cell;
    next[i] = head[bucket];
    head[bucket] = i + 1;
  }
  return function eachLink(from, visit) {
    const px = x(from), pz = z(from);
    const center = cells[from];
    for (let middle = center - ROW_STRIDE; middle <= center + ROW_STRIDE; middle += ROW_STRIDE) {
      for (let cell = middle - 1; cell <= middle + 1; cell++) {
        for (let to = head[slot(cell)] - 1; to >= 0; to = next[to] - 1) {
          if (to === from || cells[to] !== cell) continue;
          const dx = px - x(to), dz = pz - z(to);
          const meters = Math.sqrt(dx * dx + dz * dz);
          if (meters > WALK_RADIUS) continue;
          visit(to, Math.ceil(meters), duration(meters));
        }
      }
    }
  };
}
