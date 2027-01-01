import { cosLat, haversine, metres } from '../access/ranking.js';

export const pageSize = 5;
const fold = name => name.normalize('NFC').toLowerCase().replace(/[\s()'-]/g, '');

// Only the selected marker needs decimal coordinates. Keep the original
// microdegrees once on the register row instead of two doubles per hit.
class DeskHit {
  constructor(row, at, distance) {
    this.row = row;
    this.at = at;
    this.distance = distance;
  }
  get lat() { return this.row[2] / 1e6; }
  get lon() { return this.row[3] / 1e6; }
}

export function rank(data, stops, selected) {
  const anchors = stops.map(([, , lat, lon]) => [lat, lon, cosLat(lat)]);
  const sorted = data.rows.map(row => {
    const lat = row[2] / 1e6, lon = row[3] / 1e6;
    let best = Infinity, at = -1;
    for (let i = 0; i < anchors.length; i++) {
      if (selected >= 0 && selected !== i) continue;
      const [a, b, cos] = anchors[i];
      const score = haversine(a, b, cos, lat, lon);
      if (score < best) { best = score; at = i; }
    }
    if (at < 0) throw Error('Missing stop');
    return new DeskHit(row, at, metres(best));
  });
  return sorted.sort((a, b) => a.distance - b.distance);
}

export function filter(data, ranked, { language = -1, allYear = false, hours = 0, query = '' }, display) {
  const token = fold(query);
  return ranked.filter(hit => {
    const row = hit.row;
    if (language >= 0 && row[5][language] !== 'Y') return false;
    if (allYear && !row[8]) return false;
    if (hours) {
      // No month boundaries are published, so use the season chosen by
      // the player. The closing time is exclusive.
      const pair = data.hours[row[hours <= 2 ? 6 : 7]];
      const minute = hours % 2 ? 540 : 1020;
      if (!pair || pair[0] > minute || pair[1] <= minute) return false;
    }
    if (!token) return true;
    const district = data.districts[row[0]];
    hit.local ??= fold(district + ' ' + row[1]);
    if (hit.local.includes(token)) return true;
    if (!/[a-z]/.test(token)) return false;
    hit.translated ??= fold(display(district) + ' ' + display(row[1]));
    return hit.translated.includes(token);
  });
}

const clock = n => String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
export function range(pair, missing) {
  return pair ? clock(pair[0]) + ' ~ ' + clock(pair[1]) : missing;
}

export function exact(ranked, item) {
  const [, kind, name, lat, lon] = item.row;
  return kind === 'info' && ranked.find(hit => hit.row[1] === name &&
    hit.row[2] === Math.round(lat * 1e6) && hit.row[3] === Math.round(lon * 1e6));
}
