import { stages, allParts } from './fan-stages.js';
import { choices, compareFan, criteria, fanSteps, findTours, startFan, traceFan } from './fan-route.js';
import { take } from './band-record.js';
import { crowd, cues } from './band-score.js';

function pass(title, home, start, end, budget, count, delay, parts, must = null) {
  return { title, home, start, end, budget, count, delay, parts, must };
}
export const fanJobs = [
  pass(['두 장의 도장', 'First two stamps'], 'gwangju', 390, 1200, 25000, 2, 15, 5),
  pass(['만 이천 원의 하루', 'A day on twelve thousand'], 'suncheon', 400, 1260, 12000, 2, 30, 9),
  pass(['바닷바람 따라', 'Follow the sea breeze'], 'yeosu', 340, 1200, 16000, 2, 40, 33),
  pass(['섬에서 건반 찾기', 'Island keys'], 'jindo', 340, 1280, 40000, 2, 20, 17, 'mokpo'),
  pass(['땅끝의 두 박자', 'Two beats at the cape'], 'haenam', 360, 1320, 20000, 2, 40, 9),
  pass(['소금꽃과 해금', 'Salt flowers and strings'], 'yeonggwang', 390, 1320, 22000, 2, 35, 3),
  pass(['같은 강 다른 무대', 'One river, two stages'], 'east', 360, 1320, 36000, 2, 15, 3),
  pass(['호수의 방울', 'Lakeside bells'], 'sejong', 360, 1380, 34000, 2, 15, 33),
  pass(['온천에서 서울까지', 'Hot springs to Seoul'], 'yuseong', 340, 1410, 35000, 2, 30, 19, 'central'),
  pass(['점심 전후의 두 곡', 'Either side of lunch'], 'daejeon', 360, 1230, 38000, 2, 15, 3),
  pass(['항구에서 서울로', 'Harbour to Seoul'], 'gunsan', 360, 1420, 43000, 2, 45, 29),
  pass(['단풍과 현악기', 'Maples and strings'], 'jeongeup', 360, 1430, 55000, 2, 20, 11),
  pass(['섬을 떠나는 드럼', 'Drums leaving the island'], 'wando', 360, 1430, 55000, 2, 30, 21),
  pass(['여섯 악기 첫 완주', 'First full collection'], 'mokpo', 340, 1300, 53000, 3, 5, allParts),
  pass(['기와 아래 합주', 'Under the tiles'], 'jeonju', 340, 1430, 63000, 3, 10, allParts, 'daejeon'),
  pass(['서울에서 소금꽃까지', 'From Seoul to salt fields'], 'central', 340, 1420, 80000, 3, 0, allParts, 'yeonggwang'),
  pass(['남쪽 세 도시', 'Three southern cities'], 'gwangju', 360, 1245, 41000, 3, 20, allParts, 'yeosu'),
  pass(['네 무대의 마지막 차', 'Last coach after four shows'], 'express', 340, 1430, 90000, 4, 0, allParts),
  pass(['배밭의 아침 버스', 'Orchard morning bus'], 'haenam', 330, 1435, 75000, 2, 0, 25, 'naju'),
  pass(['별빛이 닿는 서울', 'Starlight in Seoul'], 'jeongeup', 330, 1435, 110000, 2, 0, 45, 'yuseong'),
  pass(['항구의 시계탑', 'Harbour clock tower'], 'central', 330, 1435, 90000, 2, 0, 43, 'gunsan'),
  pass(['돌담 아래 해금', 'Strings by the stone wall'], 'yuseong', 330, 1435, 110000, 2, 0, 7, 'jeongeup'),
  pass(['완도의 낚싯줄', 'Fishing line in Wando'], 'mokpo', 330, 1435, 70000, 2, 0, 19, 'wando'),
  pass(['진도에서 광장까지', 'Jindo to the plaza'], 'jindo', 330, 1435, 60000, 2, 0, 13, 'gwangju'),
  pass(['강변에서 한지 등불까지', 'Riverside to lanterns'], 'east', 330, 1435, 70000, 2, 0, 31, 'jeonju'),
];

export function fanSong(id) {
  return 'festival/' + stages[id].venue + '/' + id;
}

export function fanCast(row) {
  return { mask: stages[row.id].mask, practiced: row.link.margin >= 15 };
}

export function cheer(row, taps) {
  if (!row || row.id === null || !Array.isArray(taps) || taps.length > cues.length) return null;
  const input = take();
  for (const tick of taps) {
    if (!Number.isInteger(tick) || !input.press(tick / 1000)) return null;
  }
  const state = fanCast(row);
  return { ...input, state, id: row.id, stats: crowd(state, input.hits, cues.length * 4) };
}

export function fanTrip(db, plan, index) {
  if (!plan?.done) return null;
  const shows = [];
  return {
    index, plan,
    get shows() { return shows.slice(); },
    get next() { return plan.rows[shows.length]; },
    get complete() { return shows.length === plan.count; },
    get points() { return shows.reduce((n, show) => n + show.stats.points, 0); },
    get mask() { return shows.reduce((mask, show) => mask | show.state.mask, 0); },
    record(taps) {
      const result = cheer(plan.rows[shows.length], taps);
      if (!result) return false;
      shows.push(result);
      return true;
    },
    get code() {
      return 'FAN1' + JSON.stringify([db.sample, db.hash, index, fanSteps(plan), shows.map(s => s.taps)]);
    },
  };
}

export function readFan(db, map, input) {
  if (typeof input !== 'string' || input.length > 6000) return null;
  const code = input.trim();
  if (!code.startsWith('FAN1[')) return null;
  let data;
  try { data = JSON.parse(code.slice(4)); } catch { return null; }
  if (!Array.isArray(data) || data.length !== 5) return null;
  const [sample, hash, index, steps, rounds] = data;
  if (sample !== db.sample || hash !== db.hash || !Number.isInteger(index) ||
      !fanJobs[index] || !Array.isArray(rounds) || rounds.length > fanJobs[index].count) return null;
  const trip = fanTrip(db, traceFan(map, fanJobs[index], steps), index);
  return trip && rounds.every(taps => trip.record(taps)) && trip.code === code ? trip : null;
}

export function fanDesk(map, index) {
  const job = fanJobs[index];
  const history = [], future = [];
  let current = startFan(job), goal = 'cost', rest, all;
  function install(next) {
    if (!next || JSON.stringify(fanSteps(next)) === JSON.stringify(fanSteps(current))) return false;
    history.push(current);
    if (history.length > 40) history.shift();
    future.length = 0;
    current = next;
    rest = null;
    return true;
  }
  function travel(source, target) {
    if (!source.length) return false;
    target.push(current);
    current = source.pop();
    rest = null;
    return true;
  }
  function plans(reset = false) {
    const options = reset ? all ||= findTours(map, job) : rest ||= findTours(map, job, current);
    return options.slice().sort((a, b) => compareFan(a, b, goal));
  }
  return {
    job, index, plans,
    get current() { return current; },
    get goal() { return goal; },
    get canUndo() { return !!history.length; },
    get canRedo() { return !!future.length; },
    prefer(key) { if (criteria.includes(key)) goal = key; },
    choices: id => choices(map, job, current, id),
    add(id, ids) { return install(traceFan(map, job, [...fanSteps(current), [id, ids]])); },
    replace(steps) { return install(traceFan(map, job, steps)); },
    truncate(n) {
      if (!Number.isInteger(n) || n < 0 || n >= current.rows.length) return false;
      return install(traceFan(map, job, fanSteps(current).slice(0, n)));
    },
    undo: () => travel(history, future), redo: () => travel(future, history),
  };
}
