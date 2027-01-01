// 둘레의 탈것과 시설 소리: 여객기 제트 엔진과 착륙, 열차와 기적, 건널목 종, 배 엔진과 물살과 기적, 트랙터와 부두 장비, 분수.
// sfx.js 가 화면마다 부른다. 자리와 속도는 app-ext/scene-movers.js 에서 읽고, 표본은 sfx/recorded (공개 녹음)와 sfx/own (자체 합성)이다.
// 종류마다 고리는 하나: 가장 크게 들리는 것의 세기를 쓴다. 들리는 거리와 세기는 추정.
import { distGain } from './sfx-core.js';
import { movers } from '../app-ext/scene-movers.js';
import { NAME as SIREN, memorialSiren } from './memorial-siren.js';

const { hypot, min, max, abs } = Math;
export const HEAR = { train: [15, 420], diesel: [15, 520], bell: [12, 260], boat: [18, 300], wash: [12, 140], work: [8, 160], jets: [25, 320], fountain: [45, 420] };
export const LOOPS = ['jet_idle', 'jet_roar', 'train_electric', 'train_diesel', 'crossing_bell', 'boat_engine', 'boat_wash', 'tractor', 'yard_engine', 'fountain', SIREN];

// 제트 엔진 두 겹: 공회전 울림과 이륙 굉음. k 추력 0..1. 추력이 오르면 울림은 높아지고 굉음에 묻힌다
export const jetMix = k => ({ idle: .34 * (1 - .55 * k), idleRate: .8 + .55 * k, roar: .62 * k ** 1.4, roarRate: .72 + .34 * k });

