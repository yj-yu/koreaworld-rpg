// The throw process needs the same site identity as a daily replay without
// loading the population and economy modules.
import world from '../../world.json' with { type: 'json' };

export const worldId = world.id, version = 1;

export function checkHeader(input) {
  if (input?.schema !== version || input.world !== worldId) throw Error('unknown world or schema');
}

export function checkTile(tile) {
  if (!Array.isArray(tile) || tile.length !== 2 || !Number.isSafeInteger(tile[0]) || !Number.isSafeInteger(tile[1]))
    throw Error('invalid 500 m tile');
}

// A terrain tile contains four population cells. Floor is significant north
// of the origin, where cell -15 belongs to terrain tile -8.
export function replaySite(input, area) {
  checkHeader(input);
  checkTile(input.tile);
  const { anchor, origin } = area ?? {};
  const [x, z] = input.tile.map(i => Math.floor(i / 2));
  // Browser comparisons supply only the local projection. A staged file
  // must also identify the same world, schema and terrain tile.
  if (area && ['world', 'schema', 'tile'].some(k => Object.hasOwn(area, k))) {
    checkHeader(area);
    if (!Array.isArray(area.tile) || area.tile.length !== 2 || area.tile[0] !== x || area.tile[1] !== z)
      throw Error('mismatched terrain tile');
  }
  if (!Array.isArray(anchor) || anchor.length !== 3 || anchor[0] !== x * 1000 || anchor[1] !== 0 || anchor[2] !== z * 1000)
    throw Error('invalid terrain anchor');
  if (!origin || ![origin.lat, origin.lon, origin.kx, origin.kz].every(Number.isFinite) ||
      origin.kx <= 0 || origin.kz <= 0 || Math.abs(origin.lat) > 90 || Math.abs(origin.lon) > 180)
    throw Error('invalid terrain origin');
  const lat = origin.lat - (anchor[2] + 500) / origin.kz;
  const lon = origin.lon + (anchor[0] + 500) / origin.kx;
  if (Math.abs(lat) > 90 || Math.abs(lon) > 180) throw Error('invalid terrain centre');
  return { lat, lon };
}
