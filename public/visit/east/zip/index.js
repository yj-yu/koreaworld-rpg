// A zip line: pay at the board by the launch tower, be hooked on, and ride the cable from the cliff down to the park by the river.
// All of it in the world, over the real ground: nothing to steer, as on the real ride; the view and the speed are the ride.
//   Wakes within reach of the line and builds one mesh (two boards, tower, deck, the cables in stretches, the pulley). Nothing here runs
//   or is fetched anywhere else in the country. What is real and what is estimated: plan.js.
import * as R from './plan.js';
import { tower, deck, cables, pulley, GAP } from './build.js';
import { board } from '../para/build.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { sound } from '../sound.js';
import { visitor } from '../../../lib/visitor.js';

const BOARD = 0, BOARD2 = 1, TOWER = 2, DECK = 3, PULLEY = 4, SEGS = 5, NS = 20, COUNT = SEGS + NS;
const { sin, cos, PI, hypot, atan2, min, round } = Math, P = R.LINE;

export async function create(K) {
  const { G } = K, A = K.xz(...R.SITE.top), B = K.xz(...R.SITE.low), name = R.SITE.name, high = (x, z) => G().heightAt(x, z), yaw = atan2(B[0] - A[0], B[1] - A[1]), span = hypot(B[0] - A[0], B[1] - A[1]);
  // the rider's line is the left one of the two, seen down the cable
  const side = [cos(yaw) * GAP / 2, -sin(yaw) * GAP / 2], spot = {};
  let y0 = 0, line = null, ride = null, gauge = null, tick = 0, shown = 0;
  const S = createSite(K, {
    at: A, r: 90, seen: 2600,
    *build(S, T) {
      y0 = S.ground(...A); const put = (k, x, z) => { const p = S.clear(x, z, 1.4, 30); spot[k] = { x: p[0], z: p[1] }; };
      put('top', A[0] - sin(yaw) * 7 + cos(yaw) * 5, A[1] - cos(yaw) * 7 - sin(yaw) * 5); put('low', B[0] + sin(yaw) * 8 + cos(yaw) * 6, B[1] + cos(yaw) * 8 - sin(yaw) * 6); yield;
      board(T, BOARD); board(T, BOARD2); yield; tower(T, TOWER, P.tower); deck(T, DECK, P.deck); pulley(T, PULLEY, P.hang); yield;
      for (let i = 0; i < NS; i++) cables(T, SEGS + i, span / NS); yield;
      S.mesh(COUNT, A[0], y0, A[1], { reach: span + 300 }); refit(); tick = 2; S.R.hide(PULLEY);
    },
    step(S, dt) { if ((tick -= dt) <= 0) { tick = ride ? .5 : 2; refit(); } if (ride) show(dt); },
    offers(S, offer) {
      if (ride || !spot.top) return; const a = spot.top, b = spot.low;
      offer(a.x, a.z, 2.6, '🧗', '짚와이어 안내 보기', about);
      if (line) offer(a.x, a.z, 2.6, '🎫', '짚와이어 타기 ({won}원)', go, { won: R.PRICE.toLocaleString('en-US') });
      offer(b.x, b.z, 2.6, '🧗', '짚와이어 안내 보기', about);
    },
    leave() { ride = null; line = null; gauge?.remove(); gauge = null; },
  });
  const ok = () => !!line && R.running(K.hour(), K.kst().getUTCMonth() + 1, S.wet, S.wind);
  /** Recheck both strands against the current terrain, including after a tile upgrade.
   *  Keep the anchors on their beams and never add slack under a rider. */
  function refit() {
    const Rg = S.R; if (!Rg) return;
    const top = high(...A), low = high(...B);
    if (!Number.isFinite(top + low)) { line = null; Rg.hide(0, COUNT); if (ride) S.ride?.stop(); return; }
    const ax = A[0] + sin(yaw) * 1.6, az = A[1] + cos(yaw) * 1.6, bx = B[0] - sin(yaw) * 2.2, bz = B[1] - cos(yaw) * 2.2;
    line = R.fit(ax, top + P.tower + 2.45, az, bx, low + P.deck + 2.9, bz, high, ride ? line.sag : P.sag * span, P.clear, GAP / 2, ride?.t);
    for (const [k, b] of [['top', BOARD], ['low', BOARD2]]) {
      const { x, z } = spot[k], y = high(x, z);
      if (Number.isFinite(y)) Rg.put(b, x - A[0], y - y0, z - A[1], yaw + (b === BOARD ? PI : 0));
      else Rg.hide(b);
    }
    Rg.put(TOWER, 0, top - y0, 0, yaw); Rg.put(DECK, B[0] - A[0], low - y0, B[1] - A[1], yaw);
    if (!line) { Rg.hide(SEGS, NS); if (ride) S.ride?.stop(); return; }
    for (let i = 0; i < NS; i++) {
      const p = line.at(i / NS), q = line.at((i + 1) / NS), pitch = atan2(p[1] - q[1], line.D / NS);
      Rg.put(SEGS + i, (p[0] + q[0]) / 2 - A[0], (p[1] + q[1]) / 2 - y0, (p[2] + q[2]) / 2 - A[1], yaw, pitch);
      // Scale only local Z to the exact chord. Extending past each end can put steel through the deck.
      const m = Rg.mesh.skeleton.boneMatrices, k = (SEGS + i) * 16 + 8, scale = line.D / (span * cos(pitch));
      m[k] *= scale; m[k + 1] *= scale; m[k + 2] *= scale;
    }
  }
  function about() {
    K.say(ok() ? '🧗 {name}: 병방치 스카이워크 옆 절벽에서 동강생태공원까지 줄을 타고 내려갑니다. 길이 약 1.1km, 높이차 약 325m (운영사 안내). 9시~18시(겨울 17시), 비나 강풍에는 쉽니다'
      : '🧗 {name}: 지금은 운행하지 않습니다. 9시~18시(겨울 17시), 비나 강풍이 없을 때 탑니다', { name });
  }
  const moved = o => { const p = G().st.pos; return hypot(p.x - o.x, p.z - o.z) > 40; };
  function go() {
    if (ride || S.busy || !S.on || !K.onFoot()) return;
    if (!line) refit();
    if (!ok()) return about();
    const current = visitor(K);
    return S.buy(spot.top, 2.6, R.PRICE, () => {
      if (ride) return false;
      refit();
      return ok();
    }, () => { if (current() && S.on && !ride && K.onFoot()) launch(current); });
  }
  function launch(current) {
    const st = G().st, r = R.createRide(() => line); let off = false;
    const h = startRide(S, {
      sit: .4, doing: 'parachute', gear: { is: 'pulley' }, free: Infinity,
      place(dt, o) {
        if (ride !== r || !line || !current()) return false; if (r.time > 0 && moved(o)) { off = true; return false; } const was = r.time < P.wait; r.step(min(dt, .1));
        if (was && r.time >= P.wait) { sound('slosh', .4); K.say('🧗 출발! 줄을 따라 동강까지 내려갑니다'); }
        let [x, y, z] = line.at(r.t);
        if (!(y - high(x - side[0], z - side[1]) >= P.clear)) {
          refit(); if (!line) return false;
          [x, y, z] = line.at(r.t);
        }
        o.x = x - side[0]; o.y = y - P.hang; o.z = z - side[1]; o.yaw = yaw;
        if (performance.now() - (st.lastMouse || 0) > 1500) { const d = yaw + PI - st.camYaw; st.camYaw += atan2(sin(d), cos(d)) * min(1, dt * 1.6); }
        return !r.done;
      },
      leave(o) {
        if (ride !== r) return; ride = null; S.R?.hide(PULLEY); gauge?.remove(); gauge = null;
        // A newly arrived ridge may make the span impossible. Return a stranded visitor to the board
        // and undo only this ticket, never a teleport, a change of body or a normal cancellation.
        if (!line && !off && !moved(o) && current() && st.mode === 'walk') {
          const { x, z } = spot.top;
          S.P.set(x, S.ground(x, z), z); about();
          G().ensureQuests?.().then(q => { if (current()) q?.addWon?.(R.PRICE); }).catch(() => {});
          return;
        }
        if (off || !r.done) return;
        // set down on the grass beside the landing deck
        const x = B[0] + cos(yaw) * 6, z = B[1] - sin(yaw) * 6; o.x = x; o.z = z; S.P.set(x, high(x, z), z); sound('chae', .4);
        const slots = { s: round(r.time - P.wait), far: round(r.gone).toLocaleString('en-US'), v: round(r.top * 3.6) };
        K.say(S.once('ride', 60) ? '🧗 동강생태공원에 도착했습니다! {s}초 동안 {far}m, 최고 시속 {v}km' : '🧗 도착했습니다. {s}초 동안 {far}m, 최고 시속 {v}km', slots);
      },
    });
    if (!h) return; ride = r; tick = 0;
    gauge = document.createElement('div'); gauge.style.cssText = 'position:fixed;left:50%;top:max(54px,env(safe-area-inset-top));transform:translateX(-50%);z-index:20;padding:4px 12px;border-radius:999px;background:#10131cb8;color:#fff;font:600 13px Pretendard Variable,sans-serif;pointer-events:none;white-space:nowrap'; document.body.append(gauge);
    K.say('🧗 탑에 올라 도르래에 매달렸습니다. 곧 출발합니다');
  }
  function show(dt) {
    const r = ride, t = min(1, r.t + .3 / line.D), [x, y, z] = line.at(t);
    S.R.put(PULLEY, x - side[0] - A[0], y - y0, z - side[1] - A[1], yaw, atan2(-line.dy(t), line.D), 0);
    if ((shown -= dt) <= 0 && gauge) { shown = .3; gauge.textContent = K.L('시속 {v}km  남은 거리 {m}m', { v: round(r.v * 3.6), m: round(line.left(r.t)).toLocaleString('en-US') }); }
  }
  return S.expose({ spot, A, B, get line() { return line; }, get rider() { return ride; }, go });
}
