// 서울 밖 도시의 합성 인구 (번들 밖, public/npc/npc-sim.js와 scripts/bake-korea-pulses.mjs가 함께 쓴다).
// 플레이어 주변 창(RW x RW 개 500 m 청크)의 생활 수용력을 만든 뒤 서울과 같은 인구 모형(citizen-sim.js createPopulation)을 돌린다.
//   1순위: 실제 건물에서 구운 청크 수용력(public/korea/cp_*.bin, scripts/bake-korea-capacity.mjs). 시군구 인구와 시도 고용에 맞춘 추정치
//   대안: 그 자료를 못 읽으면 시군구 인구를 중심 둘레 가우스 커널로 펼친다(폭은 면적에서, 일자리는 더 좁게)
// 역할 비율은 시도 고령, 유소년 비율(public/data/korea-demography.json)을 서울과 견줘 조정하고, 업종과 월급은 전국 경제(economy/national.json).
import { createPopulation, ROLE, ROLE_MIX } from './citizen-sim.js';

export const KCAP_MAGIC = 0x5041434b;
const provOf = u => (u.short === '전남광주' ? (u.type === '구' ? '광주' : '전남') : u.short);

// g = korea-gov.json, n = economy/national.json, d = korea-demography.json, idx = npc/korea-capacity.json(선택)
export function buildKR(g, n, d, idx = null) {
  const pv = d.provinces, pr = d.scenarios?.baseline?.prov || [], s0 = pv.indexOf('서울');
  const jr = n.gus.map((_, k) => { let e = 0; for (let s = 0; s < n.sectors.length; s++) e += n.E0[k * n.sectors.length + s]; return e / Math.max(1, n.gu[k].residents); });
  const units = g.units.map(u => {
    const prov = provOf(u), pi = pv.indexOf(prov), ni = n.gus.indexOf(prov);
    return { ...u, prov, pi, jr: jr[ni] || 0.5, sig: Math.min(12, Math.max(1.2, Math.sqrt(u.area / Math.PI) * 0.5)) };
  });
  const mixOf = pi => {
    const a = pr[pi], b = pr[s0]; if (!a || !b) return ROLE_MIX;
    const kid = (a.share0to14?.[0] ?? 0.1) / (b.share0to14?.[0] || 0.1), old = a.share65[0] / b.share65[0], m = ROLE_MIX.slice();
    m[ROLE.CHILD] *= kid; m[ROLE.STUDENT] *= kid; m[ROLE.RETIREE] *= old; const t = m.reduce((x, y) => x + y, 0); return m.map(v => v / t);
  };
  const tiles = idx ? new Set(Array.from({ length: idx.tiles.length >> 1 }, (_, i) => idx.tiles[2 * i] + '_' + idx.tiles[2 * i + 1])) : null;
  return { units, mixOf, nat: n, tiles };
}

// 풀린 cp 타일 바이트 -> Map(slot -> [res, jobs, stu, retail, leisure])
export function decodeKCap(ab) {
  const dv = new DataView(ab), m = new Map();
  if (dv.byteLength < 8 || dv.getUint32(0, true) !== KCAP_MAGIC) return m;
  const n = dv.getUint16(4, true);
  for (let k = 0; k < n; k++) { const o = 8 + k * 16; m.set(dv.getUint16(o, true), [dv.getUint32(o + 2, true), dv.getUint32(o + 6, true), dv.getUint16(o + 10, true), dv.getUint16(o + 12, true), dv.getUint16(o + 14, true)]); }
  return m;
}

// 창에 필요한 cp 타일 키 목록 (KR.tiles에 있는 것만)
export function tilesFor(KR, cx, cz, RW) {
  if (!KR.tiles) return [];
  const out = [];
  for (let gz = (cz - RW / 2) >> 5; gz <= (cz + RW / 2 - 1) >> 5; gz++) for (let gx = (cx - RW / 2) >> 5; gx <= (cx + RW / 2 - 1) >> 5; gx++) { const k = gx + '_' + gz; if (KR.tiles.has(k)) out.push(k); }
  return out;
}

