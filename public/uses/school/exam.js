// The test on the course for the ordinary licences: what costs points and what ends it. Pure: it is told what course-map.js sees of the car.
//   READ from 도로교통법 시행규칙 별표 24 (as amended 2026-02-24), 제1종 보통 및 제2종 보통 연습면허: 100 points, 80 to pass.
//     lines 15; sudden stop 10 (within 2 s of the alarm); hill 10 (rolls back 50 cm or more); speed section 10 (not above 20 km/h); junction 5 (stands in it for 20 s without
//     need); parking 10 (a wheel on the line, no parking brake, each 120 s); 3 for every 5 s over time and every time above 20 km/h elsewhere.
//     It ends: a wheel on the kerb; no start within 30 s; past the hill without a stop, more than 30 s after it, back 1 m or more; a red signal or the front over the stop
//     line; a part of the course left out.
//   LEFT OUT, because the cars of the game have no such things: gears, lamps, indicators, hazard lamps, wipers, seat belt, a stalled engine. Their points are not taken.
//   ESTIMATED: that one unbroken touch of a line counts once, the time allowed, when the alarm comes.
import { CREST, ZONE } from './course-map.js';

export const PASS = 80;
export const LIMIT = 20 / 3.6;
const [STILL, SLOWER] = [.12, .3]; // m/s at which a car stands, and by which it has to fall below the limit before it can break it again
export const COST = { line: 15, alarm: 10, hill: 10, slow: 10, junction: 5, bay: 10, brake: 10, late: 10, time: 3, fast: 3 };
export const allowed = course => Math.round((course.loop + course.a) / 3 + 180);

/** has: which parts the course has { hill, fast, signal, bay }. time: seconds allowed. alarmAt: seconds after the start from which the alarm may come */
export function createExam({ has, time, alarmAt = 25 }) {
  const E = {
    state: 'ready', score: 100, marks: [], failed: '', t: 0, alarm: 0,
    done: { hill: !has.hill, fast: !has.fast, signal: !has.signal, bay: !has.bay, alarm: false }, now: '',
  };
  const was = { line: false, fast: false, bay: false, start: null, hill: null };
  let hill = null;    // { t: seconds since the stop, at: where, back: whether it has cost }
  let section = null; // highest speed on the 40 m
  let bay = null;     // { t, checked, brake, line, late }
  let core = null;    // { t, id }
  let gone = 0;
  let late = 0;
  let alarm = null;   // { t, stopped }
  const cost = what => {
    E.score -= COST[what];
    E.marks.push({ what, points: COST[what], t: E.t });
    return what;
  };
  const fail = why => {
    E.state = 'over';
    E.failed = why;
    return 'over';
  };

  /** o: observe() of the course, v: speed in m/s (backwards below 0), hand: parking brake on, light: signal of the stop line it comes to. Answers what happened last, or '' */
  E.step = (dt, o, v, { hand = false, light = 'green' } = {}) => {
    if (E.state === 'over') return '';
    let what = '';
    const speed = Math.abs(v);
    E.t += dt;
    if (E.state === 'ready') {
      if (o.start !== null && o.start > 0) {
        E.state = 'on';
        E.t = 0;
        return 'start';
      }
      return E.t > 30 ? fail('start') : '';
    }
    gone += speed * dt;
    if (o.off) return fail('kerb');
    if (o.line && !was.line) what = cost('line');
    was.line = o.line;
    // speed
    if (speed > LIMIT && !o.fast && !was.fast) {
      was.fast = true;
      what = cost('fast');
    } else if (speed < LIMIT - SLOWER || o.fast) was.fast = false;
    // the time as a whole
    if (E.t > time + 5 * (late + 1)) {
      late++;
      what = cost('time');
    }
    // hill
    if (!E.done.hill) {
      if (o.hill !== null) {
        if (!hill && o.hill >= ZONE[0] && o.hill <= ZONE[1] && speed < STILL) {
          hill = { t: 0, at: o.hill, back: false };
          what = 'stopped';
        } else if (!hill && o.hill > ZONE[1] + .3) return fail('hill');
        if (hill) {
          hill.t += dt;
          hill.at = Math.max(hill.at, o.hill);
          const back = hill.at - o.hill;
          if (back >= 1) return fail('back');
          if (back >= .5 && !hill.back) {
            hill.back = true;
            what = cost('hill');
          }
          if (o.hill > CREST) {
            E.done.hill = true;
            what = 'hill done';
          } else if (hill.t > 30) return fail('hill time');
        }
      }
    }
    // the 40 m
    if (o.fast) section = Math.max(section || 0, speed);
    else if (section !== null) {
      if (!E.done.fast && was.section > .5) {
        E.done.fast = true;
        what = section > LIMIT ? 'fast done' : cost('slow');
      }
      section = null;
    }
    was.section = o.fast ? speed : 0;
    // signals
    if (o.stop && was.stop && was.stop.arm === o.stop.arm && was.stop.past <= 0 && o.stop.past > 0 && light === 'red') return fail('signal');
    was.stop = o.stop ? { ...o.stop } : null;
    if (o.core) {
      if (core?.id !== o.core) core = { id: o.core, t: 0, cost: 0 };
      core.t = speed < STILL ? core.t + dt : 0;
      if (core.t > 20 * (core.cost + 1)) {
        core.cost++;
        what = cost('junction');
      }
    } else if (core) {
      core = null;
      if (!E.done.signal) {
        E.done.signal = true;
        what = 'signal done';
      }
    }
    // parking
    if (o.bay && !E.done.bay) {
      bay ||= { t: 0, checked: false, brake: false, late: 0 };
      bay.t += dt;
      if (o.bay.line && !was.bay) what = cost('bay');
      was.bay = o.bay.line;
      if (o.bay.check && !bay.checked) {
        bay.checked = true;
        what = 'checked';
      }
      if (bay.checked && o.bay.in >= 2 && speed < STILL && hand && !bay.brake) {
        bay.brake = true;
        what = 'braked';
      }
      if (bay.t > 120 * (bay.late + 1)) {
        bay.late++;
        what = cost('late');
      }
    } else if (bay) {
      if (bay.checked) {
        E.done.bay = true;
        what = bay.brake ? 'bay done' : cost('brake');
      }
      bay = null;
      was.bay = false;
    }
    // the alarm
    if (!E.done.alarm && !alarm && E.t > alarmAt && o.free && speed > 2) {
      alarm = { t: 0, stopped: 0, cost: false };
      E.alarm = 1;
      what = 'alarm';
    } else if (alarm) {
      alarm.t += dt;
      if (speed < STILL) alarm.stopped += dt;
      if (alarm.t > 2 && !alarm.stopped && !alarm.cost) {
        alarm.cost = true;
        what = cost('alarm');
      }
      if (alarm.stopped > 2) {
        alarm = null;
        E.alarm = 0;
        E.done.alarm = true;
        what = 'alarm done';
      }
    }
    E.now = bay ? 'bay' : alarm ? 'alarm' : hill && !E.done.hill ? 'hill' : o.fast ? 'fast' : '';
    // finish
    if (o.start !== null && was.start !== null && was.start <= 0 && o.start > 0 && gone > 60) {
      const missing = ['hill', 'fast', 'signal', 'bay'].filter(k => !E.done[k]);
      if (missing.length) return fail('missing');
      E.state = 'over';
      what = 'over';
    }
    was.start = o.start;
    return what;
  };
  Object.defineProperty(E, 'passed', { get: () => E.state === 'over' && !E.failed && E.score >= PASS });
  return E;
}
