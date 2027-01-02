// 서울 밖 여객 열차를 실제 시각표대로 내보낸다. trains.js가 부르고, 아래 파일들을 묶는다.
//   store 자료 받기, clock 시계 배속, calendar 요일, passes 선로와 방향, queue 내보낼 때, stops 서는 역, delay 지연, stock 편성, departures 안내판에 쓸 목록
//   자료가 없거나 아직 받지 못한 곳, 선로 자료가 빠진 타일에서는 covers가 false이고 trains.js가 예전처럼 추정 간격으로 내보낸다.
import { createStore } from './store.js';
import { createClock } from './clock.js';
import { serviceTime, runsOn } from './calendar.js';
import { listPasses } from './passes.js';
import { createQueue } from './queue.js';
import { callsOf, planOf, stationAt, waitSec } from './stops.js';
import { berthsOf, besidePlatform } from './platform-track.js';
import { delayOf } from './delay.js';
import { stockOf, TYPES } from './stock.js';
import { departuresAt } from './departures.js';
import { gameNow } from '../../lib/game-day.js';
import { createLateTransferPlanner } from './late-transfer.js';

export const MOVE = 250, CHECK = .25, SLICE = 1, PATIENCE = 12;
const dayNumber = () => Math.floor((gameNow() + 9 * 36e5) / 864e5);

