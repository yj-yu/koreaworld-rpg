// Times in the engine never wrap at midnight. Only printed clock faces do.
export function clock(board, offset) {
  const total = board.base + offset;
  const part = unit => String(unit).padStart(2, '0');
  return part(Math.floor(total / 3600) % 24) + ':' + part(Math.floor(total / 60) % 60)
    + ':' + part(total % 60) + (total >= 86400 ? ' +1' : '');
}

export function initial(board, hold) {
  const plans = board.riders.map(r => ({
    stop: r.start, time: r.offset + (hold && r.delay ? 30 : 0),
    walk: 0, rides: 0, task: false, legs: []
  }));
  return { board, hold, plans, traveler: 0 };
}

export function solved(state) {
  return state.traveler === state.plans.length;
}

export function active(state) {
  return state.plans[state.traveler];
}

export function reserved(state, key) {
  return state.plans.some(p => p.legs.some(leg => leg.key === key && leg.edge.seat));
}

export function issues(state, leg) {
  const profile = state.board.riders[state.traveler];
  const { edge } = leg;
  const errors = [];
  if (leg.slack < 0) errors.push('missed');
  if (edge.seat && reserved(state, leg.key)) errors.push('full');
  if (profile.stepFree && edge.stairs) errors.push('stairs');
  if (leg.walk > profile.metres) errors.push('distance');
  if (leg.rides > profile.rides) errors.push('rides');
  if (edge.to === profile.goal && profile.via != null && !leg.task) errors.push('task');
  if (leg.time > profile.deadline) errors.push('late');
  return errors;
}

// Show *all* departures including missed and later ones. Automatically
// choosing the earliest run would hide the need to save a seat for B.
export function boardChoices(state) {
  if (solved(state)) return [];
  const rider = active(state);
  const profile = state.board.riders[state.traveler];
  const choices = [];
  for (const edge of state.board.outgoing[rider.stop]) {
    const ready = rider.time + edge.access;
    const departures = edge.metres ? [ready] : edge.departures;
    departures.forEach((depart, trip) => {
      const arrive = depart + edge.duration;
      const delay = !rider.task && profile.via === edge.to ? profile.task : 0;
      const leg = {
        key: edge.index + '.' + trip,
        edge, trip, ready, depart, arrive, delay,
        time: arrive + delay,
        slack: edge.metres ? null : depart - ready,
        walk: rider.walk + (edge.metres || 0),
        rides: rider.rides + (edge.metres ? 0 : 1),
        task: rider.task || delay > 0
      };
      choices.push({ leg, errors: issues(state, leg) });
    });
  }
  return choices;
}

function take(state, leg) {
  const plans = [...state.plans];
  const { traveler, board } = state;
  plans[traveler] = {
    stop: leg.edge.to, time: leg.time, walk: leg.walk, rides: leg.rides,
    task: leg.task, legs: [...plans[traveler].legs, leg]
  };
  const done = leg.edge.to === board.riders[traveler].goal;
  return { ...state, plans, traveler: done ? traveler + 1 : traveler };
}

export function boardTrip(state, key) {
  const match = boardChoices(state).find(c => c.leg.key === key);
  if (!match || match.errors.length) return { errors: match?.errors || ['unknown'] };
  return { state: take(state, match.leg), leg: match.leg };
}

// These authored networks have no loops. Enumerating journeys is small
// enough to keep alternative seats and every non-dominated walking path.
export function journeys(state) {
  const answers = [];
  function search(next, path) {
    if (solved(next)) {
      answers.push({ state: next, path, ...metrics(next) });
      return;
    }
    for (const { errors, leg } of boardChoices(next)) {
      if (!errors.length) search(take(next, leg), [...path, leg.key]);
    }
  }
  search(state, []);
  return answers;
}

export function metrics(state) {
  const legs = state.plans.flatMap(p => p.legs);
  const margins = legs.filter(leg => leg.slack != null).map(leg => leg.slack);
  const end = Math.max(...state.plans.map(p => p.time));
  const walk = state.plans.reduce((n, p) => n + p.walk, 0);
  const rides = state.plans.reduce((n, p) => n + p.rides, 0);
  const total = state.plans.reduce((n, p) => n + p.time, 0);
  return { end, walk, rides, total, margin: margins.length ? Math.min(...margins) : null };
}

export function rank(answers, priority = 'early') {
  return [...answers].sort((a, b) => {
    if (priority === 'walk' && a.walk !== b.walk) return a.walk - b.walk;
    if (priority === 'buffer') {
      const left = a.margin ?? Infinity;
      const right = b.margin ?? Infinity;
      if (left !== right) return right - left;
    }
    return a.end - b.end || a.total - b.total || a.walk - b.walk || a.rides - b.rides;
  });
}

export function fastest(state) {
  return rank(journeys(state))[0] || null;
}
