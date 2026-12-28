// Aggregate game harvests by the wholesale destination used for actual
// contracts. Never add crate counts across products with different weights.
import { daily, marketHours } from './daily.js';
import { goods, season } from './products.js';
import { regions, route, islandRuns, source, distance } from './places.js';
import { nearestCentre } from './planner.js';

function empty() {
  return { output:0, carry:0, loss:0, fresh:0, remaining:0, origins:0, delivered:0 };
}

function add(target, line) {
  for (const key of Object.keys(target)) target[key] += line[key] || 0;
}

// The preview is read-only. No award, real-time stock lock or network request.
export function outlook(state, env, { buyer, sector, crop, offset = 0 } = {}) {
  if (!Number.isInteger(offset) || offset < 0 || offset > 6) return null;
  const day = env.day + offset;
  if (!Number.isSafeInteger(day) || day < 0 || day >= 2932896) return null;
  const summary = empty(), areas = [], hubs = new Map();
  for (const [id, place] of Object.entries(regions)) {
    if (buyer && buyer !== place.buyer) continue;
    const totals = empty(), products = [];
    for (const key of place.crops) {
      const product = goods[key];
      if ((crop && crop !== key) || (sector && product.sector !== sector)) continue;
      const data = daily(id, key, day);
      const used = day === state.day ? state.claimed[id + '/' + key] || 0 : 0;
      const gross = {
        output:data.output * product.kg,
        carry:data.carry * product.kg,
        loss:data.loss * product.kg,
        fresh:data.fresh ? data.output * product.kg : 0,
        remaining:day < state.day ? 0 : Math.max(0, data.allocation - used) * product.kg,
      };
      add(totals, gross);
      products.push({ key, name:data.name, price:data.price, kg:product.kg, ...gross });
    }
    if (!products.length) continue;
    totals.origins = 1;
    totals.delivered = state.stats[id]?.loads ? 1 : 0;
    add(summary, totals);
    const hub = hubs.get(place.buyer) ?? empty();
    add(hub, totals);
    hubs.set(place.buyer, hub);
    const centre = id === 'jeju' ? nearestCentre(env.position) : 0;
    const metres = distance(env.position, source(id, centre));
    const fair = route(id, 'fair').at(-1);
    const hours = fair?.digits ? marketHours(fair, day, env.hour) : null;
    areas.push({ id, centre, metres, totals, products, fair, hours, island:!!islandRuns[id] });
  }
  return { day, summary, areas, hubs };
}

export function rankAreas(areas, order) {
  const rows = areas.slice();
  function byDistance(a, b) {
    return a.metres - b.metres || a.id.localeCompare(b.id);
  }
  return rows.sort((a, b) => {
    if (order === 'near') return byDistance(a, b);
    if (order === 'new') return a.totals.delivered - b.totals.delivered || byDistance(a, b);
    if (order === 'fair') return Number(!!b.hours?.open) - Number(!!a.hours?.open) ||
      (a.hours?.next ?? Infinity) - (b.hours?.next ?? Infinity) || byDistance(a, b);
    const key = ['fresh', 'remaining', 'loss'].includes(order) ? order : 'output';
    return b.totals[key] - a.totals[key] || byDistance(a, b);
  });
}

// Seasonal exposure counts origin/product pairs, not tonnage. No daily
// weather or production loop over all months.
export function seasonBreadth(buyer, sector, crop) {
  const months = Array(12).fill(0);
  for (const place of Object.values(regions)) {
    if (buyer && buyer !== place.buyer) continue;
    for (const key of place.crops) {
      if ((crop && crop !== key) || (sector && goods[key].sector !== sector)) continue;
      for (let m = 1; m <= 12; m++) if (season(goods[key], m)) months[m - 1]++;
    }
  }
  return months;
}
