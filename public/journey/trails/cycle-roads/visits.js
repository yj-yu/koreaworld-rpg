import { distance } from './catalog.js';

// Keep exactly one selected pair in memory. Both visits can happen on foot.
// A stamp acknowledges two locations, never the intervening route.
const visits = new WeakMap();
export const radius = 80;

export function current(ctx) {
  const state = visits.get(ctx.game);
  if (state && state.actor === ctx.active()) return state;
  visits.delete(ctx.game);
  return null;
}

export function select(ctx, road) {
  if (!ctx.current()) return null;
  const state = { actor: ctx.active(), road, start: false, end: false, saved: false };
  visits.set(ctx.game, state);
  return state;
}

export function clear(ctx, state) {
  if (ctx.current() && current(ctx) === state) visits.delete(ctx.game);
}

export function canCheck(ctx, state, key) {
  if (!state || !ctx.current() || current(ctx) !== state || !['start', 'end'].includes(key) ||
      state[key] || !['foot', 'cycle'].includes(ctx.mode()) || !ctx.game.st.onGround) return false;
  const pos = ctx.game.st.pos;
  return !!pos && distance(pos, state.road[key]) <= radius;
}

export function check(ctx, state, key) {
  if (!canCheck(ctx, state, key)) return false;
  state[key] = true;
  if (state.start && state.end) save(ctx, state);
  return true;
}

export function save(ctx, state) {
  if (!state || !ctx.current() || current(ctx) !== state || !state.start || !state.end || state.saved) return false;
  const { area, name } = state.road;
  state.saved = ctx.stamp('trails', area + ' / ' + name + ' / ' + ctx.t('두 지점 방문'));
  return state.saved;
}

export function mark(ctx, road, key) {
  if (!ctx.current() || !['start', 'end'].includes(key)) return false;
  const point = road[key];
  const ref = ctx.game.manifest.origin;
  return ctx.navigate(ref.lat - point.z / ref.kz, ref.lon + point.x / ref.kx,
    road.name + ' / ' + ctx.t(key === 'start' ? '기점' : '종점'));
}
