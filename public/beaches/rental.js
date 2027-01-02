// Boards for the player: hire one for the day at the rack, wade in, and ride (board-ride.js). Prompts of the E key only, no panel of its own.
// Price: shapes/surfing.js (30,000 won for a board with a wetsuit, as of April 2026). Out in daylight only and never under a red flag.
import { visitor } from '../lib/visitor.js';
import { daySale, hasDay, rememberDay } from '../visit/day-sale.js';
import { startRide } from '../visit/east/ride.js';
import { createBoardRide } from './board-ride.js';
import { surfing } from './calendar.js';
import { locate } from './places.js';
import { rolesOf, stretches, surfSpot } from './plan.js';
import { RATING, surf } from './sea-state.js';

const { atan2, cos, hypot, max, min, round, sin, PI } = Math;
export const PRICE = 30000;
const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const BACK = ['KeyS', 'ArrowDown'];
const TOLD = {
  line: '🌊 파도가 부서지는 바깥까지 나왔어요. 뒤에서 오는 파도를 보고 저어 나가세요',
  early: '🌊 너무 일찍 저었어요. 파도가 지나갔습니다. 물마루가 3초쯤 앞에 있을 때가 좋아요',
  missed: '🌊 조금 늦었어요. 파도가 밑으로 지나갔습니다',
  fall: '💦 균형을 잃고 빠졌습니다. 보드를 잡고 다시 나갑니다',
};

