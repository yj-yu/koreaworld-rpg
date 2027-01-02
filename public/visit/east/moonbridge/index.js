// Woryeonggyo at night: eight pictures of light run along the bridge, jets leave it on both sides, and moon boats go where one looks.
import * as R from './plan.js';
import { visitor as onVisit } from '../../../lib/visitor.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { visitor, poseVisitor, VISITOR } from '../people.js';
import { createGlow, rgb } from '../glow.js';
import { createShow, program, nextOf, clock } from '../when.js';
import { sound, heard } from '../sound.js';

// Estimated metres in the boat frame. The player's origin is on the floor in front of the seat centre.
export const FLOOR = .12, BACK = .25;
const PIER_W = 2.4, PIER_L = 8;
const BENCH = .34, CENTRE = .31;
const STILL = 0, BOATS = 6, PER = 1 + VISITOR, OWN = 1 + BOATS * PER, { sin, cos, PI, hypot, min } = Math, CALM = { cheer: 0, hop: 0, clap: 0, film: .4 }, DOW = ['일', '월', '화', '수', '목', '금', '토'];
export function create(K) {
  const { G, THREE } = K, at = K.xz(36.576574, 128.761001), light = createShow(), jets = createShow(), fleet = []; let y0 = 0, dock = null, art = null, spray = null, work = -1, mine = null, seen = 0, lap = 0;
  const W = (u, side) => { const [x, z] = R.along(u, side); return [at[0] + x, at[1] + z]; }, wet = (x, z) => G().coverAt(x, z) === 3, piers = [];
  // Boat.step tests the bow. Leave room beside the landing for the hull.
  function byLanding(x, z) {
    if (!dock) return false;
    const dx = x - dock.cx, dz = z - dock.cz;
    return Math.abs(dx * dock.cos - dz * dock.sin) < PIER_W / 2 + .55 &&
      Math.abs(dx * dock.sin + dz * dock.cos) < PIER_L / 2 + .55;
  }
  // Up to seven boats probe every frame. Compare squared distances in metres.
  function free(x, z) {
    const dx = x - at[0], dz = z - at[1];
    if (dx * dx + dz * dz >= 260 * 260 || byLanding(x, z) || !wet(x, z)) return false;
    for (const p of piers) {
      const a = x - p[0], b = z - p[1];
      if (a * a + b * b < p[2] * p[2]) return false;
    }
    return true;
  }
  let ashore = null;
  // The paid ride starts within docking range. Ignore boarding taps
  // carried over to the next prompt, without delaying a forced stop.
  const canLand = boat => boat && mine === boat && boat.left <= R.HIRE - .75;
  const S = createSite(K, {
    at, r: 90, seen: 520,
    *build(S, T) {
      y0 = S.water(...at); const deck = G().heightAt(...at) + R.DECK - y0; piers.length = 0; for (const u of [34, 58, 82, 128, 150, 173, 195.7, 218, 240, 263, 310]) piers.push([...W(u, 0), 4.2]);
      // the landing: from open water beside the eastern end towards the shore of the folk village
      let u = R.LONG - 75; while (u < R.LONG + 90 && wet(...far(u))) u += 1; const [lx, lz] = far(u), [wx, wz] = far(u - 7), yaw = Math.atan2(wx - lx, wz - lz); dock = { u, x: lx, z: lz, wx, wz, yaw, y: S.ground(...far(u + 2)),
        cx: (lx + wx) / 2, cz: (lz + wz) / 2, sin: sin(yaw), cos: cos(yaw) }; yield;
      const rel = (x, y, z) => [x - at[0], y - y0, z - at[1]], pier = rel(dock.cx, y0 + .4, dock.cz), sg = [...far(u + 3)], sp = rel(sg[0], S.ground(...sg), sg[1]);
      T.box(STILL, 0x9c7d56, ...pier, PIER_W, .12, PIER_L, { ry: yaw });
      const posts = [];
      for (const side of [-1.1, 1.1]) for (const offset of [-3, 0, 3]) {
        const x = pier[0] + dock.cos * side + dock.sin * offset, z = pier[2] - dock.sin * side + dock.cos * offset;
        T.box(STILL, 0x6d5238, x, .1, z, .16, 1.2, .16);
        posts.push([at[0] + x, at[1] + z]);
      }
      T.box(STILL, 0x6d5238, sp[0], sp[1] + .7, sp[2], .1, 1.4, .1).box(STILL, 0x22304e, sp[0], sp[1] + 1.5, sp[2], 1.2, .8, .06, { ry: yaw }); T.lit = 1; T.skin(STILL, crescent(.26, .07).map(([x, y, z, a, b, c]) => [sp[0] + x, sp[1] + 1.5 + y - .05, sp[2] + z, a, b, c]), 5, false); T.lit = 0; yield;
      for (let i = 0; i <= BOATS; i++) { hull(T, i === BOATS ? OWN : 1 + i * PER, i); yield; if (i < BOATS) fleet[i] = { ...rider(T, 2 + i * PER, i), go: R.createBoat(...W(70 + i * 38, (i & 1 ? 1 : -1) * (26 + i * 6)), i * 1.3), want: i * 1.3, turn: 4 + i * 3 }; }
      S.mesh(OWN + 1, at[0], y0, at[1], { reach: 230 }); S.R.put(STILL, 0, 0, 0);
      S.block(dock.cx, dock.cz, PIER_W / 2, PIER_L / 2, yaw, y0 + .46);
      for (const [x, z] of posts) S.block(x, z, .08, .08, 0, y0 + .7);
      S.block(...sg, .6, .05, yaw, y0 + sp[1] + 1.9);
      art = createGlow(THREE, 1500, 'morph', [at[0], y0, at[1]], { size: .55, reach: 210, name: 'visit-media-art' }); S.show(art.points);
      for (let i = 0; i < art.n; i++) { const s = (i + .5) / art.n, r = i % 4, q = R.along(s * R.LONG, i % 2 ? 2.05 : -2.05), y = deck + [-.6, -1.7 + .9 * Math.abs(sin(s * R.LONG / 22.4 * PI)), 1.25, .3][r]; art.from.set([q[0], y, q[1]], i * 3); art.to.set([q[0], y, q[1]], i * 3); art.seed.set([s, .5, .5, .5], i * 4); } art.touch(); yield;
      spray = createGlow(THREE, 1800, 'rain', [at[0], y0, at[1]], { size: .9, reach: 210, name: 'visit-fountain' }); S.show(spray.points); const pale = rgb(0xdcecff, 1), blue = rgb(0x8ab8e8, .8);
      // jets every six metres on both sides: nearly 3 m up, then down to the water some 15 m from the bridge
      for (let i = 0; i < spray.n; i++) { const jet = i % 60, side = jet % 2 ? 1 : -1, [x, z, dx, dz] = R.along(R.LONG / 2 + (Math.floor(jet / 2) - 14.5) * 6, side * 2.1), j = ((i * 37) % 100) / 100 - .5, out = 5.2 + j * .8; spray.from.set([x, deck - .4, z], i * 3); spray.to.set([2.9, -(9 + j), 15], i * 3); spray.col.set(pale, i * 3); spray.col2.set(blue, i * 3); spray.seed.set([(i * .61803) % 1, .5 + (-dz * side * out + j * .4) / .9, .5 + (dx * side * out - j * .4) / .9, .5], i * 4); } spray.touch(); spray.U.uK.value = 1;
    },
    step(S, dt) {
      const day = S.day, near = heard(S.P, ...at, 120), a = light.step(dt, S.wind ? null : program(R.LIGHT, day), day, () => R.SHOW_SECONDS), f = jets.step(dt, S.wind ? null : program(R.FOUNTAIN, day), day, () => R.JET_SECONDS), dark = day.h > 18 || day.h < 6;
      if (a === 'begin') { work = -1; seen = 0; if (S.far < 260) K.say('🌙 월영교 미디어아트가 시작됩니다. 여덟 작품이 다리를 따라 흐릅니다'); } if (a === 'again') { light.row = null; work = -1; } if (a === 'end') work = -1; if (f === 'begin' && S.far < 260) K.say('⛲ 월영교 분수가 물을 뿜습니다'); if (f === 'again') jets.row = null;
      art.points.visible = !!light.row; spray.points.visible = !!jets.row && !light.row; if (light.row) paint(S, near); if (jets.row) { spray.U.uT.value = jets.t; spray.U.uOn.value = min(1, jets.t / 2, (R.JET_SECONDS - jets.t) / 3) * (dark ? .9 : .55); if ((lap -= dt) < 0) { lap = 1.1; sound('slosh', near * .7); } }
      const out = R.boatsOut(day) && !S.wind && !S.wet; if (!dark) S.night.value = 0;
      fleet.forEach((b, i) => { const n = 1 + i * PER; if (!out || i >= (dark ? BOATS : 3)) return S.R.hide(n, PER); const g = b.go; if ((b.turn -= dt) < 0) { b.turn = 9 + (i * 5) % 7; b.want = Math.atan2(at[0] - g.x, at[1] - g.z) + sin(S.t + i * 2) * 1.9; } if (g.step(dt, b.want, .8, free)) { b.want += 2.2; b.turn = 8; } float(S, n, g, i); b.x = g.x - at[0] - sin(g.yaw) * CENTRE; b.z = g.z - at[1] - cos(g.yaw) * CENTRE; b.y = FLOOR + BENCH + bob(S, i); b.yaw = g.yaw; poseVisitor(S.R, n + 1, b, S.t, CALM); });
      if (mine) float(S, OWN, mine, 9); else if (out && dock) S.R.put(OWN, dock.wx - at[0] + cos(dock.yaw) * 2.1, .02 * sin(S.t), dock.wz - at[1] - sin(dock.yaw) * 2.1, dock.yaw); else S.R.hide(OWN);
    },
    offers(S, offer) {
      if (S.ride) {
        const p = S.P, boat = mine;
        if (!canLand(boat)) return;
        const land = () => { if (canLand(boat) && S.ride) { S.ride.stop(); sound('slosh', .5); } };
        if (hypot(boat.x - dock.wx, boat.z - dock.wz) < 9) offer(p.x, p.z, 1, '⚓', '배 대고 내리기', land);
        else if (boat.left < R.HIRE - 5) offer(p.x, p.z, 1, '🌙', '나루로 돌아가기', land);
        return;
      }
      if (!dock || S.settling) return;
      offer(dock.x, dock.z, 4, '🌙', label(), boarding(false), fare);
      offer(...far(dock.u + 3), 3, '🌙', '월영교 시간표 보기', times);
    },
    leave() { dock = null; mine = null; art = spray = null; fleet.length = 0; light.row = jets.row = null; light.key = jets.key = ''; },
  });
  /** a point beside the eastern end, 24 m from the line of the bridge */
  function far(u) { const l = R.LONG, [x, z, dx, dz] = R.along(l - 1, -24), k = u - l + 1; return [at[0] + x + dx * k, at[1] + z + dz * k]; }
  function bob(S, i) { return .03 * sin(S.t * 1.1 + i); }
  function float(S, b, g, i) {
    const pitch = .02 * sin(S.t * .9 + i), roll = .025 * sin(S.t * .7 + i * 2);
    S.R.put(b, g.x - at[0], bob(S, i), g.z - at[1], g.yaw, pitch, roll);
    if (b === OWN && S.ride) { const a = S.ride.act.arg; a.pitch = pitch; a.roll = roll; }
  }
  /** next picture: the colours of the last one become the start, new ones run along the bridge */
  function paint(S, near) {
    const n = min(R.WORKS - 1, Math.floor(light.t / R.WORK)); art.U.uT.value = S.t; art.U.uK.value = min(1, (light.t - n * R.WORK) / 5); if (n === work) return; const first = work < 0; work = n; art.col.set(art.col2); if (first) art.col.fill(0);
    for (let i = 0; i < art.n; i++) { const [hex, k] = R.ART[n][1]((i + .5) / art.n, (i % 4) / 3, i); art.col2.set(rgb(hex, k), i * 3); } art.touch('aCol', 'aCol2'); sound('jing', near * .3);
    if (S.far < 200) { seen++; if (seen === R.WORKS && S.once('art', 40)) K.say('🌙 여덟 작품을 모두 보았습니다'); else K.say('🌙 {n}/8 {name}', { n: n + 1, name: K.L(R.ART[n][0]) }); }
  }
  const fare = { w: R.PRICE.toLocaleString() };
  const rough = () => ['rain', 'snow', 'storm'].includes(G().weather?.mode);
  const open = () => R.boatsOut(S.day) && !rough();
  const label = () => open() ? '달빛 배 타기 {w}원' : '월영교 시간표 보기';
  const away = () => K.say('🌙 지금은 나루에서 안전하게 출발할 수 없습니다');
  const closed = () => K.say(rough() ? '🌙 비나 눈이 오거나 바람이 강하면 달빛 배는 쉽니다' : '🌙 달빛 배는 평일 12~23시, 토요일 11~24시, 일요일 10~23시에 탑니다');
  S.direct?.(offer => { if (!S.settling) offer('🌙', label(), boarding(true), fare); });
  S.guide?.(() => dock && !S.settling ? { x: dock.x, z: dock.z, r: 4, label: K.L(label(), fare) } : null);
  function boarding(quick) {
    const current = onVisit(K), trip = G().st.activityTrip, pier = dock, day = S.day.n, quoted = open();
    // A boarding offer shown before a completed hire stays spent after the pause.
    const previous = ashore;
    const here = () => previous === ashore && !S.settling && current() && S.on && day === S.day.n && pier === dock && K.onFoot() && !S.ride &&
      (quick ? trip === G().st.activityTrip && S.quick() : hypot(S.P.x - pier.x, S.P.z - pier.z) < 4);
    return () => {
      if (!here()) return;
      if (!open()) return closed();
      if (!quoted || !pier) return times();
      return hire(here, quick);
    };
  }
  async function hire(here, quick) {
    if (S.busy) return;
    const x = dock.wx + sin(dock.yaw) * 3, z = dock.wz + cos(dock.yaw) * 3;
    const safe = () => free(x, z) && free(x + sin(dock.yaw) * 1.7, z + cos(dock.yaw) * 1.7) && S.free(...far(dock.u + 1.5));
    if (!safe()) return away();
    await S.board(dock, 4, R.PRICE, () => here() && open() && safe(), () => {
      if (here()) launch(x, z, quick);
    });
    // A shift in the weather or at the pier can cancel the order while
    // the wallet loads. Report it only to the visitor who is still here.
    if (!here()) return;
    if (!open()) return closed();
    if (!safe()) away();
  }
  function launch(x, z, quick) {
    globalThis.__koopSfx?.cue?.('card_pay', .4); const b = mine = Object.assign(R.createBoat(x, z, dock.yaw), { left: R.HIRE }), look = new THREE.Vector3(); let warned = false;
    const ride = startRide(S, { sit: BENCH, gear: { is: 'moonboat' }, arg: { poseRide: fitPassenger(a => S.ride?.act.arg === a) }, free: Infinity,
      leave(o, interrupted) {
        mine = null;
        if (interrupted) return;
        // The same button at the landing would otherwise buy the next 150 seconds.
        ashore = { until: S.t + .75, current: onVisit(K) };
        const [x, z] = far(dock.u + 1.5); o.x = x; o.z = z; S.P.set(x, S.ground(x, z), z);
      },
      place(dt, o) {
        G().camera.getWorldDirection(look); const k = G().keys, slow = k?.has('KeyS') || k?.has('ArrowDown'); b.left -= dt; if (b.step(dt, Math.atan2(look.x, look.z), slow ? 0 : 1.5, free) === 'bump') { sound('slosh', .5); K.say('물이 얕거나 다리 기둥이 가깝습니다. 다른 쪽을 보세요'); }
        o.x = b.x - sin(b.yaw) * BACK; o.z = b.z - cos(b.yaw) * BACK; o.y = y0 + FLOOR + bob(S, 9); o.yaw = b.yaw; if (b.left < 25 && !warned) { warned = true; K.say('🌙 곧 돌려줄 시간입니다. 배가 나루로 돌아갑니다'); } return b.left > 0;
      },
    });
    if (!ride) { mine = null; return; } if (quick) G().st.camYaw = dock.yaw + PI; ride.act.off = true; K.say(S.once('boat', 40) ? '🌙 배는 바라보는 쪽으로 천천히 갑니다. 다리 아래로도 지나가 보세요' : '🌙 배는 바라보는 쪽으로 갑니다');
  }
  function times() { const n = nextOf(R.LIGHT, S.day); if (n) K.say('🌙 다음 미디어아트는 {m}월 {d}일 {w}요일 {t}, 분수는 4월부터 10월까지 12시, 14시, 18시, 20시', { m: n.date.m, d: n.date.d, w: K.L(DOW[n.date.dow]), t: clock(n.row.from) }); }
  return S.expose({ light, jets, fleet, get dock() { return dock; }, get mine() { return mine; },
    get settling() { return !!ashore && S.t < ashore.until && ashore.current(); },
  });
}
/** a moon in its first days: thick in the middle, horns up. size: metres from the middle to a horn */
const crescent = (size, thick, c = 0xffe08a) => Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - .5) * 3.9, k = Math.cos((i / 10 - .5) * PI) * thick + .006; return [sin(a) * size, -cos(a) * size, 0, k, k, c]; });
export function hull(T, b, i) {
  // Keep the gunwale and floor flat. Split the rings where the surface changes direction.
  const outer = [0, .34, 0, .85, 1.75], lip = [0, .34, 0, .71, 1.29], bottom = [0, FLOOR, 0, .62, 1.12];
  T.skin(b, [[0, -.1, 0, 0, 0, 0xf2efe6], [0, FLOOR, 0, .76, 1.54], outer], 12)
    .skin(b, [[...outer, 0xe4d4b8], lip], 12)
    .skin(b, [[...lip, 0xb19779], bottom], 12)
    .skin(b, [[...bottom, 0x765639], [0, FLOOR, 0, 0, 0]], 12);
  T.box(b, 0x674b34, 0, FLOOR + .13, -.35, .94, .26, .27).box(b, 0x9c744e, 0, FLOOR + BENCH - .04, -.35, 1.1, .08, .4);
  // the moon stands up along the boat, its lower half is the side of the hull
  T.lit = 1; for (const s of [-1, 1]) T.skin(b, crescent(1.75, .17, i % 3 ? 0xffe08a : 0xfff0c8).map(([x, y, , a, k, c]) => [s * .8, y + 1.95, x, a, k, c]), 6, false); T.lit = 0;
}
function rider(T, b, i) { const v = visitor(T, b, i * 3 + 1, { winter: false, sit: true, bench: BENCH }); return { shoulder: v.shoulder, k: (i * .37) % 1, sit: true }; }

