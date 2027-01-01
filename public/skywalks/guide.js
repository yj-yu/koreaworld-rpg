// What the player deals with at every bridge, old or new: is it open, what does the board say, the ticket, and the walk from one end to the other.
import { feeOf, hoursOf, litAt, stateOf } from './rules.js';
import { boardLines, closedText } from './text.js';
import { createVisitDay } from '../visit/visit-day.js';
import { sunAt } from '../visit/east/when.js';
import { visitor } from '../lib/visitor.js';
import { pause } from '../visit/pause.js';
import { daySale, hasDay, rememberDay } from '../visit/day-sale.js';
import { onLine } from './fit.js';

const { abs, cos, hypot, sin } = Math;
const TICK = .5, READ = 2600; // seconds between two looks at the clock; milliseconds for a line of the board

/** boards: [t, side, metres from which each is read] in the frame of the bridge */
export function createGuide(K, b, line, boards) {
  const clock = createVisitDay(), half = b.len / 2, near = [];
  let day = clock.step(K.hour(), Date.now()), state = 'open', left = 0, reading = null, crossing = null, wind = 0, sun = null, sunDay = 0;
  const paid = () => hasDay(K.kept, 'ticket', day.n);
  const at = p => { const dx = p.x - line.x, dz = p.z - line.z; return [dx * sin(line.yaw) + dz * cos(line.yaw), dx * cos(line.yaw) - dz * sin(line.yaw)]; };

  function look() {
    day = clock.step(K.hour(), Date.now());
    const W = K.G().weather, v = +W?.liveData?.windSpeedMs;
    wind = Number.isFinite(v) ? v : 0;
    if (sunDay !== day.n) { sunDay = day.n; const o = K.G().manifest.origin; sun = sunAt(o.lat - line.z / o.kz, o.lon + line.x / o.kx, day); }
    state = stateOf(b, day, { wind, storm: W?.mode === 'storm', snow: W?.mode === 'snow' });
  }
  async function read(here) {
    if (!here() || reading?.()) return;
    reading = here;
    try {
      for (const [text, slots] of boardLines(b, { row: hoursOf(b, day.m), fee: feeOf(b, day), wind, state }, K.L)) {
        if (!here()) return;
        K.say(text, slots);
        await pause(K.signal, READ);
      }
    } finally { if (reading === here) reading = null; }
  }
  function buy([x, z], reach, won) {
    const date = day.n;
    return daySale(K, 'ticket', date, won, p => {
      look();
      return day.n === date && !paid() && state === 'open' && feeOf(b, day) === won &&
        hypot(p.x - x, p.z - z) < reach;
    }, '🎫 입장권을 샀습니다. 차단봉이 열렸습니다');
  }
  // Opening the way out is independent of earning a crossing. A flyover,
  // a new body or a trip to the other end cannot finish the walk.
  function follow(t, on) {
    if (!on || state !== 'open' || K.signal?.aborted || !K.onFoot()) { crossing = null; return; }
    if (crossing && (!crossing.current() || crossing.book !== K.kept)) crossing = null;
    if (abs(t) <= half - 4) return;
    const end = Math.sign(t);
    if (crossing?.end === end) return;
    if (b.form && feeOf(b, day) && !paid()) { crossing = null; return; }
    const finished = !!crossing;
    crossing = { end, current: visitor(K), book: K.kept };
    if (!finished) return;
    K.fun?.();
    if (hasDay(K.kept, 'crossed', day.n)) return;
    rememberDay(K.kept, 'crossed', day.n);
    K.save();
    K.say('🌉 {name}를 끝까지 건넜습니다', { name: K.L(b.ko) }); K.reward(20);
  }
  look();
  return {
    get day() { return day; }, get state() { return state; }, get wind() { return wind; },
    get closed() { return state !== 'open' || feeOf(b, day) > 0 && !paid(); },
    get lit() { return litAt(b, day.h, sun); },
    at,
    /** deckY(t): height of the deck, where it is known. -> the player stands on the deck */
    step(dt, deckY) {
      if ((left -= dt) <= 0) { left = TICK; look(); }
      const p = K.G().st.pos, [t, s] = at(p), on = abs(t) < half && abs(s) < (b.w || 2) / 2 + .5 && (!deckY || abs(p.y - deckY(t)) < 1.6);
      follow(t, on);
      return on;
    },
    offers(x, z, out) {
      if (!K.onFoot()) return;
      near.length = 0;
      const offer = ([px, pz], r, icon, label, run, slots) => { const d = hypot(px - x, pz - z); if (d < r) near.push({ kind: 'visit', x: px, z: pz, d, r, low: -2, icon, label: K.L(label, slots), run }); };
      for (const [t, s, r] of boards) {
        const p = onLine(line, t, s), fee = feeOf(b, day);
        if (hypot(p[0] - x, p[1] - z) >= r + .5) continue;
        const current = visitor(K), here = (reach = r) => {
          if (!current() || !K.onFoot()) return false;
          const pos = K.G().st.pos;
          return hypot(p[0] - pos.x, p[1] - pos.z) < reach;
        };
        if (state === 'open' && fee && !paid() && b.form) // only the bridges built here have a barrier
          offer(p, r + .5, '🎫', '출렁다리 입장권 {won}원', buy(p, r + .5, fee), { won: fee.toLocaleString() });
        else if (state !== 'open') offer(p, r + .5, '🚧', '닫힌 까닭 보기', () => here(r + .5) && state !== 'open' && K.say(...closedText(state, hoursOf(b, day.m))));
        offer(p, r, '🌉', '출렁다리 안내판 보기', () => read(here));
      }
      out.push(...near);
    },
  };
}
