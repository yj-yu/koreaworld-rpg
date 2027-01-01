// 어부 근무(번들 밖, jobs/duty.js가 부른다): 항구에 매인 어선(hanriver/port-boats.js)을 몰고 나가 그물 부표를 차례로 들어 올리고, 돌아와 위판장에 넘긴다.
// 배를 타고 모는 것은 원래 게임의 어선(app-ext/fleet-boat.js) 그대로다. 잡히는 고기와 철은 물가 낚시(journey/fish-core.js)의 표를 쓴다.
// 추정과 단순화: 부표는 항구에서 가까운 바다에 셋만 있다(실제 자망 어장은 더 멀고, 그물을 걷는 데 몇 시간이 걸린다). 잡은 무게, 값, 줄의 힘은 추정이다. 금어기와 어업 허가는 다루지 않는다.
import { pickFish } from '../journey/fish-core.js';
import { builder } from '../traffic-ext/ambulance-kit.js';
import { panel } from '../traffic-ext/subdue.js';
import { grounded } from '../traffic-ext/air-rules.js';
import { card } from '../life/carried.js';
import { works } from './wear.js';
import { rng } from './roles.js';
import { worth, SEC } from './pay.js';
import { addHaul, createCatchBatch, landingManifest, settleCatchBatch } from './fishery.js';

const { sin, cos, hypot, min, max, abs, PI, round } = Math, G = () => globalThis.__game;
export const RULE = {
  buoys: 3, first: 420, gap: 330,         // 부표의 수, 항구에서 첫 부표까지와 부표 사이(m)
  reach: 16, slow: 1.4, home: 75,         // 부표에 닿은 거리(m)와 속도(m/s), 항구에 돌아온 것으로 보는 거리(m)
  wind: .052, pull: .17, ease: .42, slack: .5, // 한 번 누를 때 감기는 몫과 줄이 받는 힘, 1초에 빠지는 힘, 풀어 줄 때 빠지는 힘
  kg: [28, 74], xp: 90,                   // 그물 하나의 무게(kg)
};
/** 어부 한 사람의 몫(원): 보통 잡은 날에 한 번 조업의 보수(pay.js)가 되게 무게로 나눈다 */
export const share = kg => round(worth('fish', SEC.fish()) * kg / (RULE.buoys * (RULE.kg[0] + RULE.kg[1]) / 2) / 100) * 100;
/** 줄 감기 한 걸음. s { k 감긴 몫, t 줄의 힘, slip 미끄러진 횟수 }. press 누른 횟수, give 풀어 준 횟수, swell 너울 -1 ~ 1 */
export function wind(s, dt, press, give, swell = 0) {
  s.t = max(0, s.t + press * RULE.pull - give * RULE.slack - RULE.ease * dt + max(0, swell) * .22 * dt); s.k = min(1, s.k + press * RULE.wind * (s.t > .75 ? .5 : 1));
  if (s.t >= 1) { s.slip++; s.k = max(0, s.k - .16); s.t = .35; return 'slip'; } return s.k >= 1 ? 'done' : '';
}
// 지도 물 칸에서 조업할 세 지점과 그 사이의 직선 항로를 함께 고른다.
// 먼 바다의 타일이 없거나 방파제에 막히면 더 짧은 방향도 시도한다.
const RANGE = RULE.first + RULE.gap * (RULE.buoys - 1);
function passage(a, b, sea) {
  const dx = b.x - a.x, dz = b.z - a.z;
  const n = Math.ceil(hypot(dx, dz) / 8);
  for (let j = 1; j < n; j++) {
    if (!sea(a.x + dx * j / n, a.z + dz * j / n)) return false;
  }
  return true;
}

function clearWater(q, sea) {
  if (!sea(q.x, q.z)) return false;
  for (let k = 0; k < 8; k++) {
    if (!sea(q.x + sin(k * PI / 4) * 18, q.z + cos(k * PI / 4) * 18)) return false;
  }
  return true;
}

