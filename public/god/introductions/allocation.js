// Each visit reserves one citizen for a half-open time interval. A team
// spends tickets from one wallet and must return before the same deadline.
export function overlap(a, b) {
  return a.id === b.id && a.start < b.end && b.start < a.end;
}

export function conflict(a, b) {
  for (const visit of a.visits) {
    const other = b.visits.find(v => overlap(visit, v));
    if (other) return { id: visit.id, start: Math.max(visit.start, other.start), end: Math.min(visit.end, other.end) };
  }
  return null;
}

function valid(stage, picks) {
  return Array.isArray(picks) && picks.length === stage.jobs.length &&
    stage.jobs.every((job, i) => Number.isInteger(picks[i]) && picks[i] >= 0 && picks[i] < job.menu.length);
}

export function inspect(stage, picks) {
  if (!valid(stage, picks)) return null;
  let tickets = 0, finish = 0, metres = 0;
  const clashes = [];
  const routes = stage.jobs.map((job, i) => job.menu[picks[i]]);
  routes.forEach((route, i) => {
    tickets += route.tickets;
    finish = Math.max(finish, route.finish);
    metres += route.metres;
    for (let j = 0; j < i; j++) {
      const meeting = conflict(routes[j], route);
      if (meeting) clashes.push({ left: j, right: i, ...meeting });
    }
  });
  const short = Math.max(0, tickets - stage.budget);
  const late = Math.max(0, finish - stage.deadline);
  return { tickets, finish, metres, clashes, short, late, ok: !short && !late && !clashes.length };
}

// Compare proposals only when the same remaining routes are available.
// A cheaper assignment that blocks tomorrow's only meeting must survive
// in a separate bucket from one that leaves the meeting open.
const noWorse = (a, b) => a.edits <= b.edits && a.tickets <= b.tickets &&
  a.finish <= b.finish && a.metres <= b.metres;

function insert(bucket, point) {
  if (bucket.some(old => noWorse(old, point))) return;
  for (let i = bucket.length - 1; i >= 0; --i) {
    if (noWorse(point, bucket[i])) bucket.splice(i, 1);
  }
  bucket.push(point);
}

function compile(jobs) {
  let bit = 1n;
  const masks = [];
  const rows = jobs.map(({ menu }) => {
    let mask = 0n;
    const row = menu.map((route, index) => {
      const entry = { index, route, bit, blocks: 0n };
      mask |= bit;
      bit <<= 1n;
      return entry;
    });
    masks.push(mask);
    return row;
  });
  for (const [i, row] of rows.entries()) {
    for (const entry of row) {
      for (let j = i + 1; j < rows.length; j++) {
        for (const next of rows[j]) {
          if (conflict(entry.route, next.route)) entry.blocks |= next.bit;
        }
      }
    }
  }
  return { rows, masks };
}

const byEdits = (a, b) => a.edits - b.edits || a.finish - b.finish ||
  a.tickets - b.tickets || a.metres - b.metres;

export function planner(stage) {
  const { rows, masks } = compile(stage.jobs);
  function alternatives(current, fixed = []) {
    if (!valid(stage, current) || !Array.isArray(fixed) ||
        fixed.some(i => !Number.isInteger(i) || !rows[i])) return [];
    const locked = new Set(fixed);
    const options = rows.map((row, i) => locked.has(i) ? [row[current[i]]] : row);
    const allowed = options.map(row => row.reduce((mask, entry) => mask | entry.bit, 0n));
    const active = allowed.reduce((a, b) => a | b, 0n);
    let states = new Map([[0n, [{ picks: [], tickets: 0, finish: 0, metres: 0, edits: 0 }]]]);
    for (const [i, row] of options.entries()) {
      const next = new Map();
      for (const [blocked, bucket] of states) {
        for (const entry of row) {
          if (blocked & entry.bit) continue;
          const route = entry.route;
          if (route.finish > stage.deadline) continue;
          const key = ((blocked & ~masks[i]) | entry.blocks) & active;
          if (allowed.some((mask, j) => j > i && !(mask & ~key))) continue;
          for (const old of bucket) {
            const tickets = old.tickets + route.tickets;
            if (tickets > stage.budget) continue;
            if (!next.has(key)) next.set(key, []);
            insert(next.get(key), {
              tickets,
              finish: Math.max(old.finish, route.finish),
              metres: old.metres + route.metres,
              picks: [...old.picks, entry.index],
              edits: old.edits + Number(entry.index !== current[i]),
            });
          }
        }
      }
      states = next;
    }
    return (states.get(0n) || []).sort(byEdits);
  }

  // Find every smallest set of locks the player could release. Do not
  // silently change a locked route or charge more than the available fare.
  function release(current, fixed) {
    if (!valid(stage, current) || !Array.isArray(fixed) ||
        fixed.some(i => !Number.isInteger(i) || !rows[i])) return [];
    const ids = [...new Set(fixed)];
    const answers = [];
    function choose(start, count, removed) {
      if (count === 0) {
        const [proposal] = alternatives(current, ids.filter(i => !removed.includes(i)));
        if (proposal) answers.push({ removed, proposal });
        return;
      }
      for (let i = start; i <= ids.length - count; i++) {
        choose(i + 1, count - 1, [...removed, ids[i]]);
      }
    }
    for (let k = 1; k <= ids.length && !answers.length; k++) choose(0, k, []);
    return answers;
  }
  return { alternatives, release };
}

