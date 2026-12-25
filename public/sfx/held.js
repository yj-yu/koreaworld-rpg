// 다른 모듈이 하는 동안만 나는 고리 소리: 들것 바퀴, 윈치, 후진 경고음, 심전도, 에스컬레이터 등. 쓰는 쪽은 그동안 화면마다 부르기만 하고, 부르지 않으면 저절로 멎는다.
//   globalThis.__koopSfx?.hold?.(이름, 크기, x, z, { rate 재생 속도, ref 온전히 들리는 거리 m, far 들리지 않는 거리 m })
// 이름마다 고리는 하나이고 가장 크게 들리는 자리를 낸다. 내 차의 불처럼 sfx.js가 직접 다루는 같은 이름의 고리와는 따로 돈다. 표본이 아직 없으면 받는 동안 조용하다(합성으로 채우지 않는다).
import { distGain } from './sfx-core.js';

/** 부르기를 멈춘 뒤 이만큼 지나면 멎는다(ms): 매 화면 돌지 않는 모듈도 끊기지 않게 */
export const LINGER = 250;

// h: sfx.js의 { sample, loop(이름, 합성, 열쇠), quiet, ramp, setRate, listener() -> { x, z, env } }
export function createHeld(h) {
  const held = new Map();
  return {
    hold(name, gain = .3, x, z, { rate = 1, ref = 8, far = 120 } = {}) {
      const L = h.listener(); if (!L || !(gain > 0)) return;
      const v = Number.isFinite(x) ? gain * distGain(Math.hypot(x - L.x, z - L.z), ref, far) * L.env : gain;
      if (!(v > .003) || !h.sample(name)) return;
      let e = held.get(name); if (!e) held.set(name, e = { next: 0, rate: 1, now: 0, at: 0 });
      if (v > e.next) { e.next = v; e.rate = rate; }
    },
    step(now) {
      for (const [name, e] of held) {
        const key = 'held_' + name;
        if (e.next > 0) { e.now = e.next; e.next = 0; e.at = now; const L = h.loop(name, null, key); h.ramp(L.g.gain, e.now, .08); h.setRate(L, e.rate); }
        else if (now - e.at > LINGER) { h.quiet(key); held.delete(name); }
      }
    },
    clear() { held.clear(); },
  };
}
