// Return only the closest five matches. Never promote these results into
// rental or return eligibility. That is always determined by the bike app.
export function closest(points, position, text = '') {
  const best = [];
  if (!Number.isFinite(position?.x) || !Number.isFinite(position?.z)) return best;
  const key = text.toLowerCase().replace(/\s/g, '');
  for (let i = 0; i < points.length; i += 3) {
    const x = points[i], z = points[i + 1], name = points[i + 2];
    if (key && !name.toLowerCase().replace(/\s/g, '').includes(key)) continue;
    const d = (x - position.x) ** 2 + (z - position.z) ** 2;
    if (best.length === 5 && best[4].d <= d) continue;
    if (best.length === 5) best.pop();
    let j = best.length;
    while (j && best[j - 1].d > d) {
      best[j] = best[j - 1];
      j--;
    }
    best[j] = { id: i / 3, x, z, name, d };
  }
  return best;
}

const text = name => typeof name === 'string' && name.trim().length > 0 && name.length <= 96 &&
  !/[<>\p{Cc}\p{Cf}]/u.test(name);
const point = (x, z) => Number.isSafeInteger(x) && Number.isSafeInteger(z);
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

function findDock(points, x, z) {
  for (let i = 0; i < points.length; i += 3) {
    if (points[i] === x && points[i + 1] === z) return { x, z, name: points[i + 2] };
  }
  throw Error('Unknown return station');
}

export function decode(data, station, points, width) {
  const i = station.id;
  if (data?.v !== 1 || !Array.isArray(data.rows) || data.rows.length > width ||
      !Number.isSafeInteger(i) || i < 0 || points[3 * i] !== station.x || points[3 * i + 1] !== station.z) {
    throw Error('Invalid bike trip page');
  }
  const row = data.rows[i % width];
  if (!Array.isArray(row) || row.length !== 5) throw Error('Missing bike trip');
  const [x, z, area, visits, boardings] = row;
  if (x !== station.x || z !== station.z || !text(area) ||
      !Array.isArray(visits) || !visits.length || visits.length > 2 ||
      !Array.isArray(boardings) || boardings.length > 4) throw Error('Wrong station or trip size');
  const outings = visits.map(fields => {
    if (!Array.isArray(fields) || fields.length !== 5) throw Error('Invalid outing');
    const [name, x, z, rx, rz] = fields;
    if (!text(name) || !point(x, z)) throw Error('Invalid sightseeing spot');
    const place = { name, x, z }, end = findDock(points, rx, rz);
    const out = distance(station, place), back = distance(place, end);
    if (out < 250 || out > 5000 || back > out) throw Error('Invalid outing distance');
    return { place, end, out, back };
  });
  const stops = boardings.map(fields => {
    if (!Array.isArray(fields) || fields.length !== 7) throw Error('Invalid bus stop');
    const [name, x, z, no, next, days, est] = fields;
    const stop = { name, x, z };
    if (!text(name) || !point(x, z) || distance(stop, station) > 401 ||
        !text(no) || !text(next) || !Number.isInteger(days) || days < 1 || days > 7 ||
        ![0, 2, 4, 6].includes(est)) throw Error('Invalid boarding');
    return { stop, no, next, days, est };
  });
  return { area, outings, stops };
}