// 직선으로 나가기 힘든 항구에서는 첫 부표를 돌아 나간다.
// 항구 안에서 맴돌지 않게 각 부표는 출항지에서 점점 멀어진다.
function aroundPier(x, z, sea, rays) {
  for (const { a, dx, dz, far } of rays) {
    let first;
    for (let r = min(176, far - 24); r >= 72; r -= 16) {
      const q = { x: x + dx * r, z: z + dz * r, up: false };
      if (clearWater(q, sea) && passage({ x, z }, q, sea)) {
        first = q;
        break;
      }
    }
    if (!first) continue;
    for (const turn of [0, 1, -1, 2, -2, 3, -3, 4, -4]) {
      const angle = a + turn * PI / 8;
      for (const gap of [180, 90]) {
        const at = d => ({ x: first.x + sin(angle) * d, z: first.z + cos(angle) * d, up: false });
        const second = at(gap), last = at(2 * gap);
        if (clearWater(second, sea) && clearWater(last, sea) &&
            passage(first, second, sea) && passage(second, last, sea)) {
          return { a, far, buoys: [first, second, last] };
        }
      }
    }
  }
  return null;
}

export function seaward(x, z, sea, want = RANGE, roll = () => .5) {
  if (!sea(x, z)) return null;
  // 후보를 바꿔도 어획량 추첨 순서가 바뀌지 않는다.
  const offsets = Array.from({ length: RULE.buoys }, () => (roll() - .5) * 90);
  // 좁은 출구에서만 기존 방향 사이를 한 번 더 살핀다.
  return search(x, z, sea, want, offsets, 32) || search(x, z, sea, want, offsets, 128);
}

function straight(x, z, sea, offsets, a, dx, dz, far) {
  const step = min(1, (far - 60) / RANGE), buoys = [];
  let prev = { x, z };
  for (let i = 0; i < RULE.buoys; i++) {
    const r = (RULE.first + RULE.gap * i) * step;
    for (const s of [offsets[i] * step, 0, -offsets[i] * step]) {
      const q = { x: x + dx * r + dz * s, z: z + dz * r - dx * s, up: false };
      if (!clearWater(q, sea) || !passage(prev, q, sea)) continue;
      buoys.push(q);
      prev = q;
      break;
    }
    if (buoys.length <= i) break;
  }
  if (buoys.length === RULE.buoys) return { a, far, buoys };
}

function search(x, z, sea, want, offsets, directions) {
  const rays = [], full = Math.floor((want + 260) / 8) * 8;
  for (let i = 0; i < directions; i++) {
    if (directions > 32 && i % 4 === 0) continue;
    const a = i / directions * 2 * PI, dx = sin(a), dz = cos(a);
    // 96m 앞이 막힌 방향은 첫 부표를 놓을 수 없다. 가까운 물 칸을 훑기 전에 거른다.
    if (full < 96 || !sea(x + dx * 96, z + dz * 96)) continue;
    let far = 0;
    for (let r = 8; r <= full; r += 8) {
      if (r !== 96 && !sea(x + dx * r, z + dz * r)) break;
      far = r;
    }
    // 끝까지 트인 방향은 이후 후보보다 짧을 수 없고 동률이면 먼저 찾은 방향이 우선이다.
    if (far === full && far >= 260) {
      const route = straight(x, z, sea, offsets, a, dx, dz, far);
      if (route) return route;
    }
    if (far >= 96) rays.push({ a, dx, dz, far });
  }
  for (const { a, dx, dz, far } of rays.sort((u, v) => v.far - u.far)) {
    if (far < 260) break;
    if (far === full) continue;
    const route = straight(x, z, sea, offsets, a, dx, dz, far);
    if (route) return route;
  }
  return aroundPier(x, z, sea, rays);
}

// 직선으로 위판장에 갈 수 없다면 지난 부표를 역순으로 경유한다.
export function returnRoute(home, buoys, sea) {
  const [first, second, last] = buoys;
  if (passage(last, home, sea)) return [];
  if (passage(last, first, sea)) return [first];
  return passage(second, home, sea) ? [second] : [second, first];
}

