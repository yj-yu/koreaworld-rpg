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

export function createEmergency({ assetUrl }) {
  let B = null, next = NaN, n = 0;
  const stats = { bases: 0, runs: 0, ambulance: 0, firetruck: 0, failed: 0, noRoad: 0, busy: 0, last: null };
  fetch(assetUrl('data/emergency-kr.bin')).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => { if (b) { B = decodeEmergency(b); stats.bases = B.length; } }).catch(() => {});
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
      return { x, z, base, kind: base === 1 && H(n, Math.round(now) + 7) < 0.35 ? 'firetruck' : 'ambulance', at: now };
    },
    // traffic가 출동을 내보냈는지 알려 줌
    done(run, ok) {
      if (ok) { stats.runs++; stats[run.kind]++; stats.last = run; next = run.at + 180 + 120 * H(n, Math.round(run.at) + 11); }
      else { stats.failed++; stats[ok === 0 ? 'noRoad' : 'busy']++; next = run.at + 10; }
    },
  };
}
