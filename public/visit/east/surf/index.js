// A surf beach: rent a board at the rack, carry it into the water, paddle out past the break, turn round, catch a wave and stand up.
// All of it in the world, on the sea in front of the real beach. The waves are pieces of one mesh that this module moves; the sea itself
// stays as the ground draws it.
//   Wakes within reach of the beach. Nothing here runs or is fetched anywhere else in the country. Real and estimated: plan.js.
import * as R from './plan.js';
import { rack, board, sitter, crest, foam, CREST } from './build.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { sound } from '../sound.js';

const RACK = 0, BOARD = 1, MATES = 2, NM = 3, WAVES = MATES + NM, NW = 6, NP = 14, LONG = 16, COUNT = WAVES + NW * NP * 2;
const { sin, cos, PI, hypot, atan2, min, max, round, abs } = Math, LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight'], GO = ['KeyW', 'ArrowUp'];

export async function create(K) {
  const { G } = K, at = K.xz(...R.SITE.at), name = R.SITE.name, down = k => k.some(c => G().keys?.has(c)), F = { x: 0, z: 0, ox: 1, oz: 0, yaw: 0, y: 0 };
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
    *build(S, T) {
      if (!frame()) return; const p = S.clear(...world(-14, 6), 2.2, 30); spot = { x: p[0], z: p[1], y: S.ground(...p) - F.y }; yield;
      rack(T, RACK); board(T, BOARD); for (let i = 0; i < NM; i++) sitter(T, MATES + i, i); yield;
      for (let w = 0; w < NW; w++) { for (let i = 0; i < NP; i++) { crest(T, WAVES + (w * NP + i) * 2, LONG); foam(T, WAVES + (w * NP + i) * 2 + 1, LONG, w * NP + i + 1); } yield; }
      S.mesh(COUNT, F.x, F.y, F.z, { reach: 460 }); S.R.put(RACK, spot.x - F.x, spot.y, spot.z - F.z, F.yaw + PI); S.R.hide(BOARD);
      const d = K.kst(); sea = R.createSea(R.swell(d.getUTCMonth() + 1, S.day.n, live()), S.day.n % 97 + 1); for (let i = 0; i < 1200; i++) sea.step(.05);
    },
    step(S, dt) { if (!sea || !S.R) return; sea.step(min(dt, .1)); show(); S.R.flush?.(); },
    offers(S, offer) {
      if (me || !spot || !sea) return; const k = K.kept, P = S.P, [u, v] = uv(P.x, P.z);
      offer(spot.x, spot.z, 3.2, '🏄', '서핑 안내 보기', about);
      if (k.rent !== S.day.n) offer(spot.x, spot.z, 3.2, '🎫', '보드와 슈트 빌리기 ({won}원)', rent, { won: R.RENT.toLocaleString('en-US') });
      else if (u > -14 && u < 6 && abs(v) < R.WIDE) offer(P.x, P.z, 3, '🌊', '보드 들고 바다로 들어가기', enter);
    },
    leave() { me = null; sea = null; spot = null; },
  });
  const live = () => { const L = G().weather?.liveData; return L?.live && L.waveM > 0 ? L.waveM : null; };
  const how = () => R.state(K.hour(), sea?.H ?? 0, S.wind);
  function about() {
    const h = { name, h: (sea?.H ?? 0).toFixed(1) }, s = how();
    K.say(s === 'on' ? '🏄 {name}: 오늘 파도 약 {h}m. 보드와 슈트를 빌려 바다로 나가세요. 파도가 부서지는 곳 바깥에서 돌아서서, 파도가 올 때 저으면 탑니다. 9시~18시'
      : s === 'flat' ? '🏄 {name}: 오늘은 파도가 약 {h}m로 잔잔합니다. 패들 연습은 할 수 있습니다. 9시~18시'
      : s === 'big' ? '🏄 {name}: 오늘 파도는 약 {h}m로 높아 보드를 빌려주지 않습니다' : '🏄 {name}: 지금은 보드를 빌려주지 않습니다. 9시~18시, 풍랑이 없을 때 엽니다', h);
  }
  async function rent() { const s = how(); if (s !== 'on' && s !== 'flat') return about(); if (!await K.pay(R.RENT)) return K.say('💸 돈이 모자랍니다'); K.kept.rent = S.day.n; K.save(); sound('chae', .3); K.say('🏄 보드와 슈트를 빌렸습니다. 물가로 가서 바다로 들어가세요'); }

  const moved = o => { const p = G().st.pos; return hypot(p.x - o.x, p.z - o.z) > 60; }, say = (text, slots, gap = 0) => { if (S.t - told < gap) return; told = S.t; K.say(text, slots); };
  function enter() {
    if (K.kept.rent !== S.day.n) return K.say('🎫 먼저 보드를 빌리세요'); const s = how(); if (s !== 'on' && s !== 'flat') return about();
    const P = S.P, [, v] = uv(P.x, P.z), m = R.createSurfer(sea, 7, max(-R.WIDE, min(R.WIDE, v)));
    const gear = { is: 'surfboard', lean: 0, down: 0 }, r = startRide(S, {
      sit: .3, doing: 'hands_lap', gear, free: Infinity,
      place(dt, o) {
        if (me !== m || !sea) return false; if (moved(o)) { m.gone = true; return false; }
        m.step(min(dt, .1), (down(LEFT) ? 1 : 0) - (down(RIGHT) ? 1 : 0), down(GO) ? 1 : 0, down(GO) || !!G().keys?.has('Space')); if (m.note) note(m);
        if (m.mode === 'out') return false;
        const [x, z] = world(m.u, m.v), y = F.y + sea.lift(m.u, m.v), want = m.mode === 'swim' ? 'tread' : m.mode === 'ride' ? (m.stand > 0 ? 'snowboard' : 'fly') : m.sp > .25 ? 'crawl' : 'hands_lap';
        if (want !== pose) { pose = want; r.act.do = want; r.act.fresh = true; } r.act.arg = want === 'snowboard' ? { lean: m.trim * .6, down: .35 * (1 - m.stand) + .15 } : want === 'fly' ? { pitch: 1.5 } : null; gear.lean = r.act.arg?.lean || 0; gear.down = r.act.arg?.down || 0;
        o.x = x; o.z = z; o.yaw = F.yaw + m.a; o.y = y + (want === 'tread' ? -1.3 : want === 'snowboard' ? .1 : want === 'hands_lap' ? -.22 : .12);
        return true;
      },
      leave(o) { if (me !== m) return; me = null; pose = ''; S.R?.hide(BOARD); if (m.gone) return; const [x, z] = world(2, m.v); o.x = x; o.z = z; S.P.set(x, G().heightAt(x, z), z); if (m.mode === 'out') K.say(m.best ? '🏄 물가로 나왔습니다. 오늘 가장 긴 파도타기 {far}m. 보드는 오늘 하루 다시 쓸 수 있습니다' : '🏄 물가로 나왔습니다. 보드는 오늘 하루 다시 쓸 수 있습니다', { far: round(m.best?.far || 0) }); },
    });
    if (!r) return; me = m; pose = ''; sound('slosh', .4);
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
    const Rg = S.R, yaw = F.yaw + PI, ox = F.ox, oz = F.oz; Rg.hide(WAVES, NW * NP * 2);
    for (const w of sea.waves) {
      const b0 = WAVES + (w.id % NW) * NP * 2;
      // each piece is rolled so that its two ends are as high as the wave is there: the crest runs on without steps
      const high = v => sea.high(w, v) * min(1, max(0, (NP * LONG / 2 - abs(v)) / 30)) * min(1, (R.FAR - w.u) / 25);
      for (let i = 0; i < NP; i++) {
        const v = (i - (NP - 1) / 2) * LONG, on = sea.broken(w, v), same = sea.broken(w, v - LONG / 2) === on && sea.broken(w, v + LONG / 2) === on, a = high(v - LONG / 2), c = high(v + LONG / 2), h = same ? (a + c) / 2 : high(v); if (h < .04) continue;
        const x = ox * w.u - oz * v, z = oz * w.u + ox * v; Rg.put(b0 + i * 2, x, h - CREST, z, yaw, 0, same ? atan2(c - a, LONG) : 0);
        if (on) Rg.put(b0 + i * 2 + 1, x - ox * .8, h * .8, z - oz * .8, yaw, 0, 0, max(.45, min(1.3, h / .7)));
      }
    }
    const line = R.breakAt(sea.H * 1.3) + 8; for (let i = 0; i < NM; i++) { const u = line + i * 4, v = -34 + i * 31; Rg.put(MATES + i, ox * u - oz * v, sea.lift(u, v) + .02, oz * u + ox * v, yaw + (i - 1) * .4); }
    // the board lies under whoever is on it, tilted as the water is there: a body that lies flat reaches forward from the feet, so the board is moved up under the chest
    if (me) { const m = me, a = F.yaw + m.a, fwd = m.mode === 'swim' ? 1.8 : pose === 'crawl' || pose === 'fly' ? .3 : 0, x = ox * m.u - oz * m.v + sin(a) * fwd, z = oz * m.u + ox * m.v + cos(a) * fwd; const slope = (sea.lift(m.u + .4, m.v) - sea.lift(m.u - .4, m.v)) / .8; Rg.put(BOARD, x, sea.lift(m.u, m.v) + .03, z, a, -Math.atan(slope * cos(m.a)), Math.atan(-slope * sin(m.a))); }
  }
  return S.expose({ F, get sea() { return sea; }, get me() { return me; }, get spot() { return spot; }, world, uv, rent, enter });
}
