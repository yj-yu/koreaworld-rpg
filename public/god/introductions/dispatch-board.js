import { decodeIndex, decodeRoutes } from '../../traffic-ext/coach-real-core.js';

// Use provider names, not indices that could change between bakes.
export const terminals = {
  east: ['동서울', 'East Seoul'],
  express: ['서울경부', 'Seoul Express'],
  central: ['센트럴시티(서울)', 'Central City'],
  daejeon: ['대전복합', 'Daejeon Complex'],
  sejong: ['세종터미널', 'Sejong'],
  yuseong: ['유성복합', 'Yuseong'],
  gwangju: ['광주(유,스퀘어)', 'Gwangju U-Square'],
  jeonju: ['전주', 'Jeonju'],
  gunsan: ['군산', 'Gunsan'],
  jeongeup: ['정읍', 'Jeongeup'],
  mokpo: ['목포', 'Mokpo'],
  naju: ['나주', 'Naju'],
  haenam: ['해남', 'Haenam'],
  suncheon: ['순천', 'Suncheon'],
  wando: ['완도', 'Wando'],
  jindo: ['진도', 'Jindo'],
  yeosu: ['여수', 'Yeosu'],
  yeonggwang: ['영광', 'Yeonggwang'],
};

export const grades = new Map([
  ['고속', 'Express'], ['심야고속', 'Night express'], ['심야우등', 'Night deluxe'],
  ['심야일반', 'Night standard'], ['심야프리미엄', 'Night premium'], ['우등', 'Deluxe'],
  ['일반', 'Standard'], ['프리미엄', 'Premium'],
]);

export function decodeBoard(index, files) {
  const db = decodeIndex(index);
  const stations = new Map();
  const outgoing = new Map();
  const byId = new Map();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(index.sample) || !index.hash) throw Error('Unknown coach data');
  for (const [key, [name]] of Object.entries(terminals)) {
    const found = db.nodes.filter(n => n.tago.includes(name));
    if (found.length !== 1 || stations.has(found[0].i)) throw Error('Terminal mismatch');
    stations.set(found[0].i, key);
    outgoing.set(key, []);
  }
  for (const slug of new Set([...stations.keys()].map(i => db.nodes[i].slug))) {
    const routes = decodeRoutes(files.get(slug), db, slug);
    for (const route of routes) {
      const from = stations.get(route.from), to = stations.get(route.to);
      if (!from || !to || from === to) continue;
      for (const [i, depart] of route.deps.entries()) {
        const grade = route.grade[i];
        const fare = route.fares.get(grade);
        const label = db.grades[grade];
        if (!grades.has(label) || !Number.isSafeInteger(route.max) || route.max <= 0) throw Error('Unknown coach service');
        // Multiple vehicles at the same time are one decision if the
        // destination, grade, price and time bounds agree.
        const id = [from, to, route.kind, depart, grade, fare, route.min, route.max].join('-');
        if (byId.has(id)) continue;
        const leg = { id, from, to, depart, grade: label, fare,
          earliest: depart + route.min, arrive: depart + route.max, kind: route.kind };
        byId.set(id, leg);
        outgoing.get(from).push(leg);
      }
    }
  }
  for (const rows of outgoing.values()) rows.sort((a, b) => a.depart - b.depart || a.fare - b.fare);
  return { outgoing, byId, sample: index.sample, hash: index.hash };
}

const provinces = ['seoul', 'sejong', 'daejeon', 'gwangju', 'jeonbuk', 'jeonnam'];
async function read(key, signal) {
  const url = new URL('../../data/coach-real/' + key + '.json', import.meta.url);
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error('Coach data unavailable');
  return response.json();
}

export async function loadBoard(signal, get = read) {
  if (signal.aborted) return null;
  const controller = new AbortController();
  const cancel = () => controller.abort();
  signal.addEventListener('abort', cancel, { once: true });
  try {
    const index = await get('index', controller.signal);
    if (signal.aborted) return null;
    const files = new Map();
    // Two concurrent requests at most, released when leaving the activity.
    const remaining = provinces.slice();
    async function worker() {
      while (remaining.length && !controller.signal.aborted) {
        const slug = remaining.shift();
        files.set(slug, await get(slug, controller.signal));
      }
    }
    await Promise.all([worker(), worker()]);
    if (signal.aborted) return null;
    return decodeBoard(index, files);
  } finally {
    signal.removeEventListener('abort', cancel);
    cancel();
  }
}
