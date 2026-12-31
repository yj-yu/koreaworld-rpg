// The frozen Hwacheoncheon in January: buy a ticket, sit down at a hole, clear it, let the lure down, lift it in an even rhythm and strike.
import { hasDay, rememberDay } from '../../day-sale.js';
import * as R from './plan.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { createCrowd } from '../crowd.js';
import { dateOf } from '../when.js';
import { visitor } from '../../../lib/visitor.js';
import { sound, heard } from '../sound.js';
import { solidsOf } from '../../../traffic-ext/moving-solids.js';

const FIELD = 0, ROD = 1, LINE = 2, FISH = 3, BUOY = 4, CHAIR = 5, CROWD = 6, { sin, cos, PI, hypot } = Math;

// The regular rod gesture equips a full-length casting rod. The festival
// already draws the ice rod, so aim an empty hand at its real handle.
// Seat height and joint targets are expressed in the current rig's units.
const STOOL = .18, SEAT_BACK = .90;
function holdRod(o) {
  if (!o.seat) return;
  const scale = o.seat.height / STOOL, angle = Math.atan2(.08, .12) - o.arg.pitch;
  const weight = o.w;
  o.w = 1;
  o.spine(.06);
  o.head(.38);
  for (const side of ['L', 'R']) {
    const k = side === 'L' ? 1 : -1;
    o.foot(side, [k * .18 * o.scale, o.floor + .067 * o.scale, .54 * o.leg], [Math.SQRT1_2, 0, 0, Math.SQRT1_2], 1, [k * .48, .8, 1], true);
  }
  o.hand('L', { at: 'knee', level: true, off: [-.025, .02, -.025], palm: [-.1, -1, 0], fingers: [-.35, -.1, 1], pole: [.45, -1, .1], hand: 'rest' });
  o.hand('R', { point: [0, o.arg.height * scale, (SEAT_BACK - .5) * scale], palm: [0, cos(angle), -sin(angle)], fingers: [-1, 0, 0], pole: [.9, -.5, -.1], hand: 'shaft', via: 'grip' });
  o.w = weight;
}

