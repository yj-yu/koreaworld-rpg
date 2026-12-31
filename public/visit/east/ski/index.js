// Yongpyong in Pyeongchang: rent skis or a board at the base, buy a lift ticket, ride a chair up along the mapped lift and come down the
// mapped run on the real ground. Gravity, friction and the air do the rest: the hill decides how fast it gets.
//   Wakes within reach of the resort and builds one mesh (board, rack, the gear on the feet, the nearest pylons, ropes and chairs). The prepared
//   snow and the floodlights are painted onto the ground (slopes.js). Only what is near the player is placed; nothing here runs or is fetched anywhere else in the country.
//   What is real and what is estimated: plan.js.
import * as R from './plan.js';
import { board, rack, ski, pole, snowboard, pylon, rope, chair, chairFar, cabin, mast, lamps, gun, net, station, groomer, shade } from './build.js';
import { createBindings } from './bindings.js';
import { createCrowd, share } from './crowd.js';
import { BONES, SLOTS, createSkiers, figures, figureShades } from './skiers.js';
import { createSlopes } from './slopes.js';
import { createMist } from './mist.js';
import { weld } from '../../weld.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { dateOf } from '../when.js';
import { sound } from '../sound.js';
import { doorsOf, isOpen, porch, facts, desks } from './house.js';
import { serviceClock } from '../../../metro/metro-clock.js';
import { hold } from '../../../online/gear.js';
import { visitor } from '../../../lib/visitor.js';

const BOARD = 0, RACK = 1, SKI = 2, POLE = 4, DECK = 6, POST = 7, POSTS = 14, WIRE = POST + POSTS, WIRES = 28, CHAIR = WIRE + WIRES, CHAIRS = 12, CABIN = CHAIR + CHAIRS, CABINS = 6, FARS = CABIN + CABINS, FARN = 44, MAST = FARS + FARN, MASTS = 12, HEAD = MAST + MASTS, HEADS = 16, GUN = HEAD + HEADS, GUNS = 4, NET = GUN + GUNS, NETS = 14, STATION = NET + NETS, STATIONS = 3, GROOM = STATION + STATIONS, GROOMS = 2, PEOPLE = GROOM + GROOMS, PORCH = PEOPLE + SLOTS * BONES, WIDE = 46;
const { sin, cos, PI, hypot, atan2, min, max, floor, round, abs } = Math, LEFT = ['KeyA', 'ArrowLeft'], RIGHT = ['KeyD', 'ArrowRight'], GO = ['KeyW', 'ArrowUp'], STOP = ['KeyS', 'ArrowDown'], SEAT = .46;

/** the same module at another resort: list.js names it */
export const resort = id => ({ create: K => create(K, id) });

// Two resorts can lie side by side (Yongpyong and Alpensia, 1.5 km) and there is one map of snow: only the nearer one is open. The other has to be
// clearly nearer before it takes over, and never while somebody rides
let open = null; const AHEAD = 250;
const turn = S => { if (!open || open !== S && !open.ride && !open.glide && !open.lift && S.far + AHEAD < open.far) open = S; return open === S; };