/** place(s, d) and piece(i, shape): points of the beach in game metres, see visit.js */
export function createRental({ K, b, env, place, piece, water, now, board, hide, ready = () => true }) {
  const G = K.G;
  const day = () => K.kst().toISOString().slice(0, 10);
  const S = { G, ride: null };
  const all = Array.from({ length: stretches(b) }, (_, i) => i);
  const racks = all.filter(i => rolesOf(b, i).rack);
  const reports = all.filter(i => rolesOf(b, i).report);
  let r = null, pull = 0;
  let shore = null, disposed = false;

  const held = codes => codes.some(k => G().keys?.has(k));
  const lean = () => (held(RIGHT) ? 1 : 0) - (held(LEFT) ? 1 : 0);
  const closed = () => {
    const v = now();
    if (water.dry || !surfing(v.t, v.sun) || v.flag === 'red' || G().weather?.mode === 'storm') return RATING[4];
    const n = surf(v.sea, v.weather);
    return n > 0 && n < 4 ? null : RATING[n] || RATING[4];
  };

  function hire(i) {
    const date = day();
    return daySale(K, 'board', date, PRICE, p => {
      if (disposed || r || day() !== date) return false;
      const w = piece(i, 'rack');
      return w && hypot(w[0] - p.x, w[1] - p.z) < 3.2;
    }, '🏄 보드와 슈트를 하루 빌렸습니다. 물가에서 보드에 엎드려 나가세요');
  }

  function entryAt(x, z) {
    const { s, d } = locate(b, x, z);
    const edge = place(s, 0);
    return hypot(edge.x - x, edge.z - z) < 7 && d < 90 ? s : null;
  }

  // Both prompts belong to this visitor and this metre of beach. A
  // paid pass skips daySale, so keep checking through the launch itself.
  function offerOwner(x, z, date, trip) {
    const current = visitor(K), receipt = K.kept;
    return () => {
      if (disposed || r || !current() || !K.onFoot() || !ready() || K.kept !== receipt || day() !== date) return false;
      const { pos, activityTrip } = G().st;
      return hypot(pos.x - x, pos.z - z) < 1 && (!trip || activityTrip === trip && trip.id === b.id && trip.close?.());
    };
  }

  // Only the activity that brought us here can skip the rack. Keep the
  // original offer (including the price) and recheck it at the debit.
  function direct(trip, x, z, out) {
    const date = day(), mine = hasDay(K.kept, 'board', date), reason = closed();
    const current = offerOwner(x, z, date, trip);
    const label = reason ? K.L('오늘의 파도 보기') + ', ' + K.L(reason) :
      mine ? K.L('서핑 시작') : K.L('장비 빌리고 서핑 시작 ({won}원)', { won: PRICE.toLocaleString() });
    const buy = !reason && !mine && daySale(K, 'board', date, PRICE, () => current() && !closed(), '서핑 시작');
    out.push({ kind: 'visit', x, z, d: 0, r: 1, low: -4, quick: true, icon: reason ? '🌊' : '🏄', label,
      async run() {
        if (!current() || mine !== hasDay(K.kept, 'board', date)) return;
        if (reason || closed()) return read();
        if (buy) await buy();
        launch(date, current, surfSpot(b));
      },
    });
  }

  function launch(date, current, lane) {
    if (!current() || !hasDay(K.kept, 'board', date) || closed()) return;
    const p = G().st.pos;
    const s = lane ?? entryAt(p.x, p.z);
    if (s === null) return;
    r = createBoardRide(s, 6);
    pull = held(BACK) ? -1 : 0;
    const act = startRide(S, {
      sit: 0, doing: null, free: Infinity,
      place(dt, o) {
        const at = G().st.pos;
        if (shore && hypot(at.x - o.x, at.z - o.z) > 40) return false; // moved by something else: let go
        return ride(dt, o, act);
      },
      leave(o, interrupted) {
        const st = G().st;
        if (st.swimP?.board) st.swimP = null;
        hide();
        const got = r;
        r = shore = null;
        if (interrupted) return;
        const w = place(max(3, min(b.long - 3, got.s)), 2.5);
        if (hypot(w.x - o.x, w.z - o.z) < 60) st.pos.set(w.x, K.ground(w.x, w.z), w.z);
        if (got.best < 5) return;
        K.kept.best = max(K.kept.best || 0, round(got.best));
        K.save();
        K.say('🏄 이번에 가장 길게 탄 파도는 {m}m', { m: round(got.best) });
      },
    });
    if (!act) r = null;
    else K.say(globalThis.document?.body?.classList?.contains('mb-touch')
      ? '🏄 해변으로 돌아가려면 스틱을 아래로 길게 당기세요'
      : '🏄 해변으로 돌아가려면 S 또는 ↓ 키를 길게 누르세요');
  }

  const tell = what => TOLD[what] && K.say(TOLD[what]);
  function reward(metres) {
    K.fun?.();
    const date = day(), first = !hasDay(K.kept, 'day', date);
    if (first) {
      rememberDay(K.kept, 'day', date);
      K.save();
      K.reward(40);
    }
    K.say(first ? '🏄 오늘 첫 파도! {m}m를 타고 왔습니다' : '🏄 {m}m를 타고 왔습니다', { m: round(metres) });
  }

  function ride(dt, o, act) {
    // Only one action is shown. Keep it for paddling and standing up.
    // Ignore a held key or diagonal stick until the player releases it.
    if (!held(BACK)) pull = 0;
    else if (r.mode !== 'out' && r.mode !== 'wait' || held(LEFT) || held(RIGHT)) pull = -1;
    else if (pull >= 0 && (pull += min(dt, .1)) >= .5) r.home();
    const what = r.step(dt, lean(), water);
    r.s = max(3, min(b.long - 3, r.s));
    if (what === 'beach' && r.metres > 8) reward(r.metres);
    else tell(what);
    if (what === 'lift') globalThis.__koopSfx?.cue?.('splash', .35);
    if (what === 'fall') globalThis.__koopSfx?.cue?.('splash', .6);
    if (what === 'ashore') return false;
    if (what === 'beach') r.mode = 'out';
    const w = shore = place(r.s, -(r.d - water.gap));
    const t = performance.now() / 1000;
    const up = r.mode === 'up';
    const prone = !up && r.mode !== 'fall';
    const y = env.H(w.x, w.z) + .05 * sin(t * 1.1);
    const inward = ['paddle', 'lift', 'up', 'home'].includes(r.mode);
    const yaw = w.sea + (inward ? PI : 0) - (up ? r.lean * .8 : 0);
    [o.x, o.z, o.yaw] = [w.x, w.z, up ? yaw + PI / 2 : yaw];
    o.y = y + (up ? .16 : r.mode === 'fall' ? -.9 : .02);
    const st = G().st;
    if (act) {
      const { act: body } = act;
      body.do = up ? 'snowboard' : null;
      body.arg = up ? { lean: r.bend, tuck: .5, plough: 0, air: 0, down: 0 } : null;
    }
    const strokes = ['out', 'paddle', 'home'].includes(r.mode) ? 2 : 0;
    st.swimP = prone ? { on: true, k: 2, ph: strokes ? t * .7 % 1 : .1, board: true } : null;
    const back = prone ? .25 : 0;
    board(w.x + sin(yaw) * back, y + (up ? .06 : 0), w.z + cos(yaw) * back, yaw, up ? .08 : 0, up ? -r.lean * .2 - r.bend * .15 : 0);
    // the view turns with the board, slowly, unless a hand is on it
    if (performance.now() - (st.lastMouse || 0) > 1500) {
      const d = yaw + PI - st.camYaw;
      st.camYaw += atan2(sin(d), cos(d)) * min(1, dt * 1.4);
    }
    return true;
  }

  const LABEL = { out: ['🏄', '파도 밖으로 나가는 중'], wait: ['🌊', '뒤에서 오는 파도에 저어 나가기'], paddle: ['🌊', '힘껏 젓는 중'], lift: ['❗', '지금 일어서기'], up: ['🏄', '왼쪽 오른쪽으로 기울여 균형 잡기'], fall: ['💦', '보드로 돌아가는 중'], home: ['🏖️', '모래로 돌아가는 중'] };

  return {
    get ride() { return r; },
    near(x, z, out) {
      if (disposed) return;
      const offer = (px, pz, reach, icon, label, run, slots) => {
        const d = hypot(px - x, pz - z);
        if (d < reach) out.push({ kind: 'visit', x: px, z: pz, d, r: reach, low: -2, icon, label: K.L(label, slots), run });
      };
      if (r) {
        // The crest moves under a held finger. Follow the seat, never the next wave or rider.
        const seat = S.ride, { mode, n } = r, [icon, label] = LABEL[mode];
        out.push({ kind: 'visit', x, z, d: 0, r: 1, low: -2, s: seat, icon, label: K.L(label),
          run() {
            if (!seat?.active || r?.mode !== mode || r.n !== n) return;
            if (r.press(water)) globalThis.__koopSfx?.cue?.('step_run', .2);
          },
        });
        return;
      }
      if (!racks.length || !K.onFoot()) return;
      const trip = G().st.activityTrip;
      if (trip?.id === b.id && trip.close?.()) {
        if (ready()) direct(trip, x, z, out);
        return;
      }
      const date = day();
      const mine = hasDay(K.kept, 'board', date);
      for (const i of reports) {
        const w = piece(i, 'report');
        if (w) offer(...w, 2.6, '🌊', '오늘의 파도 보기', read);
      }
      if (!mine) for (const i of racks) {
        const w = piece(i, 'rack');
        if (w && hypot(w[0] - x, w[1] - z) < 3.2) offer(...w, 3.2, '🏄', '보드와 슈트 종일 빌리기 {w}원', hire(i), { w: PRICE.toLocaleString() });
      }
      if (!mine || !ready() || closed()) return;
      if (entryAt(x, z) !== null) {
        const current = offerOwner(x, z, date);
        offer(x, z, 1, '🏄', '보드에 엎드려 나가기', () => launch(date, current));
      }
    },
    dispose() {
      disposed = true;
      S.ride?.stop();
      hide();
    },
  };

  function read() {
    const { sea, weather } = now();
    K.say('🌊 {name}: 파고 {h}m, 바람 초속 {v}m, 수온 {t}도. {say}', { name: b.name, h: sea.wave.toFixed(1), v: round(sea.wind), t: round(sea.temp), say: K.L(closed() || RATING[surf(sea, weather)]) });
  }
}
