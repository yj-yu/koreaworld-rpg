// A local dispatch exercise, not live telemetry. Only the load request uses
// the game's grid model. Gas block sizes, condition and service times are game rules.
import { loads, shares, down, resting, LOWEST } from '../units.js';
import { hash } from '../../nature/kit.js';
import { auditSignature } from './audit.js';

export const HOURS = [6, 9, 12, 15, 18, 21];
const availableFuel = new Set(['Coal', 'Gas', 'Biomass']);

// data/power/stations.json, only stations with unequal unit ratings.
const ratings = new Map([
  ['taean', [500, 500, 500, 500, 500, 500, 500, 500, 1050, 1050]],
  ['samcheonpo', [560, 560, 500, 500]],
  ['dangjin', [500, 500, 500, 500, 500, 500, 500, 500, 1020, 1020]],
  ['yeongheung', [800, 800, 870, 870, 870, 870]],
  ['yeongdong', [125, 200]],
]);

export function exercise(site, doc, weather) {
  const { station: s, seed, id } = site;
  if (!s || !availableFuel.has(s.fuel) || !Number.isInteger(seed) ||
      !Number.isInteger(s.units) || s.units < 1 || !Number.isFinite(s.mw) || s.mw <= 0) return null;
  const { day, month, dow, tempC, wind, rise, set } = weather;
  if (![day, month, dow].every(Number.isInteger) || month < 1 || month > 12 || dow < 0 || dow > 6 ||
      ![tempC, wind, rise, set].every(Number.isFinite) || rise >= set) return null;
  const units = [];
  for (let i = 0; i < s.units; i++) {
    if (s.closed?.includes(i + 1) || down(seed, i, day, resting(s.fuel, month))) continue;
    units.push(i + 1);
  }
  if (!units.length) return null;
  const mw = ratings.get(id) || Array(s.units).fill(s.mw / s.units);
  if (mw.length !== s.units || Math.abs(mw.reduce((a, b) => a + b, 0) - s.mw) > 0.01) return null;
  const forecast = HOURS.map(h => {
    const q = { ...weather, h };
    const profile = loads(s, seed, shares(doc, q), q);
    return Math.round(profile.reduce((sum, n, i) => sum + n * mw[i], 0));
  });
  const focus = units[Math.floor(hash(seed, day, 63) * units.length)];
  return {
    id, day, mw, units, forecast, focus, lowest: LOWEST[s.fuel],
    heat: s.heat ? Math.min(1, Math.max(0, (15 - tempC) / 22)) : 0,
  };
}

// An inspection crew can work while the unit runs. A repair occupies a
// whole period. The crew must sign off in a later period before the unit returns.
export function begin(plan) {
  return { plan, log: [], stage: 'inspect', supplied: 0, shortfall: 0, excess: 0, starts: 0, running: [] };
}

export function preview(state, action, mode) {
  if (typeof action !== 'string' || typeof mode !== 'string') return null;
  const { plan, stage, log } = state;
  const i = log.length;
  if (i >= HOURS.length || !['follow', 'reserve', 'economy'].includes(mode)) return null;
  if (action !== 'wait' && (stage === 'done' || action !== stage)) return null;
  const next = action === 'wait' ? stage :
    { inspect: 'service', service: 'check', check: 'done' }[action];
  const offline = next === 'check';
  const target = plan.forecast[i];
  // Preview is called for every tap and for every replayed period. Keep the
  // running-unit membership in one set so sorting and start counting do not
  // rescan the same array for every candidate unit.
  const runningSet = new Set(state.running);
  const fleet = plan.units.filter(n => !offline || n !== plan.focus);
  // A unit due for service has a reduced ceiling until the crew signs off.
  const limit = n => plan.mw[n - 1] * (n === plan.focus && next !== 'done' ? 0.65 : 1);
  const order = fleet.sort((a, b) =>
    Number(runningSet.has(b)) - Number(runningSet.has(a)) || limit(b) - limit(a) || a - b);
  const running = [];
  let ceiling = 0;
  const reserve = mode === 'reserve' && !plan.heat && order.length > 1 ? order.pop() : null;
  const request = target;
  for (const n of order) {
    if (!plan.heat && ceiling >= request) break;
    if (mode === 'economy' && !plan.heat && ceiling > 0 && !runningSet.has(n) &&
        request - ceiling < plan.mw[n - 1] * plan.lowest) continue;
    running.push(n);
    ceiling += limit(n);
  }
  const minimum = running.reduce((sum, n) => sum + plan.mw[n - 1], 0) * Math.max(plan.heat, plan.lowest);
  const output = Math.round(Math.min(ceiling, Math.max(request, minimum)));
  return {
    hour: HOURS[i], action, mode, next, target, output, running, reserve,
    starts: running.filter(n => !runningSet.has(n)).length,
    missing: Math.max(0, target - output), surplus: Math.max(0, output - target),
  };
}

export function advance(state, command) {
  if (!command || command.period !== state.log.length) return null;
  const row = preview(state, command.action, command.mode);
  if (!row) return null;
  return {
    plan: state.plan, stage: row.next, log: [...state.log, row], running: row.running,
    supplied: state.supplied + Math.min(row.target, row.output) * 3,
    shortfall: state.shortfall + row.missing * 3, excess: state.excess + row.surplus * 3,
    starts: state.starts + row.starts,
  };
}

// Save decisions only. Recompute every result so an edited score cannot be imported.
export function record(state) {
  const { id, day, forecast, units } = state.plan;
  const commands = state.log.map(({ mode, action }) => [mode, action]);
  return {
    version: 1, id, day, forecast, units, commands,
    signature: auditSignature({ id, day, forecast, units, commands }),
  };
}

export function restore(plan, saved) {
  if (!saved || saved.version !== 1 || saved.id !== plan.id || saved.day !== plan.day ||
      !Array.isArray(saved.commands) || saved.commands.length > HOURS.length) return null;
  for (const k of ['forecast', 'units']) {
    if (!Array.isArray(saved[k]) || saved[k].length !== plan[k].length ||
        plan[k].some((n, i) => saved[k][i] !== n)) return null;
  }
  if (saved.signature != null && saved.signature !== auditSignature({
    id: saved.id, day: saved.day, forecast: saved.forecast,
    units: saved.units, commands: saved.commands,
  })) return null;
  let state = begin(plan);
  for (const pair of saved.commands) {
    if (!Array.isArray(pair) || pair.length !== 2) return null;
    state = advance(state, { period: state.log.length, mode: pair[0], action: pair[1] });
    if (!state) return null;
  }
  return state;
}

// Compare the player's result with feasible service windows on the same frozen
// forecast. Inspection takes the first period, and return requires a later one.
export function review(state) {
  if (state.log.length !== HOURS.length) return null;
  const options = [];
  for (let slot = 1; slot < HOURS.length - 1; slot++) {
    let run = begin(state.plan);
    for (let i = 0; i < HOURS.length; i++) {
      const action = i === 0 ? 'inspect' : i === slot ? 'service' : i === slot + 1 ? 'check' : 'wait';
      run = advance(run, { period: i, action, mode: 'follow' });
    }
    options.push({ hour: HOURS[slot], shortfall: run.shortfall, excess: run.excess, starts: run.starts });
  }
  const best = options.sort((a, b) =>
    a.shortfall - b.shortfall || a.excess - b.excess || a.starts - b.starts || a.hour - b.hour)[0];
  return { best, saved: Math.max(0, state.shortfall - best.shortfall) };
}
