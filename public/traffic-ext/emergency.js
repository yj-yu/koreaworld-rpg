// 지방 응급 출동(Vite 번들 밖, src/traffic/index.js가 지방 도로망이 있을 때 불러 씀). 거점: public/data/emergency-kr.bin(scripts/bake-regional-emergency.mjs,
// OSM 소방서와 응급 병원, 추정). 플레이어 120~850 m 안 거점(출동 차는 900 m까지 유지)에서 3~5분(추정 게임 간격)마다 한 번, 소방서는 구급차 65 %, 소방차 35 %, 병원은 구급차를
// 내보낸다. 차는 기존 ambulance, firetruck 교통 차(새 차종,DC 없음)이고 경광등(sr)을 켠 채 거점 앞 차도 가장자리에서 출발한다.
// 첫 출동은 지방 도착 20~60초 뒤. 출동이 실패하면(근처 차도, 쓸 차 없음) 10초 뒤 다른 거점으로 다시 고른다.
// murmur3 마무리 섞기: 연달은 작은 번호(출동 순번)에도 고르게 퍼진다
const H = (a, b) => { let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77) ^ 0x2545f491) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 8) / 16777216; };

export function decodeEmergency(b) {
  const v = new DataView(b), n = v.getUint32(4, true), out = [];
  if (v.getUint32(0, true) !== 0x524b4d45) return out;
  for (let i = 0; i < n; i++) { const o = 8 + i * 9; out.push([v.getFloat32(o, true), v.getFloat32(o + 4, true), v.getUint8(o + 8)]); }
  return out;
}

// 서울 거점: public/data/seoul-bases.json(scripts/bake-seoul-bases.mjs)의 소방서, 119안전센터(1)와 응급실 병원(2).
// 예전 형식(public/data/seoul-emergency.json, Overture)은 fire 중 소방서, 119안전센터 이름만(가게, '앞', '옆', 상황실, 행정과, 대기실, 해양경찰은 뺀다), 150 m 안 중복은 하나.
// [x, z, 1 | 2] (origin: manifest.origin)
export function seoulBases(j, O) {
  if (j?.cols?.[1] === 'x') return [...j.fire.map(b => [b[1], b[2], 1]), ...j.hospital.map(b => [b[1], b[2], 2])];
  const out = [];
  for (const [name, la, lo] of j?.fire || []) {
    const nm = String(name).replace(/\s/g, '');
    if (!/소방서|119안전센/.test(nm) || /앞$|옆|구두|상황실|행정과|대기실|해양/.test(nm) || !Number.isFinite(la) || !Number.isFinite(lo)) continue;
    const x = (lo - O.lon) * O.kx, z = -(la - O.lat) * O.kz;
    if (!out.some(b => Math.hypot(b[0] - x, b[1] - z) < 150)) out.push([x, z, 1]);
  }
  return out;
}

// 시간대별 출동 몫(%, 두 시간 칸 0~2시부터): 서울 119 구급 이송 2012(서울시 소방재난본부 이용실적 조사, 내 손안에 서울)의 위 세 칸
// 8~10시 10.5, 10~12시 9.6, 20~22시 9.5만 실제 값이고 나머지 칸(새벽이 가장 적음)은 합 100에 맞춘 추정. 출동 사이 간격을 평균 칸 대비 이 몫으로 나눔
export const EMG_HOUR = [8, 6, 5, 7.5, 10.5, 9.6, 9.2, 9, 9, 9.3, 9.5, 7.4];
export const emgK = h => { const a = ((Number(h) % 24) + 24) % 24; return Number.isFinite(a) ? EMG_HOUR[Math.floor(a / 2)] * EMG_HOUR.length / 100 : 1; };
const hourNow = () => { const g = globalThis.__game, c = Number.isFinite(g?.hour) ? g.hour : g?.clockH?.(); return Number.isFinite(c) ? c : new Date(Date.now() + 9 * 36e5).getUTCHours(); };

// 소방서 출동 가운데 소방차 몫 FIRE_SHARE(추정)를 달마다 주택 화재 몫으로 곱함: 행정안전부 재난안전분석 2026-01호(2022~2024 주택 화재 31,509건)의
// 1월 3,235, 12월 3,149, 3월 2,732, 11월 2,674건만 실제 값이고 나머지 여덟 달은 남은 건수를 고르게 나눔(추정)
export const FIRE_SHARE = 0.35, FIRE_MONTH = { 1: 3235, 3: 2732, 11: 2674, 12: 3149 }, FIRE_TOTAL = 31509;
export const fireK = m => { const k = FIRE_MONTH[m] ?? (FIRE_TOTAL - Object.values(FIRE_MONTH).reduce((a, b) => a + b, 0)) / (12 - Object.keys(FIRE_MONTH).length); return Number.isInteger(m) && m >= 1 && m <= 12 ? k * 12 / FIRE_TOTAL : 1; };
const monthNow = () => { const m = globalThis.__game?.month; return Number.isInteger(m) ? m : new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1; };

// bases: 거점 배열을 주는 약속(서울), 없으면 지방 emergency-kr.bin
export function createEmergency({ assetUrl, bases = null }) {
  let B = null, next = NaN, n = 0;
  const stats = { bases: 0, runs: 0, ambulance: 0, firetruck: 0, failed: 0, noRoad: 0, busy: 0, last: null };
  (bases || fetch(assetUrl('data/emergency-kr.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => (b ? decodeEmergency(b) : null)))
    .then(b => { if (b) { B = b; stats.bases = B.length; } }).catch(() => {});
  return {
    stats, get bases() { return B; },
    // 지금 출동할 거점: { x, z, base: 1 소방서 | 2 병원, kind: 'ambulance' | 'firetruck' } 또는 null
    due(now, px, pz) {
      if (!B) return null;
      if (!(next > 0)) next = now + 20 + 40 * H(Math.round(px), Math.round(pz));
      if (now < next) return null;
      const C = B.filter(([x, z]) => { const d2 = (x - px) ** 2 + (z - pz) ** 2; return d2 > 14400 && d2 < 722500; });
      if (!C.length) { next = now + 10; return null; }
      const r = H(++n, Math.round(now)), [x, z, base] = C[Math.floor(r * C.length)];
      return { x, z, base, kind: base === 1 && H(n, Math.round(now) + 7) < FIRE_SHARE * fireK(monthNow()) ? 'firetruck' : 'ambulance', at: now };
    },
    // traffic가 출동을 내보냈는지 알려 줌
    done(run, ok) {
      if (ok) { stats.runs++; stats[run.kind]++; stats.last = run; next = run.at + (180 + 120 * H(n, Math.round(run.at) + 11)) / emgK(hourNow()); } /* 새벽엔 뜸하고 아침, 저녁엔 잦음 */
      else { stats.failed++; stats[ok === 0 ? 'noRoad' : 'busy']++; next = run.at + 10; }
    },
  };
}
