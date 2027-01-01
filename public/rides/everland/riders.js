// The people in the seats and beside the rides. They are street guests of npc.js (N.guests), so the realistic people draw them.
// The nearest rides are filled first. How many there are is an ESTIMATE by hour.
import { sit, crowd, SIT, BARS, REACH } from '../passengers.js';
import { KINDS } from './list.js';
const { hypot, sin, cos, atan2, PI, min, floor } = Math;
const rnd = n => { const v = sin(n * 127.1 + 11.7) * 43758.5453; return v - floor(v); };

/** @param host { g, park, gates, gateOf, now(kind), seat(kind, i) -> { p, q }, mine() -> ride | null, hour(), people() } */
export function createRiders({ g, park, gates, gateOf, now, seat, mine, hour, people }) {
  const phone = () => !!g().coarse || matchMedia?.('(pointer: coarse)').matches, MANY = phone() ? 12 : 34, EACH = phone() ? 5 : 12, WAIT = phone() ? 2 : 5;
  const guests = Array.from({ length: MANY }, (_, i) => { const age = 14 + floor(rnd(i + .3) * 28), sex = rnd(i + .7) < .5 ? '남자' : '여자', id = 'everland/' + i; return { id, npc: { uuid: id, age, sex }, age, sex, x: 0, y: -1e4, z: 0, yaw: 0, mode: 'stand', seatHeight: SIT, smile: .6, free: true }; }), jobs = new Map();
  let sorted = 0, posts = [];
  // seats are given out evenly over a ride, not one after another
  const chosen = kind => { const c = park.seats[kind].length, m = min(EACH, c), k = KINDS.indexOf(kind) * 31; return Array.from({ length: m }, (_, i) => floor((i + .5) * c / m)).filter((_, i) => rnd(k + i) < crowd(hour()) * .95); };
  function riders(dt, P) {
    const N = people(); if (!N) return; const free = !g().home?.room && !N.guestOnly && (!N.guests?.length || N.guests === guests), share = crowd(hour()); if (!free || !share || !gates.some(r => hypot(r.x - P.x, r.z - P.z) < REACH * 2.4)) { if (N.guests === guests) N.guests = []; return; }
    if ((sorted -= dt) < 0) { // a person keeps the seat for as long as it is wanted
      sorted = 1.5; posts = []; const near = KINDS.map(k => { const { p } = seat(k, 0); return [k, min(hypot(p.x - P.x, p.z - P.z), hypot(gateOf[k].x - P.x, gateOf[k].z - P.z))]; }).filter(([, d]) => d < REACH).sort((a, b) => a[1] - b[1]);
      for (const [k] of near) { for (const i of chosen(k)) posts.push(k + '/' + i); if (k === gateOf[k].kinds[0]) for (let i = 0; i < WAIT; i++) if (rnd(i * 7 + KINDS.indexOf(k)) < share) posts.push(k + '/w' + i); } posts = posts.slice(0, MANY);
      for (const [q, job] of jobs) if (!posts.includes(job)) { jobs.delete(q); q.y = -1e4; q.tip = null; } const busy = new Set(jobs.values()), idle = guests.filter(q => !jobs.has(q)); for (const job of posts) if (!busy.has(job) && idle.length) jobs.set(idle.shift(), job);
    }
    for (const [q, job] of jobs) {
      const [k, s] = job.split('/'), r = gateOf[k];
      if (s[0] === 'w') { const i = +s.slice(1), a = atan2(P.x - r.x, P.z - r.z), d = r.r - 1.2; if (!q.stood) { const b = 2.2 + i * .5 + KINDS.indexOf(k); q.stood = [r.x + sin(b) * d, r.z + cos(b) * d, b + PI, a]; } q.x = q.stood[0]; q.z = q.stood[1]; q.y = g().heightAt(q.x, q.z); q.yaw = q.stood[2]; q.mode = 'stand'; q.tip = q.act = null; q.an = i % 3 === 1 ? -1 : 0; continue; }
      q.stood = null; const me = mine(); if (me?.kind === k && me.i === +s || now(k).shut) { q.y = -1e4; q.tip = null; continue; } sit(q, seat(k, +s), .08, BARS);
    }
    N.guests = guests;
  }
  return {
    guests, update: riders,
    chosen: kind => (now(kind).shut ? 0 : chosen(kind).length),
    taken: (kind, i) => [...jobs.values()].includes(kind + '/' + i),
    clear() { const N = people(); if (N?.guests === guests) N.guests = []; },
  };
}
