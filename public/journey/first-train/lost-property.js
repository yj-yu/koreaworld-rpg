import { lines, places } from './network.js';
import { nights } from './nights.js';

// The last passenger picks up the wrong bag. Reconstruct the four claims
// from dispatch records and platform announcements before handing them back.
// Only fictional board services are used. The same delay applies at every stop.
export const items = {
  scarf: ['줄무늬 목도리', 'Striped scarf'],
  album: ['사진첩', 'Photo album'],
  stamp: ['나무 도장', 'Wooden stamp'],
  ball: ['야구공', 'Baseball'],
  radio: ['휴대용 라디오', 'Pocket radio'],
  keys: ['열쇠 꾸러미', 'Key ring'],
  glasses: ['빨간 안경', 'Red glasses'],
  pouch: ['동전 지갑', 'Coin purse'],
  hat: ['털모자', 'Wool hat'],
  gloves: ['장갑 한 켤레', 'Pair of gloves'],
  pen: ['만년필', 'Fountain pen'],
  book: ['시집', 'Book of poems']
};

// Each entry names a service, its run number and two stops on that run.
// These records use stable stop IDs so a board edit cannot silently swap them.
const desks = {
  clear: [
    ['scarf', 'owl', 0, 'hongdae', 'dangsan'],
    ['album', 'river', 1, 'market', 'sangsu'],
    ['stamp', 'press', 1, 'sinchon', 'hapjeong'],
    ['ball', 'owl', 3, 'yeonnam', 'hall']
  ],
  rain: [
    ['radio', 'press', 0, 'hongdae', 'dangsan'],
    ['keys', 'owl', 1, 'hapjeong', 'hall'],
    ['glasses', 'river', 2, 'market', 'park'],
    ['pouch', 'river', 3, 'sangsu', 'station']
  ],
  frugal: [
    ['hat', 'river', 2, 'hapjeong', 'mapo'],
    ['gloves', 'press', 1, 'sinchon', 'dangsan'],
    ['pen', 'owl', 3, 'hongdae', 'hall'],
    ['book', 'owl', 4, 'yeonnam', 'hapjeong']
  ],
  shift: [
    ['keys', 'press', 0, 'sinchon', 'home'],
    ['scarf', 'river', 1, 'market', 'park'],
    ['pen', 'owl', 1, 'hongdae', 'dangsan'],
    ['hat', 'river', 1, 'mapo', 'station']
  ],
  crossing: [
    ['radio', 'owl', 2, 'yeonnam', 'hall'],
    ['album', 'river', 2, 'sangsu', 'park'],
    ['ball', 'press', 1, 'hongdae', 'home'],
    ['book', 'river', 3, 'market', 'station'],
    ['stamp', 'dawn', 0, 'park', 'home']
  ],
  transfer: [
    ['gloves', 'river', 3, 'mapo', 'park'],
    ['hat', 'press', 2, 'hongdae', 'home'],
    ['keys', 'owl', 4, 'hapjeong', 'dangsan'],
    ['glasses', 'dawn', 0, 'hall', 'station'],
    ['scarf', 'river', 5, 'market', 'sangsu']
  ],
  wake: [
    ['pouch', 'first', 0, 'sinchon', 'home'],
    ['album', 'dawn', 2, 'hall', 'home'],
    ['stamp', 'river', 6, 'market', 'mapo'],
    ['pen', 'owl', 6, 'hongdae', 'dangsan'],
    ['gloves', 'press', 3, 'hapjeong', 'home']
  ],
  relay: [
    ['keys', 'dawn', 1, 'park', 'station'],
    ['ball', 'river', 5, 'market', 'sangsu'],
    ['hat', 'owl', 5, 'hongdae', 'dangsan'],
    ['book', 'press', 3, 'sinchon', 'hapjeong'],
    ['radio', 'first', 0, 'sinchon', 'home']
  ]
};

function ticket(id, [item, service, run, from, to]) {
  const line = lines.find(row => row.id === service);
  const offset = line.type === 'bus' ? nights[id].delay : 0;
  const start = line.starts[run] + offset;
  const board = line.calls.findIndex(([place]) => place === from);
  const exit = line.calls.findIndex(([place]) => place === to);
  if (!(board >= 0 && exit > board && Number.isInteger(start))) {
    throw new Error('Invalid ticket on ' + service);
  }
  const leave = start + line.calls[board][1];
  const arrive = start + line.calls[exit][1];
  return { item, service, from, to, leave, arrive, stops: exit - board, duration: arrive - leave };
}

