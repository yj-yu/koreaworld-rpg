export const tickSeconds = 30;
export const actions = [
  { key: 'go', hold: 0, pass: 0 },
  { key: 'hold', hold: 1, pass: 0 },
  { key: 'wait', hold: 2, pass: 0 },
  { key: 'signal', hold: 0, pass: 1 },
  { key: 'both', hold: 1, pass: 1 }
];

export function initial(scene) {
  return {
    bus: 0, stamps: [-1, -1, -1, -1], served: [0, 0, 0],
    tokens: scene.tokens, delay: 0, wait: 0, totalWait: 0, crowded: 0,
    shortest: null, longest: null, peakQueue: 0, leftBehind: 0
  };
}

export function timetable(scene, bus) {
  const [slot, seats, late = 0, ab = 0, bc = 0, cd = 0] = scene.fleet[bus];
  const extra = Number(scene.hold && bus === 0);
  return {
    slot, seats, ready: slot + late + extra, traffic: [ab, bc, cd],
    due: slot + scene.base[0] + scene.base[1] + scene.base[2] + scene.pad
  };
}

export function clock(scene, tick) {
  const [hour, minute] = scene.start;
  const halves = (120 * hour + minute * 2 + tick) % (24 * 120);
  const pad = n => String(n).padStart(2, '0');
  return pad(Math.floor(halves / 120)) + ':' + pad(Math.floor(halves / 2) % 60) +
    (halves % 2 ? ':30' : ':00');
}

export function served(state) {
  return state.served[0] + state.served[1] + state.served[2];
}

export function available(scene, state) {
  if (state.bus >= scene.fleet.length) return [];
  return actions.filter(action => action.pass <= state.tokens);
}

// Process one bus across all four stops. A dispatch decision reserves
// the service time at each stop. The next vehicle may not overtake it.
// This makes it possible to plan a fleet one bus at a time, even when
// several buses are simultaneously in transit in the displayed timetable.
export function advance(scene, previous, key, log) {
  const action = actions.find(a => a.key === key);
  if (!action || action.pass > previous.tokens || previous.bus >= scene.fleet.length) return null;
  const bus = timetable(scene, previous.bus);
  let time = bus.ready + action.hold, riders = 0;
  const unload = [0, 0, 0, 0];
  const next = {
    ...previous, bus: previous.bus + 1, tokens: previous.tokens - action.pass,
    stamps: [], served: [...previous.served]
  };

  for (let stop = 0; stop < 4; stop++) {
    const arrival = time;
    time = Math.max(time, previous.stamps[stop] + 1);
    next.stamps.push(time);
    riders -= unload[stop];
    const queue = scene.passengers[stop];
    let boarded = 0, left = 0, oldest = 0, maxWait = 0;
    if (queue) {
      let index = previous.served[stop];
      // Riders arriving exactly on the service tick can board. Doors
      // close at that tick, before the extra boarding time is charged.
      while (index < queue.length && queue[index].tick <= time && riders < bus.seats) {
        const rider = queue[index++];
        const wait = time - rider.tick;
        next.totalWait += wait;
        maxWait = Math.max(maxWait, wait);
        unload[rider.to]++;
        riders++;
        boarded++;
      }
      next.served[stop] = index;
      while (queue[index + left]?.tick <= time) left++;
      if (left) oldest = time - queue[index].tick;
      next.wait = Math.max(next.wait, maxWait, oldest);
      next.leftBehind += left;
      next.peakQueue = Math.max(next.peakQueue, boarded + left);
    }
    const dwell = Number(boarded >= scene.crowd);
    next.crowded += dwell;
    const transit = stop === 3 ? 0 :
      scene.base[stop] + bus.traffic[stop] - (stop === 1 ? action.pass : 0);
    if (log) log.push({
      stop, arrival, time, gap: previous.bus ? time - previous.stamps[stop] : null,
      alight: unload[stop], boarded, left, oldest, maxWait, riders,
      dwell, transit, depart: time + dwell
    });
    time += dwell + transit;
  }

  if (previous.bus) {
    const gap = time - previous.stamps[3];
    next.shortest = Math.min(next.shortest ?? gap, gap);
    next.longest = Math.max(next.longest ?? gap, gap);
  }
  next.delay += Math.max(0, time - bus.due);
  return next;
}

export function preview(scene, state, key) {
  const stops = [];
  const next = advance(scene, state, key, stops);
  if (!next) return null;
  return {
    key, next, stops, bus: timetable(scene, state.bus),
    delay: next.delay - state.delay,
    gap: stops[3].gap,
    boarded: served(next) - served(state),
    missed: next.leftBehind - state.leftBehind
  };
}

export function issues(scene, state) {
  const failures = [];
  if (state.shortest !== null && state.shortest < scene.gap[0]) failures.push('close');
  if (state.longest !== null && state.longest > scene.gap[1]) failures.push('far');
  if (state.wait > scene.wait) failures.push('slow');
  if (state.delay > scene.budget) failures.push('late');
  if (state.bus === scene.fleet.length && served(state) < scene.total) failures.push('left');
  return failures;
}

export function result(scene, state) {
  if (state.bus !== scene.fleet.length || issues(scene, state).length) return null;
  return { moves: state.bus, seconds: state.delay * tickSeconds };
}

export function replay(scene, commands) {
  if (!Array.isArray(commands) || commands.length > scene.fleet.length) return null;
  let state = initial(scene);
  const trips = [];
  for (const key of commands) {
    const trip = preview(scene, state, key);
    if (!trip) return null;
    state = trip.next;
    trips.push(trip);
  }
  return { state, trips };
}
