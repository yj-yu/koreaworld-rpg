// 주차 자리 고르기 (번들 밖, src/traffic/index.js refreshParked 가 30 m 움직일 때마다 부른다; 번들 줄이기 2026-12-19).
// 예전에 refreshParked 안에 있던 코드를 그대로 옮겼다: 길가 주차 타일, 지방 아파트 주차칸, 학교 버스, 휴게소와 역 주차장 배우,
// 플레이어가 훔친 차 자리. 결과는 차종(PK_K 순서)별 후보 [거리 가중, x, z, yaw, y, 표시, 배우, 아파트 칸, 차고] 배열과 아파트 칸 수.
import { blocksGasanEntry } from '../structs/parking-b1.js';
import { distance, nearby } from '../airports/layout.js';
import { LANES, laneDistance } from '../props-ext/market-lanes.js';
// no parked car under the roof of a covered market street (Seoul spots only)
const inMarket = (x, z) => LANES.some(l => laneDistance(x, z, l.line) < l.w / 2);
const { floor: Mfloor, round: Mround, atan2: Matan2, hypot: Mhypot } = Math;
// 활주로와 계류장 포장이 옛 서비스 도로를 지운 자리에는 길가 주차도 없다.
const onAirfield = (x, z) => { const a = nearby(x, z, 0); return !!a && distance(a.area, x, z) < 1; };
// real parking lots outside Seoul (data/parking-std, national parking standard data): their module arrives with the first such tile
let PL = null, plP = null;
// hours of the buses at the ends of village lines (turn-veh, depot-veh-3): the same way, with the first such tile
let halt = null, haltP = null;
export function parkedSpots(C) {
  const { PK_K, krN, eachNear, edgeBuckets, px, pz, edges, E0, nodes, pkT, pkL, assetUrl, dirty, eve, hagwonNear, hashSeed, CF, pkClr, pkBed, pkN, unseen, scene, STALL_Q, hr, sOff, pkYM, RST, LG, simTime, parked } = C;
    const best = PK_K.map(() => []);
    // [BLDG-B] regional roadside spots (parking-kr) keep 10 m from junctions of the live regional graph (no parking within 5 m of an
    // intersection, plus half a car): cars turning onto the road swing wide over the shoulder there and drove through parked cars
    // (Daegu Banwoldang). Junction = a regional node with 3 or more outgoing edges; re-run after every regional rebuild (pkX = NaN).
    const JN = [];
    if (krN) {
      const seen = new Set();
      eachNear(edgeBuckets, Mfloor(px / 250), Mfloor(pz / 250), id => {
        const e = edges[id];
        if (id < E0 || e.dead) return;
        for (const n of [e.u, e.v]) if (!seen.has(n)) { seen.add(n); const N = nodes[n]; if (N?.[3].length >= 3) JN.push(N[0], N[1]); }
      }, 1);
    }
    const nearJn = (x, z) => { for (let i = 0; i < JN.length; i += 2) if ((JN[i] - x) ** 2 + (JN[i + 1] - z) ** 2 < 100) return true; return false; };
    // 타일 한 변: 골목 주차 2km, 나머지 6km(파일 수 줄임), 좌표 단위는 한 변/40000(0.05m, 0.15m)
    // [BLDG-A] share-veh (V34): car-share stalls in regional KTX station lots; the kind byte's top bit (0x80) marks a share car (generic livery)
    // [BLDG-A] V70 term-veh: taxi ranks at intercity terminals with no named stop (Busan Seobu), kind 9 like rest-veh
    // [BLDG-A] V78 depot-veh-2: more regional bus depots (scripts/bake-bus-depots-2.mjs), kind 14 at night like depot-veh; entry flag c[8]
    // works-veh: mixers (kind 12) in the yards of concrete plants (scripts/bake-rural-works.mjs, places estimated)
    // turn-veh, depot-veh-3: buses (kind 14) at the ends of village lines and in depots without an OSM lot, by day too (scripts/bake-bus-termini.mjs, estimated)
    // parking-std: stalls of real lots (scripts/bake-parking-standard.mjs; stall places estimated). PL.keep fills them by the lot's hours,
    //   PL.override lets the real record replace the roadside estimate around it (traffic-ext/parking-lots.js)
    PL?.begin(C);
    for (const D of ['parking', 'parking-kr', 'site-veh', 'rest-veh', 'tour-veh', 'share-veh', 'site-big', 'depot-veh', 'term-veh', 'depot-veh-2', 'works-veh', 'turn-veh', 'depot-veh-3', 'parking-std']) for (let T = D == 'parking' ? 2000 : 6000, q = T / 4e4, X = Mfloor((px - 200) / T); X <= Mfloor((px + 200) / T); X++) for (let Z = Mfloor((pz - 200) / T); Z <= Mfloor((pz + 200) / T); Z++) {
      const k = D + X + ',' + Z, t = pkT.get(k);
      if (t === undefined && pkL[D]?.has(X + '_' + Z)) { pkT.set(k, null); fetch(assetUrl(`data/${D}/p_${X}_${Z}.bin`)).then(r => (r.ok ? r.arrayBuffer() : null)).then(b => { pkT.set(k, b && b.byteLength >= 8 && new DataView(b).getUint32(0, true) === 0x4b504c41 && new DataView(b)); dirty(); }).catch(() => {}); }
      if (!t) continue;
      const std = D === 'parking-std';
      if (std && !PL) { plP ||= import('./parking-lots.js').then(m => { PL = m; dirty(); }, () => {}); continue; }
      if (std) PL.tile(t, X, Z);
      const halts = D === 'turn-veh' || D === 'depot-veh-3';
      if (halts && !halt) { haltP ||= import('../countryside/termini/waiting.js').then(m => { halt = m; dirty(); }, () => {}); continue; }
      for (let i = 0, n = t.getUint32(4, true); i < n; i++) {
        const o = 8 + i * 6, x = X * T + t.getUint16(o, true) * q, dx = x - px;
        // A 6 km tile can hold thousands of stalls. Only cars inside 170 m
        // can enter best, so reject the rest before the nine-bucket evening search.
        if (dx <= -170 || dx >= 170) continue;
        const z = Z * T + t.getUint16(o + 2, true) * q, d = dx * dx + (z - pz) ** 2;
        if (!(d < 28900)) continue;
        if (D === 'parking' && blocksGasanEntry(x, z)) continue;
        const kb = t.getUint8(o + 5) & 127;
        // [BLDG-A] V48 in the evening 30 % of roadside car spots within 150 m of a hagwon hub hold a yellow hagwon van (kind 15) instead
        const kj = eve && D === 'parking-kr' && kb < 6 && hagwonNear(x, z) && hashSeed(Mround(x * 4) + 11, Mround(z * 4)) < 0.3 ? 15 : kb;
        if (!((D === 'parking-kr' || std) && nearJn(x, z)) && (!CF || D === 'parking' || CF.parkOk(x, z)) && !((D === 'parking' || D === 'parking-kr' || std) && (pkClr(x, z) || onAirfield(x, z))) && !pkBed(x, z) && !(D === 'parking' && inMarket(x, z)) && (halts ? halt.stands(D, x, z, hr, hashSeed) : kb === 11 ? !pkN : kb === 10 || kb === 14 ? pkN : true) && (!std || PL.keep(t, X, Z, i, x, z, C))) best[kj]?.push([unseen(x, z, px, pz) ? d * 4 : d, x, z, t.getUint8(o + 4) * Math.PI / 128, undefined, t.getUint8(o + 5) >> 7, undefined, D === 'parking-kr' || std, D === 'depot-veh-2' || D === 'depot-veh-3', std]);
      }
    }
    if (PL) PL.override(best, C);
    // [BLDG-A] regional apartment complex stalls (public/props/apt-grounds.js scene.userData.aptStalls, procedural estimate): a stable
    // per-stall hash keeps 85 % filled at night and 35 % by day (estimated: residents home at night), kinds by a second hash (sedan 30 %,
    // large sedan, SUV, mid SUV, small car 15 % each, van 10 %), placed head-in at the stall's asphalt top. Same slots as roadside spots,
    // plus PK_A more per car kind while stalls are handed over (desktop 12, low spec 0): a big complex has 150+ stalls within 60 m.
    const AS = krN ? scene?.userData?.aptStalls : null; let pkAN = 0;
    if (AS) for (const arr of AS.values()) for (const s of arr) {
      // [BLDG-A] V70 terminal coach bays (block-yards '#bays', k 11): a coach stands in a bay by a stable per-bay hash under TERM_BAY[hour]
      if ((s.x - px) ** 2 + (s.z - pz) ** 2 < 28900 && pkBed(s.x, s.z)) continue;
      // [BLDG-A] V92 the same for the harbour truck lanes (k 6, 10) and taxi ranks (k 9), by their own hour share (STALL_Q)
      const sq = STALL_Q[s.k];
      if (sq) { const d = (s.x - px) ** 2 + (s.z - pz) ** 2; if (d < 28900 && hashSeed(Mround(s.x * 4) + 5, Mround(s.z * 4) + 9) < sq[Mfloor(hr) % 24 | 0]) best[s.k].push([unseen(s.x, s.z, px, pz) ? d * 4 : d, s.x, s.z, s.yaw, s.y]); continue; }
      const d = (s.x - px) ** 2 + (s.z - pz) ** 2; if (d >= 28900 || pkClr(s.x, s.z) || hashSeed(Mround(s.x * 4), Mround(s.z * 4)) >= (pkN ? 0.85 : 0.35)) continue;
      const u = hashSeed(Mround(s.z * 4) + 7, Mround(s.x * 4) + 3), j = u < 0.3 ? 0 : u < 0.45 ? 1 : u < 0.6 ? 2 : u < 0.75 ? 3 : u < 0.9 ? 4 : 5;
      best[j].push([unseen(s.x, s.z, px, pz) ? d * 4 : d, s.x, s.z, s.yaw, s.y]); pkAN++;
    }
    // [BLDG-A] V62 regional roadside spots now stand beyond the pavement (bake-regional-parking.mjs), some in an apartment yard: a spot
    //   within 2.4 m of any stall drawn there (filled or not) is left out, so it never overlaps the stall's car
    if (AS) {
      const G = new Map(), ck = (x, z) => Mfloor(x / 4) + ',' + Mfloor(z / 4);
      for (const arr of AS.values()) for (const s of arr) if ((s.x - px) ** 2 + (s.z - pz) ** 2 < 32400) { const k = ck(s.x, s.z); (G.get(k) || G.set(k, []).get(k)).push(s); }
      const onStall = (x, z) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const s of G.get((Mfloor(x / 4) + a) + ',' + (Mfloor(z / 4) + b)) || []) if ((s.x - x) ** 2 + (s.z - z) ** 2 < 5.76) return true; return false; };
      if (G.size) for (let j = 0; j < best.length; j++) best[j] = best[j].filter(c => !(c[7] && onStall(c[1], c[2])));
    }
    // [BLDG-A] V48 two yellow school buses (city bus mesh, kind 14 slots, flag 2 = school livery) on each regional school yard within 170 m
    //   when no school run is on: end to end in the 3 m strip between the yard plate's long edge and the track (public/props/school-yards.js:
    //   outer lane line 3 m in), side and heading by a hash of the yard; height = the plate top (box centre + half height). Estimated.
    if (sOff && pkYM?.isInstancedMesh) {
      const M = pkYM.instanceMatrix.array, C = pkYM.instanceColor?.array;
      for (let i = 0; i < pkYM.count; i++) {
        const o = i * 16, sx = Mhypot(M[o], M[o + 1], M[o + 2]), sz = Mhypot(M[o + 8], M[o + 9], M[o + 10]);
        if (sx < 49 || sx > 81 || sz < 27 || sz > 41 || C && !(C[i * 3] > C[i * 3 + 2] * 2)) continue;
        const cx = M[o + 12], cz = M[o + 14]; if ((cx - px) ** 2 + (cz - pz) ** 2 > 40000) continue;
        const ux = M[o] / sx, uz = M[o + 2] / sx, top = M[o + 13] + Mhypot(M[o + 4], M[o + 5], M[o + 6]) / 2, hs = hashSeed(Mround(cx), Mround(cz)), sd = hs < 0.5 ? 1 : -1, q = sd * (sz / 2 - 1.5);
        for (const p of [-6.9, 6.9]) {
          const x = cx + ux * p - uz * q, z = cz + uz * p + ux * q, d = (x - px) ** 2 + (z - pz) ** 2;
          if (d < 28900) best[14].push([unseen(x, z, px, pz) ? d * 4 : d, x, z, Matan2(ux, uz) + (hs * 4 % 1 < 0.5 ? 0 : Math.PI), top, 2]);
        }
      }
    }
    // [BLDG-B] rest area traffic: the actors of the rest area lots within 220 m (traffic-ext/rest-stops.js) take parked slots first
    if (krN && RST) for (const a of RST.want(scene?.userData?.restLots, px, pz, simTime, hr === hr ? hr : 12)) best[a.j]?.push([-1, a.x, a.z, a.yaw, undefined, 0, a]);
    // [BLDG-A] V56 station and market lot actors (traffic-ext/lot-gates.js) within 260 m take parked slots first too
    // [BLDG-A] V58 plus the drawn fuel forecourts (traffic-ext/fuel-stations.js api.drawn, both station sets): cars pulling in to the pumps
    if (krN && LG) { const g = globalThis.__game; LG.setFuel([...(g?.fuelStations?.drawn?.() || []), ...(g?.fuelStationsOsm?.drawn?.() || [])]); }
    if (krN && LG) for (const a of LG.want(px, pz, simTime, hr === hr ? hr : 12)) best[a.j]?.push([-1, a.x, a.z, a.yaw, undefined, 0, a]);
    // spots of parked cars the player stole (public/carjack/carjack.js takeParked: parked.gone, keys at 0.25 m) stay empty for the session
    const PG = parked.gone; if (PG) for (let j = 0; j < best.length; j++) best[j] = best[j].filter(c => c[6] || !PG.has(Mround(c[1] * 4) + ',' + Mround(c[2] * 4)));
  return [best, pkAN];
}
