import { methods, methodOf, permitted, withinShift, packable, supplies, validSupplies, readyDay, crateKg } from './packing.js';
import { goods } from './products.js';
import { crew } from './crew.js';
import { regions, source, route, routeEnd, distance } from './places.js';
import { handoffPoint } from './fair-handoff.js';
import { apcs } from './jeju.js';
import { daily, invoice, marketHours } from './daily.js';
import { validHistory, rotateHistory, settlement } from './receipts.js';

export const radius = 170;
export const channels = ['wholesale', 'fair', 'island'];
const count = value => Number.isSafeInteger(value) && value >= 0;
const validDay = value => count(value) && value < 2932896;
const object = value => value && typeof value === 'object' && !Array.isArray(value);
const pair = (region, crop) => typeof region === 'string' && Object.prototype.hasOwnProperty.call(regions, region)
  && regions[region].crops.includes(crop);

export function capacity(mode, crop, pack = 'plain') {
  const kg = { foot: 10, cycle: 20, drive: 120 };
  return Math.min(12, Math.floor((Object.prototype.hasOwnProperty.call(kg, mode) ? kg[mode] : 0) / crateKg(crop, pack)));
}

function validLot(lot) {
  if (!object(lot) || !pair(lot.region, lot.crop) || !validDay(lot.day)) return false;
  if (lot.region === 'jeju' ? !count(lot.centre) || !Object.prototype.hasOwnProperty.call(apcs, lot.centre) : lot.centre !== 0) return false;
  if (!count(lot.stage) || lot.stage >= route(lot.region, lot.channel).length) return false;
  if (lot.pack !== undefined &&
      (!packable(lot.crop, lot.day, lot.slot, lot.pack) || lot.harvest === undefined ||
       lot.quantity > methods[lot.pack].quota)) return false;
  if (lot.harvest !== undefined) {
    const { harvest, slot, day, crop, region } = lot;
    if (typeof harvest !== 'boolean' || !count(slot) || slot >= 96) return false;
    if (harvest && !crew(region, goods[crop], {
      day, month: new Date(day * 86400000).getUTCMonth() + 1,
      hour: Math.floor(slot / 4), minute: slot % 4 * 15,
    }).harvest) return false;
  }
  return count(lot.quantity) && lot.quantity > 0 &&
    lot.quantity <= daily(lot.region, lot.crop, lot.day).allocation;
}

// A bookmark contains only a route and time. No payment, inventory or
// projected price goes into the save. Future versions may add opaque fields.
function validPlan(plan) {
  if (!object(plan) || !pair(plan.region, plan.crop) || !validDay(plan.day)) return false;
  if (!count(plan.slot) || plan.slot >= 96) return false;
  if (!packable(plan.crop, plan.day, plan.slot, methodOf(plan))) return false;
  if (!route(plan.region, plan.channel).length) return false;
  return plan.region === 'jeju' ? count(plan.centre) && Object.prototype.hasOwnProperty.call(apcs, plan.centre) : plan.centre === 0;
}

export function blank() {
  return { rev: 0, day: 0, lot: null, claimed: {}, points: 0, stats: {} };
}

export function valid(state) {
  if (!object(state) || !validDay(state.day) || !count(state.rev) || !count(state.points)) return false;
  if (!object(state.claimed) || !object(state.stats)) return false;
  if (state.plan != null && !validPlan(state.plan)) return false;
  for (const [key, units] of Object.entries(state.claimed)) {
    const [region, crop, extra] = key.split('/');
    if (extra !== undefined || !pair(region, crop) || !count(units) ||
        units > daily(region, crop, state.day).allocation) return false;
  }
  let balance = 0;
  for (const [region, totals] of Object.entries(state.stats)) {
    if (!Object.prototype.hasOwnProperty.call(regions, region) || !object(totals) ||
        ![totals.loads, totals.kg, totals.points].every(count)) return false;
    balance += totals.points;
  }
  if (balance !== state.points || !validSupplies(state) || !validHistory(state)) return false;
  if (state.farm !== undefined && !validFarm(state.farm, state.day, state.lot)) return false;
  if (state.lot === null) return true;
  const lot = state.lot;
  return validLot(lot) && lot.day <= state.day &&
    (!lot.pack || lot.day < state.day || state.packing?.[lot.pack] >= lot.quantity) &&
    (lot.day < state.day || state.claimed[lot.region + '/' + lot.crop] >= lot.quantity);
}