export function createService({ store = createStore(), sitesOf, platforms = () => [], day = dayNumber } = {}) {
  const clock = createClock(), queue = createQueue(), transfer = createLateTransferPlanner();
  let runs = [], tiles = null, list = [], matched = new Set(), calls = new Map(), at = [NaN, NaN], wd = -1, today = 0, t = 0, min = NaN, dirty = true, random = false, job = null, waited = 0;
  const row = i => store.index.trains[i], pos = i => store.index.stations[i].slice(1);
  // 표를 다시 만드는 일은 한 번에 SLICE ms씩 나눠 한다. 그동안은 전 자리의 표를 쓴다
  function* rebuild(px, pz, got) {
    at = [px, pz]; sites(px, pz); yield;
    const stops = callsOf(got); yield;
    const m = yield* listPasses(runs, got, px, pz, pos, (c, train) => besidePlatform(c, stops.get(train)));
    tiles = got; dirty = false;
    random = tiles.some(q => q.gap) || !tiles.length; matched = m.matched; calls = stops;
    list = m.passes.filter(p => runsOn(row(p.train)[2], wd)).map(p => ({ ...p, late: delayOf(row(p.train), today) }));
    queue.rebind(list);
  }
  function sites(px, pz) {
    const st = store.index.stations.filter(s => Math.hypot(s[1] - px, s[2] - pz) < 5000).map(s => [s[1], s[2], 2]);
    for (const [r, stops] of sitesOf?.(runs, st) || []) r.calls = berthsOf(r, stops.map(q => ({ ...q, station: stationAt(store.index.stations, q.x, q.z) })), platforms());
  }
  /** 선로 끝에서 이 자리까지 걸리는 실제 초. 앞에 설 역이 있으면 줄이고 서고 다시 떠나는 시간을 더한다 */
  function lead(p, top) {
    // The queue needs seconds, not a separate stop array for every train
    // on every poll. Build the detailed plan only for the chosen departure.
    const train = row(p.train), stops = calls.get(p.train);
    const v = p.r.hs ? Math.max(20, top) : stockOf(train[0]).v;
    const way = p.dir > 0 ? p.s : p.r.L - p.s;
    let braking = 0, extra = 0;
    if (stops && p.r.calls) for (const q of p.r.calls) {
      const call = stops.get(q.station);
      if (!call) continue;
      if ((p.dir > 0 ? q.s : p.r.L - q.s) < way - 30) {
        extra = extra + waitSec(call, q.station === train[6] || q.station === train[7]) + v / 1.2;
      } else braking = v / 1.6;
    }
    return way / v + braking + extra;
  }
  function transferLegs() {
    if (!store.index) return [];
    const out = [];
    for (const [train, stops] of calls) {
      const R = row(train), ordered = [...stops].map(([station, call]) => ({
        station, call, name: store.index.stations[station]?.[0] || ''
      })).filter(x => x.name).sort((a, b) => a.call.arr - b.call.arr);
      for (let i = 0; i + 1 < ordered.length; i++) {
        const a = ordered[i], b = ordered[i + 1];
        const departure = a.call.arr + waitSec(a.call, a.station === R[7]) / 60;
        out.push({ id: train + ':' + a.station + ':' + b.station, service: R[1], type: TYPES[R[0]], from: a.name, to: b.name, departure, arrival: b.call.arr, weekdayMask: R[2] });
      }
    }
    return out;
  }
  return {
    clock, store, get list, transfer,
    planTransfer(from, to, options = {}) {
      return transfer.plan({ legs: transferLegs(), from, to, now: options.now ?? min, weekday: options.weekday ?? wd, minTransfer: options.minTransfer, limit: options.limit });
    },
    chooseTransfer(option, context) { return transfer.choose(option, context); },
    restoreTransfer() { return transfer.restore(); },
    clearTransfer() { return transfer.clear(); },
    clock, store, get list { return list; }, get min() { return min; }, get weekday() { return wd; }, get calls() { return calls; },
    setRuns(r) {
      if (!r.length) store.leave?.();
      queue.detach();
      list = []; matched = new Set(); calls = new Map(); tiles = null;
      runs = r; dirty = true; job = null; waited = 0;
    },
    /** 이 run의 여객 열차를 시각표가 맡는지. 맡으면 추정 여객 열차는 내보내지 않는다. 자료를 받는 동안은 PATIENCE초까지 맡은 것으로 본다 */
    covers(r) { return Number.isFinite(min) && (tiles && !dirty ? matched.has(r) || !random : waited < PATIENCE); },
    /** 이번에 떠날 열차 { r, dir, kind, v, n, accent, plan, train, no, type, from, to, late } 또는 null */
    step(dt, { px, pz, h, top = 83, rnd = .5, free }) {
      const ok = clock.step(dt, h); if (!ok) { min = NaN; return null; }
      // The jump flag lasts just one frame. Drop the old dispatch window
      // before the poll interval or a pending rebuild can hide the seek.
      if (clock.jumped) queue.reset();
      t += dt; if (t < CHECK) return null; const span = t; t = 0;
      // 정지한 게임 시계보다 열차 시계가 조금 먼저 자정을 넘기도 한다.
      const date = day() + (h % 24 * 60 - clock.min > 720 ? 1 : 0);
      const now = serviceTime(clock.min / 60, undefined, date * 864e5);
      const serviceDay = date - (now.min >= 1440 ? 1 : 0);
      min = now.min;
      if (today !== serviceDay || wd !== now.wd) {
        // 연속 휴일은 같은 요일표라도 지연 시각이 다르다. 어제의 배차 대기열과
        // 여러 프레임에 걸쳐 만들던 표를 오늘 운행에 섞지 않는다.
        today = serviceDay; wd = now.wd; queue.reset(); job = null;
        list = []; dirty = true; waited = 0;
      }
      const got = runs.length ? store.near(px, pz) : null;
      if (got && !job && (dirty || !tiles || got.length !== tiles.length || Math.hypot(px - at[0], pz - at[1]) > MOVE)) job = rebuild(px, pz, got);
      if (job) { const t0 = performance.now(); do if (job.next().done) job = null; while (job && performance.now() - t0 < SLICE); }
      if (!tiles || dirty) { waited += span; return null; }
      const p = queue.next(span, list, { min, rate: clock.rate, fast: clock.fast, lead: q => lead(q, top), rnd, free });
      if (!p) return null;
      const R = row(p.train), S = stockOf(R[0]);
      return { r: p.r, dir: p.dir, kind: S.kind, v: S.v, n: S.n, accent: S.accent, plan: planOf(p.r.calls || [], calls.get(p.train), R), train: p.train, no: R[1], type: TYPES[R[0]], from: R[6], to: R[7], late: p.late };
    },
    /** 역 번호의 다음 열차들(departures.js). 자료를 아직 받지 못했으면 null */
    departures(station, n = 5) { return tiles && !dirty && Number.isFinite(min) ? departuresAt(tiles, store.index, station, { min, wd, day: today, n }) : null; },
    /** 가까운 역 { i, name, x, z } 또는 null */
    station(px, pz, R = 600) { if (!store.index) return null; const i = stationAt(store.index.stations, px, pz, R); return i < 0 ? null : { i, name: store.index.stations[i][0], x: store.index.stations[i][1], z: store.index.stations[i][2] }; },
    reset() { queue.reset(); t = 0; },
  };
}
