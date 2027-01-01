import { neighbours } from './neighbours.js';
import { relays } from './relay-stages.js';
import { depot, earliest, replayRelay, searchRelay } from './relay.js';

// Stable palette. Only indices cross the wire. No free-form names,
// addresses or custom logic can be attached to a shared route.
export const parcels = [
  ['악보', 'Sheet music'], ['갓 구운 빵', 'Fresh bread'], ['무대 의상', 'Stage outfit'],
  ['수선용 핀', 'Dress pins'], ['출입증', 'Badges'], ['포스터', 'Posters'],
  ['단편 필름', 'Short film'], ['영사 일지', 'Screening log'], ['붉은 리본', 'Red ribbon'],
  ['장미 화환', 'Rose wreath'], ['접이식 발판', 'Folding step'], ['표시 테이프', 'Marking tape'],
  ['사진 원본', 'Photo negatives'], ['자막 교정지', 'Caption proof'], ['우산', 'Umbrella'],
  ['손전등', 'Flashlight'], ['초대 명단', 'Guest list'], ['안내 지도', 'Guide map'],
];
const within = (n, length) => Number.isInteger(n) && n >= 0 && n < length;
const tuple = (a, n) => Array.isArray(a) && a.length === n;
const legal = (list, predicate) => Array.isArray(list) && Array.from(list).every(predicate);
const unique = list => new Set(list).size === list.length;

export function template(i = 0) {
  const s = relays[i];
  if (!Number.isInteger(i) || !s || s.starts.length > 3 || s.cargo.length > 2) return null;
  const goods = s.cargo.map(p => [parcels.findIndex(pair => pair[0] === p.item[0]), p.from, p.to, p.ready ?? 0, p.due]);
  const paths = s.starts.map((at, block) => at - block + (s.stairs?.includes(block) ? 2 : 0));
  const design = [s.stops.slice(), paths, s.bikes.slice(), goods];
  return buildStage(design) ? design : null;
}

export function buildStage(data) {
  if (!tuple(data, 4)) return null;
  const [stops, paths, bikes, goods] = data;
  if ((!tuple(stops, 3) && !tuple(stops, 4)) ||
      !legal(stops, n => within(n, neighbours.length)) || !unique(stops)) return null;
  const station = n => within(n, stops.length);
  if (!tuple(paths, stops.length - 1) || !legal(paths, n => within(n, 4)) ||
      !Array.isArray(bikes) || bikes.length > 2 || !legal(bikes, station)) return null;
  if ((!tuple(goods, 1) && !tuple(goods, 2)) || !legal(goods, row => {
    if (!tuple(row, 5)) return false;
    const [item, from, to, ready, due] = row;
    return within(item, parcels.length) && station(from) && station(to) && from !== to &&
      within(ready, 7) && within(due, 8) && due > ready;
  }) || !unique(goods.map(r => r[0]))) return null;
  return {
    stops: stops.slice(), bikes: bikes.slice(),
    starts: paths.map((n, i) => i + n % 2),
    stairs: paths.flatMap((n, i) => n >= 2 ? [i] : []),
    cargo: goods.map(([id, from, to, ready, due]) => ({ item: parcels[id].slice(), from, to, ready, due })),
    title: ['직접 만든 작전', 'Custom relay'],
    story: ['각 구간의 팀을 지휘해 물품을 기한 안에 전달하세요.',
      'Coordinate the teams to deliver every parcel on time.'],
  };
}

export function editor(initial = template()) {
  if (!buildStage(initial)) throw new RangeError('Invalid relay design');
  const history = [structuredClone(initial)];
  let cursor = 0;
  const read = () => structuredClone(history[cursor]);
  function replace(data) {
    if (!buildStage(data) || JSON.stringify(data) === JSON.stringify(history[cursor])) return false;
    history.splice(cursor + 1, history.length, structuredClone(data));
    if (history.length > 41) history.shift();
    cursor = history.length - 1;
    return true;
  }
  function edit(fn) {
    const data = read();
    fn(data);
    return replace(data);
  }
  function resize() {
    return edit(([stops, paths, bikes, goods]) => {
      if (stops.length === 3) {
        stops.push(neighbours.findIndex((_, i) => !stops.includes(i)));
        paths.push(0);
        return;
      }
      stops.pop();
      paths.pop();
      bikes.forEach((n, i) => { if (n === 3) bikes[i] = 2; });
      for (const row of goods) {
        if (row[1] === 3) row[1] = row[2] === 2 ? 1 : 2;
        if (row[2] === 3) row[2] = row[1] === 2 ? 1 : 2;
      }
    });
  }
  return {
    read, replace, edit, resize,
    save: () => structuredClone([history, cursor]),
    undo() { if (!cursor) return false; cursor--; return true; },
    redo() { if (cursor + 1 >= history.length) return false; cursor++; return true; },
    state: () => ({ data: read(), undo: cursor > 0, redo: cursor + 1 < history.length }),
  };
}

export async function evaluateDesign(data, { signal, pause } = {}) {
  signal?.throwIfAborted();
  const stage = buildStage(data);
  if (!stage) return { error: 'format' };
  const start = depot(stage);
  const bounds = stage.cargo.map((_, i) => earliest(stage, start, i));
  const late = bounds.findIndex((t, i) => t > stage.cargo[i].due);
  if (late >= 0) return { error: 'deadline', parcel: late, earliest: bounds[late] };
  const search = searchRelay(stage);
  for (;;) {
    signal?.throwIfAborted();
    const step = search.next();
    if (step.done) {
      if (!step.value) return { error: 'coordination' };
      const result = replayRelay(stage, step.value);
      return { finish: step.value.length, arrivals: result.state.delivered };
    }
    if (pause) await pause(step.value);
  }
}

export function restoreEditor(saved) {
  if (!tuple(saved, 2)) throw new RangeError('Missing relay draft');
  const [frames, cursor] = saved;
  if (!Array.isArray(frames) || frames.length > 41 || !within(cursor, frames.length) ||
      !legal(frames, data => !!buildStage(data))) throw new RangeError('Invalid editor history');
  const draft = editor(frames[0]);
  for (const frame of frames.slice(1)) {
    if (!draft.replace(frame)) throw new RangeError('Duplicate relay edit');
  }
  for (let i = frames.length - 1; i > cursor; i--) draft.undo();
  return draft;
}
