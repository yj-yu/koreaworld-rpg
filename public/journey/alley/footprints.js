import { choice, morning, raining, replay } from './day.js';
import { trail } from './trail.js';

// Route analysis and scrubbing are read-only. Every board is reconstructed
// from legal inputs. A saved board is never patched with a predicted state.
export function sequence(block, keys) {
  const result = replay(block, keys);
  if (!result) return null;
  const steps = [{
    state: morning(block), event: null, spent: 0, gained: 0, waits: 0,
    jumps: 0, calls: 0, rain: 0, travelled: 0,
  }];
  for (const event of result.events) {
    const prev = steps.at(-1);
    const state = event.next;
    const cost = prev.state.energy - state.energy;
    const path = event.path;
    steps.push({
      state, event,
      spent: prev.spent + Math.max(0, cost),
      gained: prev.gained + Math.max(0, -cost),
      waits: prev.waits + Number(event.key === 'watch'),
      jumps: prev.jumps + Number(!!path?.flight),
      calls: prev.calls + Number(event.key === 'beckon'),
      rain: prev.rain + Number(raining(block, prev.state.turn)),
      travelled: prev.travelled + (path?.gap ?? 0),
    });
  }
  return steps;
}

export function firstDifference(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i === a.length && i === b.length ? null : i;
}

// Once no solution remains, no later step of this same walk can restore
// one. Otherwise the prefix to that step plus its solution would also
// solve the earlier position. Binary search locates the last safe fork.
export function lastChance(steps, solve) {
  let safe = -1, lost = steps.length;
  while (lost - safe > 1) {
    const mid = Math.floor((safe + lost) / 2);
    if (solve(steps[mid].state) === null) lost = mid;
    else safe = mid;
  }
  return safe;
}

export function footprints(game, guest) {
  const { block } = game;
  const live = game.history;
  const best = game.record;
  const tracks = new Map();
  let selection, cursor;
  function add(id, keys) {
    const steps = sequence(block, keys);
    if (!steps) throw Error('Invalid footsteps');
    tracks.set(id, { keys: keys.slice(), steps, solutions: new Map() });
  }
  add('currentWalk', live);
  if (best) add('recordWalk', best);
  if (guest && game.state.result === 'home') {
    if (replay(block, guest)?.state.result !== 'home') throw Error('Invalid guest walk');
    add('raceOther', guest);
  }
  function select(id, index = 0) {
    if (!tracks.has(id) || !Number.isInteger(index)) return false;
    selection = id;
    cursor = Math.max(0, Math.min(index, tracks.get(id).keys.length));
    return true;
  }
  select('currentWalk', live.length);
  const active = () => tracks.get(selection);
  function solve(state) {
    const { solutions } = active();
    if (!solutions.has(state.turn)) solutions.set(state.turn, trail(block, state));
    return solutions.get(state.turn);
  }
  function diagnose() {
    const position = active().steps[cursor].state;
    const solution = solve(position);
    if (solution) return { possible: true, finish: cursor + solution.length, next: solution[0] };
    const fork = lastChance(active().steps.slice(0, cursor + 1), solve);
    return { possible: false, fork, missed: active().keys[fork] };
  }
  function tryMove(key) {
    if (selection === 'raceOther') return { error: 'racePeek' };
    const update = choice(block, active().steps[cursor].state, key);
    if (update.error) return update;
    const keys = active().keys.slice(0, cursor);
    keys.push(key);
    add('practiceWalk', keys);
    select('practiceWalk', keys.length);
    return update;
  }
  function compare() {
    const keys = active().keys;
    const reference = tracks.has('raceOther') && selection === 'currentWalk' ? 'raceOther' :
      selection === 'raceOther' || selection === 'recordWalk' || !best ? 'currentWalk' : 'recordWalk';
    const other = tracks.get(reference);
    return {
      reference,
      fork: firstDifference(keys, other.keys),
      current: active().steps[cursor],
      other: other.steps[Math.min(cursor, other.keys.length)],
    };
  }
  function adopt() {
    if (selection === 'raceOther') return false;
    if (firstDifference(game.history, live) !== null) return false;
    return game.resume(active().keys.slice(0, cursor));
  }
  return {
    block, select, diagnose, tryMove, compare, adopt,
    get selection() { return selection; },
    get sources() { return [...tracks.keys()]; },
    get cursor() { return cursor; },
    get length() { return active().keys.length; },
    get steps() { return active().steps; },
    get state() { return active().steps[cursor].state; },
    get last() { return active().steps[cursor].event; },
  };
}

// No timer survives a change of route, a closed dialog or a hidden tab.
// Playback advances exactly one input at a time, even on a slow device.
export function playback(track, notify, clock = globalThis) {
  let timer = null, generation = 0;
  function stop() {
    generation++;
    if (timer !== null) clock.clearTimeout(timer);
    timer = null;
  }
  function play() {
    stop();
    if (!track.length) return;
    const run = generation;
    const source = track.selection;
    if (track.cursor === track.length) track.select(source, 0);
    let position = track.cursor;
    function tick() {
      if (run !== generation) return;
      timer = null;
      if (track.selection !== source || position !== track.cursor) return;
      track.select(source, ++position);
      const path = track.last?.path;
      if (position < track.length) timer = clock.setTimeout(tick, 800 + 1000 * (path?.duration ?? 0));
      notify(path);
    }
    timer = clock.setTimeout(tick, 850);
    notify();
  }
  return { play, stop, get running() { return timer !== null; } };
}
