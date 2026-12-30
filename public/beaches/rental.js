// Boards for the player: hire one for the day at the rack, wade in, and ride (board-ride.js). Prompts of the E key only, no panel of its own.
// Price: shapes/surfing.js (30,000 won for a board with a wetsuit, as of April 2026). Out in daylight only and never under a red flag.
import { visitor } from '../lib/visitor.js';
import { daySale } from '../visit/day-sale.js';
import { startRide } from '../visit/east/ride.js';
import { createBoardRide } from './board-ride.js';
import { surfing } from './calendar.js';
import { locate } from './places.js';
import { rolesOf, stretches } from './plan.js';
import { RATING, surf } from './sea-state.js';

const { atan2, cos, hypot, max, min, round, sin, PI } = Math;
export const PRICE = 30000;
const LEFT = ['KeyA', 'ArrowLeft'];
const RIGHT = ['KeyD', 'ArrowRight'];
const TOLD = {
  line: '🌊 파도가 부서지는 바깥까지 나왔어요. 뒤에서 오는 파도를 보고 저어 나가세요',
  early: '🌊 너무 일찍 저었어요. 파도가 지나갔습니다. 물마루가 3초쯤 앞에 있을 때가 좋아요',
  missed: '🌊 조금 늦었어요. 파도가 밑으로 지나갔습니다',
  fall: '💦 균형을 잃고 빠졌습니다. 보드를 잡고 다시 나갑니다',
};

/** place(s, d) and piece(i, shape): points of the beach in game metres, see visit.js */
export function createRental({ K, b, env, place, piece, water, now, board, hide }) {
  const G = K.G;
  const day = () => K.kst().toISOString().slice(0, 10);
  const S = { G, ride: null };
  const all = Array.from({ length: stretches(b) }, (_, i) => i);
  const racks = all.filter(i => rolesOf(b, i).rack);
  const reports = all.filter(i => rolesOf(b, i).report);
  let r = null; // the ride
  let shore = null, disposed = false;

  const held = codes => codes.some(k => G().keys?.has(k));
  const lean = () => (held(RIGHT) ? 1 : 0) - (held(LEFT) ? 1 : 0);
  const good = () => {
    const v = now();
    if (water.dry || !surfing(v.t, v.sun) || v.flag === 'red') return false;
    const rating = surf(v.sea, v.weather);
    return rating > 0 && rating < 4;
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

  function launch(x, z, date, current) {
    // The queued E-key offer may predate a body change, a trip, the
    // expiry of the hire or a red flag. Check the same shore again.
    if (disposed || r || !current() || !K.onFoot() || day() !== date || K.kept.board !== date || !good()) return;
    const p = G().st.pos;
    if (!(hypot(p.x - x, p.z - z) < 1)) return;
    const s = entryAt(p.x, p.z);
    if (s === null) return;
    r = createBoardRide(s, 6);
    const act = startRide(S, {
      sit: 0, doing: null, free: Infinity,
      place(dt, o) {
        const at = G().st.pos;
        if (shore && hypot(at.x - o.x, at.z - o.z) > 40) return false; // moved by something else: let go
        return ride(dt, o, act);
      },
      leave(o) {
        const st = G().st;
        if (st.swimP?.board) st.swimP = null;
        hide();
        const got = r;
        r = shore = null;
        const w = place(max(3, min(b.long - 3, got.s)), 2.5);
        if (hypot(w.x - o.x, w.z - o.z) < 60) st.pos.set(w.x, K.ground(w.x, w.z), w.z);
        if (got.best < 5) return;
        K.kept.best = max(K.kept.best || 0, round(got.best));
        K.save();
        K.say('🏄 이번에 가장 길게 탄 파도는 {m}m', { m: round(got.best) });
      },
    });
    if (!act) r = null;
  }

  const tell = what => TOLD[what] && K.say(TOLD[what]);
  function reward(metres) {
    const first = K.kept.day !== day();
    if (first) {
      K.kept.day = day();
      K.save();
      K.reward(40);
    }
    K.say(first ? '🏄 오늘 첫 파도! {m}m를 타고 왔습니다' : '🏄 {m}m를 타고 왔습니다', { m: round(metres) });
  }

  function ride(dt, o, act) {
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

  const press = () => {
    const what = r?.press(water);
    if (what) globalThis.__koopSfx?.cue?.('step_run', .2);
  };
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
        offer(x, z, 1, ...LABEL[r.mode], press);
        if (r.mode === 'wait' || r.mode === 'out') out.push({ kind: 'visit', x, z, d: .5, r: 1, low: -2, icon: '🏖️', label: K.L('모래로 돌아가기'), run: () => r?.home() });
        return;
      }
      if (!racks.length || !K.onFoot()) return;
      const date = day();
      const mine = K.kept.board === date;
      for (const i of reports) {
        const w = piece(i, 'report');
        if (w) offer(...w, 2.6, '🌊', '오늘의 파도 보기', read);
      }
      if (!mine) for (const i of racks) {
        const w = piece(i, 'rack');
        if (w && hypot(w[0] - x, w[1] - z) < 3.2) offer(...w, 3.2, '🏄', '보드와 슈트 종일 빌리기 {w}원', hire(i), { w: PRICE.toLocaleString() });
      }
      if (!mine || !good()) return;
      if (entryAt(x, z) !== null) {
        const current = visitor(K);
        offer(x, z, 1, '🏄', '보드에 엎드려 나가기', () => launch(x, z, date, current));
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
    K.say('🌊 {name}: 파고 {h}m, 바람 초속 {v}m, 수온 {t}도. {say}', { name: b.name, h: sea.wave.toFixed(1), v: round(sea.wind), t: round(sea.temp), say: K.L(RATING[surf(sea, weather)]) });
  }
}
