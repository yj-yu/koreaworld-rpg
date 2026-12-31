// A surf beach: rent a board at the rack, carry it into the water, paddle out past the break, turn round, catch a wave and stand up.
// All of it in the world, on the sea in front of the real beach. The waves are pieces of one mesh that this module moves; the sea itself
// stays as the ground draws it.
//   Wakes within reach of the beach. Nothing here runs or is fetched anywhere else in the country. Real and estimated: plan.js.
import * as R from './plan.js';
import { rack, board, sitter, crest, foam, wake, bindWaves } from './build.js';
import { boardAhead, bodyHeight, fitBoard } from './pose.js';
import { water } from './water.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { sound } from '../sound.js';

const RACK = 0, BOARD = 1, MATES = 2, NM = 3, WAKE = MATES + NM, WAVES = WAKE + 2, NW = 7, ROWS = R.SECTIONS + 1, COUNT = WAVES + NW * ROWS * 2;
const { sin, cos, PI, hypot, atan2, min, max, round, abs } = Math, LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight'], GO = ['KeyW', 'ArrowUp'];

export async function create(K) {
  const { G } = K, at = K.xz(...R.SITE.at), name = R.SITE.name, down = k => k.some(c => G().keys?.has(c)), F = { x: 0, z: 0, ox: 1, oz: 0, yaw: 0, y: 0 };
  const deck = {}, clock = { value: 0 };
  // Use the same estimated cold-water kit as the surfers waiting along the coast. It is lent only for this ride.
  const suit = { id: 'surf', from: { x: at[0], z: at[1] }, dress(p) {
    delete p.trim; p.acc = {};
    return { gear: { outfit: { wear: ['leggings #16222b', 'track-top #164251'], shoes: 'ankle-boots #141c21' } } };
  } };
  let sea = null, me = null, spot = null, told = 0, pose = '';
  /** the place of (u, v) in the world, and (u, v) of a place */
  const world = (u, v) => [F.x + F.ox * u - F.oz * v, F.z + F.oz * u + F.ox * v], uv = (x, z) => [(x - F.x) * F.ox + (z - F.z) * F.oz, -(x - F.x) * F.oz + (z - F.z) * F.ox];
  const wet = (x, z) => G().coverAt(x, z) === 3;
  /** where the sea lies from the beach, and the waterline before it */
  function frame() {
    let sx = 0, sz = 0; for (let i = 0; i < 48; i++) { const a = i * PI / 24; for (const r of [60, 120, 200]) if (wet(at[0] + sin(a) * r, at[1] + cos(a) * r)) { sx += sin(a); sz += cos(a); } }
    const L = hypot(sx, sz); if (L < 1e-6) return false; F.ox = sx / L; F.oz = sz / L; F.yaw = atan2(F.ox, F.oz);
    let lo = -200, hi = 300; const w = u => wet(at[0] + F.ox * u, at[1] + F.oz * u); for (let u = -200; u <= 300; u += 5) if (w(u)) { hi = u; lo = u - 5; break; }
    for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (w(m)) hi = m; else lo = m; }
    F.x = at[0] + F.ox * hi; F.z = at[1] + F.oz * hi; F.y = G().heightAt(F.x + F.ox * 30, F.z + F.oz * 30); return true;
  }
  const S = createSite(K, {
    at, r: 160, seen: 900,
    // Land cover can arrive later than the roads and ground. Retry with the
    // site's regular readiness checks instead of completing without a mesh.
    ready: frame,
    *build(S, T) {
      const p = S.clear(...world(-14, 6), 2.2, 30); spot = { x: p[0], z: p[1], y: S.ground(...p) - F.y }; yield;
      rack(T, RACK); board(T, BOARD); for (let i = 0; i < NM; i++) sitter(T, MATES + i, i); yield;
      wake(T, WAKE, -1); wake(T, WAKE + 1, 1);
      for (let w = 0; w < NW; w++) {
        const start = WAVES + w * ROWS * 2;
        for (let i = 0; i < R.SECTIONS; i++) { crest(T, start + i); foam(T, start + ROWS + i, start + i); }
        yield;
      }
      S.mesh(COUNT, F.x, F.y, F.z, { reach: 460 });
      bindWaves(S.R.mesh.geometry, WAVES); water(S.THREE, S.R, clock, WAKE, WAVES, ROWS);
      S.R.put(RACK, spot.x - F.x, spot.y, spot.z - F.z, F.yaw + PI); S.R.hide(BOARD);
      refresh();
    },
    // The seat moved first. Draw the crest it just used before advancing the swell for the next frame.
    step(S, dt) {
      if (!sea || !S.R) return;
      if (S.slow && !me) refresh();
      show(); sea.step(min(dt, .1));
    },
    offers(S, offer) {
      if (me || !spot || !sea) return; const k = K.kept, P = S.P, [u, v] = uv(P.x, P.z);
      offer(spot.x, spot.z, 3.2, '🏄', '서핑 안내 보기', about);
      if (k.rent !== S.day.n) offer(spot.x, spot.z, 3.2, '🎫', '보드와 슈트 빌리기 ({won}원)', rent, { won: R.RENT.toLocaleString('en-US') });
      else if (u > -14 && u < 6 && abs(v) < R.WIDE) offer(P.x, P.z, 3, '🌊', '보드 들고 바다로 들어가기', enter);
    },
    leave() { me = null; sea = null; spot = null; },
  });
  const swell = () => {
    const live = G().weather?.liveData;
    return R.swell(S.day.m, S.day.n, live?.live ? live.waveM : null);
  };
  let day, line;
  // Keep a wave being ridden intact. The waiting surfers share one break
  // distance for the entire swell, even when the camera moves.
  function refresh() {
    const H = swell();
    if (sea && day === S.day.n && sea.H === H) return;
    day = S.day.n;
    line = R.breakAt(H * 1.3) + 8;
    sea = R.createSea(H, day % 97 + 1);
    for (let i = 0; i < 1200; i++) sea.step(.05);
  }
  const how = () => R.state(K.hour(), swell(), G().weather?.mode === 'storm');
  function about() {
    const h = { name, h: swell().toFixed(1) }, s = how();
    K.say(s === 'on' ? '🏄 {name}: 오늘 파도 약 {h}m. 보드와 슈트를 빌려 바다로 나가세요. 파도가 부서지는 곳 바깥에서 돌아서서, 파도가 올 때 저으면 탑니다. 9시~18시'
      : s === 'flat' ? '🏄 {name}: 오늘은 파도가 약 {h}m로 잔잔합니다. 패들 연습은 할 수 있습니다. 9시~18시'
      : s === 'big' ? '🏄 {name}: 오늘 파도는 약 {h}m로 높아 보드를 빌려주지 않습니다' : '🏄 {name}: 지금은 보드를 빌려주지 않습니다. 9시~18시, 풍랑이 없을 때 엽니다', h);
  }
  function rent() {
    const s = how(); if (s !== 'on' && s !== 'flat') return about();
    return S.buy(spot, 3.2, R.RENT, () => !me && ['on', 'flat'].includes(how()) && K.kept.rent !== S.day.n, () => {
      K.kept.rent = S.day.n; K.save(); sound('chae', .3); K.say('🏄 보드와 슈트를 빌렸습니다. 물가로 가서 바다로 들어가세요');
    });
  }

  const moved = o => { const p = G().st.pos; return hypot(p.x - o.x, p.z - o.z) > 60; }, say = (text, slots, gap = 0) => { if (S.t - told < gap) return; told = S.t; K.say(text, slots); };
  function enter() {
    if (K.kept.rent !== S.day.n) return K.say('🎫 먼저 보드를 빌리세요'); const s = how(); if (s !== 'on' && s !== 'flat') return about();
    const P = S.P, [u, v] = uv(P.x, P.z);
    if (me || !sea || !K.onFoot() || u <= -14 || u >= 6 || abs(v) >= R.WIDE) return;
    refresh();
    const m = R.createSurfer(sea, 7, v);
    const gear = { is: 'surfboard', lean: 0, down: 0 }, r = startRide(S, {
      sit: .3, doing: 'hands_lap', gear, free: Infinity,
      place(dt, o) {
        if (me !== m || !sea) return false;
        m.step(min(dt, .1), (down(LEFT) ? 1 : 0) - (down(RIGHT) ? 1 : 0), down(GO) ? 1 : 0, down(GO) || !!G().keys?.has('Space')); if (m.note) note(m);
        if (m.mode === 'out') return false;
        const [x, z] = world(m.u, m.v), want = m.mode === 'swim' ? 'tread' : m.mode === 'ride' ? (m.stand > 0 ? 'snowboard' : 'fly') : m.sp > .25 ? 'crawl' : 'hands_lap';
        if (want !== pose) {
          const changing = pose === 'hands_lap' && want === 'crawl' || pose === 'crawl' && want === 'hands_lap';
          pose = want; r.act.do = want; r.act.fresh = true; r.act.sit = pose === 'hands_lap' ? .3 : 0;
          r.act.arg = { poseRide: fitBoard(pose, arg => arg === r.act.arg && me === m), push: +(pose === 'crawl'), changing };
        }
        gear.lean = pose === 'snowboard' ? m.trim * .6 : 0; gear.down = pose === 'snowboard' ? .35 * (1 - m.stand) + .15 : 0;
        // Sample the water under the board's centre, along its length and across its rails.
        const c = cos(m.a), s = sin(m.a), fwd = boardAhead(pose);
        const u = m.u + fwd * c, v = m.v - fwd * s, h = sea.lift(u, v);
        const pitch = -atan2(sea.lift(u + .85 * c, v - .85 * s) - sea.lift(u - .85 * c, v + .85 * s), 1.7);
        const roll = atan2((sea.lift(u - .25 * s, v - .25 * c) - sea.lift(u + .25 * s, v + .25 * c)) * cos(pitch), .5);
        const a = r.act.arg; a.lean = gear.lean; a.down = gear.down; a.pitch = pitch; a.roll = roll;
        o.x = x; o.z = z; o.yaw = F.yaw + m.a;
        o.y = F.y + (pose === 'tread' ? sea.lift(m.u, m.v) : h) + bodyHeight(pose);
        deck.x = F.ox * u - F.oz * v; deck.z = F.oz * u + F.ox * v; deck.y = h + .03; deck.yaw = o.yaw; deck.pitch = pitch; deck.roll = roll;
        return true;
      },
      leave(o) {
        if (me !== m) return; const st = G().st; if (st.costume === suit) st.costume = null;
        me = null; pose = ''; S.R?.hide(BOARD); S.R?.hide(WAKE, 2);
        // The beach may unload on a teleport before the next seat tick. Keep the destination in that case.
        if (moved(o)) return;
        const [x, z] = world(2, m.v); o.x = x; o.z = z; S.P.set(x, G().heightAt(x, z), z);
        if (m.mode === 'out') K.say(m.best ? '🏄 물가로 나왔습니다. 오늘 가장 긴 파도타기 {far}m. 보드는 오늘 하루 다시 쓸 수 있습니다' : '🏄 물가로 나왔습니다. 보드는 오늘 하루 다시 쓸 수 있습니다', { far: round(m.best?.far || 0) });
      },
    });
    if (!r) return; me = m; pose = ''; r.act.off = true; G().st.costume ||= suit; sound('slosh', .4);
    K.say(S.touch ? '🌊 보드에 엎드렸습니다. 스틱을 앞으로 밀면 젓고, 좌우로 방향을 틉니다. 파도가 부서지는 곳 바깥까지 나간 뒤 물가 쪽으로 돌아서세요. 물가로 저어 가면 나옵니다'
      : '🌊 보드에 엎드렸습니다. W로 젓고 A와 D로 방향을 틉니다. 파도가 부서지는 곳 바깥까지 나간 뒤 물가 쪽으로 돌아서세요. 물가로 저어 가면 나옵니다');
  }
  function note(m) {
    const n = m.note, r = m.last;
    if (n === 'caught') { sound('slosh', .5); say(S.touch ? '🌊 파도를 잡았습니다! 스틱을 앞으로 밀어 일어서고, 좌우로 파도를 따라 미끄러지세요' : '🌊 파도를 잡았습니다! W로 일어서고, A와 D로 파도를 따라 미끄러지세요'); }
    else if (n === 'washed') say('🌊 부서진 파도에 밀렸습니다. 거품이 이는 곳보다 더 바깥으로 나가세요', null, 25);
    else if (n === 'slow') say('🌊 파도가 지나갔습니다. 파도가 닿기 전에 물가 쪽으로 세게 저으세요', null, 20);
    else if (n === 'early') say('🌊 아직 완만한 파도라 지나갔습니다. 조금 더 물가 쪽에서 기다리세요', null, 20);
    else if (n === 'foam') { sound('slosh', .6); say('💦 거품에 걸려 넘어졌습니다. {far}m를 탔습니다. 거품이 덮치기 전에 물가 쪽으로 보드를 돌리세요', { far: round(r.far) }); }
    else if (n === 'beach' || n === 'shoulder') {
      const slots = { far: round(r.far), s: round(r.t) }; if (r.stood > 2 && S.once('stood', 60)) return say('🏄 처음으로 일어서서 파도를 탔습니다! {s}초 동안 {far}m', slots);
      say(r.stood > 2 ? '🏄 {s}초 동안 {far}m를 서서 탔습니다' : '🏄 엎드린 채 {s}초 동안 {far}m를 탔습니다. 파도를 잡으면 바로 일어서 보세요', slots);
    }
  }
  /** the waves, the board under the player, and those who wait outside the break */
  function show() {
    const Rg = S.R, yaw = F.yaw + PI, ox = F.ox, oz = F.oz, bones = Rg.mesh.skeleton.boneMatrices;
    clock.value = sea.t; Rg.hide(WAVES, NW * ROWS * 2);
    // Each cross-section faces shore. Scale just its height, leaving every join at the same point alongshore.
    function section(b, x, z, h) {
      const j = b * 16;
      bones[j] = -oz; bones[j + 2] = ox; bones[j + 5] = h; bones[j + 8] = -ox; bones[j + 10] = -oz;
      bones[j + 12] = x; bones[j + 13] = -.025; bones[j + 14] = z; bones[j + 15] = 1;
    }
    for (const w of sea.waves) {
      const b0 = WAVES + (w.id % NW) * ROWS * 2;
      for (let i = 0; i < ROWS; i++) {
        const v = (i - R.SECTIONS / 2) * R.SPAN, h = sea.crest(w, i), x = ox * w.u - oz * v, z = oz * w.u + ox * v, b = b0 + i;
        section(b, x, z, h + .025);
        section(b + ROWS, x, z, h > .04 && sea.broken(w, v) ? h + .025 : 0);
      }
    }
    for (let i = 0; i < NM; i++) { const u = line + i * 4, v = -34 + i * 31; Rg.put(MATES + i, ox * u - oz * v, sea.lift(u, v) + .02, oz * u + ox * v, yaw + (i - 1) * .4); }
    Rg.hide(WAKE, 2);
    if (me && pose) {
      const { x, y, z, yaw, pitch, roll } = deck;
      Rg.put(BOARD, x, y, z, yaw, pitch, roll);
      if (me.mode === 'ride') for (let j = 0; j < 2; j++) {
        const k = j ? 1 : -1;
        Rg.put(WAKE + j, x, y, z, yaw, pitch, roll, 1 + .05 * sin(me.t * 19 + k) + .17 * max(0, k * me.trim));
      }
    }
  }
  return S.expose({ F, get sea() { return sea; }, get me() { return me; }, get spot() { return spot; }, world, uv, rent, enter });
}
