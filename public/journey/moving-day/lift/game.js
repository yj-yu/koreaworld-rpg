import { ground, route, pauses, inReach } from './route.js';

export const parkingTime = 3;
export const pick = id => 'pick:' + id;

export function start() {
  return {
    bay: 0, cell: ground(0), delivered: 0, yard: [], cargo: [],
    clock: 0, runs: 0, parked: 0, waits: 0, peak: 0
  };
}

export function loadSize(scene, cargo) {
  return cargo.reduce((sum, id) => sum + scene.boxes[id].size, 0);
}

export function isComplete(scene, state) {
  return state.delivered === scene.boxes.length;
}

export function ready(state, id) {
  return id >= state.delivered && !state.cargo.includes(id) && !state.yard.includes(id);
}

// Yard tickets represent items on the ground but not yet handed over.
// The crew can take the next consecutive run directly from the platform.
export function sortYard(state, cargo = state.cargo) {
  const waiting = [...state.yard, ...cargo].sort((a, b) => a - b);
  let first = 0;
  while (first < waiting.length && waiting[first] === state.delivered + first) first++;
  return { delivered: state.delivered + first, yard: waiting.slice(first) };
}

// A full yard can sometimes be rescued by picking up the missing number
// before docking. Only that number can release more space. As shutters
// always reopen, feasibility depends on capacity, reach and static walls.
function dockIssue(scene, yard) {
  if (yard.some(id => scene.boxes[id].direct)) return 'direct';
  if (yard.length > scene.yard) return 'yard';
  return null;
}

function canDockLater(scene, state, cargo) {
  const yard = sortYard(state, cargo);
  if (!dockIssue(scene, yard.yard)) return true;
  const missing = scene.boxes[yard.delivered];
  if (!missing || loadSize(scene, cargo) + missing.size > scene.slots) return false;
  if (!route(scene, state.bay, state.cell, missing.cell, state.clock)) return false;
  return canDockLater(scene, state, [...cargo, missing.id]);
}

function traverse(scene, state, target) {
  const path = route(scene, state.bay, state.cell, target, state.clock);
  if (!path) return null;
  const waiting = pauses(path, state.cell);
  // One beat for the window or yard handover.
  return {
    path, waiting,
    next: {
      ...state, cell: target, clock: state.clock + path.length + 1,
      waits: state.waits + waiting
    }
  };
}

function collect(scene, state, item) {
  if (!ready(state, item.id)) return { blocked: 'gone' };
  if (!inReach(scene, state.bay, item.cell)) return { blocked: 'reach' };
  const cargo = [...state.cargo, item.id];
  if (loadSize(scene, cargo) > scene.slots) return { blocked: 'capacity' };
  const trip = traverse(scene, state, item.cell);
  if (!trip) return { blocked: 'sign' };
  if (!canDockLater(scene, trip.next, cargo)) return { blocked: dockIssue(scene, sortYard(state, cargo).yard) === 'direct' ? 'direct' : 'order' };
  trip.next.cargo = cargo;
  return trip;
}

function unload(scene, state) {
  if (!state.cargo.length) return { blocked: 'empty' };
  const { delivered, yard } = sortYard(state);
  const blocked = dockIssue(scene, yard);
  if (blocked) return { blocked };
  const trip = traverse(scene, state, ground(state.bay));
  if (!trip) return { blocked: 'sign' };
  trip.next = {
    ...trip.next, yard, delivered, cargo: [], runs: state.runs + 1,
    peak: Math.max(state.peak, yard.length)
  };
  return trip;
}

function moveTruck(state) {
  if (state.cargo.length || state.cell !== ground(state.bay)) return { blocked: 'dock' };
  const bay = 1 - state.bay;
  return {
    path: [], waiting: 0,
    next: {
      ...state, bay, cell: ground(bay),
      clock: state.clock + parkingTime, parked: state.parked + 1
    }
  };
}

export function preview(scene, state, cmd) {
  if (isComplete(scene, state)) return { blocked: 'done' };
  if (cmd === 'shift') return moveTruck(state);
  if (cmd === 'unload') return unload(scene, state);
  const item = scene.boxes.find(b => pick(b.id) === cmd);
  if (!item) return { blocked: 'invalid' };
  return collect(scene, state, item);
}

export function step(scene, state, cmd) {
  const move = preview(scene, state, cmd);
  if (move.blocked) throw new RangeError('Invalid lift command: ' + move.blocked);
  return move.next;
}

export function result(scene, state) {
  if (!isComplete(scene, state)) return null;
  // Finishing always counts. The target is a replay challenge, never
  // a deadline that forces a restart or creates an unwinnable state.
  const extra = Math.max(0, state.clock - scene.target);
  return {
    score: Math.max(40, 100 - extra),
    moves: state.runs + state.parked + scene.boxes.length
  };
}
