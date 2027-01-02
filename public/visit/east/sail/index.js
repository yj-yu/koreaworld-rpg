// A sailing school on Suyeong Bay: hire a dinghy at the board, push off from the pontoon and sail it over the real water with the wind
// of the day: the sheet in one hand, the tiller in the other. Beating, reaching, running, tacking, heeling and a capsize all come out of
// the forces on sail, board and rudder; three marks give a course to sail round.
//   Wakes within reach of the slip and builds one mesh. Nothing here runs or is fetched anywhere else in the country.
//   What is real and what is estimated: plan.js. Where the lift and drag of sail and blades come from (Apache-2.0): foil.js.
import * as R from './plan.js';
import { hull, sail, rudder, vane, pontoon, flag, mark, rigged, crewAt, boomCode } from './build.js';
import { board } from '../para/build.js';
import { createSite } from '../site.js';
import { visitor } from '../../../lib/visitor.js';
import { startRide } from '../ride.js';
import { sound } from '../sound.js';

const BOARD = 0, PIER = 1, FLAG = 2, HULL = 3, SAIL = 4, RUDDER = 5, VANE = 6, MARKS = 7, NM = 3, COUNT = MARKS + NM, LONG = 14;
const { sin, cos, PI, hypot, atan2, min, max, round, abs } = Math, LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight'], IN = ['KeyW', 'ArrowUp'], OUT = ['KeyS', 'ArrowDown'];
const POINT = ['바람 정면 (돛이 펄럭임)', '클로즈 홀드', '빔 리치', '브로드 리치', '러닝 (뒷바람)'];

