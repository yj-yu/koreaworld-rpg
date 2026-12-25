// 쫓는 순찰차마다 경찰서나 지구대의 순찰차 한 대와 경찰관 둘을 쓴다(strength.js). 가까운 곳이 비면 다음 곳에서 더 늦게 오고, 둘레가 다 비면 더 오지 않는다(처음 MIN대는 늘 온다).
// 수배 추격 (traffic-meta wanted, src/traffic/index.js가 처음 수배될 때 받아 createPursuit(ctx)를 부른다. 번들 밖 모듈)
// 플레이어가 지나온 길(간선 순서)을 적어 두면 쫓는 순찰차는 갈림길에서 그 길을 그대로 따라간다(예전: 갈림길마다 플레이어 쪽 방향만 보고 골라
//   한 번 엇갈리면 수백 m 떨어진 채 맴돌았다). 멀리 처진 차는 보이지 않을 때 그 길 뒤쪽에서 다시 합류한다(다른 순찰차가 지원 오는 것, 추정).
// ★ wanted.block 이상은 앞길을 막고, ★ wanted.heli 이상은 경찰 헬기(police-heli.js)가 위에서 따라온다.
// 가까이(wanted.freeIn m 안) 따라붙은 순찰차는 차로를 벗어나 직접 몬다(drive): 중앙선을 넘어 앞을 막고, 옆에 붙고, ★ wanted.ram 이상은
//   뒤 모서리를 밀어 돌리고(PIT) 앞질러 급제동한다. 플레이어가 서면 앞뒤옆을 막고 선다. 조향은 운동학 근사(최소 회전 반지름 5.5 m, 옆 가속
//   9.5 m/s², 가속 6, 감속 9 m/s², 추정)이고 건물은 수염 탐침으로, 다른 차와 사람은 장애물 격자로 피한다.
import { createPoliceHeli } from './police-heli.js';

const { min: Mmin, max: Mmax, abs: Mabs, floor: Mfloor, sin: Msin, cos: Mcos, atan2: Matan2, sqrt: Msqrt, hypot: Mhypot } = Math;

