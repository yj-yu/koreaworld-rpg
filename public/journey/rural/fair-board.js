import { crew } from './crew.js';
import { daily, marketHours } from './daily.js';
import { apcs } from './jeju.js';
import { loadLimit } from './ledger.js';
import { methods, readyDay } from './packing.js';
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
      !Object.prototype.hasOwnProperty.call(regions, region) || !regions[region].crops.includes(crop) ||
      typeof pack !== 'string' || !Object.prototype.hasOwnProperty.call(methods, pack)) return [];
  const centre = region === 'jeju' ? choice.centre ?? nearestCentre(env.position) : 0;
  if (region === 'jeju' && (!Number.isInteger(centre) || !Object.prototype.hasOwnProperty.call(apcs, centre))) return [];

  const duty = crew(region, goods[crop], env);
  const batch = daily(region, crop, env.day);
  const { max } = loadLimit(state, region, crop, env, pack, batch, duty);
  const quantity = choice.quantity ?? Math.max(1, max);
  if (!Number.isSafeInteger(quantity) || quantity <= 0 || quantity > 12) return [];
  // One crop and release date per picker. Buyers settling on the same day
  // share a production forecast, never a freight allowance or a receipt.
  const markets = [batch];
  // This load has one pickup date and packing delay. A market's open
  // hours and next session depend only on its set of calendar digits.
  const ready = readyDay({ pack, day: env.day });
  const hour = ready === env.day ? env.hour : 0;
  const sessions = new Map();
  const rows = [];
  for (const { channel, stop } of fairOptions(region)) {
    const lot = { region, crop, centre, channel, quantity, day: env.day, harvest: duty.harvest };
    if (pack !== 'plain') lot.pack = pack;
    let mask = 0;
    for (const digit of stop.digits) mask |= 1 << digit;
    let hours = sessions.get(mask);
    if (!hours) {
      hours = marketHours(stop, ready, hour);
      sessions.set(mask, hours);
    }
    const bill = preview(lot, env, state, fairStops(region, stop), batch, markets, env.day, hours);
    if (!bill) continue;
    const status = !bill.eligible ? 'late' : bill.open ? 'open' : 'closed';
    rows.push({ channel, stop, lot, bill, status, max, selectable: bill.eligible && quantity <= max });
  }
  return rows.sort(priority);
}
