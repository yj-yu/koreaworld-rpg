// Woryeonggyo at night: eight pictures of light run along the bridge, jets leave it on both sides, and moon boats go where one looks.
import * as R from './plan.js';
import { createSite } from '../site.js';
import { startRide } from '../ride.js';
import { visitor, poseVisitor, VISITOR } from '../people.js';
import { createGlow, rgb } from '../glow.js';
import { createShow, program, nextOf, clock } from '../when.js';
import { sound, heard } from '../sound.js';

const STILL = 0, BOATS = 6, PER = 1 + VISITOR, OWN = 1 + BOATS * PER, { sin, cos, PI, hypot, min } = Math, CALM = { cheer: 0, hop: 0, clap: 0, film: .4 }, DOW = ['일', '월', '화', '수', '목', '금', '토'];
export function create(K) {
  const { G, THREE } = K, at = K.xz(36.576574, 128.761001), light = createShow(), jets = createShow(), fleet = []; let y0 = 0, dock = null, art = null, spray = null, work = -1, mine = null, seen = 0, lap = 0;
  const W = (u, side) => { const [x, z] = R.along(u, side); return [at[0] + x, at[1] + z]; }, wet = (x, z) => G().coverAt(x, z) === 3, piers = [];
  const free = (x, z) => wet(x, z) && !piers.some(([a, b, r]) => hypot(x - a, z - b) < r) && (hypot(x - at[0], z - at[1]) < 260);
  const S = createSite(K, {
    at, r: 90, seen: 520,
    *build(S, T) {
      y0 = S.water(...at); const deck = G().heightAt(...at) + R.DECK - y0; piers.length = 0; for (const u of [34, 58, 82, 128, 150, 173, 195.7, 218, 240, 263, 310]) piers.push([...W(u, 0), 4.2]);
      // the landing: from open water beside the eastern end towards the shore of the folk village
      let u = R.LONG - 75; while (u < R.LONG + 90 && wet(...far(u))) u += 1; const [lx, lz] = far(u), [wx, wz] = far(u - 7), yaw = Math.atan2(wx - lx, wz - lz); dock = { u, x: lx, z: lz, wx, wz, yaw, y: S.ground(...far(u + 2)) }; yield;
      const rel = (x, y, z) => [x - at[0], y - y0, z - at[1]], pier = rel((lx + wx) / 2, y0 + .4, (lz + wz) / 2), sg = [...far(u + 3)], sp = rel(sg[0], S.ground(...sg), sg[1]);
      T.box(STILL, 0x9c7d56, ...pier, 2.4, .12, 8, { ry: yaw }); for (const s of [-1, 1]) for (const k of [-3, 0, 3]) T.box(STILL, 0x6d5238, pier[0] + cos(yaw) * s * 1.1 + sin(yaw) * k, .1, pier[2] - sin(yaw) * s * 1.1 + cos(yaw) * k, .16, 1.2, .16);
      T.box(STILL, 0x6d5238, sp[0], sp[1] + .7, sp[2], .1, 1.4, .1).box(STILL, 0x22304e, sp[0], sp[1] + 1.5, sp[2], 1.2, .8, .06, { ry: yaw }); T.lit = 1; T.skin(STILL, crescent(.26, .07).map(([x, y, z, a, b, c]) => [sp[0] + x, sp[1] + 1.5 + y - .05, sp[2] + z, a, b, c]), 5, false); T.lit = 0; yield;
      for (let i = 0; i <= BOATS; i++) { hull(T, i === BOATS ? OWN : 1 + i * PER, i); yield; if (i < BOATS) fleet[i] = { ...rider(T, 2 + i * PER, i), go: R.createBoat(...W(70 + i * 38, (i & 1 ? 1 : -1) * (26 + i * 6)), i * 1.3), want: i * 1.3, turn: 4 + i * 3 }; }
      S.mesh(OWN + 1, at[0], y0, at[1], { reach: 230 }); S.R.put(STILL, 0, 0, 0);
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
      fleet.forEach((b, i) => { const n = 1 + i * PER; if (!out || i >= (dark ? BOATS : 3)) return S.R.hide(n, PER); const g = b.go; if ((b.turn -= dt) < 0) { b.turn = 9 + (i * 5) % 7; b.want = Math.atan2(at[0] - g.x, at[1] - g.z) + sin(S.t + i * 2) * 1.9; } if (g.step(dt, b.want, .8, free)) { b.want += 2.2; b.turn = 8; } float(S, n, g, i); b.x = g.x - at[0]; b.z = g.z - at[1]; b.y = b.sink + .04 * sin(S.t + i); b.yaw = g.yaw; poseVisitor(S.R, n + 1, b, S.t, CALM); });
      if (mine) float(S, OWN, mine, 9); else if (out && dock) S.R.put(OWN, dock.wx - at[0] + cos(dock.yaw) * 2.1, .02 * sin(S.t), dock.wz - at[1] - sin(dock.yaw) * 2.1, dock.yaw); else S.R.hide(OWN);
    },
    offers(S, offer) {
      const p = S.P, w = { w: R.PRICE.toLocaleString() }; if (S.ride) { if (hypot(mine.x - dock.wx, mine.z - dock.wz) < 9) offer(p.x, p.z, 1, '⚓', '배 대고 내리기', land); else if (mine.left < R.HIRE - 5) offer(p.x, p.z, 1, '🌙', '나루로 돌아가기', land); return; }
      if (!dock) return; if (R.boatsOut(S.day) && !S.wind && !S.wet) offer(dock.x, dock.z, 4, '🌙', '달빛 배 타기 {w}원', hire, w); offer(...far(dock.u + 3), 3, '🌙', '월영교 시간표 보기', times);
    },
    leave() { dock = null; mine = null; art = spray = null; fleet.length = 0; light.row = jets.row = null; light.key = jets.key = ''; },
  });
  /** a point beside the eastern end, 24 m from the line of the bridge */
  function far(u) { const l = R.LONG, [x, z, dx, dz] = R.along(l - 1, -24), k = u - l + 1; return [at[0] + x + dx * k, at[1] + z + dz * k]; }
  function float(S, b, g, i) { S.R.put(b, g.x - at[0], .03 * sin(S.t * 1.1 + i), g.z - at[1], g.yaw, .02 * sin(S.t * .9 + i), .025 * sin(S.t * .7 + i * 2)); }
  /** next picture: the colours of the last one become the start, new ones run along the bridge */
  function paint(S, near) {
    const n = min(R.WORKS - 1, Math.floor(light.t / R.WORK)); art.U.uT.value = S.t; art.U.uK.value = min(1, (light.t - n * R.WORK) / 5); if (n === work) return; const first = work < 0; work = n; art.col.set(art.col2); if (first) art.col.fill(0);
    for (let i = 0; i < art.n; i++) { const [hex, k] = R.ART[n][1]((i + .5) / art.n, (i % 4) / 3, i); art.col2.set(rgb(hex, k), i * 3); } art.touch('aCol', 'aCol2'); sound('jing', near * .3);
    if (S.far < 200) { seen++; if (seen === R.WORKS && S.once('art', 40)) K.say('🌙 여덟 작품을 모두 보았습니다'); else K.say('🌙 {n}/8 {name}', { n: n + 1, name: K.L(R.ART[n][0]) }); }
  }
  function hire() { S.act(async live => {
    if (!await K.pay(R.PRICE)) return K.say('가진 돈이 모자랍니다'); if (!live()) return; globalThis.__koopSfx?.cue?.('card_pay', .4); const b = mine = Object.assign(R.createBoat(dock.wx + sin(dock.yaw) * 3, dock.wz + cos(dock.yaw) * 3, dock.yaw), { left: R.HIRE }), look = new THREE.Vector3(); let warned = false;
    const ride = startRide(S, { sit: .34, gear: { is: 'moonboat' }, free: Infinity, leave(o) { mine = null; const [x, z] = far(dock.u + 1.5); o.x = x; o.z = z; S.P.set(x, S.ground(x, z), z); }, place(dt, o) {
      G().camera.getWorldDirection(look); const k = G().keys, slow = k?.has('KeyS') || k?.has('ArrowDown'); b.left -= dt; if (b.step(dt, Math.atan2(look.x, look.z), slow ? 0 : 1.5, free) === 'bump') { sound('slosh', .5); K.say('물이 얕거나 다리 기둥이 가깝습니다. 다른 쪽을 보세요'); }
      o.x = b.x - sin(b.yaw) * .25; o.z = b.z - cos(b.yaw) * .25; o.y = y0 + .12 + .03 * sin(S.t * 1.1 + 9); o.yaw = b.yaw; if (b.left < 25 && !warned) { warned = true; K.say('🌙 곧 돌려줄 시간입니다. 배가 나루로 돌아갑니다'); } return b.left > 0; } });
    if (!ride) { mine = null; return; } K.say(S.once('boat', 40) ? '🌙 배는 바라보는 쪽으로 천천히 갑니다. 다리 아래로도 지나가 보세요' : '🌙 배는 바라보는 쪽으로 갑니다');
  }); }
  const land = () => { S.ride?.stop(); sound('slosh', .5); };
  function times() { const n = nextOf(R.LIGHT, S.day); if (n) K.say('🌙 다음 미디어아트는 {m}월 {d}일 {w}요일 {t}, 분수는 4월부터 10월까지 12시, 14시, 18시, 20시', { m: n.date.m, d: n.date.d, w: K.L(DOW[n.date.dow]), t: clock(n.row.from) }); }
  return S.expose({ light, jets, fleet, get dock() { return dock; }, get mine() { return mine; } });
}
/** a moon in its first days: thick in the middle, horns up. size: metres from the middle to a horn */
const crescent = (size, thick, c = 0xffe08a) => Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - .5) * 3.9, k = Math.cos((i / 10 - .5) * PI) * thick + .006; return [sin(a) * size, -cos(a) * size, 0, k, k, c]; });
export function hull(T, b, i) {
  T.skin(b, [[0, .3, -1.75, .1, .06, 0xf2efe6], [0, .22, -1.4, .6, .22], [0, .18, 0, .85, .3], [0, .22, 1.4, .6, .22], [0, .3, 1.75, .1, .06]], 10).box(b, 0x8a6a48, 0, .42, -.35, 1.1, .08, .4);
  // the moon stands up along the boat, its lower half is the side of the hull
  T.lit = 1; for (const s of [-1, 1]) T.skin(b, crescent(1.75, .17, i % 3 ? 0xffe08a : 0xfff0c8).map(([x, y, , a, k, c]) => [s * .8, y + 1.95, x, a, k, c]), 6, false); T.lit = 0;
}
function rider(T, b, i) { const v = visitor(T, b, i * 3 + 1, { winter: false, sit: true }); return { shoulder: v.shoulder, sink: .42, k: (i * .37) % 1, sit: true }; }