// ctx는 번들 크기를 줄이려 이름 대신 순서로 받는다(src/traffic/index.js와 같은 순서)
export function createPursuit(ctx) {
  const [THREE, scene, heightAt, coll, lowSpec, WS, edges, nodes, edgeBuckets, eachNear, segProj, sampleEdgeAt, laneOffset, laneCount, pickLane,
    spawnAgent, freeAt, unseen, inShot, canRetire, writeInstanceMatrix, updateAgentPose, cops, PURSUIT_R, lifeText, onToast, T, R, obs, surf] = ctx;
  const NEAR_R = [70, 170], FREE_IN = WS.freeIn ?? 70, FREE_OUT = WS.freeOut ?? 130, SEE_R = WS.seeR ?? 1000, probe = { x: 0, z: 0 }, SQ = (lowSpec ? WS.swatLow : WS.swat) || [];
  // 순찰차가 플레이어를 보는가(수배가 식지 않음): SEE_R m 안에서 건물에 가리지 않으면(10 m 간격 탐침, 최대 60개) 본다. 0.5초마다,
  //   가까운 차부터 하나라도 보면 그만. 터널, 고가 아래(hid)에서는 보지 못한다. 거리는 사용자 요청 1 km(추정, 실제 시야와 무전 공조를 합친 값)
  let sees = false, seeT = 0;
  function clearLine(x0, z0, x1, z1, y) {
    if (!coll?.push) return true;
    const d = Mhypot(x1 - x0, z1 - z0), n = Mmin(60, Mfloor(d / 10));
    for (let i = 1; i < n; i++) { probe.x = x0 + (x1 - x0) * i / n; probe.z = z0 + (z1 - z0) * i / n; if (coll.push(probe, 0.3, y)) return false; }
    return true;
  }
  const seeList = [];
  function lookFor(px, py, pz, lvl, hid) {
    sees = false;
    if (!lvl || hid) return;
    seeList.length = 0;
    for (const a of cops) { const m = a.motion; if (!a.active || !a.pursuit || Mabs(m[5] - py) > 40) continue; const d = Mhypot(m[4] - px, m[6] - pz); if (d < SEE_R) seeList.push([d, m]); }
    seeList.sort((a, b) => a[0] - b[0]);
    for (const [d, m] of seeList) if (d < 30 || clearLine(m[4], m[6], px, pz, Mmax(m[5], py) + 1.5)) { sees = true; return; }
  }
  let pvx = 0, pvz = 0, plX = NaN, plY = 0, plZ = 0, pfx = 0, pfz = 1, lvlNow = 0, carNow = null, freeOk = false;
  let swSaid = 0, shortSaid = 0, FT = null, FTp = null, HE = null, heliSaw = false, pSpeed = 23, rbSaid = 0, tE = null, tS = 0, tX = NaN, tZ = NaN, tHx = 0, tHz = 0, tT = 0, rbT = 0;
  const trail = [], trailNx = new Map(), _lp = new Float64Array(8);
  const trailReset = () => { trail.length = 0; trailNx.clear(); tE = null; tX = NaN; };
  // 플레이어 자리의 간선: 진행 방향이 맞는 가장 가까운 간선(차도 반폭 + 5 m 안)
  function matchEdge(x, z, hx, hz) {
    let be = null, bs = 0, bd = Infinity;
    eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => {
      const e = edges[id], P = e.pts; if (e.dead || !P) return;
      for (let j = 0; j + 3 < P.length; j += 2) {
        const p = segProj(x, z, P[j], P[j + 1], P[j + 2], P[j + 3]), L = Msqrt(p[4]) || 1, d = p[3] - (e === tE ? 4 : 0);
        if ((hx * (P[j + 2] - P[j]) + hz * (P[j + 3] - P[j + 1])) / L > 0.5 && d < bd && p[3] < (e.w / 2 + 5) ** 2) { bd = d; be = e; bs = e.cumLen[j >> 1] + p[0] * L; }
      }
    });
    if (be) { tE = be; tS = bs; }
    return be;
  }
  function trackPlayer(px, pz, dt) {
    if ((tT -= dt) > 0) return;
    tT = 0.2;
    const dx = px - tX, dz = pz - tZ, d = Mhypot(dx, dz);
    if (!(d < 80)) { tX = px; tZ = pz; if (d === d) trail.length = 0; return; }
    if (d < 0.6) return;
    tHx = dx / d; tHz = dz / d; tX = px; tZ = pz;
    const prev = tE, e = matchEdge(px, pz, tHx, tHz);
    if (!e || e === prev) return;
    if (prev && e.u === prev.v) trailNx.set(prev.id, e);
    trail.push(e); if (trail.length > 24) trail.shift();
  }
  // 거꾸로 가는 짝 간선(양방향 길): 지나친 플레이어 쪽으로 돌아설 때 쓴다
  const reverseOf = e => { for (const id of nodes[e.v]?.[3] || []) { const r = edges[id]; if (r.v === e.u && !r.dead && Mabs(r.L - e.L) < 2) return r; } return null; };
  // 지나온 길 위, 플레이어 뒤 back m 자리 [간선, s] (끊긴 데서 멈춤)
  function trailBehind(back) {
    let acc = 0;
    for (let i = trail.length - 1; i >= 0; i--) {
      const e = trail[i], top = i === trail.length - 1 ? tS : e.L;
      if (i < trail.length - 1 && e.v !== trail[i + 1].u) return null;
      if (acc + top >= back) return [e, top - (back - acc)];
      acc += top;
    }
    return null;
  }
  // 새로 부른 순찰차는 가장 가까운 경찰서나 지구대 앞(traffic-ext/dispatch.js, data/seoul-bases.json, 서울 밖은 data/bases)에서 출발한다. 한 번에 한 대(★3부터 두 대)만
  //   거기서 오고 나머지는 근처를 돌던 차다. 달려올 시간을 주려고 그동안은 가까운 자리로 다시 놓지 않는다. 추격이 끝나면 그 앞으로 돌아간다
  const DP = () => globalThis.__game?.traffic?.dispatch, away = new Map();
  let chase = 0;
  const MIN = 2, FAR = 20000, LATE = 45, units = new Map(), none = new Map(), aside = new Set(); // none: 줄 차가 없던 차 -> 다시 물을 시각. aside: 쫓지 않고 그냥 순찰하는 차(ci에 ASIDE를 더해 둔다). 늘 오는 대수, 지원이 오는 거리(m), 가장 늦게 오는 시간(초), 차 -> { u 거점에서 뺀 한 대, eta 올 시각, spawn }
  const ASIDE = 100, rejoin = a => { a.ci -= ASIDE; aside.delete(a); };
  /** 이 차가 지금 나와도 되나. 거점의 차를 하나 쓰고, 먼 곳이면 달려올 시간을 기다린다(추정: 1 km 넘는 거리를 시속 80 km로) */
  function crewFor(ag, px, pz, onRoad = false) {
    const D = DP(), S = D?.strength; if (ag.kind !== 'police' || !S || !D.bases('police').length && !D.bases('box').length) return true;
    let q = units.get(ag); if (q && !q.over) return onRoad || q.eta <= T();
    if (none.get(ag) > T()) return false;
    let n = 0; for (const v of units.values()) if (!v.over) n++;
    const back = S.recall('police', px, pz, 1500); if (back) { units.set(ag, { u: back, eta: 0, over: false }); return true; } // 방금 돌아가던 차가 먼저 온다
    const hit = S.first('police', px, pz, FAR, ['police', 'box']) || n < MIN && [D.nearest('police', px, pz, 60000), D.nearest('box', px, pz, 60000)].filter(Boolean).sort((a, b) => a.d - b.d).map(({ d, ...base }) => ({ base, d }))[0];
    if (!hit) { if (n >= MIN) { none.set(ag, T() + 3); if (!shortSaid) { shortSaid = 1; onToast?.('📻 둘레의 순찰차가 모두 출동했습니다'); } return false; } return true; }
    if (q) units.delete(ag);
    units.set(ag, q = { u: S.take(hit.base, 'police'), eta: n < MIN || onRoad ? 0 : T() + Mmin(LATE, Mmax(0, hit.d - 1000) / 22), over: false });
    return q.eta <= T();
  }
  /** 매 프레임: 이미 길에 있던 차도 센다. 부서진 차는 잃고, 추격에서 빠진 차는 돌려보낸다 */
  function crews(px, pz, lvl) {
    if (!lvl && !units.size) return; const S = DP()?.strength; if (!S) return;
    for (const a of cops) if (lvl && a.pursuit && a.active && !units.has(a) && !crewFor(a, px, pz, true)) { a.ci += ASIDE; a.pursuit = false; aside.add(a); } // 거점의 차보다 많은 차는 쫓지 않는다
    for (const a of aside) if (none.get(a) <= T() && crewFor(a, px, pz, true)) rejoin(a);
    for (const [a, q] of units) {
      if (q.over) { if (!a.pursuit || !a.active && a.condition !== 0) units.delete(a); continue; }
      if (a.active && a.condition === 0) { S.lose(q.u); q.over = true; }
      else if (!a.pursuit) { S.back(q.u, a.spawnN ? a.motion : null); units.delete(a); }
    }
  }
  function fromStation(ag, px, pz) {
    if (ag.kind !== 'police' || ag.fbN === chase || !DP()?.startAt) return false;
    let n = 0; for (const [a, b] of away) if (a.pursuit && a.spawnN === b.spawn && Mhypot(a.motion[4] - px, a.motion[6] - pz) > 120) n++;
    if (n >= (lvlNow >= 3 ? 2 : 1)) return false;
    ag.fbN = chase; const q = units.get(ag), S = DP().strength;
    const at = ['police', 'box'].map(k => DP().startAt(k, px, pz, { max: 480, len: ag.len })).filter(a => a && (!q || a.base.x === q.u.base.x && a.base.z === q.u.base.z || S.free(a.base, 'police') > 0)).sort((a, b) => Mhypot(a.x - px, a.z - pz) - Mhypot(b.x - px, b.z - pz))[0];
    if (!at || spawnAgent(ag, px, pz, 1, null, 0, [at.e, at.s]) === false || !ag.active) return false;
    if (q && !q.over && at.base.x + at.base.z !== q.u.base.x + q.u.base.z) q.u = S.move(q.u, at.base, 'police');
    const d = Mhypot(at.x - px, at.z - pz); ag.kb = 0; ag.motion[1] = 3; ag.cuT = T() + 12 + d / 8; away.set(ag, { base: at.base, spawn: ag.spawnN, t: 0 });
    return true;
  }
  /** 추격이 끝난 뒤: 차로로 돌아온 차부터 나온 경찰서로 보낸다 */
  function goHome(dt) {
    for (const [a, b] of away) {
      if (!a.active || a.spawnN !== b.spawn || a.em || (b.t += dt) > 90) { away.delete(a); continue; }
      if (a.fr || a.rb || a.ofc || a.skid || a.motion[2] > 1e5) continue;
      away.delete(a); DP()?.adopt?.(a, { x: b.base.x, z: b.base.z, base: b.base, siren: false, onStop: r => r.release({ siren: false }) });
    }
  }
  // 뒤처진 순찰차의 재합류: 지나온 길 위 플레이어 뒤 보이지 않는 자리, 없으면 둘레 150 ~ 360 m
  function pursuitSpawn(ag, px, pz, salt) {
    if (!crewFor(ag, px, pz)) return;
    if (fromStation(ag, px, pz)) return;
    ag.cuT = T() + 6;
    for (const back of [105, 135, 165, 80]) {
      const at = trailBehind(back + (salt % 5) * 6);
      if (!at) break;
      _lp[0] = at[1]; sampleEdgeAt(at[0], _lp, _lp);
      if (!unseen(_lp[0], _lp[1], px, pz) || !freeAt(at[0], at[1], ag.len + 8)) continue;
      if (spawnAgent(ag, px, pz, salt, null, 0, at) !== false && ag.active) { ag.kb = 0; ag.motion[1] = Mmin(pSpeed, 16); return; }
    }
    if (!nearSpawn(ag, px, pz, salt)) spawnAgent(ag, px, pz, salt, NEAR_R);
  }
  // 지나온 길이 없으면(걸어서 길 밖으로 갔거나 막 수배됨) 플레이어 쪽으로 가는 길 위 60 ~ 160 m, 보이지 않는 빈 자리.
  //   그래도 없으면 둘레 70 ~ 170 m(예전 150 ~ 360 m는 다시 합류하는 거리 wanted.rejoin보다 멀어 6초마다 다시 멀리 놓였다)
  function nearSpawn(ag, px, pz, salt) {
    const seen = new Set(), C = [];
    eachNear(edgeBuckets, Mfloor(px / 250), Mfloor(pz / 250), id => {
      const e = edges[id]; if (seen.has(id) || e.dead || !e.pts || e.ys || e.L < 20) return; seen.add(id);
      for (let s = 8; s < e.L - 8; s += 25) {
        _lp[0] = s; sampleEdgeAt(e, _lp, _lp);
        const dx = px - _lp[0], dz = pz - _lp[1], d = Mhypot(dx, dz);
        if (d > 60 && d < 160 && (dx * _lp[2] + dz * _lp[3]) / d > 0.3) C.push([e, s]);
      }
    });
    for (let n = 0, o = salt * 7; n < C.length; n++) {
      const at = C[(o + n) % C.length];
      _lp[0] = at[1]; sampleEdgeAt(at[0], _lp, _lp);
      if (!unseen(_lp[0], _lp[1], px, pz) || !freeAt(at[0], at[1], ag.len + 8)) continue;
      if (spawnAgent(ag, px, pz, salt, null, 0, at) !== false && ag.active) { ag.kb = 0; ag.motion[1] = Mmin(pSpeed, 14); return true; }
    }
    return false;
  }
  // 차단선은 플레이어가 30 m 넘게 지나쳤거나 40초가 지났을 때, 앞질러 간 순찰차는 플레이어가 25 m 넘게 뒤에 있을 때 보이지 않으면
  //   제자리에서 돌아선다(양방향 길만, 일방통행은 다음 갈림길에서 돈다)
  function policeTurn(ag, m, px, pz, d2) {
    if (ag.rb) {
      if ((!ag.pursuit || T() > ag.rb || (px - m[4]) * ag.edge.dx1 + (pz - m[6]) * ag.edge.dz1 > 30) && unseen(m[4], m[6], px, pz) && !inShot(ag)) { ag.rb = 0; m[2] = 0; }
      return;
    }
    if (!ag.fr && freeOk && ag.pursuit && m[2] <= 0 && !ag.skid && ag !== R() && d2 < FREE_IN * FREE_IN && Mabs(m[5] - plY) < 2 && ag.edge?.tun?.(m[4], m[6]) == null) {
      ag.fr = 1; ag.frA = 0; ag.frT = 0; return;
    }
    if (ag.fr || m[2] > 0 || ag.uT > T() || d2 > 250000 || ag.cv || ag === R() || (px - m[4]) * m[7] + (pz - m[6]) * m[8] > -25 || !unseen(m[4], m[6], px, pz) || inShot(ag)) return;
    ag.uT = T() + 5;
    const r = reverseOf(ag.edge);
    if (!r) return;
    m[0] = Mmax(0, Mmin(r.L, r.L - m[0])); ag.edge = r; ag.lane = pickLane(ag, r);
    ag.nf = ag.nx = ag.n2 = ag.n2e = ag.shiftE = ag.otE = ag._pE = null; ag.turn = ag.pt = ag.swT = 0; m[1] = Mmin(m[1], 8);
    updateAgentPose(ag, 1);
  }
  // 플레이어 앞 갈 길(가장 곧은 다음 간선)로 dist m 앞 [간선, s]
  function aheadAt(dist) {
    if (!tE) return null;
    let e = tE, acc = e.L - tS, guard = 0;
    while (acc < dist) {
      let best = null, bd = -2;
      for (const id of nodes[e.v]?.[3] || []) { const n = edges[id]; if (n.dead || n.v === e.u || n.ys) continue; const d = e.dx1 * n.dx0 + e.dz1 * n.dz0; if (d > bd) { bd = d; best = n; } }
      if (!best || ++guard > 14) return null;
      e = best; acc += e.L;
    }
    const s = e.L - (acc - dist);
    return e.L > 24 && s > 8 && s < e.L - 8 ? [e, s] : null;
  }
  // ★ wanted.block 이상: 앞길 300 m 쯤에 순찰차 두 대가 비스듬히 서서 차로를 막는다(경찰 차단 검문, 배치는 추정). 지나치거나 40초 뒤,
  //   보이지 않을 때 다시 쫓는다
  function roadblock(px, pz) {
    let at = null;
    for (const d of [320, 400, 260, 480]) {
      const c = aheadAt(d);
      if (!c) continue;
      _lp[0] = c[1]; sampleEdgeAt(c[0], _lp, _lp);
      if (unseen(_lp[0], _lp[1], px, pz) && freeAt(c[0], c[1], 14)) { at = c; break; }
    }
    if (!at) return false;
    const [e, s] = at, n = Mmin(2, laneCount(e));
    let k = 0;
    for (const ag of cops) {
      if (k >= n || !ag.pursuit || ag.rb || ag === R()) continue;
      if (ag.active && !canRetire(ag, px, pz)) continue;
      if (spawnAgent(ag, px, pz, 31 + k, null, 0, [e, s]) === false || !ag.active) continue;
      const m = ag.motion, l = laneOffset(e, Mmin(k, laneCount(e) - 1), ag.wid, s) + (n === 1 ? 0 : (k ? 0.6 : -0.6));
      _lp[0] = s; sampleEdgeAt(e, _lp, _lp);
      const yaw = Matan2(_lp[2], _lp[3]) + (k ? -1.05 : 1.05);
      m[4] = _lp[0] - _lp[3] * l + _lp[2] * (k ? 3 : -3); m[6] = _lp[1] + _lp[2] * l + _lp[3] * (k ? 3 : -3);
      m[7] = Msin(yaw); m[8] = Mcos(yaw); m[9] = yaw; m[1] = 0; m[2] = 1e6; ag.kb = 0; ag.lane = k; ag.rb = T() + 40;
      writeInstanceMatrix(ag); k++;
    }
    return k > 0;
  }

  // ---- 직접 모는 추격(차로 밖) ----
  const wrap = a => a - Math.round(a / 6.283185307) * 6.283185307;
  const blockedAt = (x, z, y, r) => { probe.x = x; probe.z = z; return !!coll?.push?.(probe, r, y + 0.6); };
  // 가까운 길에 다시 올린다: 진행 방향이 맞고 차도 안(반폭 + 1 m)이며, 보이는 데서는 2.5 m 넘게 튀지 않을 때만
  function reattach(ag, m) {
    let be = null, bs = 0, bd = Infinity;
    eachNear(edgeBuckets, Mfloor(m[4] / 250), Mfloor(m[6] / 250), id => {
      const e = edges[id], P = e.pts; if (e.dead || !P || e.ys) return;
      for (let j = 0; j + 3 < P.length; j += 2) {
        const p = segProj(m[4], m[6], P[j], P[j + 1], P[j + 2], P[j + 3]), L = Msqrt(p[4]) || 1;
        if ((m[7] * (P[j + 2] - P[j]) + m[8] * (P[j + 3] - P[j + 1])) / L > 0.8 && p[3] < bd && p[3] < (e.w / 2 + 1) ** 2) { bd = p[3]; be = e; bs = e.cumLen[j >> 1] + p[0] * L; }
      }
    });
    if (!be) return false;
    const old = m.slice(), oe = ag.edge, ol = ag.lane;
    m[0] = Mmax(0, Mmin(be.L, bs)); ag.edge = be; ag.lane = pickLane(ag, be);
    updateAgentPose(ag, 1);
    if (Mhypot(m[4] - old[4], m[6] - old[6]) > 2.5 && inShot(ag)) { m.set(old); ag.edge = oe; ag.lane = ol; return false; }
    ag.nf = ag.nx = ag.n2 = ag.n2e = ag.shiftE = ag.otE = ag._pE = null; ag.turn = ag.pt = ag.swT = ag.stuckT = 0; ag.fr = 0; ag.sa = 0;
    writeInstanceMatrix(ag);
    return true;
  }
  // 경찰특공대 장갑차(8.6 t)는 순찰차보다 둔하다: 최소 회전 반지름 8 m, 옆 가속 6.5, 가속 4, 감속 7 m/s²(추정). 앞을 막는 역할을 맡는다
  function drive(ag, m, dt) {
    if (!dt) return;
    const x = m[4], z = m[6], dx = plX - x, dz = plZ - z, d = Mhypot(dx, dz), go = ag.pursuit && freeOk;
    if ((!go || d > FREE_OUT || Mabs(m[5] - plY) > 4) && (ag.frT -= dt) <= 0) {
      ag.frT = 0.5;
      if (reattach(ag, m)) return;
      if (!go || d > FREE_OUT * 1.5) ag.respawn = 1;
    }
    const vp = Mhypot(pvx, pvz), rx = -pfz, rz = pfx, sd = (x - plX) * rx + (z - plZ) * rz < 0 ? -1 : 1;
    const ram = carNow && lvlNow >= (WS.ram ?? 3), heavy = ag.kind === 'swat', role = heavy ? 2 - ag.ci % 2 : ag.ci % 3, hx = m[7], hz = m[8];
    const along = (x - plX) * pfx + (z - plZ) * pfz;
    // 목표 자리(플레이어 기준 앞 f m, 옆 r m)와 더 붙는 속도
    let f, r, push = 0, stop = false;
    if (!go) { f = along; r = 0; stop = true; }
    else if (vp < 2.5) { stop = true; f = role === 0 ? -7.5 : role === 2 ? 7.5 : 0; r = role === 1 ? sd * 5.5 : 0; }
    else if (!ram) { f = role === 0 ? -6 - vp * 0.25 : role === 2 ? 10 + vp * 0.4 : -1; r = role === 1 ? sd * 4 : 0; }
    else if (role === 0) { const c = d < 14; f = c ? -1.6 : -3.5; r = sd * (c ? 0.4 : 1.8); push = c ? 4 : 0; }
    else if (role === 1) { f = 0.5; r = sd * 1.1; push = d < 8 ? 2 : 0; }
    else { f = 12 + vp * 0.5; r = 0; }
    let tx = plX + pfx * f + rx * r, tz = plZ + pfz * f + rz * r;
    const lead = Mmin(1.2, Mhypot(tx - x, tz - z) / Mmax(10, m[1]));
    if (go) { tx += pvx * lead; tz += pvz * lead; }
    let vx = (go ? pvx : 0) + (tx - x) * 0.9, vz = (go ? pvz : 0) + (tz - z) * 0.9;
    const vmax = go ? (WS.speed?.[lvlNow] || 23) + 6 : 12;
    let vd = Mhypot(vx, vz);
    if (vd > vmax) { vx *= vmax / vd; vz *= vmax / vd; vd = vmax; }
    if (push && vd > 1) { vd = Mmin(vmax + 4, vd + push); }
    // 앞질러 막는 차는 플레이어 앞에 서면 속도를 낮춘다(앞을 막는 급제동)
    if (go && ram && role === 2 && along > 4 && Mabs((x - plX) * rx + (z - plZ) * rz) < 2.5) vd = Mmin(vd, vp * 0.55);
    if (stop && Mhypot(tx - x, tz - z) < 1.5) vd = 0;
    // 걸어서 달아나면 곁에 서서 경찰관이 내린다(police-foot.js). 제동 거리만큼 먼저 줄인다
    // 경찰관 모듈을 받는 동안에도 5 m 앞에 선다(예전: 그 사이에 서 있는 사람을 치고 지나갔다)
    if (go && !carNow) { if (d < (FT ? 14 : 5) + m[1] * m[1] / 16) ag.pull = 1; else if (d > 45) ag.pull = 0; if (ag.pull) vd = 0; }
    let want = vd > 0.3 ? Matan2(vx, vz) : m[9], vcap = vmax + 4;
    // 다른 차, 사람, (들이받지 않을 때) 플레이어 차를 피한다
    const look = 6 + m[1] * 1.2, hw = ag.wid * 0.5;
    let avoid = 0;
    obs?.(x + hx * look * 0.5, z + hz * look * 0.5, look * 0.5 + 4, o => {
      const ref = o.ref;
      if (ref === ag || Mabs(o.y - m[5]) > 2.5 || o.kind === 3 && ram && !stop) return;
      const ox = o.x - x, oz = o.z - z, a = ox * hx + oz * hz, l = ox * -hz + oz * hx;
      const w = hw + (o.kind === 0 ? (ref?.wid || 1.9) * 0.5 : o.kind === 3 ? 1.1 : 0.45) + 0.7;
      if (a <= 0 || a > look || Mabs(l) > w) return;
      avoid += (l > 0 ? 1 : -1) * 0.7 * (1 - a / look);
      if (Mabs(l) < w - 0.4 && a < 3 + m[1] * 0.7) {
        const om = o.kind === 0 && ref?.motion, ov = om ? om[1] * (om[7] * hx + om[8] * hz) : o.kind === 3 ? pvx * hx + pvz * hz : 0;
        vcap = Mmin(vcap, Mmax(0, ov - 1 + (a - 3) * 0.5));
      }
    });
    want = wrap(want + Mmax(-0.9, Mmin(0.9, avoid)));
    // 건물, 기둥: 0.12초마다 앞 탐침으로 막히지 않은 방향을 고른다
    if ((ag.frP = (ag.frP || 0) - dt) <= 0) {
      ag.frP = 0.12;
      const L = 3 + Mmin(18, m[1] * 0.6), base = wrap(want - m[9]);
      ag.frA = 9;
      for (const o of [0, 0.35, -0.35, 0.7, -0.7, 1.1, -1.1]) {
        const a = m[9] + Mmax(-1.2, Mmin(1.2, base)) + o;
        if (!blockedAt(x + Msin(a) * L, z + Mcos(a) * L, m[5], hw) && !blockedAt(x + Msin(a) * L * 0.5, z + Mcos(a) * L * 0.5, m[5], hw)) { ag.frA = o; break; }
      }
    }
    if (ag.frA === 9) vcap = Mmin(vcap, 3); else want = wrap(want + ag.frA);
    // 운동학 조향과 가감속
    const err = wrap(want - m[9]), v0 = m[1], rate = heavy ? Mmin(1, v0 / 8, 6.5 / Mmax(v0, 1)) : Mmin(1.5, v0 / 5.5, 9.5 / Mmax(v0, 1));
    if (Mabs(err) > 1.2 && vd > 6) vd = 6;
    const vt = Mmin(vd, vcap), dv = vt - v0;
    m[1] = Mmax(0, v0 + Mmax((heavy ? -7 : -9) * dt, Mmin((heavy ? 4 : 6) * dt, dv)));
    const yaw = wrap(m[9] + Mmax(-rate * dt, Mmin(rate * dt, err)));
    ag.sa = Mmax(-0.5, Mmin(0.5, err));
    const sx = Msin(yaw), sz = Mcos(yaw);
    let nx = x + sx * m[1] * dt, nz = z + sz * m[1] * dt;
    const ny = surf ? surf(nx, nz, m[5]) : heightAt(nx, nz);
    if (!(Mabs(ny - m[5]) < 1.2)) { nx = x; nz = z; m[1] *= 0.3; }
    else if (blockedAt(nx, nz, m[5], hw)) { nx = probe.x; nz = probe.z; m[1] *= 0.85; }
    const y = surf ? surf(nx, nz, m[5]) : heightAt(nx, nz);
    m[4] = nx; m[6] = nz; if (Mabs(y - m[5]) < 1.2) m[5] += (y - m[5]) * Mmin(1, dt * 12);
    m[7] = sx; m[8] = sz; m[9] = yaw; m[10] *= 0.9;
    writeInstanceMatrix(ag);
  }

  // 한 프레임: 지나온 길 적기, 차단선, 헬기. 돌려주는 값: 헬기가 지금 플레이어를 보는가
  function frame(dt, px, py, pz, lvl, car, night) {
    if (lvl && !lvlNow) chase++; else if (!lvl && away.size) goHome(dt);
    if (lvl) crews(px, pz, lvl); else if (units.size) { crews(px, pz, 0); shortSaid = 0; }
    if (!lvl && none.size) { none.clear(); for (const a of aside) rejoin(a); }
    pSpeed = WS.speed?.[lvl] || 23; lvlNow = lvl; carNow = car;
    if (lvl) trackPlayer(px, pz, dt); else if (trail.length || tE) trailReset();
    // 플레이어 속도와 앞 방향(차는 차 머리, 걸을 때는 움직이는 쪽)
    if (plX === plX && dt) { const k = Mmin(1, dt * 4); pvx += ((px - plX) / dt - pvx) * k; pvz += ((pz - plZ) / dt - pvz) * k; if (Mhypot(pvx, pvz) > 40 / dt) pvx = pvz = 0; }
    plX = px; plY = py; plZ = pz;
    if (car) { pfx = -Msin(car.yaw); pfz = -Mcos(car.yaw); } else if (Mhypot(pvx, pvz) > 1) { const v = Mhypot(pvx, pvz); pfx = pvx / v; pfz = pvz / v; }
    // 터널, 고가나 다리 아래, 땅 밑에서는 헬기가 보지 못하고 순찰차도 차로 밖으로 나오지 않는다
    const hid = tE?.tun?.(px, pz) != null || (coll?.roadCeilAt?.(px, pz, py, py + 60) ?? Infinity) < py + 60 || py < heightAt(px, pz) - 4;
    if ((seeT -= dt) <= 0) { seeT = 0.5; lookFor(px, py, pz, lvl, hid); }
    freeOk = lvl >= (WS.free ?? 1) && !hid && Mabs((surf ? surf(px, pz, py) : heightAt(px, pz)) - py) < 2.5;
    if (lvl >= (WS.block ?? 9) && car && Mabs(car.speed) > 8 && rbT < T()) {
      rbT = T() + (roadblock(px, pz) ? 30 : 4);
      if (rbT - T() > 20 && !rbSaid) { rbSaid = 1; onToast?.(lifeText('block')); }
    }
    // 경찰특공대가 처음 나오는 단계(wanted.swat, ★4)가 되면 한 번 알린다
    if (SQ[lvl] && !swSaid) { swSaid = 1; onToast?.(lifeText('swat')); }
    if (!lvl) rbSaid = swSaid = 0;
    // 걸어서 달아나면 경찰관이 내려 뛰어서 쫓는다(police-foot.js, 처음 걸어서 수배될 때 받는다)
    // 멈춰 가는 차에서도 받아 둔다: 세운 차에서 내리게 한 뒤 바로 이어서 붙잡는다(carjack.js)
    if (lvl && (!car || Mabs(car.speed) < 6) && !FTp) FTp = import('./police-foot.js').then(m => { FT = m.createPoliceFoot({ THREE, scene, heightAt, coll, cops, T, lifeText, onToast, WS, unseen, lowSpec }); }, () => {});
    FT?.frame(dt, px, py, pz, lvl, car);
    const on = lvl >= (WS.heli ?? 9);
    if (on && !HE) HE = createPoliceHeli({ THREE, scene, heightAt, coll, spec: WS, lowSpec });
    if (!HE) return false;
    const sees = HE.update(dt, px, py, pz, on, night, hid);
    if (sees && !heliSaw) onToast?.(lifeText('heli'));
    else if (!sees && heliSaw && on) onToast?.(lifeText('heliLost'));
    heliSaw = sees;
    return sees;
  }
  return {
    frame, turn: policeTurn, drive,
    // 쫓는 순찰차: 플레이어가 그 갈림길에서 간 길
    next(cur) { const t = trailNx.get(cur.id); return t && !t.dead && t.u === cur.v ? t : null; },
    spawn: pursuitSpawn,
    get heli() { return HE; },
    // 걸어서 달아나는 동안 체포는 손이 닿은 경찰관만 한다(순찰차가 곁에 서는 것으로는 아니다)
    get foot() { return !!FT && !carNow; },
    // 따르거나 제압된 뒤에만 체포 시간이 간다(subdue.js)
    get hold() { return FT?.secured || null; },
    get subdue() { return FT?.subdue || null; },
    room: ag => !!FT?.room(ag),
    receive: (ag, n) => !!FT?.receive(ag, n, plX, plZ),
    get near() { return !!FT?.near; },
    // 쓰러져 있거나 병원에 실려 간 동안에는 따돌린 것이 아니다(custody.tended)
    // 순찰차나 걸어서 쫓는 경찰관이 플레이어를 보는가(src/traffic/index.js wanted.tick)
    get sees() { return sees || !!FT?.near || !!DP()?.custody?.tended; },
    /** 경찰서에서 나온 차들: Map(차 -> { base }) */
    away,
    get officers() { return FT?.officers || []; },
    take: ag => FT?.take(ag) || [],
    /** 쫓는 차마다 쓰는 거점의 한 대: Map(차 -> { u, eta }) */
    units,
    dispose() { for (const q of units.values()) if (!q.over) DP()?.strength?.back(q.u, null); units.clear(); for (const a of aside) rejoin(a); HE?.dispose(); HE = null; FT?.dispose(); FT = null; trailReset(); },
  };
}
