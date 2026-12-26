// 전국 버스터미널 목록을 필요한 시도만 받아 고속버스 행선지에 붙인다 (번들 밖 모듈, bus-boarding.js가 고속버스 정류장에 섰을 때 처음 부른다).
// 목록(index.json 약 2 KB)과 행선지가 있는 시도의 파일(시도마다 10 KB 아래)만 받고, 정류장을 떠나 release()가 불리면 모두 놓는다. 그리는 것은 없다.
// Lazy loader of the terminal list: only the provinces that hold the current coach destinations, dropped again on release().
import { decode, provincesFor, tagPlaces } from './bus-terminals-core.js';

const BASE = '../data/bus-terminals/';
const read = f => fetch(new URL(BASE + f, import.meta.url)).then(r => (r.ok ? r.json() : null));

/** get(파일 이름) → Promise(JSON 또는 null). 시험에서는 파일을 읽는 함수를 넣는다 */
export function createTerminalPlaces(get = read) {
  let index, asked = false, sets = new Map(), all = [], last = [];
  const want = slug => {
    if (sets.has(slug)) return;
    sets.set(slug, null);
    const ko = index.p.find(p => p[0] === slug)?.[1] || '';
    get(slug + '.json').then(j => { if (j && sets.has(slug)) { sets.set(slug, decode(j, ko)); all = [...sets.values()].filter(Boolean).flat(); } }, () => sets.delete(slug));
  };
  return {
    /** 행선지 목록에 터미널을 붙여 돌려준다. 아직 받지 못한 시도는 받기 시작하고 이번에는 그대로 둔다 */
    tag(places) {
      if (!places.length) return places;
      last = places;
      if (!asked) { asked = true; get('index.json').then(j => { index = j; if (j) for (const slug of provincesFor(j, last)) want(slug); }, () => { asked = false; }); }
      if (!index) return places;
      for (const slug of provincesFor(index, places)) want(slug);
      return all.length ? tagPlaces(places, all) : places;
    },
    /** 받은 시도 파일을 놓는다 */
    release() { if (sets.size) { sets = new Map(); all = []; } last = []; },
    get loaded() { return [...sets].filter(([, v]) => v).map(([k]) => k); },
  };
}
