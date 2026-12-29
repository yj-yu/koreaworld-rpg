// 지방 공항 버스 덧자료를 그 공항에 있을 때만 받아 버스 운행(bus-service.js)에 붙인다 (번들 밖, public/airports/runtime.js가 공항 둘레에 들어설 때 처음 부른다).
// 목록(index.json 약 1 KB)과 그 공항 파일(1 KB 아래)만 받고, 공항을 떠나면 놓는다. 자료가 없는 공항에서는 목록만 본다. 그리는 것은 없다.
// Lazy overlay of listed airport bus times and fares: one small file for the airport the player is at, dropped on leaving.
import { amend, decode, fareTo, minutesToNext } from './airport-bus-core.js';

const BASE = '../data/airport-bus/';
const read = (f, signal) => fetch(new URL(BASE + f, import.meta.url), { signal }).then(r => (r.ok ? r.json() : null));

/** service(): 지금의 버스 운행(아직 없으면 null), get(파일 이름, 취소 신호) → Promise(JSON 또는 null). 시험에서는 파일을 읽는 함수를 넣는다 */
export function createAirportBus(service, get = read) {
  let index = null, code = '', set = null, stop = null, on = null;
  function listed(here) {
    if (!index) return false;
    for (const row of index.a) if (row[0] === here) return row[2] + row[3] > 0;
    return false;
  }
  const api = {
    amend: (r, speed) => !!set && amend(set, r, speed),
    fare: (from, to) => (set ? fareTo(set, from, to) : 0),
    /** 시험과 콘솔에서 보는 값: 공항이 기점인 노선의 다음 버스까지 남은 분(공사가 실은 하루, 없으면 null) */
    next(from, to, minute) { const e = set?.coach.get(from + '>' + to); return e?.wd && e.anchor === e.from ? minutesToNext(e.wd, minute) : null; },
    get code() { return set ? code : ''; },
  };
  const detach = () => { if (on?.air === api) on.air = null; on = null; };
  return {
    /** 공항 code에 들어섰다(떠났으면 ''). 앞 공항의 자료와 받던 요청은 놓는다 */
    follow(next = '') {
      if (next === code) return;
      stop?.abort(); stop = null; set = null; detach(); code = next;
      if (!code) return;
      const mine = stop = new AbortController(), here = code, live = () => stop === mine && code === here;
      (async () => {
        // A late response must not replace the next visit’s cached index.
        if (!index) {
          const list = await get('index.json', mine.signal);
          if (!live()) return;
          index = list;
        }
        if (!listed(here)) return;
        const file = await get(here + '.json', mine.signal);
        if (live() && file) { set = decode(file); this.attach(); }
      })().catch(() => {}); // 받지 못해도 버스는 게임 자료대로 다닌다. 다시 들어서면 다시 받는다
    },
    /** 받은 자료를 버스 운행에 붙인다. 운행이 나중에 생기거나 새로 만들어져도 다시 붙게 공항에 있는 동안 불러 준다 */
    attach() { const s = set && service(); if (s && s.air !== api) { detach(); s.air = api; on = s; } },
    get code() { return api.code; },
  };
}
