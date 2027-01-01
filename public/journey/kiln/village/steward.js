import { kinds, total, months, shifts, outstanding, projects, quote } from './year.js';

// A transparent one-shift suggestion. The adviser plans for overdue work
// before preparing the next season. Never commits actions or reads a save.
export function suggest(plan, state) {
  const { month, built, wet, dry, finished } = state;
  if (month >= months) return null;
  const pick = (action, why, target) => ({ action, why, target });
  if (quote(plan, state, 'deliver').next) return pick('deliver', 'ready');
  const pending = outstanding(state);
  const season = pending[0] ?? Math.floor(month / 3) + 1;
  const request = plan.requests[season];
  const need = request?.map((n, i) => Math.max(0, n - finished[i]));
  const project = [plan.village.project, 'flue', 'roof', 'well', 'hall'].find(k => !built.includes(k));
  const plenty = season * 3 > month || !request;
  const sky = plan.weather[month];
  if (plenty && project && quote(plan, state, project).next) return pick(project, 'improve');
  if (request) {
    const missing = kinds.find(i => need[i] > wet[i] + dry[i]);
    if (missing !== undefined) {
      if (state.clay < 2 || !state.water) {
        if (state.coins >= 2 && (state.wood < 2 || (!state.water && state.clay < 2))) return pick('market', 'supplies', season);
        return pick(state.clay < 2 ? 'clay' : 'water', 'supplies', season);
      }
      return pick('shape' + missing, 'shape', season);
    }
    const ready = kinds.find(i => need[i] && dry[i]);
    if (ready !== undefined) {
      const action = 'fire' + ready;
      if (!quote(plan, state, action).next) return pick('wood', 'fuel', season);
      return pick(action, 'fire', season);
    }
    if (total(wet)) {
      const delay = sky === 'rain' && !built.includes('roof');
      if (delay && quote(plan, state, 'roof').next && month % 3 !== 2) return pick('roof', 'weather', season);
      if (delay || month % 3 === 2 && !plenty) return pick(state.wood ? 'dry' : 'wood', 'urgent', season);
    }
  }
  if (project && state.wood < projects[project].wood) return pick('wood', 'improve');
  if (project && quote(plan, state, project).next) return pick(project, 'improve');
  if (project && state.coins < projects[project].cost && !request) {
    const sell = kinds.find(i => finished[i] > 0);
    return pick(sell === undefined ? 'rest' : 'sell' + sell, 'income');
  }
  if (request) {
    if (state.wood < 4) return pick('wood', 'stock');
    if (state.clay < 4) return pick('clay', 'stock');
    if (state.water < 2) return pick('water', 'stock');
  }
  const safe = kinds.find(i => finished[i] > plan.requests.slice(season).reduce((n, order) => n + order[i], 0));
  if (safe !== undefined) return pick('sell' + safe, 'surplus');
  return pick('rest', 'income');
}

// Preview one month, including the effects of weather on the last shift.
export function forecast(plan, state, choices = []) {
  if (!Array.isArray(choices) || choices.length > shifts - state.shift) return null;
  const steps = [];
  for (const action of choices) {
    const report = quote(plan, state, action);
    if (!report.next) return null;
    steps.push(report);
    state = report.next;
  }
  return { state, steps };
}