// The tray order must not encode the answer. Use a repeatable shuffle for
// each round so an interrupted investigation can be resumed without a seed.
function mix(list, seed) {
  const out = [...list];
  let state = seed;
  for (let i = out.length - 1; i > 0; i--) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    const j = Math.floor((state / 4294967296) * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export function* permutations(values) {
  if (!values.length) {
    yield [];
    return;
  }
  for (const value of values) {
    const rest = values.filter(v => v !== value);
    for (const suffix of permutations(rest)) yield [value, ...suffix];
  }
}

// Every clue can be checked using only the printed tickets and item labels.
const tests = {
  earlier: (a, b) => a.leave < b.leave,
  later: (a, b) => a.arrive > b.arrive,
  longer: (a, b) => a.duration > b.duration,
  fewer: (a, b) => a.stops < b.stops,
  aboard: (a, b) => a.leave < b.leave && b.leave < a.arrive,
  together: (a, b) => a.service === b.service,
  different: (a, b) => a.to !== b.to,
  short: a => a.duration <= 20,
  express: a => a.stops === 1,
  notFrom: (a, stop) => a.from !== stop,
  notTo: (a, stop) => a.to !== stop
};

export function fits(tickets, assignment, clue) {
  const { kind, left, right, stop } = clue;
  const a = tickets[assignment[left]];
  const b = stop ?? tickets[assignment[right]];
  return tests[kind](a, b);
}

function pool(tickets, answer) {
  const result = [];
  for (let left = 0; left < answer.length; left++) {
    for (const kind of ['short', 'express']) result.push({ kind, left });
    for (let right = 0; right < answer.length; right++) {
      if (left === right) continue;
      for (const kind of ['earlier', 'later', 'longer', 'fewer', 'aboard', 'together', 'different']) {
        result.push({ kind, left, right });
      }
    }
    for (const stop of Object.keys(places)) {
      result.push({ kind: 'notFrom', stop, left }, { kind: 'notTo', stop, left });
    }
  }
  return result.filter(c => fits(tickets, answer, c));
}

// Reduce the set of possible assignments until just one remains. Omit
// clues that have become redundant after a more informative one was added.
function explain(tickets, answer, seed) {
  const all = [...permutations(answer)];
  let possible = all;
  const candidates = mix(pool(tickets, answer), seed);
  const clues = [];
  while (possible.length > 1) {
    let best, remaining = possible;
    for (const clue of candidates) {
      const keep = possible.filter(row => fits(tickets, row, clue));
      if (keep.length < remaining.length) {
        best = clue;
        remaining = keep;
      }
    }
    if (!best) throw new Error('Indistinguishable tickets');
    possible = remaining;
    clues.push(best);
  }
  for (let i = clues.length - 1; i >= 0; i--) {
    const other = clues.filter((_, j) => i !== j);
    const left = all.filter(row => other.every(c => fits(tickets, row, c)));
    if (left.length === 1) clues.splice(i, 1);
  }
  return clues;
}

export function desk(id, round = 0) {
  if (!Object.hasOwn(desks, id) || !Number.isInteger(round) || round < 0 || round > 2) {
    throw new RangeError('Unknown desk');
  }
  const seed = (Object.keys(desks).indexOf(id) + 1) * 97 + round * 10007;
  const slips = desks[id].map(row => ticket(id, row));
  // Rotate which passenger owns each item. A new case changes the
  // matching itself, even when the same timetable is used again.
  const names = slips.map(row => row.item);
  slips.forEach((row, i) => { row.item = names[(i + round) % names.length]; });
  const order = mix(slips, seed);
  const tray = mix(slips.map(row => row.item), seed + 401);
  const answer = tray.map(item => order.findIndex(row => row.item === item));
  const tickets = order.map(({ item, ...slip }) => slip);
  return { id, round, tickets, tray, clues: explain(tickets, answer, seed) };
}