export function available(state, region, crop, env, pack = 'plain') {
  return loadLimit(state, region, crop, env, pack, daily(region, crop, env.day), crew(region, goods[crop], env));
}

export function loadLimit(state, region, crop, env, pack, batch, duty) {
  const { day, mode } = env;
  const used = day === state.day ? state.claimed[region + '/' + crop] || 0 : 0;
  const remaining = batch.allocation - used;
  if (!permitted(crop, env.month, pack) || !withinShift(pack, env.hour)) return { remaining, max: 0 };
  const { limit } = duty;
  return { remaining, max: Math.min(capacity(mode, crop, pack), limit, remaining, supplies(state, day, pack)) };
}

function reject(error) { return { error }; }

// A restored save may even have the same origin and revision. Compare the
// displayed consignment by value since storage reparses it for each action.
function sameLot(current, shown) {
  return shown && current.region === shown.region && current.crop === shown.crop &&
    current.channel === shown.channel && current.centre === shown.centre &&
    current.stage === shown.stage && current.quantity === shown.quantity &&
    current.day === shown.day && current.slot === shown.slot &&
    current.harvest === shown.harvest && methodOf(current) === methodOf(shown);
}

// Commands are atomic, immutable and bound to the actor, current revision,
// and game date displayed by the panel. Sample the live position on commit.
export function execute(state, cmd, env) {
  if (!valid(state)) return reject('invalid');
  if (!cmd || cmd.actor !== env.actor || cmd.rev !== state.rev || cmd.day !== env.day) return reject('stale');
  const { day, position, hour, mode } = env;
  if (!validDay(day) || day < state.day || !count(hour) || hour > 23 ||
      !count(env.minute ?? 0) || env.minute >= 60 ||
      env.month !== new Date(day * 86400000).getUTCMonth() + 1) return reject('clock');
  const next = { ...state, ...rotateHistory(state, day), rev: state.rev + 1,
    day, claimed: day === state.day ? { ...state.claimed } : {} };
  if (day !== state.day) delete next.packing;
  const { lot } = state;
  if (cmd.type === 'farm') {
    if (lot) return reject('busy');
    if (!pair(cmd.region, cmd.crop)) return reject('invalid');
    if (!(distance(position, source(cmd.region, 0)) <= radius)) return reject('away');
    next.farm = workFarm(state.farm, day, cmd.region, cmd.crop, cmd.work);
    if (!next.farm) return reject('invalid');
  } else if (cmd.type === 'pin') {
    if (lot) return reject('busy');
    if (!validPlan(cmd.plan)) return reject('invalid');
    const { day: plannedDay, region, crop, centre, channel, slot } = cmd.plan;
    if (plannedDay < day || plannedDay > day + 6 ||
        plannedDay === day && slot < hour * 4 + Math.floor((env.minute ?? 0) / 15)) return reject('stale');
    const then = { day: plannedDay, month: new Date(plannedDay * 86400000).getUTCMonth() + 1,
      hour: Math.floor(slot / 4), minute: slot % 4 * 15, mode };
    const pack = methodOf(cmd.plan);
    if (!available(state, region, crop, then, pack).max) return reject('capacity');
    const target = routeEnd(region, channel);
    const ready = readyDay(cmd.plan);
    if (marketHours(target, ready, ready === plannedDay ? then.hour : 0).next >
        invoice({ ...cmd.plan, quantity: 1 }, plannedDay).due) {
      return reject('late');
    }
    next.plan = { day: plannedDay, region, crop, centre, channel, slot };
    if (pack !== 'plain') next.plan.pack = pack;
  } else if (cmd.type === 'unpin') {
    if (!state.plan) return reject('stale');
    delete next.plan;
  } else if (cmd.type === 'take') {
    if (lot) return reject('busy');
    const { region, crop, channel, quantity, centre } = cmd;
    const proposal = { region, crop, channel, quantity, centre, day, stage: 0,
      harvest: cmd.harvest === true, slot: hour * 4 + Math.floor((env.minute ?? 0) / 15) };
    const pack = methodOf(cmd);
    if (pack !== 'plain') proposal.pack = pack;
    if (!validLot(proposal)) return reject('invalid');
    if (distance(position, source(region, centre)) > radius) return reject('away');
    const { max } = available(state, region, crop, env, pack);
    if (quantity > max) return reject('capacity');
    const bill = invoice(proposal, day);
    const target = routeEnd(region, channel);
    if (marketHours(target, bill.ready, bill.ready === day ? hour : 0).next > bill.due) return reject('late');
    const key = region + '/' + crop;
    next.claimed[key] = (next.claimed[key] || 0) + quantity;
    if (pack !== 'plain') next.packing = { ...next.packing,
      [pack]: (next.packing?.[pack] || 0) + quantity };
    if (cmd.fromFarm === true) {
      next.farm = loadFarm(state.farm, proposal);
      if (!next.farm) return reject('capacity');
    }
    next.lot = proposal;
    const plan = state.plan;
    if (plan && day === plan.day && region === plan.region && crop === plan.crop &&
        channel === plan.channel && centre === plan.centre && pack === methodOf(plan)) delete next.plan;
  } else if (!lot) return reject('empty');
  // A restored save can reuse a revision at a different depot. Check the
  // panel's origin even when both consignments share the same destination.
  else if (cmd.region !== undefined && cmd.region !== lot.region) return reject('stale');
  else if (cmd.expectedLot !== undefined && !sameLot(lot, cmd.expectedLot)) return reject('stale');
  else if (cmd.type === 'return') {
    if (state.farm?.cargo) next.farm = finishFarm(state.farm, lot, false);
    // Returning a consignment does not refresh the daily allocation.
    next.lot = null;
  } else if (cmd.type === 'handoff') {
    const stops = route(lot.region, lot.channel);
    const stop = stops[lot.stage];
    if (distance(position, handoffPoint(stop, env, radius)) > radius) return reject('away');
    if (!capacity(mode, lot.crop)) return reject('mode');
    const bill = invoice(lot, day, state);
    if (day < bill.ready) return reject('processing');
    if (day > bill.due) return reject('late');
    if (!marketHours(stop, day, hour).open) return reject('closed');
    if (lot.stage + 1 < stops.length) {
      next.lot = { ...lot, stage: lot.stage + 1 };
    } else {
      const totals = state.stats[lot.region] || { loads: 0, kg: 0, points: 0 };
      const updated = {
        ...totals, loads: totals.loads + 1, kg: totals.kg + goods[lot.crop].kg * lot.quantity,
        points: totals.points + bill.points,
      };
      next.stats = { ...state.stats, [lot.region]: updated };
      if (state.farm?.cargo) next.farm = finishFarm(state.farm, lot, true);
      next.points += bill.points;
      Object.assign(next, settlement(next, lot, bill));
      next.lot = null;
    }
  } else return reject('invalid');
  return valid(next) ? { state: next, earned: next.points - state.points } : reject('invalid');
}