export function assignmentBoard(stage, initial = stage.jobs.map(() => 0), resume = null) {
  if (!valid(stage, initial)) throw new RangeError('Invalid crew assignment');
  const solver = planner(stage);
  let history = [{ picks: [...initial], fixed: [] }];
  let cursor = 0;
  if (resume !== null) {
    const [frames, position] = resume;
    if (!Array.isArray(frames) || !frames.length || frames.length > 101 ||
        !Number.isInteger(position) || position < 0 || position >= frames.length) {
      throw new RangeError('Invalid assignment history');
    }
    history = frames.map(frame => {
      if (!Array.isArray(frame) || frame.length !== 2) throw new RangeError('Invalid crew frame');
      const [picks, fixed] = frame;
      if (!valid(stage, picks) || !Array.isArray(fixed) || fixed.length > picks.length ||
          fixed.some(i => !Number.isInteger(i) || !stage.jobs[i]) || new Set(fixed).size !== fixed.length) {
        throw new RangeError('Invalid crew choices');
      }
      return { picks: [...picks], fixed: [...fixed] };
    });
    cursor = position;
  }
  const read = () => history[cursor];
  const snapshot = () => ({ picks: [...read().picks], fixed: [...read().fixed],
    undo: cursor > 0, redo: cursor < history.length - 1, ...inspect(stage, read().picks) });
  function push(picks, fixed) {
    if (!valid(stage, picks)) return false;
    history = history.slice(0, cursor + 1);
    history.push({ picks: [...picks], fixed: [...fixed] });
    if (history.length > 101) history.shift();
    cursor = history.length - 1;
    return true;
  }
  function select(i, j) {
    const { fixed, picks } = read();
    if (!Number.isInteger(i) || !stage.jobs[i] || fixed.includes(i) || picks[i] === j) return false;
    return push(picks.with(i, j), fixed);
  }
  function pin(i) {
    if (!Number.isInteger(i) || !stage.jobs[i]) return false;
    const { fixed, picks } = read();
    return push(picks, fixed.includes(i) ? fixed.filter(x => x !== i) : [...fixed, i]);
  }
  function preview() {
    const source = read();
    const { picks, fixed } = source;
    const choices = solver.alternatives(picks, fixed);
    const releases = choices.length ? [] : solver.release(picks, fixed);
    function offer(plan, removed) {
      const changes = [];
      const target = [...plan.picks];
      const locks = fixed.filter(i => !removed.includes(i));
      target.forEach((to, i) => {
        if (to !== picks[i]) changes.push({ i, from: picks[i], to });
      });
      return { ...plan, changes, removed,
        apply: () => read() === source && changes.length > 0 && push(target, locks) };
    }
    return [...choices.map(plan => offer(plan, [])),
      ...releases.map(({ proposal, removed }) => offer(proposal, removed))];
  }
  return {
    snapshot, select, pin, preview,
    save: () => [history.map(h => [[...h.picks], [...h.fixed]]), cursor],
    undo() { if (cursor === 0) return false; cursor--; return true; },
    redo() { if (cursor + 1 === history.length) return false; cursor++; return true; },
    reset() { return push(initial, []); },
  };
}
