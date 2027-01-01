import { dailyWindow } from '../daily-calendar.mjs';

// A K ID belongs to the exact TS leg. The compressed weekday columns
// take the outer bounds of both directions, so recover the origin times
// only for an unambiguous one-way service with a complete calendar.
export function originSchedule(route, registry, load) {
  if (!/^K\d{9}$/.test(route.id) || route.turn != null || route.wd || route.sat || route.sun || route.dailyId) return;
  const matches = registry.filter(o => o.id === route.id.slice(1));
  if (matches.length !== 1) return;
  const [ref] = matches;
  if (ref.no !== route.no || ref.daily || !ref.wd || !ref.sat || !ref.sun || ref.fromId === ref.toId) return;
  const others = registry.filter(o => o !== ref && o.no === ref.no);
  if (!others.length || others.some(o => o.fromId === ref.fromId && o.toId === ref.toId)) return;
  const first = route.stops[0], last = route.stops.at(-1);
  if (first.id !== ref.fromId || last.id !== ref.toId || first.name !== ref.from || last.name !== ref.to ||
      route.from !== ref.from || route.to !== ref.to) return;
  const rows = load().filter(row => row['노선 아이디'] === ref.id);
  if (rows.length !== 3) throw Error('Review TS calendar ' + ref.id);
  const result = {};
  for (const [day,key] of [['평일','wd'],['토요일','sat'],['공휴일','sun']]) {
    const list = rows.filter(row => row['요일'] === day);
    if (list.length !== 1) throw Error('Review TS day ' + ref.id);
    const [r] = list;
    const window = dailyWindow(r['기점첫차출발시각'], r['기점막차출발시각'], r['일일운행횟수']);
    const first = [r['기점첫차출발시각'],r['종점첫차출발시각']].filter(Boolean).sort()[0];
    const last = [r['기점막차출발시각'],r['종점막차출발시각']].filter(Boolean).sort().at(-1);
    if (!window || String([first,last,window[2]]) !== String(ref[key])) throw Error('Review TS origin ' + ref.id);
    result[key] = window[2] < 3 ? window.slice(0,window[2]) : window;
  }
  return result;
}
