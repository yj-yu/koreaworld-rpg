import { checkAbort } from '../abort.js';
import { loadIndex } from '../lookup.js';
import { boxDistance } from '../indexing.js';
import { categories, nearbyAt, nextNearby } from './nearby.js';
import { RADII, units } from './plan.js';
import { bearing, button } from './view.js';

const menu = '<button data-region=menu>지역 탐색</button>';

// A category switch keeps only boxes reaching this frozen search circle.
// Leave the directory outside the pager: choosing a trip copies the pager,
// not the other categories. No pages, name ranges or past views are cached.
async function localDirectory(origin, signal) {
  const index = await loadIndex(signal);
  checkAbort(signal);
  const outer = RADII.at(-1), nearby = {};
  let count = 0;
  for (const kind of categories) {
    const table = index.nearby[kind];
    if (!Array.isArray(table)) continue;
    nearby[kind] = table.filter(box => {
      // Discard distant tiles without computing a diagonal for each one.
      if (box[0] > origin.x + outer || box[2] < origin.x - outer ||
          box[1] > origin.z + outer || box[3] < origin.z - outer) return false;
      return boxDistance(box, origin) <= outer;
    });
    count += nearby[kind].length;
  }
  return { origin, nearby, sources: index.sources, areas: index.areas, count };
}

// Keep only two game coordinates. Never synthesize a place, route stop or
// location history entry for an anonymous village gate or the player's home.
function types(origin, labels) {
  const buttons = categories.map(kind => button('currentfind:' + kind, labels[kind]));
  const head = '<nav class=kr>' + menu + '<b>검색을 시작한 게임 위치에서 직선거리로 찾습니다.</b>' +
    buttons.join('') + '</nav>';
  return { head, rows: [], pager: { current: { origin } } };
}

function results(state, labels, directory) {
  const { origin, kind, result, radius, past } = state;
  const rows = [];
  for (const row of result.rows) {
    const dx = row[3] - origin.x, dz = row[4] - origin.z;
    if (Math.hypot(dx, dz) > radius) continue;
    const copy = row.slice();
    copy[5] = bearing(dx, dz).trim();
    rows.push(copy);
  }
  const next = nextNearby(result, radius);
  let head = '<nav class=kr>' + menu + button('currenttypes', '종류 선택') + '<b>' + labels[kind] + '</b>';
  for (const r of RADII) head += button('currentradius:' + r, units(r), radius === r);
  if (past.length) head += button('currentpage:prev', '이전');
  if (next) head += button('currentpage:next', '다음');
  if (rows.length) head += button('choose', '주변 둘러보기');
  head += '</nav><p>검색을 시작한 게임 위치에서 직선거리로 찾습니다.</p>';
  if (result.partial) head += '<p>일부 지역의 결과입니다.</p>';
  if (!rows.length) head += '<p>이 반경에서 찾은 장소가 없습니다.</p>';
  else head += '<p>지도상의 대표 위치입니다. 간판과 정류장 위치는 추정값입니다.</p>';
  return { head, rows, directory, pager: { current: { ...state, next } } };
}

// Radius changes only filter the last bounded page. Paging retains cursors,
// never earlier payloads. A fresh search snapshots the new game position.
export async function currentGuide(command, value, context) {
  const { labels, pos, previous, signal } = context;
  if (command === 'current' && value === undefined) {
    if (!Number.isFinite(pos?.x) || !Number.isFinite(pos?.z)) throw Error('Invalid game position');
    return types({ x: pos.x, z: pos.z }, labels);
  }
  const state = previous?.pager?.current;
  if (!state) throw Error('Expired radius search');
  const { origin, kind, past, result } = state;
  const directory = previous.directory?.origin === origin ? previous.directory : undefined;
  if (command === 'currenttypes' && value === undefined) return { ...types(origin, labels), directory };
  if (command === 'currentfind') {
    if (!categories.includes(value) || !Object.hasOwn(labels, value)) throw Error('Unknown place type');
    const local = directory || await localDirectory(origin, signal);
    const leaves = local.nearby[value];
    if (!leaves) throw Error('Missing regional category');
    const scope = {
      ...origin, outer: RADII.at(-1), kind: value, areas: local.areas,
      nearby: { [value]: leaves }, sources: { [value]: local.sources[value] }
    };
    const found = await nearbyAt(origin, value, context, undefined, scope.outer, scope);
    checkAbort(signal);
    // If a future denser catalogue exceeds the mobile budget, retain
    // just the ordinary per-category paging scope.
    return results({ origin, kind: value, result: found, radius: RADII[0], past: [] }, labels,
      local.count <= 128 ? local : undefined);
  }
  if (result && command === 'currentradius' && RADII.some(r => String(r) === value)) {
    return results({ ...state, radius: Number(value) }, labels, directory);
  }
  if (result && command === 'currentpage') {
    const forward = value === 'next';
    const cursor = forward ? state.next : value === 'prev' && past.at(-1);
    if (!cursor) throw Error('Invalid radius page');
    const page = await nearbyAt(origin, kind, context, cursor, RADII.at(-1), result.scope);
    checkAbort(signal);
    const history = forward ? [...past, result.current] : past.slice(0, -1);
    return results({ ...state, result: page, past: history }, labels, directory);
  }
  throw Error('Invalid radius control');
}