/**
 * 창 중심 청크(cx, cz) 둘레의 지역 인구. o: { RW, toLL(x, z) -> [lat, lon], skip(tx, tz) 서울 청크, tile(key) -> Map 또는 undefined, count, seed }
 * KR.tiles가 있으면 실제 건물 수용력(없는 청크는 0), 없으면 커널. 반환: 인구 P (P.region에 장소 목록과 이름) 또는 null
 */
export function regionPopulation(KR, cx, cz, o) {
  const RW = o.RW || 28, [la, lo] = o.toLL(cx * 500, cz * 500), cs = Math.cos(la * Math.PI / 180);
  const near = KR.units.filter(u => u.short !== '서울' && Math.abs(u.lat - la) < 0.25 + RW * 0.0045 && Math.abs(u.lon - lo) < 0.3 + RW * 0.0056);
  if (!near.length) return null;
  const n = RW * RW, c = { n, estimated: true, tx: new Int16Array(n), tz: new Int16Array(n), res: new Float32Array(n), jobs: new Float32Array(n), stu: new Float32Array(n), retail: new Float32Array(n), leisure: new Float32Array(n) };
  const real = !!KR.tiles, unitOf = new Int16Array(n).fill(-1), pw = new Map();
  for (let j = 0; j < n; j++) {
    const x = cx - RW / 2 + (j % RW), z = cz - RW / 2 + Math.floor(j / RW); c.tx[j] = x; c.tz[j] = z;
    if (o.skip?.(x, z)) continue; // 서울 청크는 서울 인구가 맡는다
    const [a, b] = o.toLL((x + 0.5) * 500, (z + 0.5) * 500);
    let bu = -1, bd = 1e9; for (let q = 0; q < near.length; q++) { const u = near[q], d = (a - u.lat) ** 2 + ((b - u.lon) * cs) ** 2; if (d < bd) { bd = d; bu = q; } }
    unitOf[j] = bu;
    if (real) {
      const T = o.tile(((x >> 5) + '_' + (z >> 5))), r = T?.get(((z & 31) << 5) | (x & 31));
      if (r) { c.res[j] = r[0]; c.jobs[j] = r[1]; c.stu[j] = r[2]; c.retail[j] = r[3]; c.leisure[j] = r[4]; }
    } else {
      let r = 0, w = 0, st = 0;
      for (const u of near) {
        const dy = (a - u.lat) * 111, dx = (b - u.lon) * 111 * cs, d2 = dx * dx + dy * dy, s2 = u.sig * u.sig, sj = s2 * 0.36;
        r += u.pop / (2 * Math.PI * s2) * Math.exp(-d2 / (2 * s2)) * 0.25; st += u.pop / (2 * Math.PI * s2 * 0.64) * Math.exp(-d2 / (2 * s2 * 0.64)) * 0.25 * 0.15;
        w += u.pop * u.jr / (2 * Math.PI * sj) * Math.exp(-d2 / (2 * sj)) * 0.25;
      }
      c.res[j] = r; c.jobs[j] = w; c.stu[j] = st; c.retail[j] = w * 0.02 + r * 0.004; c.leisure[j] = r * 0.003 + 0.5;
    }
    if (c.res[j] > 0 && bu >= 0) pw.set(near[bu].pi, (pw.get(near[bu].pi) || 0) + c.res[j]);
  }
  const tot = c.res.reduce((x, y) => x + y, 0); if (!(tot > 50)) return null;
  const pi = [...pw].sort((x, y) => y[1] - x[1])[0]?.[0] ?? -1;
  const RP = createPopulation(c, { count: o.count || Math.max(3000, Math.min(12000, Math.round(tot / 150))), seed: o.seed ?? ((2026 + cx * 7919 + cz * 104729) >>> 0), roleMix: KR.mixOf(pi) });
  const places = near.map(u => ({ lat: u.lat, lon: u.lon, gu: u.prov, name: u.name, prov: u.prov }));
  const top = near.slice().sort((x, y) => ((x.lat - la) ** 2 + ((x.lon - lo) * cs) ** 2) - ((y.lat - la) ** 2 + ((y.lon - lo) * cs) ** 2))[0];
  RP.region = { k: cx + ',' + cz, places, label: `${top.prov} ${top.name}`, prov: top.prov, real, unitOf, near };
  RP.tag = 'r' + cx + ',' + cz;
  return RP;
}