// A passenger on this low bench can reach the floor even when the underlying idle clip crosses a leg.
// The seat height is in the avatar's own units. Pitch and roll follow the hull, level for a distant peer.
export function fitPassenger(active) {
  return o => {
    if (!active(o.arg)) return;
    const { pitch = 0, roll = 0 } = o.arg, c = cos(pitch), s = sin(pitch), a = cos(roll), b = sin(roll);
    const m = (o.seat?.height || BENCH) / BENCH, size = o.scale;
    const at = (x, y, z) => {
      const h = b * x + a * y;
      return [a * x - b * y, c * h - s * z - FLOOR * m, s * h + c * z + BACK * m];
    };
    const weight = o.w; o.w = 1;
    // A short passenger sits nearer the front of the bench instead of reaching with straight knees.
    const edge = min(.10 * m, Math.max(0, .54 * m - o.leg));
    const seat = at(0, (FLOOR + BENCH) * m + .09 * size, edge - CENTRE * m), hips = o.joint('Hips');
    o.hips(seat[0] - hips[0], seat[1] - hips[1], seat[2] - hips[2], false);
    // Rotate a flat foot with the hull, pitch then roll in its local frame.
    const angle = PI / 4 + pitch / 2, x = sin(angle), w = cos(angle), r = sin(roll / 2), u = cos(roll / 2);
    const shoe = [x * u, w * r, x * r, w * u];
    for (const side of ['L', 'R']) {
      const k = side === 'L' ? 1 : -1;
      const ankle = at(k * .154 * size, FLOOR * m + o.floor + .067 * size, (.63 + k * .04) * o.leg - BACK * m);
      o.foot(side, ankle, shoe, 1, [k * .12, .82, 1], true);
      o.hand(side, { at: 'thigh', level: true, off: [-.02, .024, .06], palm: [-.1, -1, 0], fingers: [-.35, -.1, 1], pole: [1, -.6, -.5], hand: 'rest' });
    }
    o.w = weight;
  };
}
