import { hypot } from '../lib/hyp.js';
import { roadVehicle } from '../lib/road-vehicle.js';
import { loadBusReal } from '../journey/seoul-transit-core.js';
import { travelBlocked } from '../npc/commute.js';
import { pointAt } from '../traffic-ext/terminals.js';
import { collectDay } from '../traffic-ext/night-services.js';
import { dlvStop } from '../traffic-ext/freight.js';
import { dayType } from '../lib/shop-hours.js';
import { createAfterCrash } from '../traffic-ext/after-crash.js';
import { createManners } from '../traffic-ext/manners.js';
import { curveKmh, edgeRadius, wetSpeed, HARD_SPEED } from '../traffic-ext/regional.js';
// 거리 교통 생활(번들 밖 모듈, carjack.js가 불러 매 프레임 update): 택시 승강장, 버스 정류장 승차, 배달 오토바이 상가 앞 정차.
// 교통 매니저(src/traffic)의 기존 동작만 빌려 쓴다: ag.hl = { a: null, s } 이면 그 지점 길가에 비상등 켜고 20~40초 선다(motion[2] 정차 타이머).
// 시민은 npc.crowd의 군중만 쓰고, 타면 a.ab = 1로 숨긴다(군중은 다시 채워진다). 개별 차량 배정과 승객 동작은 추정이다.
export function createStreetTraffic({ THREE = null } = {}) {
  const G = () => window.__game || {}, { min, max, floor, sin, cos } = Math;
  const hash = (a, b) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  let tick = 0, clock = 0, stations = null;
  const boarding = new Set(), shifted = new Set(), uturns = new Map();
  let sepEdges = null, uDone = 0, uTry = 0, uSeen = 0;
  // 도로 등급별 자유 속도(m/s): 도시고속도로(강변북로,올림픽대로 등) 80, 간선 70, 주간선 55, 보조 47, 이면 36 km/h 정도(추정).
  const FREE = [22, 19, 15.5, 13, 10];
  const HEAVY = new Set(['truck', 'container', 'mixer', 'dump', 'tow', 'crane', 'excav', 'garbage', 'sweeper']), HEAVY_V = 80 / 3.6;
  // 도로별 제한속도(data/speed-limits.json, scripts/build-speed-limits.mjs): OSM maxspeed(Overture)가 있는 도로는 그 값, 없으면 이어진 도로 값이나
  // 서울 안전속도 5030(간선 50, 학교 앞 이면도로 30) 추정. 지도 도로 목록이 같을 때만(sig) 간선에 e.vl(m/s), e.vo(OSM 실측 여부)를 붙인다.
  let limSt = 0;
  const roadSig = rs => { let h = 2166136261; for (const r of rs) for (let i = 0; i < r.length; i += 7) h = Math.imul(h ^ Math.round(r[i] * 10), 16777619); return (h >>> 0).toString(36) + ':' + rs.length; };
  function loadLimits(tr) {
    const R = G().manifest?.mapRoads, E = tr.graph?.edges;
    if (!R || !E) return;
    limSt = 1;
    fetch(new URL('data/speed-limits.json', document.baseURI)).then(r => r.json()).then(j => {
      if (roadSig(R.slice(0, j.n)) !== j.sig) return console.warn('[speed-limits] map roads changed, rerun scripts/build-speed-limits.mjs');
      for (const e of E) {
        if (e.kr || !(e.ri < j.n)) continue;
        const k = parseInt(j.v[e.ri], 36) * 10;
        if (k) { e.vl = k / 3.6; e.vo = j.s[e.ri] === 'o'; const vc = curveKmh(edgeRadius(e.pts)) / 3.6; if (vc < e.vl) e.vc = vc; }
      }
      limSt = 2;
    }, () => {});
  }
  // 아침 출근 정체는 평일만, 저녁은 주말 나들이 귀가 차도 막혀 날마다 (lib/shop-hours.js dayType, 추정)
  const rushOf = tod => tod === 'morning' && dayType() === 'wd' || tod === 'sunset';
  const crowdNear = (x, z, r) => (G().npc?.crowd || []).filter(a => a && a.isCrowd && !a._rd && !a.ab && !a.ch?.wy && !a.st && !(a.wt > 0) && !travelBlocked(a) && hypot(a.x - x, a.z - z) < r);
  const onWalk = (x, z) => G().streamer?.collider?.sidewalkAt?.(x, z) > -1e8;
  const manners = createManners({ G, onWalk, road: roadVehicle });
  // 속도: 도로 등급에 맞추고, 출퇴근(아침,해질녘)에는 도시고속도로와 간선도로에 정체 파동을 만든다.
  // 파동은 같은 방향 차들이 공유하는 위치 위상이라 앞차부터 서고 뒤로 약 5 m/s로 번진다(실제 정체 충격파와 같은 방향). 정체 정도는 추정치다.
  function flow(tr, dt) {
    const tod = G().env?.tod, rush = rushOf(tod), night = tod === 'night';
    // 비, 눈 감속은 src/traffic의 wetK(도로교통법 시행규칙 19조, 0.8)가 모든 차에 곱한다. 여기서는 눈길이 그보다 더 느린 몫만 (0.65 / 0.8, 추정).
    // 눈 20 mm, 결빙, 짙은 안개로 wetK가 이미 50/100이면 겹쳐 곱하지 않음
    const W = G().weather, wm = W?.mode, wf = wm === 'snow' && wetSpeed(wm, W?.climRoad || (W?.liveOn ? W.liveData : null), !!W?.foggy) > HARD_SPEED.k ? 0.81 : 1;
    for (const ag of tr.agents) {
      if (!ag.active || !ag.edge || ag.emg || ag.police && !ag._ps) continue;
      const m = ag.motion, e = ag.edge, c = Math.min(4, Math.max(0, e.c | 0));
      ag._b ??= ag.maxSpeed;
      // 제한속도가 있으면 그 언저리(차마다 1~2 m/s 차이, 위로는 1.5 m/s까지: 고속버스 maxSpeed 22가 115 km/h를 내지 않게)로 달린다
      // 굽은 길은 곡선 속도(e.vc, traffic-ext/regional.js curveKmh)까지
      let v = min(e.vl || FREE[c], e.vc || 1e9) + min(1.5, (ag._b - 13) * 0.5);
      // 지방 고속도로(법정 100)에서 대형 화물, 특수, 건설기계는 80 km/h (도로교통법 시행규칙 제19조 1항 3호)
      // 다음 길이 더 느리면(제한속도, 곡선) 길이 바뀌는 순간 브레이크를 밟지 않고 1.5 m/s²로 미리 줄인다(추정).
      // 예전에는 간선이 바뀌는 프레임에 목표 속도가 한 번에 내려가 10 m/s² 넘게 급제동했다(traffic-natural brake).
      const nx = ag.nx;
      if (nx && nx !== e) { const vn = min(nx.vl || FREE[Math.min(4, Math.max(0, nx.c | 0))], nx.vc || 1e9) + min(1.5, (ag._b - 13) * 0.5); if (vn < v) v = min(v, Math.sqrt(vn * vn + 3 * max(0, e.L - m[0]))); }
      if (e.kr && !e.c && HEAVY.has(ag.kind)) v = min(v, HEAVY_V);
      if (ag._ps) { ag.maxSpeed = max(1.2, min(v, Math.sqrt(3 * max(0, ag._ps - m[0])))); continue; }
      if (ag.isBus) v = min(v, 16);
      if (ag.kind === 'garbage') v = c >= 2 ? 2.8 : min(v, 11);
      if (night) v *= 1.08;
      // 지방 길(e.kr)의 막힘은 regional.js(jamZone, jamArterial: 큰 도시 교차로, 간선, 시각별)가 자리에 맞게 한다: 시골 국도에 출퇴근 파동, 한낮 감속을 겹치지 않음
      else if (e.kr) { /* regional congestion only */ }
      else if (rush && c <= 2) {
        const ph = (m[4] * m[7] + m[6] * m[8]) * 0.035 + clock * 0.18 + (m[7] > 0 ? 0 : 1.7), w = 0.5 + 0.5 * sin(ph);
        v = c <= 1 ? 2.5 + (v * 0.6 - 2.5) * w * w : v * (0.55 + 0.25 * w);
      } else if (tod === 'noon' && c <= 1) v *= 0.85;
      ag.maxSpeed = max(2.5, v * wf);
    }
  }
  // 경찰 단속: 순찰 중인 경찰차가 가끔 같은 길 앞차를 길가에 세우고 뒤에 붙어 서서 경광등과 비상등을 켠다(30~40초). 빈도는 추정.
  const pulls = new Set();
  let pullT = 0;
  // 고속도로(c0)에는 갓길이 없어 차로 한가운데 세우게 되므로 단속하지 않는다 (갓길 정차는 단순화로 뺌)
  function stops(tr, dt) {
    for (const q of pulls) {
      const { pc, car, e, n1, n2 } = q, done = () => { pulls.delete(q); pc._ps = car._ps = 0; pc.hl = car.hl = null; if (pc._b) pc.maxSpeed = pc._b; /* flow()는 순찰차를 다시 보지 않는다 */ };
      if (!pc.active || !car.active || pc.spawnN !== n1 || car.spawnN !== n2 || pc.pursuit) { done(); continue; }
      if (q.t) { if ((q.t -= dt) <= 0) { done(); pc.motion[2] = car.motion[2] = 0; pc.sig = car.sig = 0; } continue; }
      if (pc.edge !== e || car.edge !== e) { done(); continue; }
      const cm = car.motion, pm = pc.motion;
      car.hl = { a: null, s: cm[0] + 20, t: 0 }; pc.hl = { a: null, s: pm[0] + 20, t: 0 };
      if (cm[0] >= car._ps - 1.5 && pm[0] >= pc._ps - 1) { q.t = 30 + hash(pc.slot, e.id) * 10; cm[2] = pm[2] = q.t + 1; cm[1] = pm[1] = 0; car.sig = pc.sig = 3; car.hl = pc.hl = null; }
      else if ((q.w = (q.w || 0) + dt) > 25) { done(); }
    }
    if ((pullT -= dt) > 0) return;
    pullT = 1;
    const P = G().st?.pos;
    if (!P || pulls.size || tr.wanted?.level > 0 || tr.wanted > 0) return;
    for (const pc of tr.agents) {
      if (!pc.police || pc.kind === 'swat' || !pc.active || !pc.edge || !pc.edge.c || pc.pursuit || pc.sr || pc.edge.ys || pc.motion[2] > 0 || hash(pc.slot, floor(clock)) > 0.04) continue;
      const e = pc.edge, pm = pc.motion;
      if ((pm[4] - P.x) ** 2 + (pm[6] - P.z) ** 2 > 160000 || e.L - pm[0] < 90) continue;
      const car = tr.agents.find(a => a !== pc && a.active && a.edge === e && !a.isBus && !a.emg && !a.police && !a.hl && !a._ps && a !== tr.riding?.agent && a.motion[2] <= 0 && a.motion[0] - pm[0] > 8 && a.motion[0] - pm[0] < 40);
      if (!car) continue;
      car._ps = car.motion[0] + 40; pc._ps = car._ps - car.len * 0.5 - pc.len * 0.5 - 2.5;
      pulls.add({ pc, car, e, n1: pc.spawnN, n2: car.spawnN });
      break;
    }
  }
  // 쓰레기 수거차: 서울은 주로 밤에 동네 길을 돌며 수거한다(자치구별 수거 시간은 다르고 여기서는 밤만 쓴다, 추정).
  // 교통 그래프에는 간선(등급 0~2)만 있어 골목 대신 가장 좁은 등급 2 길에서 일한다. 낮에는 숨기고(lowSpec과 같은 c0 플래그),
  // 밤에는 연석에 붙어 천천히 가다 25~45m마다 6~10초 서서 비상등과 호박색 경광등을 켠다.
  function garbage(tr, dt) {
    // [BLDG-B] regional cities run their garbage trucks by the in-game hour (public/traffic-ext/night-services.js): stand aside there
    if (tr.regional) { for (const ag of tr.agents) if (ag.kind === 'garbage' && ag._c0 !== undefined) ag.c0 = ag._c0; return; }
    // 일요일, 공휴일 새벽에는 수거하지 않는다 (traffic-ext/night-services.js collectDay, 추정)
    const night = G().env?.tod === 'night' && collectDay();
    for (const ag of tr.agents) {
      if (ag.kind !== 'garbage') continue;
      ag._c0 ??= ag.c0;
      ag.c0 = ag._c0 || !night;
      if (!night || !ag.active || !ag.edge || ag === tr.riding?.agent) continue;
      const e = ag.edge, m = ag.motion;
      // 다음 갈림길에서 좁은 길이 있으면 그쪽으로 꺾는다
      if (ag.nf === e && ag.nx && ag._gn !== e.id) {
        ag._gn = e.id;
        const nd = tr.graph?.nodes?.[e.v], al = (nd?.[3] || []).map(id => tr.graph.edges[id]).filter(c => c && c.c >= 2 && c.v !== e.u && !c.ys && c.L > 20);
        if (al.length) { const c = al[floor(hash(ag.slot, e.id) * al.length)], r = c.dx0 * -e.dz1 + c.dz0 * e.dx1; ag.nx = c; ag.turn = r > 0.4 ? 2 : r < -0.4 ? 1 : 0; }
      }
      if ((e.c | 0) <= 1) {
        // 큰길에 나왔으면 플레이어에게 안 보이는 곳(150~600m)의 등급 2 길로 옮겨 놓는다
        if ((ag._rs = (ag._rs || 0) + dt) > 3) {
          const P = G().st?.pos; ag._rs = 0;
          if (P && unseen(m[4], m[6], 0)) {
            const cand = (tr.graph?.edges || []).filter(c => c.c === 2 && c.L > 60 && !c.ys && !c.bridge && (c.mx - P.x) ** 2 + (c.mz - P.z) ** 2 > 22500 && (c.mx - P.x) ** 2 + (c.mz - P.z) ** 2 < 360000 && unseen(c.mx, c.mz));
            if (cand.length) { const c = cand[floor(hash(ag.slot, floor(clock)) * cand.length)]; ag.edge = c; m[0] = c.L * 0.2; m[1] = 2; m[2] = 0; ag.lane = 0; ag.lo = NaN; ag.cv = ag.nf = ag.nx = ag.hl = null; ag.turn = ag.pt = ag.sig = 0; }
          }
        }
        continue;
      }
      ag._rs = 0;
      ag.hl = { a: null, s: m[0] + 20, t: 0 };
      if (m[2] > 0) continue;
      ag._gd = (ag._gd ?? 25 + hash(ag.slot, e.id) * 20) - m[1] * dt;
      if (ag._gd <= 0 && m[1] > 0.5 && e.L - m[0] > 12 && m[0] > 8) { ag._gd = 25 + hash(ag.slot + 1, floor(clock)) * 20; m[2] = 6 + hash(ag.slot, floor(clock * 3)) * 4; m[1] = 0; ag.sig = 3; }
    }
  }
  // 유턴: 중앙분리 도로(왕복 분리 간선) 끝 교차로에서 가끔 1차로로 붙어 왼쪽 깜빡이를 켜고, 맞은편 차로가 비면 반원으로 돌아 반대 방향 길로 들어간다.
  // 실제 유턴 허용 지점 자료가 없어 위치는 추정이다(분리 도로 끝 교차로 중 맞은편 길이 바로 옆에 있는 곳).
  // 도로교통법상 유턴은 표시된 곳에서만 되므로 신호가 있는 교차로에서만 하고, 고속,도시고속(c0)에서는 하지 않는다.
  function partnerOf(e) {
    sepEdges ||= (tr0().graph?.edges || []).filter(c => c.sep && !c.ys && !c.bridge);
    const ex = e.pts[e.pts.length - 2], ez = e.pts[e.pts.length - 1];
    let best = null, bd = 1e9;
    for (const c of sepEdges) {
      if (c === e || c.L < 30 || e.dx1 * c.dx0 + e.dz1 * c.dz0 > -0.85) continue;
      const dx = c.pts[0] - ex, dz = c.pts[1] - ez, al = dx * e.dx1 + dz * e.dz1, lt = dx * e.dz1 - dz * e.dx1;
      if (Math.abs(al) < 12 && lt > 3 && lt < 32 && lt < bd) { bd = lt; best = c; }
    }
    return best;
  }
  const tr0 = () => G().traffic || {};
  // 플레이어 시야 밖(300m 밖이거나 카메라 뒤쪽)인가. 차를 옮기는 일은 시야 밖에서만 한다.
  function unseen(x, z, far = 9e4) { const st = G().st, P = st?.pos; if (!P) return true; const ca = (st.camYaw ?? (st.yaw ?? 0) - Math.PI) + Math.PI, dx = x - P.x, dz = z - P.z, d2 = dx * dx + dz * dz; return far && d2 > far || dx * sin(ca) + dz * cos(ca) < 0.35 * Math.sqrt(d2); }
  function giveUp(ag) { uturns.delete(ag); ag.motion[2] = 0; ag.nf = ag.nx = ag.n2 = ag.n2e = null; ag.turn = ag.sig = 0; }
  function uturn(tr, dt) {
    for (const [ag, u] of uturns) {
      const m = ag.motion;
      if (!ag.active || ag.spawnN !== u.n || ag === tr.riding?.agent || !u.go && (ag.em || ag.home)) { uturns.delete(ag); continue; }
      if (!u.go) {
        if (ag.edge !== u.e || ag.nx !== u.p) { uturns.delete(ag); continue; }
        // 마주 오던 차가 이미 같은 교차로에서 유턴하고 있으면 돌지 않는다. 둘이 서로의 자리를 기다리며 마주 선 채 끝나지 않았다(서울대입구)
        const rem = u.e.L - m[0], near = rem < (u.e.sr || 16) + 10;
        if (near && !u.near && [...uturns.values()].some(o => o.near && o.e !== u.e && o.e.el === u.e.el)) { giveUp(ag); continue; }
        u.near = near;
        if (rem > 2.5) continue;
        // 맞은편에서 오는 차가 있으면 기다린다. 제 정지선에 서 있는 차는 오는 차가 아니다
        const p = u.p, sx = p.pts[0], sz = p.pts[1];
        const busy = tr.agents.some(o => o !== ag && o.active && (() => { const q = o.motion, dx = q[4] - sx, dz = q[6] - sz, al = dx * p.dx0 + dz * p.dz0; return al > (q[1] > 0.5 ? -40 : -o.len * 0.5 - 1) && al < 10 && Math.abs(dx * p.dz0 - dz * p.dx0) < 9 && q[7] * p.dx0 + q[8] * p.dz0 > 0.3; })());
        m[2] = max(m[2], 0.25); m[1] = 0; ag.sig = 1;
        // 신호는 정지선에서 이미 지켰다(교통 매니저의 좌회전 신호). 교차로 안에서 다음 신호를 기다리면 가로지르는 차를 모두 막으므로 빈틈만 보고,
        // 6초 안에 못 돌면(추정) 유턴을 그만두고 갈 수 있는 길로 빠져나간다
        u.w = (u.w || 0) + dt;
        if (busy || u.w < 0.8) { if (u.w > 6) giveUp(ag); continue; }
        const x0 = m[4], z0 = m[6], hx = u.e.dx1, hz = u.e.dz1, off = max(0, (p.sep || 0) * 0.5 - 1.7), x1 = sx + p.dz0 * off + p.dx0 * 4, z1 = sz - p.dx0 * off + p.dz0 * 4;
        const D = hypot(x1 - x0, z1 - z0), k = D * 0.67 + 2;
        u.go = 1; u.t = 0; u.v = 1; u.y = m[5]; u.b = [x0, z0, x0 + hx * k, z0 + hz * k, x1 + hx * k, z1 + hz * k, x1, z1]; u.L = D * 1.6 + k;
      }
      const b = u.b; u.v = min(4.5, u.v + dt * 1.5); u.t = min(1, u.t + dt * u.v / u.L);
      const t = u.t, k = 1 - t;
      const x = k * k * k * b[0] + 3 * k * k * t * b[2] + 3 * k * t * t * b[4] + t * t * t * b[6], z = k * k * k * b[1] + 3 * k * k * t * b[3] + 3 * k * t * t * b[5] + t * t * t * b[7];
      const gx = k * k * (b[2] - b[0]) + 2 * k * t * (b[4] - b[2]) + t * t * (b[6] - b[4]), gz = k * k * (b[3] - b[1]) + 2 * k * t * (b[5] - b[3]) + t * t * (b[7] - b[5]);
      m[4] = x; m[6] = z; m[9] = Math.atan2(gx, gz); m[7] = gx / (hypot(gx, gz) || 1); m[8] = gz / (hypot(gx, gz) || 1); m[2] = 0.25; ag.sig = 1;
      if (t >= 1) {
        const p = u.p;
        ag.edge = p; m[0] = u.s ?? 4; /* u.s: turned round in mid road (after-crash.js) */ ag.nf = ag.nx = ag.cv = null; ag.turn = ag.pt = 0; if (!u.lo) ag.lane = 0; ag.lo = u.lo ?? -(x - p.pts[0] - p.dx0 * 4) * p.dz0 + (z - p.pts[1] - p.dz0 * 4) * p.dx0; m[2] = 0; m[1] = 4; ag.sig = 0;
        uturns.delete(ag); uDone++;
      }
    }
    for (const ag of tr.agents) {
      if (!ag.active || ag.nf !== ag.edge || !ag.nx || uturns.has(ag)) continue;
      const e = ag.edge, m = ag.motion, rem = e.L - m[0], key = e.id + ':' + ag.spawnN;
      if (ag._ut === key || rem < 25 || !e.sep || e.c > 3 || e.c < 1 || !(e.el >= 0) || ag.isBus || ag.emg || ag.police || ag.hl || ag.sr || ag.kind === 'firetruck' || ag.kind === 'garbage' || ag === tr.riding?.agent) continue;
      ag._ut = key; uSeen++;
      if (hash(ag.slot * 13 + 5, e.id) > (window.__utP ?? 0.12)) continue;
      const P = G().st?.pos;
      if (P && (m[4] - P.x) ** 2 + (m[6] - P.z) ** 2 > 640000) continue;
      if (ag.em || ag.home) continue; // 부름을 받고 가는 차는 정해진 길로 간다(traffic-ext/dispatch.js)
      const p = partnerOf(e);
      uTry++;
      if (!p) continue;
      ag.nx = p; ag.turn = 1;
      uturns.set(ag, { e, p, n: ag.spawnN });
    }
  }
  // 서울 버스는 새로 나타날 때 번호를 비운다. 방향이 맞는 앞쪽 정류소나
  // 250 m 안의 정류소에서 운행 중인 노선을 차체 색에 맞춰 찾는다.
  // 서울 BIS 자료가 없으면 OSM 정류소의 route_ref를 쓴다.
  let rtIdx = null, rtAsk = 0;
  const RT = {}, RTT = new Map();
  const RCAT = [[/^\d{3}$/, '간선'], [/^(9\d{3}|M\d+)$/, '광역'], [/^([1-8]\d{3}|[가-힣]+\d+[가-힣A-Z]?)$/, '지선']];
  const catOf = ag => ag.kind === 'blueBus' ? (ag.slot < 4 ? 0 : 1) : ag.kind === 'greenBus' ? 2 : -1;
  const COLC = { blue: 0, red: 1, green: 2 };
  let RB = null, rbAsk = 0;
  // 번호판을 읽을 수 있는 거리에서는 번호를 바꾸지 않는다. 방금 내린 470번이 눈앞에서 212번이 되었다
  const inSight = (x, z, P) => (x - P.x) ** 2 + (z - P.z) ** 2 < 3600;
  const EST_BUS = '시내버스 (노선 추정)';
  function busRoutesReal(tr, P) {
    const g = G(), minute = floor((g.clockH?.() ?? g.hour ?? 12) * 60) % 1440;
    for (const ag of tr.agents) {
      if (!ag.isBus || !ag.active || ag.off || ag.hw || ag.edge?.kr || catOf(ag) < 0 || tr.busTrip?.bus === ag) continue;
      const c = catOf(ag), x = ag.motion[4], z = ag.motion[6];
      const d2 = (x - P.x) ** 2 + (z - P.z) ** 2;
      if (d2 > 4e6) continue;
      // Recheck the operating window at each new minute or after moving 50 m.
      // Do not carry an old route number to a new district or recycled slot.
      if (ag._rtN === ag.spawnN && (inSight(x, z, P) ||
          ag._rtMin === minute && (x - ag._rtX) ** 2 + (z - ag._rtZ) ** 2 < 2500)) continue;
      ag._rtX = x; ag._rtZ = z; ag._rtN = ag.spawnN; ag._rtMin = minute;
      const e = ag.edge, ahead = e?.pts && e.stopS > ag.motion[0] && e.stopS - ag.motion[0] <= 215;
      const [px, pz, tx, tz] = ahead ? pointAt(e, e.stopS) : [x, z, ag.motion[7], ag.motion[8]];
      const platform = RB.platform(px, pz, tx, tz, minute, 35);
      const fits = row => row.wait != null && COLC[row.route.color] === c && row.route.type !== 1;
      let options = platform?.active.filter(fits);
      if (!options?.length) {
        // Follow the same 250 m limit as the route_ref fallback.
        for (const [, stop] of RB.near(x, z, 250)) {
          options = RB.arrivals(stop, minute).filter(fits);
          if (options.length) break;
        }
      }
      if (!options?.length) { ag.lineNo = ''; ag.lineName = EST_BUS; continue; }
      const q = (options.find(row => row.route.no === ag.lineNo) ||
        options[floor(hash(ag.slot, ag.spawnN) * options.length)]).route;
      ag.lineNo = q.no; ag.lineName = q.kind; if (q.term) ag.headwayMin = q.term;
    }
  }
  function busRoutes(tr, P) {
    if (P.x < -52e3 || P.x > 21e3 || P.z < -32e3 || P.z > 46e3) return;
    if (!rbAsk) { rbAsk = 1; loadBusReal(new URL('data/seoul-bus-real.json', document.baseURI).href).then(b => { RB = b; }); }
    if (RB) return busRoutesReal(tr, P);
    if (!rtAsk) { rtAsk = 1; fetch(new URL('data/bus-boards.json', document.baseURI)).then(r => r.json()).then(j => { rtIdx = j.s || []; }, () => {}); }
    if (!rtIdx) return;
    const gx = floor(P.x / 4000), gz = floor(P.z / 4000), want = new Set();
    for (let i = 0; i < rtIdx.length; i += 2) if (Math.abs(rtIdx[i] - gx) <= 1 && Math.abs(rtIdx[i + 1] - gz) <= 1) want.add(rtIdx[i] + '_' + rtIdx[i + 1]);
    for (const k of want) if (!RTT.has(k)) { RTT.set(k, null); fetch(new URL(`busb/b_${k}.json`, document.baseURI)).then(r => r.json()).then(o => { RTT.set(k, o); Object.assign(RT, o); }, () => {}); }
    for (const [k, o] of RTT) if (!want.has(k) && o) { RTT.delete(k); for (const c in o) delete RT[c]; }
    // 20차 비평: 노선 번호가 지도와 맞지 않았다 (노원구의 740번, 홍대입구역의 5516번). 정류장 자료(OSM route_ref)에서 그 노선이 250 m 안
    //   정류장에 서는 버스만 실제 번호를 달고, 50 m 갈 때마다(그리고 새로 나타날 때) 다시 본다 (늦어도 300 m 안). 지금 번호가 둘레 노선에 있으면 그대로,
    //   아니면 둘레 노선 가운데 하나, 둘레에 맞는 노선이 없으면 번호 없이 '시내버스 (노선 추정)'. 플레이어가 탄 버스는 그대로
    const ready = [...RTT.values()].every(Boolean);
    for (const ag of tr.agents) {
      if (!ag.isBus || !ag.active || ag.edge?.kr || catOf(ag) < 0 || tr.busTrip?.bus === ag) continue;
      const c = catOf(ag), x = ag.motion[4], z = ag.motion[6];
      if (ag._rtS === ag.spawnN && ((x - ag._rtX) ** 2 + (z - ag._rtZ) ** 2 < 2500 || inSight(x, z, P))) continue;
      const got = new Set(), cx = floor(x / 1000), cz = floor(z / 1000);
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const st of RT[(cx + i) + ',' + (cz + j)] || []) {
        if (!st[4] || (st[0] - x) ** 2 + (st[1] - z) ** 2 > 62500) continue;
        for (const q of st[4].split(';')) { const t = q.trim(); if (RCAT[c][0].test(t)) got.add(t); }
      }
      if (!got.size && !ready) continue; // 정류장 타일을 받는 중
      ag._rtX = x; ag._rtZ = z; ag._rtS = ag.spawnN;
      if (got.has(ag.lineNo)) continue;
      const a = [...got].sort();
      if (a.length) { ag.lineNo = a[floor(hash(ag.slot, ag.spawnN) * a.length)]; ag.lineName = RCAT[c][1]; }
      else { ag.lineNo = ''; ag.lineName = EST_BUS; }
    }
  }
  // 회전 금지(data/turn-bans.json, OSM 회전 제한 via Overture, scripts/fetch-overture-turn-bans.py + build-turn-bans.mjs):
  // 규칙 [x, z, 들어오는 각, 나가는 각]마다 15 m 안 교통 그래프 노드에서 방향이 맞는(cos > 0.8) 들어오는 간선, 나가는 간선 짝을 금지로 묶는다.
  // 교통 매니저가 고른 다음 간선(ag.nx)이 금지 짝이면, 같은 노드의 다른 나가는 간선 중 가장 곧은 것으로 바꾼다(되돌아가는 길 제외). 추격 중인 경찰차는 그대로.
  // OSM 차로 수 (public/data/road-lanes.json, scripts/match-osm-lanes.mjs): 지도 도로마다 두 글자(선 방향, 반대 방향), 0은 모름.
  // 간선이 선 점 순서와 같은 방향인지는 간선 첫 점과 끝 점에 가장 가까운 선 꼭짓점 순번으로 가린다. 교통은 그린 차도 폭과 이 값 중 작은 쪽을 쓴다.
  let lnSt = 0;
  function loadLanes(tr) {
    const R = G().manifest?.mapRoads, E = tr.graph?.edges; if (!R || !E) return;
    lnSt = 1;
    fetch(new URL('data/road-lanes.json', document.baseURI)).then(r => r.json()).then(j => {
      let h = 2166136261; for (const r of R) for (let i = 0; i < r.length; i += 7) h = Math.imul(h ^ Math.round(r[i] * 10), 16777619);
      if (j.sig !== (h >>> 0).toString(36) + ':' + R.length) { console.warn('[street-traffic] road-lanes.json is for other map roads, skipped'); return; }
      const near = (r, x, z) => { let b = 0, bd = 1e18; for (let i = 2; i + 1 < r.length; i += 2) { const d = (r[i] - x) ** 2 + (r[i + 1] - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; };
      let n = 0;
      for (const e of E) {
        const r = R[e.ri]; if (!r || e.ys) continue;
        const a = +j.v[e.ri * 2], b = +j.v[e.ri * 2 + 1]; if (!a && !b) continue;
        const p = e.pts, k = p.length, fw = near(r, p[k - 2], p[k - 1]) >= near(r, p[0], p[1]), v = fw ? a : b;
        if (v) { e.nl = v; n++; }
      }
      lnSt = 2; lnN = n;
    }, () => {});
  }
  let lnN = 0;
  let tbSt = 0;
  function loadTurnBans(tr) {
    const g = tr.graph; if (!g?.nodes || !g.edges) return;
    tbSt = 1;
    fetch(new URL('data/turn-bans.json', document.baseURI)).then(r => r.json()).then(j => {
      const { nodes, edges } = g, ins = new Map(), ng = new Map(), ban = new Set();
      for (const e of edges) { let a = ins.get(e.v); if (!a) ins.set(e.v, a = []); a.push(e); }
      nodes.forEach((n, i) => { const k = floor(n[0] / 20) * 65536 + floor(n[1] / 20); let a = ng.get(k); if (!a) ng.set(k, a = []); a.push(i); });
      const s = j.s, R = Math.PI / 180;
      for (let q = 0; q < s.length; q += 4) {
        const x = s[q], z = s[q + 1], ix = cos(s[q + 2] * R), iz = sin(s[q + 2] * R), ox = cos(s[q + 3] * R), oz = sin(s[q + 3] * R);
        // 규칙 지점 25 m 안의 노드로 들어오는 간선 e와, 거기서 두 칸 안(짧은 교차로 안 조각 포함)에 나가는 방향과 맞는 간선이 있으면 e에서 그 첫 칸으로 가는 회전을 막는다.
        const walk = (e, node, f, h) => {
          for (const oid of nodes[node][3]) {
            const o = edges[oid]; if (o.v === e.u) continue;
            const t = nodes[o.u], ff = f || o;
            if (o.dx0 * ox + o.dz0 * oz > 0.75) { if ((t[0] - x) ** 2 + (t[1] - z) ** 2 < 1250) ban.add(e.id * 1048576 + ff.id); }
            else if (h > 1) { const v = nodes[o.v]; if ((v[0] - x) ** 2 + (v[1] - z) ** 2 < 625) walk(e, o.v, ff, h - 1); }
          }
        };
        for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (const ni of ng.get((floor(x / 20) + a) * 65536 + floor(z / 20) + b) || []) {
          const n = nodes[ni]; if ((n[0] - x) ** 2 + (n[1] - z) ** 2 > 625) continue;
          for (const e of ins.get(ni) || []) if (e.dx1 * ix + e.dz1 * iz > 0.75) walk(e, ni, null, 2);
        }
      }
      // 다른 길이 없는 곳(지도 도로 조각이 끊긴 자리, 규칙과 어긋난 맞춤)은 막지 않는다.
      for (const k of ban) { const e = edges[floor(k / 1048576)], o = k % 1048576; if (!nodes[e.v][3].some(id => id !== o && edges[id].v !== e.u && !ban.has(e.id * 1048576 + id))) ban.delete(k); }
      g.tb = ban; tbSt = 2;
    }, () => {});
  }
  // 운전 중 제한속도 표지(속도계 위): 차 위치에서 가장 가까운 간선(30 m 안)의 제한속도. OSM 값이 아니면 '추정'을 붙인다.
  let bEl = null, bT = 0, bG = null, bN = 0, bK = '', limNow = 0;
  function limBadge(tr, P, dt) {
    if ((bT -= dt) > 0) return;
    bT = 0.4;
    const st = G().st;
    if (st?.mode !== 'drive' || !st.car?.pos || !roadVehicle()) { limNow = 0; if (bEl) bEl.style.display = 'none'; return; }
    P = st.car.pos;
    // 지방 길(regional.js edgeLimits)은 도로망이 다시 만들어질 때마다 바뀐다
    if (bG && bN !== tr.graph.edges.length) bG = null;
    if (!bG) { bN = tr.graph.edges.length; bG = new Map(); for (const e of tr.graph.edges) if (e.vl && !e.ys) for (let i = 0; i + 3 < e.pts.length; i += 2) { const q = floor(e.pts[i] / 40) * 4096 + floor(e.pts[i + 1] / 40); let a = bG.get(q); if (!a) bG.set(q, a = []); a.push(e, i); } }
    let bd = 900, be = null;
    for (let gx = floor(P.x / 40) - 1; gx <= floor(P.x / 40) + 1; gx++) for (let gz = floor(P.z / 40) - 1; gz <= floor(P.z / 40) + 1; gz++) {
      const a = bG.get(gx * 4096 + gz);
      if (a) for (let k = 0; k < a.length; k += 2) {
        const e = a[k], p = e.pts, i = a[k + 1], ax = p[i], az = p[i + 1], dx = p[i + 2] - ax, dz = p[i + 3] - az, l2 = dx * dx + dz * dz || 1;
        const t = max(0, min(1, ((P.x - ax) * dx + (P.z - az) * dz) / l2)), d = (ax + dx * t - P.x) ** 2 + (az + dz * t - P.z) ** 2;
        if (d < bd) { bd = d; be = e; }
      }
    }
    if (!bEl) {
      bEl = document.createElement('div');
      bEl.id = 'speed-limit';
      // 속도계 바로 위(모바일 터치 화면은 속도계가 왼쪽 위라 그 아래)
      const pos = document.body.classList.contains('mb-touch') ? 'left:calc(14px + var(--mb-l, 0px));top:calc(124px + var(--mb-t, 0px));' : 'right:' + (innerWidth < 720 ? 180 : 248) + 'px;bottom:' + (innerWidth < 720 ? 54 : 70) + 'px;';
      bEl.style.cssText = 'position:fixed;' + pos + 'z-index:5;display:none;text-align:center;pointer-events:none;font-weight:900;';
      bEl.innerHTML = '<div style="width:44px;height:44px;margin:0 auto;border-radius:50%;background:#fff;border:5px solid #d62828;box-sizing:border-box;color:#111;font-size:17px;line-height:34px;font-variant-numeric:tabular-nums;letter-spacing:-.04em"></div><small style="display:block;margin-top:3px;font-size:10px;font-weight:700;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.8)"></small>';
      document.body.appendChild(bEl);
    }
    const szn = !!(be && (be.szR || be.sz)), kmh = be ? (szn ? 30 : Math.round(be.vl * 3.6)) : 0, key = kmh + (szn ? 's' : be?.vo ? 'o' : be?.kr ? 'k' : 'e'); // 어린이보호구역 길(src/traffic schoolZone, 단속 카메라 traffic-ext/school-cam.js와 같은 구역)은 30
    bEl.style.display = kmh ? '' : 'none'; limNow = kmh;
    if (!kmh || key === bK) return;
    bK = key;
    bEl.firstChild.textContent = kmh;
    bEl.lastChild.textContent = szn ? '어린이보호구역' : be.vo ? '제한속도' : '제한속도 추정';
    bEl.title = szn ? '어린이보호구역 제한속도 30km/h(도로교통법 12조), 구역 경계는 추정' : be.vo ? '제한속도 ' + kmh + 'km/h, OpenStreetMap 자료' : be.kr ? '제한속도 ' + kmh + 'km/h, 자료가 없어 도로 등급과 시가지 여부로 법정 속도 추정' : '제한속도 ' + kmh + 'km/h, 자료가 없어 이어진 도로나 서울 안전속도 5030으로 추정';
  }
  // 과속 단속(추정): 지금 길 제한속도(위 limBadge)보다 20 km/h 넘게(범칙금이 커지는 구간, 도로교통법 시행령 별표 8) 달리는 것을
  //   70 m 안의 순찰차가 보면 수배 +1. 한 번 걸리면 30초 동안은 다시 올리지 않는다. 보는 거리와 사이 간격은 추정(건물에 가리는 것은 보지 않음).
  let spT = 0;
  function speeding(tr, dt) {
    if ((spT -= dt) > 0 || !limNow) return;
    const st = G().st, c = st?.car;
    if (st?.mode !== 'drive' || !c?.pos || !roadVehicle() || Math.abs(c.speed) * 3.6 <= limNow + 20) return;
    if (!tr.agents.some(a => a.police && a.active && a.edge && Math.abs(a.motion[5] - c.pos.y) < 6 && hypot(a.motion[4] - c.pos.x, a.motion[6] - c.pos.z) < 70)) return;
    spT = 30;
    tr.wanted?.add?.(1, globalThis.__koopLib?.lifeText?.('rSpeed') || '과속');
  }
  const after = createAfterCrash({ THREE, G, uturns, unseen });
  return {
    after,
    get limit() { return { loaded: limSt === 2, shown: bK }; },
    get lanes() { return { loaded: lnSt === 2, edges: lnN }; },
    get turnBans() { const b = G().traffic?.graph?.tb; return { loaded: tbSt === 2, pairs: b?.size || 0 }; },
    get routes() { return { idx: !!rtIdx, tiles: [...RTT].map(([k, o]) => k + (o ? '' : '?')).join(' ') }; },
    manners,
    get uturnList() { return [...uturns]; },
    get stats() { return { pulls: pulls.size, boarding: boarding.size, shifted: shifted.size, uturning: uturns.size, uturns: uDone, uTry, uSeen }; },
    update(dt) {
      clock += dt;
      const tr = G().traffic, P = G().st?.pos;
      if (!tr?.agents || !P) return;
      if (!limSt) loadLimits(tr);
      if (!tbSt) loadTurnBans(tr);
      if (!lnSt) loadLanes(tr);
      if (limSt === 2) { limBadge(tr, P, dt); speeding(tr, dt); }
      // 긴급차 사이렌은 출동 한 번에 40~90초만 켠다(계속 울리지 않음).
      for (const ag of tr.agents) if (ag.emg && ag.sr) { if (ag._srN !== ag.spawnN) ag._srN = ag.spawnN, ag._srT = 40 + hash(ag.slot, ag.spawnN) * 50; if ((ag._srT -= dt) <= 0) ag.sr = false; }
      flow(tr, dt);
      stops(tr, dt);
      garbage(tr, dt);
      after.update(dt);
      uturn(tr, dt);
      manners.update(tr, dt);
      // 탈 사람: 문 앞까지 걸어가면 탄다
      for (const a of boarding) {
        if (a._rd || a.ab || !a.st) { boarding.delete(a); continue; }
        if (travelBlocked(a)) { a.wt = a.st = 0; boarding.delete(a); continue; }
        if (hypot(a.x - a.st.x, a.z - a.st.z) < 0.6) { a.ab = 1; a.wt = 0; a.st = 0; boarding.delete(a); }
      }
      // 배달 오토바이 차로 사이 빠져나가기: 신호 대기 줄에서 앞차에 막히면 1,2차로 사이(차선 위)로 붙어 줄 앞으로 나간다.
      // 차 옆을 지나갈 폭(차 중심에서 1.7m)이 있어 앞차 판정에 걸리지 않고, 버스처럼 넓은 차 옆은 못 지나간다. 다시 달리면 원래 차로로 돌아간다.
      for (const ag of tr.agents) {
        if (ag.kind !== 'delivery' || !ag.active || !ag.edge || ag.edge.ys || ag.hl) continue;
        const m = ag.motion, e = ag.edge;
        if (ag._ls) { if (m[1] > 6 || e !== ag._ls) { ag._ls = 0; if (ag.lane % 1) ag.lane = Math.ceil(ag.lane); } else { ag.lane = 0.5; continue; } }
        if (m[1] > 3 || e.L - m[0] < 15) continue;
        const q = tr.agents.find(o => o !== ag && o.active && o.edge === e && !o.isBus && o.motion[0] - m[0] > 2 && o.motion[0] - m[0] < 12 && Math.abs(o.lo - ag.lo) < 1.2 && o.motion[1] < 1);
        if (q && q.lane >= 1 || q && ag.lane >= 1) { ag._ls = e; ag.lane = 0.5; }
      }
      // 배달 오토바이: 길가에 선 동안은 인도 가장자리(가게 앞)로 올려 세운다. 정차가 끝나면 교통 매니저가 차로 위치를 다시 잡는다.
      // 길가에 섰던 차(버스 정류장, 비상등 정차)는 떠나기 1.5초 전부터 왼쪽 깜빡이를 켜고 차로로 나간다.
      for (const ag of tr.agents) {
        if (!ag.active) continue;
        const m = ag.motion;
        if (m[2] > 0 && m[2] < 1.5 && (ag.sig === 3 || ag.isBus && ag.edge?.stopS > 0 && Math.abs(m[0] - ag.edge.stopS) < 4) && !uturns.has(ag)) ag.sig = 1;
        if (ag.kind !== 'delivery') continue;
        if (m[2] > 1 && ag.sig === 3 && !shifted.has(ag)) {
          const rx = -m[8], rz = m[7], x = m[4] + rx * 1.8, z = m[6] + rz * 1.8;
          if (onWalk(x, z)) { m[4] = x; m[6] = z; m[5] += 0.15; shifted.add(ag); }
        } else if (m[2] <= 0) shifted.delete(ag);
      }
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      // 눈 오거나 길이 얼면 배달 오토바이('delivery', 서울과 지방)도 쉰다: 지방 식사 배달('meal')과 같은 규칙(traffic-ext/freight.js dlvStop, 추정)
      { const sd = dlvStop(); for (const ag of tr.agents) if (ag.kind === 'delivery') { ag._c0d ??= ag.c0; ag.c0 = ag._c0d || sd; } }
      busRoutes(tr, P);
      stations ||= (G().manifest?.places || []).filter(p => p.kind === 'station');
      const sl = floor(clock * 2);
      for (const ag of tr.agents) {
        if (!ag.active || !ag.edge || ag === tr.riding?.agent) continue;
        const m = ag.motion, e = ag.edge, x = m[4], z = m[6];
        if ((x - P.x) ** 2 + (z - P.z) ** 2 > 360000) continue;
        // 택시 승강장: 역 120m 안을 지나는 빈 택시가 가끔 길가에 비상등 켜고 손님을 기다린다
        if (ag.kind === 'taxi' && !ag.hl && !ag.em && !ag.sr && !e.ys && m[1] > 3 && e.L - m[0] > 75 && hash(ag.slot * 7 + 3, sl) < 0.05 &&
          stations.some(s => hypot(s.x - x, s.z - z) < 120)) ag.hl = { a: null, s: m[0] + 20, t: 0 };
        // 버스 정류장: 서 있는 동안 근처에서 기다리던 시민 몇 명이 앞문으로 걸어가 타고, 탈 사람이 있으면 그만큼 더 선다
        if (ag.isBus && m[2] > 0 && e.stopS > 0 && Math.abs(m[0] - e.stopS) < 4 && ag._bs !== e.id + ':' + ag.spawnN) {
          ag._bs = e.id + ':' + ag.spawnN;
          // Once the local rider flow is ready, it owns both doors and
          // the dwell clock. A second queue could take back the same
          // passenger just after they stepped off the rear of this bus.
          const flows = G().npc?.rcFlows;
          if (!ag.hw && (e.kr ? flows?.ride : flows?.rideSeoul)) continue;
          const fx = m[7], fz = m[8], rx = -fz, rz = fx, dx = x + fx * ag.len * 0.35 + rx * (ag.wid * 0.5 + 0.6), dz = z + fz * ag.len * 0.35 + rz * (ag.wid * 0.5 + 0.6);
          const pick = crowdNear(dx, dz, 18).filter((a, i) => hash(i + ag.slot * 31, e.id) < 0.5).slice(0, 4);
          pick.forEach((a, i) => { a.st = { x: dx + fx * 0.4 * (i % 2), z: dz + fz * 0.4 * (i % 2), y: a.y, yaw: 0, s: 1 }; a.wt = 14; boarding.add(a); });
          m[2] = max(m[2], 4 + pick.length * 2);
        }
      }
    },
  };
}