export function create(K) {
  const paidToday = () => hasDay(K.kept, 'ticket', S.day.n);
  const { G } = K, F = { ...R.FIELD }, at = [F.x, F.z], g = { x: 0, z: 0 }, X = u => F.x + u, Z = v => F.z + v, feel = { cheer: 0, hop: 0, clap: 0, film: 0 };
  let y0 = 0, ice = null, hole = null, seat = null, flop = 0, season = false, near = 0;
  // Only the arriving player gets a practice hole. It does not open
  // the festival, freeze the river, sell a ticket or advance its records.
  const festival = S => R.inSeason(S.day);
  const selected = () => {
    const trip = G().st.activityTrip;
    return trip?.id === K.place.id && trip.close();
  };
  const live = () => season && R.isOpen(S.day) && !['rain', 'storm'].includes(G().weather?.mode);
  const booth = () => ({ x: X(g.x + 1.4), z: Z(g.z) });
  let practice = null;
  const S = createSite(K, {
    at, r: 90, seen: 420,
    phase(S) {
      if (!festival(S)) return selected() ? 'practice' : 'off';
      // A walker can load the booth before the river tile. Retry the field
      // on app arrival, never on a timer. Keep a valid festival in place.
      if (S.on && !season && !!practice !== selected()) return 'refresh';
      return 'festival';
    },
    *build(S, T) {
      const lay = R.layField((x, z) => G().coverAt(x, z) === 3); season = !!lay && R.inSeason(S.day); yield; if (lay) Object.assign(F, lay);
      // the ticket booth stands on the bank, a tongue of ice leads from there to the field
      y0 = S.water(F.x, F.z); [g.x, g.z] = S.clear(X(lay ? -F.bank - 5 : 0), F.z, 1.6, 60); g.x -= F.x; g.z -= F.z; const gy = S.ground(X(g.x), Z(g.z)) - y0, long = lay ? F.bank + 3 - F.hw : 0; yield;
      T.box(FIELD, 0x2d5f8f, g.x, gy + 1.0, g.z, 1.6, 2.0, 1.4).box(FIELD, 0xf2f4f6, g.x, gy + 2.1, g.z, 2.2, .1, 2.0).box(FIELD, 0xbfe2f2, g.x + .81, gy + 1.35, g.z, .02, .7, 1.0).box(FIELD, 0xffffff, g.x + .82, gy + 1.85, g.z, .03, .26, 1.2); yield;
      practice = null;
      if (!season && !selected()) { S.crowd = createCrowd(T, CROWD, [], [0, 0, 0]); S.mesh(CROWD, F.x, y0, F.z, { reach: 45 }); S.R.put(FIELD, 0, 0, 0); return; }
      if (!season) {
        // A single contained practice platform. No public ice colliders
        // or spectators outside the real festival dates.
        const [x, z] = lay ? [0, 0] : [g.x + 2.6, g.z];
        const h = lay ? F.top : S.ground(X(x), Z(z)) - y0 + F.top;
        practice = { hole: [x, z], top: h };
        T.box(FIELD, 0x70543d, x, h - .13, z, 3.4, .24, 3.4)
          .box(FIELD, 0xe3f4fa, x, h - .05, z, 3.1, .1, 3.1);
        T.skin(FIELD, [[x, h + .02, z, .19, .19, 0xffffff], [x, h + .03, z, .1, .1, 0x16323c], [x, h + .03, z, .002]], 8);
      } else {
        T.box(FIELD, 0xd9e8ee, 0, F.top - .2, 0, F.hw * 2, .4, F.hd * 2); if (long > 0) T.box(FIELD, 0xeaf2f5, -F.hw - long / 2, F.top - .21, 0, long, .4, 7); for (let i = 0; i < 16; i++) T.box(FIELD, i & 1 ? 0xeaf2f5 : 0xc6dbe4, F.hw * 1.7 * (((i * .618) % 1) - .5), F.top + .002, F.hd * 1.8 * (((i * .381) % 1) - .5), 5 + i % 4 * 2, .006, 3 + i % 3 * 2, { ry: i }); yield;
        for (const [x, z] of R.HOLES) T.skin(FIELD, [[x, F.top + .02, z, .19, .19, 0xf6fafc], [x, F.top + .03, z, .1, .1, 0xf6fafc], [x, F.top + .012, z, .098, .098, 0x16323c], [x, F.top + .012, z, .002]], 7); yield;
        for (let i = 0; i < 18; i++) for (const s of [-1, 1]) { const x = -F.hw + (i + .5) / 18 * F.hw * 2; T.box(FIELD, 0xe8792a, x, F.top + .45, s * (F.hd - .6), .05, .9, .05); if (i < 17) T.box(FIELD, 0xe8792a, x + F.hw / 18, F.top + .8, s * (F.hd - .6), F.hw / 9, .03, .02); }
        // strings of lamps for the night, with little paper fish
        T.lit = 1; for (let k = 0; k < 3; k++) for (let i = 0; i < 15; i++) { const x = -F.hw + 2 + i * 3.4, z = -18 + k * 14, y = 4.2 - .5 * sin(i / 14 * PI * 3) ** 2; T.skin(FIELD, [[x, y, z - .3, .02, .02, 0xffd890], [x, y, z, .07, .14, [0xff9a5a, 0xffe08a, 0x8fd0ff][i % 3]], [x, y, z + .22, .03, .05], [x, y, z + .36, .02, .1]], 5, false); } T.lit = 0; yield;
      }
      // A folding stool travels with the angler in the same skinned mesh.
      T.box(CHAIR, 0x315256, 0, STOOL - .018, 0, .37, .036, .29)
        .box(CHAIR, 0x477477, 0, STOOL + .024, 0, .365, .05, .285);
      for (const side of [-1, 1]) {
        T.box(CHAIR, 0x1f333c, 0, .012, side * .118, .39, .024, .027);
        for (const leg of [-1, 1]) T.box(CHAIR, 0xabb8b9, side * (.154 + leg * .011), .084, 0,
          .02, .28, .02, { rx: leg * 1.04 });
      }
      T.skin(ROD, [[0, -.032, -.048, .016, .016, 0x23303d], [0, 0, 0, .014, .014, 0x2a5fa8], [0, .08, .12, .012], [0, .34, .5, .005, .005, 0xd9dde0]], 5, false).skin(LINE, [[0, 0, 0, .003, .003, 0xe8ecee], [0, -1, 0, .003]], 3, false);
      T.skin(FISH, [[0, 0, .17, .008, .012, 0x7d8a80], [0, 0, .1, .022, .034, 0x8f9a86], [0, 0, 0, .028, .044, 0xb9bfae], [0, 0, -.1, .014, .024, 0x9aa38f], [0, 0, -.17, .006, .045, 0x7d8a80]], 7, false); for (let i = 0; i < 5; i++) T.box(FISH, 0x4d5a56, .026, .004, .1 - i * .05, .008, .034, .014);
      T.skin(BUOY, [[0, 0, 0, .001, .001, 0xe03a2a], [0, .02, 0, .02, .02, 0xe03a2a], [0, .05, 0, .015, .015, 0xffffff], [0, .06, 0, .001]], 6); yield;
      // anglers sit at every other hole, looking into it
      const L = !season ? [] : R.HOLES.filter((_, i) => i % 7 !== 3 && (i * 37) % 10 < 5).map(([x, z], i) => { const a = i * 2.1; return { x: X(x + sin(a) * .62), z: Z(z + cos(a) * .62), y: y0 + F.top, yaw: a + PI + .2 * sin(i * 3), k: (i * .618) % 1, sit: i % 5 !== 2 }; });
      S.crowd = createCrowd(T, CROWD, L, [F.x, y0, F.z], { seed: 13, lit: .12 }); yield; S.mesh(CROWD + S.crowd.bones, F.x, y0, F.z, { reach: 60 }); S.R.put(FIELD, 0, 0, 0); S.block(X(g.x), Z(g.z), .8, .7, 0, y0 + gy + 2);
      const reg = season && solidsOf(); if (reg) { ice = reg.add([{ low: -.4, top: F.top, pts: [[-F.hw, -F.hd], [F.hw, -F.hd], [F.hw, F.hd], [-F.hw, F.hd]] }, ...long > 0 ? [{ low: -.4, top: F.top, pts: [[-F.hw - long, -3.5], [-F.hw, -3.5], [-F.hw, 3.5], [-F.hw - long, 3.5]] }] : []]); reg.move(ice, F.x, y0, F.z, 0, 1); }
    },
    step(S, dt) {
      if (!season && !practice) return;
      const p = S.P, open = live(); near = heard(p, F.x, F.z, 40); feel.cheer = Math.max(0, feel.cheer - dt); S.crowd.step(S.R, dt, open ? R.isNight(S.day) ? .5 : 1 : 0, feel);
      if (!hole) return S.R.hide(ROD, CROWD - ROD);
      if (!seat.current()) { S.ride?.stop(); return; }
      checkSession();
      const e = hole.step(dt); if (e) told(e); const [hx, hz] = seat.hole, y = seat.top + .04, dive = hole.state === 'bite' ? .05 * sin(S.t * 40) : 0;
      S.R.put(CHAIR, hx - sin(seat.yaw) * SEAT_BACK, seat.top, hz - cos(seat.yaw) * SEAT_BACK, seat.yaw);
      if (hole.t < .13) return S.R.hide(ROD, CHAIR - ROD); // settle into the seat first
      // Pivot the field's short rod at the player's hand. The line starts
      // at its last ring (0, .34, .5) and stays over the same hole.
      const a = seat.yaw, pose = seat.pose;
      const pull = hole.state === 'pull' ? .8 + .2 * Math.max(0, 1 - (hole.t - hole.last) * 4) : hole.lift;
      const target = hole.state === 'bite' ? .17 : -.21 * pull;
      pose.pitch += (target - pose.pitch) * Math.min(1, dt * 14);
      pose.height = .46 - .18 * pose.pitch;
      const gy = seat.top + pose.height, sp = sin(pose.pitch), cp = cos(pose.pitch);
      S.R.put(ROD, hx - sin(a) * .5, gy, hz - cos(a) * .5, a, pose.pitch);
      const reach = .5 * cp + .34 * sp - .5, ty = gy + .34 * cp - .5 * sp;
      const drop = ty - y + Math.min(.05, hole.lure);
      S.R.put(LINE, hx + sin(a) * reach, ty, hz + cos(a) * reach, a, Math.atan2(reach, drop), 0, hypot(reach, drop));
      if (hole.state === 'wait' || hole.state === 'sink' || hole.state === 'bite') {
        S.R.put(BUOY, hx, y - .03 - Math.abs(dive) + .06 * hole.lift, hz);
      } else S.R.hide(BUOY);
      if (hole.state === 'pull' && hole.up >= R.PULL - 1 || hole.state === 'done') { flop += dt; S.R.put(FISH, hx, y + (hole.state === 'done' ? .32 : -.05), hz, seat.yaw + 1.2, -PI / 2 + .5 * sin(flop * 17), 0, hole.size / 34); } else S.R.hide(FISH);
    },
    offers(S, offer) {
      const p = S.P;
      if (S.ride) {
        const here = hole, use = () => { if (here === hole) press(); };
        if (hole.state === 'skim') return offer(p.x, p.z, 1, '🥄', '살얼음 걷어내기 ({n}번 남음)', use, { n: hole.left });
        if (hole.state === 'pull') return offer(p.x, p.z, 1, '🎣', '줄 당기기 ({n}번 남음)', use, { n: R.PULL - hole.up });
        return offer(p.x, p.z, 1, ...{ sink: ['🎣', '미끼가 내려가는 중'], wait: ['🎣', '1초마다 낚싯대 들기'],
          bite: ['❗', '지금 챔질!'], done: ['🐟', '다시 미끼 내리기'] }[hole.state], use);
      }
      if (!season && practice) return;
      if (!season) return offer(X(g.x + 1.4), Z(g.z), 2.4, '❄️', '산천어축제 안내 보기', about); const paid = paidToday();
      if (live() && !paid) offer(X(g.x + 1.4), Z(g.z), 2.4, '🎫', '얼음낚시 표 사기 {w}원', pay, { w: R.FEE.toLocaleString() }); else offer(X(g.x + 1.4), Z(g.z), 2.2, '❄️', '산천어축제 안내 보기', about);
      if (paid && live()) { const q = free(p); if (q) offer(X(q[0]), Z(q[1]), 1.6, '🎣', '얼음 구멍에 앉기', () => sitDown(q)); }
    },
    leave() { if (ice) solidsOf()?.remove(ice); ice = null; hole = seat = null; },
  });
  // A single explicit press seats the player at a free hole. In season
  // the existing day ticket is honoured, including on a second visit.
  const ticket = '얼음낚시 시작 ({w}원)', price = { w: R.FEE.toLocaleString() };
  S.direct(offer => {
    if (!season && !practice) return;
    if (!live()) offer('🎣', '얼음낚시 연습 시작 (무료)', () => start(true));
    else if (paidToday()) offer('🎣', '얼음낚시 시작', () => start(false));
    else offer('🎣', ticket, () => pay(true), price);
  });
  S.guide(() => {
    if (live() && paidToday()) {
      const q = free(S.P, Infinity);
      if (q) return { x: X(q[0]), z: Z(q[1]), r: 1.6, label: K.L('얼음 구멍에 앉기') };
    }
    return { ...booth(), r: 2.4, label: live() ? K.L(ticket, price) : K.L('산천어축제 안내 보기') };
  });
  function start(trial) {
    if (!S.quick() || trial === live() || !trial && !paidToday()) return;
    const q = practice?.hole || free(S.P, Infinity);
    if (q) sitDown(q, trial);
  }
  // A paid seat can switch to practice during play. Never turn a free
  // seat into a paid one on reopening, or grant records on yesterday's pass.
  function checkSession() {
    if (seat.trial || live() && seat.day === S.day.n && paidToday()) return;
    seat.trial = true;
    K.say('🎣 지금부터 무료 연습입니다. 축제 기록에는 남지 않아요.');
  }
  function press() {
    if (!seat?.current() || !S.ride) return;
    checkSession();
    if (hole.state === 'done') return hole.again();
    const e = hole.press();
    if (e === 'wild' && !seat.hint) {
      seat.hint = true;
      K.say('🎣 한 번 들고 1초쯤 쉬어 보세요. 찌가 떨리면 바로 챔질하세요.');
    }
    if (e) told(e);
  }
  function free(p, radius = 1.6, anglers) {
    let best = null, bd = radius;
    for (const h of R.HOLES) {
      const x = X(h[0]), z = Z(h[1]), d = hypot(x - p.x, z - p.z);
      if (d >= bd || S.crowd.F.some(f => f.on && hypot(f.x - h[0], f.z - h[1]) < .9)) continue;
      if (anglers?.some(f => hypot(f.x - x, f.z - z) < SEAT_BACK + .2)) continue;
      bd = d; best = h;
    }
    return best;
  }
  // Keep the selected hole on foot and the one hole on the practice
  // platform. Move the stool around it, always facing the same line.
  function facing(x, z, a, anglers) {
    if (!anglers?.length) return a;
    let best = a, space = -1;
    for (const turn of [0, PI / 2, -PI / 2, PI]) {
      const b = a + turn, sx = x - sin(b) * SEAT_BACK, sz = z - cos(b) * SEAT_BACK;
      let gap = Infinity;
      for (const f of anglers) gap = Math.min(gap, hypot(f.x - sx, f.z - sz));
      if (gap > 1) return b;
      if (gap > space) { best = b; space = gap; }
    }
    return best;
  }
  function sitDown(q, trial = false) {
    if (S.ride || !K.onFoot() || !trial && (!live() || !paidToday())) return;
    const top = practice?.top ?? F.top, current = visitor(K), p = S.P;
    // One snapshot at seating, including arrivals while paying. This is
    // local spacing, not a reservation or a per-frame network query.
    const online = G().online, ox = X(q[0]), oz = Z(q[1]);
    const anglers = online?.inSession && online.peers?.()?.filter(f => f.shown && !f.room && f.mode === 'w' &&
      Math.abs(f.y - y0 - top) < 1 && Math.abs(f.x - ox) < 2 * F.hw && Math.abs(f.z - oz) < 2 * F.hd);
    // At the festival choose a neighbouring hole so friends stay together.
    if (anglers?.length && !practice && S.quick()) q = free({ x: ox, z: oz }, Infinity, anglers) || q;
    const hx = X(q[0]), hz = Z(q[1]), a = facing(hx, hz, Math.atan2(hx - p.x, hz - p.z), anglers);
    const x = hx - sin(a) * SEAT_BACK, z = hz - cos(a) * SEAT_BACK;
    const bank = S.quick() ? { x: p.x, z: p.z, trip: G().st.activityTrip } : null;
    const pose = { height: .46, pitch: 0, poseRide(o) { if (S.ride?.act.arg === o.arg) holdRod(o); } };
    hole = R.createHole();
    seat = { hole: q, yaw: a, pose, top, trial, current, day: S.day.n };
    if (!startRide(S, {
      sit: STOOL, doing: 'hands_lap', arg: pose,
      place(dt, o) {
        if (!current()) return false;
        o.x = x; o.z = z; o.y = y0 + top; o.yaw = a;
      },
      leave(_, interrupted) {
        // The streamed river can move the platform and booth far from the app's arrival.
        // Return a practising angler to that bank so a second cast needs no new trip.
        if (!interrupted && bank && seat?.trial && bank.trip === G().st.activityTrip &&
            current() && Math.hypot(p.x - x, p.z - z) < 2) {
          const [bx, bz] = S.clear(bank.x, bank.z, .45, 8);
          const land = S.free(bx, bz) ? { x: bx, z: bz } : booth();
          p.set(land.x, S.ground(land.x, land.z), land.z);
        }
        hole = seat = null;
      },
    })) { hole = seat = null; return; }
    if (!K.kept.told || trial) {
      if (!trial) { K.kept.told = 1; K.save(); }
      K.say('🎣 살얼음을 걷고 미끼를 바닥까지 내린 다음, 한 박자씩 쉬며 살짝살짝 들어 주세요');
    }
  }
  function told(e) {
    if (e === 'skim' || e === 'clear') sound('slosh', .5); if (e === 'jig') sound('bubble', .25); if (e === 'pull') sound('slosh', .4); if (e === 'bite') { sound('chae', .6); sound('slosh', .5, .05); }
    if (e === 'ground') K.say('미끼가 바닥에 닿았습니다. 조금씩 들었다 놓으세요'); else if (e === 'lost') K.say('놓쳤습니다! 찌가 떨리면 바로 채세요'); else if (e === 'off') K.say('줄이 느슨해져 산천어가 빠져나갔습니다'); else if (e === 'hooked') K.say('물었습니다! 쉬지 말고 당기세요');
    else if (e === 'catch' && seat.trial) { K.fun?.(); flop = 0; sound('cheer', near * .6); K.say('🐟 연습에서 {n}cm 산천어를 낚았습니다!', { n: hole.size }); }
    else if (e === 'catch') { const k = K.kept; flop = 0; feel.cheer = 1; sound('cheer', near * .6); k.fish = (k.fish || 0) + 1; k.best = Math.max(k.best || 0, hole.size); K.say(S.once('fish', 45) ? '🐟 {n}cm 산천어를 낚았습니다! 옆자리에서 박수가 나옵니다' : '🐟 {n}cm 산천어! 지금까지 {m}마리, 가장 큰 것은 {b}cm', { n: hole.size, m: k.fish, b: k.best }); }
  }
  function pay(direct = false) {
    const quick = direct === true;
    return S.buy(booth(), 2.4, R.FEE, () => live() && !paidToday() &&
      (!quick || S.quick() && !!free(S.P, Infinity)), () => {
      const k = K.kept; rememberDay(k, 'ticket', S.day.n); k.voucher = (k.voucher || 0) + R.BACK;
      K.save(); globalThis.__koopSfx?.cue?.('card_pay', .4);
      K.say('🎫 표를 샀습니다. {w}원은 화천에서 쓰는 상품권으로 돌려받았습니다', { w: R.BACK.toLocaleString() });
      if (quick) start(false);
    });
  }
  function about() { const a = dateOf(R.nextFirst(S.day)), b = dateOf(a.n + 22); K.say('❄️ 얼음나라화천 산천어축제 {y}년 1월 {a}일~{b}일, 9시~18시, 밤낚시 21시까지. 얼음낚시 {w}원', { y: a.y, a: a.d, b: b.d, w: R.FEE.toLocaleString() }); }
  return S.expose({ field: F, gate: g, get hole() { return hole; }, freeHole: free });
}
