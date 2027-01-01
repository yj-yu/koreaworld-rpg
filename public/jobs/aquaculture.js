// 지방 양식 직업: 기존 어항과 공개 수산시장을 사용한다.
// 검증된 위치 provider가 없거나 어항에서 멀면 시작할 수 없으며 임의 시설을 만들지 않는다.
import { createCatchBatch, settleCatchBatch } from './fishery.js';
import { worth, SEC } from './pay.js';

export const RULE = Object.freeze({
  stages: ['양식 시작', '성장 관리', '수확', '지역 시장 배송'],
  seconds: [12, 36, 8],
  species: '전복',
  harvestKg: [18, 42],
  berthReach: 60,
  deliveryReach: 32,
});
const MARKETS = [
  ['market:wando-central', '완도중앙시장', 34.314335, 126.755155],
  ['market:wando-traditional', '완도전통시장', 34.316170, 126.748019],
  ['market:yeosu-seafood', '(주)여수수산시장', 34.738119, 127.731754],
  ['market:mokpo-seafood', '목포종합수산시장', 34.787816, 126.389837],
];
const point = p => p && Number.isFinite(p.x) && Number.isFinite(p.z) && typeof p.id === 'string' && p.id && typeof p.source === 'string' && p.source;
const tr = (key, value) => (globalThis.__i18n?.tr?.(key) ?? key).replace('{0}', String(value));

export function resolveSites(game, position) {
  const berth = game?.portBoats?.nearest?.(position.x, position.z, 1)?.[0];
  const distance = berth && Math.hypot(berth.x - position.x, berth.z - position.z);
  const toXZ = game?.streamer?.korea?.toXZ || game?.korea?.toXZ || game?.toXZ;
  if (!Number.isFinite(distance) || distance > RULE.berthReach) return null;
  // The live game exposes the projection origin, but not main.js's local toXZ.
  const o = game?.manifest?.origin;
  if (!toXZ && !(o?.kx > 0 && o.kz > 0)) return null;
  const projected = MARKETS.map(([id, name, lat, lon]) => {
    const result = toXZ ? toXZ(lat, lon) : [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz];
    const x = Array.isArray(result) ? result[0] : result?.x;
    const z = Array.isArray(result) ? result[1] : result?.z;
    return Number.isFinite(x) && Number.isFinite(z) ? { id, name, x, z, source: 'daily-markets:jn' } : null;
  }).filter(Boolean).sort((a, b) => Math.hypot(berth.x - a.x, berth.z - a.z) - Math.hypot(berth.x - b.x, berth.z - b.z));
  const market = projected[0];
  return market ? { farm: { id: 'port:' + berth.i, x: berth.x, z: berth.z, source: 'reusable-kr-fishing-ports' }, market } : null;
}

export function startShift({ id = 'aquaculture:shift', farm, market, day = 0 } = {}) {
  if (!point(farm) || !point(market) || !Number.isFinite(day)) return null;
  return { id: String(id), farmId: farm.id, farm: { id: farm.id, x: farm.x, z: farm.z, source: farm.source }, marketId: market.id, market: { id: market.id, name: market.name, x: market.x, z: market.z, source: market.source }, day, stage: 0, elapsed: 0, totalKg: 0, batch: null, finished: false };
}

export function advanceShift(state, seconds) {
  if (!state || state.finished || state.stage >= 3 || !Number.isFinite(seconds) || seconds < 0) return state;
  state.elapsed += seconds;
  while (state.stage < 3 && state.elapsed >= RULE.seconds[state.stage]) {
    state.elapsed -= RULE.seconds[state.stage];
    state.stage++;
    if (state.stage === 3) {
      const span = RULE.harvestKg[1] - RULE.harvestKg[0];
      state.totalKg = RULE.harvestKg[0] + ((Math.abs(Math.trunc(state.farm.x)) + Math.abs(Math.trunc(state.farm.z)) + state.day) % (span + 1));
      state.batch = createCatchBatch({ id: state.id, source: 'aquaculture', portId: state.farmId, catchRows: [{ species: RULE.species, kg: state.totalKg }], totalKg: state.totalKg });
    }
  }
  return state;
}

