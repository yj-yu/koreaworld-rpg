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
const hash = (x, y) => x * 2048 + y;
function indexEdges(points, grid, kx, row) {
  const gx = p => Math.floor((p.lon - row.lon) * kx / CELL);
  const gy = p => Math.floor((p.lat - row.lat) * K / CELL);
  // A cell usually contains a continuous run of survey edges. Encode
  // up to 64 at once. The low 14 bits link to the next run, the next
  // 12 name the first edge and the high six store the extra edge count.
  // At most 3999 edges touch four cells each, so even the uncompressed
  // case fits. Slot zero is the end of a chain.
  const max = 1 + 4 * (points.length - 1);
  let links = new Uint32Array(1 + Math.ceil((points.length - 1) / 2));
  let slot = 0;
  let x1 = gx(points[points.length - 1]), y1 = gy(points[points.length - 1]);
  for (let i = points.length - 1; i > 0; --i) {
    const x0 = gx(points[i - 1]), y0 = gy(points[i - 1]);
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); ++x) {
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); ++y) {
        const key = hash(x, y);
        const head = grid.get(key) || 0;
        const run = links[head];
        if (((run >>> 14) & 4095) === i + 1 && (run >>> 26) < 63) {
          links[head] = run + (1 << 26) - (1 << 14);
          continue;
        }
        if (++slot === links.length) {
          const larger = new Uint32Array(Math.min(max, links.length * 2));
          larger.set(links);
          links = larger;
        }
        links[slot] = (i << 14) | head;
        grid.set(key, slot);
      }
    }
    x1 = x0;
    y1 = y0;
  }
  return links;
}

export function decode(row, raw) {
  const { key, path, marks, revision } = raw;
  if (raw.version !== 1 || key !== row.key || revision !== row.revision ||
      !Array.isArray(path) || path.length < 6 || path.length > 12000 || path.length % 3 ||
      !path.every(Number.isSafeInteger) || !Array.isArray(marks) || marks.length > 512) {
    throw new Error('Incompatible trail');
  }
  const points = [];
  let grid, links;
  let lat = 0, lon = 0, height = 0, length = 0;
  const kx = K * Math.cos(row.lat * rad);
  const gx = p => Math.floor((p.lon - row.lon) * kx / CELL);
  const gy = p => Math.floor((p.lat - row.lat) * K / CELL);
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
  // Day planning and previews need the line, not the position index.
  // A cell may contain multiple visits, so preserve the survey's edge order.
  function prepareMatch() {
    if (grid) return;
    grid = new Map();
    links = indexEdges(points, grid, kx, row);
  }
  // Restrict search along the path as well as across it. A hairpin can run
  // right beside an earlier stretch without the walker earning the shortcut.
  function match(pos, from, to, expected = from) {
    if (!pos || !valid(pos)) return null;
    if (!grid) prepareMatch();
    const x = gx(pos), y = gy(pos);
    let best = null;
    for (let ix = x - 1; ix <= x + 1; ix++) for (let iy = y - 1; iy <= y + 1; iy++) {
      for (let slot = grid.get(hash(ix, iy)); slot; slot = links[slot] & 16383) {
        const run = links[slot], first = (run >>> 14) & 4095, last = first + (run >>> 26);
        // Runs follow survey order. Reject whole visits to this cell before
        // computing the projection of any individual edge.
        if (points[first - 1].at > to) break;
        if (points[last].at < from) continue;
        for (let i = first; i <= last; ++i) {
          const a = points[i - 1], b = points[i];
          if (a.at > to) break;
          if (b.at < from) continue;
          const vx = (b.lon - a.lon) * kx, vy = (b.lat - a.lat) * K;
          const t = ((pos.lon - a.lon) * kx * vx + (pos.lat - a.lat) * K * vy) / (vx * vx + vy * vy);
          const u = clamp(t, 0, 1);
          const at = a.at + u * (b.at - a.at);
          if (at < from || at > to) continue;
          const lat = a.lat + u * (b.lat - a.lat);
          const north = K * (lat - pos.lat);
          if (best && Math.abs(north) > best.d + .02) continue;
          const lon = a.lon + u * (b.lon - a.lon);
          const d = Math.hypot(north, K * Math.cos((pos.lat + lat) * rad / 2) * (lon - pos.lon));
          // An out-and-back may share a mapped edge. Keep both visits and
          // prefer expected progress when cross-track errors are tied.
          if (!best || d < best.d - .02 || Math.abs(d - best.d) <= .02 &&
              Math.abs(at - expected) < Math.abs(best.at - expected)) {
            best ??= {};
            best.lat = lat;
            best.lon = lon;
            best.height = a.height + u * (b.height - a.height);
            best.at = at;
            best.d = d;
          }
        }
      }
    }
    return best;
  }
  return { row, length, stops, points, point, match, prepareMatch };
}
