import { transfer } from './dispatch-route.js';
import { leads } from './report-desk.js';

function issue(ko, en, home, budget, deadline, legs, tasks) {
  return { title: [ko, en], home, budget, deadline, legs, tasks, opens: 360 };
}

// Filing means writing a story at the terminal from the supplied
// reference cards. The minutes are an editorial puzzle, not travel
// estimates between a terminal and a particular museum or market.
export const editions = [
  issue('먹빛과 쪽빛', 'Ink and indigo', 'gwangju', 35000, 1080, 4,
    [['naju', 'museum'], ['mokpo', 'market']]),
  issue('바닷길을 지킨 사람들', 'Keeping the coast', 'gwangju', 76000, 1260, 4,
    [['wando', 'museum'], ['haenam', 'heritage']]),
  issue('책과 장날', 'Books and stalls', 'mokpo', 46000, 1140, 4,
    [['jindo', 'library'], ['yeonggwang', 'market']]),
  issue('여수에서 순천까지', 'Between bay and forest', 'gwangju', 49000, 1200, 4,
    [['yeosu', 'forest'], ['suncheon', 'museum']]),
  issue('인쇄소로 돌아오는 길', 'Return to the press', 'central', 78000, 1320, 4,
    [['jeonju', 'market'], ['jeonju', 'museum']]),
  issue('오래된 항구', 'The old port', 'central', 91000, 1380, 4,
    [['gunsan', 'heritage'], ['gunsan', 'park']]),
  issue('광장에서 미술관까지', 'A gallery by the square', 'central', 98000, 1380, 4,
    [['jeongeup', 'museum'], ['jeongeup', 'library']]),
  issue('남도의 세 얼굴', 'Three views of the south', 'gwangju', 44000, 1380, 5,
    [['mokpo', 'attraction'], ['naju', 'heritage'], ['haenam', 'park']]),
  issue('섬에서 섬으로', 'From island to island', 'wando', 55000, 1320, 5,
    [['wando', 'park'], ['jindo', 'museum'], ['mokpo', 'heritage']]),
  issue('바다를 따라 걷는 시장', 'Three coastal markets', 'mokpo', 78000, 1350, 5,
    [['yeonggwang', 'market'], ['yeosu', 'market'], ['suncheon', 'market']]),
];

// Scope the prepared bilingual questions to the loaded source pack.
// Archive previews and conflict checks revisit the same editions often.
const prepared = new WeakMap();
export function assignment(sources, index, en) {
  const issue = Number.isInteger(index) && editions[index];
  if (!issue) return null;
  let cache = prepared.get(sources);
  if (!cache) prepared.set(sources, cache = new Map());
  const key = index * 2 + Number(!!en);
  if (cache.has(key)) return cache.get(key);
  const stories = issue.tasks.map(([town, kind]) =>
    leads(sources, town, 'report/' + index, en).filter(row => row.kind === kind));
  if (stories.some(items => !items.length)) return null;
  const job = { ...issue, index, stories };
  cache.set(key, job);
  return job;
}
export const start = job => ({ at: job.home, minute: job.opens, spent: 0, rides: 0, mask: 0 });
export const filed = (s, i) => !!(s.mask & (1 << i));
const all = job => (1 << job.tasks.length) - 1;
export const done = (job, s) => s.at === job.home && s.mask === all(job);
export function run(job, s, leg) {
  if (!leg || done(job, s) || leg.from !== s.at || leg.depart < s.minute ||
      s.rides >= job.legs || leg.fare + s.spent > job.budget) return null;
  const home = leg.to === job.home && s.mask === all(job);
  if (s.rides + 1 === job.legs && !home) return null;
  const minute = leg.arrive + (home ? 0 : transfer);
  if (minute > job.deadline) return null;
  return { ...s, at: leg.to, minute, spent: s.spent + leg.fare, rides: s.rides + 1 };
}
export function file(job, s, task, variant) {
  if (!Number.isInteger(task) || !Number.isInteger(variant) || filed(s, task)) return null;
  const story = job.stories[task]?.[variant];
  if (!story || s.at !== story.town || s.minute + story.minutes > job.deadline) return null;
  return { ...s, minute: s.minute + story.minutes, mask: s.mask | (1 << task) };
}
export function next(db, job, s, action) {
  if (typeof action === 'string') return run(job, s, db.byId.get(action));
  if (Array.isArray(action) && action.length === 2) return file(job, s, ...action);
  return null;
}

// Each layer has one more ride or one more story. Paths that are no
// later and no costlier at identical stages cover every onward choice.
function keep(groups, row) {
  const { state: s } = row;
  const key = s.at + '/' + s.mask;
  const old = groups.get(key) || [];
  if (old.some(({ state: p }) => p.minute <= s.minute && p.spent <= s.spent)) return;
  const survivors = old.filter(({ state: p }) => p.minute < s.minute || p.spent < s.spent);
  survivors.push(row);
  groups.set(key, survivors);
}

export function plans(db, job, from = start(job)) {
  let layer = [{ state: from, moves: [] }];
  const finals = [];
  while (layer.length) {
    const groups = new Map();
    for (const row of layer) {
      const { state: s, moves } = row;
      if (done(job, s)) {
        finals.push(row);
        continue;
      }
      const remaining = new Set([job.home]);
      const append = (state, action) => {
        if (state) keep(groups, { state, moves: [...moves, action] });
      };
      for (const [i, [town]] of job.tasks.entries()) {
        if (filed(s, i)) continue;
        if (town !== s.at) remaining.add(town);
        else for (const [v] of job.stories[i].entries()) append(file(job, s, i, v), [i, v]);
      }
      if (remaining.size > job.legs - s.rides) continue;
      const seen = new Set();
      for (const leg of db.outgoing.get(s.at)) {
        if (leg.depart < s.minute || leg.fare + s.spent > job.budget) continue;
        if (remaining.size === job.legs - s.rides && !remaining.has(leg.to)) continue;
        const key = [leg.to, leg.arrive - leg.depart, leg.fare].join('/');
        if (seen.has(key)) continue;
        seen.add(key);
        append(run(job, s, leg), leg.id);
      }
    }
    layer = [...groups.values()].flat();
  }
  finals.sort((a, b) => a.state.minute - b.state.minute || a.state.spent - b.state.spent || a.state.rides - b.state.rides);
  return finals.filter((row, i) => !finals.slice(0, i).some(p => p.state.spent <= row.state.spent));
}
