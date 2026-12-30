import { localPier } from './return-window.js';
// Per-actor, bounded travel book. No wallet mutations. The receipt for each
// island is the reward, so reopening a delivery never pays a second time.
import { piers } from './piers.js';
import { nearest, leg, edges, hold } from './network.js';
import { advance, follows, returnPlan, validPlan } from './connections.js';

export const KEY = 'seoulworld-rpg.islands.v1';
const record = o => o && typeof o === 'object' && !Array.isArray(o);
const has = id => typeof id === 'string' && Object.hasOwn(piers, id);
const initial = () => ({ visits: {}, deliveries: {}, trip: null, parcel: null, home: null });

function validTrip(o) {
  return record(o) && has(o.from) && has(o.to) && !!leg(o.from, o.to);
}

export function readBook(raw, actor) {
  const all = raw == null ? { version: 1, actors: {} } : JSON.parse(raw);
  if (all?.version !== 1 || !record(all.actors)) throw new Error('island save version');
  const key = 'id:' + actor;
  const data = all.actors[key] ?? initial();
  if (!record(data)) throw new Error('island save record');
  const state = {
    ...data,
    visits: record(data.visits) ? { ...data.visits } : {},
    deliveries: record(data.deliveries) ? { ...data.deliveries } : {},
    trip: validTrip(data.trip) ? data.trip : null,
    plan: validPlan(data.plan) ? data.plan : null,
    back: validPlan(data.back) ? data.back : null,
    revision: Number.isSafeInteger(data.revision) && data.revision >= 0 ? data.revision : 0,
    home: has(data.home) && !piers[data.home].island ? data.home : null,
    parcel: validTrip(data.parcel) && !leg(data.parcel.from, data.parcel.to).land
      ? { ...data.parcel, crossed: data.parcel.crossed === true } : null,
  };
  return { state, encode: updated => JSON.stringify({
    ...all,
    actors: { ...all.actors, [key]: updated },
  }) };
}

export function activity(id, date) {
  const h = date.getHours(), p = piers[id];
  if (!p) return null;
  const minute = 60 * h + date.getMinutes();
  // Stagger estimated handling shifts. Collection is open all day through
  // lockers. A resident handles the handover during the shift only.
  const offset = id.charCodeAt(0) % 4 * 15;
  if (minute < 330 + offset) return 'rest';
  if (minute < 510 + offset) return 'load';
  if (minute < 720 + offset) return p.island ? 'market' : 'sort';
  if (minute < 810 + offset) return 'break';
  if (minute < 1050 + offset) return p.island ? 'deliver' : 'dispatch';
  if (minute < 1170 + offset) return 'unload';
  return 'rest';
}

export function cargo(from, to) {
  if (!leg(from, to) || leg(from, to).land) return null;
  return piers[from].island ? piers[from].cargo : 'goods';
}

export function completed(state, from, to) {
  return Number.isSafeInteger(state.deliveries[from + '/' + to]);
}

export function actions(state, event, env) {
  const { mode, position, weather, at } = env;
  const here = nearest(position)?.id;
  const fail = error => ({ error });
  if (!Number.isSafeInteger(at) || at <= 0) return fail('clock');
  if (event.revision != null && event.revision !== state.revision) return fail('stale');
  if (event.type === 'cancel') return { state: { ...state, trip: null, plan: null } };
  if (event.type === 'rescued') {
    if (!here || piers[here].island || here !== event.pier) return fail('away');
    return { state: { ...state, trip: null, plan: null, home: here, parcel: null } };
  }
  if (event.type === 'interrupted') return { state: { ...state, trip: null } };
  if (event.type === 'plan') {
    if (state.trip) return fail('aboard');
    if (!validPlan(event.plan) || event.plan.index !== 0) return fail('route');
    return { state: { ...state, plan: event.plan } };
  }
  if (event.type === 'returnParcel') return { state: { ...state, parcel: null } };
  if (!here || (event.pier && here !== event.pier)) return fail('away');
  if (mode !== 'foot') return fail('walk');
  const stamp = (id, next) => {
    const first = !Number.isSafeInteger(next.visits[id]);
    return {
      state: {
        ...next, visits: first ? { ...next.visits, [id]: at } : next.visits,
        home: piers[id].island ? next.home : id,
      },
      stamp: first && piers[id].island ? id : null,
    };
  };
  if (event.type === 'visit') {
    if (state.trip) return fail('aboard');
    return { ...stamp(here, state), arrived: here };
  }
  if (event.type === 'deliver') {
    const p = state.parcel;
    if (!p || p.to !== here || !p.crossed || completed(state, p.from, here)) return fail('parcel');
    return stamp(here, {
      ...state, parcel: null,
      deliveries: { ...state.deliveries, [p.from + '/' + here]: at },
    });
  }
  if (event.type === 'land') {
    const trip = state.trip;
    if (!trip || trip.to !== here) return fail('away');
    const p = state.parcel;
    const carried = p && p.from === trip.from && p.to === here;
    const result = stamp(here, {
      ...state, trip: null, plan: advance(state.plan, trip),
      back: returnPlan(state.plan, trip),
      parcel: carried ? { ...p, crossed: true } : p,
    });
    return { ...result, arrived: here };
  }
  if (state.trip) return fail('aboard');
  const line = leg(here, event.to);
  if (!line) return fail('route');
  const plan = event.plan ?? (follows(state.plan, here, event.to) ? state.plan : null);
  if (plan && !follows(plan, here, event.to)) return fail('route');
  if (event.type === 'collect') {
    if (line.land || state.parcel || completed(state, here, event.to)) return fail('parcel');
    if (hold(weather)) return fail(hold(weather));
    return { state: { ...state, plan, parcel: { from: here, to: event.to, crossed: false } } };
  }
  if (event.type !== 'board') return fail('route');
  if (!line.land && hold(weather)) return fail(hold(weather));
  if (state.parcel && !state.parcel.crossed &&
      (state.parcel.from !== here || state.parcel.to !== event.to)) return fail('parcel');
  return { ...stamp(here, { ...state, plan, trip: { from: here, to: event.to } }), arrived: here };
}

export function rescue(state, pos) {
  return rescueFrom(state, localPier(pos));
}

// The planner already resolved the shore for this frame. Actions still
// recheck the current coordinates with rescue() when clicked.
export function rescueFrom(state, start) {
  if (!start) return null;
  const queue = [start.id], seen = new Set(queue);
  let closest;
  for (const x of queue) {
    if (!piers[x].island) {
      if (x === state.home) return x;
      closest ||= x;
      // As in mainlandOptions, reaching a road-connected port ends the
      // rescue. A saved home beyond another sea crossing is not an exit.
      continue;
    }
    for (const e of edges(x)) if (!seen.has(e.to)) {
      seen.add(e.to);
      queue.push(e.to);
    }
  }
  return closest || null;
}

export function openBook(actor, storage) {
  if (actor == null) throw new Error('missing traveller');
  const read = () => readBook(storage.getItem(KEY), actor);
  return {
    current: () => read().state,
    apply(event, env) {
      // Read again at action time. An old panel must not replace fresh
      // progress of the same player or of another actor.
      const book = read();
      const result = actions(book.state, event, env);
      if (!result.error) {
        result.state.revision = book.state.revision + 1;
        storage.setItem(KEY, book.encode(result.state));
      }
      return result;
    },
  };
}
