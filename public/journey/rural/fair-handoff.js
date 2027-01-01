import { MARKET_DATA } from '../market-data.js';
import { stallFor } from './fair-sites.js';
import { distance } from './places.js';

// The optional countryside theme publishes today() as a read-only query.
// Its near() path would instead move focus and start loading market pitches.
// Only use the result when the driver is already at the corresponding market.
// Keep the saved destination, prices, distance bonus and navigation unchanged.
export function handoffPoint(stop, env, radius) {
  const { game, position, day } = env;
  if (!stop.digits || !position || distance(position, stop) <= radius) return stop;
  const date = new Date(day * 86400000).getUTCDate();
  if (!stop.digits.includes(date % 10)) return stop;
  const province = stop.sido || MARKET_DATA.markets.find(([name]) => name === stop.name)?.[1];
  if (!province) return stop;

  // Alternate fairs already use the stall position. For a primary buyer
  // use the same shipped location even before the optional theme starts.
  if (!stop.sido) {
    const stall = stallFor(stop, province);
    if (stall && distance(position, stall) <= radius) return stall;
  }
  const service = game?.scene?.userData?.fiveDays;
  const origin = game?.manifest?.origin;
  if (typeof service?.today !== 'function' || !origin || !(origin.kx > 0 && origin.kz > 0)) return stop;
  const x = (position.lon - origin.lon) * origin.kx;
  const z = (origin.lat - position.lat) * origin.kz;
  if (!Number.isFinite(x) || !Number.isFinite(z)) return stop;
  try {
    const market = service.today(x, z, date, radius);
    if (market?.name !== stop.name || market.sido !== province ||
        !Array.isArray(market.days) || market.days.length !== stop.digits.length ||
        !stop.digits.every(digit => market.days.includes(digit)) ||
        !Number.isFinite(market.x) || !Number.isFinite(market.z)) return stop;
    const point = {
      name: stop.name,
      lat: origin.lat - market.z / origin.kz,
      lon: origin.lon + market.x / origin.kx,
    };
    return distance(position, point) <= radius ? point : stop;
  } catch {
    // A theme can be unavailable during a world change. The original
    // collection area remains usable without that optional integration.
    return stop;
  }
}
