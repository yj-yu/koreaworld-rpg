// Riding a Jeju horse at the pony park of Gasi-ri: buy a ticket at the board, get on, and ride over the real ground with the reins in
// one's own hands: walk, trot and canter, each with the footfalls of that gait. Getting off anywhere, the horse walks home by itself.
//   Wakes within reach of the park and builds one mesh (board, rail, three horses of twelve parts each). Nothing here runs or is fetched
//   anywhere else in the country. What is real and what is estimated: plan.js. Where the gaits come from (MIT): gait.js.
import * as R from './plan.js';
import { createGait } from './gait.js';
import { horse, rail, COATS, PARTS, NECK, HEAD, TAIL, LEGS } from './build.js';
import { board } from '../para/build.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { sound, heard } from '../sound.js';

const BOARD = 0, RAIL = 1, HORSES = 2, N = COATS.length, COUNT = HORSES + N * PARTS, P = R.PONY;
const { sin, cos, PI, hypot, atan2, min, max, round } = Math, LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight'], GO = ['KeyW', 'ArrowUp'], HOLD = ['KeyS', 'ArrowDown'];
const BACK = .36;          // the body of a rider stands this far ahead of its own middle: back onto the saddle
const GAUGE = ['서 있음', '평보 시속 {v}km', '속보 시속 {v}km', '구보 시속 {v}km'];

