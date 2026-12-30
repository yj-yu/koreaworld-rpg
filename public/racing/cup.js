// 상금 레이스: 참가비를 내고 내 차(또는 빌린 차)로 상대 다섯 대와 겨뤄 등수대로 상금을 받는다. 규칙과 금액은 prize-rules.js, 상대 차는 rivals.js.
//   racing.js가 상금 레이스를 시작할 때만 여기의 것을 쓴다. 지갑과 기록은 내 살림(life/own.js)과 퀘스트 지갑의 것을 그대로 쓴다. 시험: tests/race-rivals.mjs
import { entry, book, taken, settle, repair, RIVALS } from './prize-rules.js';
import { readLine, at, project } from './line-math.js';
import { createField, createBodies, rivalMesh, slot, skills } from './rivals.js';
const { max, min, abs, atan2, hypot, ceil } = Math;
const G = () => globalThis.__game, Own = () => globalThis.__koopOwn, L = s => globalThis.__i18n?.tr?.(s) ?? s;
export const fill = (s, v = {}) => L(s).replace(/\{(\w)\}/g, (_, k) => v[k] ?? '');
export const won = v => L('{0}원').replace('{0}', Math.round(v).toLocaleString());
// 거리에서 빌릴 차종. 로드스터는 거리에 없어서 몸만 따로 그린다(mesh)
const BODIES = { light: { kinds: ['kcar_box', 'hatch'] }, mid: { kinds: ['sedan', 'suv', 'suv_mid'] }, big: { kinds: ['sedan_l', 'sedan'] }, sport: { kinds: ['sedan_l', 'sedan'], mesh: 1 }, lent: { kinds: ['sedan_l', 'sedan'], mesh: 1 } };
const WHY = { duty: '근무 중에는 나갈 수 없어요. 근무를 먼저 마쳐 주세요', paid: '이 코스의 오늘 상금은 이미 받았어요. 내일 다시 열려요', poor: '참가비가 모자라요', hurt: '차가 많이 상했어요. 정비소에서 먼저 고쳐 주세요', none: '나갈 수 있는 내 차가 없어요. 빌린 차로 나가 보세요' };

const cupBook = () => { const o = Own()?.cup; return book(o?.get(), o?.day() ?? 0); };
/** 고르는 화면(ui/transport.js racePicker)이 쓰는 것 */
export const cup = {
  cash: () => Own()?.market.cash() ?? 0, won, fill,
  /** 나갈 수 있는 내 차. 지금 타는 차가 맨 앞 */
  cars() { const cur = Own()?.car?.(); return (Own()?.market.list() || []).filter(id => entry(id)).sort((a, b) => (b === cur) - (a === cur)); },
  entry,
  taken: id => taken(cupBook(), id),
  /** 이 급으로 그 코스에서 처음 우승하면 더 받는 돈 */
  first: (e, id) => e.first && !cupBook().won.includes(id + ':' + e.key) ? e.first : 0,
  /** 내 차가 상해서 나갈 수 없나 */
  hurt(e) { const c = G()?.st?.car, f = G()?.fleet; return !e.lent && f?.currentId === e.car && !f.phoneTaxi && !!(c.wrecked || (c.hp ?? 100) < 50); },
  /** 나갈 수 없는 까닭. 나갈 수 있으면 '' */
  why(e, id) {
    if (globalThis.__koopDuty?.role) return L(WHY.duty); if (!e) return L(WHY.none); if (taken(cupBook(), id)) return L(WHY.paid);
    if (this.hurt(e)) return L(WHY.hurt);
    return this.cash() < e.fee ? L(WHY.poor) : '';
  },
};
const wallet = async () => (await G()?.ensureQuests?.()) || null;
async function pay(what, w) { const q = await wallet(); if (!(w > 0)) return true; if (!q?.addWon(-w)) return false; import('../lib/spend-log.js').then(m => m.logSpend('💳', L(what), w)).catch(() => {}); return true; }

