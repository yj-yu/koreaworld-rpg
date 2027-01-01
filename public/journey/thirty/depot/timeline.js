import { slot, shift } from './shifts.js';
import { initial, inspect } from './engine.js';
import { solve } from './solver.js';

function row(label, length, type) {
  return { label, type, tiles: Array(length).fill(null) };
}

export function busName(id) {
  return 'ABC'[id];
}

export function portName(id) {
  return 'XY'[id];
}

function mark(row, start, length, kind, text, planned) {
  for (let i = start; i < start + length; i++) {
    if (row.tiles[i]) throw new Error('Overlapping depot reservations');
    row.tiles[i] = { kind, text, planned, first: i === start, last: i === start + length - 1 };
  }
}

function apply(rows, trip, planned) {
  const { command, job } = trip;
  const { bus, port, start, slots } = command;
  const label = String(job.id + 1);
  if (port !== -1) {
    mark(rows.ports[port], start, slots, 'plug', busName(bus), planned);
    mark(rows.buses[bus], start, slots, 'charge', portName(port), planned);
  }
  mark(rows.buses[bus], job.depart / slot, (job.returnAt - job.depart) / slot, 'trip', label, planned);
}

export function build(scene, record, preview = null) {
  const buses = scene.fleet.map(bus => row(busName(bus.id), scene.horizon, 'bus'));
  const ports = scene.ports.map(port => row(portName(port.id), scene.horizon, 'port'));
  for (const port of scene.ports) {
    for (let i = 0; i < scene.horizon; i++) {
      if (port.closed & (1 << i)) mark(ports[port.id], i, 1, 'closed', '', false);
    }
  }
  // A return 30 seconds into a space prevents booking that entire
  // space, even though the vehicle is ready for the next departure.
  if (scene.hold) mark(buses[0], 0, 1, 'late', '', false);
  const rows = { buses, ports };
  for (const turn of record.turns) apply(rows, turn, false);
  if (preview?.next) apply(rows, preview, true);
  return [...buses, ...ports];
}

export function report(scene, record) {
  const buses = scene.fleet.map(bus => ({
    initial: bus.energy, energy: bus.energy, charged: 0, spent: 0, turns: 0, duration: 0
  }));
  const ports = scene.ports.map(() => ({ duration: 0, added: 0, lost: 0 }));
  for (const turn of record.turns) {
    const { bus, port, slots } = turn.command;
    const item = buses[bus];
    item.energy = turn.after;
    item.spent += turn.job.cost;
    item.charged += turn.added;
    item.turns++;
    item.duration += slots * slot;
    if (port !== -1) {
      ports[port].duration += slots * slot;
      ports[port].added += turn.added;
      ports[port].lost += turn.waste;
    }
  }
  return { buses, ports };
}

// Test the same reservations on the other clock and independently
// optimise both. A failed replay does not imply an unsolvable shift.
export function compare(scene, record) {
  const other = shift(scene.level, !scene.hold);
  let state = initial(other), conflict = null;
  for (const turn of record.turns) {
    const action = inspect(other, state, turn.command);
    if (!action.next) {
      conflict = { duty: turn.job.id, reason: action.blocked };
      break;
    }
    state = action.next;
  }
  const best = solve(scene);
  const alternative = solve(other);
  return {
    conflict, best: best.state.duration,
    other: alternative.state.duration, alternative: alternative.commands,
    extra: record.state.duration - best.state.duration
  };
}
