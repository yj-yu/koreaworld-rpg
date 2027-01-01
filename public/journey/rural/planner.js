import { cargoName, methods, permitted, readyDay, withinShift } from './packing.js';
import { marketHours, daily, dailyRange, estimate, routeMetres } from './daily.js';
import { apcs } from './jeju.js';
import { distance, source, regions, route } from './places.js';
import { loadLimit, channels } from './ledger.js';
import { crew } from './crew.js';
import { goods } from './products.js';

// A quote has to use a day on which the buyer accepts the cargo. The same
// rule works for a prospective order and an existing consignment. This does
// not reserve stock or promise an arrival time by road or ferry.
export function quote(lot, env, state) {
  return preview(lot, env, state, route(lot.region, lot.channel));
}

export function preview(lot, env, state, stops, batch, markets, marketStart = lot.day, knownHours) {
  const buyer = stops[stops.length - 1];
  if (!buyer || env.day < lot.day) return null;
  const first = Math.max(env.day, readyDay(lot));
  const hours = knownHours ?? marketHours(buyer, first, first === env.day ? env.hour : 0);
  const atPickup = batch ?? daily(lot.region, lot.crop, lot.day);
  return price(lot, state, { stops, buyer, first, hours }, env.day, atPickup, markets, marketStart);
}

function price(lot, state, target, today, atPickup, markets, marketStart) {
  const { stops, buyer, first, hours, metres } = target;
  const settlement = hours.next ?? first;
  const atSale = markets && (markets[settlement - marketStart] ??= daily(lot.region, lot.crop, settlement));
  const bill = estimate(lot, settlement, state, atPickup, stops, atSale, metres);
  return {
    buyer, settlement, open: first === today && hours.open, start: hours.start, end: hours.end,
    eligible: settlement <= bill.due, ...bill,
  };
}

// Compare holding a specific lot over the next days. Do not replace stored
// goods with a new harvest or award another harvest bonus after a rollover.
export function holdOptions(lot, env, state) {
  // The route and the original harvest are fixed for this one load.
  const stops = route(lot.region, lot.channel);
  if (!stops.length || env.day < lot.day) return [];
  const batch = daily(lot.region, lot.crop, lot.day);
  const first = preview(lot, env, state, stops, batch);
  if (!first?.eligible) return [];
  const options = [first];
  for (let day = first.settlement + 1; day <= first.due; day++) {
    if (first.buyer.digits && !marketHours(first.buyer, day, first.start).open) continue;
    options.push({ ...estimate(lot, day, state, batch, stops), settlement: day });
  }
  return options;
}

export function nearestCentre(position) {
  let id = 21, best = Infinity;
  for (const [key, [lat, lon]] of Object.entries(apcs)) {
    const d = distance(position, { lat, lon });
    if (d < best) { id = Number(key); best = d; }
  }
  return id;
}

// A new pickup is different from holding a lot. Evaluate each day at the
// same KST minute as the current screen, including weekday and shift changes.
export function pickupForecast(region, crop, state, env) {
  const rows = [];
  const batches = dailyRange(region, crop, env.day, 5);
  for (let offset = 0; offset < batches.length; offset++) {
    const batch = batches[offset];
    const day = env.day + offset;
    const then = { ...env, day, month: new Date(day * 86400000).getUTCMonth() + 1 };
    const duty = crew(region, goods[crop], then);
    const { max } = loadLimit(state, region, crop, then, 'plain', batch, duty);
    rows.push({ day, max: day < state.day ? 0 : max, harvest: duty.harvest, ...batch });
  }
  return rows;
}

export function compare(state, env, { region, centre, sort, openOnly, channel, pack = 'plain' } = {}) {
  if (state.lot || state.day > env.day || !Object.prototype.hasOwnProperty.call(methods, pack)) return [];
  const first = readyDay({ day: env.day, pack });
  if (!withinShift(pack, env.hour) || (openOnly && first !== env.day)) return [];
  const results = [];
  for (const [id, place] of Object.entries(regions)) {
    if (region && region !== id) continue;
    const site = id === 'jeju' ? centre ?? nearestCentre(env.position) : 0;
    const approach = distance(env.position, source(id, site));
    // Stops depend on the origin and channel only. Allocate one set per
    // origin, not one per product. No cache survives the comparison.
    // Packing fixes the earliest sale day for every product in this
    // comparison. Reject closed buyers before computing harvests.
    const buyers = [];
    for (const kind of channels) {
      if (channel && kind !== channel) continue;
      const stops = route(id, kind);
      if (!stops.length) continue;
      const buyer = stops[stops.length - 1];
      const hours = marketHours(buyer, first, first === env.day ? env.hour : 0);
      if (openOnly && !hours.open) continue;
      buyers.push({ kind, stops, buyer, first, hours, metres: undefined });
    }
    if (!buyers.length) continue;
    for (const crop of place.crops) {
      if (pack !== 'plain' && !permitted(crop, env.month, pack)) continue;
      const product = daily(id, crop, env.day);
      const duty = crew(id, goods[crop], env);
      const { max } = loadLimit(state, id, crop, env, pack, product, duty);
      if (!max) continue;
      const { harvest } = duty;
      // Only this crop shares forecasts. Payment and freight still
      // depend on the specific buyer and the actor's paid routes.
      const markets = [product];
      for (const target of buyers) {
        const lot = { region: id, crop, channel: target.kind, day: env.day, centre: site, quantity: max, harvest };
        if (pack !== 'plain') lot.pack = pack;
        target.metres ??= routeMetres(id, site, target.stops);
        const bill = price(lot, state, target, env.day, product, markets, env.day);
        if (!bill.eligible) continue;
        const km = (approach + bill.metres) / 1000;
        results.push({
          lot, bill, approach, name: cargoName(lot, product.fresh),
          efficiency: Number.isFinite(km) && km > 0 ? bill.points / km : 0,
        });
      }
    }
  }
  // Native stable sort preserves catalogue order on ties, including unknown
  // positions. Neither coordinates nor prices are persisted by the planner.
  return results.sort((a, b) => {
    if (sort === 'near' && a.approach !== b.approach) return a.approach - b.approach;
    if (sort === 'rate' && a.efficiency !== b.efficiency) return b.efficiency - a.efficiency;
    return b.bill.points - a.bill.points || a.bill.settlement - b.bill.settlement ||
      a.bill.metres - b.bill.metres;
  });
}
