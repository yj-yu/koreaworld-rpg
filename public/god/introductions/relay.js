// One team per block. Teams depart simultaneously. A bicycle arriving
// this round is usable next round, never by two riders at departure.
export function depot(stage) {
  return {
    round: 0,
    teams: stage.starts.map(at => ({ at, walking: null })),
    stock: stage.stops.map((_, i) => stage.bikes.filter(n => n === i).length),
    cargo: stage.cargo.map(p => p.from),
    delivered: stage.cargo.map(() => null),
  };
}

const across = (block, at) => block + Number(at === block);

export function relayStatus(stage, state) {
  if (state.delivered.every(t => t !== null)) return 'done';
  if (stage.cargo.some((p, i) => state.delivered[i] === null && state.round >= p.due)) return 'late';
  return 'open';
}

// 0 is wait (or continue on foot). Otherwise encode (parcel + 1)
// and the transport bit. Parcel -1 represents an empty crossing.
export function crossing(stage, state, block, key) {
  const { at, walking } = state.teams[block];
  if (walking === null && key === 0) return { from: at, to: at, load: -1, kind: 'wait' };
  const to = across(block, at);
  if (walking !== null) return { from: at, to, load: walking, kind: 'arrive' };
  return { from: at, to, load: Math.floor((key - 1) / 2) - 1, kind: key % 2 ? 'walk' : 'ride' };
}

export function commands(stage, state, block) {
  const team = state.teams[block];
  if (!team || relayStatus(stage, state) !== 'open') return [];
  if (team.walking !== null) return [0];
  const bike = state.stock[team.at] > 0 && !stage.stairs?.includes(block);
  const keys = [0];
  function offer(load) {
    const key = 1 + 2 * (load + 1);
    keys.push(key);
    if (bike) keys.push(key + 1);
  }
  offer(-1);
  stage.cargo.forEach((p, i) => {
    if (state.cargo[i] === team.at && (p.ready ?? 0) <= state.round &&
        (team.at === block ? p.to > team.at : p.to < team.at)) offer(i);
  });
  return keys;
}

export function evaluate(stage, state, keys) {
  if (!Array.isArray(keys) || keys.length !== state.teams.length) return { error: 'length' };
  for (let i = 0; i < keys.length; i++) {
    if (!commands(stage, state, i).includes(keys[i])) return { error: 'command', block: i };
  }
  return depart(stage, state, keys);
}

function depart(stage, state, keys) {
  const moves = keys.map((key, i) => crossing(stage, state, i, key));
  const stock = state.stock.slice();
  for (const move of moves) {
    if (move.kind === 'ride' && --stock[move.from] < 0) return { error: 'bike', at: move.from };
  }
  const round = state.round + 1;
  const cargo = state.cargo.slice();
  const delivered = state.delivered.slice();
  const teams = moves.map(({ kind, from, to, load }) => {
    if (kind === 'walk') {
      if (load >= 0) cargo[load] = -1;
      return { at: from, walking: load };
    }
    if (kind === 'ride') stock[to]++;
    if (load >= 0) {
      cargo[load] = to;
      if (to === stage.cargo[load].to) delivered[load] = round;
    }
    return { at: to, walking: null };
  });
  return { moves, next: { round, teams, cargo, stock, delivered } };
}

export function replayRelay(stage, rounds) {
  if (!Array.isArray(rounds) || rounds.length > Math.max(...stage.cargo.map(p => p.due))) return null;
  let state = depot(stage);
  const log = [];
  for (const keys of rounds) {
    const result = evaluate(stage, state, keys);
    if (!result.next) return null;
    log.push({ before: state, moves: result.moves, after: result.next });
    state = result.next;
  }
  return { state, log, status: relayStatus(stage, state) };
}

// An optimistic courier always has a bike outside stairways and no
// competition for a team. A parcel already on foot must finish that crossing.
export function earliest(stage, state, i) {
  if (state.delivered[i] !== null) return state.delivered[i];
  const p = stage.cargo[i];
  let time = Math.max(state.round, p.ready ?? 0);
  let at = state.cargo[i];
  if (at === -1) {
    const block = state.teams.findIndex(t => t.walking === i);
    at = across(block, state.teams[block].at);
    time++;
  }
  const step = Math.sign(p.to - at);
  while (at !== p.to) {
    const block = Math.min(at, at + step);
    const duration = stage.stairs?.includes(block) ? 2 : 1;
    const team = state.teams[block];
    const busy = team.walking !== null;
    const position = busy ? across(block, team.at) : team.at;
    const available = state.round + Number(busy) + (position === at ? 0 : duration);
    time = Math.max(time, available) + duration;
    at += step;
  }
  return time;
}

function signature(state) {
  const teams = state.teams.map(t => t.at + '/' + (t.walking ?? ''));
  return [teams.join(','), state.stock.join(','), state.cargo.join(',')].join('|');
}

// The first layer with a delivery wins. Keep the cheapest equivalent
// partial plan in a layer so it also wins the two tie breakers. Once
// pickups are all open an earlier identical position can use the same
// suffix immediately, including any walks already in progress.
const compareTrips = (a, b) => a.empty - b.empty || a.rides - b.rides;
export function* searchRelay(stage, start = depot(stage)) {
  const release = Math.max(...stage.cargo.map(p => p.ready ?? 0));
  const seen = new Set();
  let layer = [{ state: start, plan: [], empty: 0, rides: 0 }];
  let scanned = 0;
  while (layer.length) {
    const pending = new Map();
    let winner;
    for (const row of layer) {
      if (relayStatus(stage, row.state) === 'done' && (!winner || compareTrips(row, winner) < 0)) winner = row;
    }
    if (winner) return winner.plan;
    for (const { state, plan, empty, rides } of layer) {
      const status = relayStatus(stage, state);
      if (status === 'late' || stage.cargo.some((p, i) => earliest(stage, state, i) > p.due)) continue;
      const id = Math.min(release, state.round) + ':' + signature(state);
      if (seen.has(id)) continue;
      seen.add(id);
      const choices = state.teams.map((_, i) => commands(stage, state, i));
      const keys = [];
      function expand(i, unloaded, cycled) {
        if (i < choices.length) {
          for (const key of choices[i]) {
            keys[i] = key;
            expand(i + 1, unloaded + Number(key === 1 || key === 2), cycled + Number(key > 0 && key % 2 === 0));
          }
          return;
        }
        const { next } = depart(stage, state, keys);
        if (!next || stage.cargo.some((p, j) => earliest(stage, next, j) > p.due)) return;
        const key = signature(next);
        const old = pending.get(key);
        if (old && compareTrips(old, { empty: unloaded, rides: cycled }) <= 0) return;
        pending.set(key, { state: next, plan: [...plan, keys.slice()], empty: unloaded, rides: cycled });
      }
      expand(0, empty, rides);
      if (++scanned % 32 === 0) yield scanned;
    }
    layer = [...pending.values()];
  }
  return null;
}

export async function relayHint(stage, rounds, { signal, pause } = {}) {
  for (let n = rounds.length; n >= 0; n--) {
    const replay = replayRelay(stage, rounds.slice(0, n));
    if (!replay) return null;
    const iterator = searchRelay(stage, replay.state);
    while (true) {
      signal?.throwIfAborted();
      const step = iterator.next();
      if (step.done) {
        if (step.value) return { rewind: rounds.length - n, move: step.value[0], finish: n + step.value.length };
        break;
      }
      if (pause) await pause(step.value);
    }
  }
  return null;
}
