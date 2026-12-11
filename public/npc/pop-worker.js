// 시민 인구를 만드는 일(서울 6만 명 모형, 서울 밖 지역 인구)을 메인 스레드 밖에서 한다 (번들 밖, npc-sim.js가 띄운다).
// 메인은 만들어진 인구(타입 배열과 색인)를 받아 쓰기만 하므로 화면이 멈추지 않는다.
//   { t: 'seoul', buf, count }                 -> { t: 'seoul', P }
//   { t: 'region', k, cx, cz, RW, O }          -> { t: 'region', k, P | null, nat }
//   { t: 'ps', i }                             -> { t: 'ps', i, rows | null } (전국 페르소나 조각 하나)
import { createPopulation, decodeCapacity } from './citizen-sim.js';
import { buildKR, decodeKCap, tilesFor, regionPopulation } from './region-pop.js';

let PS = null, KR = null, krP = null, natSent = false;
const kc = new Map(), getJ = u => fetch(new URL(u, import.meta.url)).then(r => r.json());
const loadKR = () => krP ||= Promise.all([getJ('../data/gov/korea-gov.json'), getJ('../data/economy/national.json'), getJ('../data/korea-demography.json'), getJ('../data/npc/korea-capacity.json').catch(() => null)])
  .then(([g, n, d, x]) => { KR = buildKR(g, n, d, x); });
const tile = async k => {
  if (kc.has(k)) return;
  try {
    const r = await fetch(new URL(`../korea/cp_${k}.bin`, import.meta.url));
    kc.set(k, r.ok ? decodeKCap(await new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()) : new Map());
  } catch { kc.set(k, new Map()); }
  if (kc.size > 16) kc.delete(kc.keys().next().value);
};

self.onmessage = async ({ data: m }) => {
  try {
    if (m.t === 'ps') { const r = await fetch(new URL(`../korea/ps/${m.i}.json`, import.meta.url)); self.postMessage({ t: 'ps', i: m.i, rows: r.ok ? await r.json() : null }); return; } // 전국 페르소나 조각 (npc-sim personaFor)
    if (m.t === 'seoul') { PS = createPopulation(decodeCapacity(m.buf), { count: m.count, seed: 2026 }); self.postMessage({ t: 'seoul', P: PS }); return; }
    if (m.t === 'region') {
      await loadKR(); const keys = tilesFor(KR, m.cx, m.cz, m.RW); await Promise.all(keys.map(tile));
      const O = m.O, P = regionPopulation(KR, m.cx, m.cz, { RW: m.RW, toLL: (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx], skip: (x, z) => !!PS?.idx.has(x + ',' + z), tile: k => kc.get(k) });
      self.postMessage({ t: 'region', k: m.k, P, nat: natSent ? null : KR.nat }); natSent = true;
    }
  } catch { self.postMessage({ t: m.t, k: m.k, i: m.i, P: null, rows: null }); }
};
