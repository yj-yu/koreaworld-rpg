// 함께하는 레이스: 같은 서버의 사람들이 한 코스에 모여 같은 시각에 출발하고 등수를 겨룬다. 빈자리는 상대 차가 채운다.
//   약속과 토큰은 meet-rules.js, 한 판은 cup.js, 토큰을 싣고 나르는 것은 online/univ-online.js. 모으는 사람이 나가도 레이스는 이어진다. 시험: tests/race-meet.mjs
import { pack, unpack, freshId, seedOf, order, gridOf, rivalsFor, goTime, placeOf, seat, free, GATHER, SHUT, MOST } from './meet-rules.js';
import { CLASSES } from './prize-rules.js';
import { cup, fill, won } from './cup.js';
import { serviceClock } from '../metro/metro-clock.js';
const { max, ceil } = Math, D = document, G = () => globalThis.__game;
const el = (tag, cls, text, to) => { const e = Object.assign(D.createElement(tag), { className: cls || '', textContent: text ?? '' }); to?.append(e); return e; };
const KEEP = 240e3;       // 들어온 기록을 아직 달리는 사람에게 보여 두는 시간

/** peers(): [{ tag, name, token, root, v }], me(): 내 꼬리표, online(): 방에 들어와 있나, hide(): 접속자 창을 닫는다 */
export function createMeet({ peers, me, online, toast, hide }) {
  const clock = serviceClock(), now = () => clock.now(), shut = new Set();
  let courses = null, my = null, seen = [], box = null, shown = '', told = 0, lost = 0;
  const linked = () => online() || !!lost && now() - lost < 15e3;   // 잠깐 끊겼다 다시 붙는 동안은 이어진 것으로 본다
  const load = () => courses || fetch('data/racing-circuits.json').then(r => r.json()).then(d => (courses = d.circuits)).catch(() => null);
  void load(); clock.sync();
  const name = c => D.documentElement.lang === 'en' ? c.nameEn : c.nameKo;
  /** 이 레이스에 있는 사람들, 나까지 */
  const inRace = id => [...seen.filter(p => p.id === id && p.phase !== 'x'), ...(my?.id === id && my.phase !== 'x' ? [{ ...my, tag: me(), me: true }] : [])];
  function read() { const t = now(); seen = []; for (const p of peers()) { const r = unpack(p.token, t); if (r) seen.push({ ...p, ...r }); } }
  /** 지금 들어갈 수 있는 레이스 */
  function open() {
    const t = now(), out = new Map(); if (!courses) return [];
    for (const p of seen) if ((p.phase === 'g' || p.phase === 'j') && p.end > t + SHUT * 1000 && p.end < t + (GATHER + 15) * 1000 && courses[p.course]) {
      const o = out.get(p.id); if (o) { o.n++; if (p.phase === 'g') { o.host = p.name; o.end = p.end; } } else out.set(p.id, { id: p.id, course: p.course, group: p.group, circuit: courses[p.course], name: name(courses[p.course]), host: p.name, end: p.end, n: 1 });
    }
    return [...out.values()].map(o => ({ ...o, left: ceil((o.end - t) / 1000), full: o.n >= MOST }));
  }
  /** 이 레이스에 내가 나갈 차와 돈. 상한 내 차 대신 빌린 차, 상금을 이미 받았거나 돈이 모자라면 상금 없이 */
  function entryFor(group, circuit, own) {
    let e = seat(group, own ? [own, ...cup.cars()] : cup.cars(), circuit.vehicle), why = cup.why(e, circuit.id);
    if (why && !e.lent && cup.hurt(e)) { e = seat(group, [], circuit.vehicle); why = cup.why(e, circuit.id); }
    if (why && !globalThis.__koopDuty?.role) { e = free(e); why = ''; } return { e, why };
  }
  const busy = () => { const st = G()?.st; return !!(st?.car?.raceMode || G()?.racing?.modalOpen || globalThis.__koopDuty?.role || st?.metro || st?.airRide || st?.airPilot || st?.airCabin || st?.stay || G()?.traffic?.busTrip); };

  function host(courseId, group, own) {
    const course = courses?.findIndex(c => c.id === courseId) ?? -1; if (course < 0 || !linked()) return false;
    const { e, why } = entryFor(group, courses[course], own); if (why) { toast?.(why, true); return false; }
    my = { phase: 'g', course, group, id: freshId(), end: now() + GATHER * 1000, go: 0, time: null, out: 0, e }; hide?.(); draw(); return true;
  }
  function join(id) {
    const r = open().find(r => r.id === id); if (!r || r.full) { toast?.(fill(r ? '자리가 다 찼어요' : '이 레이스는 이미 출발했어요'), true); return false; }
    const { e, why } = entryFor(r.group, r.circuit); if (why) { toast?.(why, true); return false; }
    my = { phase: 'j', course: r.course, group: r.group, id, end: r.end, go: 0, time: null, out: 0, e }; hide?.(); draw(); return true;
  }
  const start = () => { if (my?.phase === 'g') my.end = Math.min(my.end, now() + (SHUT + 1) * 1000); draw(); };
  function quit() { if (!my || my.phase === 'x' || my.phase === 'f') return; my.phase = 'x'; my.until = now() + 6000; my.run = null; draw(); }

  /** 모으기가 끝났다: 자리와 상대 차 수를 정하고 코스로 간다 */
  function launch() {
    const mine = my, list = inRace(mine.id), circuit = courses[mine.course], known = new Map(); let left = 0;
    const others = () => { for (const p of seen) if (p.id === mine.id) { const k = known.get(p.tag) || { tag: p.tag, name: p.name, time: null, out: false }; k.at = p; k.here = true; if (p.phase === 'f') k.time ??= p.time; k.out = p.phase === 'x' && k.time == null; known.set(p.tag, k); } for (const k of known.values()) if (!seen.includes(k.at)) { k.here = false; if (k.time == null) k.out = true; } return [...known.values()]; };
    const run = my.run = {
      e: mine.e, group: mine.group, rival: mine.group === 'lent' ? circuit.vehicle : CLASSES[mine.group].rival, seed: seedOf(mine.id), rivals: rivalsFor(list.length), total: list.length + rivalsFor(list.length), grid: gridOf(list, me(), mine.id), others,
      /** 출발선에 섰다 */
      ready() { if (mine.phase === 'g' || mine.phase === 'j') mine.phase = 'r'; },
      /** 출발까지 남은 초. 아직 정하지 않았으면 Infinity */
      left() {
        if (!mine.go && mine.phase === 'r') mine.go = goTime(inRace(mine.id), me(), mine.end, now());
        if (mine.go && !left) left = performance.now() + mine.go - now(); return left ? (left - performance.now()) / 1000 : Infinity;
      },
      waiting: () => { const l = inRace(mine.id); return [l.filter(p => p.phase === 'r').length, l.length]; },
      /** 내가 부순 상대 차를 알리고, 누구든 부순 차를 돌려준다 (자리마다 1비트) */
      wreck(mask) { mine.out |= mask; let m = mine.out; for (const p of seen) if (p.id === mine.id) m |= p.out; mine.out = m; return m; },
      finish(time) { mine.phase = 'f'; mine.time = time; mine.until = now() + KEEP; },
      place: (time, times) => placeOf(time, me(), others(), times),
      quit() { if (my === mine) quit(); },
      again: () => host(circuit.id, mine.group),
    };
    void G().startRace(circuit.id, { entry: mine.e, meet: run }).then(ok => { if (!ok && my === mine) quit(); }, () => { if (my === mine) quit(); });
  }

  function tick() {
    // 줄이 잠깐 끊긴 동안에는 마지막으로 본 사람들을 그대로 둔다. 오래 끊기면 모으기를 접는다
    if (!online()) { lost ||= now(); if (!linked()) { seen = []; if (my && !my.run) my = null; } if (!my) { if (box) box.hidden = true; shown = ''; return; } } else lost = 0;
    if (!my && !peers().some(p => p.token)) { if (seen.length) { seen = []; draw(); } return; }
    void clock.sync(); if (!lost) read(); const t = now();
    if (my) {
      if (my.phase === 'j') { const h = seen.find(p => p.id === my.id && p.phase === 'g'); if (h?.end) my.end = h.end; }
      if ((my.phase === 'g' || my.phase === 'j') && !my.run && t >= my.end) launch();
      if (my.until && t > my.until) my = null;
    }
    if (t - told > 400) { told = t; draw(); }
  }

  // ---- 작은 카드: 누가 모으고 있는지, 몇 명이 모였는지 ----
  function draw() {
    const wait = my && !my.run && (my.phase === 'g' || my.phase === 'j') ? my : null, call = !wait && !(my && my.phase !== 'x' && my.phase !== 'f') && !busy() ? open().find(r => !shut.has(r.id) && !r.full) : null;
    if (!wait && !call) { if (box) box.hidden = true; shown = ''; return; }
    if (!box) { D.head.append(Object.assign(el('link'), { rel: 'stylesheet', href: new URL('meet.css', import.meta.url).href })); box = el('section', '', '', D.body); box.id = 'race-meet'; box.setAttribute('aria-live', 'polite'); el('div', '', '', box); el('span', '', '', box); }
    const [info, keys] = box.children, c = courses[(wait || call).course], e = wait ? wait.e : entryFor(call.group, c).e, key = (wait ? 'w' + wait.phase + wait.id : 'c' + call.id) + e.car + !!e.free;
    box.hidden = false;
    if (key !== shown) {
      shown = key; info.replaceChildren(el('strong'), el('p'), el('small')); keys.replaceChildren(); const b = (cls, text, fn) => { const k = el('button', cls, fill(text), keys); k.type = 'button'; k.onclick = fn; };
      if (wait) { b('alt', wait.phase === 'g' ? '그만두기' : '빠지기', quit); if (wait.phase === 'g') b('', '바로 출발', start); }
      else { b('alt', '닫기', () => { shut.add(call.id); draw(); }); b('', '함께 나가기', () => join(call.id)); }
      const car = G()?.fleet?.specs?.[e.car]?.name || '';
      info.children[2].textContent = [fill(e.lent ? '빌린 차 {a}' : '내 차 {a}', { a: globalThis.__i18n?.tr?.(car) ?? car }), e.free ? fill('참가비와 상금 없이') : fill('참가비 {a}', { a: won(e.fee) })].join(', ');
    }
    const people = wait ? inRace(wait.id) : [], left = max(0, ceil(((wait || call).end - now()) / 1000));
    info.children[0].textContent = wait ? name(c) : fill('{a}님이 레이스를 모아요', { a: call.host });
    info.children[1].textContent = wait ? fill('{a}명이 모였어요, {b}초 뒤 출발', { a: people.length, b: left }) : [name(c), fill('{a}명', { a: call.n }), fill('{a}초 남음', { a: left })].join(', ');
  }
  return { tick, host, join, start, quit, open, load, get token() { return my ? pack(my) : ''; }, get my() { return my; }, get online() { return linked(); }, people: () => my ? order(inRace(my.id)) : [] };
}
