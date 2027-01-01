// 이어지는 이야기 (순수 계산, tests/story.mjs): 깃들었거나 도운 사람에게 사흘 동안 이어지는 일과 넷째 날의 결말.
//   하루에 할 일 하나를 해 주면(ok) 다음 날 소식과 결말이 달라진다. 접속하지 않은 날은 이야기도 기다린다(그날 일을 본 적이 없으면 지나가지 않는다).
//   상태는 신의 것이다(god.v1 s.st, docs/GOD-BODY.md): st[uuid] = { k 이야기, i 몇째 날(-1 = 예고만 한 날), d 그 일을 처음 본 날, ok 해낸 날, g [1|0], p 사람 정보 요약, end 결말 }
//   결말에 남는 선택(stories.json 의 pick)은 이야기마다 하나다: x.c = 고른 번호나 그날 한 일의 결과. 결말 뒤에 한 줄이 붙고, low 인 이야기는 엉뚱한 답이 많으면(0) 가장 좋은 결말까지는 가지 않는다.
//   사람 정보(나이, 직업, 가구)에 맞는 이야기만 고르고, 누구에게 무엇이 생기는지는 해시로 정해진다. 글은 public/data/god/stories.json (놀이용).
import { UNEMPLOYED, SEEKING, STUDENT, RETIRED, HOMEMAKER, earns } from '../lib/kr-occupation.js';
import { gap } from '../lib/streak.js';
export const MAX = 2, REST = 3; // 한꺼번에 이어지는 이야기 수, 같은 사람에게 새 이야기가 생기기까지 쉬는 날
const hs = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const SHOP = /사장|자영업|개인사업|상점|노점|음식|조리|제과|바리스타|바텐더|화장품 판매|매장/;