// Keep validation and mutations synchronous, including when a saved shipment
// is opened without visiting the optional farm panel.
// Simulated labor, yields and machine hire, not real rental inventory.
const crops = {
  gimje: ['rice'], pyeongchang: ['corn', 'cabbage'], hoengseong: ['corn', 'beef'],
  goesan: ['corn', 'chili'], uiseong: ['garlic'], namhae: ['garlic'],
  muan: ['onion'], haenam: ['sweetpotato'],
};
const field = ['till', 'sow', 'water', 'weed', 'pick'];
const barn = ['clean', 'feed', 'water', 'check', 'process'];
const bounded = (x, max) => count(x) && x <= max;
const emptyPlot = () => ({ stage: 0, crates: 0, delivered: 0 });
export function supportsFarm(region, crop) {
  return typeof region === 'string' && Object.prototype.hasOwnProperty.call(crops, region) && crops[region].includes(crop);
}

function validFarm(farm, day, lot) {
  if (!object(farm) || !object(farm.plots) || !bounded(farm.day, day) ||
      !bounded(farm.energy, 20) || !bounded(farm.fuel, 4) ||
      (farm.lease !== null && (typeof farm.lease !== 'string' || !Object.prototype.hasOwnProperty.call(crops, farm.lease))) ||
      Boolean(farm.fuel) !== Boolean(farm.lease)) return false;
  for (const [key, p] of Object.entries(farm.plots)) {
    const [region, crop] = key.split('/');
    if (key !== region + '/' + crop || !supportsFarm(region, crop) || !object(p) ||
        !bounded(p.stage, 4) || !bounded(p.crates, 12) ||
        !bounded(p.delivered, Number.MAX_SAFE_INTEGER)) return false;
  }
  if (farm.cargo === null) return true;
  if (!object(lot) || !supportsFarm(lot.region, lot.crop) || !bounded(lot.quantity, 12) || !lot.quantity ||
      farm.cargo !== lot.region + '/' + lot.crop || !Object.prototype.hasOwnProperty.call(farm.plots, farm.cargo)) return false;
  const p = farm.plots[farm.cargo];
  return p.crates + lot.quantity <= 12 && Number.isSafeInteger(p.delivered + lot.quantity);
}

