// 지방 공항 버스 덧자료를 그 공항에 있을 때만 받아 버스 운행(bus-service.js)에 붙인다 (번들 밖, public/airports/runtime.js가 공항 둘레에 들어설 때 처음 부른다).
// 목록(index.json 약 1 KB)과 그 공항 파일(1 KB 아래)만 받고, 공항을 떠나면 놓는다. 자료가 없는 공항에서는 목록만 본다. 그리는 것은 없다.
// Lazy overlay of listed airport bus times and fares: one small file for the airport the player is at, dropped on leaving.
import { amend, decode, fareTo, minutesToNext } from './airport-bus-core.js';

const BASE = '../data/airport-bus/';
const read = (f, signal) => fetch(new URL(BASE + f, import.meta.url), { signal }).then(r => {
  if (r.ok) return r.json();
  // A response can send headers and then leave the body streaming.
  r.body?.cancel().catch(() => {});
  if (r.status === 408 || [502, 503, 504].includes(r.status)) throw Error(String(r.status));
  return null;
});

// Only the codes with routes need to survive the first visit. Never
// cache a partial result if a damaged row follows a usable one.
function routeCodes(rows) {
  if (!Array.isArray(rows) || !rows.length) return;
  const codes = [];
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 5 || typeof row[0] !== 'string' || !/^[A-Z]{3}$/.test(row[0])) return;
    for (let i = 1; i <= 4; i++) if (!Number.isSafeInteger(row[i]) || row[i] < 0) return;
    if (row[2] || row[3]) codes.push(row[0]);
  }
  return codes;
}

/** service(): 지금의 버스 운행(아직 없으면 null), get(파일 이름, 취소 신호) → Promise(JSON 또는 null). 시험에서는 파일을 읽는 함수를 넣는다 */
export function createAirportBus(service, get = read, settlement = null) {
  let index = null, code = '', set = null, stop = null, on = null, timer;
  const api = {
    amend: (r, speed) => !!set && amend(set, r, speed),
    fare: (from, to) => (set ? fareTo(set, from, to) : 0),
    /** 시험과 콘솔에서 보는 값: 공항이 기점인 노선의 다음 버스까지 남은 분(공사가 실은 하루, 없으면 null) */
    next(from, to, minute) { const e = set?.coach.get(from + '>' + to); return e?.wd && e.anchor === e.from ? minutesToNext(e.wd, minute) : null; },
    // Optional wallet-independent settlement hook. The boarding adapter can
    // use the same handle for this airport visit without making the loader
    // retain route data after departure.
    settlement,
    get code() { return set ? code : ''; },
  };
  const detach = () => { if (on?.air === api) on.air = null; on = null; };
  return {
    // The settlement object is caller-owned, so leaving an airport never
    // destroys saved wallet state. It is also exposed for phone/terminal UI
    // to show the same refund and transfer history as the boarding reader.
    settlement,
    /** 공항 code에 들어섰다(떠났으면 ''). 앞 공항의 자료와 받던 요청은 놓는다 */
    follow(next = '') {
      if (next === code) return;
      clearTimeout(timer);
      stop?.abort(); stop = null; set = null; detach(); code = next;
      if (!code || (index && !index.includes(next))) return;
      // 목록과 공항 자료를 합쳐 8초까지 기다린다. 실패하면 같은 방문에서 한 번만 더 받는다.
      const load = async retry => {
        const mine = stop = new AbortController();
        const failed = () => {
          if (stop !== mine) return;
          clearTimeout(timer);
          stop = null;
          mine.abort();
          if (retry) timer = setTimeout(() => load(false), 2000);
        };
        timer = setTimeout(failed, 8000);
        try {
          if (!index) {
            const list = await get('index.json', mine.signal);
            if (stop !== mine) return;
            index = routeCodes(list?.a);
          }
          if (index?.includes(next)) {
            const file = await get(next + '.json', mine.signal);
            if (stop !== mine) return;
            if (file) set = decode(file);
          }
        } catch {
          return failed();
        }
        clearTimeout(timer);
        stop = null;
        if (set) this.attach();
      };
      load(true);
    },
    /** 받은 자료를 버스 운행에 붙인다. 운행이 나중에 생기거나 새로 만들어져도 다시 붙게 공항에 있는 동안 불러 준다 */
    attach() { const s = set && service(); if (s && s.air !== api) { detach(); s.air = api; on = s; } },
    get code() { return api.code; },
  };
}
