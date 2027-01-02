import { position, solve } from './puzzle.js';

// The three museums draw from one sponsorship. A revised offer reserves
// its face value even at a second-price sale, separate from local payments.
export const routes = [
  {
    title: ['가마터를 따라', 'Following the kilns'],
    theme: ['한정된 후원금으로 세 전시를 모두 살려 보세요.',
      'Keep all three shows afloat on a limited sponsorship.'],
    stops: [
      [5, 'KAC1/4/1/0.4.0-0.5.0-0.0.4-0.0.5-0.5.0-0.0.0/1.4.8.13.11'],
      [4, 'KAC1/3/1/0.9.0-0.3.0-0.5.0-7.0.0-0.0.0-0.4.0/4.7.1.9.16'],
      [5, 'KAC1/2/3/6.0.0-0.0.4-7.0.0-6.0.0-0.0.4-0.0.0/0.5.9.6.14'],
    ],
  },
  {
    title: ['두 번째 가격의 비밀', 'Secrets of the second price'],
    theme: ['낙찰가보다 입찰액이 더 클 수 있습니다. 후원금은 봉투에 쓴 숫자만큼 듭니다.',
      'A payment may be smaller than the bid. The sponsor still covers the written offer.'],
    stops: [
      [1, 'KAC1/1/3/5.0.0-0.0.0-10.0.0-0.10.0-0.0.8-0.0.0/0.6.10'],
      [3, 'KAC1/3/1/0.9.0-0.3.0-0.5.0-0.0.0-4.0.0-0.4.0/4.7.1.16.12'],
      [2, 'KAC1/5/1/8.0.0-7.0.0-0.0.0-0.5.0-0.4.0-3.0.0/15.13.0.3'],
    ],
  },
  {
    title: ['봉투를 열기 전', 'Before the opening'],
    theme: ['초반의 선택으로 후반의 소장품까지 바뀝니다. 상대가 다시 쓴 금액도 확인하세요.',
      'Early choices reshape later collections. Watch the rivals revise their bids.'],
    stops: [
      [0, 'KAC1/5/1/0.0.0-7.0.0-5.0.0-0.5.0-0.4.0-3.0.0/3.6.13.15'],
      [1, 'KAC1/3/4/0.5.0-0.0.0-0.5.0-0.6.0-0.9.0-0.0.0/10.7.1.13'],
      [1, 'KAC1/2/1/5.0.0-0.0.0-0.4.0-0.9.0-0.4.0-5.0.0/7.0.15.10.13'],
    ],
  },
  {
    title: ['세 전시장의 약속', 'Pledge to three galleries'],
    theme: ['다른 전시장에서 아낀 후원금으로 가장 큰 점수 차를 만들어 보세요.',
      'Use savings at one gallery to increase the lead at another.'],
    stops: [
      [3, 'KAC1/4/3/0.5.0-0.0.4-5.0.0-0.0.0-0.0.6-3.0.0/5.1.6.15.14'],
      [2, 'KAC1/1/3/5.0.0-0.0.8-0.0.0-0.10.0-0.0.8-0.0.0/0.5.10'],
      [2, 'KAC1/3/3/0.0.10-0.0.7-0.0.0-0.0.10-0.3.0-0.0.0/5.2.11'],
    ],
  },
];

export function* prepare(index) {
  if (!Number.isInteger(index) || !routes[index]) return null;
  const solutions = [];
  for (const [turn, code] of routes[index].stops) {
    const puzzle = position(code, turn);
    if (!puzzle) return null;
    const worker = solve(puzzle);
    let step;
    do {
      step = worker.next();
      yield solutions.length;
    } while (!step.done);
    if (!step.value) return null;
    solutions.push(step.value);
  }
  const minimum = solutions.map(s => Math.min(...s.wins.map(row => row.move.amount)));
  const floor = minimum.reduce((a, b) => a + b, 0);
  return { index, solutions, minimum, floor };
}

function better(candidate, previous) {
  if (!previous) return true;
  return candidate.lead > previous.lead ||
    (candidate.lead === previous.lead && candidate.cost < previous.cost);
}

// Retain the greatest sum of leads at each spend. Locked bids restrict a
// gallery to one choice when asking if an unfinished tour is recoverable.
export function frontier(series, locked = []) {
  let states = new Map([[0, { cost: 0, lead: 0, entries: [] }]]);
  for (const [index, solution] of series.solutions.entries()) {
    const next = new Map();
    const choice = locked[index];
    if (choice && !solution.wins.includes(choice)) return [];
    for (const row of choice ? [choice] : solution.wins) {
      for (const state of states.values()) {
        const cost = state.cost + row.move.amount;
        const lead = state.lead + row.result.margin;
        const candidate = { cost, lead, entries: state.entries.concat(row) };
        if (better(candidate, next.get(cost))) next.set(cost, candidate);
      }
    }
    states = next;
  }
  const rows = [...states.values()].sort((a, b) => a.cost - b.cost);
  const result = [];
  for (const row of rows) {
    if (better(row, result.at(-1))) result.push(row);
  }
  return result;
}

