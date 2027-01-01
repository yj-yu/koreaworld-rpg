// Danggol below Taebaeksan: snow figures lit in the evening, a block of snow for the hands, a sled run that really goes downhill.
import * as R from './plan.js';
import { visitor } from '../../../lib/visitor.js';
import { FIGURES, block, sledRun, sled } from './build.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { createCrowd, rows, settle } from '../crowd.js';
import { dateOf } from '../when.js';
import { sound, heard } from '../sound.js';
import { solidsOf } from '../../../traffic-ext/moving-solids.js';

const NAMES = Object.keys(FIGURES), RUN = NAMES.length, SIGN = RUN + 1, FIG = SIGN + 1, PIECE = FIG + 1, SLED = PIECE + R.PIECES.length, CROWD = SLED + 3, { sin, cos, PI } = Math;
export function create(K) {
  const { G } = K, at = K.xz(R.LAT, R.LON), feel = { cheer: 0, hop: 0, clap: 0, film: 0 }, spot = {}, others = [{ off: -1.9, wait: 2, r: null }, { off: 1.9, wait: 7, r: null }];
  let y0 = 0, season = false, contest = false, hill = null, mine = null, B = null, run = null, squeal = 0; const S = createSite(K, {
    choice: '눈축제 체험 선택',
    at, r: 70, seen: 320, phase: S => (R.inSeason(S.day) ? 2 : R.inContest(S.day) ? 1 : 0),
    *build(S, T) {
      season = R.inSeason(S.day); contest = R.inContest(S.day); y0 = S.ground(...at); const put = (k, x, z, r) => { const q = S.clear(at[0] + x, at[1] + z, r, 60); return spot[k] = { x: q[0], z: q[1], y: S.ground(...q) - y0 }; }, taken = [];
      const far = (x, z, r) => taken.every(([a, b, q]) => Math.hypot(a - x, b - z) > q + r), free = S.free; S.free = (x, z) => free(x, z) && far(x, z, .5);
      put('board', 14, 12, 1.4); taken.push([spot.board.x, spot.board.z, 1.5]);
      if (season || contest) { NAMES.forEach((n, i) => { put(n, -16 + i * 11, -6 + (i & 1) * 9, 4.2); taken.push([spot[n].x, spot[n].z, 4.6]); }); put('block', 4, 13, 2); taken.push([spot.block.x, spot.block.z, 2.2]); }
      S.free = free; yield;
      sign(T, SIGN); if (!season && !contest) { S.crowd = createCrowd(T, CROWD, [], [0, 0, 0]); S.mesh(CROWD, at[0], y0, at[1], { reach: 30 }); S.R.put(SIGN, spot.board.x - at[0], spot.board.y, spot.board.z - at[1]); return; }
      T.lit = .26; for (const [i, n] of NAMES.entries()) { FIGURES[n](T, i); yield; } T.lit = 0; block(T, FIG, PIECE); yield; if (season) sledRun(T, RUN); for (let i = 0; i < 3; i++) sled(T, SLED + i, [0xe0452f, 0x2f7fd0, 0xf0b52a][i]); yield;
      // the run looks for the longest free lane there is round the ground
      if (season) { const L = R.RUN, len = L.top + L.long + L.out; let best = null; for (let k = 0; k < 160; k++) { const a = (k % 16) / 16 * 2 * PI, d = 12 + (k / 16 | 0) * 6, b = k * 2.4, x = at[0] + cos(b) * d, z = at[1] + sin(b) * d; let ok = 0, low = 1e9, high = -1e9; for (let s = 0; s <= len; s += 3) for (const w of [-4, 0, 4]) { const px = x + sin(a) * s + cos(a) * w, pz = z + cos(a) * s - sin(a) * w; if (free(px, pz) && far(px, pz, 1)) ok++; const h = S.ground(px, pz); low = Math.min(low, h); high = Math.max(high, h); } const score = ok - (high - low) * 2; if (!best || score > best.score) best = { score, x, z, a, y: S.ground(x + sin(a) * (L.top + L.long), z + cos(a) * (L.top + L.long)) - y0 }; if (k % 8 === 7) yield; } run = best; }
      const L = NAMES.flatMap((n, i) => rows(7, [spot[n].x + sin(i * 1.7) * 5.6, spot[n].z + cos(i * 1.7) * 5.6], i * 1.7 + PI, { wide: 6 })); S.crowd = createCrowd(T, CROWD, settle(L, S.free, S.ground, y0, 6), [at[0], y0, at[1]], { seed: 29, lit: .1 }); yield;
      S.mesh(CROWD + S.crowd.bones, at[0], y0, at[1], { reach: 80 }); S.R.put(SIGN, spot.board.x - at[0], spot.board.y, spot.board.z - at[1]); NAMES.forEach((n, i) => { const q = spot[n]; S.R.put(i, q.x - at[0], q.y, q.z - at[1], i * 1.7 + PI / 2, 0, 0, contest ? .8 : 1); S.block(q.x, q.z, 2, 1.6, i * 1.7, y0 + q.y + 3); });
      const q = spot.block; B = R.createBlock(K.kept.block === S.day.n ? R.PIECES.length : 0); S.R.put(FIG, q.x - at[0], q.y, q.z - at[1]); S.block(q.x, q.z, .62, .62, 0, y0 + q.y + 1.7);
      if (run) { S.R.put(RUN, run.x - at[0], run.y, run.z - at[1], run.a); const reg = solidsOf(), w = R.RUN.wide / 2, H = R.heightAt(0), parts = [{ low: -1, top: H, pts: [[-w, 0], [w, 0], [w, R.RUN.top], [-w, R.RUN.top]] }, { low: -1, top: H, pts: [[-w - 2.1, -.4], [-w, -.4], [-w, 1.2], [-w - 2.1, 1.2]] }, { low: -1, top: H, rise: [1.2, H, 7.6, 0], pts: [[-w - 2.1, 1.2], [-w - .3, 1.2], [-w - .3, 7.6], [-w - 2.1, 7.6]] }]; for (let i = 0; i < 14; i++) { const a = R.RUN.top + R.RUN.long * i / 14, b = a + R.RUN.long / 14; parts.push({ low: -1, top: R.heightAt(a), rise: [a, R.heightAt(a), b, R.heightAt(b)], pts: [[-w, a], [w, a], [w, b], [-w, b]] }); } if (reg) { hill = reg.add(parts); reg.move(hill, run.x, y0 + run.y, run.z, sin(run.a), cos(run.a)); } }
    },
    step(S, dt) {
      if (!season && !contest) return; const day = S.day, open = R.isOpen(day) || contest && day.h > 9 && day.h < 18, lit = R.isLit(day); if (!lit) S.night.value = 0; feel.cheer = Math.max(0, feel.cheer - dt * .7); feel.film = lit ? .3 : .12; S.crowd.step(S.R, dt, open ? .9 : lit ? .6 : 0, feel);
      B.step(dt); const q = spot.block; R.PIECES.forEach(([x, y, z], i) => { const gone = R.ORDER.indexOf(i) < B.done; if (gone) S.R.hide(PIECE + i); else S.R.put(PIECE + i, q.x - at[0] + x * R.PIECE, q.y + .2 + (y + .5) * R.PIECE, q.z - at[1] + z * R.PIECE); });
      others.forEach((o, i) => { if (!run || !open) { o.r = null; return S.R.hide(SLED + 1 + i); } if (!o.r) { if ((o.wait -= dt) < 0) { o.r = R.createSled(.4 + i * .3); } else return S.R.hide(SLED + 1 + i); } if (!o.r.step(dt)) { o.r = null; o.wait = 4 + i * 3; return; } place(SLED + 1 + i, o.r.s, o.off); });
      if (mine) place(SLED, mine.s, 0); else S.R.hide(SLED); if ((squeal -= dt) < 0 && open) { squeal = 7; sound('cheer', heard(S.P, ...at, 40) * .3); }
    },
    offers(S, offer) {
      if (S.ride) return;
      if (building()) offer(spot.block.x, spot.block.z, 2.1, '⛏️', '눈덩이 깎기', action(false, false));
      if (run && above()) {
        const [x, z] = lane(1.2, 0);
        if (R.isOpen(S.day)) offer(x, z, 3.4, '🛷', '눈썰매 타기', action(false, true));
        else offer(x, z, 3.4, '⛄', '눈축제 안내 보기', hours);
      }
      offer(spot.board.x, spot.board.z, 2.2, '⛄', '눈축제 안내 보기', info);
    },
    leave() { if (hill) solidsOf()?.remove(hill); hill = null; mine = null; run = null; B = null; },
  });
  const lane = (s, off) => [run.x + sin(run.a) * s + cos(run.a) * off, run.z + cos(run.a) * s - sin(run.a) * off];
  const hours = () => K.say('🛷 눈썰매는 축제 기간 오전 10시부터 오후 5시까지 탑니다');
  const info = () => season && !R.isOpen(S.day) ? hours() : about();
  const building = () => B && B.done < B.all && (R.isOpen(S.day) || R.inContest(S.day) && S.day.h > 9 && S.day.h < 18);
  const above = () => Math.abs(S.P.y - y0 - run.y - R.RUN.high) < 1.2;
  const near = (x, z, r) => Math.hypot(S.P.x - x, S.P.z - z) < r;
  const byBlock = () => near(spot.block.x, spot.block.z, 2.1);
  S.direct?.(offer => {
    // Do not make someone who opted to carve choose again for every stroke.
    if (building() && byBlock()) return offer('⛏️', '눈덩이 깎기', action(true, false));
    if (run && R.isOpen(S.day)) offer('🛷', '눈썰매 타기', action(true, true));
    if (building()) offer('⛏️', '눈덩이 깎기', action(true, false));
    if (!season || !R.isOpen(S.day)) offer('⛄', '눈축제 안내 보기', info);
  });
  S.guide?.(() => {
    if (building() && (byBlock() || !run)) return { ...spot.block, r: 2.1, label: K.L('눈덩이 깎기') };
    if (run && R.isOpen(S.day)) {
      const [x, z] = lane(1.2, 0);
      return { x, z, r: 3.4, label: K.L('눈썰매 타기') };
    }
    return { ...spot.board, r: 2.2, label: K.L('눈축제 안내 보기') };
  });
  function action(quick, sled) {
    const current = visitor(K), trip = G().st.activityTrip, day = S.day.n, strut = run, block = B;
    return () => {
      if (!current() || !S.on || S.ride || !K.onFoot() || day !== S.day.n || strut !== run || block !== B) return;
      if (quick && (trip !== G().st.activityTrip || !S.quick())) return;
      if (sled) {
        if (!run || !R.isOpen(S.day)) return info();
        const [x, z] = lane(1.2, 0);
        if (!quick && (!above() || !near(x, z, 3.4))) return;
        for (let s = 0; s <= R.RUN.top + R.RUN.long + R.RUN.out; s += 3) {
          if (!S.free(...lane(s, 0))) return K.say('🛷 지금은 눈썰매 길이 막혀 있습니다');
        }
        return slide(current);
      }
      if (!building()) return info();
      if (!byBlock()) {
        if (!quick) return;
        const b = spot.block;
        const point = [[0, 1.5], [1.5, 0], [-1.5, 0], [0, -1.5]].find(([dx, dz]) => S.free(b.x + dx, b.z + dz));
        if (!point) return info();
        const [dx, dz] = point;
        S.P.set(b.x + dx, S.ground(b.x + dx, b.z + dz), b.z + dz);
        G().st.yaw = Math.atan2(-dx, -dz);
      }
      carve();
    };
  }
  function place(b, s, off) { const [x, z] = lane(s, off), k = Math.atan2(R.heightAt(s - .4) - R.heightAt(s + .4), .8); S.R.put(b, x - at[0], run.y + R.heightAt(s), z - at[1], run.a, k); }
  function sign(T, b) { T.box(b, 0x6d5238, -.7, .7, 0, .08, 1.4, .08).box(b, 0x6d5238, .7, .7, 0, .08, 1.4, .08).box(b, 0x2d5f8f, 0, 1.35, 0, 1.6, .8, .06).box(b, 0xf4f8fb, 0, 1.35, .035, 1.4, .6, .01); }
  function carve() {
    const r = B.stroke(); if (!r) return; G().hands?.react?.('knock', { seconds: .3 }); sound(r === 'chip' ? 'chae' : 'slosh', .4); if (B.done === 1) K.say('⛏️ 서두르면 눈이 부스러집니다. 한 번씩 힘을 주어 깎으세요');
    if (r === 'done') { K.kept.block = S.day.n; feel.cheer = 1; sound('cheer', .5); K.say(S.once('carve', 40) ? '🐇 눈덩이 속에서 토끼가 나왔습니다! 깨끗한 손질 {n}번' : '🐇 오늘의 눈 토끼를 다 깎았습니다', { n: B.clean }); }
  }
  function slide(current) {
    mine = R.createSled(1); const me = mine; if (!startRide(S, { sit: .16, gear: { is: 'sled' }, free: 99, place(dt, o) { const go = me.step(dt), [x, z] = lane(me.s, 0); o.x = x; o.z = z; o.y = y0 + run.y + R.heightAt(me.s) + .06; o.yaw = run.a; return go; }, leave() { mine = null; if (!me.over || !current()) return; const v = Math.round(me.top * 3.6), k = K.kept; k.fast = Math.max(k.fast || 0, v); K.say(S.once('sled', 25) ? '🛷 눈바람을 가르며 내려왔습니다! 가장 빠를 때 시속 {v}km' : '🛷 시속 {v}km, 한 번 더 탈까요?', { v }); } })) { mine = null; return; } sound('cheer', .4);
  }
  function about() { const a = dateOf(R.nextFirst(S.day)), b = dateOf(a.n + 10); K.say(contest ? '⛄ 대학생 눈조각 경연대회가 한창입니다. 눈축제는 {m}월 {d}일부터입니다' : '⛄ 태백산 눈축제 {y}년 {m}월 {d}일~{n}월 {e}일. 눈조각은 밤 10시까지 불을 밝힙니다', { y: a.y, m: a.m, d: a.d, n: b.m, e: b.d }); }
  return S.expose({ spot, get run() { return run; }, get cube() { return B; } });
}
