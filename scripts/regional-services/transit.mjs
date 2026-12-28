import { readFileSync } from 'node:fs';

// See build-korea-bus-stops.mjs. MOLIT and TS data with OSM via Overture (ODbL) gaps. These are
// the modeled roadside shelters in the game, not surveyed boarding points.
const root = new URL('../../public/', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const tileSize = 16000;
const pairRadius = 60;

function stopName(value) {
  if (typeof value !== 'string') return;
  const label = value.normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!/\p{L}/u.test(label) || /[<>\p{Cc}\p{Cf}]/u.test(label)) return;
  const compact = label.replaceAll(' ', '');
  if (/미정차|무정차|폐쇄|폐지|미운행|미사용정류장/.test(compact)) return;
  if (/^(?:[\d-]*버스정류장|정류장|임시정류장|미상|unknown|busstop)$/i.test(compact)) return;
  return label;
}

// Match by name across tile boundaries. Keep one real shelter of a pair
// rather than averaging their positions, which can put a pin in traffic.
// Compare only against retained positions so a chain cannot erase a village.
export function* busPlaces(tiles) {
  const accepted = new Map();
  for (const { gx, gz, rows } of tiles) {
    for (const [dx, dz, , , raw] of rows) {
      const name = stopName(raw);
      if (!name) continue;
      if (!Number.isSafeInteger(dx) || !Number.isSafeInteger(dz)) {
        throw new Error(`Invalid bus coordinates in bs_${gx}_${gz}`);
      }
      const x = dx / 10, z = dz / 10;
      // The source tile is chosen before the road snap and clearance shift.
      const limit = tileSize / 2 + 64;
      if (Math.abs(x - (gx + .5) * tileSize) > limit ||
          Math.abs(z - (gz + .5) * tileSize) > limit) {
        throw new Error(`Bus shelter outside bs_${gx}_${gz}`);
      }
      const key = name.replaceAll(' ', '').toLowerCase();
      const nearby = accepted.get(key) || [];
      if (nearby.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 <= pairRadius ** 2)) continue;
      nearby.push({ x, z });
      accepted.set(key, nearby);
      yield { name, x, z, kind: 'bus', source: 'busStops' };
    }
  }
}

function* readTiles() {
  const { k, src } = json('data/korea-bus-stops.json');
  if (!Array.isArray(k) || !k.length || k.length % 2 || !k.every(Number.isSafeInteger) ||
      !/^국토교통부 .*한국교통안전공단 .*OSM via Overture .*\(ODbL\)/.test(src)) {
    throw new Error('Unexpected regional bus manifest or source');
  }

  for (let i = 0; i < k.length; i += 2) {
    const gx = k[i], gz = k[i + 1];
    yield { gx, gz, rows: json(`korea/bs_${gx}_${gz}.json`) };
  }
}

export async function* transit() {
  yield* busPlaces(readTiles());
}
