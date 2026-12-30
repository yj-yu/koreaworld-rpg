import { continuation } from './continuation.js';
import { begin, record, step, nextTurn } from './walk.js';
import { distance } from './line.js';
import { readJournal, saveLeg } from './journal.js';
import { approachHints, reached, sameGoal, validGoal } from './day-progress.js';

import { activeTrip, register } from './active.js';
export { activeTrip };
export function startTrip(ctx, line, chain = [], goal = null, replacement = null) {
  if (ctx.current?.() === false) return null;
  const actor = ctx.active(), { key, name, run, part } = line.row;
  if (goal && !validGoal(goal, line.row, chain)) return null;
  const previous = activeTrip(ctx);
  if (previous?.line === line && sameGoal(previous.goal, goal)) return previous;
  // Keep the old listener until the new stage has a usable save. Flush
  // the short tail first so changing goals on the same leg cannot rewind.
  if (previous && !previous.checkpoint()) return null;
  const book = readJournal(actor);
  if (!book) return null;
  const entry = book.legs[key];
  // A different survey may have been completed in another tab since the
  // preview opened. Only replace the exact record behind its warning.
  if (entry && entry.revision !== line.row.revision &&
      (!replacement || JSON.stringify(entry) !== JSON.stringify(replacement))) return null;
  const state = begin(line, entry);
  if (state.day !== null || reached(goal, line.row, state) ||
      goal && part === goal.first && state.at < goal.firstOffset) return null;
  // Finish indexing before the first movement sample.
  line.prepareMatch?.();
  let release = () => {};
  let saved = state.at, off = () => {}, stopped = false, lastTurn = -Infinity, absent = 0;
  const current = () => !stopped && ctx.active() === actor && ctx.current?.() !== false;
  // A planned day can end inside a stage. In its final stage no next pack
  // is prefetched, even when the target is close to the end.
  const terminal = goal?.key === key;
  const hint = goal ? approachHints(goal, line, state) : null;
  const follow = continuation(ctx, line, terminal ? [] : chain, current);
  const trip = { line, state, stop, current, checkpoint, goal, render: null, advance: null,
    continuous: !terminal && chain.length > 1 };
  function checkpoint() {
    return current() && (trip.state.at <= saved || persist());
  }
  function persist(previousRevision) {
    if (saveLeg(actor, key, record(line, trip.state), previousRevision)) {
      saved = trip.state.at;
      return true;
    }
    return false;
  }
  function store() {
    if (!current()) return false;
    if (persist()) return true;
    ctx.notify(ctx.t('기록을 저장할 수 없어 걷기를 멈췄어요.'));
    stop(false);
    return false;
  }
  function suspend() {
    if (!current() || !globalThis.document?.hidden) return;
    if (trip.state.at > saved && !store()) return;
    follow.cancel();
    trip.state = { ...trip.state, last: null, reason: 'waiting', excursion: false };
  }
  function stop(flush = true) {
    if (stopped) return;
    if (flush && current() && trip.state.at > saved && !store()) return;
    stopped = true;
    globalThis.document?.removeEventListener?.('visibilitychange', suspend);
    follow.cancel();
    off();
    release();
    trip.render?.();
    trip.render = trip.advance = null;
  }
  function update() {
    if (!current()) return stop(false);
    if (globalThis.document?.hidden) return;
    const pos = ctx.position(), mode = ctx.mode(), time = performance.now();
    const prev = trip.state;
    // No need to project a stationary traveller or update a hidden profile.
    // Keep the sample clock fresh, even after several minutes at a rest stop.
    if (prev.last && pos && mode === prev.last.mode &&
        pos.lat === prev.last.lat && pos.lon === prev.last.lon) {
      prev.last.time = time;
      return;
    }
    const date = ctx.now();
    const next = trip.state = step(line, prev, {
      pos, mode, time,
      day: Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000)
    });
    if (next.last) next.last.mode = mode;
    const found = next.seen.length > prev.seen.length;
    if ((next.at - saved >= 60 || next.day !== null || found || prev.last && !next.last) && !store()) return;
    if (next.day !== null) {
      ctx.arrived?.('trails', key);
      ctx.stamp?.('trails', name + ' ' + run + '-' + part, key);
      const onward = follow.take(), show = trip.advance;
      stop(false);
      if (onward && startTrip(ctx, onward, chain, goal)) {
        ctx.notify(ctx.t('완주했어요. 이어지는 구간을 기록해요.'));
        show?.(onward.row, goal);
        return;
      }
      ctx.notify(ctx.t(terminal ? '오늘 목표까지 구간을 완주했어요.' : '구간 완주를 여행 도감에 남겼어요.'));
      return;
    }
    if (terminal && reached(goal, line.row, next)) {
      // Persist the actual walking sample, never a synthetic target fix.
      // Only the ordinary finish branch above can issue a certificate.
      if (next.at > saved && !store()) return;
      stop(false);
      ctx.notify(ctx.t('오늘 목표에 도착해 기록을 멈췄어요.'));
      return;
    }
    follow.approach(next);
    // Give approaching travellers time to use the handset's transfer action.
    absent = next.reason !== 'retrace' && (!pos || distance(pos, line.point(next.at)) > 700) ? absent + 1 : 0;
    if (absent >= 20) {
      ctx.notify(ctx.t('멀리 떠나서 기록을 잠시 멈췄어요.'));
      return stop();
    }
    if (next.reason === 'retrace' && prev.reason !== 'retrace') ctx.notify(ctx.t('걸었던 구간으로 돌아왔어요.'));
    else if (found) ctx.notify(ctx.t('전망대를 발견했어요.'));
    else if (prev.last && !next.last) ctx.notify(ctx.t('경로 기록이 멈췄어요. 마지막 지점으로 돌아오세요.'));
    else if (next.last && !prev.last) ctx.notify(ctx.t('경로를 따라 기록하고 있어요.'));
    else if (next.last && next.at > prev.at) {
      const message = hint?.(next);
      const turn = !message && next.at - lastTurn >= 50 && nextTurn(line, next.at, 35);
      if (message) ctx.notify(ctx.t(message));
      else if (turn && turn.in <= 35) {
        lastTurn = next.at;
        const text = turn.side === 'back' ? '급하게 굽은 길' : turn.side === 'left' ? '왼쪽으로' : '오른쪽으로';
        ctx.notify(turn.in + ' m, ' + ctx.t(text));
      }
    }
    if (prev.at !== next.at || prev.reason !== next.reason || found || !next.last) trip.render?.();
  }
  // Consent to replace a survey applies to this write only.
  if (!current() || !persist(entry?.revision)) return null;
  previous?.stop(false);
  release = register(ctx.game, trip);
  off = ctx.track(update, stop);
  globalThis.document?.addEventListener?.('visibilitychange', suspend);
  update();
  return trip;
}