export function budget(series, level) {
  if (![0, 1, 2].includes(level)) return null;
  return series.floor + [6, 2, 0][level];
}

export function target(series, level, choices = []) {
  const cap = budget(series, level);
  if (cap === null) return null;
  return frontier(series, choices).filter(item => item.cost <= cap).at(-1) ?? null;
}

export function campaign(series, level) {
  const limit = budget(series, level);
  if (limit === null) return null;
  const goal = target(series, level);
  const empty = () => series.solutions.map(() => null);
  let history = [empty()];
  let cursor = 0;
  function change(next) {
    if (next.every((x, i) => x === history[cursor][i])) return false;
    history.splice(cursor + 1);
    history.push(next);
    if (history.length > 50) history.shift();
    cursor = history.length - 1;
    return true;
  }
  function pick(index, column, amount) {
    if (!Number.isInteger(index) || !series.solutions[index]) return false;
    const solution = series.solutions[index];
    const entry = [...solution.wins, ...solution.losses, ...solution.stops]
      .find(item => item.move.column === column && item.move.amount === amount);
    if (!entry) return false;
    const next = history[cursor].slice();
    next[index] = entry;
    return change(next);
  }
  function clear(index) {
    if (!Number.isInteger(index) || !series.solutions[index]) return false;
    const next = history[cursor].slice();
    next[index] = null;
    return change(next);
  }
  function status() {
    const entries = history[cursor];
    const chosen = entries.filter(Boolean);
    const wins = chosen.filter(entry => entry.win);
    const spend = chosen.reduce((sum, entry) => sum + entry.move.amount, 0);
    const lead = wins.reduce((sum, entry) => sum + entry.result.margin, 0);
    const complete = wins.length === entries.length && spend <= limit;
    const stars = !complete ? 0 : lead < goal.lead ? 1 : spend > goal.cost ? 2 : 3;
    return {
      chosen: chosen.length, wins: wins.length, spend, lead, complete, stars,
      remaining: limit - spend, short: Math.max(0, spend - limit),
    };
  }
  function code() {
    const rows = history[cursor].map(entry => entry ? entry.move.column + '.' + entry.move.amount : '_');
    return ['KAT1', series.index, level, rows.join('-')].join('/');
  }
  function load(text) {
    const parsed = parseTour(text);
    if (!parsed || parsed.index !== series.index || parsed.level !== level) return false;
    const next = empty();
    for (const [i, choice] of parsed.moves.entries()) {
      if (!choice) continue;
      const { wins, losses, stops } = series.solutions[i];
      next[i] = [...wins, ...losses, ...stops].find(row =>
        row.move.column === choice.column && row.move.amount === choice.amount);
      if (!next[i]) return false;
    }
    change(next);
    return true;
  }
  return {
    limit, level, goal, series, status, pick, clear, load, code,
    reset() { return change(empty()); },
    get entries() { return history[cursor].slice(); },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor + 1 < history.length; },
    undo() {
      if (!cursor) return false;
      cursor--;
      return true;
    },
    redo() {
      if (cursor + 1 === history.length) return false;
      cursor++;
      return true;
    },
    outlook() {
      const locked = history[cursor];
      const possible = target(series, level, locked);
      const fixes = locked.map((choice, i) => {
        if (!choice) return null;
        const kept = locked.slice();
        kept[i] = null;
        return target(series, level, kept);
      });
      return { possible, fixes };
    },
  };
}

export function parseTour(text) {
  if (typeof text !== 'string' || text.length > 28) return null;
  const match = /^KAT1\/(\d)\/([0-2])\/([0-9_.-]+)$/.exec(text);
  if (!match || match[0] !== text) return null;
  const index = Number(match[1]);
  const level = Number(match[2]);
  const rows = match[3].split('-');
  if (!routes[index] || rows.length !== routes[index].stops.length) return null;
  const moves = [];
  for (const row of rows) {
    if (row === '_') {
      moves.push(null);
      continue;
    }
    if (!/^[0-2]\.(0|[1-9]\d?)$/.test(row)) return null;
    const [column, amount] = row.split('.').map(Number);
    moves.push({ column, amount });
  }
  return { index, level, moves };
}
