// 일정 따라가기의 집 안 생활: 일과, 시각, 나이에 맞는 집 안 일을 고르고 다음 일까지 이어 간다. 방과 자세는 home.js가 맡는다.
// Life at home while following the schedule: picks what to do for the hour, the plan and the age. The rooms and poses stay in home.js.
//  몫과 머무는 시간은 추정이다 (집에서 보내는 여가는 TV가 가장 길고, 나이가 많을수록 길다). 욕구, 돈, 시계는 바꾸지 않는다: 그 셈은 일과(npc-ui.js)가 한다
const DESK = /^(pc|console|read)$/;
const USE = { // 몫, 짧게, 길게 (초)
  tv: [5, 70, 130], rest: [2.5, 45, 90], read: [1.6, 60, 110], pc: [2, 60, 110], console: [.8, 60, 100], pet: [.5, 5, 8],
  water: [.8, 4, 7], air: [.7, 12, 25], plant: [.35, 8, 14], laundry: [.35, 8, 14], dishes: [.5, 14, 25], wash: [.3, 8, 14],
};
const MEAL = /^(breakfast|lunch|dinner)_local$/;

// After three different days, try this familiar gesture near its last hour.
// These short poses are estimates. They do not replace sleep, a meal, urgent
// needs or an outing, and never spend money, use a camera or contact someone.
const HABITS = {
  cook:['cook',12], family:['cook',12], nap:['nap',35], read:['read',65],
  water:['water',6], snack:['snack',7], shower:['wash',10], fit:['run',25], song:['mic',20],
};

export function familiarAtHome(record, day, c, can, last) {
  if (!Array.isArray(record) || record.length !== 8 || record[7] !== 3 || record[4] >= day ||
      !Object.hasOwn(HABITS, record[3]) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(record[5]) ||
      c.sleeping || c.meeting || c.b[3] !== 'home') return;
  const [k,s] = HABITS[record[3]];
  if (k === last || !can.has(k)) return;
  const h = c.h % 24;
  if (k === 'cook') {
    // The next regular step still seats the person at the table.
    if (!MEAL.test(c.b[2]) || last === 'sit' || last === 'dishes' || c.n.age < 13) return;
  } else {
    if (c.b[2] !== 'home_rest' || (k === 'mic' || k === 'run') && (h >= 22 || h < 7)) return;
    const [hh,mm] = record[5].split(':').map(Number);
    const gap = Math.abs(h - (hh + mm / 60));
    if (Math.min(gap,24-gap) > 1) return;
  }
  return { k, s };
}

/** 다음 집 안 일 { k, s(초) }. c: { sleeping, b: 일과 행, h, age }, can: 이 집에서 할 수 있는 일 Set, last: 바로 앞에 한 일 */
export function nextAtHome(c, can, last, random = Math.random) {
  const span = (a, b) => a + (b - a) * random();
  if (c.sleeping && can.has('sleep')) return { k: 'sleep', s: Infinity };
  if (MEAL.test(c.b[2])) {
    if (last !== 'sit' && last !== 'dishes' && can.has('sit')) return { k: 'sit', s: span(60, 90) };
    if (last === 'sit' && can.has('dishes')) return { k: 'dishes', s: span(14, 25) };
  }
  // 밤늦게, 아침 일찍은 씻는 몫이 크고 빨래와 청소는 하지 않는다
  const late = c.h >= 22 || c.h < 6.5, old = c.age >= 60, kid = c.age < 13, w = [];
  let sum = 0;
  for (const k in USE) {
    if (!can.has(k) || k === last) continue;
    let v = USE[k][0];
    if (k === 'tv') v *= (c.h >= 19 ? 1.5 : 1) * (old ? 1.7 : 1);
    if (old && (k === 'pc' || k === 'console')) v *= .25;
    if (kid && (k === 'laundry' || k === 'dishes')) v = 0;
    if (late && (k === 'laundry' || k === 'air' || k === 'plant')) v = 0;
    if (late && k === 'wash') v *= 4;
    if (DESK.test(k) && DESK.test(last)) v *= .5;
    if (v > 0) w.push([k, sum += v]);
  }
  if (!w.length) return null;
  const at = random() * sum, k = w.find(e => at < e[1])?.[0] ?? w[w.length - 1][0];
  return { k, s: span(USE[k][1], USE[k][2]) };
}

/** 나의 집(폰 앱의 계약한 집) 건물. 그 시민의 집과 같은 곳이고 30 m 안이어야 걸어서 들어간다 */
export function homeDoor(p, anchor, ph) {
  const h = ph?.home;
  if (!h || !anchor || !Number.isFinite(h.x) || !Number.isFinite(h.z) || Math.hypot(h.x - anchor.x, h.z - anchor.z) > 40) return null;
  return { x: h.x, z: h.z, near: Math.hypot(h.x - p.x, h.z - p.z) <= 28 };
}
