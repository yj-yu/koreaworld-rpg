// 고속, 시외버스의 실제 시각표를 필요한 시도만 받는다 (번들 밖 모듈). 쓰는 곳은 둘이다:
//   bus-boarding.js: 고속버스 정류장에 섰을 때 행선지 목록에 실제 요금, 다음 출발, 하루 횟수를 붙이고, 떠나면 release()로 놓는다.
//   bus-service.js: 설정의 '실제 버스 시간표'가 켜졌을 때만, 둘레에 놓이는 고속버스 노선의 출발 시각을 실제 것으로 바꾼다.
// 목록(index.json 약 7 KB)과 떠나는 터미널이 있는 시도의 파일(가장 큰 서울이 약 11 KB)만 받는다. 그리는 것은 없다.
// Lazy loader of real coach departures (MOLIT TAGO): only the provinces of the terminals coaches leave from here.
import { applyTimes, decodeIndex, decodeRoutes, pairs, quote, ridIndex, tagPlaces } from './coach-real-core.js';

const BASE = '../data/coach-real/';
const REQUEST_MS = 30000;
const read = (f, signal) => fetch(new URL(BASE + f, import.meta.url), { signal }).then(r => (r.ok ? r.json() : null));

/** get(파일 이름) → Promise(JSON 또는 null), changed(): 새 파일이 다 왔을 때 한 번 부른다. 시험에서는 파일을 읽는 함수를 넣는다 */
export function createCoachReal(get = read, changed = null, now = () => performance.now()) {
  const sets = new Map(), used = new Set(), pending = new Map(), failed = new Map();
  let db, find = pairs([]), byRid = new Map(), dirty = false;
  function rebuild() {
    const all = sets.size === 1 ? sets.values().next().value : [...sets.values()].flat();
    find = pairs(all);
    byRid = ridIndex(all);
  }

  // A late reply from a previous visit must not replace a newer board,
  // even if both requests were for the same province.
  async function request(slug) {
    const controller = new AbortController();
    const job = { controller, until: now() + REQUEST_MS };
    pending.set(slug, job);
    try {
      const json = await get((slug || 'index') + '.json', controller.signal);
      if (pending.get(slug) !== job) return;
      if (!slug) {
        db = decodeIndex(json);
      } else {
        const routes = decodeRoutes(json, db, slug);
        sets.set(slug, routes);
        rebuild();
      }
      dirty = true;
    } catch {
      if (pending.get(slug) === job) failed.set(slug, now() + REQUEST_MS);
    } finally {
      if (pending.get(slug) === job) {
        pending.delete(slug);
        if (!pending.size && dirty) { dirty = false; changed?.(); }
      }
    }
  }
  function ready(name) {
    // A destination can have terminal aliases before it has a departure stop.
    if (!name) return false;
    if (!db) {
      if (!pending.has('') && !failed.has('')) request('');
      return false;
    }
    const slug = db.byName.get(name)?.slug;
    if (!db.counts.get(slug)) return false;
    used.add(slug);
    if (sets.has(slug)) return true;
    if (!pending.has(slug) && !failed.has(slug)) request(slug);
    return false;
  }
  function cancel(slug, job) {
    pending.delete(slug);
    job.controller.abort();
  }
  return {
    // A nearby stop needs its departure province, not a formatted board.
    prefetch(from) { ready(from); },
    /** 행선지 목록 [{ name, from, kind }]에 실제 시각표를 붙여 돌려준다. 아직 받지 못했으면 이번에는 그대로 둔다 */
    tag(places, minute = 720) { return places.length && ready(places[0].from) ? tagPlaces(places, db, find, minute) : places; },
    /** 낼 요금 { n, night, real } 또는 null(자료에 없는 쌍, 아직 받지 못함) */
    quote(from, to, kind, o) { return from && ready(from) ? quote(db, find, from, to, kind, o) : null; },
    /** 게임 노선 r에 실제 출발을 싣는다(bus-service.js가 노선을 놓을 때마다). 실었으면 true */
    times(r) { return ready(r.from) && applyTimes(r, db, byRid); },
    /** 지난번 sweep 뒤로 쓰지 않은 시도의 파일을 놓는다(멀리 떠났을 때) */
    sweep() {
      // Only an existing service rebuild can reopen a failed request.
      // No retry from a refresh callback, idle timer or HUD lookup.
      const time = pending.size || failed.size ? now() : 0;
      for (const [slug, until] of failed) if (time >= until) failed.delete(slug);
      for (const [slug, job] of pending) {
        if (time >= job.until || (slug && !used.has(slug))) cancel(slug, job);
      }
      let cut = false;
      for (const slug of sets.keys()) if (!used.has(slug)) { sets.delete(slug); cut = true; }
      used.clear();
      if (cut) rebuild();
      if (!pending.size) dirty = false;
    },
    release() {
      for (const [slug, job] of pending) cancel(slug, job);
      failed.clear();
      used.clear();
      dirty = false;
      if (sets.size) { sets.clear(); rebuild(); }
    },
    get loaded() { return [...sets.keys()]; },
  };
}