// h: sfx.js 의 { loop, quiet, ramp, setRate, shot, engine(hz), hiss, thud }
export function createWorldSounds(h, G, src = movers()) {
  let touch = null, horns = new WeakMap(), moving = new Map(), thrust = 0;
  const play = (name, gain, synth, rate, tau = .3) => {
    if (!(gain > .003)) return h.quiet(name);
    const L = h.loop(name, synth); h.ramp(L.g.gain, gain, tau); if (rate) h.setRate(L, rate);
  };
  const loudest = (list, [ref, far], P, level) => { let g = 0, it = null; for (const o of list) { const k = distGain(o.d ?? hypot(o.x - P.x, (o.y ?? P.y) - P.y, o.z - P.z), ref, far) * level(o); if (k > g) { g = k; it = o; } } return [g, it]; };
  return {
    // env: 듣는 자리가 실내, 차 안이면 줄어드는 몫 0..1. 지하철 안이면 0
    step(now, dt, P, env) {
      const m = src.update(now, P), c = m.craft;
      // 여객기(직접 조종, 승객). 추력은 엔진이 도는 만큼 천천히 따라간다
      if (c?.kind === 'jet') {
        thrust += (c.thrust - thrust) * min(1, dt * .9);
        const j = jetMix(thrust); play('jet_idle', j.idle, h.engine(210), j.idleRate, .4); play('jet_roar', j.roar, h.hiss, j.roarRate, .4);
      } else {
        thrust = 0; h.quiet('jet_roar');
        // 탑승구에 선 비행기: 꼬리 보조 동력 장치의 낮은 울림
        const [g] = loudest(m.jets.map(([x, z]) => ({ x, z })), HEAR.jets, P, () => .16); play('jet_idle', g * env, h.engine(210), .62, .8);
      }
      // 한 번 나는 소리는 울리기 전에 받아 둔다(처음부터 표본으로)
      if (c && c.kind !== 'heli') { h.ready('touchdown'); if (c.kind === 'jet') h.ready('gear'); }
      if (m.boats.length || m.ships?.length) h.ready('boat_horn');
      if (m.trains.some(o => o.diesel)) h.ready('train_horn');
      if (c && c.kind !== 'heli') {
        if (c.landed && touch !== c.touch) h.shot('touchdown', c.kind === 'jet' ? min(.9, .45 + abs(c.speed) / 200) : .32, h.thud, c.kind === 'jet' ? 1 : 1.3);
        if (c.gearMove && c.kind === 'jet') h.shot('gear', .4, h.thud);
        touch = c.touch;
      }
      // 열차: 구르는 소리는 속도만큼, 디젤 기관차는 서 있어도 공회전. 다가오는 디젤 열차는 건널목이 울리는 곳에서 기적 한 번
      const [tg, t] = loudest(m.trains, HEAR.train, P, o => min(1, o.v / 32) ** 1.2 * .75); play('train_electric', tg * env, h.hiss, t ? .7 + min(1, t.v / 42) * .5 : 1, .25);
      const D = m.trains.filter(o => o.diesel && o.headOn).map(o => ({ ...o, d: hypot(o.x - P.x, o.z - P.z) }));
      const [dg, l] = loudest(D, HEAR.diesel, P, o => (o.v < o.vmax * .97 && !o.dwell ? .62 : .4)); play('train_diesel', dg * env, h.engine(30), l ? l.dwell ? .8 : .88 + .3 * min(1, l.v / l.vmax) : 1, .5);
      for (const o of D) if (o.v > 5 && o.hd < 400 && !horns.has(o.ref) && m.crossings.some(q => { const dx = q.x - o.x, dz = q.z - o.z, a = dx * o.fx + dz * o.fz; return a > 40 && a < 260 && abs(dx * o.fz - dz * o.fx) < 60; })) {
        horns.set(o.ref, 1); h.shot('train_horn', .55 * distGain(o.d, 40, 700) * env, h.thud);
      }
      const [bell] = loudest(m.crossings, HEAR.bell, P, () => .5); play('crossing_bell', bell * env, h.bell, 0, .08);
      const B = m.ships?.length ? [...m.boats, ...m.ships.map(o => ({ ...o, d: max(0, hypot(o.x - P.x, o.z - P.z) - (o.kind === 'cruise' ? 90 : 10)) }))] : m.boats; // 큰 배는 뱃전까지
      // 배: 정박해 있으면 공회전, 물살은 속도만큼. 떠나는 순간 기적 한 번
      const [bg, b] = loudest(B, HEAR.boat, P, o => (o.kind === 'cruise' ? .4 : .28) + .3 * min(1, o.v / 8)); play('boat_engine', bg * env, h.engine(26), b ? (b.kind === 'cruise' ? .55 : .8) + .35 * min(1, b.v / 8.5) : 1, .6);
      const [wg] = loudest(B, HEAR.wash, P, o => .6 * min(1, o.v / 8.5)); play('boat_wash', wg * env, h.hiss, 0, .6);
      for (const o of B) {
        const was = moving.get(o.id), go = o.v > .8 ? true : o.v < .15 ? false : was; moving.set(o.id, go);
        if (was === false && go) h.shot('boat_horn', .5 * distGain(hypot(o.x - P.x, o.z - P.z), 40, 600) * env, h.thud, o.kind === 'riverBus' ? 1.25 : o.kind === 'cruise' ? .7 : 1);
      }
      // 일하는 차: 밭의 트랙터, 부두의 큰 장비
      const run = m.work.filter(o => o.v > .2), of = k => run.filter(o => o.kind === k);
      const [fg, f] = loudest(of('tractor'), HEAR.work, P, () => .5); play('tractor', fg * env, h.engine(39), f ? .85 + min(.4, f.v / 12) : 1);
      const [yg, y] = loudest(of('yard'), HEAR.work, P, () => .55); play('yard_engine', yg * env, h.engine(28), y ? .7 + min(.5, y.v / 14) : 1);
      // 반포대교 달빛무지개분수: 켜져 있을 때. 다리를 따라 길어서 그 상자까지의 거리로 잰다
      const F = G()?.hanRiver?.fountainMesh; let fd = 1e9;
      if (F?.visible) { if (!F.geometry.boundingBox) F.geometry.computeBoundingBox(); const q = F.geometry.boundingBox, near = (v, a, z) => max(a - v, 0, v - z); fd = hypot(near(P.x, q.min.x, q.max.x), near(P.z, q.min.z, q.max.z)); }
      play('fountain', distGain(fd, ...HEAR.fountain) * .4 * env, h.hiss, 0, .8);
      // 현충일 오전 10시 추념 사이렌
      memorialSiren(play, env, !!G()?.streamer?.korea?.north?.has?.(P.x, P.z));
    },
    stop() { thrust = 0; for (const n of LOOPS) h.quiet(n); },
  };
}