export function deliverShift(state, position, now = Date.now()) {
  if (!state?.batch || state.finished || state.stage !== 3 || !position ||
      !Number.isFinite(position.x) || !Number.isFinite(position.z) ||
      Math.hypot(position.x - state.market.x, position.z - state.market.z) > RULE.deliveryReach) return null;
  const sale = settleCatchBatch(state.batch, { base: worth('aquaculture', SEC.aquaculture()) * state.totalKg / 50, buyer: 'regional-market', now });
  state.finished = true; state.stage = 4; return sale;
}

export function recordShift(state) {
  if (!state || typeof state !== 'object') return null;
  return JSON.parse(JSON.stringify(state));
}

export function restoreShift(saved) {
  if (!saved || typeof saved.id !== 'string' || !saved.farm || !saved.market ||
      saved.farmId !== saved.farm.id || saved.marketId !== saved.market.id ||
      !point(saved.farm) || !point(saved.market) ||
      !Number.isInteger(saved.stage) || saved.stage < 0 || saved.stage > 4 ||
      !Number.isFinite(saved.elapsed) || saved.elapsed < 0) return null;
  return recordShift(saved);
}

export function create(c, D) {
  let state = null, stopped = false, lastReady = null, lastShown = null, lastProbe = 0, lastX = NaN, lastZ = NaN;
  const me = () => D.me();
  const probe = () => {
    if (stopped || state) return lastReady;
    const p = me(), moved = Number.isFinite(lastX) && Math.hypot(p.x - lastX, p.z - lastZ) > 12;
    if (lastReady === null || moved || Date.now() - lastProbe >= 1000) {
      lastProbe = Date.now(); lastX = p.x; lastZ = p.z; lastReady = !!resolveSites(globalThis.__game, p);
    }
    return lastReady;
  };
  const rest = () => {
    if (!state) {
      const ready = probe();
      return { name: '양식장 작업자', line: ready ? '지역 양식 작업을 시작하세요' : '어항 찾기', acts: ready ? [['start', '양식 시작', start]] : [] };
    }
    if (state.stage === 3) return { name: '지역 시장 배송', line: tr('{0}kg을 지역 시장으로 직접 운송하세요', state.totalKg) + ' - ' + state.market.name, x: state.market.x, z: state.market.z, acts: [['deliver', '배송 완료', deliver]] };
    return { name: '양식장 작업자', line: tr('{0} 중', RULE.stages[Math.min(state.stage, 3)]), x: state.farm.x, z: state.farm.z };
  };
  const start = () => {
    if (stopped || state) return;
    const selected = resolveSites(globalThis.__game, me());
    if (!selected) { lastReady = null; D.say('어항 찾기'); return; }
    state = startShift({ id: 'aquaculture:' + D.count + ':' + selected.farm.id, farm: selected.farm, market: selected.market, day: Math.floor(Date.now() / 864e5) });
    lastReady = true; lastShown = true; D.here(); D.show(rest());
  };
  const deliver = () => {
    if (!state) return;
    const sale = deliverShift(state, me());
    if (!sale) { D.say('지역 시장 배송'); return; }
    state = null; D.done({ base: sale.base, xp: 180, text: sale.text });
  };
  return {
    rest,
    step(dt) {
      if (!state && !stopped) {
        const ready = probe();
        if (ready !== lastShown) { lastShown = ready; D.show(rest()); }
        return;
      }
      if (stopped || state.stage >= 3) return;
      const p = me();
      if (!(Math.hypot(p.x - state.farm.x, p.z - state.farm.z) <= RULE.berthReach)) return;
      const before = state.stage; advanceShift(state, dt);
      if (state.stage !== before) D.show(rest());
    },
    stop() { stopped = true; state = null; },
    get shift() { return state; },
  };
}
