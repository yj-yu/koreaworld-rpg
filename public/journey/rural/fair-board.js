import { crew } from './crew.js';
import { daily } from './daily.js';
import { apcs } from './jeju.js';
import { loadLimit } from './ledger.js';
import { methods } from './packing.js';
import { fairOptions, fairStops, regions } from './places.js';
import { nearestCentre, preview } from './planner.js';
import { goods } from './products.js';

// A dispatch compares buyers for one specific load. Do not let a later
// high-paying fair displace a buyer open now, or recommend spoiled cargo.
function priority(a, b) {
  const x = a.bill, y = b.bill;
  return Number(y.eligible) - Number(x.eligible) ||
    Number(y.open) - Number(x.open) ||
    x.settlement - y.settlement ||
    y.points - x.points ||
    x.metres - y.metres;
}

// Called on demand by the fair picker. Nothing is reserved and the list
// does not survive a change of actor, date, packing method or pickup site.
// An out-of-range player can still compare destinations before travelling.
export function fairBoard(state, env, choice = {}) {
  const { region, crop, pack = 'plain' } = choice;
  if (state.lot || state.day > env.day || typeof region !== 'string' ||
      !Object.hasOwn(regions, region) || !regions[region].crops.includes(crop) ||
      typeof pack !== 'string' || !Object.hasOwn(methods, pack)) return [];
  const centre = region === 'jeju' ? choice.centre ?? nearestCentre(env.position) : 0;
  if (region === 'jeju' && (!Number.isInteger(centre) || !Object.hasOwn(apcs, centre))) return [];

  const duty = crew(region, goods[crop], env);
  const batch = daily(region, crop, env.day);
  const { max } = loadLimit(state, region, crop, env, pack, batch, duty);
  const quantity = choice.quantity ?? Math.max(1, max);
  if (!Number.isSafeInteger(quantity) || quantity <= 0 || quantity > 12) return [];
  // One crop and release date per picker. Buyers settling on the same day
  // share a production forecast, never a freight allowance or a receipt.
  const markets = [batch];
  const rows = [];
  for (const { channel, stop } of fairOptions(region)) {
    // The stop is a picker snapshot, but its date digits belong to the
    // catalogue. Keep edits to a preview out of future orders.
    stop.digits = stop.digits.slice();
    const lot = { region, crop, centre, channel, quantity, day: env.day, harvest: duty.harvest };
    if (pack !== 'plain') lot.pack = pack;
    const bill = preview(lot, env, state, fairStops(region, stop), batch, markets);
    if (!bill) continue;
    const status = !bill.eligible ? 'late' : bill.open ? 'open' : 'closed';
    rows.push({ channel, stop, lot, bill, status, max, selectable: bill.eligible && quantity <= max });
  }
  return rows.sort(priority);
}
