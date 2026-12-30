// What the player deals with at every bridge, old or new: is it open, what does the board say, the ticket, and the walk from one end to the other.
import { feeOf, hoursOf, litAt, stateOf } from './rules.js';
import { boardLines, closedText } from './text.js';
import { createVisitDay } from '../visit/visit-day.js';
import { sunAt } from '../visit/east/when.js';
import { pause } from '../visit/pause.js';
import { daySale } from '../visit/day-sale.js';
import { onLine } from './fit.js';

const { abs, cos, hypot, sin } = Math;
const TICK = .5, READ = 2600; // seconds between two looks at the clock; milliseconds for a line of the board

/** boards: [t, side, metres from which each is read] in the frame of the bridge */
export function createGuide(K, b, line, boards) {
  const clock = createVisitDay(), half = b.len / 2, near = [];
  let day = clock.step(K.hour(), Date.now()), state = 'open', left = 0, reading = false, came = 0, wind = 0, sun = null, sunDay = 0;
  const paid = () => hasDay(K.kept, 'ticket', day.n);
  const at = p => { const dx = p.x - line.x, dz = p.z - line.z; return [dx * sin(line.yaw) + dz * cos(line.yaw), dx * cos(line.yaw) - dz * sin(line.yaw)]; };

  function look() {
    day = clock.step(K.hour(), Date.now());
    const W = K.G().weather, v = +W?.liveData?.windSpeedMs;
    wind = Number.isFinite(v) ? v : 0;
    if (sunDay !== day.n) { sunDay = day.n; const o = K.G().manifest.origin; sun = sunAt(o.lat - line.z / o.kz, o.lon + line.x / o.kx, day); }
    state = stateOf(b, day, { wind, storm: W?.mode === 'storm', snow: W?.mode === 'snow' });
  }
  async function read() {
    if (reading) return;
    reading = true;
    try {
      for (const [text, slots] of boardLines(b, { row: hoursOf(b, day.m), fee: feeOf(b, day), wind, state }, K.L)) {
        if (K.signal.aborted) return;
        K.say(text, slots);
        await pause(K.signal, READ);
      }
    } finally { reading = false; }
  }
  function buy([x, z], reach, won) {
    const date = day.n;
    return daySale(K, 'ticket', date, won, p => {
      look();
      return day.n === date && !paid() && state === 'open' && feeOf(b, day) === won &&
        hypot(p.x - x, p.z - z) < reach;
    }, '🎫 입장권을 샀습니다. 차단봉이 열렸습니다', rememberDay);
  }
  /** From one end to the other: the first time each day it counts */
  function follow(t, on) {
    const end = on && abs(t) > half - 4 ? Math.sign(t) : 0;
    if (!on) came = 0; else if (end && !came) came = end; else if (end && end !== came) {
      came = end;
      if (hasDay(K.kept, 'crossed', day.n)) return;
      rememberDay(K.kept, 'crossed', day.n);
      K.save();
      K.say('🌉 {name}를 끝까지 건넜습니다', { name: K.L(b.ko) }); K.reward(20);
    }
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
        if (state === 'open' && fee && !paid() && b.form) // only the bridges built here have a barrier
          offer(p, r + .5, '🎫', '출렁다리 입장권 {won}원', buy(p, r + .5, fee), { won: fee.toLocaleString() });
        else if (state !== 'open') offer(p, r + .5, '🚧', '닫힌 까닭 보기', () => K.say(...closedText(state, hoursOf(b, day.m))));
        offer(p, r, '🌉', '출렁다리 안내판 보기', read);
      }
      out.push(...near);
    },
  };
}

// The scalar fields keep the most recent receipt for old saves. Keep
// earlier reachable days as inclusive ranges when the clocks disagree.
function hasDay(record, key, day) {
  if (record[key] === day) return true;
  const ranges = record[key + 'Days'];
  if (!Array.isArray(ranges)) return false;
  for (let i = 0; i < ranges.length; i += 2) {
    if (day < ranges[i]) return false;
    if (day <= ranges[i + 1]) return true;
  }
  return false;
}

function rememberDay(record, key, day) {
  const previous = record[key], extra = key + 'Days';
  const today = Math.floor((Date.now() + 9 * 36e5) / 864e5);
  record[key] = day;
  const ranges = Array.isArray(record[extra]) ? record[extra] : [];
  // Discard days unreachable from either clock. Leave gaps unpaid.
  let expired = 0;
  while (expired < ranges.length && ranges[expired + 1] < today) expired += 2;
  if (expired) ranges.splice(0, expired);
  if (ranges.length) ranges[0] = Math.max(ranges[0], today);
  if (previous >= today) {
    let i = 0;
    while (i < ranges.length && ranges[i + 1] < previous - 1) i += 2;
    if (i === ranges.length || ranges[i] > previous + 1) ranges.splice(i, 0, previous, previous);
    else {
      ranges[i] = Math.min(ranges[i], previous);
      ranges[i + 1] = Math.max(ranges[i + 1], previous);
      if (ranges[i + 2] === previous + 1) ranges.splice(i + 1, 2);
    }
  }
  if (ranges.length) record[extra] = ranges;
  else delete record[extra];
}
