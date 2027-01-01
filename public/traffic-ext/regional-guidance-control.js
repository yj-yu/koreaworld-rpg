// Stateful regional guidance for temporary construction controls.
// Keeps permanent surveyed restrictions and live work controls independent.
import { PAIR } from './turn-rules/resolve.js';
const keyOf = (a, b) => a.id * PAIR + b.id;
const clone = value => value == null ? value : JSON.parse(JSON.stringify(value));

function activeWindow(control, now) {
  if (!control) return false;
  if (control.active === true) return true;
  if (control.active === false) return false;
  const t = now instanceof Date ? now.getTime() : Number(now);
  const start = control.start == null ? -Infinity : new Date(control.start).getTime();
  const end = control.end == null ? Infinity : new Date(control.end).getTime();
  return Number.isFinite(t) && t >= start && t < end;
}

export function createRegionalGuidance({ graph = {}, now = () => Date.now(), reroute = () => null, storage = null } = {}) {
  const permanent = graph.tb || new Set();
  graph.tb = permanent;
  const works = new Map();
  const state = { routeId: null, revision: 0, lastDecision: null, recovered: false };

  function temporaryPairs(time) {
    const blocked = new Set();
    for (const control of works.values()) {
      if (!activeWindow(control, time)) continue;
      for (const pair of control.turns || []) {
        if (Array.isArray(pair)) blocked.add(pair[0] * PAIR + pair[1]);
        else if (typeof pair === 'number') blocked.add(pair);
      }
    }
    return blocked;
  }

  function isBlocked(from, to, time = now()) {
    return permanent.has(keyOf(from, to)) || temporaryPairs(time).has(keyOf(from, to));
  }

  function publish(control) {
    if (!control?.id) throw new TypeError('Construction control requires id');
    works.set(control.id, { ...control, turns: [...(control.turns || [])] });
    state.revision++;
    return snapshot();
  }

  function remove(id) {
    const changed = works.delete(id);
    if (changed) state.revision++;
    return changed;
  }

  function legalExits(arriving, exits, time = now()) {
    const blocked = [], legal = [];
    for (const exit of exits || []) {
      if (!exit || exit.dead || exit.u !== arriving?.v) continue;
      if (isBlocked(arriving, exit, time)) blocked.push(exit);
      else legal.push(exit);
    }
    return { legal, blocked, revision: state.revision };
  }

  async function chooseRoute(context, exits, time = now()) {
    const decision = legalExits(context.arriving, exits, time);
    if (decision.legal.length) {
      state.routeId = context.routeId ?? state.routeId;
      state.lastDecision = { kind: 'turn', edge: decision.legal[0].id, revision: state.revision };
      state.recovered = false;
      return { status: 'ok', ...decision, rerouted: false };
    }
    const route = await reroute({ ...context, reason: 'temporary-control', blocked: decision.blocked.map(x => x.id), revision: state.revision });
    state.routeId = route?.routeId ?? context.routeId ?? state.routeId;
    state.lastDecision = { kind: 'reroute', routeId: state.routeId, revision: state.revision };
    state.recovered = true;
    return { status: route ? 'rerouted' : 'closed', ...decision, route, rerouted: !!route };
  }

  function observeDeviation(context) {
    if (!context?.routeId || context.routeId === state.routeId) return { rerouted: false, reason: null };
    state.routeId = context.routeId;
    state.recovered = false;
    return { rerouted: true, reason: 'route-deviation', revision: state.revision };
  }

  async function recover(context, exits, time = now()) {
    const deviation = observeDeviation(context);
    const result = await chooseRoute(context, exits, time);
    return { ...result, deviation };
  }

  function restore() {
    if (!storage?.getItem) return false;
    const saved = JSON.parse(storage.getItem('regional-guidance') || 'null');
    if (!saved) return false;
    state.routeId = saved.routeId ?? null;
    state.revision = Number(saved.revision) || 0;
    return true;
  }
  function persist() {
    storage?.setItem?.('regional-guidance', JSON.stringify({ routeId: state.routeId, revision: state.revision }));
    return snapshot();
  }
  function snapshot() {
    return { state: clone(state), activeControls: [...works.values()].filter(c => activeWindow(c, now())).map(clone) };
  }
  return { publish, remove, isBlocked, legalExits, chooseRoute, recover, restore, persist, snapshot, get state() { return clone(state); } };
}
