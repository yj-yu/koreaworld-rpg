// Metres, seconds, Y up. A takeoff and a landing are inset from an edge
// so the forepaws and hind paws do not hang in the air. The dimensions,
// limits and stamina costs are estimates for the playable cat.
export const GRAVITY = 9.81;
export const PAWS = .16;
export const CLEARANCE = .12;
export const BODY = .38;
export const RISE = 1.2;
export const DROP = 1.75;
export const GAP = 2.45;
const EPS = 1e-7;
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function bounds(obj, extra = 0) {
  return {
    west: obj.x - obj.w / 2 - extra,
    east: obj.x + obj.w / 2 + extra,
    north: obj.z - obj.d / 2 - extra,
    south: obj.z + obj.d / 2 + extra,
  };
}

export function inside(point, rect) {
  return point.x >= rect.west && point.x <= rect.east &&
    point.z >= rect.north && point.z <= rect.south;
}

function endpoints(a0, a1, b0, b1) {
  if (a1 < b0) return [a1, b0];
  if (b1 < a0) return [a0, b1];
  const mid = (Math.max(a0, b0) + Math.min(a1, b1)) / 2;
  return [mid, mid];
}

export function launches(from, to) {
  const a = bounds(from, -PAWS), b = bounds(to, -PAWS);
  const [x, u] = endpoints(a.west, a.east, b.west, b.east);
  const [z, v] = endpoints(a.north, a.south, b.north, b.south);
  return [{ x, y: from.y, z }, { x: u, y: to.y, z: v }];
}

export function distance(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

// Clip the horizontal centreline against an expanded obstacle footprint.
// Return the full interval on the segment. Testing just the midpoint misses
// narrow drainpipes and clips a ledge during the last part of a descent.
export function clip(a, b, rect) {
  let enter = 0, leave = 1;
  for (const [start, end, min, max] of [
    [a.x, b.x, rect.west, rect.east],
    [a.z, b.z, rect.north, rect.south],
  ]) {
    const delta = end - start;
    if (Math.abs(delta) < EPS) {
      if (start < min || start > max) return null;
    } else {
      const t0 = (min - start) / delta, t1 = (max - start) / delta;
      enter = Math.max(enter, Math.min(t0, t1));
      leave = Math.min(leave, Math.max(t0, t1));
      if (enter > leave) return null;
    }
  }
  return [enter, leave];
}

export function altitude(path, t) {
  const dy = path.b.y - path.a.y;
  return path.a.y + dy * t + .5 * GRAVITY * path.flight ** 2 * t * (1 - t);
}

export function intersects(path, obj) {
  const interval = clip(path.a, path.b, bounds(obj, CLEARANCE));
  if (!interval) return false;
  const [enter, leave] = interval;
  const lo = Math.min(altitude(path, enter), altitude(path, leave));
  if (lo >= obj.y - EPS) return false;
  const peak = path.flight === 0 ? 0 :
    .5 + (path.b.y - path.a.y) / (GRAVITY * path.flight ** 2);
  const hi = altitude(path, clamp(peak, enter, leave)) + BODY;
  return hi > (obj.base ?? 0) + EPS;
}

function course(from, to, a, b, arc, speed) {
  const flight = arc ? Math.sqrt(2 * (arc - a.y) / GRAVITY) +
    Math.sqrt(2 * (arc - b.y) / GRAVITY) : 0;
  const gap = distance(a, b);
  const runIn = distance(from, a) / speed;
  const cross = flight || gap / speed;
  const runOut = distance(b, to) / speed;
  const duration = runIn + cross + runOut;
  return {
    from, to, a, b, flight, gap, runIn, cross, runOut, duration,
    cost: !flight ? 0 : 1 + Number(gap > 1.4 || b.y - a.y > .7 || arc - a.y > 1.16),
  };
}

export function stride(from, to, obstacles, rain = false) {
  if (from.id === to.id) return { error: 'same' };
  const [a, b] = launches(from, to);
  const gap = distance(a, b);
  const dy = b.y - a.y;
  const speed = rain ? .94 : 1.32;
  if (dy > RISE + EPS) return { error: 'high' };
  if (dy < -DROP - EPS) return { error: 'low' };
  if (gap > (rain ? GAP * .83 : GAP) + EPS) return { error: 'far' };
  const walk = Math.abs(dy) < EPS && gap <= PAWS * 2 + .08;
  const arcs = walk ? [0] : [.17, .32, .48, .68].map(h => Math.max(a.y, b.y) + h);
  let blocked;
  for (const arc of arcs) {
    if (arc && arc - a.y > RISE + .18 + EPS) continue;
    const path = course(from, to, a, b, arc, speed);
    if (path.flight && gap / path.flight > (rain ? 3.5 : 4.6)) continue;
    const collision = obstacles.find(obj => obj !== from && obj !== to && intersects(path, obj));
    if (!collision) return { path };
    blocked = collision.id;
  }
  return blocked ? { error: 'blocked', blocked } : { error: 'far' };
}

export function trace(path, elapsed) {
  const { from, to, a, b, runIn, cross, runOut, flight, duration } = path;
  const time = clamp(elapsed, 0, duration);
  let p, q, u, seconds, air = false;
  if (time < runIn) {
    p = from; q = a; seconds = runIn; u = time / seconds;
  } else if (time < runIn + cross) {
    p = a; q = b; seconds = cross; u = (time - runIn) / seconds;
    air = flight > 0;
  } else {
    p = b; q = to; seconds = runOut; u = seconds ? (time - runIn - cross) / seconds : 1;
  }
  const speed = seconds && time < duration ? distance(p, q) / seconds : 0;
  const slope = air ? (b.y - a.y) / flight + GRAVITY * flight * (.5 - u) : 0;
  const yaw = distance(p, q) < EPS ? Math.atan2(b.x - a.x, b.z - a.z) : Math.atan2(q.x - p.x, q.z - p.z);
  return {
    x: p.x + (q.x - p.x) * u, y: air ? altitude(path, u) : p.y + (q.y - p.y) * u,
    z: p.z + (q.z - p.z) * u, air, yaw, pitch: -.48 * Math.atan2(slope, Math.max(1, speed)),
    speed, done: time === duration,
  };
}

export function compileStreet(definition) {
  const { pads, barriers = [] } = definition;
  const all = [...pads, ...barriers];
  if (pads.length < 2 || all.some(o => !o.id || ![o.x, o.z, o.y, o.w, o.d, o.base ?? 0].every(Number.isFinite) ||
      o.w <= 0 || o.d <= 0 || o.y < (o.base ?? 0)) ||
      pads.some(o => o.w < PAWS * 2 || o.d < PAWS * 2) ||
      new Set(all.map(o => o.id)).size !== all.length) throw Error('Invalid street dimensions');
  const byId = new Map(pads.map(p => [p.id, p]));
  let edges;
  const build = () => [false, true].map(rain => new Map(pads.map(a => [
    a.id, new Map(pads.map(b => [b.id, stride(a, b, all, rain)])),
  ])));
  return { ...definition, byId, get edges() { return edges ??= build(); } };
}
