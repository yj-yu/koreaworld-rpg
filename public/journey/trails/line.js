// One selected stage only. The short edges and 120 m cells keep matching local.
const K = 111195, CELL = 120;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const rad = Math.PI / 180;
export function distance(a, b) {
  return Math.hypot(K * (b.lat - a.lat), K * Math.cos((a.lat + b.lat) * rad / 2) * (b.lon - a.lon));
}
export function bearing(a, b) {
  const x = (b.lon - a.lon) * Math.cos((a.lat + b.lat) * rad / 2);
  return (Math.atan2(x, b.lat - a.lat) / rad + 360) % 360;
}
function interpolate(a, b, u) {
  return {
    lat: a.lat + u * (b.lat - a.lat),
    lon: a.lon + u * (b.lon - a.lon),
    height: a.height + u * (b.height - a.height),
    at: a.at + u * (b.at - a.at)
  };
}
const valid = p => p.lat >= 32 && p.lat <= 39 && p.lon >= 124 && p.lon <= 132;
export function decode(row, raw) {
  const { key, path, marks, revision } = raw;
  if (raw.version !== 1 || key !== row.key || revision !== row.revision ||
      !Array.isArray(path) || path.length < 6 || path.length > 12000 || path.length % 3 ||
      !path.every(Number.isSafeInteger) || !Array.isArray(marks) || marks.length > 512) {
    throw new Error('Incompatible trail');
  }
  const points = [], grid = new Map();
  let lat = 0, lon = 0, height = 0, length = 0;
  const kx = K * Math.cos(row.lat * rad);
  const gx = p => Math.floor((p.lon - row.lon) * kx / CELL);
  const gy = p => Math.floor((p.lat - row.lat) * K / CELL);
  const hash = (x, y) => x * 2048 + y;
  for (let i = 0; i < path.length; i += 3) {
    lat += path[i];
    lon += path[i + 1];
    height += path[i + 2];
    const p = { lat: lat / 1e5, lon: lon / 1e5, height, at: 0 };
    if (!valid(p) || height < 0 || height > 2200) throw new Error('Invalid trail point');
    const a = points.at(-1);
    if (a) {
      const m = distance(a, p);
      if (m <= 0 || m > 94) throw new Error('Invalid trail edge');
      length += m;
      p.at = length;
      for (let x = Math.min(gx(a), gx(p)); x <= Math.max(gx(a), gx(p)); x++) {
        for (let y = Math.min(gy(a), gy(p)); y <= Math.max(gy(a), gy(p)); y++) {
          const h = hash(x, y);
          if (!grid.has(h)) grid.set(h, []);
          grid.get(h).push(points.length);
        }
      }
    } else if (distance(row, p) > 1) throw new Error('Wrong origin');
    points.push(p);
  }
  if (Math.abs(length - row.length) > 1) throw new Error('Wrong trail length');
  const stops = marks.map(([at, kind, id, y, x]) => {
    const p = { at: clamp(at, 0, length), kind, id, lat: y / 1e5, lon: x / 1e5 };
    if (!valid(p) || !Number.isSafeInteger(id) || !Number.isFinite(at) ||
        !['viewpoint', 'bench', 'shelter', 'guidepost', 'drinking_water'].includes(kind) ||
        distance(p, point(p.at)) > 65) throw new Error('Invalid trail landmark');
    return p;
  });
  function point(at) {
    let lo = 0, hi = points.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (points[mid].at < at) lo = mid;
      else hi = mid;
    }
    const a = points[lo], b = points[hi];
    return interpolate(a, b, clamp((at - a.at) / (b.at - a.at), 0, 1));
  }
  // Restrict search along the path as well as across it. A hairpin can run
  // right beside an earlier stretch without the walker earning the shortcut.
  function match(pos, from, to, expected = from) {
    if (!pos || !valid(pos)) return null;
    const x = gx(pos), y = gy(pos);
    let best = null;
    for (let ix = x - 1; ix <= x + 1; ix++) for (let iy = y - 1; iy <= y + 1; iy++) {
      const edges = grid.get(hash(ix, iy));
      if (!edges) continue;
      for (const i of edges) {
        const a = points[i - 1], b = points[i];
        if (b.at < from || a.at > to) continue;
        const vx = (b.lon - a.lon) * kx, vy = (b.lat - a.lat) * K;
        const t = ((pos.lon - a.lon) * kx * vx + (pos.lat - a.lat) * K * vy) / (vx * vx + vy * vy);
        const p = interpolate(a, b, clamp(t, 0, 1));
        if (p.at < from || p.at > to) continue;
        const d = distance(pos, p);
        // An out-and-back can use exactly the same mapped edge. For an
        // equal cross-track error, prefer the expected direction of progress.
        if (!best || d < best.d - .02 || Math.abs(d - best.d) <= .02 &&
            Math.abs(p.at - expected) < Math.abs(best.at - expected)) best = { ...p, d };
      }
    }
    return best;
  }
  return { row, length, stops, points, point, match };
}
