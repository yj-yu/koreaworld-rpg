// A rack belongs to one stand. A replacement from the reserve goes through
// the same line, so a damaged piece never leaves with the customer's set.
export const kinds = ['cup', 'bowl', 'plate', 'tray'];
export const bins = ['rack', 'scrape', 'reserve'];
export const stands = ['tea', 'noodles', 'pancake', 'rice', 'fruit', 'soup', 'cafe', 'corn'];
export const depot = -1;

function drawFrom(seed) {
  let x = seed >>> 0;
  return n => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0;
    return Math.floor(x / 4294967296 * n);
  };
}

function shuffle(draw, list) {
  for (let i = list.length - 1; i > 0; --i) {
    const j = draw(i + 1);
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function shift(seed, level, month) {
  const draw = drawFrom(seed ^ (level * 1447) ^ (month * 65497));
  const n = level + 2;
  const booths = shuffle(draw, [...stands]).slice(0, n);
  const positions = shuffle(draw, [[1,1], [2,3], [3,1], [5,1], [6,3], [7,1], [1,4], [7,4]]);
  const bags = shuffle(draw, Array.from({length:n + level}, (_, i) => i % n));
  const states = shuffle(draw, Array.from({length:bags.length}, (_, i) => i % bins.length));
  const racks = booths.map((booth, i) => ({
    booth, pos: positions[i],
    wash: 2 + draw(4), dry: 2 + draw(4),
    size: level > 1 && i === n - 1 ? 2 : 1,
    pieces: []
  }));
  const items = bags.map((id, i) => {
    const rack = racks[id];
    const action = bins[states[i]];
    const kind = kinds[draw(kinds.length)];
    if (action === 'scrape') rack.wash += 2;
    if (kind === 'bowl' || kind === 'cup') rack.dry++;
    rack.pieces.push(kind);
    return {id, kind, action};
  });
  return {items, racks, capacity: level === 3 ? 3 : 2, start: [4,4]};
}

export function inspect(game, decisions) {
  if (decisions.length > game.items.length) throw new RangeError('Too many pieces');
  let replaced = 0, scraped = 0;
  for (const [i, action] of decisions.entries()) {
    if (action !== game.items[i].action) throw new Error('Return needs a different treatment');
    if (action === 'reserve') ++replaced;
    if (action === 'scrape') ++scraped;
  }
  return {replaced, scraped, waiting:game.items.length - decisions.length};
}

function checkId(game, id, seen) {
  if (!Number.isInteger(id) || !game.racks[id] || seen.has(id)) throw new RangeError('Invalid rack');
  seen.add(id);
}

// The two conveyors overlap. A rack dries in the order in which it
// left the washer, and a drying rack cannot be dispatched early.
export function washLine(game, order) {
  const seen = new Set();
  const ready = [];
  let wet = 0, dry = 0, idle = 0;
  const rows = order.map(id => {
    checkId(game, id, seen);
    const rack = game.racks[id];
    const begin = wet;
    wet += rack.wash;
    const transfer = Math.max(wet, dry);
    idle += transfer - dry;
    dry = transfer + rack.dry;
    ready[id] = dry;
    return {id, begin, wet, transfer, dry};
  });
  return {rows, ready, end: dry, idle, complete: order.length === game.racks.length};
}

export function bestLine(game, prefix = []) {
  washLine(game, prefix);
  // For the two-machine flow shop, Johnson's rule still works on the
  // unscheduled suffix after an arbitrary fixed prefix.
  const early = [], late = [];
  game.racks.forEach(({wash, dry}, id) => {
    if (!prefix.includes(id)) (wash <= dry ? early : late).push(id);
  });
  early.sort((a, b) => game.racks[a].wash - game.racks[b].wash);
  late.sort((a, b) => game.racks[b].dry - game.racks[a].dry);
  const order = prefix.concat(early, late);
  return {order, ...washLine(game, order)};
}

export function distance([x, y], [a, b]) {
  return Math.abs(x - a) + Math.abs(y - b);
}

export function dispatch(game, ready, path) {
  if (game.racks.some((_, i) => !Number.isFinite(ready[i]) || ready[i] < 0)) {
    throw new RangeError('All racks need release times');
  }
  const seen = new Set();
  const trips = [];
  let end = 0, steps = 0;
  let load = [], weight = 0;
  function send() {
    if (!load.length) throw new RangeError('Empty trip');
    const leave = Math.max(end, ...load.map(id => ready[id]));
    const stops = [];
    let place = game.start, time = leave;
    for (const id of load) {
      const pos = game.racks[id].pos;
      const leg = distance(place, pos);
      steps += leg;
      time += leg + 1;
      stops.push({id, time});
      place = pos;
    }
    const home = distance(place, game.start);
    steps += home;
    end = time + home;
    trips.push({stops, leave, end, weight});
    load = [];
    weight = 0;
  }
  for (const id of path) {
    if (id === depot) {
      send();
      continue;
    }
    checkId(game, id, seen);
    weight += game.racks[id].size;
    if (weight > game.capacity) throw new RangeError('Cart overload');
    load.push(id);
  }
  const complete = seen.size === game.racks.length;
  if (complete && load.length) send();
  return {complete, trips, end, steps, free: game.capacity - weight, load};
}

export function options(game, state, path) {
  if (state.complete) return [];
  const choices = [];
  game.racks.forEach(({size}, id) => {
    if (!path.includes(id) && state.free >= size) choices.push(id);
  });
  if (state.load.length) choices.push(depot);
  return choices;
}

// A trip cannot leave until the *last* rack aboard is ready. Waiting for
// a neighbour can still be quicker than delivering the first rack alone.
// Enumerate legal partitions of at most five stops. Break ties by distance.
export function bestRoute(game, ready, prefix = []) {
  let best;
  function visit(path) {
    const state = dispatch(game, ready, path);
    if (state.complete) {
      if (!best || state.end < best.end || (state.end === best.end && state.steps < best.steps)) {
        best = {...state, path};
      }
      return;
    }
    if (best && state.end >= best.end) return;
    for (const choice of options(game, state, path)) visit([...path, choice]);
  }
  visit(prefix);
  return best;
}

export function report(game, decisions, misses, order, path) {
  const audit = inspect(game, decisions);
  const line = washLine(game, order);
  if (audit.waiting || !line.complete) throw new Error('Dishes not ready');
  const route = dispatch(game, line.ready, path);
  if (!route.complete) throw new Error('Delivery incomplete');
  const washing = bestLine(game).end;
  const closing = bestRoute(game, line.ready).end;
  const merits = Number(misses === 0) + Number(line.end === washing) + Number(route.end === closing);
  return {audit, line, route, washing, closing, stars: Math.max(1, merits)};
}
