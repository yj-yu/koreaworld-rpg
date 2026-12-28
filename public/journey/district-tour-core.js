import { loopLen, MIN_STOPS, MAX_STOPS } from './tour-core.js';
import { districtRows } from './district-tour-data.js';

const icons = { p: '📸', f: '🍲', l: '📍', tree: '🌳', h: '🏛️' };

export function projectCircuit(row, city, toXZ) {
  if (!city || city.id !== row[0] || row.length <= MIN_STOPS || row.length > MAX_STOPS + 1) {
    throw Error('Invalid district tour');
  }
  const stops = [];
  for (let i = 1; i < row.length; i++) {
    const [name, kind, lat, lon] = row[i];
    const [x, z] = toXZ(lat, lon);
    if (!name || !Object.hasOwn(icons, kind) || !Number.isFinite(x + z)) throw Error('Invalid district stop');
    stops.push({ name, kind, icon: icons[kind], x, z });
  }
  return { id: 'district:' + city.id, city: city.name, stops, len: loopLen(stops) };
}

// Resume exactly one course. Do not keep a projected national catalogue after close.
export function resolveDistrict(id, cities, toXZ) {
  if (id?.startsWith('district:walk:')) {
    return import('./district-walk-core.js').then(mod => mod.resolveWalk(id, cities, toXZ));
  }
  const city = cities.find(c => 'district:' + c.id === id);
  if (!city) return null;
  const row = districtRows().find(r => r[0] === city.id);
  return row ? projectCircuit(row, city, toXZ) : null;
}

export function circuitIndex(cities, position, toXZ, done) {
  const byId = new Map(cities.map(city => [city.id, city]));
  return districtRows().map(row => {
    const city = byId.get(row[0]);
    if (!city) throw Error('Unknown district');
    const [x, z] = toXZ(row[1][2], row[1][3]);
    return {
      row, city, province: city.id.split(' ')[0], completed: !!done['district:' + city.id],
      distance: Math.hypot(x - position.x, z - position.z),
    };
  }).sort((a, b) => a.distance - b.distance);
}

const fold = s => s.normalize('NFC').toLowerCase().replace(/[\s'-]/g, '');

export function filterCircuits(index, { province, status, query }, en) {
  const term = fold(query);
  return index.filter(entry => {
    if (province && entry.province !== province) return false;
    if (status && (status === 'done') !== entry.completed) return false;
    if (!term) return true;
    const matches = text => fold(text).includes(term) || fold(en(text)).includes(term);
    return matches(entry.city.id) || matches(entry.city.name) ||
      entry.row.some((stop, i) => i > 0 && matches(stop[0]));
  });
}
