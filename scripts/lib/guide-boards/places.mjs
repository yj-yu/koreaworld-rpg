// What a direction sign can name outside Seoul: cities and counties, districts of the metropolitan cities, towns and
// neighbourhoods. Names and points come from files of the repository (public/data/gov/korea-gov.json: Wikidata coordinates,
// CC0; public/data/kr-dong-points.json: administrative units, a few representative points each). The point a name stands for
// is an estimate: the middle point of the unit, for a county its seat town, for a metropolitan city the mean of its districts.
// Place: { ko, en, x, z, kind, pop }. kind: 4 metropolitan city, 3 city or county, 2 district or town (읍, 구), 1 면 or 동
import fs from 'node:fs';
import path from 'node:path';
import { romanizeKo } from '../../../src/road-name-roman.js';

export const english = ko => { const s = romanizeKo(ko).replace(/\s+/g, ' '); return s[0].toUpperCase() + s.slice(1); };
// 관저동 reads Gwanjeo-dong
const dongEnglish = ko => /..동$/.test(ko) ? english(ko.slice(0, -1)) + '-dong' : english(ko);
const METRO = { 부산: 1, 대구: 1, 인천: 1, 광주: 1, 대전: 1, 울산: 1 };
// 금산면 reads 금산 on a sign. Two syllables stay at least (중구, 남면)
export const shortName = name => [...name].length > 2 ? name.replace(/(특별자치시|시|군|구|읍|면)$/, '') : name;

// [{ gu, dong, lat, lon, sido }]: the point of a unit nearest to the mean of its points
export function unitPoints(d) {
  const u = Uint8Array.from(Buffer.from(d.p, 'base64')), p = new Uint16Array(u.buffer), sets = d.names.map(() => []);
  for (let i = 0; i + 2 < p.length; i += 3) sets[p[i + 2]].push([33 + p[i] / 1e4, 124 + p[i + 1] / 8000]);
  return d.names.flatMap((s, i) => {
    const [sido, gu, dong] = s.split('|'), P = sets[i];
    if (!P.length) return [];
    const la = P.reduce((a, q) => a + q[0], 0) / P.length, lo = P.reduce((a, q) => a + q[1], 0) / P.length, d2 = q => (q[0] - la) ** 2 + ((q[1] - lo) * .8) ** 2;
    const [lat, lon] = P.reduce((a, q) => d2(q) < d2(a) ? q : a);
    return [{ sido: d.sido[+sido], gu, dong, lat, lon }];
  });
}

export function readPlaces(root, { lat: la0, lon: lo0, kx, kz }) {
  const read = f => JSON.parse(fs.readFileSync(path.join(root, f), 'utf8')), out = [];
  const add = (name, lat, lon, kind, pop) => out.push({ ko: name, en: kind === 1 ? dongEnglish(name) : english(name), x: (lon - lo0) * kx, z: -(lat - la0) * kz, kind, pop });
  const units = read('public/data/gov/korea-gov.json').units, points = unitPoints(read('public/data/kr-dong-points.json')), seats = new Set();
  const metro = new Map();
  for (const u of units) {
    if (u.short === '서울') continue;
    const city = u.short === '전남광주' && u.type === '구' ? '광주' : u.short;
    if (u.type === '구') {
      if (METRO[city]) { const m = metro.get(city) || [0, 0, 0]; metro.set(city, [m[0] + u.lat * u.pop, m[1] + u.lon * u.pop, m[2] + u.pop]); }
      add(shortName(u.name), u.lat, u.lon, 2, u.pop);
      continue;
    }
    // a county's coordinates can lie in its hills: its seat is the town of the same name
    const ko = shortName(u.name), seat = u.type === '군' && points.find(p => p.gu === u.name && p.dong === ko + '읍');
    if (seat) seats.add(seat);
    add(ko, seat ? seat.lat : u.lat, seat ? seat.lon : u.lon, 3, u.pop);
  }
  for (const [city, [a, b, n]] of metro) add(city, a / n, b / n, 4, n);
  for (const p of points) {
    if (p.sido === '서울' || seats.has(p) || /[^가-힣]/.test(p.dong)) continue;
    add(shortName(p.dong), p.lat, p.lon, p.dong.endsWith('읍') ? 2 : 1, 0);
  }
  return out;
}