export function create(c, D) {
  const { THREE, scene, st } = c, me = D.me, dist = (x, z) => hypot(me().x - x, me().z - z);
  let told = '', asked = '', T = null, haul = null, near = null, look = 0, clock = 0, mesh = null, mat = null, going = false, storm = false; /* 풍랑이나 안개로 출항이 막혔다 */
  const boat = () => st.mode === 'drive' && G()?.fleet?.currentId === 'fishing_boat' && !st.car.wrecked ? st.car : null;
  const sea = (x, z) => G()?.coverAt?.(x, z) === 3;
  const ask = (key, o) => { if (asked === key) return; asked = key; o ? card.show(o) : card.hide(); };

  // 부표: 주황 공과 깃대. 셋을 그리기 하나로
  let transform;
  function draw() {
    if (!T) { if (mesh) mesh.visible = false; return; }
    if (!mesh) {
      transform = { M: new THREE.Matrix4(), E: new THREE.Euler(), Q: new THREE.Quaternion(), P: new THREE.Vector3(), S: new THREE.Vector3(1, 1, 1), O: new THREE.Vector3() };
      const b = builder(THREE); b.add(new THREE.SphereGeometry(.34, 12, 8), 0xe8501c, 0, .12, 0); b.add(new THREE.CylinderGeometry(.03, .03, 2.1, 6), 0x20242a, 0, 1.1, 0); b.box(0xd8262a, .27, 1.94, 0, .5, .34, .02); b.box(0x20242a, 0, -.5, 0, .16, .5, .16);
      mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }); mesh = new THREE.InstancedMesh(b.done(), mat, RULE.buoys); mesh.name = 'net-buoys'; mesh.frustumCulled = false; mesh.castShadow = true; scene.add(mesh);
    }
    const { M, E, Q, P, S, O } = transform; mesh.visible = true;
    T.buoys.forEach((q, i) => { E.set(sin(clock * .9 + i) * .12, i, sin(clock * 1.1 + i * 2) * .14); mesh.setMatrixAt(i, M.compose(P.set(q.x, c.ground(q.x, q.z) + sin(clock * .9 + i) * .08, q.z), Q.setFromEuler(E), q.up ? O : S)); }); mesh.instanceMatrix.needsUpdate = true;
  }
  function trip(C) {
    const home = near || { x: C.pos.x, z: C.pos.z };
    const roll = rng([round(C.pos.x), round(C.pos.z), D.count].join());
    const route = seaward(C.pos.x, C.pos.z, sea, RANGE, roll);
    if (!route) return null;
    const { buoys } = route;
    const start = { x: C.pos.x, z: C.pos.z };
    return { home: start, buoys, back: returnRoute(start, buoys, sea), roll, lots: [], kg: 0, port: home };
  }
  // 방파제 건너편은 몇십 m 차이로도 출항할 수 있다. 확인한 계류점만 제외한다.
  let stopped = false;
  const shut = [];
  const available = (x, z) => {
    for (const q of shut) if ((q.x - x) ** 2 + (q.z - z) ** 2 < 1) return false;
    return true;
  };
  const berth = (x, z) => G()?.portBoats?.nearest?.(x, z, 1, available)[0] || null;

  // 한 번 불러온 물가에서 출항할 수 있고 걸어 설 자리도 있는 배를 찾는다.
  async function landing(P, port) {
    let best = null;
    for (const b of P.nearest(port.x, port.z, 14, available)) {
      if (hypot(b.x - port.x, b.z - port.z) > 400) break;
      if (!sea(b.x, b.z)) { shut.push(b); continue; }
      let spot = null;
      for (let r = 3; r <= 12; r += 1.5) for (let i = 0; i < 24; i++) {
        const x = b.x + sin(i * PI / 12) * r, z = b.z + cos(i * PI / 12) * r;
        if (sea(x, z) || c.coll?.hits?.({ x, z }, .5)) continue;
        const k = r + abs(c.surf(x, z, c.ground(x, z)) - c.ground(b.x, b.z)) * .5;
        if (!spot || k < spot.k) spot = { k, x, z, b };
      }
      if (!spot || !seaward(b.x, b.z, sea)) shut.push(b);
      else if (!best || spot.k < best.k) best = spot;
      if (best && best.k < 6) break;
      // 좁은 만에서는 출항 방향을 128개까지 살피므로 다음 배는 다음 프레임에 확인한다.
      if (typeof requestAnimationFrame === 'function') await new Promise(resolve => requestAnimationFrame(resolve));
      if (stopped) return null;
    }
    return best;
  }

  async function go() {
    const P = G()?.portBoats; if (stopped || going || !P?.nearest) return; going = true;
    try {
      const p = { x: me().x, z: me().z };
      let moved = false;
      for (let i = 0; i < 6; i++) {
        const port = berth(p.x, p.z);
        if (!port) break;
        await G().teleport(port.x, port.z);
        moved = true;
        if (stopped) return;
        await G().streamer?.ensureInitial?.(port.x, port.z);
        if (stopped) return;
        const best = await landing(P, port);
        if (stopped) return;
        if (!best) continue;
        st.pos.set(best.x, c.surf(best.x, best.z, c.ground(best.x, best.z)), best.z);
        st.vy = 0;
        st.yaw = Math.atan2(best.b.x - best.x, best.b.z - best.z);
        st.camYaw = st.yaw + PI;
        near = best.b;
        D.here();
        return;
      }
      near = berth(p.x, p.z);
      if (moved) await G().teleport(p.x, p.z);
    } finally { going = false; }
  }
  function rest() {
    const C = boat();
    if (T) {
      const q = T.buoys.find(b => !b.up), n = T.buoys.filter(b => b.up).length; if (!C) return { name: '조업', line: '배의 키를 잡으세요', x: st.car.pos.x, z: st.car.pos.z };
      const via = T.back[0];
      if (!q && via) return { name: '조업', line: '항구로 가세요', x: via.x, z: via.z };
      return q ? { name: `그물 부표 ${n + 1}/${T.buoys.length}`, line: haul ? '그물을 걷는 중' : dist(q.x, q.z) < 90 ? '속도를 줄이고 부표 곁에 멈추세요' : `잡은 고기 ${T.kg}kg`, x: q.x, z: q.z } : { name: '위판장', line: `항구로 돌아가 ${T.kg}kg을 넘기세요`, x: T.home.x, z: T.home.z };
    }
    if (C && storm) return { name: '조업', line: '풍랑이나 안개로 배가 나가지 못합니다. 날씨를 기다리세요' };
    if (C) return look > 2 ? { name: '조업', line: '다음 조업을 준비하는 중' } : { name: '조업', line: '바다로 트인 항구의 배로 바꿔 타거나 넓은 바다로 나가세요' };
    if (!near) return { name: '어부', line: '가까운 항구를 찾고 있습니다' };
    const d = dist(near.x, near.z); return { name: '항구의 어선', line: d < 60 ? D.keys('어선 곁에서 F를 눌러 타세요', '어선 곁에서 탑승 버튼을 누르세요') : '항구로 가세요', x: near.x, z: near.z, acts: d > 150 && (st.mode === 'walk' || st.mode === 'drive') ? [['go', '바로 가기', go]] : [] };
  }
  // 그물 걷기: 빠르게 누르면 감기지만, 줄이 팽팽할 때 더 감으면 미끄러진다
  function alongside(C, q) {
    return C && q && !q.up && abs(C.speed) < RULE.slow && dist(q.x, q.z) < RULE.reach;
  }
  function offer(q) {
    ask('haul', {
      title: '그물 부표에 닿았습니다', button: '그물 걷기',
      onPress: () => {
        if (asked !== 'haul' || T?.buoys.find(b => !b.up) !== q || !alongside(boat(), q)) return;
        ask('', null);
        haul = { k: 0, t: 0, slip: 0, press: 0, give: 0 };
      },
    });
  }
  function pull(dt, C, q) {
    C.speed *= max(0, 1 - 3 * dt); if (abs(C.speed) < .1) C.speed = 0; const h = haul, r = wind(h, dt, h.press, h.give, sin(clock * 1.3)); if (h.press) globalThis.__koopSfx?.hold?.('winch', .25, C.pos.x, C.pos.z, { ref: 9, far: 110 }); h.press = h.give = 0;
    if (r === 'slip') D.say('줄이 미끄러져 그물이 도로 내려갔습니다');
    panel({ title: '양망기로 그물을 걷는 중', line: h.t > .62 ? '줄이 팽팽합니다. 잠깐 풀어 주세요' : '눌러서 줄을 감으세요', k: h.k, onKey: w => { if (w === 'pull') h.press++; else h.give++; }, keys: ['감기', '풀어 주기'] });
    if (r !== 'done') return; panel(null); haul = null; q.up = true;
    const good = max(.45, 1 - .16 * h.slip), kg = round((RULE.kg[0] + T.roll() * (RULE.kg[1] - RULE.kg[0])) * good), month = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1, f = [pickFish('sea', month, T.roll)[0], pickFish('sea', month, T.roll)[0]], a = f[0] === f[1] ? kg : round(kg * (.55 + T.roll() * .25));
    T.kg += kg; addHaul(T.lots, f[0], f[1], kg, a); const [n1, n2] = f.map(t => globalThis.__i18n?.tr?.(t) ?? t); D.say(a === kg ? `🐟 ${n1} ${kg}kg` : `🐟 ${n1} ${a}kg, ${n2} ${kg - a}kg`);
  }
  const drop = () => { if (haul) { haul = null; panel(null); } };
  return {
    wear: works({ cloth: '#2c3a46', vest: '#d2560f', hat: ['beanie', '#30343c'], gloves: '#7d5a34', boots: true }), rest, go, get trip() { return T; }, get haul() { return haul; },
    step(dt) {
      clock += dt; const C = boat(); if ((look -= dt) <= 0) { look = 2; if (!T && !C && !going) near = berth(me().x, me().z); }
      if (T && G()?.fleet && (G().fleet.currentId !== 'fishing_boat' || st.car.wrecked)) { drop(); T = null; ask('', null); D.lost('조업을 마치지 못했습니다'); }
      if (C && !T && look < 1.9 && (look = 2)) { storm = /wind|fog/.test(grounded(G()?.weather)); T = storm ? null : trip(C); if (T) D.here(); else if (!storm && G()?.streamer?.hasTerrainAt?.(C.pos.x, C.pos.z) && available(C.pos.x, C.pos.z)) { shut.push({ x: C.pos.x, z: C.pos.z }); D.say('이 물가는 바다로 나갈 길이 막혀 있습니다'); } }
      if (T && C) {
        const q = T.buoys.find(b => !b.up);
        if (!alongside(C, q)) { drop(); ask('', null); }
        else if (haul) pull(dt, C, q);
        else if (asked !== 'haul') offer(q);
        if (!q && T.back.length && dist(T.back[0].x, T.back[0].z) < RULE.reach) T.back.shift();
        if (!q && dist(T.home.x, T.home.z) < RULE.home && abs(C.speed) < RULE.slow) { const trip = T; const { kg } = trip; const manifest = landingManifest(trip.lots, kg); if (!manifest) { T = null; D.lost('물량이나 저장 기록을 확인해 주세요.'); near = null; look = 25; } else { const batch = createCatchBatch({ id: 'wild:' + D.count + ':' + round(trip.home.x) + ':' + round(trip.home.z), source: 'wild', portId: near ? 'port:' + round(near.x) + ':' + round(near.z) : 'unknown-port', catchRows: manifest, totalKg: kg }); const sale = settleCatchBatch(batch, { base: share(kg), buyer: 'regional-market' }); T = null; D.done({ base: sale.base, xp: RULE.xp * RULE.buoys, text: sale.text }); near = null; look = 25; } }
      } else { drop(); ask('', null); }
      draw(); const m = rest(), s = [m.name, m.line, m.x | 0, m.z | 0, m.acts?.length].join('|'); if (s !== told) { told = s; D.show(m); }
    },
    stop() { stopped = true; drop(); ask('', null); card.hide(); T = null; if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.dispose(); mat.dispose(); } },
  };
}