export async function create(K, id = R.HOME) {
  const { G } = K, D = await fetch(new URL(`data/ski/${id}.json`, document.baseURI), { signal: K.signal }).then(r => { if (!r.ok) throw new Error('ski ' + r.status); return r.json(); });
  const { runs, lifts } = R.layout(D), at = K.xz(...(D.base || [R.LAT, R.LON])), name = D.name || '', doors = doorsOf(id, K.xz), COUNT = PORCH + doors.length, spot = {}, q = {}, w = {};
  const low = lifts.map(l => l.line.at(0, {})).sort((a, b) => hypot(a.x - at[0], a.z - at[1]) - hypot(b.x - at[0], b.z - at[1]))[0];
  // packed snow round both stations of every lift (the radius is an estimate)
  const pads = lifts.flatMap(l => [l.line.at(0, {}), l.line.at(l.line.length, {})].map((e, i) => [e.x + e.u * (i ? 6 : -6), e.z + e.v * (i ? 6 : -6), 30]));
  const high = (x, z) => G().heightAt(x, z), down = k => k.some(c => G().keys?.has(c)), gauge = l => l.gauge;
  let y0 = 0, season = false, slopes = null, crowd = null, skiers = null, side = null, was = null, mist = null; const shown = [], seats = new Map(); let glide = null, lift = null, clockL = 0, release = null, ran = 0, tick = 0, look = 0, near = null, swish = 0, onRun = true, lastRun = null, bones = null, bindings = null;
  // The lifts run by the time of day that all devices share, so that players of one channel see each other on the same chairs. mates: who of them is on which
  const shared = typeof location !== 'undefined' && /^https?:$/.test(location.protocol);
  const service = serviceClock(), mates = new Map(), time = () => service.now() / 1e3 % 86400, late = () => R.behind(clockL, time(), R.liftRound(id)); clockL = time();
  /** seconds that the lifts go on in dt. In a hurry they run ahead on this device alone; afterwards they fall back into step a little slower or faster */
  function run(dt) {
    // by the wall clock: a frame that took long is not counted in full in dt
    const t = performance.now() / 1e3; if (ran && t - ran < 20) dt = max(dt, t - ran); ran = t;
    if (lift && down(GO) && !crew(lift.l, lift.m).length) return dt * R.HURRY;
    // Offline the service clock cannot synchronize. Let the simulation advance even when local time pauses.
    if (!shared) return dt;
    const most = dt * (lift ? .1 : .3); return dt + max(-most, min(most, late()));
  }
  /** the other players on chair m of a lift */
  function crew(l, m) { const t = performance.now(), out = []; for (const [id, a] of mates) { if (t - a.t > 400) mates.delete(id); else if (a.on && a.l === l && a.m === m) out.push(a); } return out; }
  /** another player on a lift sits on the chair that is drawn here. While their lift runs faster or slower than this one they bring a chair of their own */
  function carry(o) {
    const kind = o.gear === 'chair' ? 'chair_lift' : o.gear; if (kind !== 'chair_lift' && kind !== 'gondola' || !bones) return false;
    for (const l of lifts) {
      if (l.kind !== kind || l.y0 === undefined) continue; const n = l.line.near(o.at.x, o.at.z); if (n.d > 8) continue;
      const go = clockL * l.rule.v, m = round((n.s - go) / l.rule.gap), s = m * l.rule.gap + go, off = s - n.s, t = performance.now(); if (s < 0 || s > l.line.length) continue;
      const a = mates.get(o.id) || { drift: 0, off, t }; if (t > a.t) a.drift += (min(9, abs(off - a.off) / (t - a.t) * 1e3) - a.drift) * min(1, (t - a.t) / 300);
      a.off = off; a.t = t; a.l = l; a.m = m; a.seat = o.arg.seat; a.first = o.first; a.on = a.drift < 2.2 && abs(off) < 7; mates.set(o.id, a); if (!a.on) return false; sit(l, s, a.seat, o.at); return true;
    }
    return false;
  }
  /** the feet of somebody on a seat of the chair at s metres. o.x, y, z, yaw */
  function sit(l, s, seat, o, side = R.seatAt(l.rule, seat).side) {
    const c = l.line.at(s, w), g = gauge(l) - side, e = R.seatAt(l.rule, seat); o.x = c.x + c.v * g + c.u * e.along; o.z = c.z - c.u * g + c.v * e.along; o.y = ropeY(l, s) - l.rule.hang - (l.kind === 'gondola' ? -.1 : SEAT); o.yaw = l.dir + e.turn;
  }
  const S = createSite(K, {
    choice: '장비와 리프트권 선택', keepOffer: true,
    at, r: 70, get seen() { return turn(S) ? (D.reach || 2600) + 2600 : -1; }, phase: S => (R.inSeason(S.day, id) ? 1 : 0),
    *build(S, T) {
      season = R.inSeason(S.day, id); y0 = S.ground(...at);
      // on the snow before the ski house: beside the lower station of the lift that starts nearest to it
      const face = atan2(low.u, low.v);
      const put = (k, f, side, r) => { const p = S.clear(low.x - low.u * f + low.v * side, low.z - low.v * f - low.u * side, r, 50); spot[k] = { x: p[0], z: p[1], y: S.ground(...p) - y0 }; }; put('board', 16, -9, 1.6); put('rack', 20, 6, 2.4); yield;
      for (let i = 0; i < POSTS; i++) pylon(T, POST + i, R.GAUGE); for (let i = 0; i < WIRES; i++) rope(T, WIRE + i); yield;
      for (let i = 0; i < CHAIRS; i++) chair(T, CHAIR + i, R.LIFT.chair_lift.hang); yield; const cars = lifts.some(l => l.kind === 'gondola') ? CABINS : 0; for (let i = 0; i < cars; i++) cabin(T, CABIN + i, R.LIFT.gondola.hang); for (let i = 0; i < FARN; i++) chairFar(T, FARS + i, R.LIFT.chair_lift.hang); yield;
      for (let i = 0; i < STATIONS; i++) station(T, STATION + i, R.GAUGE, R.LIFT.chair_lift.hang + .55); yield;
      if (season) { for (let i = 0; i < MASTS; i++) mast(T, MAST + i); for (let i = 0; i < HEADS; i++) lamps(T, HEAD + i); yield; for (let i = 0; i < GUNS; i++) gun(T, GUN + i); for (let i = 0; i < NETS; i++) net(T, NET + i); for (let i = 0; i < GROOMS; i++) groomer(T, GROOM + i); yield; yield* figures(T, PEOPLE); }
      // the picture draws everything up to `seen`, the shadow map the gear at hand and the plain bodies behind it (build.js, skiers.js)
      const hand = T.triangles * 3;
      board(T, BOARD); rack(T, RACK); ski(T, SKI, 0xd8362c); ski(T, SKI + 1, 0xd8362c); pole(T, POLE); pole(T, POLE + 1); snowboard(T, DECK, 0x2f6fc4); doors.forEach((d, i) => porch(T, PORCH + i)); yield;
      const seen = T.triangles * 3, hang = R.LIFT.chair_lift.hang, each = (n, b, f) => { for (let i = 0; i < n; i++) f(T, b + i, ...(f === shade.station ? [R.GAUGE, hang + .55] : f === shade.pylon ? [R.GAUGE] : [hang])); };
      each(POSTS, POST, shade.pylon); each(CHAIRS, CHAIR, shade.chair); each(cars, CABIN, shade.cabin); each(STATIONS, STATION, shade.station); if (season) { each(MASTS, MAST, shade.mast); each(GUNS, GUN, shade.gun); each(GROOMS, GROOM, shade.groomer); yield; figureShades(T, PEOPLE); } yield;
      const whole = yield* weld(K.THREE, T.finish(false)); T.finish = () => whole;
      S.mesh(COUNT, at[0], y0, at[1], { reach: 5400 }); bones = S.R.mesh.skeleton.boneMatrices;
      const m = S.R.mesh, g = m.geometry, all = T.triangles * 3; g.setDrawRange(0, seen); m.onBeforeRender = () => g.setDrawRange(0, seen); m.onBeforeShadow = () => g.setDrawRange(hand, all - hand);
      S.R.put(BOARD, spot.board.x - at[0], spot.board.y, spot.board.z - at[1], face + PI); S.R.put(RACK, spot.rack.x - at[0], spot.rack.y, spot.rack.z - at[1], face + PI);
      doors.forEach((d, i) => { d.y = S.ground(d.x + d.nx, d.z + d.nz); S.R.put(PORCH + i, d.x - at[0], d.y - y0, d.z - at[1], d.yaw); for (const s of [-2.05, 2.05]) S.block(d.x + d.nx * 1.75 + d.nz * s, d.z + d.nz * 1.75 - d.nx * s, .1, .1, d.yaw, d.y + 2.8); S.block(d.x + d.nx * .4, d.z + d.nz * .4, 1.85, .4, d.yaw, d.y + 2.8); });
      S.block(spot.rack.x, spot.rack.z, 1.7, .3, face, y0 + spot.rack.y + 2.2);
      if (!season) return;
      const front = doors.map(d => ({ x: d.x + d.nx * 3, z: d.z + d.nz * 3 })), lit = R.clearOf(R.masts(runs, lifts), front); slopes = createSlopes({ THREE: K.THREE, G }, D, pads, lit); yield* slopes.make();
      side = { lit, guns: R.clearOf(R.guns(runs), front), nets: R.clearOf(R.nets(runs), front, 11), classes: R.clearOf(R.classes(runs), front, 14) }; yield; crowd = createCrowd({ runs, lifts }); crowd.full = (l, m) => mates.size > 0 && crew(l, m).length > 0; crowd.given = a => (lift && lift.m === a.m && lift.l === a.at.l && lift.gear.seat === a.seat) || mates.size > 0 && crew(a.at.l, a.m).some(o => o.seat === a.seat); yield; const kind = R.session(S.day, id); clockL = time(); crowd.want(share(S.day, kind, R.hours(id))); if (kind) crowd.fill(performance.now() / 1e3, clockL); was = null;
      mist = createMist({ THREE: K.THREE, show: S.show });
      skiers = createSkiers({ THREE: K.THREE, S, base: PEOPLE, crowd, at, y0, high, seat });
    },
    step(S, dt) {
      const p = S.P; slopes?.step(R.lights(S.day, id)); const kind = R.session(S.day, id); release ||= hold(carry); if (S.slow) service.sync(); if (kind || lift || crowd?.riding) clockL += run(dt);
      if ((tick -= dt) <= 0) { tick = .5; place(p); }
      chairs(); gear(); if (crowd) { others(kind); if (skiers.step(performance.now() / 1e3, dt, p)) sound('slosh', .1); }
    },
    offers(S, offer) {
      const p = S.P, b = spot.board, r = spot.rack, k = K.kept, mine = k.gear?.n === S.day.n ? k.gear.k : '';
      if (glide) {
        if (!stopped()) return;
        // A zero-distance dismount used to hide boarding from the single E/tap prompt.
        if (k.pass > R.clock(S.day) && R.session(S.day, id) && !storm()) board1(offer, p);
        const me = glide;
        offer(p.x, p.z, 1.5, '🧦', me.kind === 'ski' ? '스키 벗기' : '보드 벗기', () => { if (glide === me && stopped()) S.ride?.stop(); });
        return;
      }
      if (lift) return;
      offer(b.x, b.z, 2.6, '🎿', '스키장 안내 보기', about);
      for (const d of doors) offer(d.x + d.nx, d.z + d.nz, 3.2, '🚪', '스키하우스 들어가기', () => goIn(d));
      if (!season) return;
      const desk = !doors.length;          // a resort without a known door sells and hires out at the board and the rack
      if (desk && !(k.pass > R.clock(S.day))) offer(b.x, b.z, 2.6, '🎫', '리프트권 사기 (4시간 {won}원)', () => pass(), { won: R.price(id, S.day).pass.toLocaleString('en-US') });
      if (!mine) { if (desk) offer(r.x, r.z, 2.8, '🎿', '스키 빌리기 ({won}원)', () => rent('ski'), { won: R.price(id, S.day).rent.toLocaleString('en-US') }); if (desk) offer(r.x, r.z, 2.8, '🏂', '스노보드 빌리기 ({won}원)', () => rent('board'), { won: R.price(id, S.day).rent.toLocaleString('en-US') }); }
      else {
        const rental = k.gear;
        if (desk) offer(r.x, r.z, 2.8, '↩️', '장비 반납하기', () => {
          if (!S.ride && validRental(rental) && outside(r, 2.8)()) back();
        });
        if (onSnow(p)) offer(p.x, p.z, 1.5, mine === 'ski' ? '🎿' : '🏂', mine === 'ski' ? '스키 신기' : '보드 신기', () => {
          if (!S.ride && validRental(rental) && onSnow(S.P)) wear(mine);
        });
      }
      board1(offer, p);
    },
    leave() { release?.(); release = null; mates.clear(); seats.clear(); skiers?.mesh.dispose(); slopes?.dispose(); slopes = crowd = skiers = side = mist = null; glide = bindings = lift = near = bones = null; },
  });
  /** the lower station of a lift within reach */
  const stopped = () => glide && glide.v < 1.5 && !glide.air;
  function board1(offer, p) {
    let dist = 14, next;
    for (const l of lifts) {
      const a = l.line.at(0, q), d = hypot(a.x - p.x, a.z - p.z);
      if (d < dist) { next = l; dist = d; }
    }
    if (!next) return;
    const { x, z } = next.line.at(0, q), me = glide;
    offer(x, z, 14, next.kind === 'gondola' ? '🚠' : '🚡', next.kind === 'gondola' ? '{name} 타기' : '{name} 리프트 타기', () => {
      if (me === glide && (me || K.onFoot())) ride(next);
    }, { name: next.name || '' }, me ? -3 : -2);
  }
  const validRental = gear => S.on && season && gear && gear === K.kept.gear && gear.n === S.day.n;
  const onSnow = p => season && !!slopes && (slopes.at(p.x, p.z) > .3 || runs.some(r => !r.bare && r.line.near(p.x, p.z).d < 30) || pads.some(c => hypot(c[0] - p.x, c[1] - p.z) < c[2] + 30));

  // ---- the ski house and its desks (house.js; the room itself: interact/rooms/ski.js)
  const price = () => R.price(id, S.day), use = desks(K, n => n.toLocaleString('en-US'), { price, about, pass, rent, back, mine: () => (K.kept.gear?.n === S.day.n ? K.kept.gear.k : ''), paid: () => K.kept.pass > R.clock(S.day) });
  function goIn(d) {
    if (!season) return about(); if (!isOpen(S.day.h, R.hours(id))) return K.say('🚪 스키하우스는 첫 리프트 한 시간 전에 열고 마지막 리프트 뒤에 닫습니다. 주간 {a}~{b}, 야간 {c}~{d}', R.hoursSaid(id));
    G().interact?.run?.({ kind: 'shop', sk: 'skihouse', cat: 0, icon: '🎿', name: K.L('{name} 스키하우스', { name }), x: d.x, z: d.z, nx: d.nx, nz: d.nz, ski: facts(price(), R.hoursSaid(id), R, runs, lifts), desks: use });
  }

  // An app pin can be inside the station. Look only round its lower snow pad,
  // on selection, never in the frame loop. Recheck that patch while paying.
  const storm = () => G().weather?.mode === 'storm';
  const warn = () => K.say('🎿 {name}: 강풍이 잦아들면 시작할 수 있습니다', { name });
  const snow = (x, z) => slopes?.at(x, z) > .3 && Number.isFinite(high(x, z)) && S.free(x, z);
  // Leave room for the first push, especially beside the wall of a station.
  const safe = ({ x, z, yaw }) => snow(x, z) && snow(x + sin(yaw) * 2.5, z + cos(yaw) * 2.5);
  function startPoint() {
    const { x, z, u, v } = low, dx = x - S.P.x, dz = z - S.P.z;
    if (G().streamer?.collider?.warmAt?.(x, z, 1) === false) return;
    // Try the arrival side first. Stay in boarding range where possible,
    // including stations where an actual building occupies the inner 12 m.
    const face = hypot(dx, dz) > 1 ? atan2(dx, dz) : atan2(u, v);
    for (const d of [7, 11, 13.5, 18, 22]) for (let i = 0; i < 12; i++) {
      const a = face + i * PI / 6;
      const p = { x: x - sin(a) * d, z: z - cos(a) * d, yaw: a + PI };
      if (safe(p)) return p;
    }
  }
  S.direct?.(offer => {
    if (!season || !R.session(S.day, id) || storm()) return offer('🎿', '스키장 안내 보기', () => storm() ? warn() : about());
    const current = visitor(K), trip = G().st.activityTrip, day = S.day.n, cost = price(), k = K.kept;
    const rental = k.gear, mine = rental?.n === day ? rental.k : '';
    const ready = () => current() && k === K.kept && S.quick() && trip === G().st.activityTrip &&
      S.day.n === day && (!mine || validRental(rental)) && R.session(S.day, id) && !storm();
    async function start(kind) {
      if (!ready()) return;
      const p = startPoint();
      if (!p) return K.say('🎿 {name}: 안전하게 장비를 신을 눈밭이 없어 지금은 시작할 수 없습니다', { name });
      const valid = () => ready() && safe(p);
      if (kind === 'pass') return price().pass === cost.pass && pass(valid);
      if (!mine && (price().rent !== cost.rent || !await rent(kind, valid, true))) return;
      if (valid() && k.gear?.n === day && k.gear.k === kind) wear(kind, false, p);
    }
    if (mine) offer(mine === 'ski' ? '🎿' : '🏂', mine === 'ski' ? '스키 신기' : '보드 신기', () => start(mine));
    else {
      const costShown = { won: cost.rent.toLocaleString('en-US') };
      offer('🎿', '스키 빌리기 ({won}원)', () => start('ski'), costShown);
      offer('🏂', '스노보드 빌리기 ({won}원)', () => start('board'), costShown);
    }
    if (!(k.pass > R.clock(S.day))) offer('🎫', '리프트권 사기 (4시간 {won}원)', () => start('pass'), { won: cost.pass.toLocaleString('en-US') });
  });

  // ---- money
  function about() {
    const d = S.day, k = K.kept; if (!season) { const a = dateOf(R.first(d.y, id)); return K.say('🎿 {name}: 지금은 쉬는 철입니다. 다음 시즌은 {m}월 {d}일쯤 엽니다', { name, m: a.m, d: a.d }); }
    const open = R.session(d, id), left = k.pass > R.clock(d) ? Math.ceil((k.pass - R.clock(d)) * 60) : 0;
    K.say(open ? '🎿 {name}: 슬로프 {runs}면, 리프트 {lifts}기. 주간 {a}~{b}, 야간 {c}~{d}. {pass}' : '🎿 {name}: 지금은 정설 시간입니다. 주간 {a}~{b}, 야간 {c}~{d}. {pass}', { name, ...R.hoursSaid(id), runs: new Set(runs.filter(r => r.name && !r.closed).map(r => r.trail || r.name)).size || runs.length, lifts: lifts.length, pass: left ? K.L('리프트권 {n}분 남음', { n: left }) : K.L('리프트권 없음') });
  }
  // A lift pass and either rental share one till. Do not overwrite a
  // previous purchase if its prompt was still visible when E was pressed.
  const outside = (point, radius) => () => K.onFoot() && !doors.length &&
    Math.hypot(S.P.x - point.x, S.P.z - point.z) < radius;
  async function purchase(item, at, available, issue) {
    const day = S.day.n, quoted = price()[item], current = visitor(K), book = K.kept;
    let bought = false;
    await S.act(async live => {
      const valid = () => live() && current() && K.kept === book && S.day.n === day && season && !glide && !lift &&
        at() && available() && price()[item] === quoted;
      if (!valid()) return;
      if (!await K.pay(quoted, valid)) {
        if (valid()) K.say('💸 돈이 모자랍니다');
        return;
      }
      issue();
      bought = true;
    });
    return bought;
  }
  function pass(at = outside(spot.board, 2.6)) {
    if (!R.session(S.day, id)) return K.say('🎫 지금은 리프트가 쉽니다. 주간 {a}, 야간 {c}에 다시 돕니다', R.hoursSaid(id));
    return purchase('pass', at, () => R.session(S.day, id) && !(K.kept.pass > R.clock(S.day)), () => {
      K.kept.pass = R.clock(S.day) + R.PASS_HOURS; K.save(); sound('chae', .3); K.say('🎫 리프트권을 샀습니다. 지금부터 4시간 동안 탈 수 있습니다');
    });
  }
  function rent(k, at = outside(spot.rack, 2.8), silent = false) {
    return purchase('rent', at, () => isOpen(S.day.h, R.hours(id)) && K.kept.gear?.n !== S.day.n, () => {
      K.kept.gear = { k, n: S.day.n }; K.save(); sound('chae', .3); if (!silent) K.say(k === 'ski' ? '🎿 스키와 폴을 빌렸습니다. 눈 위에서 신고, 리프트를 타고 올라가세요' : '🏂 스노보드를 빌렸습니다. 눈 위에서 신고, 리프트를 타고 올라가세요');
    });
  }
  function back() { K.kept.gear = null; K.save(); K.say('↩️ 장비를 반납했습니다'); }

  // ---- down the hill
  /** something else moved the player (a jump on the map, a taxi, a quest): the ride lets go instead of pulling them back */
  const jumped = o => { const p = G().st.pos; return hypot(p.x - o.x, p.z - o.z) > 40; };
  function wear(kind, silent, start) {
    const st = G().st, p = start || st.pos, g = R.createGlide(kind, p.x, p.z, start?.yaw ?? st.yaw, high), gear = { is: kind === 'ski' ? 'ski' : 'snowboard', lean: 0, tuck: 0, plough: 0, air: 0, down: 0 }; let falls = 0;
    const fit = createBindings(K.THREE, kind === 'board'), arg = {}, place = () => fit.place(Object.assign(arg, gear), g.pitch, G().getPerson?.()?.getObjectByName?.('seoul-quaternius-avatar')?.scale?.y);
    const suit = { id: 'snow-' + kind, from: g, dress(p) {
      delete p.trim; p.acc = {};
      return { gear: { outfit: { wear: ['cargo #1a283b', kind === 'ski' ? 'puffer #e83c26' : 'puffer #f3a138'], shoes: 'winter-boots #172135' }, over: ['helmet-ski #162031'], gloves: '#161f2a' } };
    } };
    const r = startRide(S, {
      sit: 0, doing: gear.is, arg, gear, free: Infinity,
      place(dt, o) {
        if (jumped(o)) return false;
        const px = g.x, pz = g.z; g.step(dt, (down(LEFT) ? 1 : 0) - (down(RIGHT) ? 1 : 0), down(GO) ? 1 : down(STOP) ? -1 : 0, onRun ? 0 : .3);
        const hit = g.v > .5 && G().streamer?.collider?.hits?.(w3(g.x, g.y, g.z), .35); if (hit) g.bump(px, pz);
        if ((g.falls || 0) > falls) { falls = g.falls; sound('slosh', .5); K.say(hit ? '💥 부딪혀 넘어졌습니다. 천천히 일어납니다' : '❄️ 착지가 거칠어 넘어졌습니다'); }
        o.x = g.x; o.y = g.y; o.z = g.z; o.yaw = g.yaw; gear.lean = g.lean; gear.tuck = g.tuck; gear.plough = g.plough; gear.air = g.air > 0 ? 1 : 0; gear.down = g.fell > 0 ? 1 : 0; place();
        // the view swings in behind once the hand has left it alone for a moment
        if (performance.now() - (st.lastMouse || 0) > 1500 && g.v > 2) { const d = g.yaw + PI - st.camYaw; st.camYaw += atan2(sin(d), cos(d)) * min(1, dt * 2.2); }
        if (g.spray > .45 && (swish -= dt) < 0) { swish = .5; sound('slosh', .12 + .2 * g.spray); }
        return true;
      },
      leave(o, interrupted) {
        if (bindings === fit) glide = bindings = null;
        if (st.costume === suit) st.costume = null;
        if (!interrupted && (!silent || g.far > 30)) told(g);
      },
    });
    if (!r) return;
    if (start) { st.pos.set(g.x, g.y, g.z); st.yaw = g.yaw; Object.assign(r.o, start, { y: g.y }); }
    glide = g; bindings = fit; place(); st.costume ||= suit; look = 0; lastRun = null;
    if (!silent && !K.kept.told) { K.kept.told = 1; K.save(); K.say(S.touch ? '🎿 스틱을 좌우로 기울여 돌고, 앞으로 밀면 웅크려 빨라지고, 뒤로 당기면 멈춥니다' : '🎿 A와 D로 돌고, W로 웅크려 빨라지고, S로 멈춥니다. 멈춘 뒤 E로 벗습니다'); }
  }
  function told(g) {
    if (g.far < 30) return; const k = K.kept, v = round(g.top * 3.6), far = round(g.far), fall = round(g.drop); k.fast = max(k.fast || 0, v); k.far = (k.far || 0) + far; k.drop = (k.drop || 0) + fall; K.save();
    K.say(S.once('run', 40) ? '🎿 오늘 첫 활강! {far}m를 내려왔고 {fall}m 낮아졌습니다. 가장 빠를 때 시속 {v}km' : '🎿 {far}m를 내려왔고 {fall}m 낮아졌습니다. 가장 빠를 때 시속 {v}km', { far, fall, v });
  }
  const v3 = { x: 0, y: 0, z: 0 }, w3 = (x, y, z) => { v3.x = x; v3.y = y; v3.z = z; return v3; };

  // ---- up the hill
  /** height of the rope over s metres of a lift: straight from pylon to pylon, low over the two stations */
  function ropeY(l, s) {
    const P = l.posts, L = l.line.length, end = l.rule.hang + .55; let a = { s: 0, y: l.y0 ?? 0 }, b = { s: L, y: l.y1 ?? 0 }, ya = a.y + end, yb = b.y + end;
    for (const p of P) { if (p.s <= s) { a = p; ya = (p.y ?? 0) + l.rule.high; } else { b = p; yb = (p.y ?? 0) + l.rule.high; break; } }
    return ya + (yb - ya) * (b.s > a.s ? (s - a.s) / (b.s - a.s) : 0);
  }
  /** twice a second: the ground under what is near, and which pylons and ropes are shown */
  function place(p) {
    if (!bones) return; const Rg = S.R, list = [], spans = []; shown.length = 0; let best = 320; near = lift?.l || null;
    for (const l of lifts) {
      const n = l.line.near(p.x, p.z); if (n.d > 900) continue; if (n.d < 600 && l.kind !== 'gondola') shown.push({ l, d: n.d, s: n.s }); if (!lift && n.d < best) { best = n.d; near = l; }
      const a = l.line.at(0, q); l.y0 = high(a.x, a.z); l.dir = atan2(a.u, a.v); const b = l.line.at(l.line.length, q); l.y1 = high(b.x, b.z);
      const N = [{ s: 0, x: a.x, z: a.z, y: l.y0, end: true }, ...l.posts, { s: l.line.length, x: b.x, z: b.z, y: l.y1, end: true }];
      N.forEach((o, i) => {
        const d = hypot(o.x - p.x, o.z - p.z); if (d < 700 && !o.end) { o.y = high(o.x, o.z); list.push({ d, o, l }); }
        if (i) { const m = N[i - 1], md = hypot((o.x + m.x) / 2 - p.x, (o.z + m.z) / 2 - p.z); if (md < 700) spans.push({ d: md, a: m, b: o, l }); }
      });
    }
    shown.sort((a, b) => a.d - b.d); if (shown.length > 4) shown.length = 4; if (!side || !side.at || hypot(p.x - side.at.x, p.z - side.at.z) > 40 || (side.turn = !side.turn)) { beside(p); if (side) side.at = { x: p.x, z: p.z }; } list.sort((a, b) => a.d - b.d); spans.sort((a, b) => a.d - b.d);
    for (let i = 0; i < POSTS; i++) { const e = list[i]; if (!e) { Rg.hide(POST + i); continue; } Rg.put(POST + i, e.o.x - at[0], e.o.y - y0, e.o.z - at[1], e.l.dir, 0, 0, e.l.rule.high); }
    for (let i = 0; i < WIRES / 2; i++) {
      const e = spans[i]; if (!e) { Rg.hide(WIRE + 2 * i, 2); continue; }
      const { a, b, l } = e, top = o => o.y + (o.end ? l.rule.hang + .55 : l.rule.high), dx = b.x - a.x, dy = top(b) - top(a), dz = b.z - a.z, len = hypot(dx, dz) || 1, nx = dz / len, nz = -dx / len, g = gauge(l);
      const l3 = hypot(len, dy);          // x: across, y: square to the rope, z: along it and as long as the span
      for (const side of [0, 1]) {
        const o = (WIRE + 2 * i + side) * 16, k = side ? -g : g;
        bones[o] = nx; bones[o + 1] = 0; bones[o + 2] = nz; bones[o + 3] = 0; bones[o + 4] = dy * nz / l3; bones[o + 5] = len / l3; bones[o + 6] = -dy * nx / l3; bones[o + 7] = 0;
        bones[o + 8] = dx; bones[o + 9] = dy; bones[o + 10] = dz; bones[o + 11] = 0; bones[o + 12] = a.x + nx * k - at[0]; bones[o + 13] = top(a) - y0; bones[o + 14] = a.z + nz * k - at[1]; bones[o + 15] = 1;
      }
    }
    if (glide) { const hit = R.runAt(runs, glide.x, glide.z, WIDE); onRun = !slopes || slopes.at(glide.x, glide.z) > .3; const trail = hit && (hit.trail || hit.name); if (hit && trail !== lastRun && glide.v > 2) { lastRun = trail; K.say('⛷️ {name} 슬로프 ({grade}, {m}m)', { name: trail, grade: K.L(hit.rating || R.gradeOf(hit)), m: hit.metres || hit.length }); } }
  }
  // ---- what stands and moves beside the runs
  const some = (list, p, n, reach) => { const out = []; for (const o of list) { const d = hypot(o.x - p.x, o.z - p.z); if (d < reach) out.push([d, o]); } return out.sort((a, b) => a[0] - b[0]).slice(0, n).map(e => e[1]); };
  /** once a second, or at once after a jump: masts, lamps, guns, nets and stations near the player */
  function beside(p) {
    const Rg = S.R, set = (b, n, list, put) => { for (let i = 0; i < n; i++) if (list[i]) put(b + i, list[i]); else Rg.hide(b + i); }, g = o => { o.y0 = high(o.x, o.z); if (o.row) o.row[2] = o.y0 + 2.9; return o.y0 - y0; };          // read again each time: the fine ground comes after the coarse one
    const ends = lifts.filter(l => l.kind !== 'gondola' && l.y0 !== undefined).flatMap(l => [0, 1].map(e => { const o = l.line.at(e ? l.line.length : 0, {}); return { x: o.x, z: o.z, y: (e ? l.y1 : l.y0) - y0, yaw: l.dir + (e ? PI : 0) }; }));
    // where the map already draws a building over the station there is nothing to add
    set(STATION, STATIONS, some(ends, p, STATIONS + 2, 420).filter(o => !G().streamer?.collider?.hits?.(w3(o.x, o.y + y0, o.z), 1.5)), (b, o) => Rg.put(b, o.x - at[0], o.y, o.z - at[1], o.yaw));
    if (!side) return; const dark = S.night.value > .3 && !R.lights(S.day, id);
    set(MAST, MASTS, some(side.lit.filter(o => !o.post), p, MASTS, 420), (b, o) => Rg.put(b, o.x - at[0], g(o), o.z - at[1], atan2(o.u, o.v)));
    set(HEAD, HEADS, dark ? [] : some(side.lit, p, HEADS, 480), (b, o) => Rg.put(b, o.x - at[0] + (o.post ? o.u * .4 : 0), g(o) + 9, o.z - at[1] + (o.post ? o.v * .4 : 0), atan2(o.u, o.v)));
    const blow = some(side.guns, p, GUNS, 360); set(GUN, GUNS, blow, (b, o) => Rg.put(b, o.x - at[0], g(o), o.z - at[1], atan2(o.u, o.v)));
    // they run while nobody skis, from the start of the season to the middle of February
    mist.set(R.session(S.day, id) || S.day.m === 2 && S.day.d > 14 || S.day.m === 3 ? [] : blow, at[0], y0, at[1]);
    set(NET, NETS, some(side.nets, p, NETS, 260), (b, o) => { const a = o.a, c = o.b; a.y = high(a.x, a.z); c.y = high(c.x, c.z); stretch(b, a, a.y - .1, c, c.y - .1); });
  }
  /** a bone whose z runs from one point to another and is as long as the way between them */
  function stretch(b, a, ya, c, yb) { const o = b * 16, dx = c.x - a.x, dz = c.z - a.z, l = hypot(dx, dz) || 1; bones[o] = dz / l; bones[o + 1] = 0; bones[o + 2] = -dx / l; bones[o + 3] = 0; bones[o + 4] = 0; bones[o + 5] = 1; bones[o + 6] = 0; bones[o + 7] = 0; bones[o + 8] = dx; bones[o + 9] = yb - ya; bones[o + 10] = dz; bones[o + 11] = 0; bones[o + 12] = a.x - at[0]; bones[o + 13] = ya - y0; bones[o + 14] = a.z - at[1]; bones[o + 15] = 1; }
  /** each frame: the crowd goes on, and between the sessions the groomers drive up and down the runs near the player */
  function others(kind) {
    const t = performance.now() / 1e3, d = S.day; crowd.step(t, clockL, !!kind, lift); mist.step(t, S.night.value);
    const now = kind + (d.h | 0); if (now !== was) { was = now; crowd.want(share(d, kind, R.hours(id))); const teach = kind === 'day' && d.h < 16; if (teach !== side.taught) { side.taught = teach; crowd.noClass(); if (teach) for (const c of side.classes) crowd.class(c, 4 + (c.x & 1)); } }
    const work = !kind && (d.h > 15 || d.h < 2 || d.h > 6 && d.h < 9); if (!work) { if (side.cats) { side.cats = null; S.R.hide(GROOM, GROOMS); } return; }
    if (!side.cats || (side.look -= 1) < 0) { side.look = 400; const p = S.P; side.cats = runs.filter(r => !r.bare && r.length > 250).map(r => [r.line.near(p.x, p.z).d, r]).sort((a, b) => a[0] - b[0]).slice(0, GROOMS).map(e => e[1]); }
    for (let i = 0; i < GROOMS; i++) {
      const r = side.cats[i]; if (!r) { S.R.hide(GROOM + i); continue; } const L = r.line.length - 40, way = (t * (d.h > 15 ? 3.6 : 3.2) + i * 190) % (2 * L), up = way > L, s = 20 + (up ? 2 * L - way : way), [l, w1] = R.sides(r, s), o = r.line.at(s, w), k = (up ? -1 : 1) * min(up ? l : w1, 14) * .5, x = o.x - o.v * k, z = o.z + o.u * k, sg = up ? -1 : 1, y = high(x, z), a = high(x + o.u * sg * 3, z + o.v * sg * 3), c = high(x - o.u * sg * 3, z - o.v * sg * 3), q2 = side['g' + i] ||= { yaw: 0 };
      const turn = atan2(o.u * sg, o.v * sg) - q2.yaw; q2.yaw += atan2(sin(turn), cos(turn)) * .06; S.R.put(GROOM + i, x - at[0], (y + (a + c) / 2) / 2 - y0, z - at[1], q2.yaw, -Math.atan((a - c) / 6));
    }
  }
  // Put each passenger on the actual uphill chair this frame. The lower-detail chairs share
  // the same origin. There is no exposed seat in a closed cabin or beyond the end of the line.
  function note(l, m, b) {
    let row = seats.get(l); if (!row) seats.set(l, row = new Map());
    row.set(m, b * 16);
  }
  function seat(a, out) {
    const l = a.at.l, i = seats.get(l)?.get(a.m);
    if (i === undefined || crowd.given(a)) return false;
    const off = R.seatAt(l.rule, a.seat).side / benchWidth(l);
    out.x = at[0] + bones[i + 12] - bones[i] * off; out.y = y0 + bones[i + 13];
    out.z = at[1] + bones[i + 14] - bones[i + 2] * off;
    out.u = bones[i + 8]; out.v = bones[i + 10]; out.sp = 0;
    return true;
  }
  // Reuse the same near and far meshes. Scale just the bench axis of each
  // bone, leaving the rope height and forward direction unchanged.
  const benchWidth = l => l.kind === 'chair_lift' ? l.rule.seats / 4 : 1;
  function fitBench(b, l) {
    const k = benchWidth(l);
    if (k === 1) return;
    const i = b * 16;
    bones[i] *= k; bones[i + 1] *= k; bones[i + 2] *= k;
  }
  /** each frame: the chairs of the nearest lift, on both ropes; those farther along it and on the other lifts in a simpler shape */
  function chairs() {
    if (!bones) return; const Rg = S.R, l = near, pool = l?.kind === 'gondola' ? [CABIN, CABINS] : [CHAIR, CHAIRS], other = l?.kind === 'gondola' ? [CHAIR, CHAIRS] : [CABIN, CABINS];
    for (const row of seats.values()) row.clear();
    farChairs(l); Rg.hide(other[0], other[1]); if (!l) return Rg.hide(pool[0], pool[1]);
    const L = l.line.length, gap = l.rule.gap, half = pool[1] / 2, p = S.P, me = lift ? lift.s : l.line.near(p.x, p.z).s, g = gauge(l), run = clockL * l.rule.v;
    for (let side = 0; side < 2; side++) {
      // up on the right hand rope, down on the other: m counts the chairs of one rope
      const along = side ? L - me - run : me - run, m0 = round(along / gap - (half - 1) / 2);
      for (let j = 0; j < half; j++) {
        const s0 = (m0 + j) * gap + run, s = side ? L - s0 : s0, b = pool[0] + side * half + j; if (s < 0 || s > L) { Rg.hide(b); continue; }
        if (crowd && !side && l.kind === 'chair_lift') note(l, m0 + j, b);
        const c = l.line.at(s, q), k = side ? -g : g; Rg.put(b, c.x + c.v * k - at[0], ropeY(l, s) - l.rule.hang - y0, c.z - c.u * k - at[1], l.dir + (side ? PI : 0)); fitBench(b, l);
      }
    }
  }
  function farChairs(mine) {
    const Rg = S.R, p = S.P; let b = FARS; const end = FARS + FARN;
    for (const o of shown) {
      const l = o.l, L = l.line.length, gap = l.rule.gap, me = l === lift?.l ? lift.s : o.s, g = gauge(l), run = clockL * l.rule.v, own = l === mine ? CHAIRS / 4 : 0, n = Math.ceil(FARN / 2 / shown.length);
      for (let side = 0; side < 2; side++) {
        const along = side ? L - me - run : me - run, m0 = round(along / gap - (CHAIRS / 2 - 1) / 2), mid = m0 + (CHAIRS / 2 - 1) / 2;
        for (let j = 0; j < n && b < end; j++) { const m = own ? (j & 1 ? m0 - 1 - (j >> 1) : m0 + CHAIRS / 2 + (j >> 1)) : round(mid) + (j & 1 ? -1 - (j >> 1) : j >> 1), s0 = m * gap + run, s = side ? L - s0 : s0; if (s < 0 || s > L) continue;
          if (crowd && !side) note(l, m, b);
          const c = l.line.at(s, q), k = side ? -g : g; Rg.put(b, c.x + c.v * k - at[0], ropeY(l, s) - l.rule.hang - y0, c.z - c.u * k - at[1], l.dir + (side ? PI : 0)); fitBench(b++, l); }
      }
    }
    if (b < end) Rg.hide(b, end - b);
  }
  function ride(l) {
    // A skier can pick up speed or pass the station while a prompt is visible.
    if (!S.on || lift || (glide && !stopped())) return;
    const start = l.line.at(0, q);
    if (hypot(S.P.x - start.x, S.P.z - start.z) >= 14) return;
    const rental = K.kept.gear;
    if (storm()) return warn();
    const d = S.day, k = K.kept; if (!R.session(d, id)) return K.say('🚡 리프트가 쉬는 시간입니다. 주간 {a}~{b}, 야간 {c}~{d}', R.hoursSaid(id));
    if (!(k.pass > R.clock(d))) return K.say(doors.length ? '🎫 리프트권이 없습니다. 스키하우스 매표소에서 사세요' : '🎫 리프트권이 없습니다. 스키하우스 앞 안내판에서 사세요');
    place(S.P); const kind = glide ? glide.kind : k.gear?.n === d.n ? k.gear.k : ''; if (glide) { const r = S.ride; glide = null; r.stop(); }
    // the next chair that comes through the station
    const current = visitor(K);
    const m = Math.ceil(-clockL * l.rule.v / l.rule.gap), me = { l, s: 0, m, kind, side: 0 }, L = l.line.length, taken = first => crew(l, m).filter(a => !first || a.first).map(a => a.seat), gear = me.gear = { is: l.kind === 'gondola' ? 'gondola' : 'chair', seat: 0 }, sat = crowd ? crowd.people.filter(a => a.st === 'ride' && a.m === m && a.at.l === l).map(a => a.seat) : [], all = [...taken(), ...sat]; near = l;
    // next to those who sit there already; on a full chair one of the crowd makes room, never another player
    gear.seat = R.freeSeat(l.rule, all.length < l.rule.seats ? all : taken()); me.side = R.seatAt(l.rule, gear.seat).side;
    const r = startRide(S, {
      sit: l.kind === 'gondola' ? .45 : SEAT, doing: 'hands_lap', gear, free: Infinity,
      place(dt, o) {
        if (jumped(o)) return false;
        me.s = m * l.rule.gap + clockL * l.rule.v; if (me.s >= L) return false;
        // two on one seat: whoever comes later in the list of the channel slides over
        if (mates.size && taken(true).includes(gear.seat)) gear.seat = R.freeSeat(l.rule, taken(), gear.seat);
        me.side += (R.seatAt(l.rule, gear.seat).side - me.side) * min(1, dt * 3); sit(l, me.s, gear.seat, o, me.side); return true;
      },
      leave(o, interrupted) {
        if (lift === me) lift = null; if (interrupted || me.s < L - 1) return;          // taken down on the way: stays where they hang
        // out of the station house, which the map draws as a building: the nearest open ground beyond it
        const c = l.line.at(L, w), st = G().st, [x, z] = S.clear(c.x + c.u * 12, c.z + c.v * 12, 1.2, 45);
        st.pos.set(x, high(x, z), z); st.yaw = l.dir; const names = [...new Set(runs.filter(r => r.name && !r.closed && hypot(r.pts[0] - x, r.pts[1] - z) < 160).map(r => r.trail || r.name))];
        K.say(names.length ? '🏔️ {name} 정상 {y}m. 여기서 {runs} 슬로프가 시작합니다' : '🏔️ {name} 정상 {y}m', { name: l.name || '', y: round(st.pos.y), runs: names.slice(0, 3).join(', ') });
        // Wait for the seat to clear, but never start a new run for a different
        // visitor, with a replaced rental, or after a jump away from the summit.
        if (me.kind) setTimeout(() => {
          if (current() && validRental(rental) && K.onFoot() && !S.ride && !glide &&
              hypot(st.pos.x - x, st.pos.z - z) < 2) wear(me.kind, true);
        }, 0);
      },
    });
    if (!r) return; lift = me; sound('wire', .3); if (!k.rode) { k.rode = 1; K.save(); K.say(S.touch ? '🚡 앉아서 올라갑니다. 스틱을 앞으로 밀고 있으면 빨리 갑니다' : '🚡 앉아서 올라갑니다. W를 누르고 있으면 빨리 갑니다'); }
  }

  // ---- what is on the feet and in the hands
  function gear() {
    const g = glide;
    if (!g) return S.R.hide(SKI, 5);
    bindings.draw(S.R, SKI, POLE, DECK, g.x - at[0], g.y - y0, g.z - at[1], g.yaw);
  }
  const end = S.dispose; S.dispose = () => { if (open === S) open = null; end(); };
  return S.expose({ spot, doors, goIn, runs, lifts, get glide() { return glide; }, GROOM, get folk() { return crowd; }, get skiers() { return skiers; }, get side() { return side; }, get lift() { return lift; }, mates, get late() { return late(); }, get slopes() { return slopes; }, get nearLift() { return near; }, wear, lift1: ride, rent, pass });
}
