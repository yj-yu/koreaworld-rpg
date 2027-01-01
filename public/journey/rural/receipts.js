import { freightKey } from './fair-sites.js';
import { methods, packable, readyDay, storage } from './packing.js';
import { goods } from './products.js';
import { regions, islandRuns, route } from './places.js';
import { daily, production } from './daily.js';
import { apcs } from './jeju.js';

export const receiptLimit = 12;
const routeLimit = 3 * Object.keys(regions).length;
const validRoute = (region, channel) => Object.prototype.hasOwnProperty.call(regions, region) &&
  (channel === 'fair' || channel === 'wholesale' || channel === 'island' && Object.prototype.hasOwnProperty.call(islandRuns, region));
const count = value => Number.isSafeInteger(value) && value >= 0;
const knownCrop = (region, crop) => Object.prototype.hasOwnProperty.call(regions, region) && regions[region].crops.includes(crop);

// Paid amounts are snapshots. In particular, an older sale must not change
// when the production model or the date of the next market changes.
function validReceipt(row, state) {
  if (!row || typeof row.region !== 'string' || !knownCrop(row.region, row.crop) ||
      !route(row.region, row.channel).length || !Object.prototype.hasOwnProperty.call(state.stats, row.region)) return false;
  if (row.region === 'jeju' ? !count(row.centre) || !Object.prototype.hasOwnProperty.call(apcs, row.centre) : row.centre !== 0) return false;
  const { quantity, unit, freight, harvest, commission, pickup, settled, quality, metres, fresh, kg } = row;
  if (![quantity, unit, freight, harvest, commission, pickup, settled, quality, metres, kg].every(count)) return false;
  if (row.pack !== undefined) {
    if (!packable(row.crop, pickup, 40, row.pack) || !fresh ||
        quantity > methods[row.pack].quota || kg !== goods[row.crop].kg * quantity) return false;
    const lot = { ...row, day: pickup };
    const terms = storage(lot, goods[row.crop].life, settled);
    if (settled < readyDay(lot) || settled > terms.due ||
        quality !== Math.round(terms.quality * 100)) return false;
  }
  return quantity > 0 && quantity <= 12 && unit > 0 && unit <= 1000000 && kg > 0 && kg <= 120 &&
    quality <= 100 && pickup <= settled && settled <= state.day && typeof fresh === 'boolean' &&
    commission === Math.floor(unit * quantity / 1000) && (harvest === 0 || harvest === 2 * quantity) &&
    freight <= 1 + Math.floor(metres / 3000);
}

export const paidPoints = row => row.commission + row.harvest + row.freight;

// Optional fields allow a v1 actor with an in-flight load to finish without
// a migration write. No receipts are invented for old aggregate totals.
export function validHistory(state) {
  const { paidRoutes = [], receipts = [], fulfilled = {} } = state;
  if (!Array.isArray(paidRoutes) || paidRoutes.length > routeLimit ||
      new Set(paidRoutes).size !== paidRoutes.length) return false;
  for (const key of paidRoutes) {
    if (typeof key !== 'string') return false;
    const [region, channel, extra] = key.split('/');
    if (extra !== undefined || !validRoute(region, channel)) return false;
  }
  if (!Array.isArray(receipts) || receipts.length > receiptLimit) return false;
  if (!fulfilled || typeof fulfilled !== 'object' || Array.isArray(fulfilled)) return false;
  const shipped = new Map();
  let previous = state.day;
  const totals = {};
  const used = {};
  if (state.lot?.pack && state.lot.day === state.day && typeof state.lot.pack === 'string' &&
      Object.prototype.hasOwnProperty.call(methods, state.lot.pack)) used[state.lot.pack] = state.lot.quantity;
  for (const row of receipts) {
    if (!validReceipt(row, state) || row.settled > previous) return false;
    if (row.settled === state.day && !paidRoutes.includes(freightKey(row.region, row.channel))) return false;
    if (row.pack && row.pickup === state.day) {
      used[row.pack] = (used[row.pack] || 0) + row.quantity;
      if (!(used[row.pack] <= state.packing?.[row.pack])) return false;
    }
    // The receipt window may omit older sales. Only require the units
    // still visible here, and use the pickup date even after a delayed sale.
    if (row.pickup >= state.day - 6) {
      const key = row.pickup + '/' + row.region + '/' + row.crop;
      const units = (shipped.get(key) || 0) + row.quantity;
      if (!(units <= fulfilled[key])) return false;
      shipped.set(key, units);
    }
    const sum = totals[row.region] ??= { points: 0, kg: 0, loads: 0 };
    sum.points += paidPoints(row);
    sum.kg += row.kg;
    sum.loads++;
    const lifetime = state.stats[row.region];
    if (sum.points > lifetime.points || sum.kg > lifetime.kg || sum.loads > lifetime.loads) return false;
    previous = row.settled;
  }
  for (const [key, quantity] of Object.entries(fulfilled)) {
    const [date, region, crop, extra] = key.split('/');
    const day = Number(date);
    if (extra !== undefined || !count(day) || String(day) !== date || day < state.day - 6 ||
        day > state.day || !knownCrop(region, crop) || !count(quantity) || quantity > 12) return false;
    if (day === state.day) {
      // Returns keep their allocation, so claims can exceed these two
      // quantities. At midnight claims reset but delivery history remains.
      const lot = state.lot;
      const pending = lot?.day === day && lot.region === region && lot.crop === crop ? lot.quantity : 0;
      if (quantity + pending > (state.claimed[region + '/' + crop] || 0)) return false;
    }
  }
  return true;
}

export function rotateHistory(state, day) {
  if (state.day === day) return {};
  const fulfilled = {};
  for (const [key, units] of Object.entries(state.fulfilled || {})) {
    if (Number(key.split('/')[0]) >= day - 6) fulfilled[key] = units;
  }
  return { paidRoutes: [], fulfilled };
}

export function settlement(state, lot, bill) {
  const { region, crop, centre, quantity, channel } = lot;
  const { freight, commission, harvest, unit } = bill;
  const key = freightKey(region, channel);
  const receipt = {
    region, crop, centre, quantity, channel, pickup: lot.day, settled: state.day,
    kg: goods[crop].kg * quantity, fresh: daily(region, crop, lot.day).fresh,
    metres: Math.round(bill.metres), quality: Math.round(bill.quality * 100),
    unit, freight, commission, harvest,
  };
  if (lot.pack) receipt.pack = lot.pack;
  const receipts = [receipt, ...(state.receipts || []).slice(0, receiptLimit - 1)];
  const paidRoutes = bill.repeated ? state.paidRoutes : [...(state.paidRoutes || []), key];
  const fulfilled = { ...state.fulfilled };
  if (lot.day >= state.day - 6) {
    const id = lot.day + '/' + region + '/' + crop;
    fulfilled[id] = (fulfilled[id] || 0) + quantity;
  }
  return { receipts, paidRoutes, fulfilled };
}

// Attribute delivered units to their release date. This puts the numerator
// and denominator in the same week even when a driver waited several days.
export function week(state, region, crop, today) {
  const rows = [];
  let released = 0, shipped = 0, lost = 0;
  for (let day = today - 6; day <= today; day++) {
    const { output, loss } = production(region, crop, day);
    const delivered = state.fulfilled?.[day + '/' + region + '/' + crop] || 0;
    const kg = goods[crop].kg;
    rows.push({ day, released: output * kg, shipped: delivered * kg });
    released += output * kg;
    lost += loss * kg;
    shipped += delivered * kg;
  }
  return { rows, released, shipped, lost, share: released ? shipped / released : 0 };
}
