import { begin, options, status, talks } from './encounter.js';

// Include dominated routes. A slower arrival can be the only itinerary
// that explains the witness reports, even when a faster route exists.
export function journeys(request) {
  const rows = [];
  function visit(state) {
    if (status(request, state) === 'done') rows.push(state);
    else for (const next of options(request, state)) visit(next.after);
  }
  visit(begin(request));
  return rows;
}

export const fields = {
  finish: ['마지막 도착', 'Final arrival'],
  walking: ['전체 도보 거리', 'Total walking distance'],
  cycling: ['전체 자전거 거리', 'Total cycling distance'],
  riding: ['사용한 자전거 표', 'Bike passes used'],
  chatting: ['대화한 시간', 'Minutes in conversation'],
  waiting: ['휴식 대기 시간', 'Minutes waiting for breaks'],
  moving: ['이동한 시간', 'Minutes in transit'],
  longest: ['가장 긴 구간', 'Longest leg'],
  help: ['일손을 도운 횟수', 'Times lending a hand'],
  listen: ['이야기를 들은 횟수', 'Times listening'],
  firstBike: ['처음 자전거를 탄 구간', 'First bike leg'],
  who: ['도착한 이웃', 'Contact reached'],
  leave: ['출발 시각', 'Departure'],
  arrive: ['도착 시각', 'Arrival'],
  talk: ['출발 전 대화', 'Conversation before leaving'],
  ride: ['이동 수단', 'Travel mode'],
  duration: ['이동 시간', 'Travel time'],
  length: ['이동 거리', 'Leg distance'],
};

export function measure(state, field, step) {
  const path = state.path;
  const sum = fn => path.reduce((total, leg) => total + fn(leg), 0);
  const leg = path[step];
  switch (field) {
    case 'finish': return state.time;
    case 'walking': return state.walk;
    case 'cycling': return sum(l => l.ride ? l.metres : 0);
    case 'riding': return sum(l => Number(l.ride));
    case 'chatting': return sum(l => talks[l.talk].minutes);
    case 'waiting': return sum(l => l.wait);
    case 'moving': return sum(l => l.time - l.leave);
    case 'longest': return Math.max(...path.map(l => l.metres));
    case 'help': return sum(l => Number(l.talk === 2));
    case 'listen': return sum(l => Number(l.talk === 1));
    case 'firstBike': return path.findIndex(l => l.ride) + 1;
    case 'who': return leg?.to;
    case 'leave': return leg?.leave;
    case 'arrive': return leg?.time;
    case 'talk': return leg?.talk;
    case 'ride': return leg && Number(leg.ride);
    case 'duration': return leg && leg.time - leg.leave;
    case 'length': return leg?.metres;
    default: return undefined;
  }
}

export function matches(state, claim) {
  const value = measure(state, claim.field, claim.step);
  if (value === undefined) return false;
  if (claim.op === '=') return value === claim.value;
  if (claim.op === '<') return value < claim.value;
  if (claim.op === '>') return value > claim.value;
  return false;
}

export function contradictions(state, claims) {
  const wrong = [];
  claims.forEach((claim, i) => { if (!matches(state, claim)) wrong.push(i); });
  return wrong;
}

// A published case must have exactly one route with one error and no
// perfect report. Removing any one witness must leave an alternative.
export function audit(rows, claims) {
  let perfect = 0;
  const candidates = [];
  const alternatives = claims.map(() => 0);
  const support = claims.map(() => 0);
  rows.forEach((row, index) => {
    const errors = contradictions(row, claims);
    if (!errors.length) perfect++;
    if (errors.length === 1) candidates.push({ index, suspect: errors[0] });
    if (errors.length === 2) for (const i of errors) alternatives[i]++;
    for (const i of errors) support[i]++;
  });
  const valid = perfect === 0 && candidates.length === 1 && alternatives.every(n => n > 0) &&
    support.every(n => n > 0 && n < rows.length);
  return { valid, perfect, candidates, alternatives, support };
}