/** 이 사람에게 어울리는 이야기 (앞쪽일수록 처지에 맞다). n: 시민, p: snap(n), sit: psyche 오늘 상황 */
export function fits(n, p, sit = '') {
  const o = n.occupation || '', age = +n.age || 0, out = []; if (age < 19) return out;
  const job = earns(n), away = UNEMPLOYED.test(o) || SEEKING.test(o);
  if ((away || STUDENT.test(o) && age >= 23) && age < 60) out.push('interview');
  if (job && age < 70 && SHOP.test(o) && p.w) out.push('shop');
  if (sit === 'st_study' && age < 60) out.unshift('exam'); else if (age < 45 && !RETIRED.test(o)) out.push('exam');
  if (p.l && (age >= 60 || sit === 'st_health' && age >= 40)) out.push('walk');
  if ((job || HOMEMAKER.test(o)) && age >= 35 && age < 60 && p.h && !/부모|어머니|아버지|3세대/.test(n.family_type || '')) out[sit === 'st_family' ? 'unshift' : 'push']('parent');
  if (p.f && p.h && p.l) out[/^(lonely|low)$/.test(sit) ? 'unshift' : 'push']('quarrel');
  // 여기부터는 거의 누구에게나 있을 수 있는 일
  const solo = /^혼자/.test(n.family_type || ''), kid = STUDENT.test(o);
  if ((RETIRED.test(o) && age >= 55 || away && age >= 60) && p.l) out.splice(1, 0, 'retire');
  if (kid && age < 35 && p.l) out.splice(1, 0, 'team');
  if (job && age < 50 && p.w && !SHOP.test(o)) out.push('newjob');
  if (solo && age >= 23 && age < 45 && p.l) out.push('date');
  if (p.h && /아파트|다세대|연립/.test(n.housing_type || '')) out.push('noise');
  if (p.h && age < 60 && /^(혼자|배우자와)/.test(n.family_type || '')) out.push('move');
  if (p.h && age >= 28) out.push('kimchi');
  if (p.l) { if (age < 63) out.push('run'); if (age >= 40) out.push('letter'); if (age >= 30 && age < 66) out.push('band'); out.push('cat'); if (age >= 25) out.push('sleep'); }
  if (p.h) out.push('bookswap');
  if (p.l && age >= 28) out.push('portrait');
  if (p.w && job && n.occupation && !kid) out.push('supper', 'radio');
  if (p.h) out.push('umbrella', 'seedling', 'bottle');
  if (p.l) out.push('scoreboard', 'echomap', 'curtain');
  if (p.l && age < 63) out.push('touchline');
  return out;
}
/** 이야기가 이어지는 동안 그 사람을 다시 찾지 않아도 되게 적어 두는 것: 이름, 친구, 집, 쉬는 곳, 일터 */
export function snap(n, friend) {
  const a = n.anchors || {}, q = x => x && Number.isFinite(+x.lat) && Number.isFinite(+x.lon) ? [+(+x.lat).toFixed(5), +(+x.lon).toFixed(5), x.label || ''] : null;
  const h = q(a.home); let l = q(a.leisure);
  if (h && l && Math.hypot((h[0] - l[0]) * 111, (h[1] - l[1]) * 88) > 3) l = [h[0], h[1], '집 앞 골목']; // 바람 쐬러 3 km 넘게 가지는 않는다
  return { n: n.displayName, f: friend || '', h, l, w: q(a.work) };
}
const done = s => s.std || [];
/** 새 이야기 하나 (예고부터). people: [{ n, p, sit }] 앞사람부터. 하루에 하나, 모두 MAX개, 한 사람에 하나 */
export function cast(s, people, day) {
  const st = s.st ||= {}, live = Object.values(st).filter(x => !x.end);
  if (live.length >= MAX || live.some(x => x.i < 0) || s.stc === day) return null;
  // 이미 본 이야기는 다시 꺼내지 않는다: 모두 돌아보고도 새 이야기가 없을 때만 가장 오래전에 본 것부터
  const told = k => done(s).findLastIndex(r => r[1] === k), busy = new Set(live.map(x => x.k));
  for (const again of [0, 1]) for (const { n, p, sit } of people) {
    if (!n?.uuid || st[n.uuid]) continue;
    const old = done(s).filter(r => r[0] === n.uuid);
    if (old.length && gap(old.at(-1)[2], day) < REST) continue;
    const mine = new Set(old.map(r => r[1])), ok = fits(n, p, sit).filter(k => !busy.has(k) && (again ? !mine.has(k) : told(k) < 0)); if (!ok.length) continue;
    const k = again ? ok.sort((a, b) => told(a) - told(b))[0] : ok[hs(n.uuid + '|' + old.length) % Math.min(3, ok.length)]; // 처지에 가장 맞는 셋 가운데 하나
    s.stc = day; return st[n.uuid] = { k, i: -1, d: day, ok: 0, g: [], p };
  }
  return null;
}
/** 날이 바뀌었으면 이야기를 하루 넘긴다. 바뀐 것만 [{ u, prev 어제 일, hit 해 줬는지, late 며칠 만인지 }] */
export function roll(s, day, J) {
  const out = [], st = s.st ||= {};
  for (const [u, x] of Object.entries(st)) {
    const g = gap(x.d, day); if (!(g > 0)) continue;
    if (x.end || !J.k[x.k]) { delete st[u]; continue; } // 결말을 본 다음 날에는 자리를 비운다
    const prev = x.i, hit = x.i >= 0 && !!x.ok;
    if (x.i >= 0) x.g[x.i] = hit ? 1 : 0;
    x.i++; x.d = day; x.ok = 0; delete x.far; delete x.lp; delete x.t; delete x.w0;
    if (x.i >= J.k[x.k].s.length) {
      const c = x.g.reduce((a, b) => a + b, 0), all = x.g.length; x.end = c >= all ? J.k[x.k].pick?.low && x.c === 0 ? 2 : 3 : c ? 2 : 1; // 1 도움 없음, 2 조금, 3 다
      const a = s.std ||= []; a.push([u, x.k, day, x.end]); if (a.length > 40) a.shift();
    }
    out.push({ u, prev, hit, late: g });
  }
  return out;
}
/** 혼자 할 때 카드로 묻는 것 { q 묻는 말, o 고를 말, b 대답, at(고른 번호) = 결말에 남는 번호 }. 오늘이 고르는 날이 아니면 null */
export function choice(x, J) {
  const K = J.k[x?.k], p = K?.pick; if (!p || x.end || x.i !== p.i) return null;
  const c = K.s[p.i], at = i => i; if (p.o) return { q: p.q, o: p.o, b: p.b, at };
  if (c.w === 'dress') return { q: c.t, o: c.x.c.map(r => r[0]), b: c.x.c.map(r => r[3]), at };
  const [q, o, b] = c.x.q[p.j]; return { q, o, b, at: c.x.any ? at : i => i ? 0 : 2 }; // 첫 번째가 가장 좋은 답
}
/** 연습에서 n개 가운데 good개를 맞혔다: 0 많이 틀림, 1 조금, 2 다 맞음 */
export const grade = (good, n) => good >= n ? 2 : good * 2 >= n ? 1 : 0;
/** 고른 것이 남긴 한 줄. f: e 소식, m 만나서 하는 말 */
export const echo = (x, J, f = 'e') => x?.c != null && J.k[x.k]?.pick?.[f]?.[x.c] || '';
/** 화면에 쓸 글감 (번역 전 틀). me: 지금 그 사람으로 살고 있다 */
export function view(x, J, me = false) {
  const K = J.k[x?.k]; if (!K) return null;
  if (x.i < 0) return { i: K.i, title: K.t, wait: 1, t: K.h0, hook: K.h0 };
  if (x.end) return { i: K.i, title: K.t, end: x.end, t: K.end[x.end - 1], echo: echo(x, J), e: K.e[x.end - 1], p: K.p[x.end - 1], gift: J.gift[x.end - 1] };
  const c = K.s[x.i], b = x.i ? K.s[x.i - 1] : null;
  return { i: K.i, title: K.t, at: x.i + 1, of: K.s.length, c, t: c.t, a: me && c.am || c.a, r: c.r, hook: c.h, was: b ? (x.g[x.i - 1] ? b.y : b.n) : '', done: !!x.ok };
}
/** 오늘 일을 해냈다. 이미 했거나 할 일이 없으면 false */
export function hit(x, day, c) { if (!x || x.end || x.i < 0 || x.ok) return false; x.ok = day; if (c != null) x.c = c; return true; }
