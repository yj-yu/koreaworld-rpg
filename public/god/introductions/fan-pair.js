import { stages, entry, exit } from './fan-stages.js';

// Each pair shares two performances and one trip. Both tickets on the
// shared coach are charged, including each side of an interchange.
function invitation(title, a, b, budget, wait, delay, parts = 1) {
  return { title, homes: [a, b], start: 350, end: 1420, budget, wait, delay, parts };
}
export const invitations = [
  invitation(['남해의 두 친구', 'Two friends on the coast'], 'suncheon', 'yeosu', 40000, 30, 10),
  invitation(['광주에서 만날까', 'Meet in Gwangju'], 'gwangju', 'mokpo', 55000, 25, 10),
  invitation(['호수 가는 날', 'Lake day'], 'daejeon', 'express', 70000, 20, 5),
  invitation(['섬에서 온 동창', 'Island classmates'], 'jindo', 'mokpo', 63000, 25, 10),
  invitation(['현악기 수집가', 'Strings for two'], 'east', 'jeonju', 105000, 30, 0, 3),
  invitation(['첫차로 출발', 'On the first coach'], 'central', 'gwangju', 120000, 20, 5),
  invitation(['북쪽과 남쪽', 'North and south'], 'daejeon', 'suncheon', 125000, 20, 5),
  invitation(['세종의 약속', 'Sejong promise'], 'sejong', 'express', 85000, 15, 5),
  invitation(['두 도시의 저음', 'Bass across cities'], 'gwangju', 'suncheon', 95000, 25, 10, 9),
  invitation(['저녁의 방울', 'Evening bells'], 'haenam', 'yeosu', 125000, 25, 5, 33),
  invitation(['기차 대신 버스', 'Ride the coach'], 'central', 'gunsan', 110000, 20, 10),
  invitation(['다섯 손가락', 'Five fingers'], 'mokpo', 'yeosu', 120000, 20, 0, 55),
  invitation(['낯선 환승장', 'New connections'], 'daejeon', 'jindo', 135000, 30, 0),
  invitation(['엇갈린 첫차', 'Staggered starts'], 'east', 'express', 115000, 15, 5),
  invitation(['단풍 속 건반', 'Keys in the maples'], 'jeongeup', 'yuseong', 145000, 30, 0, 17),
  invitation(['긴 하루의 끝', 'End of a long day'], 'jindo', 'wando', 125000, 30, 0),
];

export const pairGoals = ['cost', 'gap', 'home', 'margin'];
const same = (ids, link) => Array.isArray(ids) && ids.length === link.ids.length &&
  ids.every((id, i) => link.ids[i] === id);
const local = link => !link.legs.length;
const separation = (a, b) => local(a) || local(b) ? 0 : Math.abs(a.end - b.end);

export function pairLists(map, job, first, second) {
  if ((job.first != null && first !== job.first) || (job.second != null && second !== job.second)) return null;
  const a = stages[first], b = stages[second];
  if (!Number.isInteger(first) || !Number.isInteger(second) || !a || !b || a.venue === b.venue ||
      a.end + exit > b.start - entry || ((a.mask | b.mask) & job.parts) !== job.parts) return null;
  const middle = map.options(a.venue, b.venue, a.end + exit, b.start - entry).list;
  if (!middle.length) return null;
  const outgoing = job.homes.map(h => map.options(h, a.venue, job.start, a.start - entry).list);
  const home = job.homes.map(h => map.options(b.venue, h, b.end + exit, job.end, true).list);
  const lists = [...outgoing, middle, ...home].map(group => group.filter(link => link.margin >= job.delay));
  return lists.every(list => list.length) ? lists : null;
}

export function comparePair(a, b, goal) {
  const first = goal === 'margin' ? b.margin - a.margin : a[goal] - b[goal];
  return first || a.cost - b.cost || a.gap - b.gap || a.home - b.home;
}

export function evaluatePair(job, first, second, links) {
  const [a, b, shared, backA, backB] = links;
  const gap = separation(a, b);
  // A local friend can meet a travelling friend on arrival. If both
  // travel, either coach can be delayed, widening the meeting gap.
  const tolerance = local(a) || local(b) ? Infinity : job.wait - gap;
  return {
    first, second, links, gap, margin: Math.min(tolerance, ...links.map(l => l.margin)),
    cost: a.cost + b.cost + 2 * shared.cost + backA.cost + backB.cost,
    home: Math.max(backA.end, backB.end),
  };
}

export function checkPair(map, job, first, second, ids) {
  if (!Array.isArray(ids) || ids.length !== 5) return null;
  const lists = pairLists(map, job, first, second);
  if (!lists) return null;
  const links = lists.map((list, i) => list.find(link => same(ids[i], link)));
  if (!links.every(Boolean)) return null;
  const plan = evaluatePair(job, first, second, links);
  return plan.cost <= job.budget && plan.margin >= job.delay ? plan : null;
}

export function pairSearch(job, first, second, lists, pins = []) {
  const pool = lists.map((list, i) => pins[i] == null ? list : list.filter(l => same(pins[i], l)));
  if (pool.some(list => !list.length)) return { error: 'pin' };
  const arrival = [];
  for (const a of pool[0]) for (const b of pool[1]) {
    const gap = separation(a, b);
    const slack = local(a) || local(b) ? Infinity : job.wait - gap;
    const margin = Math.min(a.margin, b.margin, slack);
    if (margin >= job.delay) arrival.push({ a, b, gap, margin, cost: a.cost + b.cost });
  }
  if (!arrival.length) return { error: 'wait' };
  arrival.sort((a, b) => a.cost - b.cost || a.gap - b.gap);
  // For fixed time bounds the minimum fare is separable after pairing
  // the two arrivals. All underlying lists are ordered by fare.
  function minimum(delay, gap, home) {
    const go = arrival.find(link => link.margin >= delay && link.gap <= gap);
    if (!go) return null;
    const shared = pool[2].find(link => link.margin >= delay);
    const back = pool.slice(3).map(list => list.find(link => link.margin >= delay && link.end <= home));
    if (!shared || !back.every(Boolean)) return null;
    return evaluatePair(job, first, second, [go.a, go.b, shared, ...back]);
  }
  const cheap = minimum(job.delay, job.wait, job.end);
  if (!cheap) return { error: 'service' };
  if (cheap.cost > job.budget) return { error: 'budget', extra: cheap.cost - job.budget };
  function optimal(goal) {
    if (goal === 'cost' || !pairGoals.includes(goal)) return cheap;
    // Increase the delay or tighten the allowed wait/return time.
    // Every stronger constraint has a subset of the previous tickets.
    let lo = 0, hi = goal === 'gap' ? job.wait : goal === 'home' ? job.end : 1440;
    let answer = cheap;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      const option = minimum(goal === 'margin' ? job.delay + mid : job.delay,
        goal === 'gap' ? job.wait - mid : job.wait, goal === 'home' ? job.end - mid : job.end);
      if (option && option.cost <= job.budget) {
        answer = option;
        lo = mid + 1;
      } else hi = mid - 1;
    }
    return answer;
  }
  return { optimal };
}

export function pairOptions(map, job) {
  const result = [];
  for (const [i] of stages.entries()) for (const [j] of stages.entries()) {
    const lists = pairLists(map, job, i, j);
    if (!lists) continue;
    const search = pairSearch(job, i, j, lists);
    if (search.error) continue;
    const best = Object.fromEntries(pairGoals.map(goal => [goal, search.optimal(goal)]));
    result.push({ first: i, second: j, lists, best });
  }
  return result;
}
