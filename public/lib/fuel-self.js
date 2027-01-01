// 셀프 주유소 가르기(interact/city-interact.js 주유 값, npc/npc-places.js 주유소 직원이 같이 씀). S = city-interact.json fuelPrice.self
//   이름에 셀프가 있으면 셀프, 없으면 이름 해시가 S.share(전국 셀프 비율 61 %, 2026-07) 안이면 셀프(추정)
export const selfStation = (S, name) => { if (/셀프/.test(name || '')) return true; let h = 2166136261; for (const c of String(name || '')) h = Math.imul(h ^ c.codePointAt(0), 16777619); h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296 < S.share; };
