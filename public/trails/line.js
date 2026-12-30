// A line contains only one connected section. The first coordinate is longitude.
const DEG = 111195.08;

export function decodeLine(text) {
  if (typeof text !== 'string' || text.length > 32000) throw Error('Invalid line');
  const points = [];
  let i = 0, lon = 0, lat = 0;
  function read() {
    let n = 0;
    for (let shift = 0; shift <= 25 && i < text.length; shift += 5) {
      const byte = text.charCodeAt(i++) - 63;
      if (byte < 0 || byte > 63) break;
      n |= (byte & 31) << shift;
      if (byte < 32) return n & 1 ? ~(n >>> 1) : n >>> 1;
    }
    throw Error('Invalid delta');
  }
  while (i < text.length) {
    lon += read();
    lat += read();
    if (lon < 12400000 || lon > 13200000 || lat < 3300000 || lat > 3900000 || points.length >= 2000) {
      throw Error('Invalid coordinate');
    }
    points.push([lon / 1e5, lat / 1e5]);
  }
  if (points.length < 2) throw Error('No section');
  return points;
}

export function meters(a, b) {
  return metersFrom(a[0], a[1], b);
}

// The catalog keeps midpoints as scaled integers. Avoid building a second
// pair for every section, or allocating a temporary pair on every keystroke.
export function metersFrom(lon, lat, b) {
  return Math.hypot((lon - b[0]) * Math.cos((lat + b[1]) * Math.PI / 360), lat - b[1]) * DEG;
}

export function chain(points, lengthM) {
  // Keep the distance on the original ways as the scale for the scrubber,
  // terrain profile and stops, even when the displayed line is simplified.
  const marks = new Float64Array(points.length);
  for (let i = 1; i < points.length; i++) marks[i] = marks[i - 1] + meters(points[i - 1], points[i]);
  const ratio = lengthM / marks.at(-1);
  if (!Number.isFinite(ratio) || ratio < .8 || ratio > 1.25) throw Error('Stale line length');
  for (let i = 1; i < marks.length; i++) marks[i] *= ratio;

  function segment(s) {
    let lo = 0, hi = marks.length - 1;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >>> 1;
      if (marks[mid] <= s) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  function at(s) {
    const i = segment(s);
    const t = Math.min(1, Math.max(0, (s - marks[i]) / (marks[i + 1] - marks[i] || 1)));
    return points[i].map((x, j) => x + t * (points[i + 1][j] - x));
  }
  function slice(startM, endM) {
    if (!(startM >= 0 && startM < endM && endM <= lengthM)) throw RangeError('Invalid section range');
    const out = [at(startM)];
    for (let i = segment(startM) + 1; i < points.length && marks[i] < endM - .01; i++) out.push(points[i]);
    out.push(at(endM));
    return out;
  }
  return { marks, at, slice };
}

export function groundAt(profile, fraction) {
  if (!profile?.length) return null;
  const x = Math.max(0, Math.min(fraction, 1)) * (profile.length - 1);
  const i = Math.floor(x);
  return Math.round(profile[i] + (x - i) * ((profile[i + 1] ?? profile[i]) - profile[i]));
}

export function rangeElevation(profile, lo, hi) {
  if (!profile?.length || hi <= lo) return null;
  const samples = [groundAt(profile, lo)];
  for (let i = 1; i < profile.length - 1; i++) {
    const f = i / (profile.length - 1);
    if (f > lo && f < hi) samples.push(profile[i]);
  }
  samples.push(groundAt(profile, hi));
  return { min: Math.min(...samples), max: Math.max(...samples), delta: samples.at(-1) - samples[0] };
}
