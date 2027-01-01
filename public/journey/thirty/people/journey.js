// Integer seconds since the driver's decision. The clocks, headways and
// crossing phases are fictional, fixed estimates shared by both branches.
export const speeds = [85, 100, 115];

export function clock(scene, offset = 0) {
  const absolute = scene.start + offset;
  const pad = n => String(n).padStart(2, '0');
  const hours = Math.floor(absolute / 3600) % 24;
  return [hours, Math.floor(absolute / 60) % 60, absolute % 60].map(pad).join(':') +
    (absolute >= 86400 ? ' +1' : '');
}

export function duration(seconds) {
  const rest = String(seconds % 60).padStart(2, '0');
  return Math.floor(seconds / 60) + ':' + rest;
}

// Use the same pace on every foot leg for the selected traveler. Rounding
// up avoids crediting a departure before the walk has actually finished.
export function walking(meters, centimetersPerSecond, pace = 100) {
  return Math.ceil(meters * 10000 / (centimetersPerSecond * pace));
}

export function nextService(ready, reference, interval) {
  return reference + Math.ceil((ready - reference) / interval) * interval;
}

export function redWait(signal, when) {
  const phase = (signal.phase + when) % signal.period;
  return phase < signal.green ? 0 : signal.period - phase;
}

export function journey(scene, who, hold, pace = 100) {
  if (!Number.isInteger(who) || !scene.people[who] || typeof hold !== 'boolean' || !speeds.includes(pace)) {
    throw new RangeError('Invalid viewpoint');
  }
  return atSecond(scene,who,hold ? 30 : 0,pace);
}

// Between the two narrative choices, a timetable experiment can ask
// exactly when the runner boards or a connection becomes unreachable.
export function atSecond(scene, who, gate, pace = 100) {
  if (!Number.isInteger(gate) || gate<0 || gate>60 ||
      !Number.isInteger(who) || !scene.people[who] || !speeds.includes(pace)) {
    throw new RangeError('Invalid experiment');
  }
  const rider = scene.people[who];
  const legs = [];
  let time = 0;
  function add(kind, seconds, place, meters = 0) {
    if (seconds) legs.push({ kind, start: time, end: time + seconds, place, meters });
    time += seconds;
  }
  function walk(kind, meters, place) {
    add(kind, walking(meters, rider.speed, pace), place, meters);
  }
  if (rider.approach) {
    walk('approach', rider.approach, scene.origin);
    add('board', 3, scene.origin);
  }
  const ready = time;
  const missed = ready > gate;
  const departure = missed ? nextService(ready, scene.interval, scene.interval) : gate;
  add(missed ? 'next' : 'hold', departure - ready, scene.origin);
  const stop = scene.stops[rider.stop];
  const cross = scene.signal;
  add('firstRide', cross.at, scene.crossing);
  const red = redWait(cross, time);
  add('signal', red, scene.crossing);
  add('ride', stop.travel - cross.at, stop.name);
  const alight = time;
  let connection = null;
  if (rider.transfer) {
    const { meters, reference, interval, ride, name } = rider.transfer;
    walk('change', meters, stop.name);
    add('platform', 5, stop.name);
    const leave = nextService(time, reference, interval);
    connection = { ready: time, leave, wait: leave - time };
    add('wait', leave - time, stop.name);
    add('transfer', ride, name);
  }
  walk('walk', rider.walk, rider.destination);
  const arrival = time;
  const { open, close } = rider;
  const met = arrival <= close;
  if (met && arrival < open) add('early', open - arrival, rider.destination);
  const contact = time;
  add(met ? 'meeting' : 'instead', met ? rider.together : rider.alone, rider.destination);
  return {
    legs, ready, gate, missed, departure, red, alight, connection, arrival, met, contact,
    ending: time, event: met ? rider.meet : rider.other
  };
}

export function compare(scene, who, pace = 100) {
  const now = journey(scene, who, false, pace);
  const hold = journey(scene, who, true, pace);
  const marks = new Set([0, 30]);
  for (const branch of [now, hold]) {
    for (const step of branch.legs) marks.add(step.end);
  }
  return { now, hold, marks: [...marks].sort((a, b) => a - b) };
}

// A boundary belongs to the next leg. Once the evening vignette has
// finished, keep it finished even as the other branch continues.
export function locate(branch, second) {
  const leg = branch.legs.find(step => step.start <= second && second < step.end);
  if (!leg) return null;
  return { ...leg, remaining: leg.end - second, fraction: (second - leg.start) / (leg.end - leg.start) };
}
