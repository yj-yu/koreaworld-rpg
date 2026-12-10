// 거리 교통 생활(번들 밖 모듈, carjack.js가 불러 매 프레임 update): 택시 승강장, 버스 정류장 승차, 배달 오토바이 상가 앞 정차.
// 교통 매니저(src/traffic)의 기존 동작만 빌려 쓴다: ag.hl = { a: null, s } 이면 그 지점 길가에 비상등 켜고 20~40초 선다(motion[2] 정차 타이머).
// 시민은 npc.crowd의 군중만 쓰고, 타면 a.ab = 1로 숨긴다(군중은 다시 채워진다). 실제 승강장,승차 인원 데이터는 없어 추정 동작이다.
export function createStreetTraffic() {
  const G = () => window.__game || {}, { hypot, min, max, floor, sin, cos } = Math;
  const hash = (a, b) => { let h = (Math.imul(a | 0, 73856093) ^ Math.imul(b | 0, 19349663)) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x7feb352d) >>> 0; return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  let tick = 0, clock = 0, stations = null;
  const boarding = new Set(), shifted = new Set();
  const crowdNear = (x, z, r) => (G().npc?.crowd || []).filter(a => a && a.isCrowd && !a.ab && !a.st && !(a.wt > 0) && hypot(a.x - x, a.z - z) < r);
  const onWalk = (x, z) => G().streamer?.collider?.sidewalkAt?.(x, z) > -1e8;
  return {
    get stats() { return { boarding: boarding.size, shifted: shifted.size }; },
    update(dt) {
      clock += dt;
      const tr = G().traffic, P = G().st?.pos;
      if (!tr?.agents || !P) return;
      // 탈 사람: 문 앞까지 걸어가면 탄다
      for (const a of boarding) if (a.ab || !a.st) boarding.delete(a); else if (hypot(a.x - a.st.x, a.z - a.st.z) < 0.6) { a.ab = 1; a.wt = 0; a.st = 0; boarding.delete(a); }
      // 배달 오토바이: 길가에 선 동안은 인도 가장자리(가게 앞)로 올려 세운다. 정차가 끝나면 교통 매니저가 차로 위치를 다시 잡는다.
      for (const ag of tr.agents) {
        if (ag.kind !== 'delivery' || !ag.active) continue;
        const m = ag.motion;
        if (m[2] > 1 && ag.sig === 3 && !shifted.has(ag)) {
          const rx = -m[8], rz = m[7], x = m[4] + rx * 1.8, z = m[6] + rz * 1.8;
          if (onWalk(x, z)) { m[4] = x; m[6] = z; m[5] += 0.15; shifted.add(ag); }
        } else if (m[2] <= 0) shifted.delete(ag);
      }
      if ((tick -= dt) > 0) return;
      tick = 0.5;
      stations ||= (G().manifest?.places || []).filter(p => p.kind === 'station');
      const sl = floor(clock * 2);
      for (const ag of tr.agents) {
        if (!ag.active || !ag.edge || ag === tr.riding?.agent) continue;
        const m = ag.motion, e = ag.edge, x = m[4], z = m[6];
        if ((x - P.x) ** 2 + (z - P.z) ** 2 > 360000) continue;
        // 택시 승강장: 역 120m 안을 지나는 빈 택시가 가끔 길가에 비상등 켜고 손님을 기다린다
        if (ag.kind === 'taxi' && !ag.hl && !ag.sr && !e.ys && m[1] > 3 && e.L - m[0] > 75 && hash(ag.slot * 7 + 3, sl) < 0.05 &&
          stations.some(s => hypot(s.x - x, s.z - z) < 120)) ag.hl = { a: null, s: m[0] + 20, t: 0 };
        // 버스 정류장: 서 있는 동안 근처에서 기다리던 시민 몇 명이 앞문으로 걸어가 타고, 탈 사람이 있으면 그만큼 더 선다
        if (ag.isBus && m[2] > 0 && e.stopS > 0 && Math.abs(m[0] - e.stopS) < 4 && ag._bs !== e.id + ':' + ag.spawnN) {
          ag._bs = e.id + ':' + ag.spawnN;
          const fx = m[7], fz = m[8], rx = -fz, rz = fx, dx = x + fx * ag.len * 0.35 + rx * (ag.wid * 0.5 + 0.6), dz = z + fz * ag.len * 0.35 + rz * (ag.wid * 0.5 + 0.6);
          const pick = crowdNear(dx, dz, 18).filter((a, i) => hash(i + ag.slot * 31, e.id) < 0.5).slice(0, 4);
          pick.forEach((a, i) => { a.st = { x: dx + fx * 0.4 * (i % 2), z: dz + fz * 0.4 * (i % 2), y: a.y, yaw: 0, s: 1 }; a.wt = 14; boarding.add(a); });
          m[2] = max(m[2], 4 + pick.length * 2);
        }
      }
    },
  };
}
