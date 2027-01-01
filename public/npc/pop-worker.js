// 시민 인구를 만드는 일(서울 6만 명 모형, 서울 밖 지역 인구)을 메인 스레드 밖에서 한다 (번들 밖, npc-sim.js가 띄운다).
// 메인은 만들어진 인구(타입 배열과 색인)를 받아 쓰기만 하므로 화면이 멈추지 않는다.
//   { t: 'seoul', buf, count }                 -> { t: 'seoul', P }
//   { t: 'region', k, cx, cz, RW, O }          -> { t: 'region', k, P | null, nat }
//   { t: 'ps', i }                             -> { t: 'ps', i, rows | null } (전국 페르소나 조각 하나)
import { createPopulation, decodeCapacity } from './citizen-sim.js';
import { regionPopulation } from './region-pop.js';
import { capacityWindow } from './capacity-window.js';

import { populationStream } from './population-stream.js';
const census = populationStream(m => self.postMessage(m));

let PS = null, natSent = false, capacity;

self.onmessage = async ({ data: m }) => {
  if (m.t === 'census') return census(m);
  try {
    if (m.t === 'ps') { const r = await fetch(new URL(`../korea/ps/${m.i}.json`, import.meta.url)); self.postMessage({ t: 'ps', i: m.i, rows: r.ok ? await r.json() : null }); return; } // 전국 페르소나 조각 (npc-sim personaFor)
    if (m.t === 'seoul') { PS = createPopulation(decodeCapacity(m.buf), { count: m.count, seed: 2026 }); self.postMessage({ t: 'seoul', P: PS }); return; }
    if (m.t === 'cancelRegion') return capacity?.cancel();
    if (m.t === 'region') {
      const data = await (capacity ||= capacityWindow(16)).prepare(m);
      if (!data) return;
      const { KR, tile, retry } = data;
      const O = m.O, P = regionPopulation(KR, m.cx, m.cz, { RW: m.RW, toLL: (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx], skip: (x, z) => !!PS?.idx.has(x + ',' + z), tile });
      self.postMessage({ t: 'region', k: m.k, seq: m.seq, P, retry, nat: natSent ? null : KR.nat }); natSent = true;
    }
  } catch { self.postMessage({ t: m.t, k: m.k, seq: m.seq, i: m.i, P: null, rows: null, retry: true }); }
};