export async function create(K) {
  const { G } = K, at = K.xz(...R.SITE.at), name = R.SITE.name, high = (x, z) => G().heightAt(x, z), down = k => k.some(c => G().keys?.has(c));
  const home = [0, 0], spot = {}, herd = [], leg = {}, body = {}, fold = [0, 0, 0, 0];
  let y0 = 0, me = null, gauge = null, shown = 0, told = -99;
  const stand = i => [home[0] + (i - (N - 1) / 2) * 1.9, home[1] + 1.5];
  const S = createSite(K, {
    at, r: 90, seen: 700,
    *build(S, T) {
      const h = turf(at[0], at[1], 5, 180) || S.clear(at[0], at[1], 4.5, 60); home[0] = h[0]; home[1] = h[1]; y0 = S.ground(...home); const b = S.clear(home[0] - 5.5, home[1] - 1.5, 1.2, 20); spot.x = b[0]; spot.z = b[1]; yield;
      board(T, BOARD); rail(T, RAIL, N * 1.9 + .6); yield;
      herd.length = 0; for (let i = 0; i < N; i++) { horse(T, HORSES + i * PARTS, COATS[i]); const [x, z] = stand(i); herd.push({ i, b: HORSES + i * PARTS, m: R.createMount(x, z, PI, [x, z]), g: createGait(P.speeds, P.H, i * .37), y: high(x, z), pitch: 0, t: i * 7.3 }); yield; }
      S.mesh(COUNT, home[0], y0, home[1], { reach: R.COURSES.field.reach + 80 });
      S.R.put(BOARD, spot.x - home[0], high(spot.x, spot.z) - y0, spot.z - home[1], PI); S.R.put(RAIL, 0, 0, 0, 0);
    },
    step(S, dt) {
      dt = min(dt, .1);
      for (const h of herd) {
        if (me?.h !== h) { const m = h.m; if (m.auto) m.step(dt, 0, 0, S.free, R.COURSES.field); h.g.step(dt, m.v, m.rate); if (m.stuck && S.slow && hypot(S.P.x - m.x, S.P.z - m.z) > 35) back(h); }
        show(h, dt);
      }
      if (me && (shown -= dt) <= 0 && gauge) { shown = .3; gauge.textContent = K.L(GAUGE[me.h.m.v < .2 ? 0 : min(3, me.h.g.gait + 1)], { v: round(me.h.m.v * 3.6) }); }
    },
    offers(S, offer) {
      if (me) { if (me.h.m.v < .4) offer(S.P.x, S.P.z, 3, '🐴', '말에서 내리기', () => me?.ride.stop()); return; }
      if (spot.x == null) return; const won = c => ({ won: R.COURSES[c].won.toLocaleString('en-US') });
      offer(spot.x, spot.z, 3, '🐴', '승마 안내 보기', about); offer(spot.x, spot.z, 3, '🎫', '트랙 승마 ({won}원)', () => mount('track'), won('track')); offer(spot.x, spot.z, 3, '🎫', '초원 승마 ({won}원)', () => mount('field'), won('field'));
    },
    leave() { me = null; gauge?.remove(); gauge = null; herd.length = 0; spot.x = null; },
  });
  // grass, pasture or field: the horses do not stand on the paving or the car park of the park
  const GRASS = new Set([2, 5, 11, 12, 15]), green = (x, z) => GRASS.has(G().coverAt(x, z)) && S.free(x, z);
  /** the place nearest to (x, z) that is grass with r metres of it all round */
  function turf(x, z, r, reach) {
    for (let i = 0; i < 500; i++) { const d = reach * Math.sqrt(i / 500), a = i * 2.39996, px = x + cos(a) * d, pz = z + sin(a) * d; let ok = green(px, pz); for (let k = 0; ok && k < 8; k++) ok = green(px + cos(k * PI / 4) * r, pz + sin(k * PI / 4) * r); if (ok) return [px, pz]; }
    return null;
  }
  const ok = () => R.running(K.hour(), S.wet, S.wind), say = (text, slots, gap = 0) => { if (S.t - told < gap) return; told = S.t; K.say(text, slots); };
  /** a horse back at the rail, at once */
  function back(h) { const [x, z] = stand(h.i), m = h.m; m.x = x; m.z = z; m.yaw = PI; m.v = 0; m.want = 0; m.rate = 0; m.auto = m.stuck = false; }
  const waiting = h => !h.m.auto && !h.m.stuck && hypot(h.m.x - stand(h.i)[0], h.m.z - stand(h.i)[1]) < 3;
  function about() {
    K.say(ok() ? '🐴 {name}: 제주마를 타고 직접 고삐를 잡습니다. 트랙 승마는 가까운 곳에서 평보와 속보, 초원 승마는 목장 멀리까지 구보로 달립니다. 9시~18시, 비나 강풍에는 쉽니다'
      : '🐴 {name}: 지금은 말을 태우지 않습니다. 9시~18시, 비나 강풍이 없을 때 탑니다', { name });
  }
  /** Each part of a horse where the gait has it now. The mesh stands at the rail; the legs fold so that the hooves stay on the ground. */
  function show(h, dt) {
    const Rg = S.R, m = h.m, g = h.g, b = h.b, fx = sin(m.yaw), fz = cos(m.yaw), still = m.v < .01 && g.move < .01; h.t += dt;
    if (!still || S.slow) { h.y = high(m.x, m.z); h.pitch += (atan2(high(m.x + fx * .4, m.z + fz * .4) - high(m.x - fx * .4, m.z - fz * .4), .8) - h.pitch) * min(1, dt * 8); }
    const B = g.body(body), rest = 1 - g.move, graze = me?.h === h || !waiting(h) ? 0 : max(0, min(1, sin(h.t * .13 + h.i * 2.1) * 3 - 1.2));
    Rg.body(b, m.x - home[0], h.y - y0 + B.bob, m.z - home[1], m.yaw, -(h.pitch * .9 + B.pitch), B.roll);
    for (let i = 0; i < 4; i++) {
      const L = i < 2 ? P.fore : P.hind, side = i % 2 ? -1 : 1, s = g.leg(i, L.z, leg), [a1, a2, ky, kz] = R.bend(L.a, L.b, -L.y + s.lift - B.bob, s.dz + (i < 2 ? graze * (side > 0 ? .12 : -.03) : 0), i < 2, fold), x = side * L.x + s.side;
      Rg.limb(b + LEGS + i * 2, x, L.y, L.z, a1); Rg.limb(b + LEGS + i * 2 + 1, x, L.y + ky, L.z + kz, a2);
    }
    // the neck comes down with speed and to the grass; the head hangs on its end, and both look into a turn
    const a = B.low + B.nod * .6 + graze * 1.05 + rest * .03 * sin(h.t * .9), yaw = B.bend * 2, [ey, ez] = P.neck.end, py = ey * cos(a) - ez * sin(a), pz = ey * sin(a) + ez * cos(a);
    Rg.limb(b + NECK, 0, P.neck.y, P.neck.z, a, 0, yaw); Rg.limb(b + HEAD, sin(yaw) * pz, P.neck.y + py, P.neck.z + cos(yaw) * pz, a * .45 + B.nod * .4 + graze * .2, 0, yaw * 1.5);
    Rg.limb(b + TAIL, 0, P.tail.y, P.tail.z, .12 + min(.9, m.v * .13) + B.nod, .1 * sin(h.t * 1.3 + h.i) * (.4 + rest));
    if (g.falls && me?.h === h) sound('hoof', (.1 + .04 * g.gait) * heard(S.P, m.x, m.z));
  }
  const moved = o => { const p = G().st.pos; return hypot(p.x - o.x, p.z - o.z) > 60; };
  async function mount(kind) {
    if (me) return; if (!ok()) return about(); const h = herd.find(waiting), course = R.COURSES[kind]; if (!h) return K.say('🐴 말들이 아직 돌아오는 중입니다. 잠시 뒤에 오세요');
    if (!await K.pay(course.won)) return K.say('💸 돈이 모자랍니다'); if (me || !S.on || !waiting(h)) return;
    const m = h.m, arg = { saddle: P.seat, lean: 0 }, r = { h, kind, ride: null, gone: false }; m.far = 0; m.top = 0;
    r.ride = startRide(S, {
      sit: 0, doing: 'horse', arg, free: Infinity,
      place(dt, o) {
        if (me !== r) return false; if (moved(o)) { r.gone = true; return false; }
        dt = min(dt, .1); m.step(dt, (down(LEFT) ? 1 : 0) - (down(RIGHT) ? 1 : 0), down(GO) ? 1 : down(HOLD) ? -1 : 0, S.free, course); h.g.step(dt, m.v, m.rate);
        if (m.note === 'balk') say('🐴 말이 멈춰 섰습니다. 앞이 막혔으니 방향을 돌려 주세요', null, 6); else if (m.note === 'far') say('🐴 여기까지입니다. 이 표로는 더 멀리 가지 않습니다. 돌아서 주세요', null, 6);
        o.x = m.x - sin(m.yaw) * BACK; o.z = m.z - cos(m.yaw) * BACK; o.y = high(m.x, m.z); o.yaw = m.yaw; arg.saddle = P.seat + h.g.body(body).bob; arg.lean = .05 * h.g.w[1] + .16 * (h.g.w[2] + h.g.w[3]);
        return true;
      },
      leave(o) {
        if (me !== r) return; me = null; gauge?.remove(); gauge = null; if (r.gone) return back(h);
        // down on the left side, as one gets off a horse; the horse walks back to the rail
        const x = m.x + cos(m.yaw) * .9, z = m.z - sin(m.yaw) * .9; o.x = x; o.z = z; S.P.set(x, high(x, z), z); m.want = 0; m.auto = true; sound('chae', .25);
        const slots = { far: round(m.far).toLocaleString('en-US'), v: round(m.top * 3.6) };
        K.say(m.far > 150 && S.once('ride', 60) ? '🐴 처음으로 제주마를 탔습니다! {far}m, 최고 시속 {v}km. 말은 혼자 돌아갑니다' : '🐴 말에서 내렸습니다. {far}m, 최고 시속 {v}km. 말은 혼자 돌아갑니다', slots);
      },
    });
    if (!r.ride) return; me = r; shown = 0; sound('chae', .3);
    gauge = document.createElement('div'); gauge.style.cssText = 'position:fixed;left:50%;top:max(54px,env(safe-area-inset-top));transform:translateX(-50%);z-index:20;padding:4px 12px;border-radius:999px;background:#10131cb8;color:#fff;font:600 13px Pretendard Variable,sans-serif;pointer-events:none;white-space:nowrap'; document.body.append(gauge);
    K.say(S.touch ? '🐴 말에 올랐습니다. 스틱을 앞으로 밀면 한 단계 빨라지고(평보, 속보, 구보), 뒤로 당기면 느려집니다. 좌우로 고삐를 당겨 돕니다. 멈춘 뒤 내립니다'
      : '🐴 말에 올랐습니다. W로 한 단계 빨라지고(평보, 속보, 구보), S로 느려집니다. A와 D로 고삐를 당겨 돕니다. 멈춘 뒤 E로 내립니다');
  }
  return S.expose({ home, spot, herd, get me() { return me; }, mount });
}