let lines = null;
const line = async id => { lines ||= fetch('data/racing-lines.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { lines = null; throw e; }); return readLine((await lines)[id]); };

/** 한 판. 출발선에 선 뒤 frame을 매 프레임 부른다. meet: 같은 서버 사람들과 함께하는 판 (meet.js launch) */
export async function openCup({ THREE, scene, circuit, e, specs, fleet, day = Date.now(), meet = null }) {
  const T = await line(circuit.id), traffic = await G().ensureTraffic(), kit = BODIES[meet?.group || e.key], rival = meet?.rival || e.rival, spec = specs[rival], count = meet ? meet.rivals : RIVALS;
  let mesh = null; if (kit.mesh && count) { const [std, far] = await fleet.light(rival); mesh = rivalMesh(THREE, scene, far || std, count, spec); }
  const gates = []; { let i = 0; for (const p of circuit.checkpoints) { const r = project(T, p.x, p.z, i, 260); gates.push(r.s); i = r.i; } }
  const rules = { w: circuit.grid.w || circuit.checkpoints[0].w || 14, seed: meet ? meet.seed : day % 99991, skill: skills(count), finish: gates.at(-1) };
  // 함께하는 판의 상대 차는 모두의 화면에서 같은 계획(plan)으로 달리고 기록도 그 계획의 것이다: 시각만 같으면 주고받을 것이 없다
  const plan = meet && createField(T, spec, rules), field = createField(T, spec, { ...rules, plan }), book = plan || field, STEP = 1 / 60, folk = []; let planned = 0, seen = 0;
  const follow = t => { for (let n = 0; planned + STEP <= t && n < 240; n++) plan.step(STEP, planned += STEP); };
  const crowd = () => { folk.length = 0; for (const p of meet.others()) { const o = p.on ||= { hint: 0, s: 0, lo: 0, v: 0 }; o.time = p.time; if (p.here && !p.out) { const q = p.at.root.position; field.locate(o, q.x, q.z, p.at.v); if (o.far < 25) folk.push(o); } } return folk; };
  /** 화면이 멈춰 있던 동안의 것: 상대 차를 계획의 자리로 옮긴다 */
  const catchUp = t => { while (planned + STEP <= t) follow(t); for (const c of field.cars) if (!c.held && !c.out) { const p = plan.cars[c.i]; Object.assign(c, { s: p.s, v: p.v, lo: p.lo, hint: p.hint }); field.place(c); } seen = t; };
  /** 부서진 상대 차를 모두가 함께 안다 */
  const wrecks = () => { let m = 0; for (const c of field.cars) if (c.gone && !c.out && plan.cars[c.i].time == null) m |= 1 << c.i; m = meet.wreck(m); for (const c of field.cars) if (m >> c.i & 1) c.out = plan.cars[c.i].out = true; };
  const me = { hint: 0, s: 0, lo: 0, v: 0 }, q = {};
  field.fresh = true;
  let street = null, bodies = null, wait = 9, ended = false;
  const start = () => { const [s, lo] = slot(meet ? meet.grid : RIVALS, circuit.checkpoints[0].w || 14); at(T, s, q); return { x: q.x - q.tz * lo, z: q.z + q.tx * lo, yaw: atan2(-q.tx, -q.tz) }; };
  const open = () => { street = traffic?.dispatch?.street; if (street && count) bodies = createBodies(street, field, kit.kinds, mesh); };
  return {
    e, field, plan, meet, total: meet ? meet.total : RIVALS + 1, start: start(), me, get bodies() { return bodies; },
    /** 출발선에 차가 다 설 때까지. 끝내 모자라면 있는 대로 출발한다 */
    ready(dt, P) { if (!bodies) open(); bodies?.update(P, dt); return (wait -= dt) <= 0 || !count || bodies?.lent.length === count; },
    /** late: 불러오는 사이에 이미 출발했으면 지난 시간. 상대 차를 지금 있을 자리로 옮긴다 */
    go(late = 0) { field.fresh = false; if (plan && late > 1) catchUp(late); },
    /** t: 출발하고 지난 시간 */
    frame(dt, t, P, v) {
      field.locate(me, P.x, P.z, v); let near = me; if (meet) { follow(t); near = crowd(); near.push(me); wrecks(); }
      if (!meet) field.step(dt, t, near);
      else if (t - seen > 1.5) catchUp(t); // 시계는 화면이 느려도 그대로 간다
      else for (const n = ceil((t - seen) / .05), d = (t - seen) / n; seen < t - 1e-6;) field.step(d, seen += d, near);
      bodies?.update(P, dt);
      if (!meet) return field.rank(me.s);
      return 1 + plan.cars.filter(c => c.time != null || !c.out && c.s > me.s).length + meet.others().filter(p => p.time != null || p.here && !p.out && p.on?.s > me.s).length;
    },
    /** 함께하는 판에서 결승선을 넘은 등수. 같은 때 들어온 사람의 기록이 닿은 뒤에 부른다 */
    place: time => meet.place(time, plan.cars.map(c => c.time)),
    /** 앞뒤 차와의 거리(m) */
    gap() { let a = Infinity; for (const c of meet ? field.cars.concat(folk) : field.cars) if (c !== me && c.time == null && !c.out && c.s > me.s) a = min(a, c.s - me.s); return a; },
    /** 줄로 돌아갈 자리: 놓친 체크포인트보다 앞으로는 가지 않는다 */
    back(P, next) { const r = project(T, P.x, P.z, me.hint), s = max(gates[next - 1] ?? 0, min(r.s, (gates[next] ?? T.L) - 25)); at(T, s, q, 0); return { x: q.x, z: q.z, yaw: atan2(-q.tx, -q.tz) }; },
    pay: () => pay('레이스 참가비', e.fee),
    /** 순위표. 함께하는 판은 뒤에 들어오는 사람이 있어 결과를 보는 동안 다시 부른다 */
    rows(place, time) {
      const t = c => c.out && c.time == null ? Infinity : book.guess(c, time);
      return [...book.cars.map(c => ({ no: c.no, t: t(c) })), ...(meet ? meet.others().map(p => ({ name: p.name, t: p.time ?? Infinity, run: p.time == null && !p.out })) : []), { me: true, t: place ? time : Infinity }].sort((x, y) => x.t - y.t || !!y.run - !!x.run);
    },
    /** 결과를 정하고 돈을 주고받는다. place 0은 완주하지 못함. lost: 깎인 내구도 */
    async finish(place, time, lost) {
      const b = cupBook(), r = settle(b, e, circuit.id, place), bill = repair(e, 100 - lost); Own()?.cup?.put(b);
      const w = await wallet(); if (r.prize + r.first > 0) w?.addWon(r.prize + r.first);
      const fixed = !bill || await pay('레이스 뒤 차 수리', bill);
      return { ...r, fee: e.fee, free: e.free, bill, fixed, place, rows: this.rows(place, time), net: r.prize + r.first - e.fee - (fixed ? bill : 0) };
    },
    /** 치운다. now: 순간이동하거나 다시 시작할 때 */
    end(now) { if (ended && !now) return; ended = true; if (!bodies || bodies.end(now)) mesh?.dispose(); },
    /** 끝난 뒤에도 남은 차를 보이지 않을 때 뺀다. 다 치웠으면 true */
    clear(dt, P) { bodies?.update(P, dt); if (!bodies || bodies.empty) { mesh?.dispose(); return true; } return false; },
  };
}

const el = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
/** 순위표의 줄 */
export const ranks = (rows, fmtT) => rows.map((x, i) => {
  const li = el('li', x.me ? 'me' : ''), done = x.t < Infinity; li.append(el('i', '', done ? i + 1 : ''), el('span', '', x.me ? L('나') : x.name ?? fill('{a}번 차', { a: x.no })), el('b', '', done ? fmtT(x.t).slice(0, -1) : L(x.run ? '달리는 중' : '완주 못 함'))); return li;
});
/** 결과 화면의 등수, 상금, 순위표. 기존 결과 카드(finTpl)의 기록 칸 아래에 넣는다 */
export function sheet(r, fmtT) {
  const box = el('div', 'rc-cup'), list = el('ol', 'rc-order'), money = el('div', 'rc-money'), row = (k, v, sum) => { const d = el('div', sum ? 'sum' : ''); d.append(el('span', '', k), el('b', '', v)); money.append(d); };
  list.append(...ranks(r.rows, fmtT));
  if (r.free) row(L('상금 없는 판'), won(0)); else if (r.prize) row(fill('{a}등 상금', { a: r.place }), '+' + won(r.prize)); else row(L('상금'), won(0));
  if (r.first) row(L('이 코스 첫 우승'), '+' + won(r.first));
  if (!r.free) row(L('참가비'), '-' + won(r.fee));
  if (r.bill) row(L(r.fixed ? '차 수리비' : '차 수리비 (돈이 모자라 고치지 못함)'), r.fixed ? '-' + won(r.bill) : won(r.bill));
  row(L('합계'), (r.net < 0 ? '-' : '+') + won(abs(r.net)), true);
  box.append(list, money); return box;
}
