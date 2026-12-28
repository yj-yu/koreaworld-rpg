// 고속, 시외버스의 실제 시각표를 필요한 시도만 받는다 (번들 밖 모듈). 쓰는 곳은 둘이다:
//   bus-boarding.js: 고속버스 정류장에 섰을 때 행선지 목록에 실제 요금, 다음 출발, 하루 횟수를 붙이고, 떠나면 release()로 놓는다.
//   bus-service.js: 설정의 '실제 버스 시간표'가 켜졌을 때만, 둘레에 놓이는 고속버스 노선의 출발 시각을 실제 것으로 바꾼다.
// 목록(index.json 약 7 KB)과 떠나는 터미널이 있는 시도의 파일(가장 큰 서울이 약 11 KB)만 받는다. 그리는 것은 없다.
// Lazy loader of real coach departures (MOLIT TAGO): only the provinces of the terminals coaches leave from here.
import { applyTimes, decodeIndex, decodeRoutes, pairs, quote, ridIndex, tagPlaces } from './coach-real-core.js';

const BASE = '../data/coach-real/';
const read = f => fetch(new URL(BASE + f, import.meta.url)).then(r => (r.ok ? r.json() : null));

/** get(파일 이름) → Promise(JSON 또는 null), changed(): 새 파일이 다 왔을 때 한 번 부른다. 시험에서는 파일을 읽는 함수를 넣는다 */
export function createCoachReal(get = read, changed = null) {
  let db = null, asked = false, sets = new Map(), all = [], find = pairs([]), byRid = new Map(), pending = 0, used = new Set();
  const settle = () => { if (!--pending) changed?.(); };
  const rebuild = () => { all = [...sets.values()].filter(Boolean).flat(); find = pairs(all); byRid = ridIndex(all); };
  const index = () => { if (asked) return; asked = true; pending++; get('index.json').then(j => { if (j) db = decodeIndex(j); }, () => {}).then(settle); };
  // 받지 못한 파일은 다시 청하지 않는다(받을 때마다 노선을 다시 놓으므로 되풀이하면 끝없이 돈다). release()나 sweep() 뒤에는 다시 청한다
  const want = slug => {
    used.add(slug);
    if (sets.has(slug) || !db.files.includes(slug)) return;
    sets.set(slug, null); pending++;
    get(slug + '.json').then(j => { if (j && sets.has(slug)) { sets.set(slug, decodeRoutes(j)); rebuild(); } }, () => {}).then(settle);
  };
  /** 서는 곳 이름의 터미널이 자료에 있으면 그 시도의 파일을 받기 시작하고, 이미 받았으면 true */
  const ready = name => { index(); const n = db?.byName.get(name); if (!n) return false; want(n.slug); return !!sets.get(n.slug); };
  return {
    /** 행선지 목록 [{ name, from, kind }]에 실제 시각표를 붙여 돌려준다. 아직 받지 못했으면 이번에는 그대로 둔다 */
    tag(places, minute = 720) { return places.length && ready(places[0].from) ? tagPlaces(places, db, find, minute) : places; },
    /** 낼 요금 { n, night, real } 또는 null(자료에 없는 쌍, 아직 받지 못함) */
    quote(from, to, kind, o) { return from && ready(from) ? quote(db, find, from, to, kind, o) : null; },
    /** 게임 노선 r에 실제 출발을 싣는다(bus-service.js가 노선을 놓을 때마다). 실었으면 true */
    times(r) { return ready(r.from) && applyTimes(r, db, byRid); },
    /** 지난번 sweep 뒤로 쓰지 않은 시도의 파일을 놓는다(멀리 떠났을 때) */
    sweep() { let cut = false; for (const slug of [...sets.keys()]) if (!used.has(slug)) { sets.delete(slug); cut = true; } used = new Set(); if (cut) rebuild(); },
    /** 받은 시도 파일을 모두 놓는다 */
    release() { if (sets.size) { sets = new Map(); rebuild(); } used = new Set(); },
    get loaded() { return [...sets].filter(([, v]) => v).map(([k]) => k); },
  };
}