export async function create(K) {
  const { G } = K, at = K.xz(...R.SITE.at), name = R.SITE.name, down = k => k.some(c => G().keys?.has(c)), wet = (x, z) => G().coverAt(x, z) === 3, F = { x: 0, z: 0, ox: 0, oz: 1, yaw: 0, y: 0 }, wind = { x: 0, z: 0, speed: 0 }, marks = [];
  const radius = 3, info = '딩기 요트 안내 보기', ticket = '딩기 요트 빌려 나가기 ({won}원)', price = { won: R.PRICE.toLocaleString('en-US') };
  let ashore = -Infinity, spot = null, me = null, gauge = null, shown = 0, told = -99, lean = 0, base = [4, 200];
  const world = (u, v) => [F.x + F.ox * u - F.oz * v, F.z + F.oz * u + F.ox * v], sea = (x, z) => G().heightAt(x, z);
  /** where the water lies from the slip, the waterline before it, and marks out on open water */
  function frame() {
    let sx = 0, sz = 0; for (let i = 0; i < 48; i++) { const a = i * PI / 24; for (const r of [80, 160, 260]) if (wet(at[0] + sin(a) * r, at[1] + cos(a) * r)) { sx += sin(a); sz += cos(a); } }
    const L = hypot(sx, sz); if (L < 1e-6) return false; F.ox = sx / L; F.oz = sz / L; F.yaw = atan2(F.ox, F.oz);
    // the waterline: out from the site until the water is more than a puddle; a site that the map calls water walks back to its shore
    const w = u => wet(at[0] + F.ox * u, at[1] + F.oz * u); let hi = 0; if (w(0)) while (hi > -300 && w(hi - 5)) hi -= 5; else while (hi < 400 && !(w(hi) && w(hi + 20))) hi += 5; let lo = hi - 5;
    for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (w(m)) hi = m; else lo = m; }
    F.x = at[0] + F.ox * hi; F.z = at[1] + F.oz * hi; F.y = sea(F.x + F.ox * 30, F.z + F.oz * 30);
    const open = (x, z) => { for (let k = 0; k < 8; k++) if (!wet(x + cos(k * PI / 4) * 35, z + sin(k * PI / 4) * 35)) return false; return wet(x, z); };
    marks.length = 0; for (const a of [-.65, 0, .65]) for (let d = 320; d >= 120; d -= 20) { const x = F.x + sin(F.yaw + a) * d, z = F.z + cos(F.yaw + a) * d; if (open(x, z)) { marks.push([x, z]); break; } }
    return true;
  }
  const S = createSite(K, {
    at, r: 120, seen: 1000, ready: frame,
    *build(S, T) {
      const p = S.clear(...world(-7, 4), 1.4, 30); spot = { x: p[0], z: p[1] }; yield;
      board(T, BOARD); pontoon(T, PIER, LONG); flag(T, FLAG); yield; hull(T, HULL); sail(T, SAIL); rudder(T, RUDDER); vane(T, VANE); yield; for (let i = 0; i < NM; i++) mark(T, MARKS + i); yield;
      S.mesh(COUNT, F.x, F.y, F.z, { reach: R.REACH + 150 }); S.R.put(BOARD, spot.x - F.x, S.ground(spot.x, spot.z) - F.y, spot.z - F.z, F.yaw + PI); S.R.put(PIER, 0, 0, 0, F.yaw);
      S.R.hide(HULL, 4); S.R.hide(MARKS, NM);
    },
    step(S, dt) {
      if (!S.R || !spot) return; if (S.slow) { const L = G().weather?.liveData, m = K.kst().getUTCMonth(); base = L?.windSpeedMs > 0 ? [+L.windSpeedMs, +L.windDirDeg || 0] : R.BREEZE[m]; }
      R.gusty(base[0], base[1], S.t, wind); const [fx, fz] = world(LONG - .6, -.9); S.R.put(FLAG, fx - F.x, 5.2, fz - F.z, atan2(wind.x, wind.z), 0, .06 * sin(S.t * 5));
      for (let i = 0; i < NM; i++) { const m = marks[i]; if (m) S.R.put(MARKS + i, m[0] - F.x, sea(m[0], m[1]) - F.y + .04 * sin(S.t * 1.3 + i), m[1] - F.z, i, .05 * sin(S.t + i), .05 * cos(S.t * .8 + i)); }
      if (me) show(dt);
    },
    offers(S, offer) {
      if (me) {
        const aboard = me;
        if (canDock(aboard)) offer(S.P.x, S.P.z, 3, '🛟', '폰툰에 대고 내리기', () => { if (canDock(aboard)) aboard.ride.stop(); });
        return;
      }
      if (ready()) choices((...args) => offer(spot.x, spot.z, radius, ...args));
    },
    leave() { me = null; gauge?.remove(); gauge = null; spot = null; },
  });
  // The same button rents, docks and rents again. Finish pushing off or
  // stepping ashore before it can reverse a single burst of taps.
  const ready = () => S.on && !me && spot && !S.settling && K.onFoot();
  const near = direct => ready() && (direct ? direct() : hypot(S.P.x - spot.x, S.P.z - spot.z) < radius);
  const speed = () => { const w = G().weather?.liveData; return w?.windSpeedMs > 0 || (w?.live && w.windSpeedMs === 0) ? +w.windSpeedMs : base[0]; };
  const how = () => R.state(K.hour(), speed(), S.wind || G().weather?.mode === 'storm');
  S.guide?.(() => ready() ? { x: spot.x, z: spot.z, r: radius, label: how() === 'on' ? K.L(ticket, price) : K.L(info) } : null);
  function canDock(r) {
    const [x, z] = world(LONG + 6, 0);
    return me === r && r.b.t >= 1 && S.ride === r.ride && G().st.mode === 'walk' && !moved(r.ride.o) && hypot(r.b.x - x, r.b.z - z) < 30 && abs(r.b.u) < 2;
  }
  const say = (text, slots, gap = 0) => { if (S.t - told < gap) return; told = S.t; K.say(text, slots); };
  S.direct?.(offer => {
    if (!ready()) return;
    const trip = G().st.activityTrip, current = visitor(K);
    choices(offer, () => trip === G().st.activityTrip && current() && S.quick());
  });
  function choices(offer, direct) {
    if (how() === 'on') offer('🎫', ticket, () => go(direct), price);
    else offer('⛵', info, () => about(direct));
  }
  function about(direct) {
    if (!near(direct)) return;
    const s = how(), slots = { name, w: speed().toFixed(1) };
    K.say(s === 'on' ? '⛵ {name}: 오늘 바람 초속 약 {w}m. 1인승 딩기를 빌려 직접 돛과 키를 잡습니다. 바람을 정면으로는 못 가니 비스듬히 올라가며 방향을 바꾸고, 주황 부표 셋을 돌아오세요. 9시~18시'
      : s === 'calm' ? '⛵ {name}: 지금은 바람이 초속 약 {w}m로 너무 약해 배를 내지 않습니다' : s === 'strong' ? '⛵ {name}: 지금은 바람이 초속 약 {w}m로 너무 세어 배를 내지 않습니다' : '⛵ {name}: 지금은 배를 내지 않습니다. 9시~18시에 엽니다', slots);
  }
  const moved = o => { const p = G().st.pos; return hypot(p.x - o.x, p.z - o.z) > 80; };
  function go(direct) {
    if (!near(direct)) return; if (how() !== 'on') return about(direct);
    const current = visitor(K), valid = () => current() && near(direct) && how() === 'on';
    return S.board(spot, radius, R.PRICE, valid, () => { if (valid()) launch(); });
  }
  function launch() {
    // pushed off from the head of the pontoon, the bow to where the water is open furthest, but never closer to the wind than a boat can sail
    const [x0, z0] = world(LONG + 6, 0), from = atan2(-wind.x, -wind.z); let y0 = F.yaw, most = -1;
    for (let i = 0; i < 24; i++) { const y = i * PI / 12; if (cos(y - from) > .55) continue; let d = 0; while (d < 300 && wet(x0 + sin(y) * (d + 10), z0 + cos(y) * (d + 10))) d += 10; d += 20 * cos(y - F.yaw); if (d > most) { most = d; y0 = y; } }
    const b = R.createBoat(x0, z0, y0), r = { b, ride: null, gone: false, course: marks.length > 1 ? R.createCourse(marks) : null }; lean = 0;
    const seen = { is: 'dinghy', lean: 0, down: boomCode(0) }, seat = {};
    r.ride = startRide(S, {
      sit: .3, doing: 'hands_lap', gear: seen, free: Infinity,
      place(dt, o) {
        if (me !== r) return false; if (r.ride && moved(o)) { r.gone = true; return false; }
        for (let left = min(dt, .1); left > 1e-4; left -= .02) b.step(min(.02, left), wind, (down(LEFT) ? 1 : 0) - (down(RIGHT) ? 1 : 0), (down(IN) ? 1 : 0) - (down(OUT) ? 1 : 0), wet);
        if (b.note === 'capsize') { sound('slosh', .7); say('💦 바람에 넘어갔습니다! 배를 일으켜 세우는 중입니다. 바람이 세면 돛을 풀어 주세요'); } else if (b.note === 'up') say('⛵ 배를 다시 세웠습니다');
        else if (b.note === 'aground') say('⛵ 얕은 곳에 닿았습니다. 키를 돌려 물 쪽으로 나가세요', null, 6); else if (b.note === 'irons') say('⛵ 바람을 정면으로 받아 멈췄습니다. 키를 한쪽으로 밀어 뱃머리를 돌리고 돛을 당기세요', null, 12);
        const [hx, hz] = world(LONG + 6, 0); if (hypot(b.x - hx, b.z - hz) > R.REACH) { b.x = hx; b.z = hz; b.u = b.v = b.r = 0; say('🛟 너무 멀리 나가 안전 보트가 폰툰 앞으로 끌고 왔습니다'); }
        const n = r.course?.step(min(dt, .1), b.x, b.z); if (n === 'mark') { sound('chae', .3); say('⛵ 부표를 돌았습니다. 다음 부표로 가세요'); } else if (n === 'lap') { sound('chae', .4); K.say(S.once('lap', 80) ? '🏁 처음으로 부표 셋을 모두 돌았습니다! {s}초' : '🏁 부표 셋을 모두 돌았습니다. {s}초 (가장 빠른 기록 {best}초)', { s: round(r.course.last), best: round(r.course.best) }); }
        // the crew sits out on the side the wind comes over, a little aft of the middle
        lean += ((b.down > 0 ? 0 : b.awa >= 0 ? 1 : -1) - lean) * min(1, dt * 3); crewAt(b.yaw, b.heel, lean, b.down > 0, seat);
        o.x = b.x + seat.x; o.z = b.z + seat.z; o.y = sea(b.x, b.z) + seat.y; o.yaw = b.yaw; seen.lean = b.heel; seen.down = boomCode(b.boom);
        return true;
      },
      leave(o, interrupted) {
        if (me !== r) return; me = null; gauge?.remove(); gauge = null; S.R?.hide(HULL, 4); if (interrupted || r.gone || moved(o)) return;
        ashore = S.t;
        // The floating pier is visual only. Step ashore on the dry end, never into unwalkable water.
        const [px, pz] = S.clear(...world(-2, 0), .45, 8);
        const { x, z } = S.free(px, pz) ? { x: px, z: pz } : spot;
        o.x = x; o.z = z; S.P.set(x, S.ground(x, z), z); sound('slosh', .3);
        K.say('⛵ 폰툰에 배를 댔습니다. {far}m를 달렸고 가장 빠를 때 {kn}노트였습니다', { far: round(b.far).toLocaleString('en-US'), kn: (b.top * 1.944).toFixed(1) });
      },
    });
    if (!r.ride) return; me = r; shown = 0; sound('slosh', .4);
    gauge = document.createElement('div'); gauge.style.cssText = 'position:fixed;left:50%;top:max(54px,env(safe-area-inset-top));transform:translateX(-50%);z-index:20;padding:4px 12px;border-radius:999px;background:#10131cb8;color:#fff;font:600 13px Pretendard Variable,sans-serif;pointer-events:none;white-space:nowrap'; document.body.append(gauge);
    K.say(S.touch ? '⛵ 배를 밀고 나왔습니다. 스틱 좌우로 키를 잡고, 앞으로 밀면 돛을 당기고 뒤로 당기면 풉니다. 깃발과 돛대 끝 풍향계가 바람 방향입니다. 돌아와 폰툰 앞에서 내립니다'
      : '⛵ 배를 밀고 나왔습니다. A와 D로 키를 잡고, W로 돛을 당기고 S로 풉니다. 깃발과 돛대 끝 풍향계가 바람 방향입니다. 돌아와 폰툰 앞에서 E로 내립니다');
  }
  /** the boat as the forces have it now: the hull heels, the boom lies to leeward, the tiller answers, the vane points into the wind over the deck */
  function show(dt) {
    const Rg = S.R, b = me.b, y = sea(b.x, b.z) - F.y + .03 * sin(S.t * 1.7), flap = b.alpha < 3 ? .12 * sin(S.t * 17) : 0;
    rigged(Rg, HULL, b.x - F.x, y, b.z - F.z, b.yaw, b.u, b.heel, b.boom, b.helm, b.awa, flap);
    if ((shown -= dt) <= 0 && gauge) { shown = .3; const p = K.L(POINT[R.point(b.twa)]); gauge.textContent = K.L('{kn}노트, 바람 초속 {w}m', { kn: (max(0, b.u) * 1.944).toFixed(1), w: wind.speed.toFixed(1) }) + '  ' + p; }
  }
  return S.expose({ F, spot: () => spot, marks, air: wind, get settling() { return S.t - ashore < 1; }, get me() { return me; }, go });
}