function farmToday(farm, day) {
  if (farm?.day === day) return farm;
  return { plots: farm?.plots ?? {}, cargo: farm?.cargo ?? null, day, energy: 20, lease: null, fuel: 0 };
}

export function inspectFarm(farm, day, region, crop) {
  if (!supportsFarm(region, crop)) return null;
  const f = farmToday(farm, day);
  const p = f.plots[region + '/' + crop] ?? emptyPlot();
  const work = (crop === 'beef' ? barn : field)[p.stage];
  const feed = f.plots['hoengseong/corn']?.crates ?? 0;
  const gain = p.stage === 4 ? (crop === 'beef' ? 2 : 3) : 0;
  const actions = [];
  function offer(id, cost, yieldCount = 0, reason) {
    const blocked = reason || (cost > f.energy ? 'energy' : p.crates + yieldCount > 12 ? 'space' : '');
    actions.push({ id, cost, gain: yieldCount, blocked });
  }
  offer(work, work === 'till' || work === 'pick' ? 3 : 1, gain, work === 'feed' && !feed ? 'feed' : '');
  if (crop !== 'beef') {
    if (!f.lease) offer('rent', 2);
    else if (f.lease === region) {
      if (work === 'till') offer('tractor', 1);
      if (work === 'pick' && (crop === 'rice' || crop === 'corn')) offer('combine', 1, 4);
    }
  }
  if (f.lease) offer('release', 0);
  return { ...p, actions, energy: f.energy, fuel: f.fuel, lease: f.lease, feed };
}

export function workFarm(farm, day, region, crop, id) {
  const f = farmToday(farm, day);
  if (f.cargo || day < (farm?.day ?? 0)) return null;
  const action = inspectFarm(f, day, region, crop)?.actions.find(a => a.id === id);
  if (!action || action.blocked) return null;
  const next = { ...f, energy: f.energy - action.cost };
  if (id === 'rent') return { ...next, lease: region, fuel: 4 };
  if (id === 'release') return { ...next, lease: null, fuel: 0 };
  if (id === 'tractor' || id === 'combine') {
    next.fuel--;
    if (!next.fuel) next.lease = null;
  }
  const key = region + '/' + crop;
  const p = f.plots[key] ?? emptyPlot();
  next.plots = { ...f.plots, [key]: { ...p, stage: (p.stage + 1) % 5, crates: p.crates + action.gain } };
  if (id === 'feed') {
    const corn = f.plots['hoengseong/corn'];
    next.plots['hoengseong/corn'] = { ...corn, crates: corn.crates - 1 };
  }
  return next;
}

// Called only after ordinary shipment checks, in the same save transaction.
function loadFarm(farm, lot) {
  const key = lot.region + '/' + lot.crop;
  const p = farm?.plots[key];
  if (!p || farm.cargo || !bounded(lot.quantity, p.crates) || !lot.quantity ||
      !Number.isSafeInteger(p.delivered + lot.quantity)) return null;
  return { ...farm, cargo: key, plots: { ...farm.plots, [key]: { ...p, crates: p.crates - lot.quantity } } };
}

function finishFarm(farm, lot, delivered) {
  const key = farm.cargo;
  const p = farm.plots[key];
  const field = delivered ? 'delivered' : 'crates';
  return { ...farm, cargo: null, plots: { ...farm.plots, [key]: { ...p, [field]: p[field] + lot.quantity } } };
}
