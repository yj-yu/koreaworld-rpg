import { maxSession, slot } from './shifts.js';

export const idle = bus => ({ bus, port: -1, start: 0, slots: 0 });
export const interval = (start, slots) => ((1 << slots) - 1) << start;

export function initial(scene) {
  return {
    turn: 0,
    buses: scene.fleet.map(({ ready, energy }) => ({ ready, energy })),
    occupied: scene.ports.map(() => 0),
    imported: 0,
    clipped: 0,
    used: 0,
    duration: 0
  };
}

export function same(a, b) {
  return a.bus === b.bus && a.port === b.port && a.start === b.start && a.slots === b.slots;
}

export function dutyIssue(scene, state, bus) {
  const duty = scene.duties[state.turn];
  if (!duty) return 'done';
  if (!Number.isInteger(bus) || !scene.fleet[bus]) return 'invalid';
  if (duty.large && !scene.fleet[bus].large) return 'small';
  if (state.buses[bus].ready > duty.depart) return 'away';
  if (scene.fleet[bus].capacity < duty.cost + scene.reserve) return 'capacity';
  return null;
}

export function sessionIssue(scene, state, command) {
  const { bus, port, start, slots } = command;
  if (![port, start, slots].every(Number.isInteger)) return 'invalid';
  if (port === -1 && !start && !slots) return null;
  if (!scene.ports[port] || start < 0 || slots < 1 || slots > maxSession) return 'invalid';
  if ((start + slots) * slot > scene.duties[state.turn].depart) return 'late';
  if (start * slot < state.buses[bus].ready) return 'early';
  const mask = interval(start, slots);
  if (scene.ports[port].closed & mask) return 'maintenance';
  if (state.occupied[port] & mask) return 'busy';
  // A partly filled final space is allowed. A wholly empty charge
  // request after the battery is full has no useful effect.
  const capacity = scene.fleet[bus].capacity;
  if (state.buses[bus].energy + (slots - 1) * scene.ports[port].rate >= capacity) return 'full';
  return null;
}

export function inspect(scene, state, command) {
  if (!command || typeof command !== 'object') return { blocked: 'invalid' };
  const { bus, port, start, slots } = command;
  const blocked = dutyIssue(scene, state, bus) || sessionIssue(scene, state, command);
  if (blocked) return { blocked };
  const job = scene.duties[state.turn];
  const before = state.buses[bus].energy;
  const offered = port === -1 ? 0 : slots * scene.ports[port].rate;
  const peak = Math.min(scene.fleet[bus].capacity, before + offered);
  const added = peak - before;
  const after = peak - job.cost;
  const info = { before, added, peak, after, waste: offered - added, job, command };
  if (after < scene.reserve) return { ...info, blocked: 'low', short: scene.reserve - after };
  const next = {
    turn: state.turn + 1,
    buses: state.buses.slice(),
    occupied: state.occupied.slice(),
    imported: state.imported + added,
    clipped: state.clipped + info.waste,
    used: state.used + job.cost,
    duration: state.duration + slots * slot
  };
  next.buses[bus] = { ready: job.returnAt, energy: after };
  if (port >= 0) next.occupied[port] |= interval(start, slots);
  return { ...info, next };
}

export function sessions(scene, state, bus) {
  if (dutyIssue(scene, state, bus)) return [];
  const choices = [];
  const first = Math.ceil(state.buses[bus].ready / slot);
  const end = scene.duties[state.turn].depart / slot;
  for (const port of scene.ports) {
    for (let slots = 1; slots <= maxSession; slots++) {
      for (let start = first; start + slots <= end; start++) {
        const command = { bus, port: port.id, start, slots };
        if (!sessionIssue(scene, state, command)) choices.push(command);
      }
    }
  }
  return choices;
}

export function options(scene, state) {
  const results = [];
  for (let bus = 0; bus < scene.fleet.length; bus++) {
    if (dutyIssue(scene, state, bus)) continue;
    const choices = [idle(bus), ...sessions(scene, state, bus)];
    for (const command of choices) {
      const turn = inspect(scene, state, command);
      if (turn.next) results.push(turn);
    }
  }
  return results;
}

export function result(scene, state) {
  if (state.turn !== scene.duties.length) return null;
  return { moves: state.turn, seconds: state.duration };
}

export function replay(scene, commands) {
  if (!Array.isArray(commands) || commands.length > scene.duties.length) return null;
  let state = initial(scene);
  const turns = [];
  for (const command of commands) {
    const turn = inspect(scene, state, command);
    if (!turn.next) return null;
    turns.push(turn);
    state = turn.next;
  }
  return { state, turns };
}
